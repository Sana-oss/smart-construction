import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi } from './helpers';

// Several projects per owner («مشاريعي», S08.1, FR-ID-05; owner's decision D11 of 21 Nov 2026). Runs against the staging project at
// phone size and needs migration 0034 there. The owner opens, adds, archives and restores projects; at most five are active; a
// new sign-in starts from the list when there are several; a stranger sees none of them.

const owner = newTestAccount();
const stranger = newTestAccount();
const nameA = `مشروع أ ${owner.localPhone.slice(-4)}`;
const nameB = `مشروع ب ${owner.localPhone.slice(-4)}`;

const row = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name });

async function signIn(page: Page, who = owner) {
  await page.goto('/sign-in');
  await page.getByLabel('رقم الهاتف').fill(who.localPhone);
  await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
}

const newProject = (n: number) => ({
  p_name: `سريع ${n}`,
  p_city: 'طرابلس',
  p_project_type: 'new',
  p_building_area_m2: 100,
  p_total_budget_lyd: 1000,
  p_available_now_lyd: 0,
  p_spent_before_lyd: 0,
  p_contingency_pct: 10,
  p_phases: [{ position: 1, name: 'x', status: 'in_progress' }],
  p_over_budget_confirmed: false,
});

test.describe.serial('several projects', () => {
  test('the first project is the open one; a second is added from «مشاريعي» and becomes the open one', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, nameA);

    await page.goto('/projects');
    await expectNoSidewaysScroll(page);
    await expect(page.getByRole('heading', { name: 'مشاريعي' })).toBeVisible();
    await expect(row(page, nameA)).toContainText('المفتوح الآن');

    await page.getByRole('link', { name: 'إضافة مشروع جديد' }).click();
    await expect(page).toHaveURL(/\/setup\/project/);
    await createFirstProjectThroughUi(page, nameB);

    await page.goto('/projects');
    await expect(row(page, nameB)).toContainText('المفتوح الآن');
    await expect(row(page, nameA)).toContainText('نشط');
    await expect(row(page, nameA)).not.toContainText('المفتوح الآن');
  });

  test('opening a project makes it the open one, and the choice is kept', async ({ page }) => {
    await signIn(page);
    await expect(page).toHaveURL(/\/projects/); // two projects and a new session: the list first
    await page.getByRole('button', { name: `فتح مشروع ${nameA}` }).click();
    await expect(page.getByRole('heading', { name: 'لوحة المشروع' })).toBeVisible();
    await page.goto('/projects');
    await expect(row(page, nameA)).toContainText('المفتوح الآن');
    await expect(row(page, nameB)).not.toContainText('المفتوح الآن');
    // the choice survives another page and a reload
    await page.goto('/phases');
    await page.reload();
    await page.goto('/projects');
    await expect(row(page, nameA)).toContainText('المفتوح الآن');
  });

  test('archive (after a confirmation) and restore; an archived project is not opened', async ({ page }) => {
    await signIn(page);
    await page.getByRole('button', { name: `فتح مشروع ${nameA}` }).click();
    await expect(page.getByRole('heading', { name: 'لوحة المشروع' })).toBeVisible();
    await page.goto('/projects');

    page.once('dialog', (d) => void d.dismiss());
    await page.getByRole('button', { name: `أرشفة مشروع ${nameB}` }).click();
    await expect(row(page, nameB)).toContainText('نشط'); // declined: nothing changed

    page.once('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: `أرشفة مشروع ${nameB}` }).click();
    await expect(page.getByRole('status')).toContainText('تمت الأرشفة');
    await expect(row(page, nameB)).toContainText('مؤرشف');
    await expect(page.getByRole('button', { name: `فتح مشروع ${nameB}` })).toHaveCount(0);

    await page.getByRole('button', { name: `استعادة مشروع ${nameB}` }).click();
    await expect(page.getByRole('status')).toContainText('تمت الاستعادة');
    await expect(row(page, nameB)).toContainText('نشط');
  });

  test('five active at most: the add button goes, the wizard sends back, a restore is refused until one is archived', async ({ page }) => {
    const db = await signedInClient(owner);
    for (const n of [3, 4, 5]) {
      const { error } = await db.rpc('create_first_project', newProject(n));
      expect(error).toBeNull();
    }
    // the sixth, straight at the database: refused
    const sixth = await db.rpc('create_first_project', newProject(6));
    expect(sixth.error?.code).toBe('54000');

    await signIn(page);
    await page.goto('/projects');
    await expect(page.getByRole('link', { name: 'إضافة مشروع جديد' })).toHaveCount(0);
    await expect(page.getByText('وصلت الحد الأقصى: خمسة مشاريع نشطة')).toBeVisible();
    await page.goto('/setup/project');
    await expect(page).toHaveURL(/\/projects/);

    // archive one, add one by the database, then restoring the archived one is refused with its own message
    page.once('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: `أرشفة مشروع ${nameB}` }).click();
    await expect(row(page, nameB)).toContainText('مؤرشف');
    expect((await db.rpc('create_first_project', newProject(7))).error).toBeNull();
    await page.goto('/projects');
    await page.getByRole('button', { name: `استعادة مشروع ${nameB}` }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'لا يمكن الاستعادة' })).toContainText('لديك خمسة مشاريع نشطة');
    await expect(row(page, nameB)).toContainText('مؤرشف');
  });

  test('signing out forgets the choice; a stranger sees none of these projects and cannot archive them', async ({ page, context }) => {
    await signIn(page);
    await page.getByRole('button', { name: `فتح مشروع ${nameA}` }).click();
    await expect(page.getByRole('heading', { name: 'لوحة المشروع' })).toBeVisible();
    await page.goto('/more');
    await page.getByRole('button', { name: 'تسجيل الخروج' }).click();
    await expect(page).toHaveURL(/\/sign-in/);
    await signIn(page);
    await expect(page).toHaveURL(/\/projects/); // the choice was cleared at sign-out

    const ownerDb = await signedInClient(owner);
    const { data: mine } = await ownerDb.from('projects').select('id').eq('name', nameA);
    const idA = mine![0]!.id as string;

    await context.clearCookies();
    await signUpThroughUi(page, stranger);
    await createFirstProjectThroughUi(page, `غريب ${stranger.localPhone.slice(-4)}`);
    await page.goto('/projects');
    await expect(page.getByText(nameA)).toHaveCount(0);
    await expect(page.getByText(nameB)).toHaveCount(0);
    const db = await signedInClient(stranger);
    const read = await db.from('projects').select('id').eq('id', idA);
    expect(read.data).toEqual([]);
    const upd = await db.from('projects').update({ status: 'archived' }).eq('id', idA).select('id');
    expect(upd.data ?? []).toEqual([]);
  });
});
