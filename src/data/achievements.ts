import type { AchievementDef } from '../types/game';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'vyakaran_visheshagya',
    title: 'व्याकरण विशेषज्ञ',
    description: 'विभिन्न व्याकरण विषयों में गहरी पकड़ और सटीकता का प्रमाण।',
    criteriaText: 'कम से कम 5 अलग विषयों में 80% या अधिक सटीकता प्राप्त करें (प्रति विषय 3+ प्रश्न)।',
    icon: 'Crown',
  },
  {
    id: 'shabd_samrat',
    title: 'शब्द सम्राट',
    description: 'पर्यायवाची, विलोम और मुहावरों के मिलान में महारत।',
    criteriaText: 'शब्द मिलान के 3 दौर सफलतापूर्वक पूरे करें।',
    icon: 'BookOpen',
  },
  {
    id: 'samay_vijeta',
    title: 'समय विजेता',
    description: 'समय के दबाव में शांत रहकर तेज़ी से सही उत्तर देने का कौशल।',
    criteriaText: 'समय चुनौती में 60 सेकंड के भीतर 10 या अधिक सही उत्तर दें।',
    icon: 'Timer',
  },
  {
    id: 'ajey_khiladi',
    title: 'अजेय खिलाड़ी',
    description: 'बिना रुके लगातार सही उत्तरों की अद्वितीय श्रृंखला।',
    criteriaText: 'किसी भी मोड में लगातार 10 सही उत्तर (2× गुणक) प्राप्त करें।',
    icon: 'Flame',
  },
  {
    id: 'abhyas_veer',
    title: 'अभ्यास वीर',
    description: 'निरंतर अभ्यास से ही भाषा पर अधिकार प्राप्त होता है।',
    criteriaText: 'अभ्यास मोड में कुल 25 या अधिक प्रश्न हल करें।',
    icon: 'Target',
  },
  {
    id: 'shat_pratishat',
    title: 'शत-प्रतिशत',
    description: 'एक भी गलती किए बिना पूर्ण अंक अर्जित करने की उपलब्धि।',
    criteriaText: 'महायुद्ध या वाक्य सुधार में 100% सटीकता प्राप्त करें (कम से कम 5 प्रश्न)।',
    icon: 'Award',
  },
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = ACHIEVEMENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, AchievementDef>,
);
