\set ON_ERROR_STOP 1
\set admin '''00000000-0000-4000-c000-000000000001'''
\set eleve '''00000000-0000-4000-c000-000000000004'''
create or replace function pg_temp.etre(p_role text, p_sub uuid default null) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', p_role, 'sub', p_sub)::text, false);
  execute format('set role %I', p_role);
end $$;

\echo '--- 1. Le contenu posé par contenu-mohamed.sql'
do $$ begin
  assert (select count(*) from public.modules) = 11, '11 modules';
  assert (select count(*) from public.modules where is_intro) = 0, 'aucune introduction séparée';
  assert (select count(*) from public.modules where jour_parcours = 0) = 1, 'le module 1 est au jour 0';
  assert (select count(*) from public.lessons) = 11, 'une leçon par module';
  assert (select count(*) from public.lessons where video_path is not null) = 0, 'aucune vidéo posée pour l''instant';
  assert (select count(*) from public.plan_modules where plan_code = 'mensuel') = 4, 'mensuel : 4 modules';
  assert (select count(*) from public.plan_modules where plan_code = 'annuel') = 8, 'annuel : 8';
  assert (select count(*) from public.plan_modules where plan_code = 'annuel_builder') = 11, 'annuel_builder : 11';
  assert (select count(*) from public.workshop_jours) = 8, '8 jours (0 à 7)';
  assert (select count(*) from public.workshop_jours where video_url is not null) = 0, 'aucune vidéo de jour';
end $$;

\echo '--- 2. Un admin et une élève (formule Mensuel Builder)'
insert into auth.users (id, email) values (:admin, 'admin@test.local'), (:eleve, 'eleve@test.local');
insert into public.members (id, email, first_name, role) values (:admin, 'admin@test.local', 'Admin', 'admin')
  on conflict (id) do update set role = 'admin';
insert into public.members (id, email, first_name, plan_code) values (:eleve, 'eleve@test.local', 'Élève', 'mensuel');

\echo '--- 3. Jour 0 : le module 1 ouvert, le reste fermé'
select pg_temp.etre('authenticated', :eleve);
do $$ declare v uuid := auth.uid(); begin
  assert public.workshop_jour(v) = 0, 'jour 0';
  assert public.intro_terminee(v), 'pas d''introduction : rien ne bloque';
  assert public.is_module_unlocked(v, (select id from public.modules where position = 1)), 'module 1 ouvert dès l''arrivée';
  assert not public.is_module_unlocked(v, (select id from public.modules where position = 2)), 'module 2 fermé au jour 0';
  assert (select count(*) from public.lessons) = 1, 'l''élève ne lit que la leçon du module 1';
  assert (select count(*) from public.mon_workshop()) = 8, '8 jours renvoyés';
  assert (select ouvert from public.mon_workshop() where jour = 0), 'jour 0 ouvert';
  assert not (select ouvert from public.mon_workshop() where jour = 1), 'jour 1 fermé';
  assert (select count(*) from public.my_modules()) = 4, 'mensuel : 4 modules dans sa liste';
end $$;
reset role;

\echo '--- 4. Jour de déblocage atteint : les modules de la formule s''ouvrent'
update public.members
   set activated_at = now() - interval '8 days', workshop_debut_at = now() - interval '8 days'
 where id = :eleve;
select pg_temp.etre('authenticated', :eleve);
do $$ declare v uuid := auth.uid(); begin
  assert public.workshop_jour(v) = 7, 'jour 7';
  assert public.is_module_unlocked(v, (select id from public.modules where position = 4)), 'module 4 ouvert (dans la formule)';
  assert not public.is_module_unlocked(v, (select id from public.modules where position = 5)), 'module 5 hors formule mensuel';
  assert (select prompts from public.mon_workshop() where jour = 1) = '[]'::jsonb, 'aucun prompt';
  assert not public.candidature_ouverte(v), 'candidature fermée tant que le Jour 7 n''est pas terminé';
end $$;
reset role;

\echo '--- 5. La candidature (éteinte dans l''interface, la base reste saine)'
select pg_temp.etre('authenticated', :eleve);
insert into public.workshop_avancement (member_id, jour, cases, termine_at) values (auth.uid(), 7, '[]', now());
insert into public.candidatures (member_id, motivation, projet, disponibilites)
  values (auth.uid(), 'Je veux aider', 'https://exemple.fr/site', 'Le soir');
do $$ begin
  assert (public.ma_candidature() -> 'candidature' ->> 'statut') = 'a_l_etude', 'statut à l''étude';
  assert not (public.ma_candidature() -> 'candidature')::jsonb ? 'note', 'pas de note pour l''élève';
  assert (select count(*) from public.candidatures_admin()) = 0, 'la liste admin est vide pour une élève';
  begin
    perform note from public.candidatures;
    assert false, 'la note ne doit pas être lisible';
  exception when insufficient_privilege then null; end;
end $$;
update public.candidatures set statut = 'retenue';
do $$ begin
  assert (select statut from public.candidatures) = 'a_l_etude', 'l''élève ne change pas son statut';
end $$;
reset role;
select pg_temp.etre('authenticated', :admin);
update public.candidatures set statut = 'retenue', note = 'À rappeler', updated_at = now();
do $$ begin
  assert (select note from public.candidatures_admin()) = 'À rappeler', 'note enregistrée';
end $$;
reset role;
\echo 'SCÉNARIO MOHAMED OK'
