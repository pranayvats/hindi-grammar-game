import type { GrammarQuestion, TopicId } from '../../types/game';
import { sangyaQuestions } from './sangya';
import { sarvanamQuestions } from './sarvanam';
import { visheshanQuestions } from './visheshan';
import { kriyaQuestions } from './kriya';
import { kaalQuestions } from './kaal';
import { lingVachanQuestions } from './lingVachan';
import { paryayvachiQuestions } from './paryayvachi';
import { vilomQuestions } from './vilom';
import { muhavareQuestions } from './muhavare';
import { upsargPratyayQuestions } from './upsargPratyay';
import { sandhiQuestions } from './sandhi';
import { samasQuestions } from './samas';
import { vakyaShuddhiQuestions } from './vakyaShuddhi';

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
