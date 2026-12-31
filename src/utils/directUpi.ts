import { DirectUpiApp } from '../types';

export const DIRECT_UPI_APPS: Record<DirectUpiApp, { label: string; packageName: string }> = {
  'google-pay': { label: 'Google Pay', packageName: 'com.google.android.apps.nbu.paisa.user' },
  phonepe: { label: 'PhonePe', packageName: 'com.phonepe.app' },
  paytm: { label: 'Paytm', packageName: 'net.one97.paytm' },
};

export function canOpenDirectUpiApp(): boolean {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent) && /Chrome\//i.test(navigator.userAgent);
}

/** Best effort on Android Chrome. The browser may decline to launch the app. */
export function openDirectUpiApp(app: DirectUpiApp): void {
  if (!canOpenDirectUpiApp()) return;
  const fallback = encodeURIComponent(window.location.href);
  const intent = `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${DIRECT_UPI_APPS[app].packageName};S.browser_fallback_url=${fallback};end`;
  const link = document.createElement('a');
  link.href = intent;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
