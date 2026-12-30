-- Run in addition to recovery-check.sql after the care_checks migration.
SELECT count(*) AS readings,
       count(*) FILTER (WHERE p.id IS NULL) AS unlinked_readings
FROM public.moisture_readings r LEFT JOIN public.plants p ON p.id = r."plantId";
