export const MIN_CV_PAGE_TIME_MS = 1200;
export const CV_COOLDOWN_MS = 2000;

/**
 * Verify that a CV trigger came from a real, human-paced interaction.
 */
export function isCvRequestAllowed({
  isTrusted = false,
  elapsedMs = 0,
  hasInteracted = false,
  lastTriggeredAt = 0,
  now = Date.now(),
} = {}) {
  if (!isTrusted) return false;
  if (!hasInteracted) return false;
  if (elapsedMs < MIN_CV_PAGE_TIME_MS) return false;
  if (lastTriggeredAt > 0 && now - lastTriggeredAt < CV_COOLDOWN_MS) return false;
  return true;
}
