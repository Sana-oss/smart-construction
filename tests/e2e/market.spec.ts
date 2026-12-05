import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, navTab, newTestAccount, signedInClient, signUpThroughUi, tripoliDate } from './helpers';

// Market materials, market prices and their review (FR-MAT-11, FR-MAT-12, FR-MAT-14; slice 2 of docs/forecast_plan.md).
// Runs against the staging project at phone size, and needs migration 0052 there with the 'forecast' flag on.
//
// Reviewers are added BY HAND in the SQL editor (owner's decision, 4 Dec 2026), never through the app. So the first test signs up the
// reviewer account, prints its login, and waits up to 5 minutes for someone to run, on STAGING:
//   insert into public.market_reviewers (user_id) select id from auth.users where email = '<the printed login>';
// scripts/e2e-cleanup.sql deletes the test accounts with their reviewer rows, and the test materials, suggestions and prices.

const reviewer = newTestAccount();
const owner = newTestAccount();
// A test material of its own, so no real material ever gets a fixture price (deleted by scripts/e2e-cleanup.sql).
const material = `مادة اختبار آلي ${reviewer.localPhone.slice(-4)}`;
// Per-run links, so an earlier run's prices (until the cleanup) never meet this run's.
const link = (n: number) => `https://example.com/e2e-${reviewer.localPhone.slice(-5)}-bulletin-${n}`;
const loginOf = (e164: string) => `${e164.replace(/^\+/, '')}@phone.rakeeza.invalid`;

