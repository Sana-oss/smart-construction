import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, navTab, newTestAccount, signedInClient, signInThroughUi, signUpThroughUi } from './helpers';

// Quantity calculators (3.3 slice 1; FR-MAT-04, FR-MAT-05; design S20.1, S22, S23). Runs against the staging project at
// phone size, and needs migration 0023 there (the rebar coefficient, unreviewed). Nothing is saved.

const owner = newTestAccount();

test.describe.serial('quantity calculators (3.3)', () => {
  test('rebar weight from the bar schedule, with the coefficient marked unreviewed', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع حاسبات ${owner.localPhone.slice(-4)}`);

    // «المواد» is a tab now; it opens the materials home (S20.1).
    await navTab(page, 'المواد').click();
    await expect(navTab(page, 'المواد')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { name: 'المواد والكميات' })).toBeVisible();
    await page.getByRole('link', { name: /حاسبة الحديد/ }).click();

    // S22.1: wrong inputs are refused and kept.
    await page.getByLabel(/قطر السيخ/).fill('0');
    await page.getByLabel(/طول السيخ/).fill('12');
    await page.getByLabel(/عدد الأسياخ/).fill('2.5');
    await page.getByRole('button', { name: 'احسب الوزن التقريبي' }).click();
    await expect(page.getByText('يجب أن يكون الرقم أكبر من صفر.')).toBeVisible();
    await expect(page.getByText('اكتب عددًا صحيحًا.')).toBeVisible();
    await expect(page.getByLabel(/طول السيخ/)).toHaveValue('12');
    await expectNoSidewaysScroll(page);

    // S22.2: the design's example, in Arabic digits: 16 mm × 12 m × 50 bars.
    await page.getByLabel(/قطر السيخ/).fill('١٦');
    await page.getByLabel(/عدد الأسياخ/).fill('50');
    await page.getByRole('button', { name: 'احسب الوزن التقريبي' }).click();
    await expect(page.getByRole('heading', { name: 'نتيجة وزن الحديد' })).toBeVisible();
    await expect(page.getByText('قطر 16 مم · طول 12 م · 50 سيخًا')).toBeVisible();
    await expect(page.getByText('948 كجم', { exact: true })).toBeVisible();
    await expect(page.getByText('حوالي 0.95 طن')).toBeVisible();
    const rows = page.getByRole('list', { name: 'نتيجة وزن الحديد' }).getByRole('listitem');
    await expect(rows.filter({ hasText: 'وزن السيخ الواحد' })).toContainText('18.96 كجم');
    await expect(rows.filter({ hasText: 'إجمالي الأطوال' })).toContainText('600 متر');
    await expect(rows.filter({ hasText: 'المعادلة المستخدمة' })).toContainText('غير مراجَع');
    await expect(page.getByText('المعامل غير مراجَع من مهندس بعد')).toBeVisible();
    await expect(rows.filter({ hasText: 'المعادلة المستخدمة' })).toContainText('القطر² ÷ 162');
    await expectNoSidewaysScroll(page);

    // «تعديل المدخلات» brings the values back; waste and a price per ton add the weight with waste and the cost.
    await page.getByRole('link', { name: 'تعديل المدخلات' }).click();
    await expect(page.getByLabel(/قطر السيخ/)).toHaveValue('١٦');
    await page.getByLabel(/نسبة الهدر/).fill('5');
    await page.getByLabel(/سعر الطن/).fill('4,000');
    await page.getByRole('button', { name: 'احسب الوزن التقريبي' }).click();
    await expect(page.getByText('الوزن النظري التقديري · مع هدر 5%')).toBeVisible();
    await expect(page.getByText('996 كجم', { exact: true })).toBeVisible();
    await expect(rows.filter({ hasText: 'الوزن دون هدر' })).toContainText('948 كجم');
    await expect(rows.filter({ hasText: 'التكلفة التقديرية' })).toContainText('3,982.222 د.ل');
    await expect(rows.filter({ hasText: 'التكلفة التقديرية' })).toContainText('بسعر 4,000 د.ل للطن');
  });

  test('geometric calculators: concrete volume, finish area, tile count', async ({ page }) => {
    await signInThroughUi(page, owner);
    await page.goto('/materials');
    await page.getByRole('link', { name: /حاسبات أخرى/ }).click();
    await expect(page.getByText(/لا يقترح النظام قيمة/)).toBeVisible();

    // S23.2: the design's example, 10 × 8 × 0.15 = 12 m³.
    await page.getByRole('link', { name: 'فتح حاسبة حجم الخرسانة' }).click();
    await page.getByLabel(/الطول/).fill('10');
    await page.getByLabel(/العرض/).fill('8');
    await page.getByLabel(/السمك/).fill('0.15');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    const result = page.getByRole('status');
    await expect(result).toContainText('الحجم الهندسي');
    await expect(result).toContainText('12 م³');
    await expect(result).toContainText('10 × 8 × 0.15 · دون إضافات');
    await expectNoSidewaysScroll(page);

    await page.getByRole('link', { name: 'العودة للحاسبات' }).click();
    await page.getByRole('link', { name: 'فتح حاسبة عدد البلاط' }).click();
    await page.getByLabel(/المساحة/).fill('13.5');
    await page.getByLabel(/طول البلاطة/).fill('60');
    await page.getByLabel(/عرض البلاطة/).fill('60');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('38 قطعة');
    await expect(page.getByRole('status')).toContainText('مقرّبة لأعلى إلى قطعة كاملة');

    // By the box (1 Dec 2026): 38 pieces, 4 per box → 10 boxes; the quantity table line is in boxes.
    await page.getByLabel(/عدد القطع في الكرتونة/).fill('4');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('38 قطعة');
    await expect(page.getByRole('status')).toContainText('= 10 كراتين (4 في الكرتونة، مقرّبة لأعلى)');
    await expect(page.getByRole('link', { name: 'إضافة بلاط إلى جدول الكميات' })).toContainText('10 كراتين');
    await page.getByRole('link', { name: 'إضافة بلاط إلى جدول الكميات' }).click();
    await expect(page.getByLabel(/^الوحدة/)).toHaveValue('كرتونة');
    await expect(page.getByLabel(/الكمية المطلوبة/)).toHaveValue('10');
    await expect(page.getByLabel(/^المصدر/)).toHaveValue('حاسبة البلاط: 13.5 م² ÷ بلاطة 60×60 سم، 4 في الكرتونة');
    await page.goto('/materials/calculators/tiles');

    // A missing field is reported, not guessed.
    await page.getByRole('link', { name: 'العودة للحاسبات' }).click();
    await page.getByRole('link', { name: 'فتح حاسبة مساحة التشطيب' }).click();
    await page.getByLabel(/الطول/).fill('4.5');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    await expect(page.getByText('هذا الحقل مطلوب.')).toBeVisible();
    await expect(page.getByRole('status')).toHaveCount(0);
  });

  test('blocks, paint, cement and sand: typed sizes, openings subtracted, stored coefficients shown unreviewed (1 Dec 2026)', async ({ page }) => {
    await signInThroughUi(page, owner);
    await page.goto('/materials/calculators');

    // 20 m² wall, 2 m² of openings, 40 × 20 cm blocks, 10 mm joint: 18 ÷ 0.0861 = 209.06… → 210.
    await page.getByRole('link', { name: 'فتح حاسبة عدد الطوب' }).click();
    await page.getByLabel(/مساحة الجدار/).fill('20');
    await page.getByLabel(/مساحة الفتحات/).fill('2');
    await page.getByLabel(/طول الطوبة/).fill('40');
    await page.getByLabel(/ارتفاع الطوبة/).fill('20');
    await page.getByLabel(/سمك العراميس/).fill('10');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('210 طوبات');
    await expect(page.getByRole('status')).toContainText('المساحة الصافية 18 م²');
    await expect(page.getByRole('status')).toContainText('41 × 21 سم');
    await expectNoSidewaysScroll(page);

    // Openings as large as the wall are refused.
    await page.getByLabel(/مساحة الفتحات/).fill('20');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    await expect(page.getByText('مساحة الفتحات أكبر من المساحة أو تساويها.')).toBeVisible();

    // Paint: 100 m², 2 coats, 12 m² per litre on the can, 4 L cans: 16.67 L, 5 cans (no openings typed).
    await page.getByRole('link', { name: 'العودة للحاسبات' }).click();
    await page.getByRole('link', { name: 'فتح حاسبة كمية الدهان' }).click();
    await page.getByLabel(/^المساحة/).fill('100');
    await page.getByLabel(/عدد الأوجه/).fill('2');
    await page.getByLabel(/تغطية اللتر/).fill('12');
    await page.getByLabel(/حجم العلبة/).fill('4');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('16.67 لتر');
    await expect(page.getByRole('status')).toContainText('5 علب ');

    // Cement and sand: a result in whole bags, and both stored coefficients marked unreviewed with their sources.
    await page.getByRole('link', { name: 'العودة للحاسبات' }).click();
    await page.getByRole('link', { name: 'فتح حاسبة الأسمنت والرمل للمونة' }).click();
    await page.getByLabel(/حجم المونة/).fill('1');
    await page.getByLabel(/جزء الأسمنت/).fill('1');
    await page.getByLabel(/جزء الرمل/).fill('4');
    await page.getByLabel(/وزن كيس الأسمنت/).fill('50');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('9 أكياس');
    await expect(page.getByRole('status')).toContainText('8.01 كيس بالضبط');
    const coefficients = page.getByRole('list', { name: 'المعاملات المستخدمة' }).getByRole('listitem');
    await expect(coefficients).toHaveCount(2);
    await expect(coefficients.filter({ hasText: 'غير مراجَع من مهندس' })).toHaveCount(2);
    await expect(coefficients.filter({ hasText: 'ASTM C270' })).toHaveCount(1);
    await expectNoSidewaysScroll(page);

    // The cement line sent to the quantity table keeps its «unreviewed» mark (live review of 1 Dec 2026).
    await expect(page.getByRole('link', { name: 'إضافة أسمنت إلى جدول الكميات' })).toContainText('9 أكياس');
    await page.getByRole('link', { name: 'إضافة أسمنت إلى جدول الكميات' }).click();
    await expect(page.getByLabel(/^المادة/)).toHaveValue('أسمنت');
    await expect(page.getByLabel(/الكمية المطلوبة/)).toHaveValue('9');
    await expect(page.getByLabel(/^المصدر/)).toHaveValue('حاسبة المونة: 1 م³ بخلطة 1:4، بمعاملات غير مراجَعة');
  });

  test('identical elements multiply the result, and a result opens «إضافة بند» pre-filled (1 Dec 2026)', async ({ page }) => {
    await signInThroughUi(page, owner);
    await page.goto('/materials/calculators/concrete');
    // 12 identical columns of 0.3 × 0.3 × 3 m → 3.24 m³.
    await page.getByLabel(/الطول/).fill('0.3');
    await page.getByLabel(/العرض/).fill('0.3');
    await page.getByLabel(/السمك/).fill('3');
    await page.getByLabel(/عدد العناصر المتشابهة/).fill('12');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('3.24 م³');
    await expect(page.getByRole('status')).toContainText('0.3 × 0.3 × 3 × 12');

    // Nothing is saved until the owner checks the line, adds the engineer's waste and presses save.
    await page.getByRole('link', { name: 'إضافة خرسانة إلى جدول الكميات' }).click();
    await expect(page.getByLabel(/^المادة/)).toHaveValue('خرسانة');
    await expect(page.getByLabel(/^الوحدة/)).toHaveValue('م³');
    await expect(page.getByLabel(/الكمية المطلوبة/)).toHaveValue('3.24');
    await expect(page.getByLabel(/^المصدر/)).toHaveValue('حاسبة الخرسانة: 0.3 × 0.3 × 3 × 12 م');
    await expect(page.getByLabel(/نسبة الهدر/)).toHaveValue('');
    await page.getByLabel(/نسبة الهدر/).fill('5');
    await page.getByRole('button', { name: 'حفظ البند' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'أُضيف البند' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'خرسانة' })).toBeVisible();
    await expectNoSidewaysScroll(page);

    // The finish area is not a material: no link.
    await page.goto('/materials/calculators/area?lengthM=4&widthM=3&elementCount=4');
    await expect(page.getByRole('status')).toContainText('48 م²');
    await expect(page.getByRole('navigation', { name: 'إلى جدول الكميات' })).toHaveCount(0);
  });

  test('different sizes in one calculation, openings on the area, and the rebar weight to the table (accuracy slice 2)', async ({ page }) => {
    await signInThroughUi(page, owner);

    // Concrete: 12 columns, then «إضافة عنصر بأبعاد مختلفة» keeps what was typed and adds a slab row; total 15.24 m³.
    await page.goto('/materials/calculators/concrete');
    await page.locator('#lengthM').fill('0.3');
    await page.locator('#widthM').fill('0.3');
    await page.locator('#thicknessM').fill('3');
    await page.locator('#elementCount').fill('12');
    await page.getByRole('button', { name: 'إضافة عنصر بأبعاد مختلفة' }).click();
    await expect(page.getByRole('status')).toHaveCount(0);
    await expect(page.locator('#lengthM')).toHaveValue('0.3');
    await page.locator('#lengthM_2').fill('10');
    await page.locator('#widthM_2').fill('8');
    await page.locator('#thicknessM_2').fill('0.15');
    await page.getByRole('button', { name: 'احسب', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('15.24 م³');
    await expect(page.getByRole('status')).toContainText('0.3 × 0.3 × 3 × 12 + 10 × 8 × 0.15');
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: 'حذف العنصر الأخير' }).click();
    await expect(page.locator('#lengthM_2')).toHaveCount(0);

    // Area: two walls minus openings = 22.5 m².
    await page.goto('/materials/calculators/area?rows=2&lengthM=4&widthM=3&lengthM_2=5&widthM_2=3&openingsM2=4.5');
    await expect(page.getByRole('status')).toContainText('22.5 م²');
    await expect(page.getByRole('status')).toContainText('(4 × 3 + 5 × 3) − 4.5');

    // Rebar: the weight in tons without waste goes to the table, with the typed waste in its own field.
    await page.goto('/materials/rebar?d=16&l=12&n=50&w=5');
    await page.getByRole('link', { name: 'إضافة حديد تسليح قطر 16 مم إلى جدول الكميات' }).click();
    await expect(page.getByLabel(/^المادة/)).toHaveValue('حديد تسليح قطر 16 مم');
    await expect(page.getByLabel(/^الوحدة/)).toHaveValue('طن');
    await expect(page.getByLabel(/الكمية المطلوبة/)).toHaveValue('0.948');
    await expect(page.getByLabel(/نسبة الهدر/)).toHaveValue('5');
    await expect(page.getByLabel(/^المصدر/)).toHaveValue('حاسبة الحديد: 50 × 12 م، بمعامل غير مراجَع');
  });

  test('the coefficient is read-only for users', async () => {
    const asOwner = await signedInClient(owner);
    const read = await asOwner.from('calc_coefficients').select('key, status');
    const changed = await asOwner.from('calc_coefficients').update({ value: 100 }).eq('key', 'rebar_kg_per_m_divisor').select('key');
    await asOwner.auth.signOut();
    expect((read.data ?? []).map((r) => `${r.key}:${r.status}`).sort()).toEqual([
      'cement_bulk_density_kg_m3:unreviewed',
      'mortar_dry_volume_factor:unreviewed',
      'rebar_kg_per_m_divisor:unreviewed',
    ]);
    expect(changed.data ?? []).toHaveLength(0);
  });
});
