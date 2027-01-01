// HABIB AI local tutor. Used by the game and by the backend when no AI provider key is set.
// It teaches the problem-solving process and never just hands out answers.

export const UNSAFE_PATTERNS = [
  /how (do|can) i (make|build) a (bomb|weapon)/i,
  /kill (myself|someone)/i,
  /credit card (number|details)/i,
  /password/i,
  /home address/i,
  /phone number/i,
];

export function isUnsafe(text, lang = 'en') {
  const t = String(text || '');
  if (UNSAFE_PATTERNS.some((r) => r.test(t))) return true;
  if (lang === 'ar' && /(عنوان منزلي|رقم هاتفي|كلمة المرور|بطاقة ائتمان)/.test(t)) return true;
  return false;
}

export function refusal(lang) {
  return lang === 'ar'
    ? 'لا أستطيع مساعدتك في هذا الطلب. دعنا نتحدث عن التعلم أو الطبخ أو الأعمال أو أي فكرة مفيدة.'
    : 'I cannot help with that request. Let us talk about learning, cooking, business or another useful idea.';
}

function mathAnswer(text) {
  const t = text.replace(/×/g, '*').replace(/÷/g, '/').replace(/x/gi, '*');
  const m = t.match(/(-?\d+(\.\d+)?)\s*([+\-*/])\s*(-?\d+(\.\d+)?)/);
  if (!m) return null;
  // Do not evaluate arbitrary input: only one binary operation on plain numbers.
  const a = parseFloat(m[1]);
  const b = parseFloat(m[4]);
  const op = m[3];
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  if (op === '/' && b === 0) return { expr: `${a} / ${b}`, value: null, note: 'division by zero' };
  const value = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
  return { expr: `${a} ${op} ${b}`, value: Math.round(value * 10000) / 10000 };
}

const STEPS = {
  en: [
    '1. Understand the problem. Say it in your own words.',
    '2. Find the important information. Cross out what you do not need.',
    '3. Break it into smaller parts.',
    '4. List possible solutions.',
    '5. Compare the solutions. Which one is simple and safe?',
    '6. Choose one action and do it.',
    '7. Check the result. Did it work?',
  ],
  ar: [
    '١. افهم المسألة. أعد صياغتها بكلماتك.',
    '٢. حدد المعلومات المهمة. احذف ما لا تحتاجه.',
    '٣. قسّم المسألة إلى أجزاء أصغر.',
    '٤. اكتب الحلول الممكنة.',
    '٥. قارن الحلول. أيها بسيط وآمن؟',
    '٦. اختر خطوة واحدة ونفذها.',
    '٧. راجع النتيجة. هل نجحت؟',
  ],
};

function en(text, lang, ar, enText) { return lang === 'ar' ? ar : enText; }

