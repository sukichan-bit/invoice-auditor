create table rate_cards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  carrier text not null,
  entries jsonb not null default '[]',
  file_name text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now()
);
create table audits (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invoice_count int not null default 0,
  total_charged decimal,
  total_expected decimal,
  net_diff decimal,
  flagged_count int not null default 0,
  results jsonb not null default '[]',
  rate_card_ids uuid[] default '{}',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now()
);
alter table rate_cards enable row level security;
alter table audits enable row level security;
create policy "auth_read_rc" on rate_cards for select using (auth.role() = 'authenticated');
create policy "auth_insert_rc" on rate_cards for insert with check (auth.role() = 'authenticated');
create policy "auth_delete_rc" on rate_cards for delete using (created_by = auth.uid());
create policy "auth_read_audits" on audits for select using (auth.role() = 'authenticated');
create policy "auth_insert_audits" on audits for insert with check (auth.role() = 'authenticated');
create policy "auth_delete_audits" on audits for delete using (created_by = auth.uid());
