-- 0056: research content for four trades: floors, electrical, plumbing and gypsum (3.22; FR-TRD-01, FR-TRD-02; owner's decision
-- D15 of 6 Dec 2026, change register). The owner: «لا حاجة لمهندس، يمكنك أن تجلب المعلومات من الإنترنت… لأن الوقت قصير»; gypsum is
-- two trades in Libya: «جبس العادي أو العربي، والجبسن بورد… في الأماكن فيها بخار… مثل المطبخ والحمام».
--
-- What it does:
-- 1. Adds items to the floors, electrical and plumbing «before covering» lists, from docs/engineering_research_dossier.md (29 Nov 2026,
--    sections 1.1, 1.2, 1.5; each item has its source there). Only checklists created AFTER this migration get the new items: a list
--    already applied to a phase is a copy and stays as it was.
-- 2. Two new trade packs, each with its list and its common mistakes: «الجبس العربي» (ceilings, cornices) and «الجبسن بورد» (boards,
--    moisture-resistant in the kitchen and the bathroom). Sources: the dossier section 3.1 and a web search of 6 Dec 2026 (listed in
--    the dossier, section 3.1.1).
--
-- All of it stays status 'unreviewed' and shows that mark (no engineer will sign it, D15): the table allows 'approved' only with a
-- reviewer's name and date. Text only, NO engineering numbers (pressures, durations, thicknesses, tolerances), as on 29 Nov.

-- 1. -------------------------------------------------------------------------------------------------------------
update public.checklist_templates set
  items = items || '[{"text": "عدم تغطية أي تمديدات قبل نجاح اختبارها وتوقيع المسؤول عليه", "requires_photo": false},
                     {"text": "وجود فتحات تنظيف ووصول عند الانحناءات والتفرعات في خطوط الصرف", "requires_photo": false},
                     {"text": "وجود السيفونات والتهوية في شبكة الصرف", "requires_photo": false},
                     {"text": "تثبيت المواسير ودعمها بحيث لا تتحرك", "requires_photo": false},
                     {"text": "المواسير المدفونة ممددة على فرشة ثابتة على طولها كله", "requires_photo": false},
                     {"text": "قيمة ضغط الاختبار ومدته من مواصفات النظام أو الجهة المختصة، لا من التطبيق", "requires_photo": false},
                     {"text": "الاحتفاظ بنتيجة الاختبار مكتوبة ومؤرخة مع الصور", "requires_photo": false}]'::jsonb,
  source = source || '؛ وبنود من مصادر عامة (ملف البحث الهندسي، القسم 1.1)، غير مراجَعة من مهندس (قرار D15، 6 ديسمبر 2026)'
where kind = 'trade' and title = 'فحص السباكة والصرف الصحي قبل التغطية';

update public.checklist_templates set
  items = items || '[{"text": "تحديد منسوب الأرضية النهائي قبل تثبيت ارتفاعات المفاتيح والمقابس", "requires_photo": false},
                     {"text": "العلب مثبتة ومستوية، والكابلات مثبتة ومحمية حيث يلزم", "requires_photo": false},
                     {"text": "الكابلات بعيدة عن مواسير المياه والغاز", "requires_photo": false},
                     {"text": "فحص عمق المجاري (الشقوق) في الجدران حتى لا تُضعف الجدار", "requires_photo": false},
                     {"text": "عدم إغلاق الجدار قبل توقيع فحص التمديدات الأول", "requires_photo": false},
                     {"text": "تعريف الدوائر في لوحة التوزيع ووجود حماية التيار المتسرب (RCD)", "requires_photo": false},
                     {"text": "اختبار مؤقت للدوائر قبل التشطيب النهائي بواسطة كهربائي مؤهل", "requires_photo": false}]'::jsonb,
  source = source || '؛ وبنود من مصادر عامة (ملف البحث الهندسي، القسم 1.2)، غير مراجَعة من مهندس (قرار D15، 6 ديسمبر 2026)'
where kind = 'trade' and title = 'فحص الكهرباء قبل التغطية';

update public.checklist_templates set
  items = items || '[{"text": "فحص فرق المنسوب بين البلاطات المتجاورة (البروز)", "requires_photo": false},
                     {"text": "البلاط في المناطق الرطبة مصنف للأرضيات ومقاوم للانزلاق", "requires_photo": false},
                     {"text": "التأكد من العزل والميول والتصريف تحت البلاط في المناطق الرطبة: البلاط والروبة ليسا عازلين", "requires_photo": false},
                     {"text": "فواصل الحركة في أماكنها", "requires_photo": false},
                     {"text": "توحيد مقاس البلاط وفق المواصفات", "requires_photo": false}]'::jsonb,
  source = source || '؛ وبنود من مصادر عامة (ملف البحث الهندسي، القسم 1.5)، غير مراجَعة من مهندس (قرار D15، 6 ديسمبر 2026)'
