import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi } from './helpers';

// The structural-change warning (engineering review §5.3; owner's decision of 1 Dec 2026). Shown, never blocking: when adding a floor
// in the setup wizard, on the pages of the first three phases, and on the extra-works form. Runs against staging at phone size.

const owner = newTestAccount();
const WARNING = 'تنبيه بشأن التعديلات الإنشائية';

test('the structural warning shows where structural elements may change, and nowhere else', async ({ page }) => {
  await signUpThroughUi(page, owner);

  // Setup: only when «إضافة طابق» is chosen.
  await expect(page.getByRole('note', { name: WARNING })).toHaveCount(0);
  await page.getByRole('radio', { name: 'إضافة طابق' }).check();
  await expect(page.getByRole('note', { name: WARNING })).toContainText('موافقة مكتوبة من المهندس الإنشائي المسؤول');
  await expectNoSidewaysScroll(page);
  await createFirstProjectThroughUi(page, `مشروع التنبيه ${owner.localPhone.slice(-4)}`);

  const db = await signedInClient(owner);
  const { data: phases } = await db.from('phases').select('id, position').order('position');
  await db.auth.signOut();

  // Phases 1 to 3 show it; phase 4 does not.
  for (const p of phases!) {
    await page.goto(`/phases/${p.id}`);
    await expect(page.getByRole('note', { name: WARNING })).toHaveCount(p.position <= 3 ? 1 : 0);
  }

  // Extra works and changes.
  await page.goto('/budget/extras/new');
  await expect(page.getByRole('note', { name: WARNING })).toBeVisible();
  await expectNoSidewaysScroll(page);
});
