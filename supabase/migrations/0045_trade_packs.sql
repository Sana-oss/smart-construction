-- 0045: trade packs «حزم التشطيب», slice 1 (3.22; FR-TRD-01, FR-TRD-02, FR-TRD-03; UC-24; design S29.1, S29.2; owner's decisions of
-- 29 Nov 2026, change register). All content is UNREVIEWED: it comes from the engineering review of 28 Nov 2026 (§3, decisions D7
-- and D8), which says it was prepared with AI and is not approved by a licensed engineer (see 0044).
--
-- Decisions: the review's five packs (plumbing, electrical, waterproofing, plaster, floors); a pack is applied to a phase as an
-- inspection list «before covering» on the quality engine (no project table of its own in this slice; the owner's estimate and the
-- contract link are slice 2); the plaster rule (FR-TRD-03) warns when plaster STARTS while plumbing or electrical checks are not
-- complete: the owner confirms and it is logged (decision D2, never a block); no waste rate in a pack (FR-TRD-04 amended, D10).
--
-- 1. checklist_templates may hold 'trade' (the kind checklists has allowed since 0001), with the five packs' lists. A photo is
--    required only where the review asks for one («تصوير التمديدات…»).
-- 2. trade_templates (the trades module's table since 0001, empty) gets the pack's name, order, source, and a WEAK reference to its
--    inspection template (quality's table: cross-module, so a plain uuid). content holds the common mistakes. Users read every pack
--    (they show «unreviewed»), anon reads none, nobody writes through the API.
-- 3. A trade list belongs to a phase, one per pack and phase (private.checklists_guard: same body as 0039 plus 'trade').
-- 4. public.apply_trade_pack (SECURITY INVOKER): the pack's list for the phase, the same one when it exists. p_gaps: what the app
--    found missing before plaster (plumbing or electrical checks), as text; when not empty, only those who write money (the owner,
--    the old editor: private.can_write_area(pid, 'money')) may confirm, and the confirmation is logged. Which gaps exist is the app's (trades domain).

-- 1. -------------------------------------------------------------------------------------------------------------
alter table public.checklist_templates drop constraint checklist_templates_kind_check;
alter table public.checklist_templates add constraint checklist_templates_kind_check
  check (kind in ('hold_point', 'readiness', 'safe_stop', 'closing', 'trade'));

insert into public.checklist_templates (kind, title, items, source) values
  ('trade', 'فحص السباكة والصرف الصحي قبل التغطية',
   '[{"text": "مراجعة مواقع ومسارات مواسير المياه والصرف", "requires_photo": false},
     {"text": "التأكد من أقطار المواسير وفق المخططات", "requires_photo": false},
     {"text": "فحص الوصلات والتثبيت", "requires_photo": false},
     {"text": "اختبار ضغط شبكة المياه وفق مواصفات النظام", "requires_photo": false},
     {"text": "اختبار شبكة الصرف والتأكد من عدم وجود تسربات", "requires_photo": false},
     {"text": "التأكد من الميول المطلوبة للصرف وفق التصميم", "requires_photo": false},
     {"text": "تصوير التمديدات قبل إغلاق الجدران والأرضيات", "requires_photo": true}]'::jsonb,
   'المراجعة الهندسية الاسترشادية 3.2، الحزمة الأولى (28 نوفمبر 2026، أُعدّت بمساعدة الذكاء الاصطناعي وأرسلها مهندس)، بانتظار اعتماده الكتابي'),
  ('trade', 'فحص الكهرباء قبل التغطية',
   '[{"text": "مطابقة مواقع المفاتيح والمقابس للمخطط", "requires_photo": false},
     {"text": "فحص مسارات المواسير والعلب", "requires_photo": false},
     {"text": "التأكد من فصل الدوائر حسب التصميم", "requires_photo": false},
     {"text": "مراجعة مقاطع الكابلات والقواطع مع المخطط", "requires_photo": false},
     {"text": "التأكد من نظام التأريض والحماية", "requires_photo": false},
     {"text": "إجراء اختبارات الاستمرارية والعزل الكهربائي والاختبارات المطلوبة بواسطة كهربائي مؤهل", "requires_photo": false},
     {"text": "تصوير التمديدات قبل اللياسة", "requires_photo": true}]'::jsonb,
   'المراجعة الهندسية الاسترشادية 3.2، الحزمة الثانية (28 نوفمبر 2026، أُعدّت بمساعدة الذكاء الاصطناعي وأرسلها مهندس)، بانتظار اعتماده الكتابي'),
  ('trade', 'فحص العزل المائي قبل التغطية',
   '[{"text": "التأكد من نظافة وتجهيز السطح", "requires_photo": false},
     {"text": "فحص المنتج ونظام العزل المعتمد", "requires_photo": false},
     {"text": "مراجعة معالجة الزوايا والفواصل والاختراقات", "requires_photo": false},
     {"text": "التأكد من استمرارية طبقة العزل", "requires_photo": false},
     {"text": "تنفيذ اختبار الغمر أو الاختبار المناسب للنظام وفق تعليمات المصنّع والمواصفات", "requires_photo": false},
     {"text": "توثيق نتائج الاختبار قبل تركيب البلاط", "requires_photo": false}]'::jsonb,
   'المراجعة الهندسية الاسترشادية 3.2، الحزمة الثالثة (28 نوفمبر 2026، أُعدّت بمساعدة الذكاء الاصطناعي وأرسلها مهندس)، بانتظار اعتماده الكتابي'),
  ('trade', 'فحص اللياسة والمحارة قبل التنفيذ والاستلام',
   '[{"text": "تجهيز السطح وإزالة المواد المفككة", "requires_photo": false},
     {"text": "معالجة اختلاف المواد عند التقاء الخرسانة والمباني حسب تفاصيل النظام", "requires_photo": false},
     {"text": "مراجعة استقامة الجدران والزوايا", "requires_photo": false},
     {"text": "فحص السماكة وفق المواصفات", "requires_photo": false},
     {"text": "التأكد من معالجة اللياسة حسب نوع المادة وظروف التنفيذ", "requires_photo": false},
     {"text": "التأكد من عدم تغطية التمديدات قبل اختبارها", "requires_photo": false}]'::jsonb,
   'المراجعة الهندسية الاسترشادية 3.2، الحزمة الرابعة (28 نوفمبر 2026، أُعدّت بمساعدة الذكاء الاصطناعي وأرسلها مهندس)، بانتظار اعتماده الكتابي'),
  ('trade', 'فحص الأرضيات والبلاط قبل الاستلام',
   '[{"text": "مراجعة منسوب الأرضية النهائية", "requires_photo": false},
     {"text": "التأكد من الميول في الحمامات والشرفات", "requires_photo": false},
     {"text": "فحص استواء السطح الأساسي", "requires_photo": false},
     {"text": "التأكد من مناسبة المادة اللاصقة لنوع البلاط والسطح", "requires_photo": false},
     {"text": "مراجعة انتظام الفواصل", "requires_photo": false},
     {"text": "فحص تماسك البلاط وعدم وجود فراغات أو أصوات غير طبيعية وفق طريقة الفحص المناسبة", "requires_photo": false},
     {"text": "التأكد من حماية البلاط بعد التنفيذ", "requires_photo": false}]'::jsonb,
   'المراجعة الهندسية الاسترشادية 3.2، الحزمة الخامسة (28 نوفمبر 2026، أُعدّت بمساعدة الذكاء الاصطناعي وأرسلها مهندس)، بانتظار اعتماده الكتابي');

