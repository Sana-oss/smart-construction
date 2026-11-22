import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, type TestAccount } from './helpers';

// The weekly report's settings (3.21, FR-NTF-03/05; owner's decisions of 22 Nov 2026). Runs against the staging project at phone size and
// needs migration 0037 there. The sending itself is n8n's (n8n/README.md) and is not run here; the view and the log function are tried in
// tests/db/rls_0037.test.sql. Here: the owner's screen, what the database keeps, and that a member or a stranger gets none of it.

const owner = newTestAccount();
const engineer = newTestAccount();
const projectName = `مشروع التقرير ${owner.localPhone.slice(-4)}`;

async function signIn(page: Page, who: TestAccount) {
  await page.context().clearCookies();
  await page.goto('/sign-in');
  await page.getByLabel('رقم الهاتف').fill(who.localPhone);
  await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
}

test.describe.serial('the weekly report settings', () => {
  test('the owner switches the report on: an email is required and checked, the day is chosen, and it is kept', async ({ page }) => {
    await signUpThroughUi(page, engineer);
    await page.context().clearCookies();
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, projectName);

    await page.goto('/more');
    await page.getByRole('link', { name: /التقرير الأسبوعي/ }).click();
    await expect(page).toHaveURL(/\/weekly-report$/);
    await expect(page.getByRole('heading', { name: 'التقرير الأسبوعي' })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expect(page.getByText('لم تُرسل رسالة بعد.')).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'يوم الإرسال' })).toHaveValue('fri'); // Friday by default

    // on without an email: said, nothing kept
    await page.getByRole('checkbox', { name: /إرسال التقرير الأسبوعي/ }).check();
    await page.getByRole('button', { name: 'حفظ' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'اكتب البريد الذي يصله التقرير' })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: /إرسال التقرير الأسبوعي/ })).toBeChecked(); // the answers stay
    // a wrong email
    await page.getByLabel('البريد الإلكتروني الذي يصله التقرير').fill('not-an-email');
    await page.getByRole('button', { name: 'حفظ' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'بريد غير صالح' })).toBeVisible();
    // a good one (spaces and capitals are cleaned) and Thursday
    await page.getByLabel('البريد الإلكتروني الذي يصله التقرير').fill('  Owner.Report@Example.COM ');
    await page.getByRole('combobox', { name: 'يوم الإرسال' }).selectOption('thu');
    await page.getByRole('button', { name: 'حفظ' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'حُفظت الإعدادات' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('checkbox', { name: /إرسال التقرير الأسبوعي/ })).toBeChecked();
    await expect(page.getByLabel('البريد الإلكتروني الذي يصله التقرير')).toHaveValue('owner.report@example.com');
    await expect(page.getByRole('combobox', { name: 'يوم الإرسال' })).toHaveValue('thu');
    await expect(page.getByText(/آخر تعديل:/)).toBeVisible();

    const db = await signedInClient(owner);
    const projectId = (await db.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    const settings = await db.from('notification_settings').select('enabled, email, weekday, channel').eq('project_id', projectId);
    expect(settings.data).toEqual([{ enabled: true, email: 'owner.report@example.com', weekday: 'thu', channel: 'email' }]);
    // the app's own roles can neither read the report view nor write the log
    expect((await db.from('weekly_report_v').select('*')).error).not.toBeNull();
    expect((await db.from('notification_log').insert({ project_id: projectId, status: 'sent' })).error?.code).toBe('42501');

    // switching it off keeps the email, and is kept
    await page.getByRole('checkbox', { name: /إرسال التقرير الأسبوعي/ }).uncheck();
    await page.getByRole('button', { name: 'حفظ' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'حُفظت الإعدادات' })).toBeVisible();
    expect((await db.from('notification_settings').select('enabled, email').eq('project_id', projectId)).data).toEqual([
      { enabled: false, email: 'owner.report@example.com' },
    ]);
  });

  test('a member (even with money) has no report screen and reads none of the settings; a stranger neither', async ({ page }) => {
    const db = await signedInClient(owner);
    const projectId = (await db.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    const invite = await db.rpc('add_project_member', {
      p_project_id: projectId,
      p_login_email: `${engineer.e164Phone.slice(1)}@phone.rakeeza.invalid`,
      p_role: 'engineer',
      p_can_see_money: true,
    });
    expect(invite.error).toBeNull();

    await signIn(page, engineer);
    await page.goto('/more');
    await expect(page.getByRole('link', { name: /التقرير الأسبوعي/ })).toHaveCount(0);
    await page.goto('/weekly-report');
    await expect(page.getByRole('heading', { name: 'هذه الشاشة ليست لك' })).toBeVisible();

    const edb = await signedInClient(engineer);
    expect((await edb.from('notification_settings').select('*')).data).toEqual([]);
    expect((await edb.from('notification_log').select('*')).data).toEqual([]);
    const change = await edb.from('notification_settings').update({ email: 'member@example.com' }).eq('project_id', projectId).select('project_id');
    expect(change.data ?? []).toEqual([]);
  });
});
