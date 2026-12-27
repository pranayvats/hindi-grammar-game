import type { TopicId, TopicMeta, Difficulty } from '../types/game.js';

export const TOPICS: TopicMeta[] = [
  {
    id: 'sangya',
    name: 'संज्ञा',
    description: 'व्यक्तिवाचक, जातिवाचक, भाववाचक, द्रव्यवाचक और समूहवाचक संज्ञा।',
    enabledByDefault: true,
  },
  {
    id: 'sarvanam',
    name: 'सर्वनाम',
    description: 'पुरुषवाचक, निश्चयवाचक, अनिश्चयवाचक, संबंधवाचक, प्रश्नवाचक और निजवाचक।',
    enabledByDefault: true,
  },
  {
    id: 'visheshan',
    name: 'विशेषण',
    description: 'गुणवाचक, संख्यावाचक, परिमाणवाचक, सार्वनामिक विशेषण और अवस्थाएँ।',
    enabledByDefault: true,
  },
  {
    id: 'kriya',
    name: 'क्रिया',
    description: 'सकर्मक, अकर्मक, प्रेरणार्थक, संयुक्त, पूर्वकालिक और नामधातु क्रिया।',
    enabledByDefault: true,
  },
  {
    id: 'kaal',
    name: 'काल',
    description: 'भूतकाल, वर्तमान काल और भविष्यत् काल के प्रमुख उपभेद।',
    enabledByDefault: true,
  },
  {
    id: 'lingVachan',
    name: 'लिंग एवं वचन',
    description: 'पुल्लिंग-स्त्रीलिंग परिवर्तन, नित्य पुल्लिंग/स्त्रीलिंग और एकवचन-बहुवचन।',
    enabledByDefault: true,
  },
  {
    id: 'paryayvachi',
    name: 'पर्यायवाची शब्द',
    description: 'प्रमुख शब्दों के सटीक समानार्थी और पर्यायवाची शब्द।',
    enabledByDefault: true,
  },
  {
    id: 'vilom',
    name: 'विलोम शब्द',
    description: 'तत्सम और तद्भव शब्दों के मानक विपरीतार्थक शब्द।',
    enabledByDefault: true,
  },
  {
    id: 'muhavare',
    name: 'मुहावरे',
    description: 'कक्षा 8 के प्रमुख मुहावरे, उनके अर्थ और उचित संदर्भ।',
    enabledByDefault: true,
  },
  {
    id: 'upsargPratyay',
    name: 'उपसर्ग एवं प्रत्यय',
    description: 'संस्कृत, हिंदी और आगत उपसर्ग तथा कृत् एवं तद्धित प्रत्यय।',
    enabledByDefault: true,
  },
  {
    id: 'sandhi',
    name: 'संधि',
    description: 'स्वर, व्यंजन और विसर्ग संधि के नियम व संधि-विच्छेद।',
    enabledByDefault: true,
  },
  {
    id: 'samas',
    name: 'समास',
    description: 'अव्ययीभाव, तत्पुरुष, कर्मधारय, द्विगु, द्वंद्व और बहुव्रीहि समास।',
    enabledByDefault: true,
  },
  {
    id: 'vakyaShuddhi',
    name: 'वाक्य शुद्धि',
    description: 'लिंग, वचन, कारक, वर्तनी और पदक्रम संबंधी अशुद्धियों का सुधार।',
    enabledByDefault: true,
  },
];

export const TOPIC_MAP: Record<TopicId, TopicMeta> = TOPICS.reduce(
  (acc, topic) => {
    acc[topic.id] = topic;
    return acc;
  },
  {} as Record<TopicId, TopicMeta>,
);

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'सरल',
  medium: 'मध्यम',
  hard: 'कठिन',
};

export const MODE_LABELS = {
  practice: 'अभ्यास',
  mahayuddh: 'महायुद्ध',
  timeChallenge: 'समय चुनौती',
  wordMatching: 'शब्द मिलान',
  sentenceFix: 'वाक्य सुधार',
} as const;

export function getDefaultEnabledTopics(): Record<TopicId, boolean> {
  return TOPICS.reduce(
    (acc, t) => {
      acc[t.id] = t.enabledByDefault;
      return acc;
    },
    {} as Record<TopicId, boolean>,
  );
}

