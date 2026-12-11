import type { MarketFailure } from '../application/market';
import type { PriceFailure } from '../application/prices';
import type { MarketErrorCode, PriceBasis } from '../domain/market';
import type { PriceErrorCode, PriceKind } from '../domain/price';
import type { PriceVoiceField } from '../domain/price-voice';
import type { PurchaseVoiceField } from '../domain/purchase-voice';
import type { TableLineBasis } from '../application/calculators';
import { SOURCE_MAX } from '../domain/quantities';

// Arabic text for the price log. Wording from the design: S24.1 «سجل الأسعار», S24.2 «تاريخ سعر …», S24.3 «إضافة سعر».
// The design's «بيانات توضيحية» and «أمثلة تصميمية» were demo notes; the app says instead that it never forecasts.

export const priceTextAr = {
  back: 'رجوع',
  lyd: 'د.ل',
  requiredHint: 'الحقول المميزة بـ * مطلوبة.',

  log: {
    pageTitle: 'سجل الأسعار',
    title: 'سجل الأسعار',
    subtitle: 'أسعار مسجلة للمشروع',
    lastUpdate: (date: string, unit: string) => `آخر تحديث: ${date} · لكل ${unit}`,
    expiringCount: (n: number) => (n === 1 ? 'عرض سعر واحد ينتهي خلال 7 أيام.' : `${n} عروض أسعار تنتهي خلال 7 أيام.`),
    empty: 'لا أسعار مسجلة بعد',
    emptyNote: 'سجّل ما دفعته أو ما عرضه عليك المورد، لتقارن الأسعار عبر الوقت.',
    noForecast: 'يعرض النظام ما سجلته فقط، ولا يتوقع الأسعار.',
    add: 'إضافة سعر',
    openLabel: (material: string, unit: string) => `تاريخ سعر ${material} لكل ${unit}`,
    added: 'حُفظ السعر.',
    deleted: 'حُذف السعر، وبقي أثره في سجل التدقيق.',
    /** Owner's decision of 11 Dec 2026: the row shows the last PAID price; a newer quote is shown apart. */
    quoteAside: (price: string, date: string) => `أحدث عرض مورد: ${price} د.ل · ${date}`,
  },

  history: {
    pageTitle: 'تاريخ السعر',
    title: (material: string) => `تاريخ سعر ${material}`,
    subtitle: (unit: string) => `لكل ${unit} · أسعار المشروع المسجلة`,
    /** The card shows what the owner last PAID, like the chart under it (owner's decision of 8 Dec 2026). */
    latest: 'آخر سعر مدفوع',
    latestQuote: 'آخر عرض مورد · لا سعر مدفوع بعد',
    /** A purchase recorded on a quantity line counts as a paid price (11 Dec 2026); it is changed from its line, not here. */
    fromPurchase: 'شراء مسجل في بند المواد',
    transport: (amount: string) => `نقل ${amount} د.ل`,
    noForecast: 'هذه أسعار سجلتها أنت فقط؛ لا توقع لما سيأتي.',
    addUpdate: 'إضافة تحديث للسعر',
    notFound: 'لا أسعار لهذه المادة بهذه الوحدة.',
    delete: 'حذف',
    deleteLabel: (date: string) => `حذف سعر ${date}`,
    deleteConfirm: (date: string) => `حذف سعر ${date}؟ تبقى قيمه في سجل التدقيق.`,
    /** FR-MAT-09: the chart of what the owner paid (decision of 8 Dec 2026). */
    chart: {
      title: 'تغيّر ما دفعته',
      // U+2066…U+2069 keep «16.9%» in order inside Arabic text (the % stays after the number).
      up: (pct: number) => `ارتفع \u2066${pct}%\u2069`,
      down: (pct: number) => `انخفض \u2066${pct}%\u2069`,
      flat: 'لم يتغيّر',
      changed: (amount: string) => `تغيّر ${amount} د.ل`,
      fromTo: (from: string, to: string, date: string) => `من ${from} إلى ${to} د.ل منذ ${date}`,
      single: (price: string, date: string) => `سعر مدفوع واحد حتى الآن: ${price} د.ل في ${date}`,
      range: (low: string, high: string) => `أدنى سعر ${low} · أعلى سعر ${high} د.ل`,
      needMore: (min: number, have: number) => `يظهر الرسم بعد ${min} أسعار مدفوعة في أيام مختلفة؛ لديك ${have}.`,
      paidOnly: 'الأسعار المدفوعة فقط، سعر واحد لكل يوم؛ عروض الموردين لا تدخل الرسم.',
    },
  },

  status: {
    paid: 'سعر مدفوع',
    quote: 'عرض مورد',
    expiring: (days: number) => (days === 0 ? 'ينتهي اليوم' : days === 1 ? 'ينتهي غدًا' : `ينتهي خلال ${days} أيام`),
    expired: 'عرض منتهي',
  },

  form: {
    pageTitle: 'إضافة سعر',
    title: 'إضافة سعر',
    subtitle: 'وثّق السعر ومصدره للمقارنة',
    material: 'المادة',
    unit: 'الوحدة',
    price: 'السعر · د.ل',
    kind: 'نوع السعر',
    kinds: { paid: 'سعر دفعته', quote: 'عرض من مورد' } satisfies Record<PriceKind, string>,
    supplier: 'المورد',
    date: 'التاريخ',
    expiresOn: 'العرض صالح حتى',
    expiresOnHint: 'للعروض فقط، إن ذكرها المورد.',
    transport: 'تكلفة النقل · د.ل',
    note: 'ملاحظات',
    optional: 'اختياري',
    submit: 'حفظ السعر',
    submitting: 'جارٍ الحفظ…',
  },
} as const;

