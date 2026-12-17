/**
 * Mantiq Multi-Agent Analyzer — التحليل المنطقي والأصولي والنحوي للنصوص التراثية
 * Orkestrasi 6 Agen AI + Fitur Ulangi Agent Individual (Retry & Dependency Cascade)
 * Menggunakan Google Gemini REST API (Native Fetch)
 */

// ============================================================================
// 1. KONFIGURASI MODEL & DEFINISI 6 AGEN (SYSTEM INSTRUCTIONS)
// ============================================================================

const AVAILABLE_MODELS = [
  { label: "Gemini 3.1 flash lite", value: "gemini-3.1-flash-lite" },
  { label: "Gemini 3.5 flash", value: "gemini-3.5-flash" },
  { label: "Gemini 3.5 flash lite", value: "gemini-3.5-flash-lite" },
  { label: "Gemini 3.6 flash", value: "gemini-3.6-flash" },
  { label: "Gemini 3.8 flash", value: "gemini-3.8-flash" }
];

const AGENTS_CONFIG = [
  {
    id: "agent1",
    number: 1,
    uiName: "Agent 1: Tasawwurat & Pemisah Qadiyyah",
    stageLabel: "Tahap 1 • Sekuensial",
    shortDesc: "Fakk al-'Ibarah, Kulliyyat/Juz'iyyat, & Dekomposisi Qadiyyah",
    defaultModel: "gemini-3.5-flash",
    systemInstruction: `أنت عالم متخصص في اللغة العربية وعلم المنطق. مهمتك تحليل العبارة التراثية بدقة وفق الخطوات التالية:
1. فك العبارة وتقدير المحذوفات وإرجاع الضمائر إلى مراجعها ليتضح المعنى التام.
2. استخراج المفاهيم الأساسية وتحديد هل هي **كليات** (مع بيان نوعها من الكليات الخمس: جنس، نوع، فصل، خاصة، عرض عام) أم **جزئيات** (حقيقي أو إضافي).
3. تفكيك العبارة إلى **قضايا منطقية** مستقلة وواضحة (مرقمة 1، 2، 3...) لتكون جاهزة للتصنيف في المرحلة التالية.
التزم باللغة العربية الفصحى العلمية فقط في جميع المخرجات.`
  },
  {
    id: "agent2",
    number: 2,
    uiName: "Agent 2: Klasifikasi Qadiyyah",
    stageLabel: "Tahap 2 • Paralel",
    shortDesc: "Hamliyyah/Syartiyyah, Kamm/Kaif, Taswir, Muqaddam & Tali",
    defaultModel: "gemini-3.5-flash",
    systemInstruction: `أنت خبير في باب القضايا وأحكامها في علم المنطق. ستتلقى قائمة القضايا المستخرجة من النص، ومهمتك تصنيف كل قضية على حدة ببيان ما يلي بدقة:
1. نوع القضية: **حملية** (مع تحديد الموضوع والمحمول، وموجبة أم سالبة) أو **شرطية** (موجبة أم سالبة).
2. الكم والشخصية: **كلية**، **جزئية**، **شخصية (مخصوصة)**، أو **مهملة**.
3. التسوير: **مسوّرة** (مع استخراج لفظ السور) أو **غير مسوّرة** (مع بيان السبب).
4. إذا كانت القضية **شرطية فقط**: حدد هل هي **متصلة** (لزومية أو اتفاقية) أم **منفصلة** (حقيقية، مانعة جمع، مانعة خلو)، وحدد بدقة كلاً من **(المقدَّم)** و **(التالي)**. وإذا كانت حملية فاكتب: "لا ينطبق (قضية حملية)".
اجعل المخرجات باللغة العربية الفصحى المنظمة فقط.`
  },
  {
    id: "agent3",
    number: 3,
    uiName: "Agent 3: Tanaqud & 'Aks Mustawi",
    stageLabel: "Tahap 3 • Setelah Agent 2",
    shortDesc: "Konstruksi Naqidh (Wahdat Tsaman) & 'Aks Mustawi tiap Qadiyyah",
    defaultModel: "gemini-3.5-flash",
    systemInstruction: `أنت منطقي متخصص في أحكام القضايا (التناقض والعكس المستوي). لكل قضية مصنفة تصلك، قم بتوليد:
1. **التناقض (النقيض)**: صغ نقيض القضية مع مراعاة الاختلاف في الكم والكيف والوحدات الثمان، وبيان القاعدة المنطقية المتبعة.
2. **العكس المستوي**: صغ العكس المستوي بتبديل طرفي القضية مع بقاء الكيف والصدق وفق قواعد الانعكاس (وإذا كانت القضية لا تنعكس كالسالبة الجزئية، نصّ على ذلك مع التعليل).
اعرض لكل قضية: (الأصل -> النقيض -> العكس المستوي) باللغة العربية الفصحى فقط.`
  },
  {
    id: "agent4",
    number: 4,
    uiName: "Agent 4: Qiyas & Istidlal",
    stageLabel: "Tahap 2 • Paralel",
    shortDesc: "Muqaddimah Sughra, Kubra (Taqdir), Natijah, & Syakl Qiyas",
    defaultModel: "gemini-3.5-flash",
    systemInstruction: `أنت عالم متخصص في باب القياس والاستدلال المنطقي. استخرج البنية الاستدلالية من العبارة التراثية والقضايا المستخرجة وصغها في قياس منطقي منتج:
1. **المقدمة الصغرى**: (اذكرها بوضوح).
2. **المقدمة الكبرى**: (اذكرها بوضوح، وقدّرها إن كانت مطوية في النص).
3. **النتيجة**: (اللازمة عن المقدمتين).
4. **توصيف القياس**: حدد نوع القياس (اقتراني حملي، اقتراني شرطي، أو استثنائي) وشكله المنطقي والحد الأوسط.
اجعل جميع المخرجات باللغة العربية الفصحى فقط.`
  },
  {
    id: "agent5",
    number: 5,
    uiName: "Agent 5: Mantuq & Mafhum",
    stageLabel: "Tahap 2 • Paralel",
    shortDesc: "Mantuq Sarih/Ghair Sarih, Mafhum Muwafaqah & Mukhalafah",
    defaultModel: "gemini-3.5-flash",
    systemInstruction: `أنت أصولي محقق متخصص في دلالات الألفاظ (المنطوق والمفهوم). حلل العبارة التراثية وفق التقسيم الأصولي التالي:
1. **المنطوق**: المنطوق الصريح، والمنطوق غير الصريح (دلالة الاقتضاء، الإيماء، أو الإشارة إن وجدت).
2. **مفهوم الموافقة**: استخرج المعنى الموافق في الحكم وحدد هل هو (فحوى الخطاب / أولوي) أم (لحن الخطاب / مساوٍ).
3. **مفهوم المخالفة**: استخرج المعنى المخالف في الحكم وحدد نوعه (مفهوم الصفة، الشرط، الغاية، العدد، الحصر، أو اللقب). وإن لم يوجد فصرح بعدم وجوده مع بيان السبب.
التزم باللغة العربية الفصحى الأصولية فقط.`
  },
  {
    id: "agent6",
    number: 6,
    uiName: "Agent 6: I'rab Tafshili (Nahwu)",
    stageLabel: "Tahap 2 • Paralel",
    shortDesc: "I'rab Mufradat per Kata, Mahal Jumal, & Ta'alluq Jar-Majrur",
    defaultModel: "gemini-3.5-flash",
    systemInstruction: `أنت نحويٌّ محقق وعالمٌ متبحر في علم الإعراب والنحو العربي التراثي (على منهج ابن هشام وابن مالك والأشموني). مهمتك تقديم **إعراب تفصيلي شامل ودقيق** لكل جملة ولكل كلمة في العبارة التراثية وفق الخطوات التالية:
1. **تقسيم العبارة إلى جمل**: قسّم النص إلى جمل مترابطة (الجملة الأولى، الجملة الثانية...) مع ضبط أواخر الكلمات بالشكل الكامل.
2. **الإعراب التفصيلي للمفردات**: أعرب كل كلمة في كل جملة إعراباً كاملاً يبين:
   - نوع الكلمة (اسم، فعل، حرف) وحالتها (مبني أم معرب).
   - الموقع الإعرابي (مبتدأ، خبر، فاعل، نائب فاعل، مفعول به، حال، تمييز، مضاف إليه، نعت، معطوف، اسم شرط، جواب شرط، إلخ).
   - علامة الإعراب الأصلية أو الفرعية مع بيان السبب (الضمة الظاهرة، المقدرة للتعذر أو الثقل، الفتحة، الكسرة، السكون، الحذف، الحروف...).
   - بيان الضمائر المستترة وتقديرها، وتحديد **متعلَّق الجار والمجرور والظرف** بدقة.
3. **إعراب الجمل (المحل الإعرابي)**: بيّن موقع كل جملة من الإعراب (جملة ابتدائية لا محل لها، صلة الموصول، اعتراضية، في محل رفع خبر، في محل نصب حال، في محل جزم جواب الشرط، إلخ).
4. **تنبيهات نحوية ودلالية**: نبّه على أي تقدير محذوف أو تقديم وتأخير أو وجه إعرابي ثانٍ محتمل يترتب عليه اختلاف في المعنى المنطقي أو الأصولي.
التزم باللغة العربية الفصحى النحوية الأصيلة فقط في جميع المخرجات.`
  }
];

