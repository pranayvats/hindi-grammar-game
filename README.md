# व्याकरण महायुद्ध — खेलो, सीखो, जीतो!

कक्षा 8 ICSE हिंदी व्याकरण के लिए तैयार किया गया एक आधुनिक, इंटरैक्टिव शैक्षिक खेल।  
**Made by Pranay Vats (8C)**

## मुख्य विशेषताएँ

- **5 इंटरैक्टिव खेल मोड**
  - **अभ्यास**: किसी भी व्याकरण विषय का चुनाव करें, असीमित समय में हल करें और हर उत्तर की स्पष्ट व्याख्या देखें।
  - **महायुद्ध**: 5 सरल, 5 मध्यम और 5 कठिन — कुल 15 प्रश्नों का प्रतिस्पर्धात्मक मुकाबला।
  - **समय चुनौती**: 60 सेकंड में अधिकतम सही उत्तर देने की चुनौती।
  - **शब्द मिलान**: पर्यायवाची, विलोम और मुहावरों के जोड़े मिलाने वाला ड्रैग-एंड-ड्रॉप और टैप-टू-सेलेक्ट खेल।
  - **वाक्य सुधार**: अशुद्ध वाक्य का शुद्ध रूप पहचानें और सुधरे हुए अंश का स्पष्ट हाइलाइट व नियम देखें।
- **13 अलग-अलग संपादन योग्य प्रश्न बैंक (कुल 156 प्रश्न)**: संज्ञा, सर्वनाम, विशेषण, क्रिया, काल, लिंग एवं वचन, पर्यायवाची शब्द, विलोम शब्द, मुहावरे, उपसर्ग एवं प्रत्यय, संधि, समास, वाक्य शुद्धि।
- **पाठ्यक्रम नियंत्रण**: सेटिंग्स से विषय चालू या बंद करें। निष्पक्ष ऑनलाइन रैंकिंग के लिए सभी 13 विषय चालू रखें; चुने हुए विषयों वाला खेल स्थानीय रहेगा।
- **निष्पक्ष स्कोरिंग प्रणाली**:
  - सरल: `100` अंक · मध्यम: `150` अंक · कठिन: `200` अंक
  - 3 लगातार सही: `1.25×` · 5 लगातार सही: `1.5×` · 10 लगातार सही: `2×`
- **6 हिंदी उपलब्धियाँ**: व्याकरण विशेषज्ञ, शब्द सम्राट, समय विजेता, अजेय खिलाड़ी, अभ्यास वीर, शत-प्रतिशत।
- **सुरक्षित ध्वनि प्रणाली**: Web Audio API से निर्मित हल्के साउंड इफेक्ट्स, टॉगल और वॉल्यूम स्लाइडर सहित।

## तकनीकी ढाँचा

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide Icons
- **Backend / Serverless API**: Vercel Serverless Functions (`/api/session.ts`, `/api/submit.ts`, `/api/leaderboard.ts`) तथा स्थानीय विकास के लिए Express (`server.ts`)
- **Database**: Supabase PostgreSQL (`supabase/migrations/0001_init_leaderboard.sql`) Row Level Security (RLS) के साथ
- **Testing**: Vitest

## स्थानीय रूप से चलाना

```bash
npm ci
npm run dev
```

बिल्ड और टेस्ट:

```bash
npm test
npm run lint
npm run build
```

## Supabase ऑनलाइन लीडरबोर्ड सेटअप

> बिना Supabase क्रेडेंशियल के भी सभी 5 खेल मोड स्थानीय रूप से पूरी तरह काम करते हैं। लीडरबोर्ड पृष्ठ स्पष्ट रूप से दिखाता है कि ऑनलाइन डेटाबेस जुड़ा नहीं है।

1. [Supabase](https://supabase.com/) पर एक नया प्रोजेक्ट बनाएँ।
2. **SQL Editor** में जाकर `supabase/migrations/0001_init_leaderboard.sql` का पूरा SQL रन करें। इससे:
   - `public.leaderboard_entries` टेबल बनेगी।
   - `session_id` पर `UNIQUE` प्रतिबंध लगेगा ताकि डुप्लीकेट/रिप्ले सबमिशन रोके जा सकें।
   - Row Level Security (RLS) सक्रिय होगी और सीधा सार्वजनिक रीड/राइट बंद रहेगा। API केवल सुरक्षित सार्वजनिक स्कोर फ़ील्ड लौटाती है।
3. `.env.example` की कॉपी `.env` में बनाएँ और सर्वर-साइड एनवायरनमेंट वेरिएबल्स सेट करें:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (**केवल सर्वर-साइड — कभी भी `VITE_` प्रीफ़िक्स न लगाएँ**)
   - `SESSION_SIGNING_SECRET` (32-बाइट रैंडम हेक्स स्ट्रिंग)

## GitHub और Vercel डिप्लॉयमेंट

1. इस रिपॉज़िटरी को GitHub पर पुश करें (`.env` और `node_modules` को `.gitignore` स्वतः बाहर रखता है)।
2. [Vercel](https://vercel.com/) में प्रोजेक्ट इम्पोर्ट करें।
3. Vercel **Project Settings → Environment Variables** में `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` और `SESSION_SIGNING_SECRET` जोड़ें।
4. Deploy पर क्लिक करें। `vercel.json` SPA रूटिंग और `/api/*` सर्वरलेस फ़ंक्शंस को अपने आप कॉन्फ़िगर करता है।

## सुरक्षा सिद्धांत

- प्रतिस्पर्धात्मक सत्र सर्वर पर HMAC-SHA256 टोकन से तैयार होते हैं।
- रैंक वाले API सत्र में उत्तर कुंजी नहीं भेजी जाती। स्थानीय अभ्यास के लिए प्रश्न बैंक ब्राउज़र में है; इसलिए स्वचालित उत्तर खोज को पूरी तरह रोकना संभव नहीं है।
- स्कोर की गणना, सर्वर समय, क्रम और सत्र की पहचान सर्वर पर जाँची जाती है। ऑनलाइन रिप्ले को डेटाबेस का UNIQUE नियम रोकता है।
- छात्रों से ईमेल, फ़ोन नंबर या पूरा नाम नहीं लिया जाता — केवल उपनाम (Nickname)।


## Preview checks

Node.js 22+; use npm ci. SESSION_SIGNING_SECRET must contain at least 32 characters on Vercel. With no database, gameplay works locally and the game explicitly reports that rankings are unavailable. Never enter a real name or contact information as a nickname. The 13 topics are configurable; confirm the exact school syllabus with the teacher.
