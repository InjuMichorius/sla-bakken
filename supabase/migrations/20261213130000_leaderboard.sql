create or replace function public.get_leaderboard(p_limit integer default 10)
returns table (id uuid, name text, points integer, rank bigint)
language sql
security definer
set search_path = ''
stable
as $$
  with ranked as (
    select
      u.id,
      u.name,
      u.points,
      rank() over (order by u.points desc) as place,
      row_number() over (order by u.points desc, u.name asc, u.id asc) as position
    from public.users u
  )
  select r.id, r.name, r.points, r.place as rank
  from ranked r
  where r.position <= greatest(1, least(coalesce(p_limit, 10), 100))
     or r.id = (select auth.uid())
  order by r.position asc;
$$;

revoke all on function public.get_leaderboard(integer) from public, anon, authenticated;
grant execute on function public.get_leaderboard(integer) to authenticated;
