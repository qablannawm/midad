-- مداد السيرة — قاعدة البيانات
-- الصقه كاملاً في Supabase → SQL Editor → Run

-- ١) الحلقات
create table if not exists episodes (
  id           text primary key,
  ord          int  not null,
  part         int  not null default 0,
  title        text not null,
  age_a        int,
  age_b        int,
  when_txt     text default '',
  hook         text default '',
  yt           text default '',
  optional     boolean default false,
  published    boolean default false,   -- تُفتح للمتابعين عند true
  kids_ready   boolean default false,   -- نسخة الأطفال جاهزة
  published_at timestamptz
);

-- ٢) المواضيع داخل كل حلقة
create table if not exists beats (
  episode_id text references episodes(id) on delete cascade,
  idx        int  not null,
  icon       text default 'book',
  src        text default 'ih',
  title      text not null,
  summary    text default '',
  body       text default '',           -- نص الكبار
  quote      text default '',
  ref        text default '',
  words      jsonb default '[]',          -- [["كلمة","معناها"], ...]
  age        text default '',
  kid_title  text default '',
  kid_body   text default '',            -- نص الأطفال
  kid_image  text default '',            -- رابط الصورة
  kid_prompt text default '',            -- وصف الصورة للتوليد
  updated_at timestamptz default now(),
  primary key (episode_id, idx)
);

-- ٣) المشرفون (أنت)
create table if not exists admins (uid uuid primary key);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from admins where uid = auth.uid()) $$;

-- ٤) الصلاحيات (Row Level Security)
alter table episodes enable row level security;
alter table beats    enable row level security;
alter table admins   enable row level security;

-- الكل يرى قائمة الحلقات (المقفلة تظهر بقفل)
drop policy if exists ep_read on episodes;
create policy ep_read on episodes for select using (true);
drop policy if exists ep_write on episodes;
create policy ep_write on episodes for all using (is_admin()) with check (is_admin());

-- المحتوى يظهر فقط لو الحلقة منشورة، أو لك أنت
drop policy if exists bt_read on beats;
create policy bt_read on beats for select using (
  is_admin() or exists (select 1 from episodes e where e.id = episode_id and e.published)
);
drop policy if exists bt_write on beats;
create policy bt_write on beats for all using (is_admin()) with check (is_admin());

drop policy if exists ad_read on admins;
create policy ad_read on admins for select using (uid = auth.uid());

-- ٥) صلاحيات الوصول للجداول عبر التطبيق
grant select on episodes, beats to anon, authenticated;
grant insert, update, delete on episodes, beats to authenticated;
grant select on admins to authenticated;
grant execute on function is_admin() to anon, authenticated;

-- صور الأطفال تُحفظ في مجلد img داخل GitHub (مجاناً، بدون استهلاك حصة Supabase)
