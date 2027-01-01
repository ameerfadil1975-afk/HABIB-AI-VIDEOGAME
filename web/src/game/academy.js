// Academy content: question banks and generators for the four labs. Bilingual.
export const LABS = [
  { id: 'math', emoji: '➗', nameKey: 'academy.math', descKey: 'academy.math.desc' },
  { id: 'english', emoji: '💬', nameKey: 'academy.english', descKey: 'academy.english.desc' },
  { id: 'tech', emoji: '💻', nameKey: 'academy.tech', descKey: 'academy.tech.desc' },
  { id: 'design', emoji: '🎨', nameKey: 'academy.design', descKey: 'academy.design.desc' },
];

function ri(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Build a choice question from a correct number and distractors.
function numeric(correct, promptEn, promptAr, hintEn, hintAr) {
  const set = new Set([correct]);
  while (set.size < 4) {
    const d = correct + ri(-6, 6);
    if (d >= 0 && d !== correct) set.add(d);
  }
  const choices = shuffle([...set]);
  return {
    en: { prompt: promptEn, choices: choices.map(String), answer: choices.indexOf(correct), hint: hintEn },
    ar: { prompt: promptAr, choices: choices.map(String), answer: choices.indexOf(correct), hint: hintAr },
  };
}

function mathQuestion() {
  const type = ri(0, 7);
  if (type === 0) {
    const a = ri(12, 48), b = ri(5, 29);
    return numeric(a + b, `A café serves ${a} cups in the morning and ${b} cups in the afternoon. How many cups in total?`, `يبيع المقهى ${a} كوباً صباحاً و${b} كوباً بعد الظهر. كم كوباً في المجموع؟`, 'Add the two numbers.', 'اجمع العددين.');
  }
  if (type === 1) {
    const a = ri(30, 90), b = ri(8, 28);
    return numeric(a - b, `The café had ${a} coins and spent ${b} coins on milk. How many coins are left?`, `كان مع المقهى ${a} عملة وأنفق ${b} عملة على الحليب. كم عملة بقيت؟`, 'Subtract the cost.', 'اطرح المصاريف.');
  }
  if (type === 2) {
    const p = ri(3, 9), q = ri(2, 6);
    return numeric(p * q, `One coffee bun costs ${p} coins. A customer buys ${q} buns. What is the total price?`, `كعكة القهوة الواحدة تساوي ${p} عملات. اشترى زبون ${q} كعكات. ما السعر الإجمالي؟`, 'Price × quantity.', 'السعر × الكمية.');
  }
  if (type === 3) {
    const b = ri(2, 9), ans = ri(2, 9), a = b * ans;
    return numeric(ans, `You have ${a} cups and pack them equally into ${b} boxes. How many cups per box?`, `لديك ${a} كوباً وتوزعها بالتساوي في ${b} صناديق. كم كوباً في كل صندوق؟`, 'Share into equal groups.', 'قسّم بالتساوي.');
  }
  if (type === 4) {
    const d = ri(2, 6), k = ri(2, 9), total = d * k;
    return numeric(k, `What is ${total} ÷ ${d}?`, `كم يساوي ${total} ÷ ${d}؟`, 'Use division.', 'استخدم القسمة.');
  }
  if (type === 5) {
    const base = 100, pct = [10, 20, 25, 50][ri(0, 3)];
    return numeric((base * pct) / 100, `A discount is ${pct}% on a 100-coin coffee set. How many coins do you save?`, `خصم ${pct}٪ على طقم قهوة بسعر ١٠٠ عملة. كم عملة توفر؟`, 'Percent of 100 is the percent number.', 'النسبة من ١٠٠ هي الرقم نفسه.');
  }
  if (type === 6) {
    const x = ri(2, 12), b = ri(2, 9);
    return numeric(x, `Solve for x: x + ${b} = ${x + b}`, `أوجد x: x + ${b} = ${x + b}`, 'Subtract the same number from both sides.', 'اطرح العدد نفسه من الطرفين.');
  }
  // practical coffee order math
  const orders = ri(3, 5), sugar = 2;
  return numeric(orders * sugar, `You must prepare ${orders} milk teas. Each cup needs ${sugar} spoons of sugar. How many spoons do you need?`, `عليك تحضير ${orders} أكواب شاي بالحليب. كل كوب يحتاج ${sugar} ملاعق سكر. كم ملعقة تحتاج؟`, 'Multiply orders by spoons per cup.', 'اضرب عدد الطلبات في الملاعق لكل كوب.');
}

const BANKS = {
  english: [
    {
      en: { prompt: 'A customer says: "Hello!" What do you answer?', choices: ['Hello! Welcome.', 'Go away.', 'I do not know.', 'Give me money.'], answer: 0, hint: 'Use a friendly welcome.' },
      ar: { prompt: 'يقول الزبون: «مرحباً!» بماذا تجيب؟', choices: ['Hello! Welcome.', 'اذهب بعيداً.', 'لا أعرف.', 'أعطني مالاً.'], answer: 0, hint: 'استخدم ترحيباً ودوداً.' },
    },
    {
      en: { prompt: 'Which sentence is correct for ordering?', choices: ['I would like a milk tea, please.', 'I like tea want now give.', 'Me tea.', 'You tea please.'], answer: 0, hint: '"I would like ..., please."' },
      ar: { prompt: 'أي جملة صحيحة لطلب مشروب؟', choices: ['I would like a milk tea, please.', 'I like tea want now give.', 'Me tea.', 'You tea please.'], answer: 0, hint: 'استخدم: I would like ..., please.' },
    },
    {
      en: { prompt: 'What is the English word for a person who buys from your café?', choices: ['Customer', 'Teacher', 'Driver', 'Neighbour'], answer: 0, hint: 'A person who buys.' },
      ar: { prompt: 'ما الكلمة الإنجليزية التي تعني «زبون»؟', choices: ['Customer', 'Teacher', 'Driver', 'Neighbour'], answer: 0, hint: 'الشخص الذي يشتري.' },
    },
    {
      en: { prompt: 'Complete: "Thank you very much!" — "You are ____."', choices: ['welcome', 'sorry', 'closed', 'expensive'], answer: 0, hint: 'A polite reply to thanks.' },
      ar: { prompt: 'أكمل: "Thank you very much!" — "You are ____."', choices: ['welcome', 'sorry', 'closed', 'expensive'], answer: 0, hint: 'رد مهذب على الشكر.' },
    },
    {
      en: { prompt: 'Business English: "How much is it?" asks about the ____.', choices: ['price', 'colour', 'recipe', 'weather'], answer: 0, hint: 'How much = price.' },
      ar: { prompt: 'في لغة الأعمال: "How much is it?" تسأل عن ____.', choices: ['السعر (price)', 'اللون (colour)', 'الوصفة (recipe)', 'الطقس (weather)'], answer: 0, hint: 'How much تعني كم السعر.' },
    },
    {
      en: { prompt: 'A customer asks for "white coffee". What do you say to confirm?', choices: ['One white coffee. Coming right up!', 'No coffee today.', 'I am a student.', 'Close the door.'], answer: 0, hint: 'Confirm politely and clearly.' },
      ar: { prompt: 'يطلب الزبون "white coffee". بماذا تؤكد الطلب؟', choices: ['One white coffee. Coming right up!', 'No coffee today.', 'I am a student.', 'Close the door.'], answer: 0, hint: 'أكد الطلب بلطف ووضوح.' },
    },
  ],
  tech: [
    {
      en: { prompt: 'What is the first step to solve a computer problem?', choices: ['Find out what happened', 'Buy a new computer', 'Delete all files', 'Turn off the screen'], answer: 0, hint: 'Understand the problem first.' },
      ar: { prompt: 'ما أول خطوة لحل مشكلة في الحاسوب؟', choices: ['اعرف ماذا حدث', 'اشترِ حاسوباً جديداً', 'احذف كل الملفات', 'أطفئ الشاشة'], answer: 0, hint: 'افهم المشكلة أولاً.' },
    },
    {
      en: { prompt: 'Which password is the strongest?', choices: ['Sara-Coffee-27!', '1234', 'password', 'ahmed2010'], answer: 0, hint: 'Long, mixed and not personal.' },
      ar: { prompt: 'أي كلمة مرور هي الأقوى؟', choices: ['Sara-Coffee-27!', '1234', 'password', 'ahmed2010'], answer: 0, hint: 'طويلة ومتنوعة وغير شخصية.' },
    },
    {
      en: { prompt: 'In coding, what is a variable?', choices: ['A box that stores a value', 'A type of screen', 'A website address', 'A mouse button'], answer: 0, hint: 'It keeps data for later use.' },
      ar: { prompt: 'في البرمجة، ما هو المتغير (variable)؟', choices: ['صندوق يخزن قيمة', 'نوع من الشاشات', 'عنوان موقع', 'زر في الفأرة'], answer: 0, hint: 'يحفظ البيانات للاستخدام لاحقاً.' },
    },
    {
      en: { prompt: 'A stranger online asks for your password. What do you do?', choices: ['Do not share it and tell a trusted adult', 'Send it quickly', 'Post it in a group', 'Write it on the screen'], answer: 0, hint: 'Passwords are private.' },
      ar: { prompt: 'غريب على الإنترنت يطلب كلمة مرورك. ماذا تفعل؟', choices: ['لا تشاركها وأخبر شخصاً موثوقاً', 'أرسلها بسرعة', 'انشرها في مجموعة', 'اكتبها على الشاشة'], answer: 0, hint: 'كلمات المرور سرية.' },
    },
    {
      en: { prompt: 'Which tool do you use to make a digital poster?', choices: ['A design app', 'A calculator', 'A fridge', 'A printer only'], answer: 0, hint: 'You need layout and colours.' },
      ar: { prompt: 'أي أداة تستخدم لتصميم ملصق رقمي؟', choices: ['تطبيق تصميم', 'آلة حاسبة', 'ثلاجة', 'طابعة فقط'], answer: 0, hint: 'تحتاج إلى تنسيق وألوان.' },
    },
    {
      en: { prompt: 'What is the best way to fix a bug in a program?', choices: ['Test one step at a time', 'Guess randomly', 'Ignore it', 'Rewrite everything'], answer: 0, hint: 'Small steps show where it breaks.' },
      ar: { prompt: 'ما أفضل طريقة لإصلاح خطأ في برنامج؟', choices: ['اختبر خطوة واحدة في كل مرة', 'خمّن عشوائياً', 'تجاهله', 'أعد كتابة كل شيء'], answer: 0, hint: 'الخطوات الصغيرة تكشف مكان الخطأ.' },
    },
  ],
  design: [
    {
      en: { prompt: 'What makes a logo easy to remember?', choices: ['Simple shape and few colours', 'Many fonts and many pictures', 'Tiny unreadable text', 'Ten different messages'], answer: 0, hint: 'Simple is memorable.' },
      ar: { prompt: 'ما الذي يجعل الشعار سهلاً في التذكر؟', choices: ['شكل بسيط وألوان قليلة', 'خطوط وصور كثيرة', 'نص صغير غير مقروء', 'عشر رسائل مختلفة'], answer: 0, hint: 'البسيط يُحفظ بسهولة.' },
    },
    {
      en: { prompt: 'Before you design a poster, what do you decide first?', choices: ['The main message and the audience', 'The file name', 'The printer brand', 'The number of pages'], answer: 0, hint: 'Know who and what.' },
      ar: { prompt: 'قبل تصميم الملصق، ما الذي تحدده أولاً؟', choices: ['الرسالة الرئيسية والجمهور', 'اسم الملف', 'ماركة الطابعة', 'عدد الصفحات'], answer: 0, hint: 'اعرف لمن وماذا.' },
    },
    {
      en: { prompt: 'Which pairing gives strong contrast for reading?', choices: ['Dark text on a light background', 'Yellow on white', 'Light grey on white', 'Pink on orange'], answer: 0, hint: 'Contrast helps the eyes.' },
      ar: { prompt: 'أي اختيار يعطي تبايناً قوياً للقراءة؟', choices: ['نص داكن على خلفية فاتحة', 'أصفر على أبيض', 'رمادي فاتح على أبيض', 'وردي على برتقالي'], answer: 0, hint: 'التباين يريح العين.' },
    },
    {
      en: { prompt: 'A product for students needs what most?', choices: ['A clear price and a clear benefit', 'A hidden price', 'Ten pages of text', 'No name'], answer: 0, hint: 'Students need to know what they get.' },
      ar: { prompt: 'المنتج الموجه للطلاب يحتاج أكثر ما يحتاج إلى:', choices: ['سعر واضح وفائدة واضحة', 'سعر مخفي', 'عشر صفحات نصية', 'بدون اسم'], answer: 0, hint: 'الطالب يحتاج أن يعرف ماذا يكسب.' },
    },
    {
      en: { prompt: 'What is branding?', choices: ['The look and feeling of a business', 'A logo only', 'Invoice papers', 'A cooking recipe'], answer: 0, hint: 'It is more than one logo.' },
      ar: { prompt: 'ما هي العلامة التجارية (branding)؟', choices: ['مظهر المشروع وشعور الناس تجاهه', 'شعار فقط', 'أوراق فواتير', 'وصفة طبخ'], answer: 0, hint: 'أكثر من مجرد شعار.' },
    },
    {
      en: { prompt: 'You made a great digital planner. What is the best next step?', choices: ['Show it to someone and get feedback', 'Keep it secret forever', 'Delete it', 'Copy it without changes'], answer: 0, hint: 'Feedback improves products.' },
      ar: { prompt: 'صنعت مخططاً رقمياً ممتازاً. ما أفضل خطوة بعده؟', choices: ['اعرضه على شخص واطلب ملاحظاته', 'أخفِه للأبد', 'احذفه', 'انسخه دون تغيير'], answer: 0, hint: 'الملاحظات تحسّن المنتج.' },
    },
  ],
};

export function generateQuestions(lab, count = 3) {
  if (lab === 'math') {
    const qs = [];
    while (qs.length < count) {
      const q = mathQuestion();
      if (!qs.some((x) => x.en.prompt === q.en.prompt)) qs.push(q);
    }
    return qs;
  }
  return shuffle(BANKS[lab] || []).slice(0, count);
}

export const REWARDS = {
  xp: 40, coins: 15, need: 2,
};
