-- Manual card order within a column (drag and drop).
-- Existing cards keep their current order (by creation time);
-- cards inserted without a position go to the bottom of their column.
alter table public.cards add column if not exists position double precision;
update public.cards set position = extract(epoch from created_at) where position is null;
alter table public.cards alter column position set default extract(epoch from clock_timestamp());
alter table public.cards alter column position set not null;
create index if not exists cards_board_column_position on public.cards (board_id, column_id, position);
