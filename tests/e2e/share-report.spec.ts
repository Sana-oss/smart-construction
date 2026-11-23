import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, tripoliDate } from './helpers';

// The share report «مشاركة تقرير» (design S05.1, S06.1; FR-ID-04; owner's decisions of 23 Nov 2026). Runs against the staging project
// at phone size and needs migrations 0038, 0040 and 0041 there. The owner may add the money TOTALS (off by default, confirmed) and the
// quantities (no prices, no suppliers), and pick a month: the visitor, with no account, sees exactly that.

const owner = newTestAccount();
const projectName = `مشروع التقرير ${owner.localPhone.slice(-4)}`;
const monthLabel = new Intl.DateTimeFormat('ar-LY', { month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(`${tripoliDate(0).slice(0, 7)}-15T12:00:00Z`));
let monthUrl = '';
let plainUrl = '';

test.describe.serial('share report (S05/S06)', () => {
  test('the owner makes a month link with materials and confirmed money totals', async ({ page }) => {
    await signUpThroughUi(page, owner); // the wizard: budget 450,000, spent before the app 5,000
    await createFirstProjectThroughUi(page, projectName);
    const db = await signedInClient(owner);
    const projectId = (await db.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    const exp = await db.rpc('create_expense', {
      p_project_id: projectId, p_amount_lyd: '1500.25', p_client_op_id: crypto.randomUUID(), p_title: 'مصروف هذا الشهر', p_expense_type: 'materials', p_paid_on: tripoliDate(0),
    });
    expect(exp.error).toBeNull();
    const item = await db.from('quantity_items').insert({ project_id: projectId, material: 'بلوك', unit: 'قطعة', planned_qty: '1000', waste_pct: '5' }).select('id').single();
    expect(item.error).toBeNull();
    const itemId = (item.data as { id: string }).id;
    expect((await db.rpc('record_purchase', { p_project_id: projectId, p_quantity_item_id: itemId, p_qty: '600', p_unit_price_lyd: '2.75', p_client_op_id: crypto.randomUUID(), p_supplier: 'مورد البلوك السري' })).error).toBeNull();
    expect((await db.rpc('record_stock_count', { p_project_id: projectId, p_quantity_item_id: itemId, p_remaining_qty: '40', p_client_op_id: crypto.randomUUID() })).error).toBeNull();

    await page.goto('/share');
    await expect(page.getByLabel(/^المواد والكميات/)).toBeChecked();
    await expect(page.getByLabel(/^الملخص المالي/)).not.toBeChecked();
    await page.getByLabel(/^اسم الرابط/).fill('تقرير الشهر');
    await page.getByLabel(/^الملخص المالي/).check();
    // money without the confirmation is refused
    await page.getByRole('button', { name: 'إنشاء الرابط' }).click();
    await expect(page.getByText('لمشاركة الملخص المالي أكّد أنك تفهم')).toBeVisible();
    // the refused form keeps every answer (the name, and money still ticked)
    await expect(page.getByLabel(/^اسم الرابط/)).toHaveValue('تقرير الشهر');
    await expect(page.getByLabel(/^الملخص المالي/)).toBeChecked();
    await page.getByLabel(/أفهم أن من يفتح الرابط سيرى ميزانيتي/).check();
    await page.getByLabel('الفترة', { exact: true }).selectOption({ label: monthLabel });
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: 'إنشاء الرابط' }).click();
    await expect(page.getByText('تم إنشاء الرابط')).toBeVisible();
    monthUrl = (await page.getByTestId('share-url').innerText()).trim();
    const row = page.getByRole('list', { name: 'الروابط' }).getByRole('listitem').filter({ hasText: 'تقرير الشهر' });
    await expect(row).toContainText('الملخص المالي');
    await expect(row).toContainText(`الفترة: ${monthLabel}`);

    // a second link, the defaults only: no money, the whole project
    await page.getByLabel(/^اسم الرابط/).fill('بلا مال');
    await page.getByRole('button', { name: 'إنشاء الرابط' }).click();
    await expect(page.getByTestId('share-url')).not.toHaveText(monthUrl);
    plainUrl = (await page.getByTestId('share-url').innerText()).trim();
  });

  test('the visitor sees the totals the dashboard shows, the quantities without prices, and the period', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'ar-LY', timezoneId: 'Africa/Tripoli' });
    const page = await ctx.newPage();
    await page.goto(monthUrl);
    await expect(page.getByText(/^الفترة: /)).toBeVisible();
    const money = page.getByRole('list', { name: 'الملخص المالي' });
    await expect(money.getByRole('listitem').filter({ hasText: 'الميزانية المعتمدة' })).toContainText('450,000');
    // spent = 5,000 before the app + 1,500.25 recorded (the one definition of the dashboard): 1% of 450,000
    const spent = money.getByRole('listitem').filter({ hasText: 'المصروف حتى الآن' });
    await expect(spent).toContainText('6,500.25');
    await expect(spent).toContainText('1% من الميزانية');
    await expect(money.getByRole('listitem').filter({ hasText: 'المصروف في الفترة' })).toContainText('1,500.25');
    const block = page.getByRole('list', { name: 'المواد والكميات' }).getByRole('listitem').filter({ hasText: 'بلوك' });
    await expect(block).toContainText('المطلوب 1,000 قطعة · المشترى 600 قطعة');
    await expect(block).toContainText('آخر جرد: متبقٍ 40 قطعة');
    await expect(block).toContainText('متبقٍ للتوريد 400 قطعة');
    const text = await page.locator('main').innerText();
    for (const secret of ['2.75', 'مورد البلوك السري', 'مصروف هذا الشهر']) expect(text, secret).not.toContain(secret);
    await expectNoSidewaysScroll(page);

    await page.goto(plainUrl);
    await expect(page.getByRole('heading', { name: 'المواد والكميات' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'الملخص المالي' })).toHaveCount(0);
    expect(await page.locator('main').innerText()).not.toContain('450,000');
    await expect(page.getByText(/^الفترة: /)).toHaveCount(0);
    await ctx.close();
  });
});
