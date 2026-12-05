-- 0055: the weekly report catches up with the app (3.21; FR-NTF-01; owner's request of 5 Dec 2026, change register).
--
-- The mail had not changed since 0039. weekly_report_v gets nine columns at the end (so the view is replaced in place; the
-- older columns and the rule "only the projects due now" are unchanged):
--   budget_total_lyd, spent_total_lyd, budget_remaining_lyd, spent_pct  the budget as on the dashboard: spent = money spent before
--       the app + every recorded expense (contract installments are expenses already, 0032); spent_pct in whole percent rounded down,
--       null for a budget of zero (finance/domain/budget.ts: totalSpent, budgetSummary, spentShareOfBudget, written out here
--       because n8n displays only, rule R5);
--   pours_count        concrete pours recorded with a date in this week (a count; no engineering value);
--   market_prices_new  lines of the quantity table whose market material got a newly approved price this week (0052);
--   usd_rate_on, usd_rate_lyd, usd_rate_change_lyd  the latest market (parallel) dollar the weekly job recorded (0051), its day,
--       and its change from the latest reading at least seven days before it (null when there is none).
-- The last four follow the feature flag 'forecast' (R6): null when it is off. The completion forecast itself is NOT copied here:
-- it is computed by decisions/domain/completion.ts, and the mail links to its card (/decision) instead of repeating it.
-- No new table, role, grant or function: reporting_reader still reads this one view (0037).

create or replace view public.weekly_report_v as
  select p.id as project_id,
         p.name as project_name,
         s.email,
         s.weekday,
         private.today_tripoli() - 6 as week_from,
         private.today_tripoli() as week_to,
         (select count(*) from public.expenses e
           where e.project_id = p.id and e.paid_on between private.today_tripoli() - 6 and private.today_tripoli()) as expenses_count,
         (select coalesce(sum(e.amount_lyd), 0) from public.expenses e
           where e.project_id = p.id and e.paid_on between private.today_tripoli() - 6 and private.today_tripoli())::numeric(14, 3) as expenses_total_lyd,
         (select count(*) from public.phases ph where ph.project_id = p.id and ph.status = 'closing') as phases_closing,
         (select count(*) from public.phases ph
           where ph.project_id = p.id and ph.status <> 'done' and ph.planned_end < private.today_tripoli()) as phases_late,
         (select count(*) from public.issues i where i.project_id = p.id and i.status <> 'closed') as open_issues,
         (select count(*) from public.quantity_items q
           where q.project_id = p.id
             and (select coalesce(sum(pu.qty), 0) from public.purchases pu where pu.quantity_item_id = q.id) > q.planned_qty * (1 + q.waste_pct / 100)) as materials_over,
         (select count(*) from public.price_records pr
           where pr.project_id = p.id and pr.is_quote
             and pr.quote_expires_on between private.today_tripoli() and private.today_tripoli() + 7) as quotes_expiring,
         not exists (select 1 from public.expenses e
                      where e.project_id = p.id and e.paid_on between private.today_tripoli() - 6 and private.today_tripoli()) as needs_reminder,
         -- New in 0039 (at the end, so the view can be replaced in place):
         (select count(distinct c.phase_id) from public.phase_closing_checks c
           where c.project_id = p.id and c.result = 'incomplete_confirmed'
             and (c.created_at at time zone 'Africa/Tripoli')::date between private.today_tripoli() - 6 and private.today_tripoli()) as phases_closed_without_handover,
         (select count(*) from public.quantity_items q
            join lateral (select sc.remaining_qty from public.stock_counts sc
                           where sc.quantity_item_id = q.id order by sc.counted_at desc, sc.id desc limit 1) last_count on true
           where q.project_id = p.id
             and (select coalesce(sum(pu.qty), 0) from public.purchases pu where pu.quantity_item_id = q.id) - last_count.remaining_qty
                 > q.planned_qty * (1 + q.waste_pct / 100)) as materials_consumed_over,
         -- New in 0055 (at the end again, so the view is replaced in place):
         -- the budget, as on the dashboard: spent = money spent before the app + every recorded expense (finance/domain/budget.ts)
         p.total_budget_lyd as budget_total_lyd,
         (p.spent_before_lyd + coalesce((select sum(e.amount_lyd) from public.expenses e where e.project_id = p.id), 0))::numeric(14, 3) as spent_total_lyd,
         (p.total_budget_lyd - p.spent_before_lyd
           - coalesce((select sum(e.amount_lyd) from public.expenses e where e.project_id = p.id), 0))::numeric(14, 3) as budget_remaining_lyd,
         case when p.total_budget_lyd = 0 then null
              else floor((p.spent_before_lyd + coalesce((select sum(e.amount_lyd) from public.expenses e where e.project_id = p.id), 0))
                         * 100 / p.total_budget_lyd)::integer end as spent_pct,
         -- concrete pours recorded for this week (a count only; no engineering value)
         (select count(*) from public.concrete_pours cp
           where cp.project_id = p.id and cp.poured_on between private.today_tripoli() - 6 and private.today_tripoli()) as pours_count,
         -- the forecast's inputs (feature flag 'forecast'; null when it is off): lines of the quantity table whose market material got a
         -- new approved price this week, and the market (parallel) dollar now and a week earlier
         case when f.forecast_on then
           (select count(*) from public.quantity_items q
             where q.project_id = p.id and q.market_material_id is not null
               and exists (select 1 from public.market_material_prices mp
                            where mp.material_id = q.market_material_id
                              and (mp.approved_at at time zone 'Africa/Tripoli')::date
                                  between private.today_tripoli() - 6 and private.today_tripoli())) end as market_prices_new,
         case when f.forecast_on then usd.observed_on end as usd_rate_on,
         case when f.forecast_on then usd.lyd_per_unit end as usd_rate_lyd,
         case when f.forecast_on then (usd.lyd_per_unit - usd_before.lyd_per_unit)::numeric(12, 4) end as usd_rate_change_lyd
    from public.projects p
    join public.notification_settings s on s.project_id = p.id
    cross join (select coalesce((select ff.enabled from public.feature_flags ff where ff.module = 'forecast'), false) as forecast_on) f
    left join lateral (select r.observed_on, r.lyd_per_unit from public.market_rates r
                        where r.currency = 'USD' and r.rate_type = 'parallel' and r.observed_on <= private.today_tripoli()
                        order by r.observed_on desc limit 1) usd on true
    left join lateral (select r.lyd_per_unit from public.market_rates r
                        where r.currency = 'USD' and r.rate_type = 'parallel' and r.observed_on <= usd.observed_on - 7
                        order by r.observed_on desc limit 1) usd_before on true
   where p.status = 'active' and s.enabled and s.email is not null
     and s.weekday = private.weekday_code(private.today_tripoli())
     and not exists (select 1 from public.notification_log l
                      where l.project_id = p.id and l.status = 'sent'
                        and (l.sent_at at time zone 'Africa/Tripoli')::date = private.today_tripoli());

