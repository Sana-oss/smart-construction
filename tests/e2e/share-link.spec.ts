import { createClient } from '@supabase/supabase-js';
import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, tripoliDate } from './helpers';

// The read-only share link for the engineer (3.11, FR-ID-04, UC-28; owner's decisions of 21 Nov 2026). Runs against the staging
// project at phone size, and needs migration 0033 there. The owner makes links on /share; the engineer opens one with no account.
// The visitor reads only through the share_*_v views, recognized by the token in the x-share-token header: this spec also checks
// that the header really reaches the database through Supabase's gateway, and that nothing else is open to the visitor.

const owner = newTestAccount();
const stranger = newTestAccount();
const TOKEN_URL = /^https?:\/\/[^/]+\/share\/[A-Za-z0-9_-]{43}$/;

let allUrl = '';
let phasesUrl = '';

const tokenOf = (url: string) => url.split('/').pop()!;
const supabaseAs = (token?: string) =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: token ? { 'x-share-token': token } : {} },
  });

async function signIn(page: Page) {
  await page.goto('/sign-in');
  await page.getByLabel('رقم الهاتف').fill(owner.localPhone);
  await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(owner.password);
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
}

test.describe.serial('the share link for the engineer', () => {
  test('the owner makes two links: the one for everything, and the one for the phases only', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع مشاركة ${owner.localPhone.slice(-4)}`);

    // Something to share, and something that must never be shared (money, a contract), made the usual way.
    const asOwner = await signedInClient(owner);
    const project = (await asOwner.from('projects').select('id').single()).data!;
    const phase = (await asOwner.from('phases').select('id').order('position').limit(1).single()).data!;
    const template = (await asOwner.from('checklist_templates').select('id').eq('kind', 'hold_point').eq('title', 'فحص ما قبل الصب').single()).data!; // four pre-pour templates since 0044
    const seeds = [
      await asOwner.from('tasks').insert({ project_id: project.id, phase_id: phase.id, title: 'تجهيز الشدة' }),
      await asOwner.rpc('create_checklist', { p_project_id: project.id, p_phase_id: phase.id, p_title: 'فحص صب سقف المشاركة', p_template_id: template.id }),
      await asOwner.from('issues').insert({ project_id: project.id, title: 'شرخ في العمود', severity: 'major', location: 'الدور الأول', responsible: 'شركة البناء' }),
      await asOwner.from('concrete_pours').insert({ project_id: project.id, phase_id: phase.id, poured_on: tripoliDate(0), location: 'سقف الدور الأول', qty_m3: 30, supplier: 'مصنع الخرسانة' }),
      await asOwner.from('contracts').insert({ project_id: project.id, title: 'عقد سري', contractor: 'مقاول سري', value_lyd: 90000 }),
      await asOwner.rpc('create_expense', { p_project_id: project.id, p_amount_lyd: 12345, p_client_op_id: crypto.randomUUID(), p_title: 'مصروف سري', p_expense_type: 'materials' }),
    ];
    await asOwner.auth.signOut();
    for (const s of seeds) expect(s.error, JSON.stringify(s.error)).toBeNull();

    // From «المزيد» to the screen.
    await page.goto('/more');
    await page.getByRole('link', { name: /المشاركة مع المهندس/ }).click();
    await expect(page.getByRole('heading', { name: 'المشاركة مع المهندس', level: 1 })).toBeVisible();
    await expect(page.getByText('لا روابط بعد')).toBeVisible();
    // Reworded in S05 (23 Nov): money only as totals, and only when the owner ticks it (share-report.spec.ts).
    await expect(page.getByText(/لا يظهر عبر الرابط أي مصروف أو عقد أو سعر/)).toBeVisible();
    await expectNoSidewaysScroll(page);

    // A link with no section is refused.
    // «المواد والكميات» (S05) is ticked by default too; «الملخص المالي» is not.
    for (const name of ['المراحل والتقدم', 'قوائم الفحص', 'العيوب', 'سجل الخرسانة', 'المواد والكميات']) await page.getByLabel(new RegExp(`^${name}`)).uncheck();
    await page.getByRole('button', { name: 'إنشاء الرابط' }).click();
    await expect(page.getByText('اختر قسمًا واحدًا على الأقل.')).toBeVisible();

    // Everything, 7 days, named: the link is shown once.
    for (const name of ['المراحل والتقدم', 'قوائم الفحص', 'العيوب', 'سجل الخرسانة']) await page.getByLabel(new RegExp(`^${name}`)).check();
    // The refused form came back with its defaults: «المواد والكميات» (S05) is ticked again; this link keeps the four sections of 3.11.
    await page.getByLabel(/^المواد والكميات/).uncheck();
    await page.getByLabel(/^اسم الرابط/).fill('المهندس أحمد');
    await page.getByRole('button', { name: 'إنشاء الرابط' }).click();
    await expect(page.getByText('تم إنشاء الرابط')).toBeVisible();
    await expect(page.getByText(/لا يظهر مرة أخرى/)).toBeVisible();
    allUrl = (await page.getByTestId('share-url').innerText()).trim();
    expect(allUrl).toMatch(TOKEN_URL);
    await expectNoSidewaysScroll(page);

    // The phases only, 14 days.
    await page.getByLabel(/^اسم الرابط/).fill('المورد');
    for (const name of ['قوائم الفحص', 'العيوب', 'سجل الخرسانة']) await page.getByLabel(new RegExp(`^${name}`)).uncheck();
    await page.getByLabel('مدة الرابط').selectOption({ label: '14 يومًا' });
    await page.getByRole('button', { name: 'إنشاء الرابط' }).click();
    await expect(page.getByTestId('share-url')).not.toHaveText(allUrl);
    phasesUrl = (await page.getByTestId('share-url').innerText()).trim();
    expect(phasesUrl).toMatch(TOKEN_URL);
    expect(tokenOf(phasesUrl)).not.toBe(tokenOf(allUrl));

    // The list: each link with its name, status, days left and sections; the token is nowhere on the page but the box.
    const list = page.getByRole('list', { name: 'الروابط' });
    await expect(list.getByRole('listitem').filter({ hasText: 'المهندس أحمد' })).toContainText('فعّال');
    await expect(list.getByRole('listitem').filter({ hasText: 'المهندس أحمد' })).toContainText('باقٍ 7 أيام');
    await expect(list.getByRole('listitem').filter({ hasText: 'المورد' })).toContainText('باقٍ 14 يومًا');
    await expect(list.getByRole('listitem').filter({ hasText: 'المورد' })).toContainText('يعرض: المراحل والتقدم');
    await page.reload();
    await expect(page.getByTestId('share-url')).toHaveCount(0); // gone: only the hash is stored
    expect(await page.content()).not.toContain(tokenOf(allUrl));
  });

  test('the engineer opens the link with no account: only what was shared, read only', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'ar-LY', timezoneId: 'Africa/Tripoli' });
    const page = await ctx.newPage();
    await page.goto(allUrl);

    await expect(page.getByRole('heading', { level: 1 })).toContainText('مشروع مشاركة');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('للقراءة فقط');
    await expect(page.getByText('يوثّق النظام ما سجّله المالك ولا يحل محل المهندس المسؤول.')).toBeVisible();
    await expect(page.getByText(/هذا الرابط صالح حتى/)).toBeVisible();
    await expectNoSidewaysScroll(page);

    // Phases and progress, with the task.
    await expect(page.getByRole('list', { name: 'المراحل' })).toContainText('الهيكل الخرساني');
    await expect(page.getByRole('list', { name: 'المراحل' })).toContainText('0 من 1 مهام منجزة');
    await expect(page.getByText('التقدم العام')).toBeVisible();
    // The pre-pour checklist: eleven items (0044) not checked yet, said to come from an unreviewed template; photos are not shown.
    const lists = page.getByRole('list', { name: 'قوائم الفحص' });
    await expect(lists).toContainText('فحص صب سقف المشاركة');
    await expect(lists).toContainText('قالب غير مراجَع من مهندس');
    await expect(lists.getByText('لم يُفحص بعد')).toHaveCount(11);
    await expect(lists).toContainText('مطابقة العنصر للمخططات الإنشائية المعتمدة وآخر تعديل');
    await expect(page.getByRole('list', { name: 'العيوب' })).toContainText('شرخ في العمود');
    await expect(page.getByRole('list', { name: 'العيوب' })).toContainText('متوسطة');
    await expect(page.getByRole('list', { name: 'سجل الخرسانة' })).toContainText('سقف الدور الأول');
    await expect(page.getByRole('list', { name: 'سجل الخرسانة' })).toContainText('30.000 م³');
    await expect(page.getByText(/الإجمالي: 30.000 م³ في صبة واحدة/)).toBeVisible();
    await expect(page.getByText(/الصور والوثائق لا تُعرض في هذا الرابط/)).toBeVisible();

    // Never: money, the contract, the owner, the app's bar, or any image.
    const text = await page.locator('body').innerText();
    for (const secret of ['عقد سري', 'مقاول سري', 'مصروف سري', '90,000', '12,345', 'الميزانية', owner.localPhone, owner.localPhone.slice(1)]) expect(text).not.toContain(secret);
    expect(await page.locator('[data-bottom-nav]').count()).toBe(0);
    expect(await page.locator('img').count()).toBe(0);
    expect(await page.locator('main').getByRole('button').count()).toBe(0); // read only: nothing to press
    expect(await page.locator('main form, main input').count()).toBe(0);

    // Not indexed, and the address is not passed on to other sites.
    expect(await page.locator('meta[name="robots"]').getAttribute('content')).toContain('noindex');
    expect(await page.locator('meta[name="referrer"]').getAttribute('content')).toBe('no-referrer');
    await ctx.close();
  });

  test('the link of the phases only shows no other section', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'ar-LY', timezoneId: 'Africa/Tripoli' });
    const page = await ctx.newPage();
    await page.goto(phasesUrl);
    await expect(page.getByRole('list', { name: 'المراحل' })).toContainText('الهيكل الخرساني');
    for (const hidden of ['قوائم الفحص', 'العيوب', 'سجل الخرسانة']) await expect(page.getByRole('heading', { name: hidden })).toHaveCount(0);
    const text = await page.locator('body').innerText();
    for (const secret of ['فحص صب سقف المشاركة', 'شرخ في العمود', 'مصنع الخرسانة', 'عقد سري']) expect(text).not.toContain(secret);
    await ctx.close();
  });

  test('every link that is not valid gives the same page, and says nothing else', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'ar-LY' });
    const page = await ctx.newPage();
    const invalid = ['A'.repeat(43), tokenOf(allUrl).slice(0, 42) + (tokenOf(allUrl).endsWith('A') ? 'B' : 'A'), 'short', 'x'.repeat(300), 'not-a-token-at-all'];
    const seen = new Set<string>();
    for (const token of invalid) {
      await page.goto(`/share/${token}`);
      await expect(page.getByText('هذا الرابط غير صالح')).toBeVisible();
      seen.add((await page.locator('main').innerText()).trim());
    }
    expect(seen.size).toBe(1); // the same words for a wrong, a short, a long and a made-up token
    await ctx.close();
  });

  test('through the database gateway: the token header opens the views, and nothing else is open to the visitor', async () => {
    const token = tokenOf(allUrl);
    const visitor = supabaseAs(token);

    // The header reaches the database: the views answer with it...
    const info = await visitor.from('share_info_v').select('name, scope');
    expect(info.error).toBeNull();
    expect(info.data).toHaveLength(1);
    expect(info.data![0].scope).toEqual(['phases', 'checklists', 'issues', 'concrete']);
    expect((await visitor.from('share_issues_v').select('title')).data?.map((r) => r.title)).toEqual(['شرخ في العمود']);
    // ...and without it, or with a wrong one, they are empty.
    for (const client of [supabaseAs(), supabaseAs('A'.repeat(43))]) {
      for (const view of ['share_info_v', 'share_phases_v', 'share_tasks_v', 'share_checklists_v', 'share_checklist_items_v', 'share_issues_v', 'share_pours_v', 'share_money_v', 'share_materials_v']) {
        expect((await client.from(view).select('*')).data ?? []).toHaveLength(0);
      }
    }
    // No table is open to the visitor, even with a valid token (a refusal is as good as an empty answer).
    for (const table of ['projects', 'phases', 'tasks', 'expenses', 'contracts', 'payments', 'issues', 'concrete_pours', 'checklists', 'checklist_items', 'documents', 'photos', 'shared_reports', 'profiles', 'audit_log', 'quantity_items', 'purchases', 'stock_counts', 'price_records']) {
      const r = await visitor.from(table).select('*');
      expect(r.data ?? [], `the visitor reads ${table}`).toHaveLength(0);
    }
    // Nothing can be written: not through a table, not through a view.
    const changed = await visitor.from('phases').update({ status: 'done' }).neq('status', 'x').select('id');
    expect(changed.data ?? []).toHaveLength(0);
    expect((await visitor.from('share_phases_v').update({ status: 'done' }).neq('status', 'x').select('id')).data ?? []).toHaveLength(0);
    expect((await visitor.from('share_phases_v').insert({ id: crypto.randomUUID(), position: 9, name: 'x', status: 'done' })).error).not.toBeNull();
    // The functions are not an API endpoint (they live in schema private).
    expect((await visitor.rpc('share_project')).error).not.toBeNull();
  });

  test('the owner cancels a link: it stops at once, is audited without its token, and the other link still works', async ({ page, browser }) => {
    await signIn(page);
    await page.goto('/share');
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'إلغاء الرابط: المهندس أحمد' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'أُلغي الرابط' })).toBeVisible();
    const row = page.getByRole('list', { name: 'الروابط' }).getByRole('listitem').filter({ hasText: 'المهندس أحمد' });
    await expect(row).toContainText('ملغى');
    await expect(row.getByRole('button', { name: /إلغاء الرابط/ })).toHaveCount(0); // a cancelled link cannot be cancelled again

    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'ar-LY' });
    const visitor = await ctx.newPage();
    await visitor.goto(allUrl);
    await expect(visitor.getByText('هذا الرابط غير صالح')).toBeVisible();
    await visitor.goto(phasesUrl);
    await expect(visitor.getByRole('list', { name: 'المراحل' })).toBeVisible();
    await ctx.close();
    expect((await supabaseAs(tokenOf(allUrl)).from('share_info_v').select('name')).data ?? []).toHaveLength(0);
    expect((await supabaseAs(tokenOf(phasesUrl)).from('share_info_v').select('name')).data).toHaveLength(1);

    const asOwner = await signedInClient(owner);
    const audit = await asOwner.from('audit_log').select('action, detail').eq('table_name', 'shared_reports');
    const links = await asOwner.from('shared_reports').select('*');
    await asOwner.auth.signOut();
    const actions = (audit.data ?? []).map((a) => a.action).sort();
    expect(actions).toEqual(['created', 'created', 'revoked']);
    expect(JSON.stringify(audit.data)).not.toMatch(/[0-9a-f]{64}/); // no hash of a token in the audit log
    expect(JSON.stringify(audit.data)).not.toContain(tokenOf(allUrl));
    // The owner's own list never carries the token either; the database keeps only a hash of it.
    expect(JSON.stringify(links.data)).not.toContain(tokenOf(allUrl));
    expect(links.data?.every((l) => /^[0-9a-f]{64}$/.test(l.token_hash))).toBe(true);
  });

  test('a stranger can neither read nor make links of another project', async ({ page }) => {
    await signUpThroughUi(page, stranger);
    const asStranger = await signedInClient(stranger);
    const read = await asStranger.from('shared_reports').select('id');
    const owners = await signedInClient(owner);
    const project = (await owners.from('projects').select('id').single()).data!;
    await owners.auth.signOut();
    const made = await asStranger.from('shared_reports').insert({
      project_id: project.id,
      token_hash: 'a'.repeat(64),
      expires_at: new Date(Date.now() + 86_400_000).toISOString(),
      created_by: (await asStranger.auth.getUser()).data.user!.id,
      scope: ['phases'],
    });
    const revoked = await asStranger.from('shared_reports').update({ revoked: true }).neq('label', 'x').select('id');
    await asStranger.auth.signOut();
    expect(read.data ?? []).toHaveLength(0);
    expect(made.error).not.toBeNull();
    expect(revoked.data ?? []).toHaveLength(0);
  });
});