test.describe.serial('market prices and their review (FR-MAT-11, 12, 14)', () => {
  test('a reviewer adds a material, suggests and reviews prices; a quantity line picks the material and shows its price', async ({ page }) => {
    test.setTimeout(8 * 60_000);
    await signUpThroughUi(page, reviewer);
    await createFirstProjectThroughUi(page, `مشروع سوق ${reviewer.localPhone.slice(-4)}`);

    // Not a reviewer yet: the screen does not exist for them, and «المزيد» has no link to it.
    await page.goto('/market-review');
    await expect(page.getByRole('heading', { name: 'مراجعة أسعار السوق' })).toHaveCount(0);
    await page.goto('/more');
    await expect(page.getByRole('link', { name: /مراجعة أسعار السوق/ })).toHaveCount(0);

    // Made a reviewer by hand (see the top of this file).
    console.log(`MARKET_REVIEWER_LOGIN=${loginOf(reviewer.e164Phone)}`);
    const db = await signedInClient(reviewer);
    await expect
      .poll(async () => ((await db.from('market_reviewers').select('user_id')).data ?? []).length, { timeout: 5 * 60_000, intervals: [5_000] })
      .toBe(1);

    await page.goto('/more');
    await page.getByRole('link', { name: /مراجعة أسعار السوق/ }).click();
    await expect(page.getByRole('heading', { name: 'مراجعة أسعار السوق' })).toBeVisible();
    await expectNoSidewaysScroll(page);

    // A new market material.
    await page.getByLabel(/^اسم المادة/).fill(material);
    await page.getByLabel(/^وحدة البيع في السوق/).fill('طن');
    await page.getByRole('button', { name: 'إضافة المادة' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'أُضيفت المادة إلى قائمة السوق.' })).toBeVisible();

    // A suggestion with a link that is not a web page is refused and keeps what was typed (FR-MAT-12: no price without its source).
    await page.getByLabel(/^المادة/).selectOption({ label: `${material} · طن` });
    await page.getByLabel(/^السعر/).fill('1,250');
    await page.getByLabel(/^تاريخ السعر/).fill(tripoliDate(-2));
    await page.getByLabel(/^رابط النشرة/).fill('not a link');
    await page.getByRole('button', { name: 'إضافة إلى القائمة' }).click();
    await expect(page.getByText('اكتب رابط صفحة يبدأ بـ https://')).toBeVisible();
    await expect(page.getByLabel(/^السعر/)).toHaveValue('1,250');

    await page.getByLabel(/^رابط النشرة/).fill(link(1));
    await page.getByRole('button', { name: 'إضافة إلى القائمة' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'أُضيف الاقتراح إلى القائمة.' })).toBeVisible();

    // A second suggestion, to reject.
    await page.getByLabel(/^المادة/).selectOption({ label: `${material} · طن` });
    await page.getByLabel(/^السعر/).fill('9,999');
    await page.getByLabel(/^رابط النشرة/).fill(link(2));
    await page.getByRole('button', { name: 'إضافة إلى القائمة' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'أُضيف الاقتراح إلى القائمة.' })).toBeVisible();

    const queue = page.getByRole('list', { name: 'بانتظار المراجعة' });
    await expect(queue.getByRole('listitem').filter({ hasText: material })).toHaveCount(2);
    await expectNoSidewaysScroll(page);

    // Approve the first with a corrected price; reject the second (FR-MAT-14).
    const mineQueued = queue.getByRole('listitem').filter({ hasText: material });
    const first = mineQueued.filter({ hasText: '1,250' });
    await first.getByLabel(`تصحيح سعر ${material}`).fill('1300');
    await first.getByRole('button', { name: `اعتماد سعر ${material}` }).click();
    await expect(page.getByRole('status').filter({ hasText: 'اعتُمد السعر.' })).toBeVisible();
    await mineQueued.filter({ hasText: '9,999' }).getByRole('button', { name: `رفض سعر ${material}` }).click();
    await expect(page.getByRole('status').filter({ hasText: 'رُفض الاقتراح.' })).toBeVisible();
    // The queue is shared with real suggestions (the weekly agent's, FR-MAT-13), so only this test's own items must be gone.
    await expect(queue.getByRole('listitem').filter({ hasText: material })).toHaveCount(0);

    // The database signed both reviews; only the approval became a price, the corrected one.
    const { data: mine } = await db.from('market_materials').select('id').eq('name', material).single();
    const { data: prices } = await db.from('market_material_prices').select('price_lyd, source_url, approved_by, city').eq('material_id', mine?.id);
    expect(prices).toHaveLength(1);
    expect(Number(prices?.[0].price_lyd)).toBe(1300);
    expect(prices?.[0].city).toBeNull();
    expect(prices?.[0].source_url).toBe(link(1));
    const { data: rejected } = await db.from('market_material_prices').select('id').eq('source_url', link(2));
    expect(rejected).toHaveLength(0);

    // A price seen in the market itself (owner, 4 Dec 2026): no link, the place instead; for the project's city, chosen from the
    // wizard's list (the project was made with its first district).
    await page.goto('/market-review');
    await page.getByLabel(/^المادة/).selectOption({ label: `${material} · طن` });
    await page.getByLabel(/^السعر/).fill('1350');
    await page.getByLabel(/^المدينة/).selectOption({ index: 1 });
    await page.getByRole('radio', { name: 'من السوق مباشرة' }).check();
    await page.getByRole('button', { name: 'إضافة إلى القائمة' }).click();
    await expect(page.getByText('هذا الحقل مطلوب.')).toBeVisible(); // the place
    await page.getByLabel(/^المحل أو المكان/).fill('محل اختبار آلي');
    await page.getByLabel(/^أساس السعر/).selectOption({ label: 'راكب ع السيارة' });
    await page.getByRole('button', { name: 'إضافة إلى القائمة' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'أُضيف الاقتراح إلى القائمة.' })).toBeVisible();
    const fromMarket = queue.getByRole('listitem').filter({ hasText: 'من السوق: محل اختبار آلي' });
    await expect(fromMarket).toContainText('راكب ع السيارة');
    await fromMarket.getByRole('button', { name: `اعتماد سعر ${material}` }).click();
    await expect(page.getByRole('status').filter({ hasText: 'اعتُمد السعر.' })).toBeVisible();

    // FR-MAT-11: «إضافة بند» picks the material, which fills its name and market unit. (The review screen, like the other forms,
    // has no bottom tabs.)
    await page.goto('/materials');
    await page.getByRole('link', { name: 'إضافة بند' }).click();
    await page.getByLabel(/^اختر من مواد السوق/).selectOption({ label: `${material} · طن` });
    await expect(page.getByLabel(/^المادة/)).toHaveValue(material);
    await expect(page.getByLabel(/^الوحدة/)).toHaveValue('طن');
    await page.getByLabel(/الكمية المطلوبة/).fill('2');
    await page.getByRole('button', { name: 'حفظ البند' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'أُضيف البند' })).toBeVisible();

    // FR-MAT-12 and plan q5: the line shows its city's price (newer general prices do not replace it), with where it was seen.
    const market = page.getByRole('list', { name: 'سعر السوق' });
    await expect(market).toContainText('1,350');
    await expect(market).toContainText('د.ل لكل طن');
    await expect(market).toContainText('سعر ');
    await expect(market).not.toContainText('سعر عام');
    await expect(market).toContainText('من السوق: محل اختبار آلي');
    await expect(market).toContainText('راكب ع السيارة'); // the price's basis, as the shop gave it
    await expectNoSidewaysScroll(page);

    // A free-text line in another unit, linked later: no price, never a converted one (plan q6).
    await navTab(page, 'المواد').click();
    await page.getByRole('link', { name: 'إضافة بند' }).click();
    await page.getByLabel(/^المادة/).fill('بند حر للاختبار');
    await page.getByLabel(/^الوحدة/).fill('كيس');
    await page.getByLabel(/الكمية المطلوبة/).fill('10');
    await page.getByRole('button', { name: 'حفظ البند' }).click();
    await expect(page.getByText('البند غير مربوط بمادة من السوق.')).toBeVisible();
    await page.getByLabel('ربط البند بمادة من السوق').selectOption({ label: `${material} · طن` });
    await page.getByRole('button', { name: 'حفظ الربط' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'رُبط البند بمادة السوق.' })).toBeVisible();
    await expect(page.getByText('وحدة البند تختلف عن وحدة السوق (طن)، فلا مقارنة حتى يؤكد المهندس التحويل.')).toBeVisible();
  });

  test('a user who is not a reviewer reads approved prices and nothing else, and writes none', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع غير مراجِع ${owner.localPhone.slice(-4)}`);
    await page.goto('/market-review');
    await expect(page.getByRole('heading', { name: 'مراجعة أسعار السوق' })).toHaveCount(0);
    await page.goto('/more');
    await expect(page.getByRole('link', { name: /مراجعة أسعار السوق/ })).toHaveCount(0);

    const db = await signedInClient(owner);
    const { data: mat } = await db.from('market_materials').select('id').eq('name', material).single();
    expect(mat?.id).toBeTruthy();
    const { data: prices } = await db.from('market_material_prices').select('price_lyd').eq('material_id', mat?.id);
    expect(prices?.map((p) => Number(p.price_lyd)).sort()).toEqual([1300, 1350]);
    expect((await db.from('market_price_suggestions').select('id')).data).toEqual([]);
    expect((await db.from('market_reviewers').select('user_id')).data).toEqual([]);

    const suggest = await db
      .from('market_price_suggestions')
      .insert({ material_id: mat?.id, price_lyd: '1', observed_on: tripoliDate(-1), source_url: 'https://example.com/e2e-x' });
    expect(suggest.error, 'a non-reviewer suggests a price').not.toBeNull();
    const price = await db.from('market_material_prices').insert({
      suggestion_id: mat?.id,
      material_id: mat?.id,
      price_lyd: '1',
      observed_on: tripoliDate(-1),
      source_url: 'https://example.com/e2e-x',
      approved_at: new Date().toISOString(),
    });
    expect(price.error, 'a user writes a market price').not.toBeNull();
    const addMaterial = await db.from('market_materials').insert({ name: 'مادة غريبة آلية', unit: 'طن' });
    expect(addMaterial.error, 'a non-reviewer adds a market material').not.toBeNull();
    const self = await db.from('market_reviewers').insert({ user_id: (await db.auth.getUser()).data.user?.id });
    expect(self.error, 'a user makes themself a reviewer').not.toBeNull();
    const change = await db.from('market_material_prices').update({ price_lyd: '1' }).eq('material_id', mat?.id).select('id');
    expect(change.error ?? (change.data ?? []).length === 0 ? 'refused' : 'changed').toBe('refused');
  });
});
