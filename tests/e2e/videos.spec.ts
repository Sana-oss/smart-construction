import { expect, test } from '@playwright/test';
import { createFirstProjectThroughUi, expectNoSidewaysScroll, newTestAccount, signedInClient, signInThroughUi, signUpThroughUi } from './helpers';

// Learning videos, slice 1 (migration 0046; owner's decisions of 30 Nov 2026). Runs against staging at phone size and needs 0046 there.
// The videos are proposed YouTube links, all unreviewed: shown with their label, opening YouTube in a new tab (no embed). A phase shows
// its videos on the phase guide; a check item shows the videos of its template item. The flag 'videos' has no row on staging, so it is on.

const owner = newTestAccount();

async function phaseIds(): Promise<Record<string, string>> {
  const db = await signedInClient(owner);
  const { data } = await db.from('phases').select('id, name');
  await db.auth.signOut();
  return Object.fromEntries((data ?? []).map((p) => [p.name, p.id]));
}

test.describe.serial('learning videos (0046)', () => {
  test('the phase guide lists the phase videos, unreviewed, opening YouTube', async ({ page }) => {
    await signUpThroughUi(page, owner);
    await createFirstProjectThroughUi(page, `مشروع الفيديو ${owner.localPhone.slice(-4)}`);
    const ids = await phaseIds();

    await page.goto(`/phases/${ids['التحضير والحفر والأساسات']}`);
    const row = page.getByRole('link').filter({ hasText: 'دليل المرحلة' });
    await expect(row).toContainText('فيديوهان للشرح');
    await row.click();

    const videos = page.getByRole('list', { name: 'فيديوهات للشرح' }).getByRole('link');
    await expect(videos).toHaveCount(2);
    await expect(videos.first()).toHaveAttribute('href', 'https://www.youtube.com/watch?v=TVpb4DTIVh4');
    await expect(videos.first()).toHaveAttribute('target', '_blank');
    await expect(videos.first()).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.getByText('فيديو غير مراجَع من مهندس')).toHaveCount(2);
    await expect(page.getByText(/قد تتبع مواصفات بلد آخر/)).toBeVisible();
    // Cards, not bullets (live test of 30 Nov).
    await expect(page.getByRole('list', { name: 'فيديوهات للشرح' })).toHaveCSS('list-style-type', 'none');
    // Nothing from YouTube is loaded into the page itself.
    await expect(page.locator('iframe')).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  });

  test('a check item shows the videos of its template item, and an item without any shows none', async ({ page }) => {
    await signInThroughUi(page, owner);
    const ids = await phaseIds();
    const db = await signedInClient(owner);
    const { data: projects } = await db.from('projects').select('id');
    const { data: listId, error } = await db.rpc('apply_trade_pack', {
      p_project_id: projects![0].id, p_phase_id: ids['المباني والتأسيسات'], p_trade: 'plumbing', p_gaps: [],
    });
    expect(error).toBeNull();
    const { data: items } = await db.from('checklist_items').select('id, position').eq('checklist_id', listId as string);
    await db.auth.signOut();
    const at = (position: number) => items!.find((i) => i.position === position)!.id;

    // Item 4 of the plumbing pack: the pressure test.
    await page.goto(`/checklists/${listId}/items/${at(4)}`);
    const videos = page.getByRole('list', { name: 'فيديوهات للشرح' }).getByRole('link');
    await expect(videos).toHaveCount(1);
    await expect(videos.first()).toHaveAttribute('href', 'https://www.youtube.com/watch?v=PXzWCQNLDaY');
    await expect(page.getByText('فيديو غير مراجَع من مهندس')).toBeVisible();
    await expectNoSidewaysScroll(page);

    // Item 1 has no video: no section at all.
    await page.goto(`/checklists/${listId}/items/${at(1)}`);
    await expect(page.getByRole('heading', { name: 'مراجعة مواقع ومسارات مواسير المياه والصرف' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'فيديوهات للشرح' })).toHaveCount(0);
  });
});
