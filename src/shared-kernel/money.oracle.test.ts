import { describe, expect, it } from 'vitest';
import { formatAmount } from './format';
import { addMoney, convertMoney, money, percentOf, subMoney } from './money';
import { readMoneyInput } from './money-input';

// An independent check of the shared money helpers every module uses: how a typed amount is read, how money rounds, and how
// it is shown. The oracle works in whole thousandths of a dinar (BigInt), without Decimal, over thousands of seeded cases.

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const show = (milli: bigint) => {
  const neg = milli < 0n;
  const a = neg ? -milli : milli;
  return `${neg ? '-' : ''}${a / 1000n}.${(a % 1000n).toString().padStart(3, '0')}`;
};
const ms = (m: { toFixed(n: number): string }) => {
  const [i, f] = m.toFixed(3).split('.');
  const neg = i.startsWith('-');
  const v = BigInt(i.replace('-', '')) * 1000n + BigInt(f);
  return neg ? -v : v;
};
/** n / d half-up, away from zero on a tie (d > 0). */
const divHalfUp = (n: bigint, d: bigint) => (n >= 0n ? (2n * n + d) / (2n * d) : -((2n * -n + d) / (2n * d)));
const ARABIC = '٠١٢٣٤٥٦٧٨٩';
/** The display the design asks for, written independently: commas every 3 digits, decimals only when not zero. */
const display = (milli: bigint) => {
  const neg = milli < 0n;
  const a = neg ? -milli : milli;
  const whole = (a / 1000n).toString();
  let grouped = '';
  for (let k = 0; k < whole.length; k++) grouped += (k > 0 && (whole.length - k) % 3 === 0 ? ',' : '') + whole[k];
  const frac = (a % 1000n).toString().padStart(3, '0').replace(/0+$/, '');
  return `${neg ? '-' : ''}${grouped}${frac ? `.${frac}` : ''}`;
};

const N = 5000;

describe('shared money helpers against the oracle', () => {
  it(`reads typed amounts the way an owner types them, for ${N} cases`, () => {
    const r = rng(11);
    for (let i = 0; i < N; i++) {
      const milli = BigInt(Math.floor(r() * 1e14)) % 100_000_000_000_000n; // up to 11 digits before the point
      const whole = (milli / 1000n).toString();
      const fracDigits = Math.floor(r() * 4); // 0 … 3 decimals typed
      const frac = (milli % 1000n).toString().padStart(3, '0').slice(0, fracDigits);
      const value = BigInt(whole) * 1000n + BigInt(frac.padEnd(3, '0') || '0');
      // Thousands grouped or not, Latin or Arabic comma, Latin or Arabic-Indic digits, Latin or Arabic decimal sign.
      const sep = r() < 0.3 ? '' : r() < 0.5 ? ',' : '٬';
      let text = '';
      for (let k = 0; k < whole.length; k++) text += (k > 0 && (whole.length - k) % 3 === 0 ? sep : '') + whole[k];
      if (fracDigits > 0) text += (r() < 0.5 ? '.' : '٫') + frac;
      if (r() < 0.5) text = text.replace(/\d/g, (d) => ARABIC[Number(d)]);
      const got = readMoneyInput(` ${text} `, { allowZero: true });
      expect(got.ok && ms(got.value), text).toBe(value);
      // And what is shown reads back as the same amount.
      const shown = formatAmount(show(value));
      expect(shown).toBe(display(value));
      const back = readMoneyInput(shown, { allowZero: true });
      expect(back.ok && ms(back.value)).toBe(value);
    }
  });

  it('refuses rather than rounds: 4 decimals, a minus sign, letters, 12 digits; zero only where allowed', () => {
    expect(readMoneyInput('1.0005')).toEqual({ ok: false, code: 'invalid_number' });
    expect(readMoneyInput('-5')).toEqual({ ok: false, code: 'invalid_number' });
    expect(readMoneyInput('12a')).toEqual({ ok: false, code: 'invalid_number' });
    expect(readMoneyInput('100000000000')).toEqual({ ok: false, code: 'too_large' });
    expect(readMoneyInput('99999999999.999', { allowZero: true }).ok).toBe(true);
    expect(readMoneyInput('0')).toEqual({ ok: false, code: 'must_be_positive' });
    expect(readMoneyInput('0', { allowZero: true }).ok).toBe(true);
  });

  it(`adds, subtracts, takes a percentage and converts exactly, rounding half-up to the dirham, for ${N} cases`, () => {
    const r = rng(12);
    const amt = () => (r() < 0.2 ? -1n : 1n) * BigInt(Math.floor(r() * 1e13));
    for (let i = 0; i < N; i++) {
      const xs = Array.from({ length: 1 + Math.floor(r() * 6) }, amt);
      expect(ms(addMoney(...xs.map(show)))).toBe(xs.reduce((a, b) => a + b, 0n));
      expect(ms(subMoney(show(xs[0]), show(xs[xs.length - 1])))).toBe(xs[0] - xs[xs.length - 1]);
      // A percentage with up to 2 decimals (hundredths of a percent).
      const ph = BigInt(Math.floor(r() * 20001));
      expect(ms(percentOf(show(xs[0]), `${ph / 100n}.${(ph % 100n).toString().padStart(2, '0')}`))).toBe(divHalfUp(xs[0] * ph, 10000n));
      // A rate with 4 decimals (ten-thousandths).
      const rate = BigInt(1 + Math.floor(r() * 200_000_000));
      expect(ms(convertMoney(show(xs[0]), `${rate / 10000n}.${(rate % 10000n).toString().padStart(4, '0')}`))).toBe(divHalfUp(xs[0] * rate, 10000n));
      // money() itself: any number of decimals, half-up to 3.
      const raw = BigInt(Math.floor(r() * 1e15)) * (r() < 0.2 ? -1n : 1n); // millionths
      const rawText = `${raw < 0n ? '-' : ''}${(raw < 0n ? -raw : raw) / 1_000_000n}.${((raw < 0n ? -raw : raw) % 1_000_000n).toString().padStart(6, '0')}`;
      expect(ms(money(rawText))).toBe(divHalfUp(raw, 1000n));
      expect(formatAmount(show(xs[0]))).toBe(display(xs[0]));
    }
  });
});
