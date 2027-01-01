-- HABIB AI — Supabase schema, Row Level Security and secure reward RPC.
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Design rule: the client may READ its own rows. Currency, rewards and business
-- transactions are written only by the server (service role / Edge Function / RPC).

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 24),
  language text not null default 'en' check (language in ('en', 'ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.player_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  level int not null default 1 check (level >= 1),
  xp int not null default 0 check (xp >= 0),
  position jsonb not null default '{"x":5,"z":7}',
  distance_walked numeric not null default 0 check (distance_walked >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.player_currency (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coins int not null default 30 check (coins >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.player_inventory (
  user_id uuid references auth.users(id) on delete cascade,
  item_id text not null,
  quantity int not null default 0 check (quantity >= 0),
  primary key (user_id, item_id)
);

create table if not exists public.player_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  quality text not null default 'medium' check (quality in ('low', 'medium', 'high')),
  sound boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.missions (
  id text primary key,
  category text not null check (category in ('learning', 'business', 'community')),
  title_en text not null,
  title_ar text not null,
  description_en text not null,
  description_ar text not null,
  difficulty int not null default 1 check (difficulty between 1 and 5),
  reward_xp int not null default 0 check (reward_xp >= 0),
  reward_coins int not null default 0 check (reward_coins >= 0)
);

create table if not exists public.mission_progress (
  user_id uuid references auth.users(id) on delete cascade,
  mission_id text references public.missions(id) on delete cascade,
  state text not null default 'active' check (state in ('active', 'completed', 'claimed')),
  updated_at timestamptz not null default now(),
  primary key (user_id, mission_id)
);

create table if not exists public.learning_progress (
  user_id uuid references auth.users(id) on delete cascade,
  lab_id text not null check (lab_id in ('math', 'english', 'tech', 'design')),
  passed boolean not null default false,
  skill_level int not null default 0 check (skill_level >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, lab_id)
);

create table if not exists public.achievements (
  user_id uuid references auth.users(id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table if not exists public.cafe_business (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_open boolean not null default false,
  level int not null default 1 check (level >= 1),
  day int not null default 1 check (day >= 1),
  sales int not null default 0 check (sales >= 0),
  expenses int not null default 0 check (expenses >= 0),
  orders_served int not null default 0 check (orders_served >= 0),
  satisfaction int not null default 100 check (satisfaction between 0 and 100),
  prices jsonb not null default '{"lahmajun":8,"bun":5,"milktea":4,"whitecoffee":4}',
  updated_at timestamptz not null default now()
);

create table if not exists public.cafe_orders (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null check (product_id in ('lahmajun', 'bun', 'milktea', 'whitecoffee')),
  price int not null check (price between 1 and 20),
  status text not null default 'served' check (status in ('pending', 'served', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.cafe_inventory (
  user_id uuid references auth.users(id) on delete cascade,
  ingredient_id text not null,
  quantity int not null default 0 check (quantity >= 0),
  primary key (user_id, ingredient_id)
);

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  language text not null default 'en' check (language in ('en', 'ar')),
  message text not null check (char_length(message) between 1 and 500),
  reply text not null,
  source text not null default 'llm',
  created_at timestamptz not null default now()
);

-- Optional cloud save for the web MVP. One row per user: the whole game snapshot as JSON.
-- The client writes only its own row; this mirrors the device save, it does not grant rewards.
create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.player_progress enable row level security;
alter table public.player_currency enable row level security;
alter table public.player_inventory enable row level security;
alter table public.player_settings enable row level security;
alter table public.missions enable row level security;
alter table public.mission_progress enable row level security;
alter table public.learning_progress enable row level security;
alter table public.achievements enable row level security;
alter table public.cafe_business enable row level security;
alter table public.cafe_orders enable row level security;
alter table public.cafe_inventory enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.player_saves enable row level security;

-- Profiles: owner can read and update the display fields.
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Progress (level, XP, distance) is read-only for the client. Only the server or the reward RPC may write it.
create policy "progress_read_own" on public.player_progress for select using (auth.uid() = user_id);
-- Settings and cosmetic inventory hold no rewards, so the owner may write them.
create policy "settings_own" on public.player_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "inventory_own" on public.player_inventory for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "mission_progress_read_own" on public.mission_progress for select using (auth.uid() = user_id);
create policy "learning_progress_read_own" on public.learning_progress for select using (auth.uid() = user_id);
create policy "achievements_read_own" on public.achievements for select using (auth.uid() = user_id);
create policy "cafe_business_read_own" on public.cafe_business for select using (auth.uid() = user_id);
create policy "cafe_orders_read_own" on public.cafe_orders for select using (auth.uid() = user_id);
create policy "cafe_inventory_read_own" on public.cafe_inventory for select using (auth.uid() = user_id);
create policy "ai_conversations_read_own" on public.ai_conversations for select using (auth.uid() = user_id);
-- Cloud save: the owner may read, insert and update only their own snapshot.
create policy "player_saves_select_own" on public.player_saves for select using (auth.uid() = user_id);
create policy "player_saves_insert_own" on public.player_saves for insert with check (auth.uid() = user_id);
create policy "player_saves_update_own" on public.player_saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Currency is read-only for the client. Writes happen through the reward RPC or service role.
create policy "currency_read_own" on public.player_currency for select using (auth.uid() = user_id);

-- Mission catalogue is public (read only). No client write policies exist for it.
create policy "missions_public_read" on public.missions for select using (true);

-- ---------- New user bootstrap ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name) values (new.id, null) on conflict do nothing;
  insert into public.player_progress (user_id) values (new.id) on conflict do nothing;
  insert into public.player_currency (user_id, coins) values (new.id, 30) on conflict do nothing;
  insert into public.player_settings (user_id) values (new.id) on conflict do nothing;
  insert into public.cafe_business (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Authoritative reward claim ----------
-- The server reads reward amounts from the missions table, never from the client.
create or replace function public.claim_mission_reward(p_mission_id text)
returns table (new_coins int, new_xp int, new_level int)
language plpgsql
security definer set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_mission public.missions%rowtype;
  v_state text;
  v_coins int;
  v_xp int;
  v_level int;
begin
  if v_user is null then raise exception 'not_authenticated'; end if;

  select * into v_mission from public.missions where id = p_mission_id;
  if not found then raise exception 'unknown_mission'; end if;

  select state into v_state from public.mission_progress
    where user_id = v_user and mission_id = p_mission_id for update;

  if v_state is null then
    insert into public.mission_progress (user_id, mission_id, state)
      values (v_user, p_mission_id, 'completed');
  elsif v_state = 'claimed' then
    raise exception 'already_claimed';
  else
    update public.mission_progress set state = 'completed', updated_at = now()
      where user_id = v_user and mission_id = p_mission_id;
  end if;

  update public.player_currency set coins = coins + v_mission.reward_coins, updated_at = now()
    where user_id = v_user returning coins into v_coins;
  update public.player_progress set xp = xp + v_mission.reward_xp, updated_at = now()
    where user_id = v_user returning xp into v_xp;

  -- Level curve matches the game: xp needed = 60 + (level - 1) * 40.
  select level into v_level from public.player_progress where user_id = v_user;
  loop
    exit when v_xp < (60 + (v_level - 1) * 40);
    v_xp := v_xp - (60 + (v_level - 1) * 40);
    v_level := v_level + 1;
  end loop;
  update public.player_progress set xp = v_xp, level = v_level, updated_at = now() where user_id = v_user;

  update public.mission_progress set state = 'claimed', updated_at = now()
    where user_id = v_user and mission_id = p_mission_id;

  return query select v_coins, v_xp, v_level;
end;
$$;

-- The function pays a reward without checking the mission condition, so only the server
-- (service role, for example an Edge Function) may call it. Signed-in clients must not.
revoke all on function public.claim_mission_reward(text) from public;
revoke all on function public.claim_mission_reward(text) from authenticated;
grant execute on function public.claim_mission_reward(text) to service_role;

-- ---------- Mission seed ----------
insert into public.missions (id, category, title_en, title_ar, description_en, description_ar, difficulty, reward_xp, reward_coins) values
  ('m_explore', 'community', 'Explore HABIB World', 'استكشف عالم حبيب', 'Walk 20 metres through the town.', 'امشِ ٢٠ متراً في البلدة.', 1, 10, 5),
  ('m_math', 'learning', 'Coffee Order Math', 'رياضيات طلبات المقهى', 'Pass a Mathematics Lab assessment.', 'انجح في تقييم مختبر الرياضيات.', 2, 40, 15),
  ('m_english', 'learning', 'Speak to a Customer', 'تحدث مع زبون', 'Pass an English Class assessment.', 'انجح في تقييم صف الإنجليزية.', 2, 40, 15),
  ('m_tech', 'learning', 'First Code Steps', 'أول خطوات البرمجة', 'Pass a Computer Lab assessment.', 'انجح في تقييم مختبر الحاسوب.', 2, 40, 15),
  ('m_design', 'learning', 'Design a Brand', 'صمّم علامة تجارية', 'Pass a Creative Design assessment.', 'انجح في تقييم التصميم الإبداعي.', 2, 40, 15),
  ('m_cafe', 'business', 'Open the Café', 'افتح المقهى', 'Open HABIB Coffee & Kitchen and serve 3 orders.', 'افتح مقهى حبيب وقدّم ٣ طلبات.', 2, 50, 20),
  ('m_ai', 'learning', 'Ask HABIB', 'اسأل حبيب', 'Talk to HABIB AI and ask for guidance.', 'تحدث مع حبيب واطلب الإرشاد.', 1, 30, 10),
  ('m_master', 'learning', 'HABIB Master', 'بطل عالم حبيب', 'Pass all four labs and serve 5 café orders.', 'انجح في المختبرات الأربعة وقدّم ٥ طلبات.', 4, 120, 50)
on conflict (id) do nothing;
