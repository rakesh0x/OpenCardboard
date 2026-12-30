import { describe, expect, it } from 'vitest';
import { atempoFilters } from './audio-tempo.ts';

const cases: Array<[number, string[]]> = [
  [0.1, ['atempo=0.5000', 'atempo=0.5000', 'atempo=0.5000', 'atempo=0.8000']],
  [0.5, ['atempo=0.5000']],
  [1, []],
  [3, ['atempo=2.0000', 'atempo=1.5000']],
  [16, ['atempo=2.0000', 'atempo=2.0000', 'atempo=2.0000', 'atempo=2.0000']],
];

describe('atempoFilters', () => {
  it.each(cases)('returns an ffmpeg atempo chain for %sx', (speed, expected) => {
    const filters = atempoFilters(speed);
    expect(filters).toEqual(expected);
    const product = filters.reduce((value, filter) => value * Number(filter.split('=')[1]), 1);
    expect(product).toBeCloseTo(speed, 4);
  });
});
