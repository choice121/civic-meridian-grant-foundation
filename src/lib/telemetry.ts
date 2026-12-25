/**
 * Lightweight PostHog & Sentry integration hooks.
 * Activate safely by supplying VITE_POSTHOG_KEY / VITE_SENTRY_DSN in environment variables.
 * No-ops cleanly in local development with zero console noise.
 */

export function trackEvent(eventName: string, properties?: Record<string, string | number | boolean>): void {
  const win = window as unknown as { posthog?: { capture?: (e: string, p?: Record<string, unknown>) => void } };
  if (typeof window !== 'undefined' && win.posthog?.capture) {
    win.posthog.capture(eventName, properties);
  }
}

export function captureException(error: unknown, context?: Record<string, string>): void {
  const win = window as unknown as { Sentry?: { captureException?: (e: unknown, c?: unknown) => void } };
  if (typeof window !== 'undefined' && win.Sentry?.captureException) {
    win.Sentry.captureException(error, { extra: context });
  }
}
