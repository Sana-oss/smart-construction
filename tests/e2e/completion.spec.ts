import Decimal from 'decimal.js';
import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, tripoliDate } from './helpers';

// «هل يكفي المال لإكمال المشروع؟» on S18 (FR-DEC-07..10; slice 3 of docs/forecast_plan.md; prices rise with the dollar but never
// fall with it, owner's decision of 5 Dec 2026). Runs against the staging project at phone size; needs migrations 0051–0053, the
// 'forecast' flag on and at least one stored dollar rate. The wizard gives «المتاح الآن» 100,000 and marks the second phase current.
//
// Made-up prices (test fixtures, not market data), all recorded today in the owner's price log, so up to today no dollar move applies:
//   current phase: 1,000 «بلوك اختبار» × 2.5 = 2,500
//   next phase (starts in 60 days): 20 «حديد اختبار» × 500 = 10,000 × (dollar that day ÷ dollar today), never below 10,000
//   «ماذا لو» 1 د.ل: the dollar «falls», the price stays: 2,500 + 10,000 = 12,500 in all three cases
//   «ماذا لو» twice today's dollar: 2,500 + 10,000 × (2×today ÷ today) = 22,500 (rounded as the app rounds the rate it is given)
//   then 200 more «حديد اختبار» in the current phase: 2,500 + 100,000 = 102,500 > 100,000 → red, short by 2,500 at that phase

const owner = newTestAccount();
const card = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'هل يكفي المال لإكمال المشروع؟' });
const caseRow = (page: import('@playwright/test').Page, name: string) =>
  card(page).getByRole('list', { name: 'تكلفة ما تبقى في الحالات الثلاث' }).getByRole('listitem').filter({ hasText: name });

test.describe.serial('can the money finish the project (S18)', () => {
  test('green, «ماذا لو» up and down, then red with the shortfall, and the transfer', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع إكمال ${owner.localPhone.slice(-4)}`);

    // Setup through the owner's own permissions (RLS), as the quantity table and price log screens would save it; those screens have
    // their own tests (quantities.spec.ts, prices.spec.ts).
    const db = await signedInClient(owner);
    const { data: project } = await db.from('projects').select('id').single();
    const { data: phases } = await db.from('phases').select('id, name, position, status').eq('project_id', project!.id).order('position');
    const current = phases!.find((p) => p.status === 'in_progress')!;
    const next = phases!.find((p) => p.position > current.position)!;
    expect((await db.from('phases').update({ planned_start: tripoliDate(60) }).eq('id', next.id)).error).toBeNull();
    const today = tripoliDate(0);
    expect(
      (
        await db.from('price_records').insert([
          { project_id: project!.id, material: 'بلوك اختبار', unit: 'قطعة', price_lyd: 2.5, recorded_on: today, is_quote: false },
          { project_id: project!.id, material: 'حديد اختبار', unit: 'قنطار', price_lyd: 500, recorded_on: today, is_quote: false },
        ])
      ).error,
    ).toBeNull();
    expect(
      (
        await db.from('quantity_items').insert([
          { project_id: project!.id, phase_id: current.id, material: 'بلوك اختبار', unit: 'قطعة', planned_qty: 1000, waste_pct: 0 },
          { project_id: project!.id, phase_id: next.id, material: 'حديد اختبار', unit: 'قنطار', planned_qty: 20, waste_pct: 0 },
        ])
      ).error,
    ).toBeNull();
    const { data: rate } = await db
      .from('market_rates')
      .select('lyd_per_unit')
      .eq('currency', 'USD')
      .eq('rate_type', 'parallel')
      .order('observed_on', { ascending: false })
      .limit(1)
      .single();
    const todaysDollar = new Decimal(rate!.lyd_per_unit);

    // Green: 12,500 or so against 100,000. The current phase costs exactly 2,500 (priced today); everything priced is counted.
    await page.goto('/decision');
    await expect(card(page)).toBeVisible();
    await expect(card(page)).toContainText('يكفي حتى لو ارتفع الدولار إلى أعلى المتوقع');
    const phaseRows = card(page).getByRole('list', { name: 'مرحلة بعد مرحلة (الحالة المتوقعة)' }).getByRole('listitem');
    await expect(phaseRows.filter({ hasText: current.name })).toContainText('2,500');
    await expect(card(page)).toContainText('حُسبت 2 من 2 بنود مواد متبقية بآخر سعر معروف.');
    await expect(card(page)).toContainText('ترتفع مع الدولار ولا تنخفض معه');
    await expectNoSidewaysScroll(page);

    // «ماذا لو» the dollar falls to 1: a price never falls with it, so 12,500 in every case.
    await card(page).getByLabel('سعر دولار آخر · د.ل').fill('1');
    await card(page).getByRole('button', { name: 'احسب' }).click();
    await expect(page).toHaveURL(/\/decision\?usd=1/);
    await expect(card(page)).toContainText('تجربة: الدولار 1.000 د.ل لكل الأيام القادمة.');
    for (const name of ['إن انخفض الدولار', 'المتوقع', 'إن ارتفع الدولار']) await expect(caseRow(page, name)).toContainText('12,500');

    // «ماذا لو» twice today's dollar: the next phase's steel follows it up.
    const doubled = todaysDollar.times(2).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
    const expected = new Decimal(2500).plus(new Decimal(10000).times(doubled.div(todaysDollar)).toDecimalPlaces(3, Decimal.ROUND_HALF_UP));
    await card(page).getByLabel('سعر دولار آخر · د.ل').fill(doubled.toFixed(3));
    await card(page).getByRole('button', { name: 'احسب' }).click();
    await expect(card(page)).toContainText(`تجربة: الدولار ${doubled.toFixed(3)} د.ل`);
    const shown = expected.toFixed(3).replace(/\.?0+$/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    await expect(caseRow(page, 'المتوقع')).toContainText(shown);
    await card(page).getByRole('link', { name: 'رجوع إلى التوقع' }).click();
    await expect(page).toHaveURL(/\/decision$/);

    // Red: 200 more steel in the current phase. Short by 2,500 at that phase; no phase is covered.
    expect(
      (
        await db
          .from('quantity_items')
          .insert({ project_id: project!.id, phase_id: current.id, material: 'حديد اختبار', unit: 'قنطار', planned_qty: 200, waste_pct: 0 })
      ).error,
    ).toBeNull();
    await page.reload();
    await expect(card(page)).toContainText('لا يكفي في الحالة المتوقعة');
    await expect(card(page)).toContainText(`ينقص المال عند «${current.name}» بمقدار 2,500 د.ل`);
    await expect(card(page)).toContainText('لا يكفي لأول مرحلة متبقية');
    await expect(phaseRows.filter({ hasText: current.name })).toContainText('102,500');

    // The transfer (FR-DEC-09) opens the figures form from the card; the address carries no amount and nothing is saved by it.
    await card(page).getByRole('link', { name: 'انقل التكلفة المتوقعة إلى «الأعمال المتبقية»' }).click();
    await expect(page).toHaveURL(/\/decision\/inputs\?from=completion$/);
    await db.auth.signOut();
  });
});
