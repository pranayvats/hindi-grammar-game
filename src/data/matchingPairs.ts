import type { MatchingCategory, MatchingPair } from '../types/game';

export const MATCHING_CATEGORY_LABELS: Record<MatchingCategory, string> = {
  paryayvachi: 'पर्यायवाची शब्द',
  vilom: 'विलोम शब्द',
  muhavare: 'मुहावरे और अर्थ',
};

export const MATCHING_PAIRS: MatchingPair[] = [
  // पर्यायवाची शब्द (10 pairs)
  { id: 'mp-p1', category: 'paryayvachi', left: 'कमल', right: 'जलज', explanation: 'जल में जन्म लेने वाला (कमल) का पर्यायवाची जलज है।' },
  { id: 'mp-p2', category: 'paryayvachi', left: 'सूर्य', right: 'भास्कर', explanation: 'भास्कर, दिनकर और रवि सूर्य के समानार्थी हैं।' },
  { id: 'mp-p3', category: 'paryayvachi', left: 'चंद्रमा', right: 'शशि', explanation: 'शशि, राकेश और सुधाकर चंद्रमा के पर्यायवाची हैं।' },
  { id: 'mp-p4', category: 'paryayvachi', left: 'अग्नि', right: 'पावक', explanation: 'पावक, अनल और दहन अग्नि के समानार्थी हैं।' },
  { id: 'mp-p5', category: 'paryayvachi', left: 'वायु', right: 'अनिल', explanation: 'अनिल और समीर वायु के पर्यायवाची हैं।' },
  { id: 'mp-p6', category: 'paryayvachi', left: 'पृथ्वी', right: 'वसुंधरा', explanation: 'वसुंधरा, धरा और भूमि पृथ्वी के समानार्थी हैं।' },
  { id: 'mp-p7', category: 'paryayvachi', left: 'समुद्र', right: 'रत्नाकर', explanation: 'रत्नाकर और वारिधि समुद्र के पर्यायवाची हैं।' },
  { id: 'mp-p8', category: 'paryayvachi', left: 'बिजली', right: 'दामिनी', explanation: 'दामिनी और चपला बिजली के पर्यायवाची हैं।' },
  { id: 'mp-p9', category: 'paryayvachi', left: 'घोड़ा', right: 'तुरंग', explanation: 'तुरंग, हय और अश्व घोड़े के पर्यायवाची हैं।' },
  { id: 'mp-p10', category: 'paryayvachi', left: 'आँख', right: 'लोचन', explanation: 'लोचन, नयन और चक्षु आँख के पर्यायवाची हैं।' },

  // विलोम शब्द (10 pairs)
  { id: 'mp-v1', category: 'vilom', left: 'आविर्भाव', right: 'तिरोभाव', explanation: 'प्रकट होने का विलोम अदृश्य होना (तिरोभाव) है।' },
  { id: 'mp-v2', category: 'vilom', left: 'उत्थान', right: 'पतन', explanation: 'उन्नति/उठने का विलोम गिरना (पतन) है।' },
  { id: 'mp-v3', category: 'vilom', left: 'जंगम', right: 'स्थावर', explanation: 'चलने वाले का विलोम स्थिर रहने वाला है।' },
  { id: 'mp-v4', category: 'vilom', left: 'कृतज्ञ', right: 'कृतघ्न', explanation: 'उपकार मानने वाले का विलोम उपकार न मानने वाला है।' },
  { id: 'mp-v5', category: 'vilom', left: 'अल्पज्ञ', right: 'सर्वज्ञ', explanation: 'कम जानने वाले का विलोम सब जानने वाला है।' },
  { id: 'mp-v6', category: 'vilom', left: 'आयात', right: 'निर्यात', explanation: 'मँगवाने का विलोम बाहर भेजना है।' },
  { id: 'mp-v7', category: 'vilom', left: 'सापेक्ष', right: 'निरपेक्ष', explanation: 'आधारित/संबद्ध का विलोम तटस्थ/निरपेक्ष है।' },
  { id: 'mp-v8', category: 'vilom', left: 'हर्ष', right: 'विषाद', explanation: 'प्रसन्नता का विपरीतार्थक दुख/विषाद है।' },
  { id: 'mp-v9', category: 'vilom', left: 'सूक्ष्म', right: 'स्थूल', explanation: 'बारीक/अतिछोटे का विलोम बड़ा/स्थूल है।' },
  { id: 'mp-v10', category: 'vilom', left: 'उन्मूलन', right: 'रोपण', explanation: 'जड़ से उखाड़ने का विलोम लगाना/रोपण है।' },

  // मुहावरे और अर्थ (10 pairs)
  { id: 'mp-m1', category: 'muhavare', left: 'नौ दो ग्यारह होना', right: 'भाग जाना', explanation: 'चुपचाप या तेज़ी से भाग जाना।' },
  { id: 'mp-m2', category: 'muhavare', left: 'आँखों का तारा', right: 'बहुत प्यारा', explanation: 'अत्यंत प्रिय व्यक्ति होना।' },
  { id: 'mp-m3', category: 'muhavare', left: 'ईद का चाँद होना', right: 'बहुत दिनों बाद दिखना', explanation: 'लंबे अंतराल के बाद दर्शन देना।' },
  { id: 'mp-m4', category: 'muhavare', left: 'दाँत खट्टे करना', right: 'बुरी तरह हराना', explanation: 'शत्रु को करारी शिकस्त देना।' },
  { id: 'mp-m5', category: 'muhavare', left: 'अँगूठा दिखाना', right: 'साफ़ इनकार करना', explanation: 'सहायता देने से साफ़ मना करना।' },
  { id: 'mp-m6', category: 'muhavare', left: 'लोहे के चने चबाना', right: 'कठिन कार्य करना', explanation: 'अत्यंत श्रमसाध्य कार्य पूरा करना।' },
  { id: 'mp-m7', category: 'muhavare', left: 'कान भरना', right: 'किसी के विरुद्ध भड़काना', explanation: 'किसी के विरुद्ध दूसरे को भड़काना।' },
  { id: 'mp-m8', category: 'muhavare', left: 'गागर में सागर भरना', right: 'संक्षेप में गहन बात', explanation: 'थोड़े शब्दों में बहुत कुछ कहना।' },
  { id: 'mp-m9', category: 'muhavare', left: 'गुदड़ी का लाल', right: 'निर्धन घर का गुणी', explanation: 'साधारण परिस्थिति में असाधारण प्रतिभा।' },
  { id: 'mp-m10', category: 'muhavare', left: 'काठ का उल्लू', right: 'मूर्ख व्यक्ति', explanation: 'अत्यंत नासमझ मनुष्य होना।' },
];

