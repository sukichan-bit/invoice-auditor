create table rate_cards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  carrier text not null,
  entries jsonb not null default '[]',
  file_name text,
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
  created_at timestamptz default now()
);
alter table rate_cards enable row level security;
alter table audits enable row level security;
create policy "open_read_rc" on rate_cards for select using (true);
create policy "open_insert_rc" on rate_cards for insert with check (true);
create policy "open_delete_rc" on rate_cards for delete using (true);
create policy "open_read_audits" on audits for select using (true);
create policy "open_insert_audits" on audits for insert with check (true);
create policy "open_delete_audits" on audits for delete using (true);
