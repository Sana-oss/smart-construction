import { expect, test } from '@playwright/test';
import {
  createFirstProjectThroughUi,
  expectNoSidewaysScroll,
  navTab,
  newTestAccount,
  signedInClient,
  signInThroughUi,
  signUpThroughUi,
  type TestAccount,
} from './helpers';
import { TOUR_SEEN_KEY } from './vercel-share.setup';

// The guided tour «جولة في التطبيق» (phase B of docs/ai_agent_audit.md; owner's decisions of 2 Dec 2026: no library, and «الجمع بينهما»).
// It opens by itself once for a new user: the owner right after the first project (/?welcome=1), a member (who never sees the wizard)
// the first time the home screen opens on a device. Anyone opens it again from «المزيد» (or the assistant) with /?tour=1. It writes
// nothing on the server and ends with «إنهاء الجولة», «تخطَّ الجولة» or Escape, dropping the address's ?tour=1 / ?welcome=1.
// Every test browser starts with the tour marked seen (vercel-share.setup.ts); the member test removes the mark.
// The flag 'tour' has no row on staging, so it is on.

const owner = newTestAccount();
const engineer = newTestAccount();
const loginOf = (a: TestAccount) => `${a.e164Phone.slice(1)}@phone.rakeeza.invalid`;

test.describe.serial('guided tour', () => {
  test('the first project opens the tour once; «المزيد» starts it again, and the owner walks it to the end', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع الجولة ${owner.localPhone.slice(-4)}`, { keepTour: true });

    // By itself, right after the wizard.
    await expect(page).toHaveURL(/\/\?welcome=1$/);
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'ملخص مشروعك' })).toBeVisible();
    await dialog.getByRole('button', { name: 'تخطَّ الجولة' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
    // Not again for the owner.
    await page.reload();
    await expect(page.getByRole('heading', { name: 'لوحة المشروع' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await navTab(page, 'المزيد').click();
    await page.getByRole('link').filter({ hasText: 'جولة في التطبيق' }).click();
    await expect(page).toHaveURL(/\/\?tour=1$/);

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

  test('a member (engineer, money off) gets the tour once on a new device, without the money steps', async ({ page }) => {
    await signUpThroughUi(page, engineer);
    const db = await signedInClient(owner);
    const projectId = (await db.from('projects').select('id').eq('name', `مشروع الجولة ${owner.localPhone.slice(-4)}`)).data![0]!.id as string;
    expect((await db.rpc('add_project_member', { p_project_id: projectId, p_login_email: loginOf(engineer), p_role: 'engineer', p_can_see_money: false })).error).toBeNull();

    // A new device: no "seen" mark.
    await page.evaluate((key) => window.localStorage.removeItem(key), TOUR_SEEN_KEY);
    await page.goto('/');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'ملخص مشروعك' })).toBeVisible();
    // No quick expense and no «المصروفات» tab for a member without money (D11): six steps.
    await expect(dialog.getByText('1 من 6')).toBeVisible();
    await dialog.getByRole('button', { name: 'تخطَّ الجولة' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Seen on this device: not again.
    await page.reload();
    await expect(page.getByText('دورك: مهندس')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
