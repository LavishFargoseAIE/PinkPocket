import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Lock, Smartphone, Sparkles, WalletCards } from 'lucide-react';
import { SUGGESTED_ENVELOPES, SuggestedEnvelope } from '../../constants/envelopes';
import { CreateEnvelopeInput } from '../../hooks/useAppStore';
import { formatINR } from '../../utils/currency';

interface OnboardingFlowProps {
  onComplete: (initialEnvelopes: CreateEnvelopeInput[]) => void;
}

const SLIDES = [
  {
    id: 'envelopes',
    badge: 'PinkPocket',
    title: 'Meet your digital envelopes.',
    description: 'Give every rupee a purpose.',
    detail:
      'Split your weekly spending into calm, simple envelopes so you always know what is left to spend.',
    emoji: '💌',
    icon: WalletCards,
    accent: 'from-[#ffe1ea] via-[#fff2f6] to-white dark:from-[#3d1e2e] dark:via-[#24161e] dark:to-[#1b181e]',
  },
  {
    id: 'privacy',
    badge: '100% Private',
    title: 'Your money stays in your bank.',
    description: 'We never connect to your bank account or store your money.',
    detail:
      'No bank logins, no UPI PINs, no automatic transaction scraping. Everything stays locally on your device.',
    emoji: '🔒',
    icon: Lock,
    accent: 'from-[#d7f2e6] via-[#effaf5] to-white dark:from-[#1b352c] dark:via-[#14231e] dark:to-[#1b181e]',
  },
  {
    id: 'upi',
    badge: 'Pay Your Way',
    title: 'Pay with UPI.',
    description: 'Choose an envelope, enter an amount, pay through your UPI app, and come back.',
    detail:
      'We open your preferred UPI app with the amount ready, then update your envelope only after you confirm.',
    emoji: '📲',
    icon: Smartphone,
    accent: 'from-[#dbeafe] via-[#eff6ff] to-white dark:from-[#1d2e44] dark:via-[#151f2c] dark:to-[#1b181e]',
  },
];

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(0); // 0..2 slides, 3 = create first envelope
  const [items, setItems] = useState<SuggestedEnvelope[]>(() =>
    SUGGESTED_ENVELOPES.map((s) => ({ ...s }))
  );

  const isSetupStep = step === SLIDES.length;

  const toggleItem = (idx: number) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, selected: !item.selected } : item))
    );
  };

  const updateBudget = (idx: number, raw: string) => {
    const value = Number(raw);
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? { ...item, weeklyBudget: Number.isFinite(value) && value >= 0 ? value : 0 }
          : item
      )
    );
  };

  const updateName = (idx: number, name: string) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, name } : item)));
  };

  const selectedItems = items.filter((item) => item.selected && item.name.trim() && item.weeklyBudget > 0);
  const totalWeekly = selectedItems.reduce((sum, item) => sum + item.weeklyBudget, 0);

  const handleFinish = () => {
    onComplete(
      selectedItems.map((item) => ({
        name: item.name.trim(),
        icon: item.icon,
        weeklyBudget: item.weeklyBudget,
        tone: item.tone,
      }))
    );
  };

  if (isSetupStep) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] px-5 py-6 pt-safe pb-safe">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
          <div className="mb-5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(SLIDES.length - 1)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-xs hover:text-[var(--text-primary)]"
              aria-label="Back"
            >
              <ArrowLeft className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() => onComplete([])}
              className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Skip for now
            </button>
          </div>

          <div className="animate-slide-up flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pocket-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-pocket-600 dark:bg-pocket-900/40 dark:text-pocket-300">
              <Sparkles className="h-3 w-3" />
              Weekly setup
            </span>
            <h1 className="mt-3 text-[28px] font-extrabold leading-tight tracking-tight text-[var(--text-primary)]">
              Create your first envelope
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Pick the categories you want to start with. You can customize any name or amount.
            </p>

            <div className="mt-5 space-y-2.5">
              {items.map((item, idx) => (
                <div
                  key={`${item.icon}-${idx}`}
                  className={`flex items-center gap-3 rounded-2xl border p-3 transition-all ${
                    item.selected
                      ? 'border-pocket-300 bg-[var(--bg-surface)] shadow-xs dark:border-pocket-800'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 opacity-70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(idx)}
                    aria-pressed={item.selected}
                    aria-label={`${item.selected ? 'Deselect' : 'Select'} ${item.name}`}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      item.selected
                        ? 'border-pocket-500 bg-pocket-500 text-white'
                        : 'border-[var(--border-strong)] bg-transparent'
                    }`}
                  >
                    {item.selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </button>

                  <span className="text-xl" aria-hidden="true">
                    {item.icon}
                  </span>

                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => updateName(idx, e.target.value)}
                    aria-label={`Envelope name ${idx + 1}`}
                    className="min-w-0 flex-1 bg-transparent text-sm font-bold text-[var(--text-primary)] focus:outline-none"
                  />

                  <div className="flex shrink-0 items-center rounded-xl bg-[var(--bg-canvas)] px-2.5 py-1.5">
                    <span className="mr-0.5 text-xs font-bold text-[var(--text-muted)]">₹</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={item.weeklyBudget || ''}
                      onChange={(e) => updateBudget(idx, e.target.value)}
                      aria-label={`${item.name} weekly budget`}
                      className="tabular-nums w-16 bg-transparent text-right text-sm font-bold text-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-3 pt-2">
            <div className="flex items-center justify-between px-1 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {selectedItems.length} {selectedItems.length === 1 ? 'envelope' : 'envelopes'} selected
              </span>
              <span className="tabular-nums font-bold text-[var(--text-primary)]">
                {formatINR(totalWeekly)} / week
              </span>
            </div>

            <button
              type="button"
              onClick={handleFinish}
              className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-pocket-500 px-6 text-[15px] font-bold text-white shadow-sm transition-all hover:bg-pocket-600 active:scale-[0.985]"
            >
              <span>
                {selectedItems.length > 0 ? 'Start with these envelopes' : 'Start with empty pocket'}
              </span>
              <ArrowRight className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const slide = SLIDES[step];
  const SlideIcon = slide.icon;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] px-5 py-6 pt-safe pb-safe">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-pocket-500 text-white shadow-xs">
              <WalletCards className="h-4 w-4" strokeWidth={2.3} />
            </div>
            <span className="text-sm font-extrabold tracking-tight text-[var(--text-primary)]">
              PinkPocket
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStep(SLIDES.length)}
            className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Skip
          </button>
        </div>

        {/* Animated Slide */}
        <div key={slide.id} className="animate-scale-in flex flex-1 flex-col justify-center py-8">
          <div
            className={`envelope-flap surface-card mx-auto flex w-full flex-col items-center rounded-[32px] bg-gradient-to-b px-7 py-12 text-center ${slide.accent}`}
          >
            <div className="relative z-10 mb-5 flex h-20 w-20 items-center justify-center rounded-[26px] bg-white/90 text-4xl shadow-sm dark:bg-black/30">
              <span aria-hidden="true">{slide.emoji}</span>
            </div>

            <span className="relative z-10 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--text-secondary)] dark:bg-white/10">
              <SlideIcon className="h-3 w-3" />
              {slide.badge}
            </span>

            <h1 className="relative z-10 mt-4 text-[28px] font-extrabold leading-[1.15] tracking-tight text-[var(--text-primary)]">
              {slide.title}
            </h1>
            <p className="relative z-10 mt-2.5 text-base font-semibold text-[var(--text-primary)]/85">
              {slide.description}
            </p>
            <p className="relative z-10 mt-3 max-w-[290px] text-sm leading-relaxed text-[var(--text-secondary)]">
              {slide.detail}
            </p>
          </div>
        </div>

        {/* Dots + Next button */}
        <div className="space-y-5">
          <div className="flex items-center justify-center gap-2" aria-label="Onboarding progress">
            {SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === step
                    ? 'w-7 bg-pocket-500'
                    : 'w-2 bg-black/15 hover:bg-black/25 dark:bg-white/20'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-pocket-500 px-6 text-[15px] font-bold text-white shadow-sm transition-all hover:bg-pocket-600 active:scale-[0.985]"
          >
            <span>{step === SLIDES.length - 1 ? 'Create your first envelope' : 'Continue'}</span>
            <ArrowRight className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
