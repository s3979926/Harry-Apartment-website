-- Existing creation dates are unknown. Leave existing rows NULL; do not invent dates.
-- This additive migration must be reviewed and approved before production use.
alter table public.properties add column if not exists created_at timestamptz;
alter table public.properties alter column created_at set default now();
