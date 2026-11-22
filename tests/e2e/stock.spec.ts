import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, type TestAccount } from './helpers';

// The stock count «جرد المتبقي» (3.23 slice 1; FR-MAT-07; design S25.1; owner's decisions of 22 Nov 2026). Runs against the
// staging project at phone size and needs migration 0038 there. The owner counts and sees consumed against allowed; the
// engineer counts too but sees no purchases (money); the contractor only reads. The database refuses the same on its own (rls_0038).

const owner = newTestAccount();
const engineer = newTestAccount();
const contractor = newTestAccount();
const projectName = `مشروع الجرد ${owner.localPhone.slice(-4)}`;
let itemId = '';

async function signIn(page: Page, who: TestAccount) {
  await page.context().clearCookies();
  await page.goto('/sign-in');
  await page.getByLabel('رقم الهاتف').fill(who.localPhone);
  await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
}

const loginOf = (a: TestAccount) => `${a.e164Phone.slice(1)}@phone.rakeeza.invalid`;

test.describe.serial('stock count (3.23)', () => {
  test('setup: a line of 10 m3 with 10% waste, 12 bought; an engineer and a contractor (money off)', async ({ page }) => {
    await signUpThroughUi(page, engineer);
    await page.context().clearCookies();
    await signUpThroughUi(page, contractor);
    await page.context().clearCookies();
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, projectName);

    const db = await signedInClient(owner);
    const projectId = (await db.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    const item = await db.from('quantity_items').insert({ project_id: projectId, material: 'رمل', unit: 'م3', planned_qty: '10', waste_pct: '10' }).select('id').single();
    expect(item.error).toBeNull();
    itemId = (item.data as { id: string }).id;
    const buy = await db.rpc('record_purchase', { p_project_id: projectId, p_quantity_item_id: itemId, p_qty: '12', p_unit_price_lyd: '50', p_client_op_id: crypto.randomUUID() });
    expect(buy.error).toBeNull();
    expect((await db.rpc('add_project_member', { p_project_id: projectId, p_login_email: loginOf(engineer), p_role: 'engineer', p_can_see_money: false })).error).toBeNull();
    expect((await db.rpc('add_project_member', { p_project_id: projectId, p_login_email: loginOf(contractor), p_role: 'contractor', p_can_see_money: false })).error).toBeNull();
  });

  test('the owner counts: consumed 11.5 of an allowed 11 warns, the rest is a surplus to carry', async ({ page }) => {
    await signIn(page, owner);
    await page.goto('/materials');
    await page.getByRole('link', { name: /جرد المتبقي/ }).click();
    await expect(page.getByRole('heading', { name: 'جرد المتبقي' })).toBeVisible();
    await expect(page.getByText('جُرد 0 من 1')).toBeVisible();
    await expect(page.getByRole('link', { name: 'جرد رمل' })).toContainText('لم يُجرد بعد');
    await expectNoSidewaysScroll(page);

    await page.getByRole('link', { name: 'جرد رمل' }).click();
    await page.getByLabel(/الكمية المتبقية/).fill('-1');
    await page.getByRole('button', { name: 'حفظ الجرد' }).click();
    await expect(page.getByText('اكتب رقمًا، مثل 0 أو 2.5')).toBeVisible();
    await page.getByLabel(/الكمية المتبقية/).fill('0.5');
    await page.getByRole('button', { name: 'حفظ الجرد' }).click();

    await expect(page.getByRole('status').filter({ hasText: 'حُفظ الجرد.' })).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'المستهلك' })).toContainText('11.5 م3');
    await expect(page.getByRole('listitem').filter({ hasText: 'المسموح مع الهدر' })).toContainText('11 م3');
    await expect(page.getByRole('status').filter({ hasText: 'استُهلك فوق المسموح بـ 0.5 م3' })).toBeVisible();
    await expect(page.getByText('فائض 0.5 م3: يُقترح ترحيله إلى المرحلة التالية')).toBeVisible();
    await expect(page.getByRole('list', { name: 'سجل الجرد' }).getByRole('listitem')).toHaveCount(1);
    await expectNoSidewaysScroll(page);

    await page.getByRole('link', { name: 'رجوع' }).click();
    await expect(page.getByText('جُرد 1 من 1')).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'بند واحد استُهلك فوق الكمية المسموحة.' })).toBeVisible();
  });

  test('the engineer counts without seeing purchases, and deletes only his own count', async ({ page }) => {
    await signIn(page, engineer);
    await page.goto(`/materials/stock/${itemId}`);
    await expect(page.getByText('المقارنة بالمشتريات تظهر لمن يرى المال في هذا المشروع.')).toBeVisible();
    const text = await page.locator('main').innerText();
    for (const money of ['المستهلك', 'المسموح مع الهدر', 'د.ل']) expect(text, money).not.toContain(money);

    await page.getByLabel(/الكمية المتبقية/).fill('2');
    await page.getByRole('button', { name: 'حفظ الجرد' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'حُفظ الجرد.' })).toBeVisible();
    await expect(page.locator('main')).toContainText('2 م3');
    const history = page.getByRole('list', { name: 'سجل الجرد' });
    await expect(history.getByRole('listitem')).toHaveCount(2);
    // Only his own count has «حذف»
    await expect(history.getByRole('button', { name: /^حذف جرد/ })).toHaveCount(1);
    await expect(history.getByRole('listitem').filter({ hasText: 'أنت' })).toHaveCount(1);

    page.once('dialog', (d) => d.accept());
    await history.getByRole('button', { name: /^حذف جرد/ }).click();
    await expect(page.getByRole('status').filter({ hasText: 'حُذف الجرد' })).toBeVisible();
    await expect(page.getByRole('list', { name: 'سجل الجرد' }).getByRole('listitem')).toHaveCount(1);
    await expectNoSidewaysScroll(page);
  });

  test('the contractor reads the counts but cannot count or delete; the database agrees', async ({ page }) => {
    await signIn(page, contractor);
    await page.goto(`/materials/stock/${itemId}`);
    await expect(page.getByText('الجرد يسجّله المالك أو المهندس.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'حفظ الجرد' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^حذف جرد/ })).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'سجل الجرد' }).getByRole('listitem')).toHaveCount(1);

    const db = await signedInClient(contractor);
    const projectId = (await db.from('stock_counts').select('project_id').eq('quantity_item_id', itemId)).data![0]!.project_id as string;
    const r = await db.rpc('record_stock_count', { p_project_id: projectId, p_quantity_item_id: itemId, p_remaining_qty: '1', p_client_op_id: crypto.randomUUID() });
    expect(r.error?.code).toBe('42501');
  });
});
