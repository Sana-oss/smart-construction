import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, navTab, newTestAccount, signedInClient, signInThroughUi, signUpThroughUi } from './helpers';

// 3.6 knowledge base and assistant (FR-KNW-02, FR-KNW-03, FR-KNW-05; migrations 0042, 0043; owner's decisions of 28 Nov 2026).
// Real all the way: the phase guide reads kb_entries (none approved on staging, so it says so), and the assistant's Server Action
// composes the facts sheet and asks the model chain. With no model configured (a local build), no model answers and the screen shows
// the facts plainly; with models (the deployed site) an answer may come. Either way the question is logged for its asker only.
// The flag 'assistant' has no row on staging, so it is on.

const owner = newTestAccount();

test.describe.serial('knowledge base and assistant', () => {
  test('the phase guide says plainly that nothing is approved yet', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع المساعد ${owner.localPhone.slice(-4)}`);
    await navTab(page, 'المراحل').click();
    await page.getByRole('link').filter({ hasText: 'الأساسات' }).first().click();
    await page.getByRole('link').filter({ hasText: 'دليل المرحلة' }).click();
    await expect(page.getByRole('heading', { name: 'دليل المرحلة' })).toBeVisible();
    await expect(page.getByText('لا توجد معلومة معتمدة لهذه المرحلة بعد')).toBeVisible();
    await expect(page.getByText('هذه المعلومات للتوضيح، ولا تحل محل المهندس المسؤول.')).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test('the owner asks the assistant; the answer or the facts sheet is shown, and the question is logged', async ({ page }) => {
    // Each test starts with a fresh browser: sign in again (the account and project come from the first test).
    await signInThroughUi(page, owner);
    await navTab(page, 'المزيد').click();
    await page.getByRole('link').filter({ hasText: 'المساعد' }).click();
    await expect(page.getByRole('heading', { name: 'مساعد ركيزة' })).toBeVisible();
    await expect(page.getByText(/إلى خدمة ذكاء اصطناعي خارجية/)).toBeVisible();

    // An empty question is refused before any model is asked.
    await page.getByRole('button', { name: 'اسأل' }).click();
    // (by its text: Next's route announcer is a role=alert element too)
    await expect(page.getByRole('alert').filter({ hasText: 'اكتب سؤالك أولًا.' })).toBeVisible();

    // A quick question fills the field (S32.1 «Quick links»).
    await page.getByRole('button', { name: 'كم صرفنا على المشروع؟' }).click();
    await expect(page.getByLabel('اكتب سؤالك')).toHaveValue('كم صرفنا على المشروع؟');
    await page.getByRole('button', { name: 'اسأل' }).click();

    await expect(page.getByRole('heading', { name: 'محادثة المساعد' })).toBeVisible({ timeout: 40_000 });
    await expect(page.getByText('كم صرفنا على المشروع؟')).toBeVisible();
    await expect(page.getByText('بيانات المشروع المسجلة في التطبيق')).toBeVisible();
    const unavailable = page.getByText(/المساعد غير متاح مؤقتًا|بلغت حد الأسئلة/);
    if (await unavailable.isVisible()) {
      // No model: the facts sheet itself, with the money totals the owner may see.
      await expect(page.getByText(/الميزانية الكلية:/)).toBeVisible();
      await expect(page.getByText(/المصروف الكلي:/)).toBeVisible();
    }
    await expectNoSidewaysScroll(page);

    const db = await signedInClient(owner);
    const { data } = await db.from('assistant_logs').select('question, outcome');
    expect(data).toHaveLength(1);
    expect(data?.[0].question).toBe('كم صرفنا على المشروع؟');

    // «طرح سؤال آخر» goes back to an empty question.
    await page.getByRole('button', { name: 'طرح سؤال آخر' }).click();
    await expect(page.getByLabel('اكتب سؤالك')).toHaveValue('');
  });
});
