import type { GrammarQuestion, TopicId } from '../../types/game.js';
import { sangyaQuestions } from './sangya.js';
import { sarvanamQuestions } from './sarvanam.js';
import { visheshanQuestions } from './visheshan.js';
import { kriyaQuestions } from './kriya.js';
import { kaalQuestions } from './kaal.js';
import { lingVachanQuestions } from './lingVachan.js';
import { paryayvachiQuestions } from './paryayvachi.js';
import { vilomQuestions } from './vilom.js';
import { muhavareQuestions } from './muhavare.js';
import { upsargPratyayQuestions } from './upsargPratyay.js';
import { sandhiQuestions } from './sandhi.js';
import { samasQuestions } from './samas.js';
import { vakyaShuddhiQuestions } from './vakyaShuddhi.js';

export const QUESTION_BANK_BY_TOPIC: Record<TopicId, GrammarQuestion[]> = {
  sangya: sangyaQuestions,
  sarvanam: sarvanamQuestions,
  visheshan: visheshanQuestions,
  kriya: kriyaQuestions,
  kaal: kaalQuestions,
  lingVachan: lingVachanQuestions,
  paryayvachi: paryayvachiQuestions,
  vilom: vilomQuestions,
  muhavare: muhavareQuestions,
  upsargPratyay: upsargPratyayQuestions,
  sandhi: sandhiQuestions,
  samas: samasQuestions,
  vakyaShuddhi: vakyaShuddhiQuestions,
};

export const ALL_QUESTIONS: GrammarQuestion[] = Object.values(QUESTION_BANK_BY_TOPIC).flat();

export const QUESTION_BY_ID: Record<string, GrammarQuestion> = ALL_QUESTIONS.reduce(
  (acc, q) => {
    acc[q.id] = q;
    return acc;
  },
  {} as Record<string, GrammarQuestion>,
);

export function getQuestionsByTopics(enabledTopics: Record<TopicId, boolean>): GrammarQuestion[] {
  const filtered = ALL_QUESTIONS.filter((q) => enabledTopics[q.topic]);
  return filtered.length > 0 ? filtered : ALL_QUESTIONS;
}

export function getSentenceFixQuestions(): GrammarQuestion[] {
  return vakyaShuddhiQuestions;
}

