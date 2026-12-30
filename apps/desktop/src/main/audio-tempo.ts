const MIN_TEMPO = 0.5;
const MAX_TEMPO = 2;

/**
 * ffmpeg's atempo filter is reliable between 0.5x and 2x, so chain stages for
 * clip speeds outside that range (the timeline schema allows 0.1x to 16x).
 */
export function atempoFilters(speed: number): string[] {
  if (!Number.isFinite(speed) || speed <= 0) {
    throw new RangeError(`Invalid clip speed: ${speed}`);
  }
  const filters: string[] = [];
  let remaining = speed;
  while (remaining > MAX_TEMPO) {
    filters.push(`atempo=${MAX_TEMPO.toFixed(4)}`);
    remaining /= MAX_TEMPO;
  }
  while (remaining < MIN_TEMPO) {
    filters.push(`atempo=${MIN_TEMPO.toFixed(4)}`);
    remaining /= MIN_TEMPO;
  }
  if (remaining !== 1) {
    filters.push(`atempo=${remaining.toFixed(4)}`);
  }
  return filters;
}
