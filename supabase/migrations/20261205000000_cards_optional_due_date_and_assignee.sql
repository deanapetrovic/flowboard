-- Applied to the FlowBoard Supabase project on 2026-12-05.
-- Lets cards be created with only a title: due date and assignee become optional.
alter table public.cards alter column due_date drop not null;
alter table public.cards drop constraint if exists cards_assignee_check;