// Voice fill-in of «إضافة سعر» (6 Dec 2026), the same words as the quick expense's «قل المصروف».
export const priceVoiceAr = {
  button: 'قل السعر',
  buttonNote: 'مثل: «الحديد 12 بخمسمية وثلاثين القنطار عند مورد الأمل». نملأ الحقول الفارغة لتراجعها.',
  listening: 'أستمع… تكلّم الآن',
  recording: 'أسجّل… اضغط للإيقاف',
  stop: 'إيقاف',
  thinking: 'جارٍ فهم ما قلته…',
  privacy: 'يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية لفهمه. لا يُحفظ شيء حتى تضغط «حفظ السعر».',
  heard: (text: string) => `سمعت: «${text}»`,
  filled: (fields: string) => `ملأتُ: ${fields}. راجعها قبل الحفظ.`,
  nothingFilled: 'لم أجد ما أملؤه في الحقول الفارغة. اكتب الحقول بنفسك أو أعد المحاولة.',
  notUnderstood: (fields: string) => `لم أفهم: ${fields}، فتركتها كما هي.`,
  futureDate: (iso: string) =>
    `التاريخ الذي قلته (${iso.split('-').reverse().join('/')}) لم يأتِ بعد، والسعر يُسجَّل بيوم دفعه أو عرضه، فتركتُ التاريخ كما هو.`,
  localNote: 'الخدمة الذكية غير متاحة الآن، ففُهم كلامك بطريقة مبسّطة. راجع الحقول جيدًا.',
  fields: {
    material: 'المادة',
    unit: 'الوحدة',
    price: 'السعر',
    kind: 'نوع السعر',
    supplier: 'المورد',
    recordedOn: 'التاريخ',
    transport: 'تكلفة النقل',
  } satisfies Record<PriceVoiceField, string>,
  failed: {
    not_configured: 'الإدخال بالصوت غير متاح الآن.',
    quota: 'نفدت الحصة المجانية للإدخال بالصوت مؤقتًا. اكتب الحقول بنفسك وأعد المحاولة لاحقًا.',
    unavailable: 'تعذّر فهم الصوت الآن. تحقق من الاتصال وأعد المحاولة، أو اكتب الحقول بنفسك.',
    nothing_said: 'لم أسمع شيئًا واضحًا. أعد المحاولة وتكلّم قرب الهاتف.',
    no_microphone: 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب الحقول بنفسك.',
    not_allowed: 'الإدخال بالصوت لمن يسجّل الأسعار في هذا المشروع.',
  },
} as const;

export const priceErrorsAr: Record<PriceErrorCode, string> = {
  required: 'هذا الحقل مطلوب.',
  too_short: 'النص قصير جدًا.',
  too_long: 'النص طويل جدًا.',
  invalid_number: 'اكتب رقمًا صحيحًا بثلاث خانات عشرية على الأكثر، مثل 4,000 أو 42.5',
  must_be_positive: 'يجب أن يكون المبلغ أكبر من صفر.',
  too_large: 'الرقم كبير جدًا.',
  unknown_choice: 'اختر من القائمة.',
  invalid_date: 'التاريخ غير صحيح.',
  date_in_future: 'تاريخ السعر لا يكون بعد اليوم.',
  expiry_before_date: 'تاريخ انتهاء العرض لا يكون قبل تاريخ العرض.',
  expiry_only_for_quote: 'تاريخ الصلاحية للعروض فقط. اختر «عرض من مورد» أو امسح التاريخ.',
};

export const priceFailedAr: Record<PriceFailure | 'no_project', string> = {
  not_allowed: 'لا تملك صلاحية تسجيل الأسعار في هذا المشروع، أو انتهت الجلسة. سجّل الدخول من جديد.',
  rejected: 'تعذّر حفظ السعر. راجع البيانات وحاول مرة أخرى.',
  not_found: 'لم يُعثر على هذا السعر. ربما حُذف من قبل.',
  unavailable: 'تعذّر الاتصال الآن. تحقق من الاتصال وحاول مرة أخرى.',
  no_project: 'لا يوجد مشروع بعد. أنشئ مشروعك أولًا.',
};

