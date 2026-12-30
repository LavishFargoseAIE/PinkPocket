import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, Flashlight, FlashlightOff, ImageUp, ShieldCheck } from 'lucide-react';
import { ParsedUpiQr, parseUpiQr } from '../../utils/upi';
import { ModalSheet } from '../ui/ModalSheet';

interface QrScannerSheetProps {
  open: boolean;
  onClose: () => void;
  onScanned: (data: ParsedUpiQr) => void;
}

type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
};

function getNativeBarcodeDetector(): BarcodeDetectorLike | null {
  if (typeof window === 'undefined') return null;
  const ctor = (
    window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
    }
  ).BarcodeDetector;
  if (!ctor) return null;
  try {
    return new ctor({ formats: ['qr_code'] });
  } catch {
    return null;
  }
}

export function QrScannerSheet({ open, onClose, onScanned }: QrScannerSheetProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const lastInvalidRef = useRef<string>('');
  const jsqrRef = useRef<typeof import('jsqr').default | null>(null);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'denied' | 'unavailable'>(
    'starting'
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [decodingImage, setDecodingImage] = useState(false);

  const stopCamera = useCallback(() => {
    activeRef.current = false;
    if (scanTimerRef.current !== null) {
      window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchSupported(false);
    setTorchOn(false);
  }, []);

  const handleDecodedText = useCallback(
    (rawText: string): boolean => {
      const parsed = parseUpiQr(rawText);
      if (parsed) {
        stopCamera();
        // Gentle haptic confirmation on supported phones
        try {
          navigator.vibrate?.(35);
        } catch {
          // Ignore if unsupported
        }
        onScanned({
          ...parsed,
          ...(/^upi:\/\/pay\?/i.test(rawText.trim()) ? { paymentUri: rawText.trim() } : {}),
        });
        return true;
      }

      if (rawText !== lastInvalidRef.current) {
        lastInvalidRef.current = rawText;
        setErrorMsg("That QR code isn't a UPI payment code. Scan a merchant's UPI QR.");
      }
      return false;
    },
    [onScanned, stopCamera]
  );

  const ensureJsQr = useCallback(async () => {
    if (!jsqrRef.current) {
      const mod = await import('jsqr');
      jsqrRef.current = mod.default;
    }
    return jsqrRef.current;
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }

    let cancelled = false;
    lastInvalidRef.current = '';
    setErrorMsg('');
    setCameraState('starting');

    const start = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('unavailable');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 640 },
            height: { ideal: 640 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        if (cancelled) {
          stopCamera();
          return;
        }

        // Check flashlight/torch support
        const [track] = stream.getVideoTracks();
        const caps = track?.getCapabilities?.() as { torch?: boolean } | undefined;
        setTorchSupported(Boolean(caps?.torch));

        setCameraState('active');
        activeRef.current = true;

        const nativeDetector = getNativeBarcodeDetector();
        let jsQr = nativeDetector ? null : await ensureJsQr();

        const scanLoop = async () => {
          if (!activeRef.current || cancelled) return;

          const el = videoRef.current;
          const canvas = canvasRef.current;

          if (el && el.readyState >= 2 && el.videoWidth > 0 && el.videoHeight > 0) {
            try {
              if (nativeDetector) {
                const results = await nativeDetector.detect(el);
                const raw = results.find((r) => r.rawValue)?.rawValue;
                if (raw && handleDecodedText(raw)) return;
              } else if (canvas && jsQr) {
                const maxSide = 480;
                const scale = Math.min(1, maxSide / Math.max(el.videoWidth, el.videoHeight));
                const w = Math.max(1, Math.round(el.videoWidth * scale));
                const h = Math.max(1, Math.round(el.videoHeight * scale));
                if (canvas.width !== w) canvas.width = w;
                if (canvas.height !== h) canvas.height = h;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (ctx) {
                  ctx.drawImage(el, 0, 0, w, h);
                  const imageData = ctx.getImageData(0, 0, w, h);
                  const code = jsQr(imageData.data, w, h, { inversionAttempts: 'dontInvert' });
                  if (code?.data && handleDecodedText(code.data)) return;
                }
              }
            } catch {
              // If native detector fails at runtime, seamlessly switch to jsQR
              if (!jsQr) {
                try {
                  jsQr = await ensureJsQr();
                } catch {
                  // Ignore and retry next tick
                }
              }
            }
          }

          if (activeRef.current && !cancelled) {
            // Throttle to ~8 fps so phones stay cool and responsive
            scanTimerRef.current = window.setTimeout(() => {
              void scanLoop();
            }, 125);
          }
        };

        void scanLoop();
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraState('denied');
        } else {
          setCameraState('unavailable');
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, stopCamera, handleDecodedText, ensureJsQr]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDecodingImage(true);
    setErrorMsg('');
    lastInvalidRef.current = '';

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      const maxSide = 960;
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();

      const jsQr = await ensureJsQr();
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQr(imageData.data, canvas.width, canvas.height, {
        inversionAttempts: 'attemptBoth',
      });

      if (!code?.data) {
        setErrorMsg("Couldn't find a QR code in that image. Try a clearer screenshot.");
        return;
      }

      handleDecodedText(code.data);
    } catch {
      setErrorMsg("Couldn't read that image. Please try another QR photo.");
    } finally {
      setDecodingImage(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Scan UPI QR Code"
      subtitle="Point at a merchant's QR code or upload a photo."
      maxWidthClass="md:max-w-[440px]"
    >
      <div className="space-y-4">
        {/* Camera viewfinder */}
        <div className="relative aspect-square w-full overflow-hidden rounded-[24px] bg-[#141116]">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-full w-full object-cover transition-opacity duration-200 ${
              cameraState === 'active' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

          {/* Viewfinder corner frame */}
          {cameraState === 'active' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative h-56 w-56 rounded-3xl">
                <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-4 border-t-4 border-pocket-400" />
                <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-4 border-t-4 border-pocket-400" />
                <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-4 border-l-4 border-pocket-400" />
                <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-4 border-r-4 border-pocket-400" />
              </div>
            </div>
          )}

          {/* Torch toggle */}
          {cameraState === 'active' && torchSupported && (
            <button
              type="button"
              onClick={() => void toggleTorch()}
              aria-label={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
              className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white"
            >
              {torchOn ? <FlashlightOff className="h-4.5 w-4.5" /> : <Flashlight className="h-4.5 w-4.5" />}
            </button>
          )}

          {/* Starting / Permission / Unavailable states */}
          {cameraState !== 'active' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
                <Camera className="h-6 w-6 text-pocket-300" />
              </div>
              {cameraState === 'starting' && (
                <p className="text-sm font-semibold text-white/85">Opening camera…</p>
              )}
              {cameraState === 'denied' && (
                <>
                  <p className="text-sm font-bold">Camera access blocked</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/70">
                    Allow camera access in your browser settings, or upload a QR photo below.
                  </p>
                </>
              )}
              {cameraState === 'unavailable' && (
                <>
                  <p className="text-sm font-bold">No camera available</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/70">
                    Upload a screenshot or photo of the merchant&apos;s UPI QR code below.
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Inline error feedback */}
        {errorMsg && (
          <div
            className="flex items-start gap-2 rounded-2xl bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Upload QR photo fallback */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleUploadImage(e)}
          className="hidden"
        />
        <button
          type="button"
          disabled={decodingImage}
          onClick={() => fileInputRef.current?.click()}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-muted)] disabled:opacity-60"
        >
          <ImageUp className="h-4.5 w-4.5 text-pocket-500" />
          <span>{decodingImage ? 'Reading QR photo…' : 'Upload QR photo'}</span>
        </button>

        {/* Privacy note */}
        <div className="flex items-start gap-2 rounded-2xl bg-[var(--bg-surface-muted)]/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pocket-500" />
          <span>
            Scanning runs locally on your device. Camera frames and photos are never uploaded.
          </span>
        </div>
      </div>
    </ModalSheet>
  );
}
