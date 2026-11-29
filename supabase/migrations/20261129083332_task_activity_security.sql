-- Activity is a record of what happened: members read it, nobody writes it directly. Status changes
-- are recorded here by trigger; pull requests by the server from GitHub webhooks.
alter table public.task_activity enable row level security;
create policy task_activity_select on public.task_activity for select to authenticated using (app.has_role(workspace_id, 'viewer'));
revoke all on public.task_activity from authenticated, anon;
grant select on public.task_activity to authenticated;

create or replace function app.record_task_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare k public.activity_kind;
begin
  if new.status is not distinct from old.status then return null; end if;
  k := case new.status when 'in-progress' then 'started' when 'blocked' then 'blocked' when 'done' then 'finished' end;
  if k is null then return null; end if;
  insert into public.task_activity (workspace_id, task_id, member_id, kind) values (new.workspace_id, new.id, new.assignee_id, k);
  return null;
end $$;
create trigger tasks_record_activity after update of status on public.tasks
  for each row execute function app.record_task_activity();