// Quantity calculators (3.3, slice 1). Wording from the design: S20.1 «المواد والكميات», S22.1 «حاسبة الحديد», S22.2
// «نتيجة وزن الحديد», S23.1 «الحاسبات الأخرى», S23.2 «حجم الخرسانة». The design's example numbers are not reused.
export const calcTextAr = {
  back: 'رجوع',
  lyd: 'د.ل',
  optional: 'اختياري',
  requiredHint: 'الحقول المميزة بـ * مطلوبة.',

  home: {
    pageTitle: 'المواد والكميات',
    title: 'المواد والكميات',
    subtitle: 'متابعة الاحتياج والتوريد',
    linksLabel: 'أدوات المواد',
    rebar: 'حاسبة الحديد',
    rebarNote: 'وزن الأسياخ من جدول التفريد',
    others: 'حاسبات أخرى',
    othersNote: 'الخرسانة، التشطيب، البلاط، الطوب، الدهان، الأسمنت والرمل',
    prices: 'سجل الأسعار',
    pricesNote: 'ما دفعته وعروض الموردين بتواريخها',
  },

  rebar: {
    pageTitle: 'حاسبة الحديد',
    title: 'حاسبة الحديد',
    subtitle: 'تقدير وزن الأسياخ وفق المدخلات',
    source: 'أدخل القطر والطول والعدد من جدول تفريد الحديد الذي أعدّه المهندس. لا يقدّر النظام الحديد من المساحة أو الأبعاد.',
    diameter: 'قطر السيخ · مم',
    length: 'طول السيخ · متر',
    count: 'عدد الأسياخ',
    waste: 'نسبة الهدر · %',
    wasteHint: 'إن حدّدها المهندس أو المورد. لا يقترح النظام نسبة.',
    price: 'سعر الطن · د.ل',
    priceHint: 'من سجل الأسعار أو عرض المورد، لتقدير التكلفة.',
    scope: 'الحاسبة تقدّر الوزن فقط، ولا تختار أقطار أو تسليح العناصر الإنشائية.',
    submit: 'احسب الوزن التقريبي',
    noCoefficient: 'لا يوجد معامل وزن مسجّل للحديد، فلا يعرض النظام رقمًا. يُضاف المعامل حين يعتمده المهندس.',
  },

  rebarResult: {
    pageTitle: 'نتيجة وزن الحديد',
    title: 'نتيجة وزن الحديد',
    subtitle: (d: string, l: string, n: string) => `قطر ${d} مم · طول ${l} م · ${n} سيخًا`,
    // Engineering review §1.6 (28 Nov 2026): «الوزن النظري التقديري», and what it does not include.
    weight: 'الوزن النظري التقديري',
    kg: 'كجم',
    tons: (t: string) => `حوالي ${t} طن`,
    withWaste: (pct: string) => `مع هدر ${pct}%`,
    withoutWaste: 'الوزن دون هدر',
    bar: 'وزن السيخ الواحد',
    approximate: 'قيمة تقريبية',
    totalLength: 'إجمالي الأطوال',
    meters: 'متر',
    lengthNote: (n: string, l: string) => `${n} × ${l} مترًا`,
    cost: 'التكلفة التقديرية',
    costNote: (price: string) => `بسعر ${price} د.ل للطن`,
    formula: 'المعادلة المستخدمة',
    formulaValue: (divisor: string) => `الوزن لكل متر = القطر² ÷ ${divisor}`,
    unreviewedShort: 'غير مراجَع',
    approvedShort: 'معتمد',
    unreviewed: 'المعامل غير مراجَع من مهندس بعد',
    reviewed: (by: string, on: string) => `اعتمد المعامل ${by} في ${on}`,
    disclaimer:
      'وزن نظري تقديري لتقدير الشراء: لا يشمل الهالك أو التراكبات أو اختلاف الوزن الفعلي حسب المنتج، ولا يغني عن جدول حصر الحديد الإنشائي.',
    edit: 'تعديل المدخلات',
    backToMaterials: 'العودة للمواد',
  },

  others: {
    pageTitle: 'الحاسبات الأخرى',
    title: 'الحاسبات الأخرى',
    subtitle: 'تقديرات كميات مبدئية للمشروع',
    open: (title: string) => `فتح حاسبة ${title}`,
    review: 'تراجع الكميات النهائية مقابل المخططات وجدول الكميات المعتمد.',
    typed: 'المقاسات والنسب والتغطية يكتبها المالك من الطوبة أو العلبة أو الكيس أو المهندس؛ لا يقترح النظام قيمة.',
  },

  geometric: {
    concrete: { title: 'حجم الخرسانة', unit: 'م³', formula: 'الطول × العرض × السمك', resultLabel: 'الحجم الهندسي' },
    area: { title: 'مساحة التشطيب', unit: 'م²', formula: 'الطول × العرض', resultLabel: 'المساحة' },
    tiles: { title: 'عدد البلاط', unit: 'قطعة', formula: 'المساحة ÷ مساحة البلاطة', resultLabel: 'عدد البلاط' },
    blocks: { title: 'عدد الطوب', unit: 'طوبة', formula: 'المساحة الصافية ÷ وجه الطوبة مع العراميس', resultLabel: 'عدد الطوب' },
    paint: { title: 'كمية الدهان', unit: 'لتر', formula: 'المساحة الصافية × عدد الأوجه ÷ تغطية اللتر', resultLabel: 'كمية الدهان' },
    adhesive: { title: 'كولة البلاط', unit: 'كيس', formula: 'المساحة × استهلاك الكولة للمتر المربع ÷ وزن الكيس', resultLabel: 'أكياس الكولة' },
    boards: { title: 'ألواح الجبسن بورد', unit: 'لوح', formula: 'المساحة الصافية ÷ مساحة اللوح', resultLabel: 'عدد الألواح' },
    mortar: { title: 'الأسمنت والرمل للمونة', unit: 'كيس', formula: 'حجم المونة × معامل الحجم الجاف، مقسومًا بنسبة الخلط', resultLabel: 'أكياس الأسمنت' },
    fields: {
      lengthM: 'الطول · م',
      widthM: 'العرض · م',
      thicknessM: 'السمك · م',
      areaM2: 'المساحة · م²',
      tileLengthCm: 'طول البلاطة · سم',
      tileWidthCm: 'عرض البلاطة · سم',
      elementCount: 'عدد العناصر المتشابهة',
      piecesPerBox: 'عدد القطع في الكرتونة',
      wallAreaM2: 'مساحة الجدار · م²',
      openingsM2: 'مساحة الفتحات · م²',
      blockLengthCm: 'طول الطوبة · سم',
      blockHeightCm: 'ارتفاع الطوبة · سم',
      jointMm: 'سمك العراميس · مم',
      coats: 'عدد الأوجه',
      coverageM2PerL: 'تغطية اللتر · م²',
      canL: 'حجم العلبة · لتر',
      volumeM3: 'حجم المونة · م³',
      cementPart: 'جزء الأسمنت في الخلطة',
      sandPart: 'جزء الرمل في الخلطة',
      bagKg: 'وزن كيس الأسمنت · كجم',
      consumptionKgPerM2: 'استهلاك الكولة · كجم/م²',
      adhesiveBagKg: 'وزن كيس الكولة · كجم',
      boardLengthCm: 'طول اللوح · سم',
      boardWidthCm: 'عرض اللوح · سم',
    } as Record<string, string>,
    hints: {
      openingsM2: 'الأبواب والنوافذ، تُطرح من المساحة. اتركه فارغًا إن لم توجد.',
      elementCount: 'مثل 12 عمودًا بالأبعاد نفسها. اتركه فارغًا لعنصر واحد.',
      piecesPerBox: 'مكتوب على الكرتونة. اكتبه لتعرف عدد الكراتين.',
      areaOpenings: 'الأبواب والنوافذ في كل المساحات، تُطرح من المجموع. اتركه فارغًا إن لم توجد.',
      jointMm: 'كما يحدده المهندس أو المقاول.',
      coverageM2PerL: 'من ملصق العلبة.',
      canL: 'من العلبة.',
      volumeM3: 'للياسة: المساحة × السمك بالمتر، من حاسبة مساحة التشطيب.',
      cementPart: 'من المهندس، مثل 1 في خلطة 1 : 4.',
      sandPart: 'من المهندس، مثل 4 في خلطة 1 : 4.',
      bagKg: 'مكتوب على الكيس.',
      consumptionKgPerM2: 'مكتوب على كيس الكولة، ويختلف بمقاس البلاط والمسطرين المسنّن. اختر الرقم الذي يناسب بلاطك.',
      boardAreaM2: 'لسقف أو لوجه واحد من الجدار. لجدار يُكسى من الوجهين اكتب مساحة الوجهين.',
      boardLengthCm: 'من اللوح أو من المورد.',
    } as Record<string, string>,
    blocksNote: (net: string, faceL: string, faceH: string) => `المساحة الصافية ${net} م² · وجه الطوبة مع العراميس ${faceL} × ${faceH} سم · مقرّب لأعلى، دون هدر أو كسر`,
    adhesiveNote: (kg: string, exact: string) => `${kg} كجم · ${exact} كيس بالضبط، مقرّبة لأعلى إلى كيس كامل، دون هدر`,
    boardsNote: (net: string, board: string) => `المساحة الصافية ${net} م² · مساحة اللوح ${board} م² · مقرّب لأعلى إلى لوح كامل، دون هدر أو قص`,
    paintNote: (cans: string, cansWord: string, net: string) => `${cans} ${cansWord} · المساحة الصافية ${net} م² · دون هدر`,
    mortarCement: 'الأسمنت',
    mortarCementNote: (kg: string, m3: string) => `${kg} كجم (${m3} م³)`,
    mortarSand: 'الرمل',
    mortarDry: 'الحجم الجاف للخلطة',
    mortarBagsNote: (exact: string) => `${exact} كيس بالضبط، مقرّبة لأعلى إلى كيس كامل، دون هدر`,
    coefficientsTitle: 'المعاملات المستخدمة',
    dryFactor: 'معامل الحجم الجاف للمونة',
    cementDensity: 'كثافة الأسمنت · كجم/م³',
    unreviewed: 'غير مراجَع من مهندس',
    reviewed: (by: string, on: string) => `اعتمده ${by} في ${on}`,
    source: (s: string) => `المصدر: ${s}`,
    noCoefficient: 'لا توجد معاملات مسجّلة للمونة، فلا يعرض النظام رقمًا. تُضاف حين تُسجَّل وتُراجَع.',
    subtitle: 'مثال حسابي لعنصر مستطيل',
    /** Several sizes (1 Dec 2026). */
    rowLegend: (n: number) => `العنصر ${n}`,
    rowField: (label: string, n: number) => `${label} · العنصر ${n}`,
    addRow: 'إضافة عنصر بأبعاد مختلفة',
    removeRow: 'حذف العنصر الأخير',
    /** The new calculators are not about one rectangle (live test of 1 Dec 2026). */
    subtitles: {
      concrete: 'لعنصر أو عدة عناصر بأبعادها',
      area: 'لمساحة أو عدة مساحات بأبعادها',
      blocks: 'لجدار أو عدة جدران، بمساحتها الإجمالية',
      paint: 'لمساحة أو عدة مساحات مجموعة',
      mortar: 'لمونة البناء أو اللياسة',
      adhesive: 'لمساحة البلاط، بالاستهلاك المكتوب على الكيس',
      boards: 'لسقف أو جدار من الجبسن بورد',
    } as Partial<Record<string, string>>,
    noAdditions: 'دون إضافات',
    /** «إضافة إلى جدول الكميات» (1 Dec 2026): the material and unit each result adds. */
    toTable: {
      title: 'إلى جدول الكميات',
      add: (material: string) => `إضافة ${material} إلى جدول الكميات`,
      hint: 'يفتح «إضافة بند» بالكمية المحسوبة. راجعها مع جدول المهندس، وأضف نسبة الهدر منه، ثم احفظ.',
      /** The calculation itself, so the line can be checked later (live review of 1 Dec 2026). See tableSourceAr. */
      unreviewed: 'بمعاملات غير مراجَعة',
      rebarMaterial: (d: string) => `حديد تسليح قطر ${d} مم`,
      rebarUnit: 'طن',
      rebarSource: (count: string, length: string, unreviewed: boolean) =>
        `حاسبة الحديد: ${count} × ${length} م${unreviewed ? '، بمعامل غير مراجَع' : ''}`,
      rebarHint: 'يفتح «إضافة بند» بالوزن دون هدر بالطن، ونسبة الهدر التي كتبتها في خانتها. راجعه مع جدول المهندس، ثم احفظ.',
      materials: {
        concrete: { material: 'خرسانة', unit: 'م³' },
        tiles: { material: 'بلاط', unit: 'قطعة' },
        tileBoxes: { material: 'بلاط', unit: 'كرتونة' },
        adhesive: { material: 'كولة بلاط', unit: 'كيس' },
        boards: { material: 'ألواح جبسن بورد', unit: 'لوح' },
        blocks: { material: 'طوب', unit: 'طوبة' },
        paint: { material: 'دهان', unit: 'لتر' },
        cement: { material: 'أسمنت', unit: 'كيس' },
        sand: { material: 'رمل', unit: 'م³' },
      },
    },
    tilesNote: (tileArea: string) => `مساحة البلاطة ${tileArea} م² · مقرّبة لأعلى إلى قطعة كاملة، دون هدر أو قص`,
    tilesBoxes: (boxes: string, boxesWord: string, perBox: string) => `= ${boxes} ${boxesWord} (${perBox} في الكرتونة، مقرّبة لأعلى)`,
    disclaimer: 'مدخلات توضيحية، وليست توصية بسمك أو أبعاد إنشائية.',
    submit: 'احسب',
    backToCalculators: 'العودة للحاسبات',
  },
} as const;

