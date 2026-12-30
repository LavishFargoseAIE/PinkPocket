import React, { useEffect, useState } from 'react';
import {
  ENVELOPE_ICON_PRESETS,
  ENVELOPE_TONES,
  TONE_LIST,
  inferToneForIcon,
} from '../../constants/envelopes';
import { Envelope, EnvelopeTone } from '../../types';
import { formatINR, parseAmountInput } from '../../utils/currency';
import { ModalSheet } from '../ui/ModalSheet';

interface EnvelopeFormSheetProps {
  open: boolean;
  editingEnvelope?: Envelope | null;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    icon: string;
    weeklyBudget: number;
    tone: EnvelopeTone;
  }) => void;
}

export function EnvelopeFormSheet({
  open,
  editingEnvelope,
  onClose,
  onSubmit,
}: EnvelopeFormSheetProps) {
  const isEditing = Boolean(editingEnvelope);

  const [name, setName] = useState('');
  const [budgetText, setBudgetText] = useState('');
  const [icon, setIcon] = useState('🍔');
  const [tone, setTone] = useState<EnvelopeTone>('peach');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingEnvelope) {
      setName(editingEnvelope.name);
      setBudgetText(String(editingEnvelope.weeklyBudget));
      setIcon(editingEnvelope.icon);
      setTone(editingEnvelope.tone ?? inferToneForIcon(editingEnvelope.icon));
    } else {
      setName('');
      setBudgetText('');
      setIcon('🍔');
      setTone('peach');
    }
    setError('');
  }, [open, editingEnvelope]);

  const handleSelectIcon = (emoji: string, defaultTone: EnvelopeTone) => {
    setIcon(emoji);
    setTone(defaultTone);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedBudget = parseAmountInput(budgetText);

    if (!trimmedName) {
      setError('Give your envelope a name.');
      return;
    }
    if (!Number.isFinite(parsedBudget) || parsedBudget <= 0) {
      setError('Enter a weekly budget greater than ₹0.');
      return;
    }

    onSubmit({
      name: trimmedName,
      icon,
      weeklyBudget: parsedBudget,
      tone,
    });
    onClose();
  };

  const previewTone = ENVELOPE_TONES[tone];
  const parsedPreview = parseAmountInput(budgetText);

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Envelope' : 'Create Envelope'}
      subtitle={
        isEditing
          ? 'Update your weekly target, name, or icon.'
          : 'Set a weekly cash limit for a category.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Live tactile preview */}
        <div
          className={`envelope-flap flex items-center gap-3 rounded-[20px] border bg-gradient-to-b px-4 py-3 ${previewTone.cardBg} ${previewTone.borderTint}`}
        >
          <div
            className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-2xl ${previewTone.iconBg}`}
            aria-hidden="true"
          >
            {icon}
          </div>
          <div className="relative z-10 min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
              {name.trim() || 'Envelope Name'}
            </p>
            <p className="tabular-nums text-xl font-extrabold text-[var(--text-primary)]">
              {Number.isFinite(parsedPreview) && parsedPreview > 0
                ? formatINR(parsedPreview)
                : '₹0'}
              <span className="ml-1 text-xs font-medium text-[var(--text-secondary)]">/week</span>
            </p>
          </div>
        </div>

        {/* Name */}
        <div>
          <label
            htmlFor="envelope-name"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]"
          >
            Name
          </label>
          <input
            id="envelope-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Food, Travel, Coffee"
            maxLength={40}
            className="h-12 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pocket-500 focus:outline-none"
          />
        </div>

        {/* Weekly Budget */}
        <div>
          <label
            htmlFor="envelope-budget"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]"
          >
            Weekly budget
          </label>
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-4 text-lg font-bold text-[var(--text-secondary)]">
              ₹
            </span>
            <input
              id="envelope-budget"
              type="number"
              inputMode="decimal"
              min="1"
              step="any"
              value={budgetText}
              onChange={(e) => {
                setBudgetText(e.target.value);
                if (error) setError('');
              }}
              placeholder="2000"
              className="tabular-nums h-12 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-9 pr-4 text-base font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pocket-500 focus:outline-none"
            />
          </div>
          {/* Quick budget presets */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[500, 1000, 1500, 2000, 3000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setBudgetText(String(preset));
                  if (error) setError('');
                }}
                className="rounded-full bg-[var(--bg-surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                {formatINR(preset)}
              </button>
            ))}
          </div>
        </div>

        {/* Choose icon */}
        <div>
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Choose icon
          </span>
          <div className="grid grid-cols-5 gap-2">
            {ENVELOPE_ICON_PRESETS.map((preset) => {
              const selected = icon === preset.emoji;
              return (
                <button
                  key={preset.emoji}
                  type="button"
                  onClick={() => handleSelectIcon(preset.emoji, preset.defaultTone)}
                  title={preset.label}
                  aria-label={`${preset.label} icon`}
                  aria-pressed={selected}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-2.5 transition-all ${
                    selected
                      ? 'border-pocket-500 bg-pocket-50 scale-[1.03] dark:bg-pocket-900/35'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="text-xl" aria-hidden="true">
                    {preset.emoji}
                  </span>
                  <span className="max-w-full truncate px-1 text-[10px] font-medium text-[var(--text-secondary)]">
                    {preset.shortLabel ?? preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Envelope paper tint */}
        <div>
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Envelope color
          </span>
          <div className="flex flex-wrap gap-2.5">
            {TONE_LIST.map((item) => {
              const selected = tone === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTone(item.id)}
                  aria-label={`${item.label} color`}
                  aria-pressed={selected}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition-transform ${
                    selected
                      ? 'scale-110 ring-2 ring-offset-2 ring-pocket-500 ring-offset-[var(--bg-surface)]'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: item.swatch }}
                />
              );
            })}
          </div>
        </div>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="h-13 w-full rounded-2xl bg-pocket-500 px-6 text-[15px] font-bold text-white shadow-sm transition-all hover:bg-pocket-600 active:scale-[0.985]"
        >
          {isEditing ? 'Save Changes' : 'Create Envelope'}
        </button>
      </form>
    </ModalSheet>
  );
}
