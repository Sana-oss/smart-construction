import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signUpThroughUi, tripoliDate } from './helpers';

// The expenses report, deepened (FR-FIN-05; owner's decisions of 21 Nov 2026): a period between two dates (both included)
// in the report AND in the expenses list filter, and the report as a printed page and as a CSV file, with planned against
// actual for «كل الفترات» only. Runs against the staging project at phone size. No migration.

const owner = newTestAccount();
const stranger = newTestAccount();

/** A day of last month in Libya (always in the past, whatever day the test runs). */
function lastMonth(day: number): string {
  const [y, m] = tripoliDate(0).split('-').map(Number);
  const year = m === 1 ? y - 1 : y;
  const month = m === 1 ? 12 : m - 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

async function addExpense(page: Page, e: { title: string; amount: string; type: string; date?: string; noPhase?: boolean }) {
  await page.goto('/expenses/new');
  await page.getByLabel('اسم المصروف').fill(e.title);
  await page.getByLabel('المبلغ · د.ل').fill(e.amount);
  await page.getByLabel('نوع المصروف').selectOption({ label: e.type });
  if (e.noPhase) await page.getByLabel('المرحلة').selectOption({ label: 'غير مرتبط بمرحلة' });
  if (e.date) await page.getByLabel('التاريخ').fill(e.date);
  await page.getByRole('button', { name: 'حفظ المصروف' }).click();
  await expect(page.getByText('تم حفظ المصروف')).toBeVisible({ timeout: 30_000 });
}

const card = (page: Page) => page.locator('main').getByText(/^مجموع المصروفات · /).locator('..');

async function showPeriod(page: Page, from: string, to: string) {
  await page.getByLabel('الفترة', { exact: true }).selectOption({ label: 'فترة محددة' });
  await page.getByLabel('من تاريخ').fill(from);
  await page.getByLabel('إلى تاريخ').fill(to);
  await page.getByRole('button', { name: 'عرض التقرير' }).click();
}

/** The lines of a CSV body, without the UTF-8 mark and the empty last line. */
const csvLines = (body: string) => body.replace('﻿', '').split('\r\n').slice(0, -1);

test.describe.serial('the expenses report: two dates, print and CSV', () => {
  test('a period between two dates, both included; wrong dates are said, never silently all', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع تصدير ${owner.localPhone.slice(-4)}`);
    await addExpense(page, { title: 'حديد تسليح', amount: '12000', type: 'مواد' });
    await addExpense(page, { title: 'أجرة عمال الصبة', amount: '1800', type: 'عمالة', noPhase: true });
    await addExpense(page, { title: 'حديد ربط', amount: '300', type: 'مواد', date: lastMonth(15) });

    await page.goto('/expenses/report');
    await expectNoSidewaysScroll(page);

    // Exactly the 15th: the first and the last day are both inside.
    await showPeriod(page, lastMonth(15), lastMonth(15));
    await expect(page).toHaveURL(/period=custom&from=\d{4}-\d{2}-15&to=\d{4}-\d{2}-15/);
    await expect(card(page)).toContainText('من ');
    await expect(card(page)).toContainText('300');
    await expect(card(page)).toContainText('مصروف واحد');
    await expect(card(page)).not.toContainText('14,100');
    await expectNoSidewaysScroll(page);

    // The days around it are outside: from the 16th to the 20th there is nothing.
    await showPeriod(page, lastMonth(16), lastMonth(20));
    await expect(card(page)).toContainText('لا مصروفات');
    // The 10th to the 14th too (the day before).
    await showPeriod(page, lastMonth(10), lastMonth(14));
    await expect(card(page)).toContainText('لا مصروفات');
    // The 14th to the 15th takes it back (the end day is included).
    await showPeriod(page, lastMonth(14), lastMonth(15));
    await expect(card(page)).toContainText('300');

    // The end before the start: a message, and the report is plainly «كل الفترات» (14,100), not a wrong period.
    await showPeriod(page, lastMonth(20), lastMonth(10));
    await expect(page.getByRole('alert').filter({ hasText: 'تاريخ النهاية قبل تاريخ البداية' })).toBeVisible();
    await expect(card(page)).toContainText('كل الفترات');
    await expect(card(page)).toContainText('14,100');

    // One date only: the same.
    await page.goto(`/expenses/report?period=custom&from=${lastMonth(15)}`);
    await expect(page.getByRole('alert').filter({ hasText: 'اختر تاريخ البداية وتاريخ النهاية معًا' })).toBeVisible();
    await expect(card(page)).toContainText('14,100');

    // The same period in the expenses list filter (S13.2): the matching expense only, and wrong dates are said there too.
    await page.goto('/expenses/filter');
    await page.getByLabel('الفترة', { exact: true }).selectOption({ label: 'فترة محددة' });
    await page.getByLabel('من تاريخ').fill(lastMonth(15));
    await page.getByLabel('إلى تاريخ').fill(lastMonth(15));
    await page.getByRole('button', { name: /تطبيق/ }).click();
    await expect(page.getByText('حديد ربط')).toBeVisible();
    await expect(page.getByText('حديد تسليح')).toHaveCount(0);
    await page.goto(`/expenses?period=custom&from=${lastMonth(20)}&to=${lastMonth(10)}`);
    await expect(page.getByRole('alert').filter({ hasText: 'تاريخ النهاية قبل تاريخ البداية' })).toBeVisible();
    await expect(page.getByText('حديد تسليح')).toBeVisible(); // the list is for all periods, and says so
  });

  test('print: the controls and the bottom bar are left out, and the page prints dark on white', async ({ page }) => {
    await page.goto('/sign-in');
    await page.getByLabel('رقم الهاتف').fill(owner.localPhone);
    await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(owner.password);
    await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
    await page.goto(`/expenses/report?period=custom&from=${lastMonth(15)}&to=${lastMonth(15)}`);

    // On the screen: the print button, the CSV link and the bottom bar show; the print line does not.
    await expect(page.getByRole('button', { name: 'طباعة' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'تنزيل CSV' })).toBeVisible();
    await expect(page.locator('[data-bottom-nav]')).toBeVisible();
    await expect(page.getByText(/^الفترة: /)).toBeHidden();

    await page.emulateMedia({ media: 'print' });
    await expect(page.getByRole('button', { name: 'طباعة' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'تنزيل CSV' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'عرض التقرير' })).toBeHidden();
    await expect(page.locator('[data-bottom-nav]')).toBeHidden();
    await expect(page.getByText(/^الفترة: .*· طُبع في /)).toBeVisible();
    await expect(card(page)).toContainText('300'); // the report itself is still there
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
    await page.emulateMedia({ media: 'screen' });
  });

  test('CSV: the same numbers as the screen, planned against actual for all periods only, safe for a spreadsheet', async ({ page }) => {
    await page.goto('/sign-in');
    await page.getByLabel('رقم الهاتف').fill(owner.localPhone);
    await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(owner.password);
    await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));

    // «كل الفترات»: the link carries no period; the file has the plan columns, every expense, and a total row.
    await page.goto('/expenses/report');
    const all = await page.request.get((await page.getByRole('link', { name: 'تنزيل CSV' }).getAttribute('href'))!);
    expect(all.status()).toBe(200);
    expect(all.headers()['content-type']).toContain('text/csv');
    expect(all.headers()['content-disposition']).toMatch(/^attachment; filename="expenses-report-\d{4}-\d{2}-\d{2}\.csv"$/);
    const allBody = await all.text();
    expect(allBody.startsWith('﻿')).toBe(true);
    const a = csvLines(allBody);
    expect(a[0]).toBe('تقرير المصروفات');
    expect(a[1]).toBe('الفترة,كل الفترات');
    expect(a[3]).toBe('المرحلة,عدد المصروفات,المجموع,مواد,عمالة,خدمات,غير محدد,المخصص,المستخدم %,تجاوز المخصص بأكثر من 10%');
    expect(a).toContain('الهيكل الخرساني,2,12300.000,12300.000,0.000,0.000,0.000,,,');
    expect(a).toContain('مصروفات بلا مرحلة,1,1800.000,0.000,1800.000,0.000,0.000,,,');
    expect(a.at(-1)).toBe('الإجمالي,3,14100.000,12300.000,1800.000,0.000,0.000,,,');

    // The 15th only: no plan columns (an allocation covers the whole project), and the total is that expense.
    await page.goto(`/expenses/report?period=custom&from=${lastMonth(15)}&to=${lastMonth(15)}`);
    const one = await page.request.get((await page.getByRole('link', { name: 'تنزيل CSV' }).getAttribute('href'))!);
    expect(one.status()).toBe(200);
    const o = csvLines(await one.text());
    expect(o[3]).toBe('المرحلة,عدد المصروفات,المجموع,مواد,عمالة,خدمات,غير محدد');
    expect(o.at(-1)).toBe('الإجمالي,1,300.000,300.000,0.000,0.000,0.000');
    expect(o[1]).toMatch(/^الفترة,من .* إلى /);

    // Wrong dates in a hand-made address: refused, never a file that quietly holds all the periods.
    const bad = await page.request.get(`/expenses/report/export?period=custom&from=${lastMonth(20)}&to=${lastMonth(10)}`);
    expect(bad.status()).toBe(400);
    const missing = await page.request.get('/expenses/report/export?period=custom');
    expect(missing.status()).toBe(400);
  });

  test('without a session the file is not served; a stranger gets only their own project', async ({ page, playwright }) => {
    await page.goto('/sign-in');
    await page.getByLabel('رقم الهاتف').fill(owner.localPhone);
    await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(owner.password);
    await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
    // Without a session the file is not served.
    const anon = await playwright.request.newContext({ baseURL: page.url().split('/').slice(0, 3).join('/'), maxRedirects: 0 });
    const anonRes = await anon.get('/expenses/report/export');
    expect(anonRes.headers()['content-type'] ?? '').not.toContain('text/csv');
    await anon.dispose();

    // A stranger's file holds none of the owner's data (a new session: the owner signs out).
    await page.context().clearCookies();
    await signUpThroughUi(page, stranger);
    await createFirstProjectThroughUi(page, `مشروع غريب ${stranger.localPhone.slice(-4)}`);
    const theirs = await page.request.get('/expenses/report/export');
    expect(theirs.status()).toBe(200);
    const body = await theirs.text();
    expect(body).not.toContain('حديد');
    expect(body).not.toContain('14100');
    expect(csvLines(body).at(-1)).toMatch(/^الإجمالي,0,0\.000,/);
  });
});