export const calcErrorsAr: Record<'required' | 'invalid_number' | 'must_be_positive' | 'too_large' | 'must_be_whole' | 'openings_too_large', string> = {
  required: 'هذا الحقل مطلوب.',
  invalid_number: 'اكتب رقمًا موجبًا، مثل 12 أو 0.15',
  must_be_positive: 'يجب أن يكون الرقم أكبر من صفر.',
  too_large: 'الرقم كبير جدًا. تأكد من الوحدة.',
  must_be_whole: 'اكتب عددًا صحيحًا.',
  openings_too_large: 'مساحة الفتحات أكبر من المساحة أو تساويها.',
};

/** The forms of a counted word: one (and 100, 200…), two, 3 to 10, 11 to 99. */
export interface CountWordAr {
  one: string;
  two: string;
  few: string;
  many: string;
}

/**
 * The counted word after a whole number, by Arabic grammar on the last two digits (live test of 1 Dec 2026: «9 كيس» → «9 أكياس»).
 * 1 كيس, 2 كيسان, 3–10 أكياس, 11–99 كيسًا; 100, 101, 102, 200… كيس; 103–110 أكياس; 111–199 كيسًا.
 */
export function countWordAr(n: number, w: CountWordAr): string {
  const rem = n % 100;
  if (n >= 100 && rem <= 2) return w.one;
  if (rem === 1) return w.one;
  if (rem === 2) return w.two;
  if (rem >= 3 && rem <= 10) return w.few;
  return w.many;
}

