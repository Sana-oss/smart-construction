import { describe, expect, it } from 'vitest';
import { daysLeft, expiryFrom, isShareToken, monthRange, recentMonths, SHARE_LABEL_MAX, shareStatus, validateShareLink } from './share-link';

describe('validateShareLink (FR-ID-04)', () => {
  it('takes the sections each once, in the list order, and 7 days by default', () => {
    const r = validateShareLink({ label: ' المهندس  أحمد ', scope: ['issues', 'phases', 'issues'] });
    expect(r).toEqual({ ok: true, value: { label: 'المهندس أحمد', scope: ['phases', 'issues'], days: 7, period: null } });
  });

  it('accepts one section as a single value, and the three durations', () => {
    expect(validateShareLink({ scope: 'concrete', days: '30' })).toEqual({ ok: true, value: { label: null, scope: ['concrete'], days: 30, period: null } });
    expect(validateShareLink({ scope: ['phases'], days: '14' })).toMatchObject({ ok: true, value: { days: 14 } });
    expect(validateShareLink({ scope: ['phases'], days: '7' })).toMatchObject({ ok: true, value: { days: 7 } });
  });

  it('needs at least one section', () => {
    for (const scope of [undefined, null, [], '', ['', ' ']]) {
      expect(validateShareLink({ scope })).toEqual({ ok: false, errors: [{ field: 'scope', code: 'required' }] });
    }
  });

  it('refuses a section that is not on the list: money, contracts, photos, documents are never shareable', () => {
    for (const bad of ['expenses', 'contracts', 'photos', 'documents', 'budget', 'PHASES', 'MONEY']) {
      expect(validateShareLink({ scope: ['phases', bad] })).toEqual({ ok: false, errors: [{ field: 'scope', code: 'unknown_choice' }] });
    }
  });

  it('refuses a duration that is not 7, 14 or 30 (the database refuses more than 31 days anyway)', () => {
    for (const days of ['1', '8', '31', '60', '0', '-7', 'x', '7.5', '1e1']) {
      expect(validateShareLink({ scope: ['phases'], days })).toEqual({ ok: false, errors: [{ field: 'days', code: 'unknown_choice' }] });
    }
  });

  it('limits the label and reports every wrong field', () => {
    const r = validateShareLink({ label: 'ب'.repeat(SHARE_LABEL_MAX + 1), scope: [], days: '3' });
    expect(r.ok ? [] : r.errors).toEqual([
      { field: 'label', code: 'too_long' },
      { field: 'scope', code: 'required' },
      { field: 'days', code: 'unknown_choice' },
    ]);
    expect(validateShareLink({ label: 'ب'.repeat(SHARE_LABEL_MAX), scope: ['phases'] }).ok).toBe(true);
  });
});

describe('expiry and status', () => {
  const NOW = new Date('2026-11-21T10:00:00Z');

  it('ends the given number of days after the moment it is made', () => {
    expect(expiryFrom(NOW.getTime(), 7)).toBe('2026-11-28T10:00:00.000Z');
    expect(expiryFrom(NOW.getTime(), 30)).toBe('2026-12-21T10:00:00.000Z');
  });

  it('is active until its expiry instant, then expired', () => {
    expect(shareStatus({ revoked: false, expiresAt: '2026-11-28T10:00:00.000Z' }, NOW)).toBe('active');
    expect(shareStatus({ revoked: false, expiresAt: '2026-11-21T10:00:00.001Z' }, NOW)).toBe('active');
    expect(shareStatus({ revoked: false, expiresAt: '2026-11-21T10:00:00.000Z' }, NOW)).toBe('expired');
    expect(shareStatus({ revoked: false, expiresAt: '2026-11-20T10:00:00.000Z' }, NOW)).toBe('expired');
  });

  it('is revoked whatever its date', () => {
    expect(shareStatus({ revoked: true, expiresAt: '2030-01-01T00:00:00.000Z' }, NOW)).toBe('revoked');
    expect(shareStatus({ revoked: true, expiresAt: '2020-01-01T00:00:00.000Z' }, NOW)).toBe('revoked');
  });

  it('counts the days left, the last day being one', () => {
    expect(daysLeft('2026-11-28T10:00:00.000Z', NOW)).toBe(7);
    expect(daysLeft('2026-11-22T09:59:59.000Z', NOW)).toBe(1);
    expect(daysLeft('2026-11-22T10:00:01.000Z', NOW)).toBe(2);
    expect(daysLeft('2026-11-21T10:00:00.000Z', NOW)).toBe(0);
    expect(daysLeft('2026-01-01T00:00:00.000Z', NOW)).toBe(0);
  });
});

describe('isShareToken', () => {
  it('accepts 43 characters of base64url and nothing else', () => {
    expect(isShareToken('A'.repeat(43))).toBe(true);
    expect(isShareToken('abc_DEF-123'.padEnd(43, 'x'))).toBe(true);
    expect(isShareToken('A'.repeat(42))).toBe(false);
    expect(isShareToken('A'.repeat(44))).toBe(false);
    expect(isShareToken('A'.repeat(42) + '+')).toBe(false);
    expect(isShareToken('A'.repeat(42) + '/')).toBe(false);
    expect(isShareToken('A'.repeat(42) + ' ')).toBe(false);
    expect(isShareToken('')).toBe(false);
    expect(isShareToken(null)).toBe(false);
    expect(isShareToken(undefined)).toBe(false);
  });
});

describe('S05: materials, money and the period (owner\'s decisions of 23 Nov 2026)', () => {
  it('materials and money are sections, listed last; money needs the owner\'s confirmation', () => {
    expect(validateShareLink({ scope: ['money', 'phases', 'materials'], moneyConfirmed: 'yes' })).toMatchObject({ ok: true, value: { scope: ['phases', 'materials', 'money'] } });
    expect(validateShareLink({ scope: ['phases', 'money'] })).toEqual({ ok: false, errors: [{ field: 'scope', code: 'money_unconfirmed' }] });
    expect(validateShareLink({ scope: ['phases', 'money'], moneyConfirmed: 'no' }).ok).toBe(false);
    // the confirmation alone shares nothing
    expect(validateShareLink({ scope: ['phases'], moneyConfirmed: 'yes' })).toMatchObject({ ok: true, value: { scope: ['phases'] } });
  });
  it('a period is one month, at most the current one; empty is the whole project', () => {
    expect(validateShareLink({ scope: ['phases'], period: '2026-11' }, '2026-11-23')).toMatchObject({ ok: true, value: { period: { from: '2026-11-01', to: '2026-11-30' } } });
    expect(validateShareLink({ scope: ['phases'], period: '' }, '2026-11-23')).toMatchObject({ ok: true, value: { period: null } });
    for (const bad of ['2026-12', '2026-13', '2026-1', 'نوفمبر', '2026-11-01']) {
      expect(validateShareLink({ scope: ['phases'], period: bad }, '2026-11-23')).toEqual({ ok: false, errors: [{ field: 'period', code: 'unknown_choice' }] });
    }
  });
  it('monthRange counts leap years; recentMonths goes back across the year', () => {
    expect([monthRange('2028-02'), monthRange('2027-02'), monthRange('2026-12')]).toEqual([
      { from: '2028-02-01', to: '2028-02-29' },
      { from: '2027-02-01', to: '2027-02-28' },
      { from: '2026-12-01', to: '2026-12-31' },
    ]);
    expect(recentMonths('2027-01-05', 3)).toEqual(['2027-01', '2026-12', '2026-11']);
  });
});
