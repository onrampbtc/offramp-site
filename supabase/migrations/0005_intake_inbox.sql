-- 0005: make intake readable in Supabase, and let intake events log.
-- Additive only. Nothing here changes how forms write, so it is safe to run
-- before or after the matching code ships.

-- 1. A real timestamp on every lead. New rows get it automatically; old rows
--    are backfilled from what each form recorded. Rows with no recorded time
--    stay empty: an honest "unknown" beats today's date.
alter table leads add column if not exists created_at timestamptz default now();
update leads
   set created_at = coalesce((persona_hints->>'received_at')::timestamptz, consent_at);
create index if not exists leads_created_idx on leads (created_at desc);

-- 2. Intake events were being rejected by this check, so none were logged.
alter table ask_events drop constraint if exists ask_events_type_check;
alter table ask_events add constraint ask_events_type_check check (
  type in (
    'estimate', 'save_to_ledger', 'kit_request', 'consult_booked', 'sold',
    'ledger_created', 'pieces_claimed', 'ledger_viewed'
  )
  or type like 'intake:%'
);

-- 3. One readable inbox. Open "leads_inbox" in the Table editor: newest
--    first, one column per thing you'd want to see. It reads from leads, so
--    there is nothing to keep in sync, and it follows the same access rules.
create or replace view leads_inbox with (security_invoker = true) as
select
  l.created_at,
  coalesce(l.persona_hints->>'intake', 'ask-lead')            as intake,
  coalesce(l.persona_hints->>'status', 'new')                 as status,
  l.persona_hints->>'spam'                                    as spam,
  l.email,
  nullif(trim(coalesce(l.persona_hints->>'name',
    concat_ws(' ', l.persona_hints->>'firstName', l.persona_hints->>'lastName'))), '') as name,
  l.persona_hints->>'phone'                                   as phone,
  l.persona_hints->>'reason'                                  as reason,
  coalesce(l.persona_hints->>'note', l.persona_hints->>'notes') as note,
  l.source_property                                           as site,
  l.persona_hints->>'page'                                    as page,
  coalesce(l.zip, l.persona_hints->>'zip')                    as zip,
  l.persona_hints->>'city'                                    as city,
  l.persona_hints->>'state'                                   as state,
  l.persona_hints->>'goldType'                                as gold_type,
  l.persona_hints->>'estimatedWeight'                         as est_weight,
  case when jsonb_typeof(l.persona_hints->'photos') = 'array'
       then jsonb_array_length(l.persona_hints->'photos') else 0 end as photos,
  l.consent_marketing,
  (l.persona_hints->>'owner_emailed_at')::timestamptz         as owner_emailed_at,
  (l.persona_hints->>'hubspot_at')::timestamptz               as hubspot_at,
  l.user_id is not null                                       as has_ledger,
  l.id
from leads l
order by l.created_at desc nulls last;
