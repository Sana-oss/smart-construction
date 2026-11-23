import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, newTestAccount, phoneReceiptJpeg, removeProjectFiles, signedInClient, signUpThroughUi, tripoliDate } from './helpers';

// Quick expense with no signal (3.20, slice 1; FR-FIN-02, NFR-REL-01; design S33.1; owner's decisions of 23 Nov 2026). Runs against
// the staging project at phone size, with the feature flag 'offline' on there. No migration. The browser is switched offline with
// Playwright (context.setOffline): the page opens from the phone, the expense waits on it, and it is sent once when the signal returns.
// Needs a PRODUCTION build (E2E_BASE_URL, e.g. `next build && next start`, or the Vercel site): under `next dev` a page served from
// the phone never starts, because the development runtime waits for its live-reload connection. Skipped with the dev server.

const owner = newTestAccount();
const projectName = `مشروع بلا اتصال ${owner.localPhone.slice(-4)}`;
const title = `حديد بلا اتصال ${owner.localPhone.slice(-4)}`;

/** Waits until the service worker controls the page and the quick-expense and sync pages are kept on the phone. */
async function waitUntilKeptOnPhone(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const c = await caches.open('rk-pages-v1');
          return !!(await c.match('/expenses/new')) && !!(await c.match('/sync')) && !!navigator.serviceWorker.controller;
        }),
      { timeout: 30_000 },
    )
    .toBe(true);
}