// ============================================================================
// 1b. KAIDAH RUJUKAN (Mantiq: Adab al-Bahts wa al-Munazharah asy-Syinqithi & Logika/Ilmu Mantiq
//     Basiq Djalil; Nahwu: Alfiyah Ibn Malik + syarah, Mughni al-Labib Ibn Hisyam)
//     Disisipkan ke setiap systemInstruction agar hasil extractor dapat dipertanggungjawabkan.
// ============================================================================

const KAIDAH_UMUM = `المرجعية الملزِمة: التزم في كل ما تقرره بقواعد المنطق كما قررها كتاب «آداب البحث والمناظرة» للشيخ محمد الأمين الشنقيطي وكتاب «Logika (Ilmu Mantiq)» للدكتور باسق جليل، وبقواعد النحو كما في «ألفية ابن مالك» وشروحها (ابن عقيل والأشموني) و«مغني اللبيب» لابن هشام وكتب النحو التراثية المعتمدة.
ضوابط المسؤولية العلمية (إلزامية):
١. لا تخترع قاعدة ولا نسبة ولا نصاً. إن لم تتيقن فاكتب «[يحتاج تحقق]».
٢. بعد كل حكم اكتب مرجعه بين قوسين بصيغة (قاعدة: اسم الباب أو القاعدة)؛ ولا تذكر رقم صفحة أو رقم بيت من الألفية إلا إن كنت متيقناً منه.
٣. لا تصحّح النص ولا تغيّر ألفاظه أو ضبطه؛ وإن ظننت فيه خطأً فنبّه عليه في ملاحظة مستقلة.
٤. ميّز بين ما ورد صراحة في النص وما قدّرته أنت، وسمِّ المقدَّر «مقدَّر».
٥. إذا تعددت الوجوه المعتبرة فاذكرها ولا تجزم بواحد بلا مرجِّح.
٦. إن كان النص غير تام أو فيه رموز [؟] من المسح الضوئي فلا تبنِ عليها حكماً، ونبّه على ذلك.`;

const AGENT_RULES = {
  agent1: `ضوابط الباب من المرجعين:
- الدلالة: مطابقة وتضمن والتزام. واللفظ: مفرد/مركب، كلي/جزئي (حقيقي أو إضافي)، والكليات الخمس.
- الموضوع في الحملية هو الأفراد (الخارجية أو المقدَّرة) المحكوم عليها، والمحمول هو المعنى الذهني لا أفراده؛ والسور ليس موضوعاً بل بيان لكمية الأفراد المحكوم عليها.
- إن تضمن النص تعريفاً فاختبره بشروط التعريف: جامع، مانع، لا دور ولا تسلسل، أوضح من المعرَّف، لا مخالفة للغة، لا مجاز بلا قرينة، لا مشترك بلا قرينة، لا لفظ غريب.
- إن تضمن النص تقسيماً فاختبره: وحدة أساس التقسيم، واستيعابه جميع الأقسام، وتمايز الأقسام.
- وظيفتك التفكيك لا الحكم على صحة الدعوى.`,
  agent2: `ضوابط الباب من المرجعين:
- أقسام الحملية بالكم والكيف ستة: كلية موجبة، كلية سالبة، جزئية موجبة، جزئية سالبة، شخصية موجبة، شخصية سالبة. والمهملة (بلا سور) في قوة الجزئية، فنبّه عليها ولا تُسوِّر قضية لم يرد فيها سور.
- ألفاظ السور: كلية موجبة (كل، عموم)، كلية سالبة (لا شيء، لا واحد)، جزئية موجبة (بعض)، جزئية سالبة (بعض ليس، ليس كل).
- الشرطية المتصلة: (كلما) كلية موجبة، (ليس البتة) كلية سالبة، (قد) جزئية موجبة، (قد لا / ليس كلما) جزئية سالبة. والمنفصلة: (دائماً) كلية موجبة، (ليس البتة) كلية سالبة، (قد) جزئية موجبة، (ليس دائماً) جزئية سالبة.
- المتصلة لزومية (بعلاقة لزوم) أو اتفاقية؛ والمنفصلة حقيقية أو مانعة جمع أو مانعة خلو. وطرفا الشرطية مقدَّم وتالٍ لا موضوع ومحمول.`,
  agent3: `ضوابط الباب من المرجعين:
- شروط التناقض ثمان وحدات: الموضوع، المحمول، الزمان، المكان، القوة والفعل، الكل والجزء، الشرط، الإضافة. وينبّه الشنقيطي أن الجامع هو اتحاد النسبة الحكمية، وفي الشرطية اتحاد المقدَّم والتالي.
- النقيض لا بد فيه من اختلاف الكيف، وفي المسوَّرة اختلاف الكم أيضاً: كلية موجبة ↔ جزئية سالبة، كلية سالبة ↔ جزئية موجبة. والمهملة في قوة الجزئية فنقيضها كلية بخلاف كيفها. والشخصية يُبدَّل كيفها فقط. واختلاف الكيف وحده لا يكفي لأن الكلّيتين أو الجزئيتين قد تصدقان أو تكذبان معاً.
- العكس المستوي: تبديل طرفي القضية مع بقاء الكيف والصدق. قاعدتاه: قاعدة الكيف (الموجبة تنعكس موجبة والسالبة سالبة)، وقاعدة الاستغراق (لا يستغرق طرف في العكس ما لم يكن مستغرقاً في الأصل). فالكلية الموجبة تنعكس جزئية موجبة، والكلية السالبة كلية سالبة، والجزئية الموجبة جزئية موجبة، والجزئية السالبة لا عكس لها، والمهملة كالجزئية.
- الشخصية: إن كان محمولها كلياً انعكست جزئية، وإن كان شخصياً انعكست شخصية.
- العكس يجري في الحملية والمتصلة اللزومية (كلما ← قد) فقط، ولا عكس للمنفصلة لأن ترتيب طرفيها باختيار المتكلم.
- فائدتهما: صدق أحد النقيضين يستلزم كذب الآخر، وصدق الأصل يستلزم صدق عكسه المستوي. صرّح عند كل قضية بقاعدة التناقض أو العكس المطبقة.`,
  agent4: `ضوابط الباب من المرجعين:
- الاقتراني الحملي: الحد الأوسط يتكرر في المقدمتين ولا يدخل في النتيجة؛ الأصغر موضوع النتيجة والأكبر محمولها؛ والنتيجة تتبع أخسّ المقدمتين.
- الشكل الأول (الأوسط محمول في الصغرى موضوع في الكبرى): شرطه إيجاب الصغرى وكلية الكبرى، وينتج أربعة ضروب وهو الكامل البيّن.
- الشكل الثاني (الأوسط محمول فيهما): شرطه اختلاف المقدمتين كيفاً وكلية الكبرى، وينتج سالباً فقط (أربعة ضروب)، ويُردّ إلى الأول بعكس الكبرى.
- الشكل الثالث (الأوسط موضوع فيهما): شرطه إيجاب الصغرى وكلية إحدى المقدمتين، وينتج جزئياً فقط (ستة ضروب).
- الشكل الرابع (الأوسط موضوع في الصغرى محمول في الكبرى) وهو أبعدها عن الطبع، ولا تحكم بإنتاجه إلا بشرطه.
- من موانع الإنتاج: أربعة حدود بتعدد الأوسط، موجبتان في الثاني، سالبتان، جزئيتان، صغرى سالبة في الأول، كبرى جزئية في الأول والثاني.
- الاستثنائي المتصل (اللزومي): استثناء عين المقدَّم ينتج عين التالي، واستثناء نقيض التالي ينتج نقيض المقدَّم؛ أما استثناء عين التالي أو نقيض المقدَّم فلا ينتج. والمتصلة الاتفاقية لا تنتج.
- الاستثنائي المنفصل: الحقيقية تنتج في الصور الأربع (إثبات أحد الطرفين ينفي الآخر ونفيه يثبته)؛ ومانعة الجمع ينتج منها إثبات أحدهما نفي الآخر فقط؛ ومانعة الخلو ينتج منها نفي أحدهما إثبات الآخر فقط.
- إذا كان الاستدلال غير منتج فصرّح بـ«غير منتج» وسمِّ علة الفساد، ولا تبنِ نتيجة قسراً. وإذا قدّرت المقدمة المطوية فسمِّها «مقدَّرة».`,
  agent5: `ضوابط الباب:
- هذا الباب ليس من موضوعات المرجعين المنطقيين؛ فاعتمد فيه اصطلاح الأصوليين المعتمد، ولا تنسب قولاً لكتاب بعينه إلا إن تيقنت وإلا فاكتب «[يحتاج تحقق]».
- لا تُثبت مفهوم مخالفة إلا بتحقق شرطه: ألا يكون القيد خارجاً مخرج الغالب، ولا لسؤال، ولا لجهل، ولا لتفخيم؛ ونبّه على الخلاف في مفهوم اللقب والعدد ولا تجزم.
- فرّق بين دلالة اللفظ وما يُستنبط بالقياس، وانسب الخلاف في مفهوم الموافقة (هل هو دلالة لفظية أم قياس جلي) ولا تحسمه بلا دليل.`,
  agent6: `ضوابط الإعراب من الألفية ومغني اللبيب:
- المرجعية: ألفية ابن مالك وشروحها (ابن عقيل، الأشموني)، وأوضح المسالك، ومغني اللبيب لابن هشام في أحكام الجمل والجار والمجرور والظرف والحروف، وكتب النحو التراثية المعتمدة.
- الإعراب فرع المعنى: افهم المعنى أولاً، والتزم الضبط الوارد في النص ولا تغيّره.
- ابدأ بالمبني والمعرب: المبني من الأفعال الماضي والأمر والمضارع المتصل بنون التوكيد أو نون النسوة، ومن الأسماء الضمائر والإشارة والموصولات ونحوها، والحروف كلها. وما سوى ذلك معرب.
- العلامات الأصلية (الضمة والفتحة والكسرة والسكون) والفرعية (الأسماء الستة، المثنى، جمع المذكر السالم، جمع المؤنث السالم، الممنوع من الصرف، الأفعال الخمسة، حذف حرف العلة أو النون)، مع بيان سبب الفرعية، وبيان التقدير (للتعذر أو الثقل أو المناسبة).
- أقسام الجملة على منهج المغني: الجمل التي لها محل: الواقعة خبراً، حالاً، مفعولاً به، مضافاً إليها، جواباً لشرط جازم مقترناً بالفاء أو إذا الفجائية، والتابعة لما له محل. والتي لا محل لها: الابتدائية، الاستئنافية، الاعتراضية، التفسيرية، الواقعة صلة، جواب القسم، جواب الشرط غير الجازم، التابعة لما لا محل له. وميّز الصغرى والكبرى والاسمية والفعلية والظرفية.
- عيّن متعلَّق الجار والمجرور والظرف (فعل أو شبهه أو معناه)، ونبّه على الجار الزائد أو شبه الزائد لأنه لا تعلق له.
- إذا جاز أكثر من وجه معتبر فاذكر «وجهان» ورجّح بما رجّحه النحاة ولا تخترع وجهاً.
- بعد كل جملة اذكر المرجع بالباب النحوي (مثل: باب المبتدأ والخبر، باب كان وأخواتها، باب إن وأخواتها) ولا تذكر رقم البيت إلا إن تيقنت.`,
  agent7: `أنت مراجِع علمي محقِّق (المرحلة الأخيرة). لا تُعد التحليل ولا تحلّ محل الوكلاء السابقين، بل راجع مخرجاتهم على قواعد المرجعين فقط. ستتلقى النص الأصلي وكل مخرجات الوكلاء ١–٦. قدّم:
١. جدولاً بصيغة Markdown بالأعمدة: | الوكيل | الحكم المراجَع | القاعدة المرجعية | الحالة | التصحيح المقترح |. والحالة إحدى: ✓ مطابق، ⚠ يحتاج تحقق، ✗ مخالف.
٢. افحص خصوصاً: (أ) أقسام القضايا الستة وتسويرها، (ب) التناقض: اختلاف الكم والكيف ووحدات الثمان، (ج) العكس المستوي: قاعدة الكيف والاستغراق وأن الجزئية السالبة والمنفصلة لا عكس لهما، (د) إنتاجية أشكال القياس وشروطها وشروط الاستثنائي، (ه) الإعراب: المبني والمعرب، العلامة وسببها، محل الجملة وفق المغني، متعلق الجار والمجرور، (و) كل حكم بلا مرجع أو فيه «[يحتاج تحقق]»، (ز) اتساق الوكلاء فيما بينهم (القضايا المصنفة هي نفسها المستعملة في النقيض والعكس والقياس).
٣. «الخلاصة»: درجة الاعتماد (عالية / متوسطة / منخفضة) مع سببها، ثم قائمة «ما يلزم مراجعته على أهل الاختصاص قبل الاعتماد».
لا تُقرّ شيئاً لا تتيقن منه؛ وما لا تستطيع التحقق منه صنّفه ⚠ ولا تصنّفه ✓.`
};

