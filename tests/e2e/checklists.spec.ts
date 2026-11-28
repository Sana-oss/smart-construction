import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi } from './helpers';

// Pre-pour checkpoints, slice 1 (3.12; FR-QLT-01, FR-QLT-02; design S26.1, S26.2). Runs against the staging project at
// phone size, and needs migrations 0025 and 0044 there (the unreviewed general pre-pour template: eleven items from the engineering
// review, five of them needing a photo to be «سليم»; it is the first template offered).

const owner = newTestAccount();
const stranger = newTestAccount();
const REBAR = 'فحص أقطار وعدد ومواقع قضبان التسليح';
// The other ten items, with a result each: «سليم» for those that need no photo, «لا ينطبق» for those that do (0044).
const OTHERS: [string, 'سليم' | 'لا ينطبق'][] = [
  ['مطابقة العنصر للمخططات الإنشائية المعتمدة وآخر تعديل', 'سليم'],
  ['فحص أبعاد ومناسيب الشدة الخشبية', 'سليم'],
  ['فحص استقامة الشدة وثباتها والدعامات والتربيط', 'لا ينطبق'],
  ['فحص أطوال التثبيت والتراكب والخطافات حسب المخططات', 'لا ينطبق'],
  ['فحص الغطاء الخرساني والمباعدات', 'لا ينطبق'],
  ['فحص الكانات والمسافات بينها', 'لا ينطبق'],
  ['فحص الفتحات والتمديدات والقطع المدفونة', 'لا ينطبق'],
  ['التأكد من نظافة العنصر وخلوه من المخلفات المؤثرة', 'سليم'],
  ['التأكد من جاهزية الصب ووصول الخرسانة المطابقة للمواصفات', 'سليم'],
  ['توثيق موافقة المهندس المشرف قبل الصب', 'سليم'],
];

test.describe.serial('pre-pour checkpoints (3.12)', () => {
  test('a named checklist for a phase, checked item by item until complete', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع فحص ${owner.localPhone.slice(-4)}`);

    // From the phase page: no checklists yet.
    await page.goto('/phases');
    await page.getByRole('link', { name: /الهيكل الخرساني/ }).first().click();
    const link = page.getByRole('link', { name: /قوائم الفحص/ });
    await expect(link).toContainText('لا قوائم بعد');
    await link.click();
    await expect(page.getByText('لا قوائم فحص لهذه المرحلة بعد')).toBeVisible();
    await expect(page.getByText('يوثّق النظام الفحص ولا يحل محل المهندس المسؤول.')).toBeVisible();

    // A refused name; then the checklist, copied from the unreviewed template.
    await page.getByRole('link', { name: 'إضافة قائمة فحص' }).click();
    // Four templates are offered since 0044 (general, foundations, columns, slab and beams), each marked unreviewed.
    await expect(page.getByText('قالب غير مراجَع من مهندس').first()).toBeVisible();
    await page.getByRole('button', { name: 'إنشاء القائمة' }).click();
    await expect(page.getByText('هذا الحقل مطلوب.')).toBeVisible();
    await page.getByLabel(/اسم القائمة/).fill('صب سقف الدور الأرضي');
    await page.getByRole('button', { name: 'إنشاء القائمة' }).click();

    // S26.1: eleven items, none checked.
    await expect(page.getByRole('status').filter({ hasText: 'أُنشئت القائمة من القالب.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'صب سقف الدور الأرضي' })).toBeVisible();
    await expect(page.getByText('الهيكل الخرساني · 0 من 11 بندًا')).toBeVisible();
    const items = page.getByRole('list', { name: 'بنود الفحص' }).getByRole('listitem');
    await expect(items).toHaveCount(11);
    await expect(items.first()).toContainText('مطابقة العنصر للمخططات الإنشائية المعتمدة وآخر تعديل');
    await expect(items.first()).toContainText('لم يُفحص');
    await expectNoSidewaysScroll(page);

    // S26.2: a problem with who fixes it and when it is checked again.
    await page.getByRole('link', { name: `فحص: ${REBAR}` }).click();
    await page.getByRole('button', { name: 'حفظ والعودة للقائمة' }).click();
    await expect(page.getByText('هذا الحقل مطلوب.')).toBeVisible();
    await page.getByLabel('توجد ملاحظة').check();
    await page.getByLabel(/^ملاحظة/).fill('تباعد الكانات أكبر من المخطط');
    await page.getByLabel(/المسؤول عن المعالجة/).fill('مقاول الهيكل');
    await page.getByLabel(/موعد إعادة الفحص/).fill('2026-12-01');
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: 'حفظ والعودة للقائمة' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'حُفظت نتيجة البند.' })).toBeVisible();
    await expect(page.getByText('بند واحد عليه ملاحظة.')).toBeVisible();
    const rebar = items.filter({ hasText: REBAR });
    await expect(rebar).toContainText('توجد ملاحظة');
    await expect(rebar).toContainText('مقاول الهيكل');
    await expect(page.getByText('الهيكل الخرساني · 1 من 11 بندًا')).toBeVisible();

    // The other ten: sound where no photo is needed, not applicable where it is. A problem does not stop completion (D2).
    for (const [text, result] of OTHERS) {
      await page.getByRole('link', { name: `فحص: ${text}` }).click();
      await page.getByLabel(result).check();
      await page.getByRole('button', { name: 'حفظ والعودة للقائمة' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'حُفظت نتيجة البند.' })).toBeVisible();
    }
    await expect(page.getByText('اكتملت القائمة: لكل بند نتيجة.')).toBeVisible();
    await expect(page.getByText('الهيكل الخرساني · 11 من 11 بندًا')).toBeVisible();

    // The phase's list shows it complete; the phase page counts it.
    await page.getByRole('link', { name: 'العودة إلى المرحلة' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'صب سقف الدور الأرضي' })).toContainText('مكتملة');
    await page.getByRole('link', { name: 'رجوع' }).click();
    await expect(page.getByRole('link', { name: /قوائم الفحص/ })).toContainText('قائمة واحدة · مكتملة');

    // Each check is audited; a checklist cannot be completed or deleted directly.
    const asOwner = await signedInClient(owner);
    const { data: audit } = await asOwner.from('audit_log').select('action').eq('table_name', 'checklist_items');
    const { data: lists } = await asOwner.from('checklists').select('id, status');
    const forced = await asOwner.from('checklists').update({ status: 'open' }).eq('id', lists![0].id);
    const deleted = await asOwner.from('checklists').delete().eq('id', lists![0].id);
    await asOwner.auth.signOut();
    expect(audit).toHaveLength(11);
    expect(lists).toEqual([{ id: lists![0].id, status: 'completed' }]);
    expect(forced.error).not.toBeNull();
    expect(deleted.error).not.toBeNull();
  });

  test('a stranger can neither see nor check the checklist', async ({ page }) => {
    await signUpThroughUi(page, stranger);
    const asOwner = await signedInClient(owner);
    const { data: items } = await asOwner.from('checklist_items').select('id');
    await asOwner.auth.signOut();

    const asStranger = await signedInClient(stranger);
    const read = await asStranger.from('checklists').select('id');
    const changed = await asStranger.from('checklist_items').update({ result: 'ok' }).eq('id', items![0].id).select('id');
    await asStranger.auth.signOut();
    expect(read.data ?? []).toHaveLength(0);
    expect(changed.data ?? []).toHaveLength(0);
  });
});
