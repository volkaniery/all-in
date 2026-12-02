import { track } from '@vercel/analytics';

export function trackGameEvent(
  name: string,
  data?: Record<string, string | number | boolean>,
): void {
  try {
    track(name, data);
  } catch {
    // Ignore if blocked by privacy extensions or offline
  }
}
