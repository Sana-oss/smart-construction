import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, type TestAccount } from './helpers';

// «الإعدادات» (design S04.1) and editing an extra work (FR-FIN-10; owner's decisions of 22 Nov 2026). Runs against the staging project at
// phone size; no migration. Settings: every row of the design; the alerts (D18) and the weekly report row for the owner only.
// Extra works: every field can be edited at any time; an approved work whose value changes asks for a confirmation first (D2), and the
// audit log keeps the old and the new value.

const owner = newTestAccount();
const engineer = newTestAccount();
const projectName = `مشروع إعدادات ${owner.localPhone.slice(-4)}`;

async function signIn(page: Page, who: TestAccount) {
  await page.context().clearCookies();
  await page.goto('/sign-in');
  await page.getByLabel('رقم الهاتف').fill(who.localPhone);
  await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
}

const row = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title });

test.describe.serial('settings and editing an extra work', () => {
  test('settings: the design\'s rows, the alerts and the weekly report for the owner, sign out', async ({ page }) => {
    await signUpThroughUi(page, engineer);
    await page.context().clearCookies();
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, projectName);

    await page.goto('/more');
    await page.getByRole('link', { name: /الإعدادات/ }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole('heading', { name: 'الإعدادات' })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expect(row(page, 'اللغة')).toContainText('العربية');
    await expect(row(page, 'العملة')).toContainText('د.ل');
    await expect(row(page, 'المظهر')).toContainText('داكن');
    // D18 (6 Dec 2026): the alerts are built (off until the owner turns them on); sync opens «حالة المزامنة» while the flag 'offline' is on.
    for (const alert of ['إشعارات المهام', 'إشعارات الدفعات']) await expect(row(page, alert), alert).toContainText('متوقف');
    await expect(row(page, 'المزامنة')).toContainText(/عرض|متوقف/);
    await expect(page.getByText('قريبًا')).toHaveCount(0);
    await page.getByRole('link', { name: 'إشعارات المهام: متوقف' }).click();
    await expect(page).toHaveURL(/\/weekly-report#alerts$/);
    await expect(page.getByLabel(/إشعارات المهام/)).not.toBeChecked();
    await page.goto('/settings');
    await expect(row(page, 'التقرير الأسبوعي')).toContainText('متوقف');
    await page.getByRole('link', { name: 'التقرير الأسبوعي: متوقف' }).click();
    await expect(page).toHaveURL(/\/weekly-report$/);
    await page.goto('/settings');
    await expect(page.getByRole('button', { name: 'تسجيل الخروج' })).toBeVisible();
    await page.getByRole('link', { name: 'العودة' }).click();
    await expect(page).toHaveURL(/\/more$/);
  });

  test('an extra work is edited in every field; an approved one whose value changes asks first, and the audit keeps both values', async ({ page }) => {
    await signIn(page, owner);
    await page.goto('/budget/extras/new');
    await page.getByLabel(/الوصف/).fill('توسيع الشرفة');
    await page.getByLabel(/القيمة/).fill('4000');
    await page.getByRole('button', { name: 'حفظ العمل' }).click();
    await expect(page.getByRole('status')).toContainText('حُفظ العمل الإضافي');

    // edit a proposed one: no question asked
    await page.getByRole('link', { name: 'تعديل: توسيع الشرفة' }).click();
    await expect(page.getByRole('heading', { name: 'تعديل عمل إضافي' })).toBeVisible();
    await expect(page.getByLabel(/القيمة/)).toHaveValue('4000.000');
    await expectNoSidewaysScroll(page);
    await page.getByLabel(/الوصف/).fill('توسيع الشرفة الشمالية');
    await page.getByLabel(/القيمة/).fill('4500');
    await page.getByLabel('ملاحظة (اختياري)').fill('بعد زيارة المهندس');
    await page.getByRole('button', { name: 'حفظ التعديل' }).click();
    await expect(page).toHaveURL(/done=edited/);
    await expect(page.getByRole('status')).toContainText('عُدّل العمل الإضافي');
    await expect(row(page, 'توسيع الشرفة الشمالية')).toContainText('4,500');

    // approve it, then change its value: a confirmation first, nothing saved without it
    page.once('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: 'اعتماد: توسيع الشرفة الشمالية' }).click();
    await expect(row(page, 'توسيع الشرفة الشمالية')).toContainText('معتمدة');
    await page.getByRole('link', { name: 'تعديل: توسيع الشرفة الشمالية' }).click();
    await page.getByLabel(/القيمة/).fill('6000');
    await page.getByRole('button', { name: 'حفظ التعديل' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'هذا عمل معتمد' })).toBeVisible();
    await expect(page.getByLabel(/القيمة/)).toHaveValue('6000'); // the answers stay
    const db = await signedInClient(owner);
    const projectId = (await db.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    const before = await db.from('change_orders').select('cost_lyd').eq('project_id', projectId);
    expect(Number(before.data![0]!.cost_lyd)).toBe(4500); // not saved yet
    await page.getByRole('checkbox', { name: 'أفهم ذلك وأريد الحفظ' }).check();
    await page.getByRole('button', { name: 'حفظ التعديل' }).click();
    await expect(page.getByRole('status')).toContainText('عُدّل العمل الإضافي');
    await expect(row(page, 'توسيع الشرفة الشمالية')).toContainText('6,000');

    const audit = await db.from('audit_log').select('action, detail').eq('project_id', projectId).eq('table_name', 'change_orders').eq('action', 'updated');
    const costs = (audit.data ?? []).map((a) => [Number((a.detail as { before: { cost_lyd: number } }).before.cost_lyd), Number((a.detail as { after: { cost_lyd: number } }).after.cost_lyd)]);
    expect(costs).toContainEqual([4500, 6000]);
  });

  test('a member who may only read money sees no edit button and the edit screen is not his; no weekly report row in his settings', async ({ page }) => {
    const db = await signedInClient(owner);
    const projectId = (await db.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    const extraId = (await db.from('change_orders').select('id').eq('project_id', projectId)).data![0]!.id as string;
    const invite = await db.rpc('add_project_member', {
      p_project_id: projectId,
      p_login_email: `${engineer.e164Phone.slice(1)}@phone.rakeeza.invalid`,
      p_role: 'engineer',
      p_can_see_money: true,
    });
    expect(invite.error).toBeNull();

    await signIn(page, engineer);
    await page.goto('/budget/extras');
    await expect(page.getByText('توسيع الشرفة الشمالية')).toBeVisible();
    await expect(page.getByRole('link', { name: 'تعديل: توسيع الشرفة الشمالية' })).toBeHidden();
    await page.goto(`/budget/extras/${extraId}/edit`);
    await expect(page.getByRole('heading', { name: 'هذه الشاشة ليست لك' })).toBeVisible();
    await page.goto('/settings');
    await expect(row(page, 'اللغة')).toBeVisible();
    await expect(row(page, 'التقرير الأسبوعي')).toHaveCount(0);
  });
});