export const COUNT_WORDS = {
  tiles: { one: 'قطعة', two: 'قطعتان', few: 'قطع', many: 'قطعة' },
  blocks: { one: 'طوبة', two: 'طوبتان', few: 'طوبات', many: 'طوبة' },
  bags: { one: 'كيس', two: 'كيسان', few: 'أكياس', many: 'كيسًا' },
  cans: { one: 'علبة', two: 'علبتان', few: 'علب', many: 'علبة' },
  boards: { one: 'لوح', two: 'لوحان', few: 'ألواح', many: 'لوحًا' },
  boxes: { one: 'كرتونة', two: 'كرتونتان', few: 'كراتين', many: 'كرتونة' },
} satisfies Record<string, CountWordAr>;

/** The source of a quantity-table line made by a calculator, cut to the field's 80 characters with «…» (SOURCE_MAX, FR-MAT-01). */
export function tableSourceAr(basis: TableLineBasis): string {
  const t = basis.typed;
  const n = (v: string | undefined) => v ?? '';
  let text: string;
  switch (basis.kind) {
    case 'concrete':
      text = `حاسبة الخرسانة: ${(basis.rows ?? [[t.lengthM, t.widthM, t.thicknessM, t.elementCount].filter((v): v is string => Boolean(v))]).map((r) => r.join(' × ')).join(' + ')} م`;
      break;
    case 'tiles':
      text = `حاسبة البلاط: ${n(t.areaM2)} م² ÷ بلاطة ${n(t.tileLengthCm)}×${n(t.tileWidthCm)} سم${t.piecesPerBox ? `، ${t.piecesPerBox} في الكرتونة` : ''}`;
      break;
    case 'blocks':
      text = `حاسبة الطوب: ${n(t.wallAreaM2)} م²${t.openingsM2 ? ` ناقص ${t.openingsM2}` : ''}، طوبة ${n(t.blockLengthCm)}×${n(t.blockHeightCm)} سم، عراميس ${n(t.jointMm)} مم`;
      break;
    case 'paint':
      text = `حاسبة الدهان: ${n(t.areaM2)} م²${t.openingsM2 ? ` ناقص ${t.openingsM2}` : ''}، ${n(t.coats)} أوجه، ${n(t.coverageM2PerL)} م²/لتر`;
      break;
    case 'adhesive':
      text = `حاسبة الكولة: ${n(t.areaM2)} م² × ${n(t.consumptionKgPerM2)} كجم/م²، كيس ${n(t.bagKg)} كجم`;
      break;
    case 'boards':
      text = `حاسبة الجبسن بورد: ${n(t.areaM2)} م²${t.openingsM2 ? ` ناقص ${t.openingsM2}` : ''}، لوح ${n(t.boardLengthCm)}×${n(t.boardWidthCm)} سم`;
      break;
    case 'mortar':
      text = `حاسبة المونة: ${n(t.volumeM3)} م³ بخلطة ${n(t.cementPart)}:${n(t.sandPart)}${basis.unreviewedCoefficients ? `، ${calcTextAr.geometric.toTable.unreviewed}` : ''}`;
      break;
    default:
      text = 'حاسبة في ركيزة';
  }
  return text.length <= SOURCE_MAX ? text : `${text.slice(0, SOURCE_MAX - 1)}…`;
}

