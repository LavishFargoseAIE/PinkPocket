import { ModalSheet } from './ModalSheet';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
}: ConfirmDialogProps) {
  return (
    <ModalSheet open={open} onClose={onClose} title={title} maxWidthClass="md:max-w-[400px]">
      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>
      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          className="h-12 flex-1 rounded-2xl bg-[var(--bg-surface-muted)] px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:opacity-90"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`h-12 flex-1 rounded-2xl px-5 text-sm font-semibold text-white transition-transform active:scale-[0.98] ${
            destructive
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-pocket-500 hover:bg-pocket-600'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </ModalSheet>
  );
}
