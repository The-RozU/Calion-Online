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

alter table public.calion_online_heroes
 add column task_id int, add column ready_at timestamptz,
 add column energy_at timestamptz not null default now();

alter table public.calion_online_heroes add column points int not null default 0;
alter table public.calion_online_heroes add column gear int[] not null default '{1,4}', add column weapon int not null default 0, add column armor int not null default 0, add column potions int not null default 2;

alter table public.calion_online_heroes add column wins int not null default 0;
alter table public.calion_online_heroes add column kills int[] not null default '{0,0,0,0}', add column honors int[] not null default '{}';
create or replace function public.calion_orders(choice int default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 h public.calion_online_heroes;
 t timestamptz;
 ticks int;
 idx int:=choice%10;
 price int;
 dmg int;
 rounds int;
 loss int;
 bonus int;
 victory boolean;
 report jsonb:='{}';

begin
 select * into strict h from public.calion_online_heroes where owner_id=auth.uid() for update;
 t:=clock_timestamp();
 ticks:=floor(extract(epoch from (t-h.energy_at))/1800);
 h.energy:=least(100,h.energy+ticks);
 h.energy_at:=case when h.energy=100 then t else h.energy_at+ticks*interval '30 min' end;
 if choice=-1 then
   if h.ready_at is null or t<h.ready_at then raise exception 'not_ready'; end if;
   h.coins:=h.coins+(array[10,24,45])[h.task_id];
   h.xp:=h.xp+(array[15,32,55])[h.task_id];
   h.task_id:=null;
   h.ready_at:=null;
 elsif choice between 1 and 3 then
   if h.task_id is not null or h.energy<(array[1,2,4])[choice] then raise exception 'busy_or_tired'; end if;
   h.task_id:=choice;
   h.energy:=h.energy-(array[1,2,4])[choice];
   h.ready_at:=t+(array[10,25,45])[choice]*interval '1 minute';
 elsif choice between 11 and 14 then
   if h.points<1 then raise exception 'no_points'; end if;
   h.points:=h.points-1;
   case idx
    when 1 then h.strength:=h.strength+1;
    when 2 then h.dexterity:=h.dexterity+1;
    when 3 then h.intelligence:=h.intelligence+1;
    when 4 then h.endurance:=h.endurance+1;
   end case;
 elsif choice between 21 and 26 then
   if not (idx=any(h.gear)) then raise exception 'missing'; end if;
   if idx<4 then h.weapon:=case when h.weapon=idx then 0 else idx end;
   else h.armor:=case when h.armor=idx then 0 else idx end; end if;
 elsif choice=27 then
   if h.health>=100 or h.potions<1 then raise exception 'no_heal'; end if;
   h.health:=least(100,h.health+40);
   h.potions:=h.potions-1;
 elsif choice between 31 and 37 then
   price:=(array[10,35,110,10,40,120,6])[idx];
   if h.coins<price or idx=any(h.gear) or h.level<(array[1,1,3,1,2,3,1])[idx] then raise exception 'unavailable'; end if;
   h.coins:=h.coins-price;
   if idx=7 then h.potions:=h.potions+1; else h.gear:=array_append(h.gear,idx); end if;
 elsif choice between 41 and 44 then
   if h.level<idx or h.energy<idx+1 or h.health<1 then raise exception 'unavailable'; end if;
   h.energy:=h.energy-idx-1;
   bonus:=(array[0,2,5,10])[h.weapon+1];
   dmg:=h.strength+h.dexterity/2+h.intelligence/2+bonus;
   rounds:=ceil((array[35,68,110,160])[idx]::numeric/dmg);
   loss:=greatest(1,(array[6,10,15,19])[idx]-h.endurance/2-(array[0,1,2,3])[greatest(1,h.armor-2)]);
   victory:=h.health>(rounds-1)*loss;
   report:=jsonb_build_object('victory',victory,'rounds',least(rounds,ceil(h.health::numeric/loss)),'damage',dmg,'hit',loss);
   h.health:=greatest(0,h.health-(rounds-1)*loss);
   if victory then
    h.wins:=h.wins+1;
    h.kills[idx]:=h.kills[idx]+1;
    h.xp:=h.xp+(array[12,24,40,65])[idx];
    h.coins:=h.coins+(array[5,11,19,30])[idx];
   end if;
 elsif choice between 51 and 54 then
   if idx=any(h.honors) or h.kills[idx]<(array[3,3,2,1])[idx] then raise exception 'not_earned'; end if;
   h.honors:=array_append(h.honors,idx);
   h.coins:=h.coins+10*idx;
   h.xp:=h.xp+15*idx;
 elsif choice=45 then
   if h.health>=100 or h.energy<1 then raise exception 'unavailable'; end if;
   h.health:=least(100,h.health+25);
   h.energy:=h.energy-1;
 end if;
 while h.xp>=50*(h.level+1) loop
   h.xp:=h.xp-50*(h.level+1);
   h.level:=h.level+1;
   h.points:=h.points+3;
   h.health:=100;
   ticks:=1;
 end loop;
 if choice<>0 or ticks>0 then
   update public.calion_online_heroes set kills=h.kills,honors=h.honors,health=h.health,points=h.points,level=h.level,strength=h.strength,dexterity=h.dexterity,intelligence=h.intelligence,endurance=h.endurance,gear=h.gear,weapon=h.weapon,armor=h.armor,potions=h.potions,wins=h.wins,energy=h.energy,energy_at=h.energy_at,coins=h.coins,xp=h.xp,task_id=h.task_id,ready_at=h.ready_at where owner_id=h.owner_id;
 end if;
 return to_jsonb(h)||report||jsonb_build_object('server_ms',floor(extract(epoch from t)*1000));
end $$;
revoke all on function public.calion_orders(int) from public,anon;
grant execute on function public.calion_orders(int) to authenticated;

create function public.calion_ranking(page_no integer default 0)
returns table (place bigint, name text, portrait smallint, level integer, xp integer, wins integer, weapon integer, armor integer)
language sql stable security definer set search_path='' as $$
 select row_number() over (order by h.level desc,h.xp desc,h.wins desc,h.name),
 h.name,h.portrait,h.level,h.xp,h.wins,h.weapon,h.armor
 from public.calion_online_heroes h
 order by 1 limit 11 offset greatest(0,page_no::bigint)*10
$$;
revoke all on function public.calion_ranking(integer) from public;
grant execute on function public.calion_ranking(integer) to anon,authenticated;

create table public.calion_duels(
 challenger uuid not null references public.calion_online_heroes(owner_id) on delete cascade,
 opponent uuid not null references public.calion_online_heroes(owner_id) on delete cascade,
 fought date not null default (now() at time zone 'Europe/Warsaw')::date,
 happened timestamptz not null default now(),
 outcome smallint not null check (outcome between -1 and 1),
 primary key(challenger,opponent,fought),
 check(challenger<>opponent)
);
alter table public.calion_duels enable row level security;
revoke all on public.calion_duels from public,anon,authenticated;

create function public.calion_arena(rival text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 a public.calion_online_heroes;
 b public.calion_online_heroes;
 attack_a int;
 attack_b int;
 result int;
 history jsonb;
begin
 select * into strict a from public.calion_online_heroes where owner_id=auth.uid();
 if rival is not null then
   select * into strict b from public.calion_online_heroes where name=rival;
   if a.owner_id=b.owner_id then raise exception 'self'; end if;
   attack_a:=greatest(1,a.strength+a.dexterity/2+a.intelligence/2+(array[0,2,5,10])[a.weapon+1]-b.endurance/2-greatest(0,b.armor-3));
   attack_b:=greatest(1,b.strength+b.dexterity/2+b.intelligence/2+(array[0,2,5,10])[b.weapon+1]-a.endurance/2-greatest(0,a.armor-3));
   result:=sign(ceil(100.0/attack_b)-ceil(100.0/attack_a));
   insert into public.calion_duels(challenger,opponent,outcome) values(a.owner_id,b.owner_id,result)
    on conflict do nothing;
   if not found then return jsonb_build_object('repeat',true); end if;
 end if;
 select coalesce(jsonb_agg(row_to_json(log) order by log.happened desc),'[]'::jsonb) into history
 from (select d.happened,h.name,case when d.challenger=a.owner_id then d.outcome else -d.outcome end as score,
   d.challenger=a.owner_id as initiated
   from public.calion_duels d join public.calion_online_heroes h on h.owner_id=case when d.challenger=a.owner_id then d.opponent else d.challenger end
   where a.owner_id in (d.challenger,d.opponent) order by d.happened desc limit 10) log;
 return jsonb_build_object('score',result,'history',history);
end $$;
revoke all on function public.calion_arena(text) from public,anon;
grant execute on function public.calion_arena(text) to authenticated;

create table public.calion_bot_roster(
 name text primary key, portrait smallint not null, initial_xp int not null,
 pace int not null, style text not null, started timestamptz not null default now()
);
create table public.calion_bot_duels(
 challenger uuid references public.calion_online_heroes(owner_id) on delete cascade,
 rival_name text references public.calion_bot_roster(name),
 fought date not null default (now() at time zone 'Europe/Warsaw')::date,
 happened timestamptz not null default now(), outcome smallint not null,
 primary key(challenger,rival_name,fought)
);
alter table public.calion_bot_roster enable row level security;
alter table public.calion_bot_duels enable row level security;
revoke all on public.calion_bot_roster,public.calion_bot_duels from public,anon,authenticated;
insert into public.calion_bot_roster(name,portrait,initial_xp,pace,style) values
 ('Tobin Kret [BOT]',0,48,180,'guard'),
 ('Mira Iskra [BOT]',1,148,125,'swift'),
 ('Borin Kruk [BOT]',2,305,155,'guard'),
 ('Nera Zmierzch [BOT]',3,515,115,'magic'),
 ('Rovan Szary [BOT]',0,780,140,'blade');

create function public.calion_bots()
returns table(name text,portrait smallint,level integer,xp integer,wins integer,weapon integer,armor integer,strength integer,dexterity integer,intelligence integer,endurance integer)
language sql stable set search_path='' as $$
 with activity as (
 select r.*, r.initial_xp+12*greatest(0,floor(extract(epoch from (now()-r.started))/(60*r.pace)))::int as total
 from public.calion_bot_roster r
 ), progress as (
 select a.*,floor((sqrt(9+4*a.total/25.0)-1)/2)::int as lvl from activity a
 )
 select p.name,p.portrait,lvl,total-25*(lvl-1)*(lvl+2),total/12,
 case when lvl>=5 then 3 when lvl>=2 then 2 else 1 end,
 case when lvl>=4 then 6 when lvl>=2 then 5 else 4 end,
 5+(lvl-1)*case style when 'blade' then 3 when 'magic' then 0 else 1 end,
 5+case when style='swift' then 2*(lvl-1) else 0 end,
 5+case when style='magic' then 2*(lvl-1) else 0 end,
 5+(lvl-1)*case style when 'guard' then 2 when 'magic' then 1 else 0 end
 from progress p
$$;
revoke all on function public.calion_bots() from public,anon,authenticated;
create or replace function public.calion_ranking(page_no integer default 0)
returns table (place bigint, name text, portrait smallint, level integer, xp integer, wins integer, weapon integer, armor integer)
language sql stable security definer set search_path='' as $$
 select row_number() over (order by h.level desc,h.xp desc,h.wins desc,h.name),
 h.name,h.portrait,h.level,h.xp,h.wins,h.weapon,h.armor
 from (
 select name,portrait,level,xp,wins,weapon,armor from public.calion_online_heroes
 union all select name,portrait,level,xp,wins,weapon,armor from public.calion_bots()
 ) h
 order by 1 limit 11 offset greatest(0,page_no::bigint)*10
$$;
create or replace function public.calion_arena(rival text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 a public.calion_online_heroes;
 b record;
 bot boolean:=right(rival,5)='[BOT]';
 attack_a int;
 attack_b int;
 result int;
 history jsonb;
begin
 select * into strict a from public.calion_online_heroes where owner_id=auth.uid();
 if rival is not null then
   if bot then
     select null::uuid as owner_id, bots.* into strict b from public.calion_bots() bots where bots.name=rival;
   else
     select * into strict b from public.calion_online_heroes where name=rival;
   end if;
   if a.owner_id=b.owner_id then raise exception 'self'; end if;
   attack_a:=greatest(1,a.strength+a.dexterity/2+a.intelligence/2+(array[0,2,5,10])[a.weapon+1]-b.endurance/2-greatest(0,b.armor-3));
   attack_b:=greatest(1,b.strength+b.dexterity/2+b.intelligence/2+(array[0,2,5,10])[b.weapon+1]-a.endurance/2-greatest(0,a.armor-3));
   result:=sign(ceil(100.0/attack_b)-ceil(100.0/attack_a));
   if bot then
     insert into public.calion_bot_duels(challenger,rival_name,outcome) values(a.owner_id,rival,result)
      on conflict do nothing;
   else
     insert into public.calion_duels(challenger,opponent,outcome) values(a.owner_id,b.owner_id,result)
    on conflict do nothing;
   end if;
   if not found then return jsonb_build_object('repeat',true); end if;
 end if;
 select coalesce(jsonb_agg(row_to_json(log) order by log.happened desc),'[]'::jsonb) into history
 from (select d.happened,h.name,case when d.challenger=a.owner_id then d.outcome else -d.outcome end as score,
   d.challenger=a.owner_id as initiated
   from public.calion_duels d join public.calion_online_heroes h on h.owner_id=case when d.challenger=a.owner_id then d.opponent else d.challenger end
   where a.owner_id in (d.challenger,d.opponent) 
   union all select bd.happened,bd.rival_name,bd.outcome::int,true from public.calion_bot_duels bd where challenger=a.owner_id
   order by happened desc limit 10) log;
 return jsonb_build_object('score',result,'history',history);
end $$;
