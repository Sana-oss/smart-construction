import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, type TestAccount } from './helpers';

// What a project MEMBER sees in the app (decision D11, slice 3, 22 Nov 2026; FR-ID-03, FR-ID-08). Runs against the staging project at phone
// size and needs migrations 0035 and 0036 there. An engineer without money gets the technical dashboard and no money screen; with money he
// reads it but cannot write; a contractor writes fewer areas; a member can leave. The database refuses the same things on its own (RLS):
// the screens only say so clearly.

const owner = newTestAccount();
const engineer = newTestAccount();
const contractor = newTestAccount();
const projectName = `مشروع تجربة العضو ${owner.localPhone.slice(-4)}`;
let phaseId = '';
let projectId = '';

async function signIn(page: Page, who: TestAccount) {
  await page.context().clearCookies();
  await page.goto('/sign-in');
  await page.getByLabel('رقم الهاتف').fill(who.localPhone);
  await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
}

const navLink = (page: Page, name: string) => page.locator('[data-bottom-nav]').getByRole('link', { name, exact: true });
const loginOf = (a: TestAccount) => `${a.e164Phone.slice(1)}@phone.rakeeza.invalid`;

test.describe.serial('the member in the app', () => {
  test('setup: a project with something of every kind; an engineer and a contractor invited (money off)', async ({ page }) => {
    await signUpThroughUi(page, engineer);
    await page.context().clearCookies();
    await signUpThroughUi(page, contractor);
    await page.context().clearCookies();
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, projectName);

    const db = await signedInClient(owner);
    projectId = (await db.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    phaseId = (await db.from('phases').select('id').eq('project_id', projectId).eq('position', 2)).data![0]!.id as string;
    expect((await db.from('tasks').insert({ project_id: projectId, phase_id: phaseId, title: 'مهمة المالك' })).error).toBeNull();
    expect((await db.from('issues').insert({ project_id: projectId, title: 'عيب المالك', severity: 'minor' })).error).toBeNull();
    expect((await db.from('contracts').insert({ project_id: projectId, title: 'عقد المالك', contractor: 'مقاول المالك', value_lyd: 50000 })).error).toBeNull();
    const exp = await db.rpc('create_expense', {
      p_project_id: projectId, p_amount_lyd: 1500, p_client_op_id: crypto.randomUUID(), p_title: 'مصروف المالك',
      p_expense_type: 'materials', p_phase_id: phaseId, p_payee: 'مورد', p_paid_on: new Date().toISOString().slice(0, 10),
    });
    expect(exp.error).toBeNull();
    expect((await db.rpc('add_project_member', { p_project_id: projectId, p_login_email: loginOf(engineer), p_role: 'engineer', p_can_see_money: false })).error).toBeNull();
    expect((await db.rpc('add_project_member', { p_project_id: projectId, p_login_email: loginOf(contractor), p_role: 'contractor', p_can_see_money: false })).error).toBeNull();
  });

  test('the engineer without money: a technical dashboard, no money anywhere, no «المصروفات» tab', async ({ page }) => {
    await signIn(page, engineer);
    await expect(page).toHaveURL(/^[^?]*\/$/); // straight to the project: his only one
    await expect(page.getByRole('heading', { name: 'لوحة المشروع' })).toBeVisible();
    await expect(page.getByText(`${projectName} · دورك: مهندس`)).toBeVisible();
    await expectNoSidewaysScroll(page);
    const text = await page.locator('main').innerText();
    for (const money of ['المتبقي من الميزانية', 'المصروفات', 'د.ل', 'الجاهزية', 'إضافة مصروف']) expect(text, money).not.toContain(money);
    for (const tech of ['التقدم العام', 'الخطوة التالية', 'مراحل المشروع', 'العيوب', 'سجل الخرسانة', 'المواد والكميات']) expect(text, tech).toContain(tech);
    await expect(navLink(page, 'المصروفات')).toHaveCount(0);
    for (const tab of ['الرئيسية', 'المراحل', 'المواد', 'المزيد']) await expect(navLink(page, tab)).toBeVisible();
  });

  test('the money screens, the owner\'s screens and the schedule say plainly that they are not his', async ({ page }) => {
    await signIn(page, engineer);
    const closed: [string, string][] = [
      ['/expenses', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/expenses/new', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/budget', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/contracts', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/cashflow', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/prices', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/rates', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/decision', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/readiness', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/stop-plan', 'ولم يسمح لك مالك المشروع برؤيته'],
      ['/members', 'لمالك المشروع وحده'],
      ['/share', 'لمالك المشروع وحده'],
      [`/phases/${phaseId}/schedule`, 'لمالك المشروع وحده'],
      ['/materials/items/new', 'وهو لمالك المشروع وحده'],
    ];
    for (const [path, message] of closed) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'هذه الشاشة ليست لك' }), path).toBeVisible();
      await expect(page.getByRole('status').filter({ hasText: message }), path).toBeVisible();
    }
    // «المزيد» lists only what is his; the phase page shows the schedule row without a link
    await page.goto('/more');
    for (const gone of ['الميزانية', 'أعضاء المشروع', 'رابط المشاركة', 'الأسعار']) await expect(page.getByRole('link', { name: new RegExp(gone) })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /وثائق/ })).toBeVisible();
    await page.goto(`/phases/${phaseId}`);
    await expect(page.getByRole('link', { name: /الحالة والتواريخ/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /العيوب/ })).toBeVisible();
    await expect(page.getByText('نقاط التوقف الآمنة')).toHaveCount(0);
  });

  test('what is his stays open: defects, concrete, checklists, photos, documents, and «مشاريعي» marks him as invited', async ({ page }) => {
    await signIn(page, engineer);
    for (const path of ['/issues/new', '/concrete/new', '/checklists/new', '/photos/new', '/documents/new', '/issues', '/concrete', '/materials']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'هذه الشاشة ليست لك' }), path).toHaveCount(0);
    }
    await page.goto('/projects');
    await expectNoSidewaysScroll(page);
    const row = page.getByRole('listitem').filter({ hasText: projectName });
    await expect(row).toContainText('مدعو · مهندس');
    await expect(row.getByRole('button', { name: `فتح مشروع ${projectName}` })).toBeVisible();
    await expect(row.getByRole('button', { name: `مغادرة مشروع ${projectName}` })).toBeVisible();
    await expect(row.getByRole('button', { name: /أرشفة/ })).toHaveCount(0);
  });

  test('the contractor: tasks, defects and photos; not concrete, checklists or documents', async ({ page }) => {
    await signIn(page, contractor);
    await expect(page.getByText(`${projectName} · دورك: مقاول`)).toBeVisible();
    for (const path of ['/issues/new', '/photos/new']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'هذه الشاشة ليست لك' }), path).toHaveCount(0);
    }
    for (const path of ['/concrete/new', '/checklists/new', '/documents/new']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'هذه الشاشة ليست لك' }), path).toBeVisible();
      await expect(page.getByRole('status').filter({ hasText: 'ليس من صلاحيات دورك' }), path).toBeVisible();
    }
  });

  test('with the owner\'s permission the engineer READS money: the full dashboard and the lists, with no add or edit buttons', async ({ page }) => {
    const db = await signedInClient(owner);
    expect((await db.from('project_members').update({ can_see_money: true }).eq('project_id', projectId).eq('role', 'engineer')).error).toBeNull();

    await signIn(page, engineer);
    await expect(page.getByText('المتبقي من الميزانية')).toBeVisible();
    await expect(navLink(page, 'المصروفات')).toBeVisible();
    await expect(page.getByRole('link', { name: 'إضافة مصروف سريع' })).toHaveCount(0); // not his to write

    await page.goto('/expenses');
    await expect(page.getByText('مصروف المالك')).toBeVisible();
    await expect(page.getByRole('link', { name: 'إضافة مصروف' })).toBeHidden(); // marked data-write: hidden for a reader
    await page.goto('/expenses/new');
    await expect(page.getByRole('status').filter({ hasText: 'للتعديل، وهو لمالك المشروع وحده' })).toBeVisible();

    await page.goto('/contracts');
    await expect(page.getByText('عقد المالك')).toBeVisible();
    await expect(page.getByRole('link', { name: 'إضافة عقد' })).toBeHidden();
    await page.getByText('عقد المالك').click();
    await expect(page.getByRole('heading', { name: /عقد المالك/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /تعديل العقد/ })).toBeHidden();
    await expect(page.getByRole('link', { name: /إضافة دفعة/ })).toBeHidden();
    await page.goto('/members');
    await expect(page.getByRole('heading', { name: 'هذه الشاشة ليست لك' })).toBeVisible(); // still the owner's

    // and the database says the same with the public key: reads yes, writes no
    const edb = await signedInClient(engineer);
    expect((await edb.from('expenses').select('id').eq('project_id', projectId)).data?.length).toBeGreaterThan(0);
    expect((await edb.from('contracts').insert({ project_id: projectId, title: 'عقد المهندس', contractor: 'مقاول المهندس', value_lyd: 1 })).error?.code).toBe('42501');
  });

  test('signed out, a guarded screen sends to sign-in (not an error), and the public share page still opens for a visitor', async ({ page }) => {
    await page.context().clearCookies();
    for (const path of ['/expenses', '/members', '/contracts', '/concrete/new', '/share']) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/sign-in/);
    }
    await page.goto('/share/' + 'A'.repeat(43)); // a made-up link: the same plain page as any invalid link, never an error
    await expect(page.getByText('هذا الرابط غير صالح')).toBeVisible();
    await expect(page.getByText('حدث خطأ غير متوقع')).toHaveCount(0);
  });

  test('the engineer leaves the project by himself: it is gone for him, and the audit log keeps it', async ({ page }) => {
    await signIn(page, engineer);
    await page.goto('/projects');
    page.once('dialog', (d) => void d.dismiss());
    await page.getByRole('button', { name: `مغادرة مشروع ${projectName}` }).click();
    await expect(page.getByRole('listitem').filter({ hasText: projectName })).toBeVisible(); // declined: still there
    page.once('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: `مغادرة مشروع ${projectName}` }).click();
    await expect(page.getByRole('status')).toContainText('غادرتَ المشروع');
    await expect(page.getByText(projectName)).toHaveCount(0);

    const edb = await signedInClient(engineer);
    expect((await edb.from('project_header_v').select('id').eq('id', projectId)).data).toEqual([]);
    expect((await edb.from('expenses').select('id').eq('project_id', projectId)).data).toEqual([]);

    const odb = await signedInClient(owner);
    const audit = await odb.from('audit_log').select('action, actor_id, detail').eq('project_id', projectId).eq('table_name', 'project_members');
    const left = (audit.data ?? []).filter((a) => a.action === 'member_left');
    expect(left).toHaveLength(1);
    expect(JSON.stringify(left[0])).not.toContain(engineer.e164Phone.slice(-5));
    // the contractor is still a member, and the owner's own «أعضاء المشروع» says so
    await signIn(page, owner);
    await page.goto('/members');
    await expect(page.getByRole('listitem').filter({ hasText: 'مقاول' })).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'مهندس' })).toHaveCount(0);
  });
});