// The quantity table and purchases (3.3 slice 2). Wording from the design: S20.1 «بنود المواد», S20.2 «تفاصيل بند»,
// S21.1 «تسجيل شراء». The design's example numbers are not reused.
export const qtyTextAr = {
  back: 'رجوع',
  lyd: 'د.ل',
  optional: 'اختياري',
  requiredHint: 'الحقول المميزة بـ * مطلوبة.',

  table: {
    title: 'بنود المواد',
    count: (n: number) => (n === 1 ? 'بند واحد' : n === 2 ? 'بندان' : `${n} بنود`),
    note: 'الكميات من جدول كميات المشروع',
    // «المطلوب مقابل المشترى» (decision of 8 Dec 2026): joins the heading, next to the count.
    toBuy: (n: number) => (n === 0 ? 'اكتمل الشراء' : `بقي شراء ${n}`),
    empty: 'لا بنود في جدول الكميات بعد',
    emptyNote: 'أدخل الكميات مرة واحدة من جدول المهندس، ثم سجّل كل شراء على بنده.',
    remaining: (q: string, unit: string) => `متبقي ${q} ${unit}`,
    progress: (planned: string, purchased: string, unit: string) => `المطلوب ${planned} ${unit} · المشترى ${purchased} ${unit}`,
    over: (q: string, unit: string) => `تجاوز المسموح بـ ${q} ${unit}`,
    overCount: (n: number) => (n === 1 ? 'بند واحد اشتُري فوق الكمية المسموحة.' : `${n} بنود اشتُريت فوق الكمية المسموحة.`),
    pendingCount: (n: number) =>
      n === 1 ? 'شراء واحد لم يُسجَّل مصروفه بعد. افتح بنده لإكماله.' : `${n} مشتريات لم تُسجَّل مصروفاتها بعد. افتح بنودها لإكمالها.`,
    open: (material: string) => `تفاصيل ${material}`,
    add: 'إضافة بند',
    added: 'أُضيف البند إلى جدول الكميات.',
    deleted: 'حُذف البند، وبقي أثره في سجل التدقيق.',
  },

  item: {
    subtitle: (phase: string | null) => (phase ? `تفاصيل بند · ${phase}` : 'تفاصيل بند'),
    planned: 'الكمية المطلوبة',
    purchasedLine: (purchased: string, remaining: string, unit: string) => `المشترى: ${purchased} ${unit} · المتبقي للشراء مع الهدر: ${remaining} ${unit}`,
    allowed: 'المسموح مع الهدر',
    allowedNote: (pct: string) => `نسبة هدر ${pct}% من المهندس`,
    noWaste: 'دون نسبة هدر',
    over: (q: string, unit: string) => `اشتُري فوق المسموح بـ ${q} ${unit}. راجع الكمية مع المهندس.`,
    lastPurchase: 'آخر عملية شراء',
    lastPrice: 'آخر سعر مدفوع',
    perUnit: (unit: string) => `لكل ${unit}`,
    source: 'المصدر',
    verifiedBy: 'المراجع',
    purchases: 'المشتريات',
    noPurchases: 'لا مشتريات على هذا البند بعد.',
    purchaseRow: (qty: string, unit: string, price: string) => `${qty} ${unit} × ${price} د.ل`,
    expenseRecorded: 'المصروف مسجّل',
    expensePending: 'المصروف لم يُسجَّل',
    finishExpense: 'تسجيل المصروف',
    finishExpenseLabel: (date: string) => `تسجيل مصروف شراء ${date}`,
    record: 'تسجيل شراء لهذا البند',
    delete: 'حذف البند',
    deleteConfirm: (material: string) => `حذف بند ${material}؟ يبقى أثره في سجل التدقيق.`,
    cannotDelete: 'لا يُحذف بند عليه مشتريات.',
    purchased: 'حُفظ الشراء وسُجّل مصروفه.',
    expensePendingNotice: 'حُفظ الشراء، وتعذّر تسجيل مصروفه الآن. اضغط «تسجيل المصروف» لإكماله؛ لن يتكرر.',
    expenseFinished: 'سُجّل مصروف الشراء.',
    notFound: 'لم يُعثر على هذا البند.',
  },

  itemForm: {
    pageTitle: 'إضافة بند',
    title: 'إضافة بند',
    subtitle: 'من جدول كميات المهندس',
    material: 'المادة',
    unit: 'الوحدة',
    unitHint: 'مثل: طن، م³، كيس',
    plannedQty: 'الكمية المطلوبة',
    wastePct: 'نسبة الهدر المسموحة · %',
    wasteHint: 'من المهندس. فارغة تعني صفرًا؛ لا يقترح النظام نسبة.',
    phase: 'المرحلة',
    noPhase: 'بلا مرحلة',
    source: 'المصدر',
    sourceHint: 'مثل: جدول كميات المهندس',
    verifiedBy: 'اسم المراجع',
    submit: 'حفظ البند',
    submitting: 'جارٍ الحفظ…',
  },

  purchaseForm: {
    pageTitle: 'تسجيل شراء',
    title: 'تسجيل شراء',
    subtitle: 'إضافة توريد إلى جدول المواد',
    material: 'المادة',
    qty: (unit: string) => `الكمية · ${unit}`,
    unitPrice: (unit: string) => `سعر الوحدة · د.ل لكل ${unit}`,
    supplier: 'المورد',
    date: 'تاريخ الشراء',
    phase: 'المرحلة',
    noPhase: 'بلا مرحلة',
    linkNote: 'يُربط الشراء بمصروف واحد بقيمة الكمية × السعر، لتجنب تكرار التسجيل.',
    overWarning: (after: string, allowed: string, over: string, unit: string) =>
      `بهذا الشراء يصير المشترى ${after} ${unit}، والمسموح ${allowed} ${unit} (الكمية مع الهدر)، أي تجاوز بـ ${over} ${unit}.`,
    overConfirm: 'أؤكد الشراء رغم التجاوز (يُسجَّل تأكيدي)',
    submit: 'حفظ الشراء والمصروف',
    submitting: 'جارٍ الحفظ…',
  },
} as const;

export const qtyErrorsAr = {
  required: 'هذا الحقل مطلوب.',
  too_short: 'النص قصير جدًا.',
  too_long: 'النص طويل جدًا.',
  invalid_number: 'اكتب رقمًا موجبًا، مثل 12 أو 2.5',
  must_be_positive: 'يجب أن يكون الرقم أكبر من صفر.',
  too_large: 'الرقم كبير جدًا.',
  too_many_decimals: 'خانات عشرية أكثر من المسموح (3 للكمية، و2 للنسبة).',
  invalid_date: 'التاريخ غير صحيح.',
  date_in_future: 'تاريخ الشراء لا يكون بعد اليوم.',
  invalid_reference: 'اختر من القائمة.',
} as const;

export const qtyFailedAr = {
  not_allowed: 'لا تملك صلاحية التعديل في هذا المشروع، أو انتهت الجلسة. سجّل الدخول من جديد.',
  duplicate: 'هذه المادة بهذه الوحدة والمرحلة موجودة في الجدول.',
  unknown_reference: 'لم يُعثر على البند أو المرحلة في هذا المشروع.',
  has_purchases: 'لا يُحذف بند عليه مشتريات.',
  rejected: 'تعذّر الحفظ. راجع البيانات وحاول مرة أخرى.',
  not_found: 'لم يُعثر على هذا البند. ربما حُذف من قبل.',
  unavailable: 'تعذّر الاتصال الآن. تحقق من الاتصال وحاول مرة أخرى.',
  no_project: 'لا يوجد مشروع بعد. أنشئ مشروعك أولًا.',
} as const;

