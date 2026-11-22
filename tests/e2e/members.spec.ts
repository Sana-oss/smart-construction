import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, type TestAccount } from './helpers';

// Project members and roles (3.11 «أعضاء المشروع», S03.1/S03.2, FR-ID-03; owner's decision D11 of 21 Nov 2026). Runs against the
// staging project at phone size and needs migration 0035 there. The owner invites an engineer by phone number and sets what they see
// (money off by default); the engineer's rights are tried with the PUBLIC key as that account (what any browser could do), and the
// engineer's own list «مشاريعي» is looked at on the screen. The member's own screens come with slice 3 of D11, so only this is checked.

const owner = newTestAccount();
const engineer = newTestAccount();
const stranger = newTestAccount();
const projectName = `مشروع أعضاء ${owner.localPhone.slice(-4)}`;

async function signIn(page: Page, who: TestAccount) {
  await page.context().clearCookies();
  await page.goto('/sign-in');
  await page.getByLabel('رقم الهاتف').fill(who.localPhone);
  await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
}

async function invite(page: Page, phone: string, role: 'مهندس' | 'مقاول' | null, money = false) {
  await page.goto('/members/new');
  await page.getByLabel('رقم هاتف العضو').fill(phone);
  if (role) await page.getByRole('radio', { name: new RegExp(`^${role}`) }).check();
  if (money) await page.getByRole('checkbox', { name: /السماح له برؤية المال/ }).check();
  await page.getByRole('button', { name: 'إضافة العضو' }).click();
}