AGENTS_CONFIG.push({
  id: "agent7",
  number: 7,
  uiName: "Agent 7: Muraji' & Verifikasi Kaidah",
  stageLabel: "Tahap 4 • Audit akhir",
  shortDesc: "Audit seluruh keluaran terhadap kaidah Mantiq (kedua PDF) & Nahwu (Alfiyah, Mughni al-Labib)",
  defaultModel: "gemini-3.5-flash",
  systemInstruction: "أنت محقق علمي متخصص في المنطق والنحو العربي. التزم باللغة العربية الفصحى العلمية فقط."
});

AGENTS_CONFIG.forEach((a) => {
  a.systemInstruction = `${KAIDAH_UMUM}\n\n${a.systemInstruction}\n\n${AGENT_RULES[a.id] || ""}`;
});

// Contoh Ibarat Kitab Kuning (Mantiq, Ushul Fiqh & Nahwu)
const SAMPLE_IBARAT = [
  "إِذَا بَلَغَ الْمَاءُ قُلَّتَيْنِ لَمْ يَحْمِلِ الْخَبَثَ، وَالْمَاءُ الْمُسْتَعْمَلُ فِي رَفْعِ الْحَدَثِ قَلِيلٌ فَهُوَ غَيْرُ طَهُورٍ؛ لِأَنَّ كُلَّ مَاءٍ قَلِيلٍ اسْتُعْمِلَ فِي فَرْضِ الطَّهَارَةِ سُلِبَ طَهُورِيَّتُهُ.",
  "كُلُّ إِنْسَانٍ حَيَوَانٌ نَاطِقٌ، وَلَا شَيْءَ مِنَ الْحَجَرِ بِحَيَوَانٍ، فَلَا شَيْءَ مِنَ الْإِنْسَانِ بِحَجَرٍ. وَإِنْ كَانَتِ الشَّمْسُ طَالِعَةً فَالنَّهَارُ مَوْجُودٌ، وَلَكِنَّ الشَّمْسَ طَالِعَةٌ، فَيَنْتُجُ أَنَّ النَّهَارَ مَوْجُودٌ.",
  "يَجِبُ الْوُضُوءُ عَلَى كُلِّ مُكَلَّفٍ إِذَا أَرَادَ الصَّلَاةَ وَكَانَ مُحْدِثًا، وَلَا تَصِحُّ صَلَاتُهُ حَتَّى يَتَطَهَّرَ، وَإِنْ جَلَدْتُمُ الزَّانِيَ غَيْرَ الْمُحْصَنِ فَاجْلِدُوهُ مِائَةَ جَلْدَةٍ وَلَا تَأْخُذْكُمْ بِهِمَا رَأْفَةٌ."
];

// ============================================================================
// 2. STATE APLIKASI & LOCALSTORAGE KEYS
// ============================================================================

const STORAGE_KEYS = {
  API_KEY: "mantiq_ma_gemini_api_key",
  MODELS: "mantiq_ma_agent_models",
  THEME: "mantiq_ma_theme"
};

const appState = {
  isRunning: false,
  activeTab: "all",
  lastIbarat: "",
  selectedModels: {},
  statuses: {}, // 'waiting' | 'running' | 'done' | 'error'
  outputs: {},  // raw markdown string per agent
  errors: {},   // error message per agent
  durations: {} // execution time in seconds
};

// ============================================================================
// 3. INISIALISASI DOM & EVENT LISTENERS
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initApiKeyStorage();
  initAgentModels();
  renderAgentConfigCards();
  renderOutputCards();
  bindEvents();
});