-- 2. -------------------------------------------------------------------------------------------------------------
alter table public.trade_templates
  add column title text check (title is null or char_length(btrim(title)) between 2 and 80),
  add column position int check (position is null or position > 0),
  add column source text check (source is null or char_length(btrim(source)) between 2 and 300),
  add column checklist_template_id uuid,          -- weak reference to quality's checklist_templates (cross-module)
  add constraint trade_templates_trade_format check (trade ~ '^[a-z_]{2,30}$'),
  add constraint trade_templates_content_mistakes check (jsonb_typeof(content -> 'mistakes') = 'array');

drop policy read_templates on public.trade_templates;
create policy read_trade_templates on public.trade_templates for select to authenticated using (true);
revoke insert, update, delete, truncate on public.trade_templates from anon, authenticated;
revoke select on public.trade_templates from anon;

insert into public.trade_templates (trade, title, position, source, checklist_template_id, content) values
  ('plumbing', 'السباكة والصرف الصحي', 1, 'المراجعة الهندسية الاسترشادية 3.1 و3.2 (28 نوفمبر 2026)، بانتظار اعتماد المهندس الكتابي',
   (select id from public.checklist_templates where kind = 'trade' and title = 'فحص السباكة والصرف الصحي قبل التغطية'),
   '{"mistakes": ["استخدام مواسير أو وصلات غير متوافقة", "إغلاق التمديدات دون اختبار", "تنفيذ ميول غير صحيحة", "عدم توفير نقاط الصيانة والتنظيف اللازمة"]}'),
  ('electrical', 'الكهرباء', 2, 'المراجعة الهندسية الاسترشادية 3.1 و3.2 (28 نوفمبر 2026)، بانتظار اعتماد المهندس الكتابي',
   (select id from public.checklist_templates where kind = 'trade' and title = 'فحص الكهرباء قبل التغطية'),
   '{"mistakes": ["استخدام مقاطع أسلاك غير مناسبة للأحمال", "تحميل دائرة واحدة بأحمال غير محسوبة", "إهمال التأريض", "تمرير التمديدات بطريقة تعيق أعمال السباكة أو تضعف العناصر الإنشائية"]}'),
  ('waterproofing', 'العزل المائي', 3, 'المراجعة الهندسية الاسترشادية 3.1 و3.2 (28 نوفمبر 2026)، بانتظار اعتماد المهندس الكتابي',
   (select id from public.checklist_templates where kind = 'trade' and title = 'فحص العزل المائي قبل التغطية'),
   '{"mistakes": ["وجود ثقوب أو انقطاعات في طبقة العزل", "عدم معالجة الزوايا", "إتلاف العزل أثناء أعمال البلاط", "تغطية العزل قبل إتمام الاختبار"]}'),
  ('plaster', 'اللياسة والمحارة', 4, 'المراجعة الهندسية الاسترشادية 3.1 و3.2 (28 نوفمبر 2026)، بانتظار اعتماد المهندس الكتابي',
   (select id from public.checklist_templates where kind = 'trade' and title = 'فحص اللياسة والمحارة قبل التنفيذ والاستلام'),
   '{"mistakes": ["تنفيذ اللياسة على أسطح متسخة", "سماكات غير منتظمة", "عدم معالجة مناطق التقاء الخرسانة بالطوب", "إهمال المعالجة مما قد يسبب تشققات"]}'),
  ('flooring', 'الأرضيات والبلاط', 5, 'المراجعة الهندسية الاسترشادية 3.1 و3.2 (28 نوفمبر 2026)، بانتظار اعتماد المهندس الكتابي',
   (select id from public.checklist_templates where kind = 'trade' and title = 'فحص الأرضيات والبلاط قبل الاستلام'),
   '{"mistakes": ["عدم مراعاة سماكة البلاط واللاصق عند تحديد المناسيب", "تنفيذ أرضيات الحمامات دون ميول مناسبة", "عدم معالجة الفواصل", "تحميل الأرضية قبل أن تتصلب المواد اللاصقة وفق تعليماتها"]}');

