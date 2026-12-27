import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, QUESTION_BANK_BY_TOPIC } from '../data/questions';
import { TOPICS } from '../data/topics';

describe('Hindi grammar question bank integrity', () => {
  it('contains at least 150 unique questions across all 13 topics', () => {
    expect(TOPICS).toHaveLength(13);
    expect(ALL_QUESTIONS.length).toBeGreaterThanOrEqual(150);

    const ids = new Set(ALL_QUESTIONS.map((q) => q.id));
    expect(ids.size).toBe(ALL_QUESTIONS.length);

    const prompts = new Set(ALL_QUESTIONS.map((q) => q.prompt.trim()));
    expect(prompts.size).toBe(ALL_QUESTIONS.length);
  });

  it('ensures every topic has easy, medium, and hard questions', () => {
    for (const topic of TOPICS) {
      const bank = QUESTION_BANK_BY_TOPIC[topic.id];
      expect(bank.length).toBeGreaterThanOrEqual(12);
      expect(bank.some((q) => q.difficulty === 'easy')).toBe(true);
      expect(bank.some((q) => q.difficulty === 'medium')).toBe(true);
      expect(bank.some((q) => q.difficulty === 'hard')).toBe(true);
    }
  });

  it('ensures every question has 4 unique non-empty options, valid answer index, and explanation', () => {
    for (const q of ALL_QUESTIONS) {
      expect(q.options).toHaveLength(4);
      const trimmed = q.options.map((o) => o.trim());
      expect(trimmed.every((o) => o.length > 0)).toBe(true);
      expect(new Set(trimmed).size).toBe(4);
      expect([0, 1, 2, 3]).toContain(q.correctIndex);
      expect(q.explanation.trim().length).toBeGreaterThan(8);
    }
  });
});