test.describe.serial('project members', () => {
  test('the owner sets up a project with something of every kind; the engineer and the stranger have accounts', async ({ page }) => {
    await signUpThroughUi(page, engineer);
    await page.context().clearCookies();
    await signUpThroughUi(page, stranger);
    await page.context().clearCookies();
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, projectName);

    const db = await signedInClient(owner);
    const { data: p } = await db.from('projects').select('id').eq('name', projectName);
    const projectId = p![0]!.id as string;
    const { data: phases } = await db.from('phases').select('id').eq('project_id', projectId).eq('position', 2);
    const phaseId = phases![0]!.id as string;
    expect((await db.from('tasks').insert({ project_id: projectId, phase_id: phaseId, title: 'مهمة المالك' })).error).toBeNull();
    expect((await db.from('issues').insert({ project_id: projectId, title: 'عيب المالك', severity: 'minor' })).error).toBeNull();
    expect((await db.from('contracts').insert({ project_id: projectId, title: 'عقد المالك', contractor: 'مقاول المالك', value_lyd: 50000 })).error).toBeNull();
    const exp = await db.rpc('create_expense', {
      p_project_id: projectId,
      p_amount_lyd: 1500,
      p_client_op_id: crypto.randomUUID(),
      p_title: 'مصروف المالك',
      p_expense_type: 'materials',
      p_phase_id: phaseId,
      p_payee: 'مورد',
      p_paid_on: new Date().toISOString().slice(0, 10),
    });
    expect(exp.error).toBeNull();
  });

  test('inviting: wrong phone, no account, the owner themselves, then the engineer; money is off by default', async ({ page }) => {
    await signIn(page, owner);
    await page.goto('/more');
    await page.getByRole('link', { name: /أعضاء المشروع/ }).click();
    await expect(page).toHaveURL(/\/members$/);
    await expectNoSidewaysScroll(page);
    await expect(page.getByRole('heading', { name: 'أعضاء المشروع' })).toBeVisible();
    await expect(page.getByText('لا أعضاء بعد')).toBeVisible();

    await invite(page, '0961234567', 'مهندس');
    await expect(page.getByRole('alert').filter({ hasText: 'رقم هاتف ليبي غير صالح' })).toBeVisible();
    await invite(page, engineer.localPhone, null);
    await expect(page.getByRole('alert').filter({ hasText: 'اختر دور العضو' })).toBeVisible();
    await invite(page, '0919999999', 'مهندس'); // valid number, no account
    await expect(page.getByRole('alert').filter({ hasText: 'لا يوجد حساب في ركيزة بهذا الرقم' })).toBeVisible();
    await invite(page, owner.localPhone, 'مهندس');
    await expect(page.getByRole('alert').filter({ hasText: 'هذا رقمك أنت' })).toBeVisible();
    await expectNoSidewaysScroll(page);

    await invite(page, engineer.localPhone, 'مهندس');
    await expect(page).toHaveURL(/\/members\?done=added/);
    await expect(page.getByRole('status')).toContainText('أُضيف العضو');
    const row = page.getByRole('listitem').filter({ hasText: 'لا يرى المال' });
    await expect(row).toContainText('مهندس');
    // the page never shows a phone number or an identity number
    const text = await page.locator('main').innerText();
    expect(text).not.toContain(engineer.localPhone.slice(-5));
    expect(text).not.toContain(engineer.nationalId);

    await invite(page, engineer.localPhone, 'مقاول');
    await expect(page.getByRole('alert').filter({ hasText: 'عضو في المشروع من قبل' })).toBeVisible();
  });

  test('what the engineer can do with the public key: read all but money, write his areas, nothing else', async () => {
    const db = await signedInClient(engineer);
    // sees the project through the header (no budget), not the project row
    const header = await db.from('project_header_v').select('*').eq('name', projectName);
    expect(header.data).toHaveLength(1);
    expect(header.data![0]).toMatchObject({ my_role: 'engineer', can_see_money: false });
    expect(Object.keys(header.data![0]).sort()).toEqual(['can_see_money', 'city', 'created_at', 'id', 'my_role', 'name', 'project_type', 'status']);
    const projectId = header.data![0].id as string;
    expect((await db.from('projects').select('id').eq('id', projectId)).data).toEqual([]);

    // technical things yes
    expect((await db.from('tasks').select('id').eq('project_id', projectId)).data?.length).toBeGreaterThan(0);
    expect((await db.from('issues').select('id').eq('project_id', projectId)).data?.length).toBeGreaterThan(0);
    expect((await db.from('phases').select('id').eq('project_id', projectId)).data?.length).toBeGreaterThan(3);
    // money no
    for (const table of ['expenses', 'contracts', 'payments', 'budget_categories', 'price_records', 'audit_log']) {
      const r = await db.from(table).select('*').eq('project_id', projectId);
      expect(r.error).toBeNull();
      expect(r.data, table).toEqual([]);
    }
    expect((await db.from('budget_summary').select('*')).data).toEqual([]);

    // writes: his areas yes, the owner's no
    expect((await db.from('tasks').insert({ project_id: projectId, title: 'مهمة المهندس' })).error).toBeNull();
    expect((await db.from('issues').insert({ project_id: projectId, title: 'عيب المهندس', severity: 'minor' })).error).toBeNull();
    expect((await db.from('contracts').insert({ project_id: projectId, title: 'عقد المهندس', contractor: 'مقاول المهندس', value_lyd: 1 })).error?.code).toBe('42501');
    const phase = await db.from('phases').update({ status: 'done' }).eq('project_id', projectId).select('id');
    expect(phase.data ?? []).toEqual([]);
    const proj = await db.from('projects').update({ name: 'مخترق' }).eq('id', projectId).select('id');
    expect(proj.data ?? []).toEqual([]);

    // the members: he sees only his own row, cannot list them, cannot invite
    expect((await db.from('project_members_v').select('*')).data).toEqual([]);
    expect((await db.from('project_members').select('user_id')).data).toHaveLength(1);
    const invitation = await db.rpc('add_project_member', {
      p_project_id: projectId,
      p_login_email: `${stranger.e164Phone.slice(1)}@phone.rakeeza.invalid`,
      p_role: 'engineer',
      p_can_see_money: false,
    });
    expect(invitation.error?.code).toBe('P0002');
  });

  test('the engineer sees the project in «مشاريعي» as invited, with no «فتح» until the member screens exist', async ({ page }) => {
    await signIn(page, engineer);
    await page.goto('/projects');
    await expectNoSidewaysScroll(page);
    const row = page.getByRole('listitem').filter({ hasText: projectName });
    await expect(row).toContainText('مدعو · مهندس');
    await expect(row).toContainText('شاشات العضو قادمة');
    await expect(page.getByRole('button', { name: `فتح مشروع ${projectName}` })).toHaveCount(0);
    await expect(page.getByRole('button', { name: `أرشفة مشروع ${projectName}` })).toHaveCount(0);
  });

  test('the owner lets the engineer see money: he then reads it (and still writes none of it); then takes it back', async ({ page }) => {
    await signIn(page, owner);
    await page.goto('/members');
    await page.getByRole('link', { name: /تعديل صلاحية/ }).click();
    await page.getByRole('checkbox', { name: /السماح له برؤية المال/ }).check();
    await page.getByRole('button', { name: 'حفظ' }).click();
    await expect(page).toHaveURL(/\/members\?done=changed/);
    await expect(page.getByRole('status')).toContainText('حُفظت الصلاحية');
    await expect(page.getByRole('listitem').filter({ hasText: 'يرى المال' })).toBeVisible();

    const db = await signedInClient(engineer);
    const header = await db.from('project_header_v').select('id, can_see_money').eq('name', projectName);
    expect(header.data![0]!.can_see_money).toBe(true);
    const projectId = header.data![0]!.id as string;
    expect((await db.from('expenses').select('id').eq('project_id', projectId)).data?.length).toBeGreaterThan(0);
    expect((await db.from('contracts').select('id').eq('project_id', projectId)).data?.length).toBeGreaterThan(0);
    expect((await db.from('projects').select('id').eq('id', projectId)).data).toHaveLength(1);
    expect((await db.from('contracts').insert({ project_id: projectId, title: 'عقد ثان', contractor: 'مقاول ثان', value_lyd: 1 })).error?.code).toBe('42501');

    // and the engineer's list now offers «فتح» (he can open a project whose money he sees)
    await signIn(page, engineer);
    await page.goto('/projects');
    await expect(page.getByRole('button', { name: `فتح مشروع ${projectName}` })).toBeVisible();

    // the owner takes it back and changes the role: the audit log keeps who changed what
    await signIn(page, owner);
    await page.goto('/members');
    await page.getByRole('link', { name: /تعديل صلاحية/ }).click();
    await page.getByRole('checkbox', { name: /السماح له برؤية المال/ }).uncheck();
    await page.getByRole('radio', { name: /^مقاول/ }).check();
    await page.getByRole('button', { name: 'حفظ' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'مقاول' })).toContainText('لا يرى المال');
    const odb = await signedInClient(owner);
    const audit = await odb.from('audit_log').select('action, detail').eq('table_name', 'project_members');
    const actions = (audit.data ?? []).map((a) => a.action as string).sort();
    expect(actions).toEqual(['member_added', 'member_changed', 'member_changed']);
    expect(JSON.stringify(audit.data)).not.toContain(engineer.e164Phone.slice(-5));
    // now a contractor: writes tasks, defects and photos only
    const edb = await signedInClient(engineer);
    const pid = (await edb.from('project_header_v').select('id').eq('name', projectName)).data![0]!.id as string;
    expect((await edb.from('tasks').insert({ project_id: pid, title: 'مهمة المقاول' })).error).toBeNull();
    expect((await edb.from('concrete_pours').insert({ project_id: pid, poured_on: new Date().toISOString().slice(0, 10), location: 'عمود', qty_m3: 1, supplier: 'مصنع' })).error?.code).toBe('42501');
    expect((await edb.from('expenses').select('id').eq('project_id', pid)).data).toEqual([]);
  });

  test('removing the member (after a confirmation) takes the project away at once; a stranger gets nothing of it', async ({ page }) => {
    await signIn(page, owner);
    await page.goto('/members');
    await page.getByRole('link', { name: /تعديل صلاحية/ }).click();
    page.once('dialog', (d) => void d.dismiss());
    await page.getByRole('button', { name: /إزالة .* من المشروع/ }).click();
    await expect(page).toHaveURL(/\/members\/[0-9a-f-]{36}$/); // declined: still there
    page.once('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: /إزالة .* من المشروع/ }).click();
    await expect(page).toHaveURL(/\/members\?done=removed/);
    await expect(page.getByRole('status')).toContainText('أُزيل العضو');
    await expect(page.getByText('لا أعضاء بعد')).toBeVisible();

    const edb = await signedInClient(engineer);
    expect((await edb.from('project_header_v').select('id').eq('name', projectName)).data).toEqual([]);
    expect((await edb.from('tasks').select('id')).data).toEqual([]);

    const sdb = await signedInClient(stranger);
    expect((await sdb.from('project_header_v').select('id').eq('name', projectName)).data).toEqual([]);
    expect((await sdb.from('project_members_v').select('*')).data).toEqual([]);
    const ownerDb = await signedInClient(owner);
    const pid = (await ownerDb.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    const attempt = await sdb.rpc('add_project_member', { p_project_id: pid, p_login_email: `${engineer.e164Phone.slice(1)}@phone.rakeeza.invalid`, p_role: 'engineer', p_can_see_money: true });
    expect(attempt.error?.code).toBe('P0002');
  });
});
