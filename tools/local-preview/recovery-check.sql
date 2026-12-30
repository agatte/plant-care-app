-- Compare these totals privately on the source and isolated restore.
-- Only return counts. Hosted photo files need separate verification.
SELECT
  (SELECT count(*) FROM public.users) AS users,
  (SELECT count(*) FROM public.plants) AS plants,
  (SELECT count(*) FROM public.watering_logs) AS waterings,
  (SELECT count(*) FROM public.health_checks) AS checks,
  (SELECT count(*) FROM public.growth_photos) AS photos,
  (SELECT count(*) FROM public.push_subscriptions) AS subscriptions,
  (SELECT count(*) FROM public.refresh_tokens) AS sessions,
  (SELECT count(*) FROM public.plants p LEFT JOIN public.users u ON u.id = p."userId"
    WHERE u.id IS NULL) AS unowned_plants,
  (SELECT count(*) FROM (
    SELECT "plantId" FROM public.watering_logs
    UNION ALL SELECT "plantId" FROM public.health_checks
    UNION ALL SELECT "plantId" FROM public.growth_photos
  ) h LEFT JOIN public.plants p ON p.id = h."plantId" WHERE p.id IS NULL) AS unlinked_history;