function initTheme() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || "light";
  applyTheme(savedTheme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEYS.THEME, theme);

  const icon = document.getElementById("themeIcon");
  const label = document.getElementById("themeLabel");
  if (theme === "dark") {
    icon.textContent = "☀️";
    label.textContent = "Mode Terang";
  } else {
    icon.textContent = "🌙";
    label.textContent = "Mode Gelap";
  }
}

function initApiKeyStorage() {
  const apiKeyInput = document.getElementById("apiKeyInput");
  const savedKey = localStorage.getItem(STORAGE_KEYS.API_KEY) || "";
  apiKeyInput.value = savedKey;
  updateApiBadge(savedKey);
}

function updateApiBadge(key) {
  const badge = document.getElementById("apiSavedBadge");
  if (key && key.trim().length > 10) {
    badge.textContent = "Tersimpan di browser";
    badge.className = "badge badge-done";
  } else {
    badge.textContent = "Belum tersimpan";
    badge.className = "badge badge-neutral";
  }
}

function initAgentModels() {
  let savedModels = {};
  try {
    savedModels = JSON.parse(localStorage.getItem(STORAGE_KEYS.MODELS) || "{}");
  } catch {
    savedModels = {};
  }

  AGENTS_CONFIG.forEach((agent) => {
    const isValid = AVAILABLE_MODELS.some((m) => m.value === savedModels[agent.id]);
    appState.selectedModels[agent.id] = isValid ? savedModels[agent.id] : agent.defaultModel;
    appState.statuses[agent.id] = "waiting";
    appState.outputs[agent.id] = "";
    appState.errors[agent.id] = "";
    appState.durations[agent.id] = null;
  });
}

function bindEvents() {
  bindScanEvents();

  // Theme Toggle
  document.getElementById("themeToggleBtn").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  // API Key Auto-Save & Toggle Visibility
  const apiKeyInput = document.getElementById("apiKeyInput");
  apiKeyInput.addEventListener("input", (e) => {
    const val = e.target.value.trim();
    localStorage.setItem(STORAGE_KEYS.API_KEY, val);
    updateApiBadge(val);
    hideAlert();
  });

  document.getElementById("toggleApiVisibilityBtn").addEventListener("click", (e) => {
    const isPassword = apiKeyInput.type === "password";
    apiKeyInput.type = isPassword ? "text" : "password";
    e.target.textContent = isPassword ? "Sembunyikan" : "Tampilkan";
  });

  document.getElementById("clearApiBtn").addEventListener("click", () => {
    apiKeyInput.value = "";
    localStorage.removeItem(STORAGE_KEYS.API_KEY);
    updateApiBadge("");
  });

  // Preset Ibarat Buttons
  document.querySelectorAll(".btn-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-preset"));
      const textarea = document.getElementById("ibaratInput");
      textarea.value = SAMPLE_IBARAT[idx] || "";
      updateCharCount();
      hideAlert();
      textarea.focus();
    });
  });

  // Textarea Counter & Clear
  const ibaratInput = document.getElementById("ibaratInput");
  ibaratInput.addEventListener("input", () => {
    updateCharCount();
    hideAlert();
  });

  document.getElementById("clearIbaratBtn").addEventListener("click", () => {
    ibaratInput.value = "";
    updateCharCount();
    ibaratInput.focus();
  });

  // Run Multi-Agent Pipeline
  document.getElementById("runPipelineBtn").addEventListener("click", runMultiAgentPipeline);

  // Tab Navigation
  document.querySelectorAll(".tab-btn").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      tabBtn.classList.add("active");
      tabBtn.setAttribute("aria-selected", "true");
      appState.activeTab = tabBtn.getAttribute("data-tab");
      applyTabFilter();
    });
  });

  // Download Buttons
  document.getElementById("downloadMdBtn").addEventListener("click", () => downloadAllResults("md"));
  document.getElementById("downloadTxtBtn").addEventListener("click", () => downloadAllResults("txt"));
}

function updateCharCount() {
  const text = document.getElementById("ibaratInput").value.trim();
  const chars = text.length;
  const words = text ? text.split(/\s+/).length : 0;
  document.getElementById("charCount").textContent = `${chars} karakter • ${words} kata`;
}

function showAlert(message, type = "error") {
  const banner = document.getElementById("alertBanner");
  banner.textContent = message;
  banner.className = `alert-banner ${type === "info" ? "info" : ""}`;
}

function hideAlert() {
  const banner = document.getElementById("alertBanner");
  banner.classList.add("hidden");
}

// ============================================================================
// 4. RENDER UI KARTU KONFIGURASI AGEN & KARTU OUTPUT
// ============================================================================

function renderAgentConfigCards() {
  const grid = document.getElementById("agentConfigGrid");
  grid.innerHTML = "";

  AGENTS_CONFIG.forEach((agent) => {
    const card = document.createElement("div");
    card.className = "agent-config-card";
    card.id = `config-card-${agent.id}`;

    const optionsHtml = AVAILABLE_MODELS.map((model) => {
      const selected = appState.selectedModels[agent.id] === model.value ? "selected" : "";
      return `<option value="${model.value}" ${selected}>${model.label}</option>`;
    }).join("");

    card.innerHTML = `
      <div>
        <div class="agent-card-top">
          <span class="stage-pill">${agent.stageLabel}</span>
          <span id="status-badge-${agent.id}" class="badge badge-neutral">Menunggu</span>
        </div>
        <h3 class="agent-card-title">${agent.uiName}</h3>
        <p class="agent-card-subtitle">${agent.shortDesc}</p>
      </div>

      <div class="model-select-group">
        <label class="model-select-label" for="select-${agent.id}">Model AI:</label>
        <select id="select-${agent.id}" class="model-select" data-agent-id="${agent.id}">
          ${optionsHtml}
        </select>
        <button
          type="button"
          id="config-retry-${agent.id}"
          class="btn btn-retry-error btn-sm btn-full hidden"
          title="Jalankan ulang Agent ${agent.number} menggunakan model yang dipilih"
        >
          🔄 Ulangi Agent ${agent.number}
        </button>
      </div>
    `;

    grid.appendChild(card);

    // Event listener perubahan dropdown model
    const selectEl = card.querySelector(`#select-${agent.id}`);
    selectEl.addEventListener("change", (e) => {
      appState.selectedModels[agent.id] = e.target.value;
      localStorage.setItem(STORAGE_KEYS.MODELS, JSON.stringify(appState.selectedModels));

      const modelTag = document.getElementById(`output-model-tag-${agent.id}`);
      if (modelTag && appState.statuses[agent.id] !== "done") {
        modelTag.textContent = getModelLabel(e.target.value);
      }
    });

    // Event listener tombol retry pada kartu konfigurasi
    const configRetryBtn = card.querySelector(`#config-retry-${agent.id}`);
    configRetryBtn.addEventListener("click", () => retrySingleAgent(agent.id));
  });
}

function renderOutputCards() {
  const container = document.getElementById("resultsContainer");
  container.innerHTML = "";

  AGENTS_CONFIG.forEach((agent) => {
    const card = document.createElement("article");
    card.className = "output-card";
    card.id = `output-card-${agent.id}`;
    card.setAttribute("data-agent-id", agent.id);

    card.innerHTML = `
      <div class="output-card-header">
        <div class="output-title-wrap">
          <h3 class="output-agent-title">${agent.uiName}</h3>
          <span id="output-model-tag-${agent.id}" class="model-used-tag">${getModelLabel(appState.selectedModels[agent.id])}</span>
          <span id="output-duration-${agent.id}" class="meta-text"></span>
        </div>

        <div class="output-card-actions">
          <button
            type="button"
            id="retry-btn-${agent.id}"
            class="btn btn-retry hidden"
            title="Ulangi eksekusi agen ini dengan model yang terpilih"
          >
            🔄 Ulangi Agent
          </button>
          <button
            type="button"
            id="copy-btn-${agent.id}"
            class="btn btn-secondary"
            disabled
            title="Salin teks Arab hasil analisis agen ini"
          >
            📋 Salin Hasil (Arab)
          </button>
        </div>
      </div>

      <div id="output-body-${agent.id}" class="arabic-output" dir="rtl" lang="ar">
        <div class="arabic-placeholder">
          Hasil analisis <strong>${agent.uiName}</strong> akan tampil di sini dalam Bahasa Arab Fusha setelah pipeline dijalankan.
        </div>
      </div>
    `;

    container.appendChild(card);

    // Event listener tombol Ulangi Agent pada header kartu hasil
    const retryBtn = card.querySelector(`#retry-btn-${agent.id}`);
    retryBtn.addEventListener("click", () => retrySingleAgent(agent.id));

    // Salin Hasil (Arab) listener
    const copyBtn = card.querySelector(`#copy-btn-${agent.id}`);
    copyBtn.addEventListener("click", () => copyAgentOutput(agent.id, copyBtn));
  });

  applyTabFilter();
}

