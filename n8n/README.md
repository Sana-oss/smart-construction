# The weekly report in n8n (3.21, FR-NTF-01..05)

> **Retired by decision D17 (6 Dec 2026).** The n8n Cloud trial ended and there is no budget for a plan, so the app itself now sends
> the report: `src/app/api/cron/weekly-report/route.ts` (Vercel Cron, 09:00, 13:00 and 17:00 Tripoli), same view, same role
> (`rakeeza_n8n` through `REPORTING_DATABASE_URL`), Gmail SMTP (`SMTP_USER`, `SMTP_APP_PASSWORD`). This folder is kept as the record
> of the earlier design and as a fallback; do not run both, or a report could go out twice.

n8n only **carries** the report (rules R5 and R7). Every number is computed by the database in the view `public.weekly_report_v`
(migration 0037). n8n can do exactly two things with the database:

1. read `public.weekly_report_v`, as the role `reporting_reader`;
2. call `reporting.log_weekly_report(project_id, 'sent' | 'failed', error)` to record the result of each mail.

It cannot read a table, cannot change anything else, and holds no secret in the workflow file. The view lists **only the projects due now**:
the report is switched on by the owner (`/weekly-report` in the app), it has an email, today is the owner's day (Africa/Tripoli), and it was
not sent yet today. A failed mail stays due, so the next run of the same day tries again; a sent one is not repeated.

## What is in this folder

- `weekly-report.workflow.json`: the workflow to import. Five nodes: a schedule (09:00, 13:00 and 17:00 Libya time: the second and third
  runs are the retries), «Read due reports», «Send the report (Gmail)» (3 tries, 5 s apart), «Log: sent», «Log: failed».

## Setup (once, by the team; nothing secret goes into the repository or into a chat)

1. **A login for n8n in Supabase.** The role `rakeeza_n8n` (a member of `reporting_reader`, nothing else) already exists on staging, with
   no password anyone knows. In the Supabase dashboard of the project, SQL editor, give it one (choose a long password and keep it only in
   n8n's credential; never in the repository or a chat):

   ```sql
   alter role rakeeza_n8n password 'CHOOSE-A-LONG-PASSWORD';
   ```

   On another Supabase project, create it first: `create role rakeeza_n8n login; grant reporting_reader to rakeeza_n8n;`
2. **The database credential in n8n** (Credentials → New → Postgres), named exactly `Rakeeza reporting (read-only)`:
   - Host: the **Session pooler** host from Supabase (Project → Connect → Session pooler), for example `aws-0-<region>.pooler.supabase.com`
   - Database: `postgres` · Port: `5432` · User: `rakeeza_n8n.<project-ref>` (the pooler needs the project ref after a dot)
   - Password: the one chosen above · SSL: `require`, with Supabase's CA certificate (Project Settings → Database → SSL Configuration →
     Download certificate) pasted into «CA Certificate»
3. **The mail credential in n8n**: Gmail through Google sign-in (n8n Cloud could not reach Gmail's SMTP on 465 or 587: connection timeout,
   22 Nov 2026). In the node «Send the report (Gmail)», Credential → Create new → Gmail OAuth2 API → «Sign in with Google» with the sending
   account. No password is typed anywhere.
4. **The workflow** is already in the team's n8n Cloud as «Rakeeza weekly report (3.21)» (created from this file on 22 Nov 2026; on another
   n8n, import `weekly-report.workflow.json`). Attach the two credentials to its nodes, then, in the node «Send the report»:
   - the mail goes from the Google account signed in above, named «ركيزة»;
   - the links in the text point to the published app `https://rakeeza-eight.vercel.app` (change them if the app moves).
5. **Try it**: in the app, as an owner, open «المزيد» → «التقرير الأسبوعي», switch it on with your own email and **today** as the day, save;
   in n8n press «Test workflow». The mail arrives, and «آخر الرسائل» in the app shows «أُرسل». Press it again: nothing is sent (already sent
   today). Then **activate** the workflow.

## Status (22 Nov 2026)

Live in the team's n8n Cloud as «Rakeeza weekly report (3.21)», active. Tried with a real mail from the staging project «test» (sent, logged,
not repeated the same day). The role `rakeeza_n8n` exists on staging. Checked on 23 Nov: the scheduled runs come at 09:00, 13:00 and 17:00 Libya time (07:00, 11:00, 15:00 UTC), all successful.
On 22 Nov (migration 0039, 3.23) the mail gained two lines, in the repository file and in the live workflow (re-published): phases finished this
week without a complete handover, and materials consumed over the allowance by the latest stock count.

On 5 Dec (migration 0055) the mail caught up with the app: the budget (spent, remaining, share, as on the dashboard), this week's pours, the quantity lines whose market material got a newly approved price, the market dollar and its weekly change (these two only while the feature flag `forecast` is on), and a link to the completion card `/decision`. The live workflow must be re-published with the new text **after** 0055 is applied (an older view has no such columns). Done on 5 Dec: 0055 applied to staging, then the live workflow re-published.

## When something goes wrong

- A mail that fails is logged «فشل الإرسال» (the owner sees it in the app) and tried again at the next run of the same day.
- If n8n is down, the app keeps working (NFR-REL-02): nothing in the app waits for n8n.
- If the password leaks: `alter role rakeeza_n8n password '...'` with a new one, then update the n8n credential. To cut n8n off completely:
  `drop role rakeeza_n8n;`.
