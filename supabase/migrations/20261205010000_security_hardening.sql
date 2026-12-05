-- Security hardening for FlowBoard. Does not modify existing rows.

-- 1. Remove table privileges the app never uses. TRUNCATE in particular is not covered by RLS.
revoke truncate, trigger, references on public.boards, public.cards, public.board_members from authenticated, anon, public;

-- 2. Internal helper functions: nobody signed out may run them.
revoke execute on function private.handle_new_board() from public, anon;
revoke execute on function private.is_board_member(uuid) from public, anon;
revoke execute on function private.is_board_owner(uuid) from public, anon;
revoke execute on function public.add_board_member(uuid, text) from public, anon;
revoke execute on function public.list_board_members(uuid) from public, anon;

-- 3. Size limits so one user can't fill the database with huge text. NOT VALID = applies to new writes only.
alter table public.cards add constraint cards_title_length check (char_length(title) <= 500) not valid;
alter table public.cards add constraint cards_assignee_length check (char_length(assignee) <= 320) not valid;

-- 4. Rate-limit invites, so the invite form can't be used to test thousands of emails for existing accounts.
create table if not exists private.invite_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists invite_attempts_user_time on private.invite_attempts (user_id, created_at);
alter table private.invite_attempts enable row level security; -- no policies: only the function below can use it
revoke all on private.invite_attempts from public, anon, authenticated;

create or replace function public.add_board_member(p_board_id uuid, p_email text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid;
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  if not exists (select 1 from public.boards where id = p_board_id and owner_id = v_uid) then
    raise exception 'Only the board owner can invite members';
  end if;

  delete from private.invite_attempts where created_at < now() - interval '1 day';
  if (select count(*) from private.invite_attempts where user_id = v_uid and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Too many invites in the last hour. Please try again later.';
  end if;
  insert into private.invite_attempts (user_id) values (v_uid);

  select id into v_user_id from auth.users where lower(email) = lower(trim(p_email));
  if v_user_id is null then
    raise exception 'No account with that email yet. Ask them to sign up first.';
  end if;
  insert into public.board_members (board_id, user_id, role)
  values (p_board_id, v_user_id, 'member')
  on conflict (board_id, user_id) do nothing;
end;
$function$;
revoke execute on function public.add_board_member(uuid, text) from public, anon;
grant execute on function public.add_board_member(uuid, text) to authenticated;
