// The completion forecast's read (FR-DEC-07..10; slice 3 of docs/forecast_plan.md). Server-only, as the signed-in user (RLS).
// decisions is level 3: it reads finance (cash, contracts, the dollar) and materials (what is still to buy) through their public APIs.

import { unstable_cache } from 'next/cache';
import { getCashflowView, getContractsStillToPay, getDollarRates } from '@/modules/finance';
import { getRemainingMaterials } from '@/modules/materials';
import type { DatedValue } from '@/shared-kernel';
import { completionForecast, dollarCasesOn, forecastDays, type Completion, type CompletionPhase, type DollarCases } from '../domain/completion';

// One forecast per phase day; each backtests the whole history (about a second). Kept a day, keyed by the rows and the day, as
// finance does for the dollar card. The rows are read first, outside the cache, with the user's session.
const cachedDollarCases = unstable_cache(async (rows: DatedValue[], day: string) => dollarCasesOn(rows, day), ['completion-dollar-v1'], {
  revalidate: 86_400,
});

export async function getCompletion(
  project: {
    id: string;
    city: string | null;
    availableNowLyd: string | null;
    availableAsOf: string | null;
    phases: readonly CompletionPhase[];
  },
  today: string,
  dollarOverride: string | null,
): Promise<Completion> {
  const [cash, payments, lines, rates] = await Promise.all([
    getCashflowView(project, today),
    getContractsStillToPay(project.id),
    getRemainingMaterials(project, today),
    getDollarRates(),
  ]);
  const forecasts = new Map<string, DollarCases | null>();
  if (!dollarOverride) {
    const days = forecastDays(project.phases, rates, today);
    const found = await Promise.all(days.map((d) => cachedDollarCases(rates, d)));
    days.forEach((d, i) => forecasts.set(d, found[i] ?? null));
  }
  return completionForecast({
    phases: project.phases,
    lines,
    payments,
    money: {
      liquidity: cash.liquidity ? cash.liquidity.amount.toFixed(3) : null,
      movements: cash.items.map((m) => ({ kind: m.kind, amountLyd: m.amountLyd, date: m.date })),
    },
    dollarRates: rates,
    today,
    dollarOverride,
    dollarForecast: (d) => (forecasts.has(d) ? forecasts.get(d)! : dollarCasesOn(rates, d)),
  });
}