-- 3. -------------------------------------------------------------------------------------------------------------
create unique index checklists_one_trade_per_phase on public.checklists (project_id, phase_id, template_id) where kind = 'trade';

create or replace function private.checklists_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(current_setting('app.creating_checklist', true), '') <> 'yes' then
      raise exception 'a checklist is created from a template (create_checklist)' using errcode = 'check_violation';
    end if;
    if new.kind = 'readiness' and new.phase_id is not null then
      raise exception 'the readiness list belongs to the project, not a phase' using errcode = 'check_violation';
    end if;
    if new.kind in ('hold_point', 'safe_stop', 'closing', 'trade') and new.phase_id is null then
      raise exception 'a pre-pour checklist, a stop plan, a handover list or a trade list belongs to a phase' using errcode = 'check_violation';
    end if;
    new.status := 'open';
    new.completed_at := null;
    return new;
  end if;
  if new.project_id is distinct from old.project_id or new.phase_id is distinct from old.phase_id
     or new.template_id is distinct from old.template_id or new.kind is distinct from old.kind
     or new.template_status is distinct from old.template_status or new.created_at is distinct from old.created_at then
    raise exception 'a checklist keeps its project, phase and template' using errcode = 'check_violation';
  end if;
  if (new.status is distinct from old.status or new.completed_at is distinct from old.completed_at)
     and coalesce(current_setting('app.checklist_sync', true), '') <> new.id::text then
    raise exception 'a checklist is completed by checking its items' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

