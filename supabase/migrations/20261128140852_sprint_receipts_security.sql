-- Shared receipts are created and revoked by the server (PM+). Members can see which sprints are
-- shared; the public page reads by token with the service key, never through these policies.
alter table public.sprint_receipts enable row level security;
create policy sprint_receipts_select on public.sprint_receipts for select to authenticated using (app.has_role(workspace_id, 'viewer'));
revoke all on public.sprint_receipts from authenticated, anon;
grant select on public.sprint_receipts to authenticated;
-- Only the server writes, and it takes workspace_id from the sprint row itself.
