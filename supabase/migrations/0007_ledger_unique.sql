-- 0007: one Gold Ledger row per person.  NOT RUN YET.
--
-- Each signed-in person has one "ledger row" in leads: the row tagged
-- persona_hints->>'intake' = 'ledger' that holds their piece names, ignored
-- records and value-update preference (see src/lib/ledger.ts). The code
-- already picks one row per person the same way every time (lowest id) and
-- removes a duplicate it creates in a race, but only the database can
-- guarantee there is never a second one. This index is that guarantee.
--
-- BEFORE RUNNING: check for duplicates. The index cannot be created while
-- any person has two ledger rows.
--
--   select user_id, count(*), array_agg(id order by id) as ids
--     from leads
--    where persona_hints->>'intake' = 'ledger' and user_id is not null
--    group by user_id
--   having count(*) > 1;
--
-- If that returns rows: for each user_id keep the FIRST id in ids (the one
-- the code reads) and remove the others. Before deleting an extra row, move
-- any pieces that hang off it to the kept row:
--
--   update lead_items set lead_id = '<kept id>' where lead_id = '<extra id>';
--   delete from leads where id = '<extra id>';
--
-- Additive otherwise: no column changes, nothing the site writes is affected.

create unique index if not exists leads_one_ledger_row_per_user
  on leads (user_id)
  where persona_hints->>'intake' = 'ledger';

-- Follow-up worth doing in the same sitting (not included here): a function
-- that sets single fields inside persona_hints in one statement, so a
-- preference change and the daily email step can never overwrite each other.
-- Today the code reads the row immediately before each write, which narrows
-- that window without closing it.
