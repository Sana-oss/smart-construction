import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, tripoliDate } from './helpers';

// The project's design references (engineering review §5.4; migration 0048). Runs against staging at phone size and needs 0048.
// The owner types them from the drawings; nothing is suggested; a revision date in the future is refused.

const owner = newTestAccount();

test('the owner records the design references from the drawings, and every field is optional', async ({ page }) => {
  await signUpThroughUi(page, owner);
  await createFirstProjectThroughUi(page, `مشروع التصميم ${owner.localPhone.slice(-4)}`);

  await page.goto('/more');
  await page.getByRole('link', { name: /بيانات التصميم والمخططات/ }).click();
  await expect(page.getByText('لم تُسجَّل بيانات التصميم بعد.')).toBeVisible();
  await page.getByRole('link', { name: 'تعديل البيانات' }).click();
  await expect(page.getByText(/لا يفترض النظام أن أي كود دولي هو الكود الليبي الرسمي/)).toBeVisible();

  // A future revision date is refused and what was typed is kept.
  await page.getByLabel('الكود أو المواصفة المعتمدة في التصميم').fill('كود مذكور في المخططات');
  await page.getByLabel('اسم المهندس المصمم').fill('م. مصمم الاختبار');
  await page.getByLabel('تاريخ آخر مراجعة للمخططات').fill(tripoliDate(3));
  await page.getByRole('button', { name: 'حفظ البيانات' }).click();
  await expect(page.getByText('التاريخ في المستقبل. اكتب تاريخ آخر مراجعة تمت.')).toBeVisible();
  await expect(page.getByLabel('اسم المهندس المصمم')).toHaveValue('م. مصمم الاختبار');

  await page.getByLabel('تاريخ آخر مراجعة للمخططات').fill(tripoliDate(-10));
  await page.getByRole('button', { name: 'حفظ البيانات' }).click();
  await expect(page.getByRole('status')).toContainText('حُفظت بيانات التصميم.');
  const list = page.getByRole('definition');
  await expect(page.getByText('كود مذكور في المخططات')).toBeVisible();
  await expect(page.getByText('م. مصمم الاختبار')).toBeVisible();
  await expect(list.filter({ hasText: '—' })).toHaveCount(3);
  await expectNoSidewaysScroll(page);

  const db = await signedInClient(owner);
  const { data } = await db.from('project_design_refs').select('design_code, design_office');
  await db.auth.signOut();
  expect(data).toEqual([{ design_code: 'كود مذكور في المخططات', design_office: null }]);
});