-- 4. -------------------------------------------------------------------------------------------------------------
create function public.apply_trade_pack(p_project_id uuid, p_phase_id uuid, p_trade text, p_gaps jsonb default '[]'::jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_pack public.trade_templates%rowtype;
  v_template public.checklist_templates%rowtype;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = 'insufficient_privilege';
  end if;
  if p_phase_id is null or not exists (
    select 1 from public.phases ph where ph.id = p_phase_id and ph.project_id = p_project_id
  ) then
    raise exception 'the phase does not belong to this project' using errcode = 'foreign_key_violation';
  end if;
  select * into v_pack from public.trade_templates t where t.trade = p_trade;
  if not found then
    raise exception 'unknown trade pack' using errcode = 'foreign_key_violation';
  end if;
  select * into v_template from public.checklist_templates t where t.id = v_pack.checklist_template_id and t.kind = 'trade';
  if not found then
    raise exception 'the trade pack has no inspection template' using errcode = 'foreign_key_violation';
  end if;
  if p_gaps is null or jsonb_typeof(p_gaps) <> 'array' or jsonb_array_length(p_gaps) > 20
     or exists (select 1 from jsonb_array_elements(p_gaps) g where jsonb_typeof(g) <> 'string' or char_length(g #>> '{}') not between 1 and 200) then
    raise exception 'gaps must be a short list of texts' using errcode = 'check_violation';
  end if;

  -- FR-TRD-03 (D2): starting over gaps is the OWNER's decision (and the old editor's): those who write money, the same rule as the
  -- app's canWriteMoney. Checked before anything is created. (private.log_audit alone is not enough: it lets every member who
  -- writes something, the engineer included, since 0035.)
  if jsonb_array_length(p_gaps) > 0 and not private.can_write_area(p_project_id, 'money') then
    raise exception 'only the owner confirms starting over these gaps' using errcode = 'insufficient_privilege';
  end if;

  select c.id into v_id from public.checklists c
   where c.project_id = p_project_id and c.phase_id = p_phase_id and c.kind = 'trade' and c.template_id = v_template.id;
  if found then
    return v_id;
  end if;

  -- The insert policy decides who may (private.can_write_checklist: 'trade' is the area 'checklists': the owner and the engineer).
  perform set_config('app.creating_checklist', 'yes', true);
  insert into public.checklists (project_id, phase_id, template_id, kind, title, template_status)
  values (p_project_id, p_phase_id, v_template.id, 'trade', v_template.title, v_template.status)
  returning id into v_id;
  insert into public.checklist_items (checklist_id, position, text, requires_photo)
  select v_id, e.ordinality, e.value ->> 'text', coalesce((e.value ->> 'requires_photo')::boolean, false)
  from jsonb_array_elements(v_template.items) with ordinality as e;
  perform set_config('app.creating_checklist', '', true);

  -- FR-TRD-03 (D2): the owner's confirmation is logged with the gaps as the owner saw them.
  if jsonb_array_length(p_gaps) > 0 then
    perform private.log_audit(p_project_id, 'checklists', 'trade_started_with_gaps',
      jsonb_build_object('trade', p_trade, 'phase_id', p_phase_id, 'checklist_id', v_id, 'gaps', p_gaps));
  end if;
  return v_id;
end;
$$;

revoke all on function public.apply_trade_pack(uuid, uuid, text, jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.apply_trade_pack(uuid, uuid, text, jsonb) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.apply_trade_pack(uuid, uuid, text, jsonb) to authenticated;
  end if;
end $$;
