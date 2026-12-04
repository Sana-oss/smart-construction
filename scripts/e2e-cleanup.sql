-- Deletes the throwaway accounts created by the end-to-end tests (tests/e2e), and everything they own.
-- STAGING ONLY (rakeeza-staging). Run it in the Supabase SQL editor of the staging project, never on a real project.
--
-- An account is a test account only if BOTH are true (see tests/e2e/helpers.ts):
--   - its internal login name is 2189500XXXXX@phone.rakeeza.invalid (phone 09500XXXXX), and
--   - its full name is exactly 'حساب اختبار آلي'.
-- Deleting the auth user cascades to the profile, its project, phases, expenses and the rest (0001: on delete
-- cascade). outbox_events and audit_log keep only plain uuids (weak references), so their rows are deleted here.
--
-- Stored FILES are not deleted here: Supabase refuses to delete storage files with SQL ("use the Storage API").
-- The e2e tests remove their own files before they end (removeProjectFiles in tests/e2e/helpers.ts). To check
-- that none are left, run before this script:
--   select name from storage.objects where bucket_id = 'project-files'
--     and private.project_of_path(name) in (select p.id from public.projects p join auth.users u on u.id = p.owner_id
--       where u.email like '2189500%@phone.rakeeza.invalid' and u.raw_user_meta_data->>'full_name' = 'حساب اختبار آلي');

begin;

-- Share links (0033) point at their creator's profile without a cascade, and deleting one writes an audit row that only a project
-- member may write. So they are removed first with triggers off for this transaction (needs the postgres role, as the SQL editor has).
set local session_replication_role = replica;

create temporary table e2e_users on commit drop as
  select id from auth.users
  where email like '2189500%@phone.rakeeza.invalid'
    and raw_user_meta_data->>'full_name' = 'حساب اختبار آلي';

create temporary table e2e_projects on commit drop as
  select id from public.projects where owner_id in (select id from e2e_users);

delete from public.shared_reports where project_id in (select id from e2e_projects);
-- Project members (0034/0035) point at the profile of the owner who invited them (invited_by) without a cascade, so a test owner's
-- profile could not be deleted (found on 28 Nov 2026). Their rows go first, the same way.
delete from public.project_members where project_id in (select id from e2e_projects)
  or user_id in (select id from e2e_users) or invited_by in (select id from e2e_users);
set local session_replication_role = origin;
delete from public.outbox_events where project_id in (select id from e2e_projects);
delete from public.audit_log where project_id in (select id from e2e_projects) or actor_id in (select id from e2e_users);
-- Market prices (0052, tests/e2e/market.spec.ts) are global, so deleting the accounts would leave them (their author becomes null).
-- The test reviewer's suggestions and the prices made from them go first; the materials it added go after the accounts, once the
-- test projects' quantity lines that point at them are gone.
create temporary table e2e_market_materials on commit drop as
  select id from public.market_materials where created_by in (select id from e2e_users);
delete from public.market_material_prices where suggestion_id in
  (select id from public.market_price_suggestions where suggested_by in (select id from e2e_users))
  or material_id in (select id from e2e_market_materials);
delete from public.market_price_suggestions where suggested_by in (select id from e2e_users)
  or material_id in (select id from e2e_market_materials);
delete from auth.users where id in (select id from e2e_users);
delete from public.market_materials where id in (select id from e2e_market_materials);

-- How many test accounts were removed (0 is fine).
select count(*) as deleted_test_accounts from e2e_users;

commit;
