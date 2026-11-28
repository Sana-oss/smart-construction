import { expect, test, type Page } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi, type TestAccount } from './helpers';

// The phase handover (3.23 slice 2; FR-PRJ-06; master reference §3.23 a; owner's decisions of 22 Nov 2026). Runs against the
// staging project at phone size and needs migrations 0038, 0039 and 0044 there (ten items since the engineering review, eight needing
// a photo to be «تم»: the test answers those «لا ينطبق»). Finishing a phase without a complete handover list or
// with a line never counted asks first and is logged (decision D2: never blocks); a complete one finishes without a question.
// The owner and the engineer create and tick the list; the contractor reads it.

const owner = newTestAccount();
const engineer = newTestAccount();
const contractor = newTestAccount();
const projectName = `مشروع التسليم ${owner.localPhone.slice(-4)}`;
let projectId = '';
const phases: string[] = [];

async function signIn(page: Page, who: TestAccount) {
  await page.context().clearCookies();
  await page.goto('/sign-in');
  await page.getByLabel('رقم الهاتف').fill(who.localPhone);
  await page.getByRole('textbox', { name: 'كلمة المرور', exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
}

const loginOf = (a: TestAccount) => `${a.e164Phone.slice(1)}@phone.rakeeza.invalid`;

async function finishPhase(page: Page, phaseId: string) {
  await page.goto(`/phases/${phaseId}/schedule`);
  await page.getByLabel('حالة المرحلة').selectOption({ label: 'مكتملة' });
  await page.getByRole('button', { name: 'حفظ' }).click();
}

test.describe.serial('phase handover (3.23)', () => {
  test('setup: three phases in progress, a line «رمل» on the second; an engineer and a contractor', async ({ page }) => {
    await signUpThroughUi(page, engineer);
    await page.context().clearCookies();
    await signUpThroughUi(page, contractor);
    await page.context().clearCookies();
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, projectName);

    const db = await signedInClient(owner);
    projectId = (await db.from('projects').select('id').eq('name', projectName)).data![0]!.id as string;
    const rows = (await db.from('phases').select('id, position').eq('project_id', projectId).order('position')).data!;
    for (const r of rows.slice(1, 4)) {
      phases.push(r.id as string);
      expect((await db.rpc('update_phase_schedule', { p_phase_id: r.id, p_status: 'in_progress' })).error).toBeNull();
    }
    expect((await db.from('quantity_items').insert({ project_id: projectId, material: 'رمل', unit: 'م3', planned_qty: '10', phase_id: phases[0] })).error).toBeNull();
    expect((await db.rpc('add_project_member', { p_project_id: projectId, p_login_email: loginOf(engineer), p_role: 'engineer', p_can_see_money: false })).error).toBeNull();
    expect((await db.rpc('add_project_member', { p_project_id: projectId, p_login_email: loginOf(contractor), p_role: 'contractor', p_can_see_money: false })).error).toBeNull();
  });

  test('the owner finishes a phase without handover or count: one warning lists both, nothing saves until confirmed, then it is logged', async ({ page }) => {
    await signIn(page, owner);
    await page.goto(`/phases/${phases[0]}`);
    const link = page.getByRole('link', { name: /قائمة التسليم/ });
    await expect(link).toContainText('لم تُنشأ بعد');
    await link.click();
    await expect(page.getByRole('heading', { name: 'تسليم المرحلة' })).toBeVisible();
    await page.getByRole('button', { name: 'إنشاء قائمة التسليم' }).click();
    const items = page.getByRole('list', { name: 'تسليم المرحلة' }).getByRole('listitem');
    await expect(items).toHaveCount(10);
    await expect(items.first()).toContainText('إزالة مخلفات الموقع');
    await expect(items.first()).toContainText('لم يتم');
    await expect(page.getByText('قالب غير مراجَع من مهندس')).toBeVisible();
    await expectNoSidewaysScroll(page);
    // one item done, through the usual check screen
    await page.getByRole('link', { name: 'فحص: إزالة مخلفات الموقع' }).click();
    await page.getByLabel('تم', { exact: true }).check(); // exact: «تسجيل الأعمال التي لم تكتمل» contains «تم» (0044)
    await page.getByRole('button', { name: 'حفظ والعودة للقائمة' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'حُفظ البند.' })).toBeVisible();
    await expect(page.getByText('1 من 10 بندًا')).toBeVisible();

    await finishPhase(page, phases[0]);
    const warning = page.getByRole('alert').filter({ hasText: 'تسليم المرحلة لم يكتمل' });
    await expect(warning).toContainText('قائمة التسليم لم تكتمل (1 من 10)');
    await expect(warning).toContainText('لم يُجرد: رمل');
    await expect(warning.getByRole('link', { name: 'فتح قائمة التسليم' })).toBeVisible();
    await expectNoSidewaysScroll(page);
    const db = await signedInClient(owner);
    expect((await db.from('phases').select('status').eq('id', phases[0]).single()).data!.status).toBe('in_progress');

    await page.getByLabel(/أؤكد إنهاء المرحلة رغم نقص التسليم أو الجرد/).check();
    await page.getByRole('button', { name: 'حفظ' }).click();
    await expect(page).toHaveURL(new RegExp(`/phases/${phases[0]}$`));
    const check = (await db.from('phase_closing_checks').select('result, confirmed_by_owner, gaps').eq('phase_id', phases[0])).data!;
    expect(check).toEqual([{ result: 'incomplete_confirmed', confirmed_by_owner: true, gaps: ['قائمة التسليم لم تكتمل (1 من 10)', 'لم يُجرد: رمل'] }]);
    const { data: logged } = await db.from('audit_log').select('detail').eq('action', 'close_confirmed_without_handover');
    expect(logged).toHaveLength(1);
  });

  test('the engineer completes the handover of another phase; the owner then finishes it with no question, recorded complete', async ({ page }) => {
    await signIn(page, engineer);
    await page.goto(`/handover?phase=${phases[1]}`);
    await page.getByRole('button', { name: 'إنشاء قائمة التسليم' }).click();
    for (const [text, result] of [
      ['إزالة مخلفات الموقع', 'تم'],
      ['تنظيف الأرضيات والأسطح', 'تم'],
      ['تخزين المواد المتبقية بطريقة آمنة', 'لا ينطبق'],
      ['حماية الأعمال المنجزة', 'لا ينطبق'],
      ['صور بعد التنفيذ من زوايا محددة', 'لا ينطبق'],
      ['مطابقة الأعمال للمخططات والمواصفات', 'لا ينطبق'],
      ['تسجيل العيوب والملاحظات', 'لا ينطبق'],
      ['توثيق الاختبارات المطلوبة ونتائجها', 'لا ينطبق'],
      ['تسجيل الأعمال التي لم تكتمل', 'لا ينطبق'],
      ['موافقة المهندس المشرف على المرحلة', 'لا ينطبق'],
    ] as const) {
      await page.getByRole('link', { name: `فحص: ${text}` }).click();
      await page.getByLabel(result, { exact: true }).check();
      await page.getByRole('button', { name: 'حفظ والعودة للقائمة' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'حُفظ البند.' })).toBeVisible();
    }
    await expect(page.getByText('اكتملت قائمة التسليم.')).toBeVisible();

    await signIn(page, owner);
    await page.goto(`/phases/${phases[1]}`);
    await expect(page.getByRole('link', { name: /قائمة التسليم/ })).toContainText('10 من 10 بندًا');
    await finishPhase(page, phases[1]);
    await expect(page).toHaveURL(new RegExp(`/phases/${phases[1]}$`));
    const db = await signedInClient(owner);
    expect((await db.from('phase_closing_checks').select('result, gaps').eq('phase_id', phases[1])).data).toEqual([{ result: 'complete', gaps: [] }]);
  });

  test('the contractor reads a handover list but cannot create one; the database agrees', async ({ page }) => {
    await signIn(page, contractor);
    await page.goto(`/handover?phase=${phases[1]}`);
    await expect(page.getByText('اكتملت قائمة التسليم.')).toBeVisible();
    await expect(page.getByRole('link', { name: /^فحص: / })).toHaveCount(0);
    await page.goto(`/handover?phase=${phases[2]}`);
    await expect(page.getByText('لا قائمة تسليم لهذه المرحلة بعد')).toBeVisible();
    await expect(page.getByText('قائمة التسليم ينشئها ويكملها المالك أو المهندس.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'إنشاء قائمة التسليم' })).toHaveCount(0);
    const db = await signedInClient(contractor);
    const r = await db.rpc('create_handover_checklist', { p_project_id: projectId, p_phase_id: phases[2] });
    expect(r.error?.code).toBe('42501');
  });
});