// Stock count «جرد المتبقي» (3.23 slice 1; design S25.1; FR-MAT-07).
export const stockTextAr = {
  back: 'رجوع',
  pageTitle: 'جرد المتبقي',
  title: 'جرد المتبقي',
  subtitle: 'ما بقي من المواد في الموقع',
  homeLink: 'جرد المتبقي',
  homeLinkNote: 'سجّل ما بقي من كل مادة، وقارن المستهلك بالمسموح',
  intro: 'سجّل ما بقي من كل مادة في الموقع متى شئت؛ يُحفظ كل جرد بتاريخه، ويُعتمد أحدثه.',
  counted: (n: number, total: number) => `جُرد ${n} من ${total}`,
  overCount: (n: number) => (n === 1 ? 'بند واحد استُهلك فوق الكمية المسموحة.' : `${n} بنود استُهلكت فوق الكمية المسموحة.`),
  empty: 'لا بنود في جدول الكميات بعد',
  emptyNote: 'أضف بنود المواد أولًا، ثم سجّل جردها هنا.',
  notCounted: 'لم يُجرد بعد',
  lastCount: (q: string, unit: string, date: string) => `المتبقي ${q} ${unit} · ${date}`,
  open: (material: string) => `جرد ${material}`,
  // One line
  itemSubtitle: (phase: string | null) => (phase ? `جرد بند · ${phase}` : 'جرد بند'),
  remaining: 'المتبقي في الموقع · حسب آخر جرد',
  purchased: 'المشترى',
  consumed: 'المستهلك',
  consumedNote: 'المشترى − المتبقي',
  allowed: 'المسموح مع الهدر',
  over: (q: string, unit: string) => `استُهلك فوق المسموح بـ ${q} ${unit}. راجع الأمر مع المهندس.`,
  overShort: (q: string, unit: string) => `فوق المسموح بـ ${q} ${unit}`,
  aboveBought: 'المتبقي المسجّل أكثر مما اشتُري. راجع الجرد أو المشتريات.',
  surplus: (q: string, unit: string) => `فائض ${q} ${unit}: يُقترح ترحيله إلى المرحلة التالية بدل شراء جديد.`,
  moneyHidden: 'المقارنة بالمشتريات تظهر لمن يرى المال في هذا المشروع.',
  formTitle: 'تسجيل جرد جديد',
  remainingField: (unit: string) => `الكمية المتبقية · ${unit}`,
  remainingHint: 'صفر يعني لم يبقَ شيء.',
  phase: 'المرحلة',
  noPhase: 'بلا مرحلة',
  submit: 'حفظ الجرد',
  submitting: 'جارٍ الحفظ…',
  history: 'سجل الجرد',
  noHistory: 'لا جرد لهذا البند بعد.',
  historyRow: (q: string, unit: string) => `المتبقي ${q} ${unit}`,
  byYou: 'أنت',
  delete: 'حذف',
  deleteLabel: (date: string) => `حذف جرد ${date}`,
  deleteConfirm: 'حذف هذا الجرد؟ يبقى أثره في سجل التدقيق.',
  saved: 'حُفظ الجرد.',
  deleted: 'حُذف الجرد، وبقي أثره في سجل التدقيق.',
  notDeleted: 'تعذّر حذف الجرد: لا يحذف المهندس إلا جرده، ولا يحذف المقاول شيئًا.',
  readOnly: 'الجرد يسجّله المالك أو المهندس.',
  /** A line of the warning when a phase is finished (FR-PRJ-06). */
  gapNotCounted: (material: string) => `لم يُجرد: ${material}`,
} as const;

export const stockErrorsAr = {
  required: 'هذا الحقل مطلوب.',
  invalid_number: 'اكتب رقمًا، مثل 0 أو 2.5',
  too_many_decimals: 'ثلاث خانات عشرية على الأكثر.',
  too_large: 'الرقم كبير جدًا.',
  invalid_reference: 'اختر من القائمة.',
} as const;

// Market materials and market prices (FR-MAT-11, FR-MAT-12, FR-MAT-14; slice 2 of docs/forecast_plan.md). No design screen yet:
// built from the design's form fields and list rows (change register, 4 Dec 2026). A market price is a published bulletin's
// price, for information: never the owner's purchase price.
export const marketTextAr = {
  pick: {
    label: 'اختر من مواد السوق',
    none: 'مادة أخرى (أكتبها)',
    hint: 'يملأ اسم المادة ووحدة السوق، ويُظهر سعر السوق في البند.',
  },
  line: {
    title: 'سعر السوق',
    perUnit: (unit: string) => `د.ل لكل ${unit}`,
    city: (city: string) => `سعر ${city}`,
    general: 'سعر عام (لا نشرة لمدينة مشروعك)',
    dated: (date: string) => `بتاريخ ${date}`,
    source: 'المصدر',
    fromMarket: (place: string) => `من السوق: ${place}`,
    note: 'سعر من السوق للاطلاع، وليس سعر شرائك.',
    noPrice: 'لا سعر معتمد لهذه المادة بعد.',
    otherUnit: (unit: string) => `وحدة البند تختلف عن وحدة السوق (${unit})، فلا مقارنة حتى يؤكد المهندس التحويل.`,
    notLinked: 'البند غير مربوط بمادة من السوق.',
    linkLabel: 'ربط البند بمادة من السوق',
    linkNone: 'بلا ربط',
    linkSubmit: 'حفظ الربط',
    linked: 'رُبط البند بمادة السوق.',
    unlinked: 'أُلغي ربط البند.',
    linkFailed: 'تعذّر حفظ الربط. حاول مرة أخرى.',
  },
  review: {
    pageTitle: 'مراجعة أسعار السوق',
    title: 'مراجعة أسعار السوق',
    subtitle: 'للمراجِعين فقط',
    caveat: 'لا يدخل أي سعر في الحسابات قبل اعتماده، ويُسجَّل كل اعتماد أو رفض باسمك وتاريخه.',
    pendingTitle: 'بانتظار المراجعة',
    none: 'لا اقتراحات بانتظار المراجعة.',
    perUnit: (unit: string) => `د.ل لكل ${unit}`,
    general: 'عام',
    dated: (date: string) => `نشرة ${date}`,
    openSource: 'فتح المصدر',
    fromMarket: (place: string) => `من السوق: ${place}`,
    unknownMaterial: 'مادة غير معروفة',
    corrected: 'تصحيح السعر (اختياري)',
    correctedLabel: (material: string) => `تصحيح سعر ${material}`,
    approve: 'اعتماد',
    reject: 'رفض',
    approveLabel: (material: string) => `اعتماد سعر ${material}`,
    rejectLabel: (material: string) => `رفض سعر ${material}`,
    approved: 'اعتُمد السعر.',
    rejected: 'رُفض الاقتراح.',
    suggested: 'أُضيف الاقتراح إلى القائمة. اعتمده لتظهر للمستخدمين.',
    materialAdded: 'أُضيفت المادة إلى قائمة السوق.',
    reviewFailed: 'تعذّرت المراجعة: ربما راجعه زميلك قبلك، أو السعر المصحح غير صحيح.',
    suggestTitle: 'إضافة سعر',
    material: 'المادة',
    choose: 'اختر المادة',
    price: 'السعر · د.ل لكل وحدة سوق',
    city: 'المدينة',
    generalCity: 'عام لكل المدن',
    cityHint: 'من قائمة البلديات نفسها التي يختار منها المالك مدينة مشروعه.',
    observedOn: 'تاريخ السعر',
    sourceKind: 'مصدر السعر',
    sourceWeb: 'نشرة على الإنترنت',
    sourceMarket: 'من السوق مباشرة',
    sourceUrl: 'رابط النشرة',
    sourceHint: 'إن كان المصدر نشرة: رابط الصفحة التي نُشر فيها.',
    sourcePlace: 'المحل أو المكان',
    sourcePlaceHint: 'إن كان من السوق مباشرة: اسم المحل أو المكان، مثل «سوق مواد البناء، تاجوراء».',
    priceBasis: 'أساس السعر',
    basisUnknown: 'غير مذكور',
    priceBasisHint: 'كما يكتبه المصدر. سعران بأساسين مختلفين ليسا السعر نفسه.',
    note: 'ملاحظة',
    suggestSubmit: 'إضافة إلى القائمة',
    materialTitle: 'إضافة مادة إلى السوق',
    name: 'اسم المادة',
    unit: 'وحدة البيع في السوق',
    unitHint: 'كما تذكرها النشرات بالضبط، مثل: قنطار، غرفة، قطعة، متر مكعب. لا تحويل بين الوحدات.',
    materialSubmit: 'إضافة المادة',
    submitting: 'جارٍ الحفظ…',
    moreLink: 'مراجعة أسعار السوق',
    moreNote: (n: number) => (n === 0 ? 'لا شيء بانتظارك' : `${n} بانتظار المراجعة`),
  },
} as const;

