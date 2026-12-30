-- Renames the partner type "Services" to "Consulting and implementation" in the programs table.
-- The site code accepts both values, so it is safe to run this before or after the deploy.
begin;

update programs
set program_types = array_replace(program_types, 'Services', 'Consulting and implementation')
where 'Services' = any(program_types);

update programs
set primary_type = 'Consulting and implementation'
where primary_type = 'Services';

commit;

-- Check afterwards (both should return 0):
-- select count(*) from programs where 'Services' = any(program_types);
-- select count(*) from programs where primary_type = 'Services';
