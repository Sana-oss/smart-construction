import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi } from './helpers';

// A trade pack's estimate and contract (3.22 slice 2; design S29.2; migration 0050; owner's decisions of 1 Dec 2026). Runs against
// staging at phone size and needs 0050. The estimate is money for those who may see money; it is not a budget line.

const owner = newTestAccount();
const CONTRACT = 'عقد السباكة';

test('the owner records a pack estimate and links one of the project contracts', async ({ page }) => {
  await signUpThroughUi(page, owner);
  await createFirstProjectThroughUi(page, `مشروع ميزانية الحزم ${owner.localPhone.slice(-4)}`);

  await page.goto('/contracts/new');
  await page.getByLabel('عنوان العقد').fill(CONTRACT);
  await page.getByLabel('المقاول').fill('سبّاك الاختبار');
  await page.getByLabel('قيمة العقد · د.ل').fill('20,000');
  await page.getByRole('button', { name: 'حفظ العقد' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'حُفظ العقد' })).toBeVisible();

  const db = await signedInClient(owner);
  const { data: phases } = await db.from('phases').select('id, position').order('position');
  await db.auth.signOut();
  const phaseId = phases!.find((p) => p.position === 3)!.id;

  await page.goto(`/trades/plumbing?phase=${phaseId}`);
  const plan = page.getByRole('list', { name: 'الميزانية والعقد' });
  await expect(plan).toContainText('لم تُحدَّد');
  await expect(page.getByText(/لا تُضاف إلى ميزانية المشروع/)).toBeVisible();

  // Words are refused; the typed values stay.
  await page.getByLabel('الميزانية التقديرية · د.ل').fill('كثير');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByText('اكتب مبلغًا، مثل 15000')).toBeVisible();

  await page.getByLabel('الميزانية التقديرية · د.ل').fill('15,000');
  await page.getByLabel('عقد الحزمة').selectOption({ label: CONTRACT });
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'حُفظت الميزانية والعقد.' })).toBeVisible();
  await expect(plan).toContainText('15,000');
  await expect(plan).toContainText(CONTRACT);
  await expect(plan.getByRole('link', { name: 'فتح العقد' })).toBeVisible();
  await expectNoSidewaysScroll(page);

  // The packs list shows the estimate.
  await page.goto(`/trades?phase=${phaseId}`);
  await expect(page.getByRole('navigation', { name: 'حزم التشطيب' }).getByRole('link').first()).toContainText('تقديرية 15,000 د.ل');
  // On one line, never «د.ل» alone under the number.
  await expect(page.getByText('تقديرية 15,000 د.ل', { exact: true })).toHaveCSS('white-space', 'nowrap');
});
