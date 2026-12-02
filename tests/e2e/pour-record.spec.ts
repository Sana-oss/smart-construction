import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signUpThroughUi, tripoliDate } from './helpers';

// The pour record of the engineering review §5.2 (migration 0049; owner's decisions of 1 Dec 2026). Runs against staging at phone
// size and needs 0049. Element type, design grade (typed, no default) and the inspection on the form; the test results and the
// inspection updated later on the pour page; photos stay in the phase photos.

const owner = newTestAccount();

test('a pour records its element type, design grade and inspection, and its results later', async ({ page }) => {
  await signUpThroughUi(page, owner);
  await createFirstProjectThroughUi(page, `مشروع الصبات ${owner.localPhone.slice(-4)}`);

  await page.goto('/concrete/new');
  await expect(page.getByText(/لا يفترض النظام درجة/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'فتح صور الموقع' })).toBeVisible();
  await page.getByLabel(/عنصر الصب/).fill('أعمدة الدور الأرضي');
  await page.getByLabel(/نوع العنصر/).selectOption({ label: 'عمود' });
  await page.getByLabel(/درجة الخرسانة المطلوبة/).fill('كما في المخططات');
  await page.getByLabel(/تاريخ الصب/).fill(tripoliDate(-2));
  await page.getByLabel(/^المورد/).fill('مورد الاختبار');
  await page.getByLabel(/الكمية الفعلية/).fill('12');
  await page.getByLabel(/اسم المهندس الذي عاين/).fill('م. المعاين');
  // An inspection date in the future is refused, and what was typed is kept.
  await page.getByLabel(/تاريخ اعتماد المعاينة/).fill(tripoliDate(1));
  await page.getByRole('button', { name: 'حفظ السجل' }).click();
  await expect(page.getByText('تاريخ المعاينة لا يكون بعد اليوم.')).toBeVisible();
  await expect(page.getByLabel(/اسم المهندس الذي عاين/)).toHaveValue('م. المعاين');
  await page.getByLabel(/تاريخ اعتماد المعاينة/).fill(tripoliDate(-3));
  await page.getByRole('button', { name: 'حفظ السجل' }).click();

  await expect(page.getByRole('status').filter({ hasText: 'حُفظت الصبة.' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'نوع العنصر' })).toContainText('عمود');
  await expect(page.getByRole('listitem').filter({ hasText: 'الدرجة المطلوبة حسب التصميم' })).toContainText('كما في المخططات');
  const followUp = page.getByRole('list', { name: 'تحديث النتائج والمعاينة' });
  await expect(followUp.getByRole('listitem').filter({ hasText: 'المعاينة' })).toContainText('م. المعاين');
  await expect(followUp.getByRole('listitem').filter({ hasText: 'نتائج الاختبارات' })).toContainText('لم تُسجَّل بعد');
  await expectNoSidewaysScroll(page);

  // Days later: the lab's results.
  await page.getByRole('link', { name: 'تحديث النتائج والمعاينة' }).click();
  await expect(page.getByLabel(/اسم المهندس الذي عاين/)).toHaveValue('م. المعاين');
  await page.getByLabel(/نتائج الاختبارات المطلوبة/).fill('نتيجة المختبر كما وصلت');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'حُدّثت النتائج والمعاينة.' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'تحديث النتائج والمعاينة' })).toContainText('نتيجة المختبر كما وصلت');
});