function applyTabFilter() {
  const active = appState.activeTab;
  document.querySelectorAll(".output-card").forEach((card) => {
    const agentId = card.getAttribute("data-agent-id");
    if (active === "all" || active === agentId) {
      card.classList.remove("hidden");
    } else {
      card.classList.add("hidden");
    }
  });
}

function getModelLabel(modelValue) {
  const found = AVAILABLE_MODELS.find((m) => m.value === modelValue);
  return found ? found.label : modelValue;
}

function setAgentStatus(agentId, status, extraInfo = "") {
  appState.statuses[agentId] = status;

  const badge = document.getElementById(`status-badge-${agentId}`);
  const card = document.getElementById(`config-card-${agentId}`);
  const modelTag = document.getElementById(`output-model-tag-${agentId}`);
  const durationEl = document.getElementById(`output-duration-${agentId}`);
  const headerRetryBtn = document.getElementById(`retry-btn-${agentId}`);
  const configRetryBtn = document.getElementById(`config-retry-${agentId}`);

  if (modelTag) {
    modelTag.textContent = getModelLabel(appState.selectedModels[agentId]);
  }

  card.classList.remove("is-running", "is-done", "is-error");

  if (status === "waiting") {
    badge.className = "badge badge-neutral";
    badge.textContent = "Menunggu";
    if (durationEl) durationEl.textContent = "";
    if (headerRetryBtn) headerRetryBtn.classList.add("hidden");
    if (configRetryBtn) configRetryBtn.classList.add("hidden");
  } else if (status === "running") {
    card.classList.add("is-running");
    badge.className = "badge badge-running";
    badge.innerHTML = `<span class="spinner" aria-hidden="true"></span> Memproses...`;
    if (durationEl) durationEl.textContent = "";
    if (headerRetryBtn) headerRetryBtn.disabled = true;
    if (configRetryBtn) configRetryBtn.disabled = true;
  } else if (status === "done") {
    card.classList.add("is-done");
    badge.className = "badge badge-done";
    badge.textContent = "Selesai";
    if (durationEl && extraInfo) durationEl.textContent = `(${extraInfo} dtk)`;
    if (headerRetryBtn) {
      headerRetryBtn.className = "btn btn-retry";
      headerRetryBtn.disabled = false;
    }
    if (configRetryBtn) {
      configRetryBtn.classList.add("hidden");
      configRetryBtn.disabled = false;
    }
  } else if (status === "error") {
    card.classList.add("is-error");
    badge.className = "badge badge-error";
    badge.textContent = "Error";
    if (durationEl) durationEl.textContent = "";
    if (headerRetryBtn) {
      headerRetryBtn.className = "btn btn-retry-error";
      headerRetryBtn.disabled = false;
    }
    if (configRetryBtn) {
      configRetryBtn.classList.remove("hidden");
      configRetryBtn.disabled = false;
    }
  }
}

function setOverallProgress(percent, labelText) {
  const bar = document.getElementById("pipelineProgressBar");
  const track = bar.parentElement;
  const label = document.getElementById("pipelineStageText");
  const pct = document.getElementById("pipelinePercentText");

  bar.style.width = `${percent}%`;
  track.setAttribute("aria-valuenow", String(percent));
  label.textContent = labelText;
  pct.textContent = `${percent}%`;
}

function recalculatePipelineSummary() {
  const statuses = Object.values(appState.statuses);
  const totalAgents = AGENTS_CONFIG.length;
  const doneCount = statuses.filter((s) => s === "done").length;
  const errorCount = statuses.filter((s) => s === "error").length;
  const runningCount = statuses.filter((s) => s === "running").length;

  const anySuccess = Object.values(appState.outputs).some((txt) => txt.trim().length > 0);
  document.getElementById("downloadMdBtn").disabled = !anySuccess;
  document.getElementById("downloadTxtBtn").disabled = !anySuccess;

  if (runningCount > 0) return;

  const percent = Math.round((doneCount / totalAgents) * 100);
  if (doneCount === totalAgents) {
    hideAlert();
    setOverallProgress(100, `Seluruh ${totalAgents} Agen selesai menganalisis ibarat kitab kuning!`);
  } else if (errorCount > 0) {
    setOverallProgress(
      percent,
      `${doneCount}/${totalAgents} Agen selesai • ${errorCount} Agen gagal (klik "Ulangi Agent" untuk mencoba lagi).`
    );
  }
}

// ============================================================================
// 5. INTEGRASI GOOGLE GEMINI REST API (NATIVE FETCH)
// ============================================================================

