select count(*) from candidatures;
select count(*) from plan_modules;
select string_agg(titre || '|' || coalesce(video_url,'-'), ',' order by jour) from workshop_jours;
select string_agg(coalesce(video_path, vimeo_url, '-'), ',' order by id) from lessons;
select statut || '/' || coalesce(note,'') from candidatures;
