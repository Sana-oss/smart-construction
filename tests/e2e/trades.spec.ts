import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signUpThroughUi } from './helpers';

// Trade packs (3.22 slice 1; FR-TRD-01, FR-TRD-02, FR-TRD-03; design S29.1, S29.2). Runs against the staging project at phone size and
// needs migration 0045 there. The five packs are unreviewed; applying one makes its «before covering» list in the phase; starting
// plaster while the plumbing or electrical check is missing or incomplete asks first, saves nothing, then logs the owner's
// confirmation (decision D2: never a block). The flag 'trades' has no row on staging, so it is on.

const owner = newTestAccount();
const stranger = newTestAccount();

async function phaseIds(): Promise<Record<string, string>> {
  const db = await signedInClient(owner);
  const { data } = await db.from('phases').select('id, name');
  await db.auth.signOut();
  return Object.fromEntries((data ?? []).map((p) => [p.name, p.id]));
}

test.describe.serial('trade packs (3.22)', () => {
  test('the owner applies plumbing, then starts plaster over the missing checks after confirming', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع الحزم ${owner.localPhone.slice(-4)}`);
    const ids = await phaseIds();

    // From the phase page: no packs yet; the seven packs (five + two gypsum, 0056), each unreviewed.
    await page.goto(`/phases/${ids['المباني والتأسيسات']}`);
    const link = page.getByRole('link', { name: /حزم التشطيب/ });
    await expect(link).toContainText('لم تُطبَّق حزم بعد');
    await link.click();
    await expect(page.getByRole('heading', { name: 'حزم التشطيب' })).toBeVisible();
    const packs = page.getByRole('navigation', { name: 'حزم التشطيب' }).getByRole('link');
    await expect(packs).toHaveCount(7);
    await expect(packs.first()).toContainText('السباكة والصرف الصحي');
    await expect(packs.first()).toContainText('لم تُطبَّق على هذه المرحلة');
    await expect(page.getByText('حزمة غير مراجَعة من مهندس')).toHaveCount(7);
    await expect(page.getByText(/لا تُعد تصريحًا بإغلاق التمديدات/)).toBeVisible();
    await expectNoSidewaysScroll(page);

    // Plumbing: its common mistakes, then applied: the list of 14 items opens (7 + 7 from 0056).
    await packs.first().click();
    await expect(page.getByRole('heading', { name: 'السباكة والصرف الصحي' })).toBeVisible();
    await expect(page.getByText('إغلاق التمديدات دون اختبار')).toBeVisible();
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: 'تطبيق الحزمة على المرحلة' }).click();
    await expect(page.getByRole('heading', { name: 'فحص السباكة والصرف الصحي قبل التغطية' })).toBeVisible();
    await expect(page.getByRole('list', { name: 'بنود الفحص' }).getByRole('listitem')).toHaveCount(14);
    // Back goes to the phase's packs, which now show plumbing in progress.
    await page.getByRole('link', { name: 'العودة إلى المرحلة' }).click();
    await expect(page.getByRole('navigation', { name: 'حزم التشطيب' }).getByRole('link').first()).toContainText('0 من 14 بندًا');

    // Plaster in phase 4: the plumbing check is incomplete and electrical was never applied. Nothing is saved until confirmed.
    await page.goto(`/trades/plaster?phase=${ids['العزل وأعمال التشطيب']}`);
    await page.getByRole('button', { name: 'تطبيق الحزمة على المرحلة' }).click();
    const gaps = page.getByRole('alert').filter({ hasText: 'فحص التمديدات لم يكتمل قبل اللياسة' });
    await expect(gaps).toContainText('فحص السباكة والصرف الصحي لم يكتمل (0 من 14)');
    await expect(gaps).toContainText('لم تُنشأ قائمة فحص الكهرباء');
    await expectNoSidewaysScroll(page);
    const db = await signedInClient(owner);
    expect((await db.from('checklists').select('id').eq('kind', 'trade')).data).toHaveLength(1);

    await page.getByLabel('أؤكد بدء اللياسة رغم نقص فحص التمديدات').check();
    await page.getByRole('button', { name: 'تطبيق الحزمة على المرحلة' }).click();
    await expect(page.getByRole('heading', { name: 'فحص اللياسة والمحارة قبل التنفيذ والاستلام' })).toBeVisible();
    const { data: logged } = await db.from('audit_log').select('detail').eq('action', 'trade_started_with_gaps');
    await db.auth.signOut();
    expect(logged).toHaveLength(1);
    expect(logged![0].detail.trade).toBe('plaster');
    expect(logged![0].detail.gaps).toEqual(['فحص السباكة والصرف الصحي لم يكتمل (0 من 14)', 'لم تُنشأ قائمة فحص الكهرباء']);

    // The phase page counts the applied pack.
    await page.goto(`/phases/${ids['العزل وأعمال التشطيب']}`);
    await expect(page.getByRole('link', { name: /حزم التشطيب/ })).toContainText('1 من 7 حزم مطبّقة');
  });

  test('a stranger can neither read the lists nor apply a pack to the owner\'s project', async ({ page }) => {
    await signUpThroughUi(page, stranger);
    const asOwner = await signedInClient(owner);
    const { data: projects } = await asOwner.from('projects').select('id');
    const { data: phases } = await asOwner.from('phases').select('id').limit(1);
    await asOwner.auth.signOut();

    const asStranger = await signedInClient(stranger);
    const read = await asStranger.from('checklists').select('id').eq('kind', 'trade');
    const applied = await asStranger.rpc('apply_trade_pack', { p_project_id: projects![0].id, p_phase_id: phases![0].id, p_trade: 'electrical', p_gaps: [] });
    await asStranger.auth.signOut();
    expect(read.data ?? []).toHaveLength(0);
    expect(applied.error).not.toBeNull();
  });
});
