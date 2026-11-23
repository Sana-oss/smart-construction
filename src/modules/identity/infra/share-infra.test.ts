import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { isShareToken } from '../domain/share-link';
import { hashShareToken, shareTokenMaker } from './share-token';
import {
  toSharedChecklist,
  toSharedInfo,
  toSharedIssue,
  toSharedItem,
  toSharedMaterial,
  toSharedMoney,
  toSharedPhase,
  toSharedPour,
  toSharedTask,
} from './shared-report-rows';
import { toShareLinkRecord } from './supabase-share-store';

describe('the token', () => {
  it('is 43 characters of base64url, never the same twice, and its hash is a sha-256 hex of it', () => {
    const a = shareTokenMaker.make();
    const b = shareTokenMaker.make();
    expect(isShareToken(a.token)).toBe(true);
    expect(a.token).not.toBe(b.token);
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.hash).toBe(createHash('sha256').update(a.token).digest('hex'));
    expect(a.hash).not.toContain(a.token);
  });

  it('hashes like the database does: sha-256 of the UTF-8 text (a known value)', () => {
    // sha256("abc"), the standard test vector: the SQL side computes encode(sha256(convert_to(t, 'UTF8')), 'hex')
    expect(hashShareToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('rows of the share views', () => {
  it('maps a phase, a task, a pour (the quantity stays text) and an issue', () => {
    expect(toSharedPhase({ id: 'p', position: 2, name: 'الهيكل', status: 'in_progress', planned_start: '2026-11-01', planned_end: null, actual_start: null, actual_end: null })).toEqual({
      id: 'p', position: 2, name: 'الهيكل', status: 'in_progress', plannedStart: '2026-11-01', plannedEnd: null, actualStart: null, actualEnd: null,
    });
    expect(toSharedTask({ phase_id: 'p', title: 'صب', status: 'doing', due_date: null })).toEqual({ phaseId: 'p', title: 'صب', status: 'doing', dueDate: null });
    const pour = toSharedPour({ id: 'o', phase_id: null, poured_on: '2026-11-10', location: 'سقف', qty_m3: '30.000', supplier: 'مصنع', cube_samples: 6, mix_ref: null, delivery_ref: 'T-1', curing_until: null, formwork_on: null, curing_done_at: null, formwork_done_at: null, note: null, created_at: '2026-11-10T10:00:00Z' });
    expect(pour?.qtyM3).toBe('30.000');
    expect(typeof pour?.qtyM3).toBe('string');
    expect(toSharedIssue({ id: 'i', phase_id: null, kind: 'defect', severity: 'major', status: 'open', title: 'شرخ', location: null, responsible: null, description: null, due_on: null, started_at: null, closed_at: null, created_at: '2026-11-10T10:00:00Z' })?.severity).toBe('major');
  });

  it('keeps a checklist with its phase name, and an item not checked yet (result null)', () => {
    expect(toSharedChecklist({ id: 'c', phase_id: 'p', phase_name: 'الهيكل', kind: 'hold_point', title: 'صب', status: 'open', template_status: 'unreviewed', created_at: '2026-11-10T10:00:00Z', completed_at: null })).toMatchObject({ phaseName: 'الهيكل', templateStatus: 'unreviewed' });
    expect(toSharedItem({ id: 'x', checklist_id: 'c', position: 1, text: 'مراجعة المخطط', result: null, note: null, responsible: null, recheck_on: null, checked_at: null, requires_photo: true })).toMatchObject({ result: null, requiresPhoto: true });
  });

  it('leaves out a row with a value the page does not know, instead of showing it wrong', () => {
    expect(toSharedPhase({ id: 'p', position: 1, name: 'x', status: 'archived' })).toBeNull();
    expect(toSharedTask({ title: 'x', status: 'later' })).toBeNull();
    expect(toSharedItem({ id: 'x', checklist_id: 'c', position: 1, text: 't', result: 'maybe' })).toBeNull();
    expect(toSharedIssue({ id: 'i', kind: 'defect', severity: 'huge', status: 'open', title: 't', created_at: 'x' })).toBeNull();
    expect(toSharedPour({ id: 'o', poured_on: 'd', location: 'l', supplier: 's', qty_m3: 30, cube_samples: 0, created_at: 'x' })).toBeNull(); // a number, not the text the page expects
  });

  it('reads the info row, keeping only the sections it knows', () => {
    // 'money' became a known section in 0040 (S05/S06); 'expenses' never is.
    expect(toSharedInfo({ name: 'فيلا النخيل', city: 'طرابلس', project_type: 'new', scope: ['phases', 'expenses', 'issues'], expires_at: '2026-11-28T10:00:00Z' })).toEqual({
      name: 'فيلا النخيل', city: 'طرابلس', projectType: 'new', scope: ['phases', 'issues'], expiresAt: '2026-11-28T10:00:00Z', periodFrom: null, periodTo: null,
    });
    expect(toSharedInfo({ name: 'x', project_type: 'villa', scope: [], expires_at: 'e' })).toBeNull();
  });
});

describe('the owner\'s link record', () => {
  it('has no token hash, and only known sections', () => {
    const rec = toShareLinkRecord({ id: 'a', label: null, scope: ['phases', 'expenses'], expires_at: 'e', revoked: false, revoked_at: null, created_at: 'c', period_from: null, period_to: null });
    expect(rec.scope).toEqual(['phases']);
    expect(Object.keys(rec)).not.toContain('tokenHash');
    expect(JSON.stringify(rec)).not.toContain('hash');
  });
});

describe('S06 rows (0040/0041)', () => {
  it('money totals as text; a row missing a number is left out', () => {
    expect(toSharedMoney({ budget_lyd: '450000.000', spent_lyd: '1500.250', spent_in_period_lyd: null, spent_before_lyd: '20000.000' })).toEqual({
      budgetLyd: '450000.000', spentLyd: '1500.250', spentBeforeLyd: '20000.000', spentInPeriodLyd: null,
    });
    expect(toSharedMoney({ budget_lyd: 450000, spent_lyd: '1', spent_before_lyd: '0' })).toBeNull();
  });
  it('a quantity line keeps quantities only', () => {
    const row = { id: 'q', material: 'بلوك', unit: 'قطعة', phase_id: null, planned_qty: '1000.000', waste_pct: '5.00', purchased_qty: '600.000', counted_remaining_qty: null, counted_at: null, unit_price_lyd: '2.75', supplier: 'مورد' };
    const m = toSharedMaterial(row);
    expect(m).toEqual({ id: 'q', material: 'بلوك', unit: 'قطعة', phaseId: null, plannedQty: '1000.000', wastePct: '5.00', purchasedQty: '600.000', countedRemainingQty: null, countedAt: null });
    expect(JSON.stringify(m)).not.toMatch(/2\.75|مورد/);
  });
});
