create table public.calion_online_heroes (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 24 and name = trim(name) and name ~ '^[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+([ -][A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+)*$'),
  portrait smallint not null check (portrait between 0 and 3),
  level integer not null default 1,
  xp integer not null default 0,
  health integer not null default 100,
  energy integer not null default 100,
  coins integer not null default 50,
  strength integer not null default 5,
  dexterity integer not null default 5,
  intelligence integer not null default 5,
  endurance integer not null default 5,
  created_at timestamptz not null default now()
);
create unique index online_hero_name on public.calion_online_heroes (lower(name));
alter table public.calion_online_heroes enable row level security;
revoke all on public.calion_online_heroes from public, anon, authenticated;
grant select, insert(name, portrait) on public.calion_online_heroes to authenticated;
create policy read_my_hero on public.calion_online_heroes for select to authenticated using ((select auth.uid()) = owner_id);
create policy create_my_hero on public.calion_online_heroes for insert to authenticated with check ((select auth.uid()) = owner_id);
