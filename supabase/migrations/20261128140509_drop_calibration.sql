-- The ACT/ASK/ESCALATE counters were kept by browsers. Calibration is now derived on the server from
-- what happened to each triaged ticket (see src/logic/calibration.ts), so the table goes.
create or replace function public.create_workspace(p_name text, p_slug text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  ws uuid;
  display_name text;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;

  select coalesce(nullif(u.raw_user_meta_data->>'full_name', ''), nullif(u.raw_user_meta_data->>'name', ''),
                  split_part(u.email, '@', 1), 'Me')
    into display_name from auth.users u where u.id = uid;

  insert into public.workspaces (name, slug, created_by) values (p_name, p_slug, uid) returning id into ws;
  insert into public.workspace_members (workspace_id, user_id, role) values (ws, uid, 'admin');
  insert into public.autonomy_policies (workspace_id, updated_by) values (ws, uid);
  insert into public.sprints (workspace_id, name, goal, status, start_date, end_date, total_points, committed_points)
    values (ws, 'Sprint 1', '', 'active', current_date, current_date + 13, 40, 20);
  insert into public.team_members (workspace_id, user_id, name, initials, title, skills, capacity, color)
    values (ws, uid, display_name,
            upper(left(regexp_replace(display_name, '[^A-Za-z ]', '', 'g'), 1) ||
                  coalesce(left(split_part(display_name, ' ', 2), 1), '')),
            'Team lead', '{}', 20, 'bg-blue-500');
  return ws;
end;
$$;
--> statement-breakpoint
DROP TABLE "calibration" CASCADE;
