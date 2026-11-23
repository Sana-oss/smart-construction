-- 0041: the share report's money totals agree with the dashboard (S06; FR-ID-04; owner's decisions of 23 Nov 2026).
--
-- «Spent» is ONE definition in this project (decision 2 of 14 Nov 2026): the money spent before using the app (projects.spent_before_lyd)
-- plus the expenses recorded in the app, added by the finance domain (totalSpent), never by SQL. share_money_v (0040) handed over the
-- recorded expenses only, so a share link would have shown less than the dashboard. It now also hands over spent_before_lyd (one column
-- at the end, so the view is replaced in place, its grants kept); the page adds the two with totalSpent. spent_lyd stays the sum of the
-- recorded expenses, and spent_in_period_lyd the expenses paid in the period (money spent before the app has no date).

create or replace view public.share_money_v with (security_barrier = true) as
  select p.total_budget_lyd as budget_lyd,
         (select coalesce(sum(e.amount_lyd), 0) from public.expenses e where e.project_id = p.id)::numeric(14, 3) as spent_lyd,
         case when private.share_period_from() is null then null
              else (select coalesce(sum(e.amount_lyd), 0) from public.expenses e
                     where e.project_id = p.id and e.paid_on between private.share_period_from() and private.share_period_to())::numeric(14, 3)
         end as spent_in_period_lyd,
         p.spent_before_lyd
    from public.projects p
   where p.id = private.share_project() and private.share_has('money');
