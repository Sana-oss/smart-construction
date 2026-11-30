-- 0046: learning videos, slice 1 (knowledge module; extends 3.6/3.7; owner's decisions of 30 Nov 2026, change register).
--
-- The owner asked for an explanatory video for each phase and each check item, from YouTube or another source. Decisions:
--   - The links are PROPOSED from a web search and stay 'unreviewed' until a named engineer approves each one (reviewed_by,
--     reviewed_on), like every engineering claim (CLAUDE.md). Nobody has watched them yet: only their title and channel were read
--     from YouTube's public oEmbed on 30 Nov 2026, which also confirms the video is public (checked_on).
--   - Unreviewed videos ARE shown, labelled «غير مراجَع من مهندس», like the trade packs (not hidden like the phase guide drafts).
--   - The page links out to YouTube (a new tab); nothing is embedded or downloaded: no tracking cookies on our pages, no data
--     spent until the owner chooses to watch, and the video stays with its owner (copyright).
--   - Slice 1 covers the five phases and the items of the four pre-pour lists and the five trade packs (the hidden work).
--
-- 1. kb_videos: one video. GLOBAL reference data (no project_id), the stated exception of CLAUDE.md, like kb_entries. Only
--    YouTube in this slice, stored as its 11-character id, never as a free address: the page builds the link itself, so no row can
--    send the owner to an arbitrary site.
-- 2. kb_video_links: where a video is shown, either a phase (its position in the phase template, like kb_entries.phase_position)
--    or one item of a checklist template (the template id and the item's position: create_checklist and apply_trade_pack copy items
--    with position = their order in the template, 0025/0045). Both are WEAK references (plain values): the templates belong to the
--    quality and projects modules.
-- 3. Users read both tables (signed in only); anon reads nothing; nobody writes through the API (an admin adds and approves).
-- 4. The proposed videos.

-- 1. -------------------------------------------------------------------------------------------------------------
create table public.kb_videos (
  id uuid primary key default gen_random_uuid(),
  youtube_id text not null unique check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (char_length(btrim(title)) between 2 and 200),
  channel text not null check (char_length(btrim(channel)) between 1 and 120),
  language text not null default 'ar' check (language in ('ar', 'en')),
  source text not null check (char_length(btrim(source)) between 2 and 200),
  checked_on date not null,
  status text not null default 'unreviewed' check (status in ('unreviewed', 'approved')),
  reviewed_by text,
  reviewed_on date,
  created_at timestamptz not null default now(),
  check ((status = 'approved') = (reviewed_by is not null and reviewed_on is not null))
);

-- 2. -------------------------------------------------------------------------------------------------------------
create table public.kb_video_links (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.kb_videos(id) on delete cascade,
  phase_position int check (phase_position is null or phase_position > 0),
  checklist_template_id uuid,                        -- weak reference to checklist_templates (quality)
  item_position int check (item_position is null or item_position > 0),
  position int not null default 1 check (position > 0),
  constraint kb_video_links_one_place check (
    (phase_position is not null and checklist_template_id is null and item_position is null)
    or (phase_position is null and checklist_template_id is not null and item_position is not null)),
  constraint kb_video_links_unique unique nulls not distinct (video_id, phase_position, checklist_template_id, item_position)
);
create index kb_video_links_phase_idx on public.kb_video_links (phase_position, position) where phase_position is not null;
create index kb_video_links_item_idx on public.kb_video_links (checklist_template_id, item_position, position) where checklist_template_id is not null;

-- 3. -------------------------------------------------------------------------------------------------------------
alter table public.kb_videos enable row level security;
alter table public.kb_video_links enable row level security;
create policy read_kb_videos on public.kb_videos for select to authenticated using (true);
create policy read_kb_video_links on public.kb_video_links for select to authenticated using (true);
revoke all on public.kb_videos from anon;
revoke all on public.kb_video_links from anon;
revoke insert, update, delete, truncate on public.kb_videos from authenticated;
revoke insert, update, delete, truncate on public.kb_video_links from authenticated;

-- 4. -------------------------------------------------------------------------------------------------------------
insert into public.kb_videos (youtube_id, title, channel, source, checked_on) values
  ('TVpb4DTIVh4', 'فيديو تفصيلي لأعمال بناء القواعد من مرحلة عمل صبة النظافة وتنزيل الحدود إلى تركيب الحديد ثم الخرسانة', 'Engineer Samer Kettaneh (Bridge of Knowledge)', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('F-rfhkQG9UI', 'طرق تنفيذ الحفر للبناء: مرحلة الحفر وتجهيز الأرض للبناء', 'الهراس الانشائية', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('xeZpNDKTc60', 'مراحل الحفر العملية', 'المهندس ناصر البلخي', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('RdFC20Kddxo', '٤٤ تنبيه اثناء تنفيذ القواعد', 'مهندس عبدالغني الجند', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('40sjSx3lpNE', 'قبل صبة القواعد', 'القناة التوعوية والتثقيفية في البناء', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('S2D59gKJkZg', 'خطوات تنفيذ واستلام الشدة الخشبية للأسقف الخرسانية', 'م.محمد العشري - Eng.Mohamed Elashry', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('hWBp38wBpYA', 'تدقيق قالب السقف قبل الصب', 'المهندس ذوالفقار طالب اللامي', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('Ja60RERbvmg', 'الملاحظات قبل صب السقف', 'المهندس ذوالفقار طالب اللامي', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('GKC9SDn2b_I', 'تجهيز واستلام حديد السقف شرح بالتفاصيل الدقيقة من الألف حتى الياء', 'مهندس عبدالله المحبشي', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('JzXhy5TdyDc', 'استلام أعمال تركيب الكوفراج وحديد التسليح', 'Ali Hasan', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('1kn5wU-4mUM', 'إستلام حدادة كمر السقف بطريقة مبسطة ودقيقة', 'هندسولى - Khaled Reda', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('vAl4Emi3I3o', 'الغطاء الخرساني (Concrete Cover)', 'تكنولوجيا الهندسة المدنية', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('dVtIf0G1mZY', 'طريقة تركيب البسكوت في الأعمدة', 'Eng.Ahmed Salama مهندس أحمد سلامة', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('TjU5i8bRTlc', 'استلام حدادة الأعمدة: الكانات وتسليح العمود', 'في الموقع - م/ كريم طارق', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('vHsWqAcmb8I', 'تفاصيل تسليح الأعمدة الخرسانية وطريقة فحصها', 'وسام قديح', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('tsBhzE62JgQ', 'ازاي تستلم نجارة الأعمدة المسلحة وملاحظات الخشب والتثبيت', 'ميدي بيلد', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('Jae6WbLzQq4', 'بند المباني: كيفية استلام بند المباني', 'منارة التنفيذ', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('PXzWCQNLDaY', 'إختبار مواسير السباكة: إختبار ضغط أو كبس المواسير', 'مهندس وليد الجنيدي', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('TbVl-eUijqY', 'اختبار مواسير السباكة والتأكد من عدم التسريب', 'مهندس وليد الجنيدي', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('T0ihRDE22GA', 'كيفية استلام أعمال الكهرباء (علب الكهرباء)', 'Abdulhalim Mukarrab', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('VKLT_qfg0k4', 'إستلام التمديدات الكهربائية في المشاريع: التأريض', 'المهندس سامي زعرور', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('eJsW8-xNF-M', 'استلام واختبار العزل المائي الكيميائي', 'I am architect معمارجى معمارى', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('-2AZqFMaVhY', 'أشغال العزل والكتامة', 'ghaza الجزائر', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('phP54Q4QLc8', 'شرح تنفيذ واستلام أعمال اللياسة (المحارة) بالتفصيل', 'المهندس العربي', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('K5qCA4Ou4Nc', 'كيفية استلام أعمال اللياسة الداخلية', 'الساعد الشرقي Alsaed Alsharqi', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('1HAHdGfDZVk', 'نقاط مهمة أثناء متابعة تركيب شبك اللياسة والزوايا المعدنية', 'أبو حياه', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('kf99Z0rMr7U', 'طريقة استلام بلاط الأرضيات حسب الأصول الهندسية', 'Majdolin Hasan', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('186qqq6PaU8', 'اختبار الميول بعد تنفيذ وتركيب تكسيات الأرضيات', 'فحص جودة البناء فحص المباني الجاهزة', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('U7v5OU26ra4', 'شرح خطوات استلام وحدات الإسكان الاجتماعي', 'صندوق الإسكان الاجتماعي ودعم التمويل العقاري', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30'),
  ('QhWRbBX5UCk', 'الاختبارات التي تجري على اللوحات الكهربية قبل التسليم النهائي', 'محمد علي الحسن (السوداني)', 'بحث يوتيوب، اقتراح غير مراجَع', '2026-11-30');

-- Phases: (phase position, video, order).
insert into public.kb_video_links (video_id, phase_position, position)
select v.id, p.phase_position, p.position
from (values
  (1, 'TVpb4DTIVh4', 1), (1, 'F-rfhkQG9UI', 2),
  (2, 'S2D59gKJkZg', 1), (2, 'GKC9SDn2b_I', 2),
  (3, 'Jae6WbLzQq4', 1), (3, 'T0ihRDE22GA', 2),
  (4, 'phP54Q4QLc8', 1), (4, 'eJsW8-xNF-M', 2),
  (5, 'U7v5OU26ra4', 1), (5, 'QhWRbBX5UCk', 2)
) as p(phase_position, youtube_id, position)
join public.kb_videos v on v.youtube_id = p.youtube_id;

-- Items: (template title, item position, video, order). Templates are found by title (their ids differ in each database).
insert into public.kb_video_links (video_id, checklist_template_id, item_position, position)
select v.id, t.id, i.item_position, i.position
from (values
  ('فحص ما قبل الصب', 2, 'S2D59gKJkZg', 1),
  ('فحص ما قبل الصب', 3, 'hWBp38wBpYA', 1), ('فحص ما قبل الصب', 3, 'S2D59gKJkZg', 2),
  ('فحص ما قبل الصب', 4, 'GKC9SDn2b_I', 1), ('فحص ما قبل الصب', 4, 'JzXhy5TdyDc', 2),
  ('فحص ما قبل الصب', 5, 'GKC9SDn2b_I', 1),
  ('فحص ما قبل الصب', 6, 'vAl4Emi3I3o', 1), ('فحص ما قبل الصب', 6, 'dVtIf0G1mZY', 2),
  ('فحص ما قبل الصب', 7, 'TjU5i8bRTlc', 1),
  ('فحص ما قبل الصب', 9, 'Ja60RERbvmg', 1),
  ('فحص ما قبل الصب', 10, 'Ja60RERbvmg', 1),
  ('فحص ما قبل صب الأساسات', 1, 'TVpb4DTIVh4', 1),
  ('فحص ما قبل صب الأساسات', 2, 'TVpb4DTIVh4', 1),
  ('فحص ما قبل صب الأساسات', 4, 'RdFC20Kddxo', 1), ('فحص ما قبل صب الأساسات', 4, '40sjSx3lpNE', 2),
  ('فحص ما قبل صب الأساسات', 5, 'vAl4Emi3I3o', 1),
  ('فحص ما قبل صب الأساسات', 6, 'xeZpNDKTc60', 1),
  ('فحص ما قبل صب الأعمدة', 1, 'vHsWqAcmb8I', 1), ('فحص ما قبل صب الأعمدة', 1, 'TjU5i8bRTlc', 2),
  ('فحص ما قبل صب الأعمدة', 2, 'TjU5i8bRTlc', 1), ('فحص ما قبل صب الأعمدة', 2, 'vHsWqAcmb8I', 2),
  ('فحص ما قبل صب الأعمدة', 3, 'vHsWqAcmb8I', 1),
  ('فحص ما قبل صب الأعمدة', 4, 'tsBhzE62JgQ', 1),
  ('فحص ما قبل صب السقف والكمرات', 1, 'GKC9SDn2b_I', 1),
  ('فحص ما قبل صب السقف والكمرات', 2, 'GKC9SDn2b_I', 1),
  ('فحص ما قبل صب السقف والكمرات', 3, '1kn5wU-4mUM', 1),
  ('فحص ما قبل صب السقف والكمرات', 4, 'vAl4Emi3I3o', 1),
  ('فحص ما قبل صب السقف والكمرات', 6, 'hWBp38wBpYA', 1), ('فحص ما قبل صب السقف والكمرات', 6, 'S2D59gKJkZg', 2),
  ('فحص ما قبل صب السقف والكمرات', 8, 'Ja60RERbvmg', 1),
  ('فحص السباكة والصرف الصحي قبل التغطية', 4, 'PXzWCQNLDaY', 1),
  ('فحص السباكة والصرف الصحي قبل التغطية', 5, 'TbVl-eUijqY', 1),
  ('فحص الكهرباء قبل التغطية', 1, 'T0ihRDE22GA', 1),
  ('فحص الكهرباء قبل التغطية', 2, 'T0ihRDE22GA', 1),
  ('فحص الكهرباء قبل التغطية', 5, 'VKLT_qfg0k4', 1),
  ('فحص العزل المائي قبل التغطية', 5, 'eJsW8-xNF-M', 1), ('فحص العزل المائي قبل التغطية', 5, '-2AZqFMaVhY', 2),
  ('فحص اللياسة والمحارة قبل التنفيذ والاستلام', 2, '1HAHdGfDZVk', 1),
  ('فحص اللياسة والمحارة قبل التنفيذ والاستلام', 3, 'K5qCA4Ou4Nc', 1), ('فحص اللياسة والمحارة قبل التنفيذ والاستلام', 3, 'phP54Q4QLc8', 2),
  ('فحص اللياسة والمحارة قبل التنفيذ والاستلام', 4, 'phP54Q4QLc8', 1),
  ('فحص الأرضيات والبلاط قبل الاستلام', 1, 'kf99Z0rMr7U', 1),
  ('فحص الأرضيات والبلاط قبل الاستلام', 2, '186qqq6PaU8', 1),
  ('فحص الأرضيات والبلاط قبل الاستلام', 3, 'kf99Z0rMr7U', 1),
  ('فحص الأرضيات والبلاط قبل الاستلام', 5, 'kf99Z0rMr7U', 1)
) as i(template_title, item_position, youtube_id, position)
join public.checklist_templates t on t.title = i.template_title
join public.kb_videos v on v.youtube_id = i.youtube_id;
