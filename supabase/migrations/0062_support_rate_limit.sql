-- 0062: at most 5 support messages per user per hour (FR-NTF-08; owner's decision of 7 Dec 2026, change register).
--
-- Without a limit one signed-in user could send hundreds of messages: the team's mailbox fills up and Google may stop the Gmail account
-- that also sends the weekly report and the daily alerts (D17, D18). The limit lives in the database so no client can go around it.
--
-- 1. private.support_requests_stamp (0061) is replaced: before stamping the sender and the time it counts the sender's messages of the
--    last hour and refuses a sixth with SQLSTATE 'RK429' (the app shows «أرسلت رسائل كثيرة…»). The count reads only the sender's own
--    rows, which RLS (0061) lets them read. A transaction lock per user makes two messages sent at the same moment count one after the other.
-- 2. The number 5 is written once here; SUPPORT_HOURLY_LIMIT in notifications/domain/support.ts mirrors it for the message text only.

create or replace function private.support_requests_stamp()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_recent int;
begin
  new.sender_id := auth.uid();
  new.created_at := now();
  perform pg_advisory_xact_lock(hashtext('support_requests:' || new.sender_id::text));
  select count(*) into v_recent
    from public.support_requests
    where sender_id = new.sender_id and created_at > now() - interval '1 hour';
  if v_recent >= 5 then
    raise exception 'too many support messages in the last hour' using errcode = 'RK429';
  end if;
  return new;
end;
$$;
revoke all on function private.support_requests_stamp() from public;
