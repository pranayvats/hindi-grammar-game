import { describe, expect, it } from 'vitest';
import {
  BASE_POINTS,
  calculateQuestionPoints,
  getMultiplierForStreak,
  sanitizeNickname,
  selectMahayuddhQuestions,
} from '../lib/scoring';
import { ALL_QUESTIONS } from '../data/questions';

describe('scoring system', () => {
  it('uses exact base points for each difficulty', () => {
    expect(BASE_POINTS.easy).toBe(100);
    expect(BASE_POINTS.medium).toBe(150);
    expect(BASE_POINTS.hard).toBe(200);
  });

  it('applies exact streak multipliers at 3, 5, and 10 consecutive answers', () => {
    expect(getMultiplierForStreak(0)).toBe(1);
    expect(getMultiplierForStreak(2)).toBe(1);
    expect(getMultiplierForStreak(3)).toBe(1.25);
    expect(getMultiplierForStreak(4)).toBe(1.25);
    expect(getMultiplierForStreak(5)).toBe(1.5);
    expect(getMultiplierForStreak(9)).toBe(1.5);
    expect(getMultiplierForStreak(10)).toBe(2);
    expect(getMultiplierForStreak(15)).toBe(2);
  });

  it('calculates points accurately and returns 0 on wrong answer', () => {
    expect(calculateQuestionPoints('easy', 1, true)).toEqual({ points: 100, multiplier: 1 });
    expect(calculateQuestionPoints('medium', 3, true)).toEqual({ points: 188, multiplier: 1.25 });
    expect(calculateQuestionPoints('hard', 5, true)).toEqual({ points: 300, multiplier: 1.5 });
    expect(calculateQuestionPoints('hard', 10, true)).toEqual({ points: 400, multiplier: 2 });
    expect(calculateQuestionPoints('hard', 0, false)).toEqual({ points: 0, multiplier: 1 });
  });

  it('builds a 15-question Mahayuddh with 5 easy, 5 medium, and 5 hard in ascending order', () => {
    const selected = selectMahayuddhQuestions(ALL_QUESTIONS, 42);
    expect(selected).toHaveLength(15);
    expect(selected.slice(0, 5).every((q) => q.difficulty === 'easy')).toBe(true);
    expect(selected.slice(5, 10).every((q) => q.difficulty === 'medium')).toBe(true);
    expect(selected.slice(10, 15).every((q) => q.difficulty === 'hard')).toBe(true);
    const ids = new Set(selected.map((q) => q.id));
    expect(ids.size).toBe(15);
  });

  it('sanitizes Hindi and Latin nicknames safely', () => {
    expect(sanitizeNickname('आरव_8C').valid).toBe(true);
    expect(sanitizeNickname('Pranay Vats').valid).toBe(true);
    expect(sanitizeNickname('a').valid).toBe(false);
    expect(sanitizeNickname('<b>bad</b>').valid).toBe(false);
    expect(sanitizeNickname('admin').valid).toBe(false);
    expect(sanitizeNickname('9876543210').valid).toBe(false);
    expect(sanitizeNickname('Player9876543210').valid).toBe(false);
  });
});

