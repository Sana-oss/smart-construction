import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, tripoliDate } from './helpers';

// Voice fill-in of the quick expense (owner's decisions of 27 Nov 2026). The browser's speech recognition is replaced by a stand-in
// that «hears» a fixed sentence (a test cannot speak); everything after it is real: the Server Action, the model chain or, with no
// model configured (as here), the local reader, the checks, the form filled for untouched fields only, and the owner saving.
// Needs no migration; the flag 'voice' has no row on staging, so it is on.

const owner = newTestAccount();
const SAID = 'اشتريت حديد بأربع آلاف وخمسمية من مورد الأمل اليوم';

test.describe.serial('voice fill-in of the quick expense', () => {
  test('the owner speaks: untouched fields are filled and marked, what was typed stays, nothing is saved until «حفظ»', async ({ page }) => {
    await page.addInitScript((said) => {
      // A stand-in for the Web Speech API: on start it «hears» the sentence, then ends, as the real one does.
      class FakeRecognition {
        lang = '';
        interimResults = false;
        maxAlternatives = 1;
        continuous = false;
        onresult: ((e: unknown) => void) | null = null;
        onerror: ((e: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        start() {
          setTimeout(() => {
            this.onresult?.({ results: { 0: { 0: { transcript: said } }, length: 1 } });
            this.onend?.();
          }, 50);
        }
        stop() {}
      }
      // Both names: recent Chromium has the unprefixed one too, and the app prefers it.
      const w = window as unknown as { SpeechRecognition: unknown; webkitSpeechRecognition: unknown };
      w.SpeechRecognition = FakeRecognition;
      w.webkitSpeechRecognition = FakeRecognition;
    }, SAID);

    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع الصوت ${owner.localPhone.slice(-4)}`);
    await page.goto('/expenses/new');
    await expect(page.getByText(/يُرسل ما تقوله إلى خدمة ذكاء اصطناعي خارجية/)).toBeVisible();

    // The owner typed the amount first: the voice must not change it.
    await page.getByLabel('المبلغ · د.ل').fill('999');
    await page.getByRole('button', { name: 'قل المصروف' }).click();

    const note = page.getByRole('status').filter({ hasText: 'سمعت:' });
    await expect(note).toContainText(`سمعت: «${SAID}»`, { timeout: 30_000 });
    await expect(note).toContainText('ملأتُ:');
    await expect(note).toContainText('اسم المصروف');
    await expect(note).not.toContainText('المبلغ،');
    await expect(page.getByLabel('اسم المصروف')).toHaveValue('حديد');
    await expect(page.getByLabel('المبلغ · د.ل')).toHaveValue('999');
    await expect(page.getByLabel('نوع المصروف')).toHaveValue('materials');
    await expect(page.getByLabel(/المورد أو المستفيد/)).toHaveValue('مورد الأمل');
    await expectNoSidewaysScroll(page);

    // Nothing was saved by the voice.
    const db = await signedInClient(owner);
    expect((await db.from('expenses').select('id')).data).toHaveLength(0);

    // The owner saves: exactly what the form shows.
    await page.getByRole('button', { name: 'حفظ المصروف' }).click();
    await expect(page.getByText('تم حفظ المصروف')).toBeVisible();
    const { data } = await db.from('expenses').select('title, amount_lyd, expense_type, payee, paid_on');
    expect(data).toHaveLength(1);
    expect([data![0].title, Number(data![0].amount_lyd), data![0].expense_type, data![0].payee, data![0].paid_on]).toEqual([
      'حديد', 999, 'materials', 'مورد الأمل', tripoliDate(0),
    ]);
  });
});
