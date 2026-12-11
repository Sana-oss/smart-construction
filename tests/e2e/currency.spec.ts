import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signInThroughUi, signUpThroughUi } from './helpers';

// Foreign currency (3.18, FR-FIN-04; decisions of 20 Nov and 6 Dec 2026). Runs against the staging project at phone size, and
// needs migrations 0020 and 0051 (with the stored weekly dollar rates) there. The wizard gives 5,000 spent before the app
// (helpers.ts). Since 6 Dec 2026 there is no reference rates log: the dollar starts at the latest parallel market rate.

const owner = newTestAccount();
const stranger = newTestAccount();

test.describe.serial('foreign currency (3.18)', () => {
  test('the dollar starts at the market rate; the owner confirms the rate and the LYD amount is computed', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع عملة ${owner.localPhone.slice(-4)}`);

    // The rates screen is gone: not in «المزيد», and its address is not found.
    await page.goto('/more');
    await expect(page.getByRole('link', { name: /أسعار الصرف المرجعية/ })).toHaveCount(0);
    expect((await page.goto('/rates'))?.status()).toBe(404);

    const asOwner = await signedInClient(owner);
    const { data: market } = await asOwner
      .from('market_rates')
      .select('lyd_per_unit::text')
      .eq('currency', 'USD')
      .eq('rate_type', 'parallel')
      .order('observed_on', { ascending: false })
      .limit(1)
      .single<{ lyd_per_unit: string }>();
    await asOwner.auth.signOut();
    const marketRate = market!.lyd_per_unit.replace(/\.?0+$/, '');

    await page.goto('/expenses/new');
    await page.getByLabel('اسم المصروف').fill('حديد تركي');
    await page.getByLabel('نوع المصروف').selectOption({ label: 'مواد' });
    await page.getByText('دُفع بعملة أخرى').click();

    // Another currency starts empty: the owner types it.
    await page.getByLabel('العملة', { exact: true }).selectOption({ label: 'يورو (EUR)' });
    await expect(page.getByLabel(/سعر الصرف/)).toHaveValue('');

    // The dollar starts at the market rate, with its source; the owner changes it to what they paid.
    await page.getByLabel('العملة', { exact: true }).selectOption({ label: 'دولار أمريكي (USD)' });
    await expect(page.getByLabel(/سعر الصرف/)).toHaveValue(marketRate);
    await expect(page.locator('#rate-hint')).toContainText('السوق الموازي');
    await expect(page.locator('#rate-hint')).toContainText('fulus.ly');
    await page.getByLabel(/سعر الصرف/).fill('7.12345');
    await page.getByLabel(/المبلغ بالعملة/).fill('1,000');
    await page.getByRole('button', { name: 'حفظ المصروف' }).click();
    await expect(page.getByText('اكتب سعرًا مثل 7.25، بأربع خانات عشرية على الأكثر.')).toBeVisible();
    await page.getByLabel(/سعر الصرف/).fill('7.25');
    await expect(page.getByLabel('المبلغ · د.ل')).toHaveJSProperty('readOnly', true);
    await expect(page.getByRole('status').filter({ hasText: 'المبلغ بالدينار' })).toContainText('7,250');
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: 'حفظ المصروف' }).click();
    await expect(page.getByText('تم حفظ المصروف')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('7,250', { exact: true })).toBeVisible();
    await expect(page.locator('main')).toContainText('1,000 USD بسعر 7.25');

    // The list shows what was paid in dollars; the dashboard totals in LYD (5,000 before the app + 7,250).
    await page.getByRole('link', { name: 'عرض المصروفات' }).click();
    const row = page.getByRole('list', { name: 'المصروفات' }).getByRole('listitem').first();
    await expect(row).toContainText('1,000 USD بسعر 7.25');
    await expect(row).toContainText('7,250');
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'لوحة المشروع' }).getByRole('link', { name: /المصروفات/ })).toContainText('12,250');
  });

  test('editing the rate recomputes the expense; the saved rate stays the one the owner confirmed', async ({ page }) => {
    await signInThroughUi(page, owner);
    await page.goto('/expenses');
    await page.getByRole('link', { name: 'فتح المصروف: حديد تركي' }).click();
    await expect(page.getByLabel('العملة', { exact: true })).toHaveValue('USD');
    await expect(page.getByLabel(/المبلغ بالعملة/)).toHaveValue('1,000');
    await expect(page.getByLabel(/سعر الصرف/)).toHaveValue('7.25');
    await page.getByLabel(/سعر الصرف/).fill('7.3');
    await page.getByRole('button', { name: 'حفظ التعديل' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'حُفظ التعديل' })).toBeVisible();
    await expect(page.getByRole('list', { name: 'المصروفات' }).getByRole('listitem').first()).toContainText('7,300');

    const asOwner = await signedInClient(owner);
    const { data } = await asOwner.from('expenses').select('amount_lyd::text, original_amount::text, original_currency, rate_lyd_per_unit::text').single();
    await asOwner.auth.signOut();
    expect(data).toEqual({ amount_lyd: '7300.000', original_amount: '1000.000', original_currency: 'USD', rate_lyd_per_unit: '7.3000' });
  });

  // exchange_rates stays in the database (no migration, decision of 6 Dec 2026): it must stay closed to strangers.
  test('a stranger can neither see nor change the old rates table', async ({ page }) => {
    await signUpThroughUi(page, stranger);
    const asStranger = await signedInClient(stranger);
    const read = await asStranger.from('exchange_rates').select('id');
    const changed = await asStranger.from('exchange_rates').update({ lyd_per_unit: '1' }).neq('currency', 'X').select('id');
    await asStranger.auth.signOut();
    expect(read.data ?? []).toHaveLength(0);
    expect(changed.data ?? []).toHaveLength(0);
  });
});
