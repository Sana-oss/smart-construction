import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, navTab, newTestAccount, signInThroughUi, signUpThroughUi } from './helpers';

// The guided tour «جولة في التطبيق» (phase B of docs/ai_agent_audit.md; owner's decision of 2 Dec 2026: no library). It opens only from
// «المزيد» (or the assistant) with /?tour=1, highlights the home screen's parts and the bottom navigation one at a time, writes nothing,
// and ends with «إنهاء الجولة» or Escape, dropping ?tour=1. The flag 'tour' has no row on staging, so it is on.

const owner = newTestAccount();

test.describe.serial('guided tour', () => {
  test('the home screen opens without the tour; «المزيد» starts it, and the owner walks it to the end', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع الجولة ${owner.localPhone.slice(-4)}`);
    // Never by itself.
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await navTab(page, 'المزيد').click();
    await page.getByRole('link').filter({ hasText: 'جولة في التطبيق' }).click();
    await expect(page).toHaveURL(/\/\?tour=1$/);

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'ملخص مشروعك' })).toBeVisible();
    // The owner may write money: every step is there, the quick expense and «المصروفات» included.
    await expect(dialog.getByText('1 من 8')).toBeVisible();
    await expectNoSidewaysScroll(page);

    await dialog.getByRole('button', { name: 'التالي' }).click();
    await expect(dialog.getByRole('heading', { name: 'كل شيء في سطر' })).toBeVisible();
    await dialog.getByRole('button', { name: 'السابق' }).click();
    await expect(dialog.getByRole('heading', { name: 'ملخص مشروعك' })).toBeVisible();

    for (let i = 0; i < 7; i += 1) await dialog.getByRole('button', { name: 'التالي' }).click();
    await expect(dialog.getByRole('heading', { name: 'المزيد' })).toBeVisible();
    await expect(dialog.getByText('8 من 8')).toBeVisible();
    await dialog.getByRole('button', { name: 'إنهاء الجولة' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test('Escape ends the tour', async ({ page }) => {
    // A fresh browser: sign in again (the account and project come from the first test).
    await signInThroughUi(page, owner);
    await page.goto('/?tour=1');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
