-- 시안 A·B·C 저장용. 기존 schema.sql 적용 후 Supabase SQL Editor > Database에서 한 번 실행.
-- 기존 일정 테이블(calendar_events)은 바꾸지 않습니다.
begin;
create table public.calendar_drafts (
 id text primary key check (id ~ '^(19[0-9]{2}|20[0-9]{2}|21[0-9]{2}|2200)-(0[1-9]|1[0-2]):[ABC]$'),
 month text not null check (month = left(id, 7)),
 slot text not null check (slot = right(id, 1)),
 events jsonb not null default '[]'::jsonb check (jsonb_typeof(events) = 'array' and jsonb_array_length(events) <= 200),
 version integer not null default 1 check (version > 0)
);
alter table public.calendar_drafts enable row level security;
revoke all on public.calendar_drafts from anon, authenticated;
grant select, insert, update, delete on public.calendar_drafts to anon, authenticated;
create policy "Public draft read" on public.calendar_drafts for select to anon, authenticated using (true);
create policy "Public draft insert" on public.calendar_drafts for insert to anon, authenticated with check (version = 1);
create policy "Public draft update" on public.calendar_drafts for update to anon, authenticated using (true) with check (true);
create policy "Public draft delete" on public.calendar_drafts for delete to anon, authenticated using (true);
create trigger draft_version before update on public.calendar_drafts
for each row execute function public.check_calendar_version();
commit;