where kind = 'trade' and title = 'فحص الأرضيات والبلاط قبل الاستلام';

-- The floors pack's mistakes: the adhesive thickness (dossier 1.5, item 2).
update public.trade_templates set
  content = jsonb_set(content, '{mistakes}', (content -> 'mistakes') || '["زيادة سماكة الكولة (اللاصق) عمّا يحدده المنتج، فتهبط البلاطة عند الجفاف"]'::jsonb)
where trade = 'flooring';

-- 2. -------------------------------------------------------------------------------------------------------------
insert into public.checklist_templates (kind, title, items, source) values
  ('trade', 'فحص الجبس العربي (الأسقف والكرانيش)',
   '[{"text": "تحديد مواقع الإضاءة والسبوتات وفتحات التكييف قبل إغلاق السقف", "requires_photo": false},
     {"text": "مراجعة المناسيب وتنسيق تمديدات الكهرباء والتكييف مع المخططات قبل التركيب", "requires_photo": false},
     {"text": "تأجيل جبس الحمامات والمطبخ حتى بعد بلاط الجدران", "requires_photo": false},
     {"text": "تثبيت القطع والكرانيش جيدًا، والمادة اللاصقة على طول الحافة", "requires_photo": false},
     {"text": "استقامة خطوط الكرانيش وانتظام زوايا التقائها الداخلية والخارجية", "requires_photo": false},
     {"text": "فحص السطح بإضاءة جانبية وبالطرق الخفيف للكشف عن الشروخ والتجويف", "requires_photo": false},
     {"text": "جفاف الجبس قبل الدهان", "requires_photo": false},
     {"text": "تصوير التمديدات فوق السقف قبل إغلاقه", "requires_photo": true}]'::jsonb,
   'مصادر عامة (ملف البحث الهندسي، القسم 3.1.1، بحث 6 ديسمبر 2026)، غير مراجَعة من مهندس (قرار D15)'),
  ('trade', 'فحص ألواح الجبس (الجبسن بورد)',
   '[{"text": "فحص ما خلف الألواح قبل تركيبها (التمديدات والعزل): لا يُرى بعدها", "requires_photo": true},
     {"text": "ألواح مقاومة للرطوبة في المطبخ والحمام وكل مكان فيه بخار أو ماء", "requires_photo": false},
     {"text": "داخل الدش المعرّض للماء مباشرة: ألواح أسمنتية أو ما يعادلها، لا الجبسن بورد", "requires_photo": false},
     {"text": "فحص الألواح من الكسور والرطوبة قبل التركيب، ورفض المبلولة أو المتعفنة", "requires_photo": false},
     {"text": "البراغي من النوع المخصص للألواح، والألواح متعامدة مع الهيكل", "requires_photo": false},
     {"text": "إغلاق الحواف المقطوعة حسب تعليمات المصنّع", "requires_photo": false},
     {"text": "جفاف كل طبقة معجون قبل التي تليها، وفحص نعومة الفواصل", "requires_photo": false}]'::jsonb,
   'مصادر عامة (ملف البحث الهندسي، القسمان 3.1 و3.1.1)، غير مراجَعة من مهندس (قرار D15، 6 ديسمبر 2026)');

insert into public.trade_templates (trade, title, position, source, checklist_template_id, content) values
  ('gypsum_plaster', 'الجبس العربي', 6, 'مصادر عامة (ملف البحث الهندسي، القسم 3.1.1)، غير مراجَعة من مهندس (قرار D15، 6 ديسمبر 2026)',
   (select id from public.checklist_templates where kind = 'trade' and title = 'فحص الجبس العربي (الأسقف والكرانيش)'),
   '{"mistakes": ["ضعف التنسيق مع الكهرباء والتكييف، فيلزم الكسر وإعادة العمل", "تركيب جبس الحمام قبل بلاط الجدران فتتشوه نقطة الالتقاء", "تعرّض الجبس للرطوبة قبل أن يجف", "شروخ عند التقاء السقف بالجدار"]}'),
  ('gypsum_board', 'الجبسن بورد', 7, 'مصادر عامة (ملف البحث الهندسي، القسمان 3.1 و3.1.1)، غير مراجَعة من مهندس (قرار D15، 6 ديسمبر 2026)',
   (select id from public.checklist_templates where kind = 'trade' and title = 'فحص ألواح الجبس (الجبسن بورد)'),
   '{"mistakes": ["ألواح عادية في الحمام أو المطبخ بدل المقاومة للرطوبة", "الجبسن بورد داخل الدش المعرّض للماء مباشرة", "ترك الحواف المقطوعة دون إغلاق", "براغٍ غير مخصصة للألواح"]}');
