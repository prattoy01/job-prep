-- চাকরি প্রস্তুতি: Supabase SQL Editor-এ পুরোটা একবার Run করুন

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  email text not null default '',
  role text not null default 'student' check (role in ('student','admin'))
);
-- সব প্রশ্ন, টপিক নোট ও শব্দ (admin লেখে, লগইন করা সবাই পড়ে)
create table if not exists public.content (
  id int primary key check (id = 1),
  data jsonb not null default '{}',
  version int not null default 0
);
insert into public.content (id) values (1) on conflict do nothing;
-- প্রত্যেক student-এর অগ্রগতি
create table if not exists public.user_state (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

-- নতুন ব্যবহারকারী সবসময় student হিসেবে শুরু করে
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name',''), coalesce(new.email,''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
insert into public.profiles (id, name, email)
select id, coalesce(raw_user_meta_data->>'name',''), coalesce(email,'') from auth.users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.content enable row level security;
alter table public.user_state enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());
-- profiles-এ কোনো insert/update policy নেই, তাই কেউ নিজেকে admin বানাতে পারবে না
drop policy if exists "read content" on public.content;
create policy "read content" on public.content for select to authenticated using (true);
drop policy if exists "own state" on public.user_state;
create policy "own state" on public.user_state for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- শুধু admin প্রকাশ করতে পারে; পুরোনো কপি দিয়ে নতুন ডেটা মুছে ফেলা আটকায়
create or replace function public.publish_content(payload jsonb, base_version int) returns int
language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  if not public.is_admin() then raise exception 'শুধু admin প্রকাশ করতে পারে'; end if;
  if payload is null or jsonb_typeof(payload) <> 'object' then raise exception 'অবৈধ ডেটা ফরম্যাট'; end if;
  update public.content set data = payload, version = version + 1
    where id = 1 and version = base_version returning version into v;
  if v is null then raise exception 'অন্য কোথাও থেকে ডেটা বদলানো হয়েছে'; end if;
  return v;
end $$;

drop function if exists public.student_stats();
create function public.student_stats()
returns table (name text, email text, answered bigint, correct bigint, last_day text)
language sql stable security definer set search_path = '' as $$
  select p.name, p.email,
    coalesce((
      select sum(case when (x.value->>'n') ~ '^\d+$' then (x.value->>'n')::int else 0 end)
      from jsonb_each(case when jsonb_typeof(u.data->'cp_stat_v3') = 'object' then u.data->'cp_stat_v3' else '{}'::jsonb end) x
    ), 0)::bigint,
    coalesce((
      select sum(case when (x.value->>'c') ~ '^\d+$' then (x.value->>'c')::int else 0 end)
      from jsonb_each(case when jsonb_typeof(u.data->'cp_stat_v3') = 'object' then u.data->'cp_stat_v3' else '{}'::jsonb end) x
    ), 0)::bigint,
    (
      select max(d)
      from jsonb_array_elements_text(case when jsonb_typeof(u.data->'cp_days_v3') = 'array' then u.data->'cp_days_v3' else '[]'::jsonb end) d
    )
  from public.profiles p left join public.user_state u on u.user_id = p.id
  where public.is_admin() and p.role = 'student'
  order by 3 desc
$$;

revoke execute on function public.publish_content(jsonb, int), public.student_stats(), public.is_admin() from public, anon;
grant execute on function public.publish_content(jsonb, int), public.student_stats(), public.is_admin() to authenticated;
grant select on public.profiles, public.content to authenticated;
grant select, insert, update on public.user_state to authenticated;
