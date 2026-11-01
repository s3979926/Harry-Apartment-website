-- Supabase default privileges may grant writes; remove them until admin authorization exists.
revoke insert, update, delete, truncate, references, trigger on public.properties from anon, authenticated;