export function respond(message, lang = 'en', context = {}) {
  const raw = String(message || '').trim();
  const t = raw.toLowerCase();
  if (isUnsafe(raw, lang)) return { reply: refusal(lang), topic: 'safety' };

  if (!raw) return { reply: en(raw, lang, 'اكتب سؤالك وسأساعدك خطوة بخطوة.', 'Type a question and I will help you step by step.'), topic: 'empty' };

  if (/^(hi|hello|hey|salam|assalam|مرحبا|السلام|اهلا|أهلا)/i.test(t)) {
    return {
      reply: en(raw, lang,
        'مرحباً! أنا حبيب. اسألني عن الرياضيات أو الإنجليزية أو البرمجة أو التصميم أو إدارة المقهى.',
        'Hello! I am HABIB. Ask me about math, English, coding, design or running the café.'),
      topic: 'greeting',
    };
  }

  // Problem-solving workflow
  if (/(problem|solve|stuck|steps|think|مشكلة|أحل|احل|خطوات|أفكر|افكر)/i.test(t)) {
    const steps = STEPS[lang] || STEPS.en;
    return {
      reply: en(raw, lang,
        'لنفكر معاً. اتبع هذه الخطوات:\n' + steps.join('\n') + '\nما أول شيء تعرفه عن المسألة؟',
        'Let us think together. Use these steps:\n' + steps.join('\n') + '\nWhat is the first thing you know about the problem?'),
      topic: 'method',
    };
  }

  // Arithmetic
  const calc = mathAnswer(raw);
  if (calc) {
    if (calc.value === null) {
      return { reply: en(raw, lang, 'لا يمكنني القسمة على صفر. جرّب رقماً آخر.', 'I cannot divide by zero. Try a different number.'), topic: 'math' };
    }
    return {
      reply: en(raw, lang,
        `الناتج هو ${calc.value}. كيف تتحقق منه بطريقة أخرى؟`,
        `The answer is ${calc.value}. How could you check it another way?`),
      topic: 'math',
    };
  }

  if (/(fraction|percent|نسبة|كسر|مئوية)/i.test(t)) {
    return {
      reply: en(raw, lang,
        'خطوات النسبة المئوية: ١. اكتب النسبة ككسر من ١٠٠. ٢. اضرب في العدد. ٣. راجع النتيجة.\nمثال: ٢٥٪ من ٤٠ = ٠٫٢٥ × ٤٠ = ١٠. جرّب: ٢٠٪ من ٨٠؟',
        'Percent steps: 1. Write the percent as a fraction of 100. 2. Multiply by the number. 3. Check it.\nExample: 25% of 40 = 0.25 × 40 = 10. Now try: 20% of 80?'),
      topic: 'math',
    };
  }

  if (/(english|say|grammar|كلمة|إنجليزي|انجليزي|قواعد|جملة)/i.test(t)) {
    return {
      reply: en(raw, lang,
        'لنتدرب على الإنجليزية. في المقهى قل: "Hello, what can I get for you?" وللطلب: "I would like a milk tea, please."\nحاول أن تكتب جملة طلب واحدة.',
        'Let us practise English. In the café say: "Hello, what can I get for you?" To order: "I would like a milk tea, please."\nNow write one ordering sentence.'),
      topic: 'english',
    };
  }

  if (/(code|program|html|computer|برمجة|كمبيوتر|حاسوب|كود)/i.test(t)) {
    return {
      reply: en(raw, lang,
        'البرمجة حل مشكلات بخطوات. ابدأ: ١. حدد الهدف. ٢. اكتب الخطوات بالعربية أو الإنجليزية. ٣. حوّل كل خطوة إلى أمر. ٤. جرّب وأصلح.\nمثال: "إذا نقر العميل على الطلب، أضف منتجاً إلى السلة".',
        'Coding is problem solving in steps. Start: 1. State the goal. 2. Write the steps in plain words. 3. Turn each step into a command. 4. Test and fix.\nExample: "When the customer clicks the order, add the product to the cart."'),
      topic: 'tech',
    };
  }

  if (/(design|logo|brand|poster|تصميم|شعار|علامة)/i.test(t)) {
    return {
      reply: en(raw, lang,
        'للتصميم الجيد ثلاثة أسس: ١. رسالة واحدة واضحة. ٢. لونان أساسيان. ٣. خط سهل القراءة.\nمن يرى التصميم؟ وما الفكرة التي يجب أن يتذكرها؟',
        'Good design has three basics: 1. One clear message. 2. Two main colours. 3. A font that is easy to read.\nWho will see it? What idea should they remember?'),
      topic: 'design',
    };
  }

  if (/(price|profit|business|customer|cafe|بيع|ربح|سعر|مقهى|زبون|مشروع)/i.test(t)) {
    const served = context.cafeServed ?? 0;
    return {
      reply: en(raw, lang,
        `لنُدِر المقهى بالأرقام: الربح = الإيرادات − المصاريف. رفع السعر يزيد الربح لكل طلب، لكنه قد يقلل عدد الزبائن. راقب رضا الزبائن.\nلقد خدمت ${served} طلب حتى الآن. ما سعرك المقترح، ولماذا؟`,
        `Run the café with numbers: profit = revenue − costs. A higher price gives more profit per order, but it may reduce customers. Watch customer satisfaction.\nYou have served ${served} orders so far. What price do you suggest, and why?`),
      topic: 'business',
    };
  }

  return {
    reply: en(raw, lang,
      'سؤال جيد. قبل أن أعطيك جواباً، أخبرني: ١. ما المطلوب بالضبط؟ ٢. ما المعلومات التي لديك؟ ٣. ما أول خطوة صغيرة تستطيع تجربتها؟',
      'Good question. Before I give an answer, tell me: 1. What exactly do you need? 2. What information do you have? 3. What is one small step you can try first?'),
    topic: 'general',
  };
}
