-- مداد السيرة — جدول التنبيهات
-- الصقه في Supabase → SQL Editor → Run

create table if not exists push_tokens (
  token      text primary key,
  platform   text default 'web',
  created_at timestamptz default now()
);

alter table push_tokens enable row level security;

-- أي زائر يقدر يسجّل جهازه، لكن لا أحد يقرأ القائمة إلا أنت
drop policy if exists pt_insert on push_tokens;
create policy pt_insert on push_tokens for insert with check (true);
drop policy if exists pt_admin on push_tokens;
create policy pt_admin on push_tokens for select using (is_admin());

grant insert on push_tokens to anon, authenticated;
grant select on push_tokens to authenticated;
