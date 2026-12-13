create or replace function public.get_public_profile(p_user_id uuid)
returns table (id uuid, name text, points integer, games_played integer, first_login timestamptz, rank bigint)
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
      u.games_played,
      u.first_login,
      rank() over (order by u.points desc) as place
    from public.users u
  )
  select r.id, r.name, r.points, r.games_played, r.first_login, r.place as rank
  from ranked r
  where r.id = p_user_id;
$$;

revoke all on function public.get_public_profile(uuid) from public, anon, authenticated;
grant execute on function public.get_public_profile(uuid) to authenticated;