/** What a market price includes, as Libyan bulletins write it (docs/libya_market_terms.md). */
export const priceBasisAr: Record<PriceBasis, string> = {
  at_supplier: 'في مكانه',
  loaded: 'راكب ع السيارة',
  delivered: 'شامل النقل',
};

export const marketErrorsAr: Record<MarketErrorCode, string> = {
  required: 'هذا الحقل مطلوب.',
  invalid_number: 'اكتب رقمًا موجبًا، مثل 1250 أو 12.5',
  too_large: 'الرقم كبير جدًا.',
  must_be_positive: 'يجب أن يكون السعر أكبر من صفر.',
  too_short: 'النص قصير جدًا.',
  too_long: 'النص طويل جدًا.',
  unknown_choice: 'اختر من القائمة.',
  invalid_date: 'التاريخ غير صحيح.',
  date_in_future: 'تاريخ النشرة لا يكون بعد اليوم.',
  invalid_url: 'اكتب رابط صفحة يبدأ بـ https://',
};

export const marketFailedAr: Record<MarketFailure, string> = {
  not_allowed: 'هذه الشاشة للمراجِعين فقط، أو انتهت الجلسة.',
  duplicate: 'هذه المادة موجودة في القائمة.',
  rejected: 'تعذّر الحفظ. راجع البيانات وحاول مرة أخرى.',
  not_found: 'لم يُعثر عليه. ربما رُوجع من قبل.',
  unavailable: 'تعذّر الاتصال الآن. تحقق من الاتصال وحاول مرة أخرى.',
};

// Voice fill-in of «تسجيل شراء» (owner's request of 6 Dec 2026).

export const purchaseVoiceAr = {
  button: 'قل الشراء',
  buttonNote: 'مثل: «اشتريت 20 كيس بستين دينار من محل النور اليوم». نملأ الحقول الفارغة لتراجعها، ولا نحسب المجموع.',
  privacy: 'يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية لفهمه. لا يُحفظ شيء حتى تضغط «حفظ الشراء والمصروف».',
  listening: 'أستمع… تكلّم الآن',
  recording: 'أسجّل… اضغط للإيقاف',
  stop: 'إيقاف',
  thinking: 'جارٍ فهم ما قلته…',
  heard: (text: string) => `سمعت: «${text}»`,
  filled: (fields: string) => `ملأتُ: ${fields}. راجعها قبل الحفظ.`,
  nothingFilled: 'لم أجد ما أملؤه في الحقول الفارغة. اكتب الحقول بنفسك أو أعد المحاولة.',
  notUnderstood: (fields: string) => `لم أفهم: ${fields}، فتركتها كما هي.`,
  localNote: 'الخدمة الذكية غير متاحة الآن، ففُهم كلامك بطريقة مبسّطة. راجع الحقول جيدًا.',
  failed: {
    not_configured: 'الإدخال بالصوت غير متاح الآن.',
    quota: 'نفدت الحصة المجانية للإدخال بالصوت مؤقتًا. اكتب الحقول بنفسك وأعد المحاولة لاحقًا.',
    unavailable: 'تعذّر فهم الصوت الآن. تحقق من الاتصال وأعد المحاولة، أو اكتب الحقول بنفسك.',
    nothing_said: 'لم أسمع شيئًا واضحًا. أعد المحاولة وتكلّم قرب الهاتف.',
    no_microphone: 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب الحقول بنفسك.',
    not_allowed: 'الإدخال بالصوت لمن يسجّل المال في هذا المشروع.',
  },
  futureDate: (iso: string) =>
    `التاريخ الذي قلته (${iso.split('-').reverse().join('/')}) لم يأتِ بعد، والشراء يُسجَّل بيومه، فتركتُ التاريخ كما هو.`,
  fields: {
    qty: 'الكمية',
    unitPrice: 'سعر الوحدة',
    supplier: 'المورد',
    purchasedOn: 'التاريخ',
  } satisfies Record<PurchaseVoiceField, string>,
} as const;