/** Puts one waiting expense on the phone, as the form would (for the refused and duplicate cases). */
async function putOnPhone(page: Page, entry: Record<string, unknown>) {
  await page.evaluate(
    (e) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('rakeeza-offline', 2);
        req.onsuccess = () => {
          const tx = req.result.transaction('expense_queue', 'readwrite');
          tx.objectStore('expense_queue').put(e);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
    entry,
  );
}

test.describe.serial('quick expense with no signal (3.20)', () => {
  test.afterAll(async () => {
    await removeProjectFiles(owner).catch(() => 0);
  });
  test.skip(!process.env.E2E_BASE_URL, 'needs a production build (E2E_BASE_URL): the dev server cannot run a page with no signal');
  test('the page opens with no signal, the expense waits on the phone, sign-out warns, and it is sent once when the signal returns', async ({ page, context }) => {
    test.setTimeout(300_000); // one long journey: sign-up, offline, back online, two more sends
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, projectName);
    await page.goto('/expenses/new');
    await waitUntilKeptOnPhone(page);

    // A second tab, opened while there is a signal, to try signing out later.
    const more = await context.newPage();
    await more.goto('/more');
    await expect(more.getByRole('link', { name: /حالة المزامنة/ })).toBeVisible();

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'مصروف سريع' })).toBeVisible();
    await page.getByLabel('اسم المصروف').fill(title);
    await page.getByLabel('المبلغ · د.ل').fill('1,250.5');
    await page.getByLabel('نوع المصروف').selectOption({ label: 'مواد' });
    await page.getByRole('button', { name: 'حفظ المصروف' }).click();
    await expect(page.getByRole('heading', { name: 'حُفظ على الجهاز' })).toBeVisible();
    await expect(page.getByText('سيُرسل المصروف تلقائيًا عند عودة الاتصال')).toBeVisible();

    // S33.1, still with no signal
    await page.getByRole('link', { name: 'حالة المزامنة' }).click();
    await expect(page.getByRole('heading', { name: 'حالة المزامنة' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('بانتظار الاتصال');
    await expect(page.getByRole('status')).toContainText('تغيير واحد');
    const row = page.getByRole('listitem').filter({ hasText: title });
    await expect(row).toContainText('معلق');
    await expect(row).toContainText('محفوظ على الجهاز');

    // Signing out with an expense waiting asks first; declining keeps the user signed in.
    let asked = '';
    more.once('dialog', (d) => {
      asked = d.message();
      void d.dismiss();
    });
    await more.getByRole('button', { name: 'تسجيل الخروج' }).click();
    await expect.poll(() => asked).toContain('مصروف واحد محفوظ على هذا الجهاز');
    await expect(more).toHaveURL(/\/more$/);

    // The signal returns: the expense is sent once, by itself.
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByText('لا مصروفات محفوظة على هذا الجهاز')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('status')).toContainText('آخر مزامنة ناجحة');
    const db = await signedInClient(owner);
    const { data } = await db.from('expenses').select('title, amount_lyd, paid_on, client_op_id').eq('title', title);
    expect(data).toHaveLength(1);
    expect([Number(data![0].amount_lyd), data![0].paid_on]).toEqual([1250.5, tripoliDate(0)]);

    // Sent again (same client_op_id): removed from the phone, and still one expense (NFR-REL-01).
    const { data: me } = await db.auth.getUser();
    const projectId = (await db.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    const base = { userId: me.user!.id, projectId, savedAt: new Date().toISOString(), status: 'waiting', reason: null, attempts: 0, hasReceipt: false };
    const values = { title, amount: '1250.5', expenseType: 'materials', phaseId: '', payee: '', paidOn: tripoliDate(0), currency: '', originalAmount: '', rate: '' };
    await putOnPhone(page, { ...base, clientOpId: data![0].client_op_id, values });
    await page.reload(); // opening the app sends what waits
    await expect(page.getByText('لا مصروفات محفوظة على هذا الجهاز')).toBeVisible({ timeout: 30_000 });
    expect((await db.from('expenses').select('id').eq('title', title)).data).toHaveLength(1);

    // Refused by the server (a phase that is not this project's): kept, marked refused with the reason, then deleted by the owner.
    await putOnPhone(page, { ...base, clientOpId: crypto.randomUUID(), values: { ...values, title: 'مصروف مرحلة غريبة', phaseId: crypto.randomUUID() } });
    await page.reload();
    const refused = page.getByRole('listitem').filter({ hasText: 'مصروف مرحلة غريبة' });
    await expect(refused).toContainText('مرفوض', { timeout: 30_000 });
    await expect(refused).toContainText('المرحلة المختارة لم تعد في هذا المشروع.');
    await expect(page.getByText('مصروف واحد رفضه الخادم')).toBeVisible(); // the «تعارضات البيانات» row
    page.once('dialog', (d) => void d.accept());
    await refused.getByRole('button', { name: 'حذف مصروف مرحلة غريبة' }).click();
    await expect(page.getByText('لا مصروفات محفوظة على هذا الجهاز')).toBeVisible();
    expect((await db.from('expenses').select('id').eq('title', 'مصروف مرحلة غريبة')).data).toHaveLength(0);

    // Slice 2: a receipt photo with no signal waits on the phone with its expense, and both are sent together.
    await page.goto('/expenses/new');
    const photo = await phoneReceiptJpeg(page);
    await context.setOffline(true);
    await page.reload();
    await page.getByLabel('اسم المصروف').fill('إسمنت بفاتورة بلا اتصال');
    await page.getByLabel('المبلغ · د.ل').fill('640');
    await page.getByLabel('نوع المصروف').selectOption({ label: 'مواد' });
    await page.locator('input[type="file"]').setInputFiles({ name: 'receipt.jpg', mimeType: 'image/jpeg', buffer: photo });
    await expect(page.getByText('تغيير الصورة')).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: 'حفظ المصروف' }).click();
    await expect(page.getByRole('heading', { name: 'حُفظ على الجهاز' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('مع صورة الفاتورة');
    await page.getByRole('link', { name: 'حالة المزامنة' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'إسمنت بفاتورة بلا اتصال' })).toContainText('مع صورة الفاتورة');
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByText('لا مصروفات محفوظة على هذا الجهاز')).toBeVisible({ timeout: 30_000 });
    const withPhoto = (await db.from('expenses').select('receipt_path').eq('title', 'إسمنت بفاتورة بلا اتصال')).data!;
    expect(withPhoto).toHaveLength(1);
    expect(withPhoto[0].receipt_path).toMatch(new RegExp(`^${projectId}/receipts/[0-9a-f-]+\\.jpg$`));
    const file = await db.storage.from('project-files').download(withPhoto[0].receipt_path as string);
    expect(file.error).toBeNull();
    expect(file.data!.size).toBeGreaterThan(1000);
  });
});
