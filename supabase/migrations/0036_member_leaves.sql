-- 0036: a member leaves a project by themselves (3.11 «مغادرة المشروع»; owner's decision D11, slice 3, 22 Nov 2026).
--
-- Until now only the project's owner removed a member (0001 policy owner_manages_members, audited by 0035). A member may now delete THEIR OWN
-- membership row, and only that: the policy member_leaves says user_id = auth.uid(). The owner is not a member row, so cannot "leave".
--
-- Audit: the member's departure is logged as 'member_left' (user id, role, money flag). It is written by a BEFORE DELETE trigger, while the
-- row still exists and the caller is still a writer (an AFTER trigger would find them no longer a member, and private.log_audit refuses a
-- non-writer). A direct delete through the API is therefore audited the same way. The old 'viewer' (never offered, script-added) is not a
-- writer: it may leave, unlogged. The owner removing a member stays 'member_removed' (0035); neither trigger logs the other's case.

create policy member_leaves on public.project_members for delete using (user_id = auth.uid());

create function private.project_members_leave_audit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() = old.user_id and private.is_writer(old.project_id) then
    perform private.log_audit(old.project_id, 'project_members', 'member_left', jsonb_build_object(
      'user_id', old.user_id, 'role', old.role, 'can_see_money', old.can_see_money));
  end if;
  return old;
end;
$$;

revoke all on function private.project_members_leave_audit() from public;
create trigger project_members_leave_audit before delete on public.project_members
  for each row execute function private.project_members_leave_audit();
