import { describe, expect, it } from 'vitest';
import {
  createCompetitiveSession,
  verifyAndScoreSubmission,
  verifySessionToken,
  createSessionToken,
} from '../lib/server/sessionEngine';
import { QUESTION_BY_ID } from '../data/questions';
import { permuteOptions } from '../lib/scoring';

describe('server-side competitive session security', () => {
  it('does not leak correctIndex inside public session questions', () => {
    const session = createCompetitiveSession('mahayuddh');
    expect(session.questions).toHaveLength(15);
    for (const q of session.questions) {
      expect('correctIndex' in q).toBe(false);
      expect('explanation' in q).toBe(false);
    }
  });

  it('rejects early partial timed submissions, including an empty answer list', () => {
    const session = createCompetitiveSession('timeChallenge');
    expect(verifyAndScoreSubmission({sessionToken: session.sessionToken, nickname: 'शब्दवीर', answers: []}).ok).toBe(false);
  });

  it('rejects a reordered or incomplete match even with an authentic token', () => {
    const session = createCompetitiveSession('mahayuddh');
    const payload = verifySessionToken(session.sessionToken)!;
    const token = createSessionToken({...payload, issuedAt: Date.now() - 30_000});
    const answers = payload.questionIds.map(questionId => ({questionId, selectedIndex: 0}));
    expect(verifyAndScoreSubmission({sessionToken: token, nickname: 'शब्दवीर', answers: answers.slice(1)}).ok).toBe(false);
    expect(verifyAndScoreSubmission({sessionToken: token, nickname: 'शब्दवीर', answers: answers.reverse()}).ok).toBe(false);
  });

  it('rejects tampered session tokens', () => {
    const session = createCompetitiveSession('mahayuddh');
    const tampered = `${session.sessionToken}x`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it('calculates exact score on the server and blocks replay submissions', async () => {
    const session = createCompetitiveSession('mahayuddh');
    const payload = verifySessionToken(session.sessionToken);
    expect(payload).not.toBeNull();

    // Build all-correct answers using server seed (test helper only)
    const answers = payload!.questionIds.map((id, idx) => {
      const q = QUESTION_BY_ID[id];
      const perm = permuteOptions(q, payload!.seed, idx);
      return { questionId: id, selectedIndex: perm.correctIndex };
    });

    // Wait > 5.5s? Instead call verifyAndScoreSubmission with issuedAt aged inside a crafted token test
    const { createSessionToken } = await import('../lib/server/sessionEngine');
    const agedToken = createSessionToken({
      ...payload!,
      issuedAt: Date.now() - 30_000,
      expiresAt: Date.now() + 60_000,
    });

    const first = verifyAndScoreSubmission({
      sessionToken: agedToken,
      nickname: 'प्रणय_8C',
      answers,
    });
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.data.correctCount).toBe(15);
      expect(first.data.accuracy).toBe(100);
      expect(first.data.highestStreak).toBe(15);
      expect(first.data.score).toBeGreaterThan(3000);
    }

    // Second submission with same session id must be rejected (409 Conflict)
    const replay = verifyAndScoreSubmission({
      sessionToken: agedToken,
      nickname: 'प्रणय_8C',
      answers,
    });
    expect(replay.ok).toBe(false);
    if (!replay.ok) {
      expect(replay.status).toBe(409);
    }
  });
});

