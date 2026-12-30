SELECT count(*) AS journal,
       count(*) FILTER (WHERE p.id IS NULL) AS unlinked_journal
FROM public.journal_entries e LEFT JOIN public.plants p ON p.id = e."plantId";