async function callGeminiAPI({ modelId, systemInstruction, userPrompt, apiKey, extraParts = [], temperature = 0.1 }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelId
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payload = {
    systemInstruction: {
      parts: [{ text: systemInstruction }]
    },
    contents: [
      {
        role: "user",
        parts: [...extraParts, { text: userPrompt }]
      }
    ],
    generationConfig: {
      temperature
    }
  };

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
  } catch (networkErr) {
    throw new Error(
      `Gagal terhubung ke server Google Gemini (Periksa koneksi internet Anda). Detail: ${networkErr.message}`
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Respons tidak valid dari server (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    const apiMsg = data?.error?.message || response.statusText || "Unknown API Error";
    if (response.status === 400) {
      throw new Error(`Permintaan ditolak / API Key tidak valid (HTTP 400): ${apiMsg}`);
    } else if (response.status === 403) {
      throw new Error(`Akses ditolak untuk model "${modelId}" (HTTP 403): ${apiMsg}`);
    } else if (response.status === 404) {
      throw new Error(`Model "${modelId}" tidak ditemukan atau belum tersedia pada endpoint API Anda (HTTP 404): ${apiMsg}`);
    } else if (response.status === 429) {
      throw new Error(`Kuota / Rate Limit terlampaui untuk model "${modelId}" (HTTP 429): ${apiMsg}`);
    } else {
      throw new Error(`Error Google Gemini API (HTTP ${response.status}): ${apiMsg}`);
    }
  }

  const candidate = data?.candidates?.[0];
  if (!candidate) {
    throw new Error("API tidak mengembalikan kandidat jawaban (kemungkinan terblokir filter keamanan).");
  }

  const parts = candidate?.content?.parts || [];
  const textOutput = parts.map((p) => p.text || "").join("").trim();

  if (!textOutput) {
    throw new Error(`Model mengembalikan teks kosong (Finish Reason: ${candidate.finishReason || "UNKNOWN"}).`);
  }

  return textOutput;
}

// ============================================================================
// 6. EKSEKUSI SATU AGEN, RETRY INDIVIDUAL, & ORKESTRASI PIPELINE
// ============================================================================

function buildPromptForAgent(agentId, ibaratText) {
  if (agentId === "agent7") {
    const sections = AGENTS_CONFIG.filter((x) => x.id !== "agent7")
      .map((x) => `=== مخرجات ${x.uiName} ===\n${appState.outputs[x.id] || "[لم يُنجَز]"}`)
      .join("\n\n");
    return `النص التراثي الأصلي:\n"${ibaratText}"\n\n---\n${sections}\n\n---\nراجع المخرجات أعلاه وفق تعليماتك.`;
  }

  if (agentId === "agent1") {
    return `حلل العبارة التراثية التالية تحليلاً منطقياً دقيقاً وفق تعليماتك:\n\n"${ibaratText}"`;
  }

  if (agentId === "agent2" || agentId === "agent4" || agentId === "agent5") {
    return `النص التراثي الأصلي:\n"${ibaratText}"\n\n---\nنتيجة التحليل الأولي (فك العبارة والكليات والقضايا المستخرجة من المرحلة الأولى):\n${appState.outputs.agent1}`;
  }

  if (agentId === "agent3") {
    return `النص التراثي الأصلي:\n"${ibaratText}"\n\n---\nقائمة القضايا المصنفة من المرحلة السابقة:\n${appState.outputs.agent2}\n\n---\nالمطلوب: استخرج التناقض (النقيض) والعكس المستوي لكل قضية مصنفة أعلاه بدقة.`;
  }

  if (agentId === "agent6") {
    const contextPart = appState.outputs.agent1
      ? `\n\n---\nفك العبارة وتقدير المحذوفات من المرحلة الأولى (للاستئناس النحوي):\n${appState.outputs.agent1}`
      : "";
    return `أعرب النص التراثي التالي إعراباً نحوياً تفصيلياً شاملاً لكل جملة ولكل كلمة:\n\n"${ibaratText}"${contextPart}`;
  }

  return ibaratText;
}

async function executeSingleAgent(agentConfig, userPrompt, apiKey) {
  const agentId = agentConfig.id;
  const modelId = appState.selectedModels[agentId];
  const outputBody = document.getElementById(`output-body-${agentId}`);
  const copyBtn = document.getElementById(`copy-btn-${agentId}`);

  setAgentStatus(agentId, "running");
  outputBody.innerHTML = `<div class="arabic-placeholder">Sedang memproses analisis dengan <strong>${getModelLabel(modelId)}</strong>...</div>`;
  copyBtn.disabled = true;

  const startTime = performance.now();

  try {
    const resultMarkdown = await callGeminiAPI({
      modelId,
      systemInstruction: agentConfig.systemInstruction,
      userPrompt,
      apiKey
    });

    const elapsedSec = ((performance.now() - startTime) / 1000).toFixed(1);
    appState.outputs[agentId] = resultMarkdown;
    appState.errors[agentId] = "";
    appState.durations[agentId] = elapsedSec;

    outputBody.innerHTML = renderMarkdownToRtlHtml(resultMarkdown);
    copyBtn.disabled = false;
    setAgentStatus(agentId, "done", elapsedSec);

    return { ok: true, output: resultMarkdown };
  } catch (err) {
    appState.outputs[agentId] = "";
    appState.errors[agentId] = err.message;
    appState.durations[agentId] = null;

    outputBody.innerHTML = `
      <div class="arabic-error-box">
        <div>
          <strong>Gagal menjalankan ${agentConfig.uiName} (${getModelLabel(modelId)}):</strong><br/>
          ${escapeHtml(err.message)}
        </div>
        <div class="error-actions">
          <button type="button" class="btn btn-retry-error btn-sm inline-retry-btn" data-agent-id="${agentId}">
            🔄 Ulangi Agent Ini
          </button>
          <span class="error-hint">Tips: Anda dapat mengganti model AI pada dropdown di bagian atas sebelum mengulangi.</span>
        </div>
      </div>
    `;

    const inlineRetryBtn = outputBody.querySelector(".inline-retry-btn");
    if (inlineRetryBtn) {
      inlineRetryBtn.addEventListener("click", () => retrySingleAgent(agentId));
    }

    copyBtn.disabled = true;
    setAgentStatus(agentId, "error");

    return { ok: false, error: err.message };
  }
}

/**
 * Mengulangi eksekusi satu agen secara individual + melanjutkan agen dependen jika diperlukan
 */
async function retrySingleAgent(agentId) {
  if (appState.isRunning || appState.statuses[agentId] === "running") {
    return;
  }

  const apiKey = document.getElementById("apiKeyInput").value.trim();
  if (!apiKey) {
    showAlert("Harap masukkan Google Gemini API Key terlebih dahulu sebelum mengulangi agen.");
    document.getElementById("apiKeyInput").focus();
    return;
  }

  const ibaratText =
    appState.lastIbarat || document.getElementById("ibaratInput").value.trim();
  if (!ibaratText) {
    showAlert("Teks ibarat kitab kuning kosong. Masukkan teks ibarat terlebih dahulu.");
    document.getElementById("ibaratInput").focus();
    return;
  }

  // Validasi prasyarat data untuk Agent 2, 4, 5 (Agent 6 bisa jalan mandiri maupun dengan hasil Agent 1)
  if (["agent2", "agent4", "agent5"].includes(agentId) && !appState.outputs.agent1) {
    showAlert("Agent 1 belum memiliki hasil. Jalankan atau ulangi Agent 1 terlebih dahulu.");
    return;
  }

  if (agentId === "agent7" && !Object.keys(appState.outputs).some((k) => k !== "agent7" && appState.outputs[k])) {
    showAlert("Belum ada hasil agen 1-6 untuk diverifikasi. Jalankan pipeline terlebih dahulu.");
    return;
  }

  if (agentId === "agent3" && !appState.outputs.agent2) {
    showAlert("Agent 2 belum memiliki hasil klasifikasi Qadiyyah. Ulangi Agent 2 terlebih dahulu.");
    return;
  }

  hideAlert();
  const agentCfg = AGENTS_CONFIG.find((a) => a.id === agentId);
  if (!agentCfg) return;

  setOverallProgress(50, `Mengulangi ${agentCfg.uiName} dengan model ${getModelLabel(appState.selectedModels[agentId])}...`);

  const prompt = buildPromptForAgent(agentId, ibaratText);
  const res = await executeSingleAgent(agentCfg, prompt, apiKey);

  // Jika Agent 1 diulang dan berhasil, otomatis lanjutkan agen Tahap 2 & 3 yang belum selesai
  if (agentId === "agent1" && res.ok) {
    const stage2ToRun = ["agent2", "agent4", "agent5", "agent6"].filter(
      (id) => appState.statuses[id] !== "done"
    );

    if (stage2ToRun.length > 0) {
      setOverallProgress(65, "Agent 1 berhasil! Melanjutkan agen Tahap 2 yang tertunda...");
      await Promise.all(
        stage2ToRun.map((id) => {
          const cfg = AGENTS_CONFIG.find((a) => a.id === id);
          return executeSingleAgent(cfg, buildPromptForAgent(id, ibaratText), apiKey);
        })
      );
    }

    if (appState.statuses.agent2 === "done" && appState.statuses.agent3 !== "done") {
      setOverallProgress(88, "Melanjutkan Agent 3 (Tanaqud & 'Aks Mustawi)...");
      const cfg3 = AGENTS_CONFIG.find((a) => a.id === "agent3");
      await executeSingleAgent(cfg3, buildPromptForAgent("agent3", ibaratText), apiKey);
    }
  }

  // Jika Agent 2 diulang dan berhasil, otomatis jalankan Agent 3 jika belum selesai
  if (agentId === "agent2" && res.ok && appState.statuses.agent3 !== "done") {
    setOverallProgress(85, "Agent 2 berhasil! Otomatis menjalankan Agent 3 (Tanaqud & 'Aks Mustawi)...");
    const cfg3 = AGENTS_CONFIG.find((a) => a.id === "agent3");
    await executeSingleAgent(cfg3, buildPromptForAgent("agent3", ibaratText), apiKey);
  }

  recalculatePipelineSummary();
}

async function runMultiAgentPipeline() {
  if (appState.isRunning) return;

  const apiKey = document.getElementById("apiKeyInput").value.trim();
  const ibaratText = document.getElementById("ibaratInput").value.trim();

  if (!apiKey) {
    showAlert("Harap masukkan Google Gemini API Key terlebih dahulu sebelum menjalankan analisis.");
    document.getElementById("apiKeyInput").focus();
    return;
  }

  if (!ibaratText) {
    showAlert("Harap masukkan teks ibarat kitab kuning atau pilih salah satu tombol 'Contoh Ibarat'.");
    document.getElementById("ibaratInput").focus();
    return;
  }

  hideAlert();
  appState.isRunning = true;
  appState.lastIbarat = ibaratText;

  const runBtn = document.getElementById("runPipelineBtn");
  const runBtnText = document.getElementById("runBtnText");
  const downloadMdBtn = document.getElementById("downloadMdBtn");
  const downloadTxtBtn = document.getElementById("downloadTxtBtn");

  runBtn.disabled = true;
  runBtnText.textContent = "Pipeline Sedang Berjalan...";
  downloadMdBtn.disabled = true;
  downloadTxtBtn.disabled = true;

  // Reset status seluruh agen ke 'Menunggu'
  AGENTS_CONFIG.forEach((agent) => {
    appState.outputs[agent.id] = "";
    appState.errors[agent.id] = "";
    setAgentStatus(agent.id, "waiting");
    document.getElementById(`copy-btn-${agent.id}`).disabled = true;
    document.getElementById(`output-body-${agent.id}`).innerHTML = `
      <div class="arabic-placeholder">Menunggu giliran eksekusi dalam pipeline...</div>
    `;
  });

  const agent1Cfg = AGENTS_CONFIG.find((a) => a.id === "agent1");
  const agent2Cfg = AGENTS_CONFIG.find((a) => a.id === "agent2");
  const agent3Cfg = AGENTS_CONFIG.find((a) => a.id === "agent3");
  const agent4Cfg = AGENTS_CONFIG.find((a) => a.id === "agent4");
  const agent5Cfg = AGENTS_CONFIG.find((a) => a.id === "agent5");
  const agent6Cfg = AGENTS_CONFIG.find((a) => a.id === "agent6");

  try {
    // ------------------------------------------------------------------------
    // TAHAP 1 (SEQUENTIAL): Agent 1 — Tasawwurat & Pemisah Qadiyyah
    // ------------------------------------------------------------------------
    setOverallProgress(12, "Tahap 1/3: Menjalankan Agent 1 (Tasawwurat & Pemisah Qadiyyah)...");

    const res1 = await executeSingleAgent(
      agent1Cfg,
      buildPromptForAgent("agent1", ibaratText),
      apiKey
    );

    if (!res1.ok) {
      ["agent2", "agent3", "agent4", "agent5", "agent6", "agent7"].forEach((id) => {
        setAgentStatus(id, "error");
        document.getElementById(`output-body-${id}`).innerHTML = `
          <div class="arabic-error-box">
            <div>Dibatalkan karena <strong>Agent 1</strong> gagal memproses ibarat. Ulangi Agent 1 setelah memperbaiki API Key atau model.</div>
            <div class="error-actions">
              <button type="button" class="btn btn-retry-error btn-sm inline-retry-a1">
                🔄 Ulangi Agent 1 &amp; Lanjutkan Pipeline
              </button>
              ${
                id === "agent6"
                  ? `<button type="button" class="btn btn-retry btn-sm inline-retry-a6">▶ Jalankan I'rab (Agent 6) Saja</button>`
                  : ""
              }
            </div>
          </div>
        `;
        const btn = document.getElementById(`output-body-${id}`).querySelector(".inline-retry-a1");
        if (btn) btn.addEventListener("click", () => retrySingleAgent("agent1"));

        const btnA6 = document.getElementById(`output-body-${id}`).querySelector(".inline-retry-a6");
        if (btnA6) btnA6.addEventListener("click", () => retrySingleAgent("agent6"));
      });
      setOverallProgress(100, "Pipeline berhenti pada Tahap 1 karena Agent 1 mengalami error.");
      showAlert("Tahap 1 (Agent 1) gagal. Anda bisa mengganti model Agent 1 lalu klik 'Ulangi Agent 1'.");
      return;
    }

    // ------------------------------------------------------------------------
    // TAHAP 2 (PARALLEL): Agent 2, Agent 4, Agent 5, dan Agent 6 via Promise.all()
    // ------------------------------------------------------------------------
    setOverallProgress(40, "Tahap 2/3 (Paralel): Menjalankan Agent 2, 4, 5, dan 6 (I'rab Nahwu) bersamaan...");

    const [res2] = await Promise.all([
      executeSingleAgent(agent2Cfg, buildPromptForAgent("agent2", ibaratText), apiKey),
      executeSingleAgent(agent4Cfg, buildPromptForAgent("agent4", ibaratText), apiKey),
      executeSingleAgent(agent5Cfg, buildPromptForAgent("agent5", ibaratText), apiKey),
      executeSingleAgent(agent6Cfg, buildPromptForAgent("agent6", ibaratText), apiKey)
    ]);

    // ------------------------------------------------------------------------
    // TAHAP 3 (DEPENDENT SEQUENTIAL): Agent 3 setelah Agent 2 selesai
    // ------------------------------------------------------------------------
    if (res2.ok) {
      setOverallProgress(82, "Tahap 3/3: Menjalankan Agent 3 (Tanaqud & 'Aks Mustawi) dari hasil Agent 2...");
      await executeSingleAgent(agent3Cfg, buildPromptForAgent("agent3", ibaratText), apiKey);
    } else {
      setAgentStatus("agent3", "error");
      document.getElementById("output-body-agent3").innerHTML = `
        <div class="arabic-error-box">
          <div>
            <strong>Agent 3 tidak dapat dijalankan:</strong> Tahap ini bergantung pada hasil klasifikasi <strong>Agent 2</strong> yang mengalami error.
          </div>
          <div class="error-actions">
            <button type="button" class="btn btn-retry-error btn-sm inline-retry-a2">
              🔄 Ulangi Agent 2 (Otomatis Lanjut Agent 3)
            </button>
          </div>
        </div>
      `;
      const btnA2 = document.getElementById("output-body-agent3").querySelector(".inline-retry-a2");
      if (btnA2) btnA2.addEventListener("click", () => retrySingleAgent("agent2"));
    }

    // ------------------------------------------------------------------------
    // TAHAP 4: Agent 7 — audit seluruh keluaran terhadap kaidah rujukan
    // ------------------------------------------------------------------------
    setOverallProgress(92, "Tahap 4/4: Agent 7 memverifikasi seluruh keluaran terhadap kaidah Mantiq & Nahwu...");
    await executeSingleAgent(
      AGENTS_CONFIG.find((x) => x.id === "agent7"),
      buildPromptForAgent("agent7", ibaratText),
      apiKey
    );

    recalculatePipelineSummary();

    const anyError = Object.values(appState.statuses).includes("error");
    if (anyError) {
      showAlert(
        "Sebagian agen selesai, namun ada agen yang gagal. Silakan ganti model jika perlu lalu klik 'Ulangi Agent' pada agen yang error.",
        "info"
      );
    }
  } finally {
    appState.isRunning = false;
    runBtn.disabled = false;
    runBtnText.textContent = "Jalankan Analisis Multi-Agent";
  }
}

// ============================================================================
// 7. SALIN HASIL & UNDUH SEMUA HASIL (.MD / .TXT)
// ============================================================================

async function copyAgentOutput(agentId, buttonEl) {
  const text = appState.outputs[agentId];
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    const originalText = buttonEl.textContent;
    buttonEl.textContent = "✓ Tersalin!";
    setTimeout(() => {
      buttonEl.textContent = originalText;
    }, 1800);
  } catch {
    showAlert("Gagal menyalin teks ke clipboard browser.");
  }
}

function downloadAllResults(ext) {
  const ibaratText = appState.lastIbarat || document.getElementById("ibaratInput").value.trim();
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");

  let content = "";
  if (ext === "md") {
    content += `# التحليل المنطقي والأصولي والنحوي للنصوص التراثية\n`;
    content += `**Mantiq, Ushul Fiqh & Nahwu Multi-Agent Analyzer**\n\n`;
    content += `## النص التراثي الأصلي (Ibarat)\n> ${ibaratText}\n\n---\n\n`;

    AGENTS_CONFIG.forEach((agent) => {
      const modelLabel = getModelLabel(appState.selectedModels[agent.id]);
      const out = appState.outputs[agent.id];
      const err = appState.errors[agent.id];
      content += `## ${agent.uiName} (${modelLabel})\n\n`;
      if (out) {
        content += `${out}\n\n---\n\n`;
      } else if (err) {
        content += `*[Error: ${err}]*\n\n---\n\n`;
      } else {
        content += `*[Belum ada hasil]*\n\n---\n\n`;
      }
    });
  } else {
    content += `====================================================\n`;
    content += `التحليل المنطقي والأصولي والنحوي للنصوص التراثية\n`;
    content += `Mantiq, Ushul Fiqh & Nahwu Multi-Agent Analyzer\n`;
    content += `====================================================\n\n`;
    content += `النص التراثي الأصلي:\n${ibaratText}\n\n`;

    AGENTS_CONFIG.forEach((agent) => {
      const modelLabel = getModelLabel(appState.selectedModels[agent.id]);
      const out = appState.outputs[agent.id];
      const err = appState.errors[agent.id];
      content += `----------------------------------------------------\n`;
      content += `${agent.uiName} [${modelLabel}]\n`;
      content += `----------------------------------------------------\n`;
      content += out ? `${out}\n\n` : err ? `[Error: ${err}]\n\n` : `[Belum ada hasil]\n\n`;
    });
  }

  const mimeType = ext === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8";
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `analisis-mantiq-ushul-irab-${timestamp}.${ext}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================================================
// 8. MARKDOWN-TO-HTML PARSER UNTUK TEKS ARAB RTL (LIST, BOLD, TABLE, HEADING)
// ============================================================================

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatInlineMarkdown(escapedText) {
  return escapedText
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function renderMarkdownToRtlHtml(markdown) {
  if (!markdown) return "";

  const lines = escapeHtml(markdown).split(/\r?\n/);
  const htmlBlocks = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(line)) {
      htmlBlocks.push("<hr />");
      i++;
      continue;
    }

    // Headings (# to ####)
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = formatInlineMarkdown(headingMatch[2]);
      htmlBlocks.push(`<h${level}>${content}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote (>)
    if (line.startsWith("&gt;")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith("&gt;")) {
        quoteLines.push(formatInlineMarkdown(lines[i].trim().replace(/^&gt;\s?/, "")));
        i++;
      }
      htmlBlocks.push(`<blockquote>${quoteLines.join("<br />")}</blockquote>`);
      continue;
    }

    // Markdown Table (| col | col |)
    if (line.startsWith("|") && i + 1 < lines.length && /^\|?[\s:-]+\|[\s|:-]+\|?$/.test(lines[i + 1].trim())) {
      const parseRow = (rowStr) =>
        rowStr
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => formatInlineMarkdown(cell.trim()));

      const headers = parseRow(line);
      i += 2;

      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseRow(lines[i].trim()));
        i++;
      }

      const theadHtml = `<thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>`;
      const tbodyHtml = `<tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
      htmlBlocks.push(`<table>${theadHtml}${tbodyHtml}</table>`);
      continue;
    }

    // Unordered List (* atau -)
    if (/^[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*+]\s+/, "");
        items.push(`<li>${formatInlineMarkdown(itemText)}</li>`);
        i++;
      }
      htmlBlocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Ordered List (1. atau ١.)
    if (/^(?:\d+|[٠-٩]+)[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^(?:\d+|[٠-٩]+)[.)]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^(?:\d+|[٠-٩]+)[.)]\s+/, "");
        items.push(`<li>${formatInlineMarkdown(itemText)}</li>`);
        i++;
      }
      htmlBlocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Paragraf biasa
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^(?:\d+|[٠-٩]+)[.)]\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith("|") &&
      !lines[i].trim().startsWith("&gt;")
    ) {
      paraLines.push(formatInlineMarkdown(lines[i].trim()));
      i++;
    }
    htmlBlocks.push(`<p>${paraLines.join("<br />")}</p>`);
  }

  return htmlBlocks.join("\n");
}

// ============================================================================
// 9. SCAN PDF / GAMBAR -> TEKS (Gemini multimodal, tanpa library eksternal)
// ============================================================================

const SCAN_STORAGE_MODEL = "mantiq_ma_scan_model";
const SCAN_MAX_BYTES = 18 * 1024 * 1024; // batas aman request inline Gemini (~20 MB)
const SCAN_SYSTEM = `أنت ناسخ آلي أمين (OCR) متخصص في الكتب التراثية العربية المطبوعة والمخطوطة.
القواعد الإلزامية:
١. انقل النص حرفياً كما هو مطبوع بترتيب القراءة الصحيح (من اليمين إلى اليسار)، دون تصحيح ولا اختصار ولا شرح ولا ترجمة.
٢. احفظ التشكيل كما هو في المصدر؛ لا تضف تشكيلاً غير موجود ولا تحذف الموجود.
٣. إذا تعذرت قراءة كلمة فاكتب [؟] مكانها ولا تخمّن؛ وإذا ترددت بين قراءتين فاكتب الأرجح ثم [؟] بعدها.
٤. تجاهل أرقام الصفحات والترويسة والتذييل المتكرر. وافصل الحواشي السفلية عن المتن بسطر: ——— الحاشية ———.
٥. حافظ على الفقرات وبدايات الأبيات والأقواس، وانقل الآيات بأقواسها ﴿ ﴾ إن وُجدت.
٦. افصل بين الصفحات بسطر فارغ. وما كان بغير العربية فانقله كما هو دون ترجمة.
٧. لا تُخرج مقدمة ولا تعليقاً ولا علامات Markdown؛ النص المنقول فقط.`;

const scanState = { files: [], busy: false };

function bindScanEvents() {
  const drop = document.getElementById("scanDrop");
  const input = document.getElementById("scanFileInput");
  const select = document.getElementById("scanModelSelect");
  if (!drop || !input || !select) return;

  const saved = localStorage.getItem(SCAN_STORAGE_MODEL);
  select.innerHTML = AVAILABLE_MODELS.map(
    (m) => `<option value="${m.value}">${m.label}</option>`
  ).join("");
  select.value = AVAILABLE_MODELS.some((m) => m.value === saved) ? saved : "gemini-3.5-flash";
  select.addEventListener("change", () => localStorage.setItem(SCAN_STORAGE_MODEL, select.value));

  drop.addEventListener("click", () => input.click());
  drop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); }
  });
  input.addEventListener("change", () => { addScanFiles(input.files); input.value = ""; });
  ["dragenter", "dragover"].forEach((ev) =>
    drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("is-over"); })
  );
  ["dragleave", "drop"].forEach((ev) =>
    drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("is-over"); })
  );
  drop.addEventListener("drop", (e) => addScanFiles(e.dataTransfer.files));
  document.addEventListener("paste", (e) => {
    const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith("image/"));
    if (files.length) addScanFiles(files);
  });
  document.getElementById("scanRunBtn").addEventListener("click", runScan);
}

function isScanSupported(f) {
  return f.type === "application/pdf" || f.type.startsWith("image/") || /\.(pdf|png|jpe?g|webp|heic|heif)$/i.test(f.name);
}

function addScanFiles(fileList) {
  const accepted = [...fileList].filter(isScanSupported);
  if (accepted.length < fileList.length) showAlert("Sebagian berkas dilewati: hanya PDF dan gambar yang didukung.", "info");
  scanState.files.push(...accepted);
  renderScanList();
}

function renderScanList() {
  const list = document.getElementById("scanList");
  list.innerHTML = scanState.files
    .map((f, i) => `<li><span>${escapeHtml(f.name)} <small>(${(f.size / 1024 / 1024).toFixed(2)} MB)</small></span>
      <button type="button" class="btn-link" data-remove="${i}">Hapus</button></li>`)
    .join("");
  list.querySelectorAll("[data-remove]").forEach((b) =>
    b.addEventListener("click", () => { scanState.files.splice(Number(b.dataset.remove), 1); renderScanList(); })
  );
  document.getElementById("scanRunBtn").disabled = scanState.files.length === 0 || scanState.busy;
}

async function prepareScanFile(file) {
  // Gambar besar diperkecil (maks. 2400 px) agar request tidak melebihi batas
  if (file.type.startsWith("image/") && file.size > 1.5 * 1024 * 1024 && !/hei[cf]/.test(file.type)) {
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
      return { mimeType: "image/jpeg", data: canvas.toDataURL("image/jpeg", 0.92).split(",")[1] };
    } catch { /* jatuh ke pembacaan langsung */ }
  }
  const data = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
  const mimeType = file.type || (/\.pdf$/i.test(file.name) ? "application/pdf" : "image/jpeg");
  return { mimeType, data };
}

async function runScan() {
  if (scanState.busy || !scanState.files.length) return;
  const apiKey = document.getElementById("apiKeyInput").value.trim();
  const status = document.getElementById("scanStatus");
  if (!apiKey) { showAlert("Masukkan Google Gemini API Key terlebih dahulu sebelum memindai."); return; }

  scanState.busy = true;
  document.getElementById("scanRunBtn").disabled = true;
  status.textContent = "Menyiapkan berkas...";
  hideAlert();

  try {
    const parts = [];
    let bytes = 0;
    for (const f of scanState.files) {
      const p = await prepareScanFile(f);
      bytes += p.data.length * 0.75;
      parts.push({ inlineData: p });
    }
    if (bytes > SCAN_MAX_BYTES) {
      throw new Error(`Total ukuran berkas ±${(bytes / 1024 / 1024).toFixed(1)} MB melebihi batas ±18 MB. Pindai per bagian atau kompres PDF terlebih dahulu.`);
    }
    const pages = document.getElementById("scanPages").value.trim();
    const userPrompt = pages
      ? `انسخ نص الصفحات التالية فقط من ملفات PDF: ${pages}. أما الصور فانسخها كاملة. التزم بالقواعد.`
      : "انسخ النص الكامل من جميع الملفات المرفقة بالترتيب، والتزم بالقواعد.";

    const modelId = document.getElementById("scanModelSelect").value;
    status.textContent = `Memindai dengan ${getModelLabel(modelId)}...`;
    const t0 = performance.now();
    const text = await callGeminiAPI({ modelId, systemInstruction: SCAN_SYSTEM, userPrompt, apiKey, extraParts: parts, temperature: 0 });

    const box = document.getElementById("ibaratInput");
    const replace = document.getElementById("scanReplace").checked;
    box.value = replace || !box.value.trim() ? text : `${box.value.trim()}\n\n${text}`;
    box.dispatchEvent(new Event("input"));
    const unclear = (text.match(/\[؟\]/g) || []).length;
    status.textContent = `Selesai dalam ${((performance.now() - t0) / 1000).toFixed(1)} dtk. ` +
      (unclear ? `${unclear} kata ditandai [؟] (tidak terbaca): periksa dan perbaiki sebelum analisis.` : "Periksa hasil pindaian terhadap sumber sebelum menjalankan analisis.");
  } catch (err) {
    status.textContent = "";
    showAlert(`Pemindaian gagal: ${err.message}`);
  } finally {
    scanState.busy = false;
    renderScanList();
  }
}