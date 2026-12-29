-- 0006: tighten database access after the Dec 29 2026 security review.
-- NOT YET RUN. Paste into the Supabase SQL editor when ready.
-- Nothing here changes how the site reads or writes: the site uses the
-- service-role key, which is not affected by row level security, by the
-- function grants below, or by the bucket limits (its uploads are small JPEGs).
-- Safe to run before or after the matching code ships.

-- 1. Seven tables from 0001 never had row level security turned on. A table
--    in the public schema without it can be read and written by anyone holding
--    the anon key, and that key ships in the site's JavaScript. None of these
--    tables is used yet, so today the exposure is someone filling them with
--    junk (or planting rows in "reviews" before a reviews page ever reads it).
--    Turning it on with no policy means: service role only.
alter table if exists item_valuations enable row level security;
alter table if exists alerts          enable row level security;
alter table if exists alert_events    enable row level security;
alter table if exists referrals       enable row level security;
alter table if exists reviews         enable row level security;
alter table if exists events          enable row level security;
alter table if exists newsletter_subs enable row level security;

-- 2. The photo bucket had no size or type limit. A signed-in ledger user may
--    upload into their own folder ("ask-photos: own write" in 0004), so any
--    address that can receive a sign-in link could store files of any kind and
--    size there. Limit the bucket to images of at most 5 MB.
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'ask-photos';

-- 3. The two helper functions are only ever called by the server. They run
--    with the caller's rights, so row level security already stops an anon
--    caller from reading or writing through them; this removes the door too.
revoke execute on function search_ask_corpus(text, int) from public, anon, authenticated;
revoke execute on function log_question(text, text, boolean) from public, anon, authenticated;
grant execute on function search_ask_corpus(text, int) to service_role;
grant execute on function log_question(text, text, boolean) to service_role;

-- 4. Indexes for the two counts the review added. Both tables are small now;
--    these keep the counts cheap if someone floods them.
--    - the daily model spend cap adds up assistant_messages.cost_cents by time
--    - the alert cap counts recent leads by the time each form recorded
create index if not exists assistant_messages_created_idx on assistant_messages (created_at desc);
create index if not exists leads_received_at_idx on leads ((persona_hints->>'received_at'));

-- To check afterwards (each should list no rows):
--   select tablename from pg_tables
--    where schemaname = 'public' and not rowsecurity;
--   select id from storage.buckets
--    where id = 'ask-photos' and (file_size_limit is null or allowed_mime_types is null);
