-- =====================================================================
--  Mohamed — le contenu de l'espace membre
--  À passer APRÈS l'INSTALLATION.sql du CRM de Mohamed
--  (~/Mohamed - BAse44/CRM/supabase/INSTALLATION.sql) puis
--  scripts/base-mohamed.sql.
--  Supabase → SQL Editor → New query → coller → Run. Rejouable.
--
--  Ce que ce fichier pose :
--    1. les formules (mêmes clés que le CRM) ;
--    2. 11 modules PROVISOIRES : les titres du programme de la page de
--       vente (3 étapes du script VSL), en attendant les vrais modules de
--       Mohamed [À FOURNIR]. Le module 1 est rattaché au jour 0, il s'ouvre
--       dès l'arrivée ; les autres s'ouvrent au jour de déblocage
--       (back-office → Parcours 7 jours, 3 par défaut) ;
--    3. une leçon par module, SANS vidéo pour l'instant (elles se déposent
--       dans le back-office → Contenu, ou par scripts/deposer-videos.mjs) ;
--    4. les 8 jours du parcours (0 à 7) : un titre provisoire, AUCUNE vidéo,
--       AUCUN prompt [À FOURNIR : workshop de Mohamed] ; rien n'est inventé ;
--    5. la carte « accompagnement », éteinte.
--
--  Répartition PROVISOIRE (à revoir avec les vrais modules, comme le CRM) :
--         Mensuel Builder (mensuel)         modules 1 à 7
--         Annuel Starter  (annuel)          modules 1 à 13
--         Annuel Builder  (annuel_builder)  modules 1 à 18
--  Pour changer : modifier `dernier_module`, puis rejouer ce fichier.
--
--  Aucun chiffre de résultat, aucune promesse de gain dans ce fichier.
-- =====================================================================

alter table public.modules add column if not exists jour_parcours int;

-- ---------------------------------------------------------------------
-- 1. Les formules
-- ---------------------------------------------------------------------
alter table public.plans add column if not exists dernier_module int;

insert into public.plans (code, label, rank, dernier_module) values
  ('mensuel',        'Mensuel Builder', 1, 7),
  ('annuel',         'Annuel Starter',  2, 13),
  ('annuel_builder', 'Annuel Builder',  3, 18)
on conflict (code) do update
  set label = excluded.label, rank = excluded.rank, dernier_module = excluded.dernier_module;

-- ---------------------------------------------------------------------
-- 2 et 3. Les modules et leur vidéo
-- ---------------------------------------------------------------------
-- pos = numéro du module ; duree = durée de la vidéo en secondes (vide tant qu'elle manque) ;
-- jour = le jour du parcours qui l'ouvre (0 = dès l'arrivée ; vide = au jour
-- de déblocage). Titres provisoires, repris de la page de vente.
drop table if exists _mohamed_modules;
create temporary table _mohamed_modules (pos int primary key, titre text, duree int, jour int);
-- 18 modules posés le 01/01/2027 : les 12 épisodes de Mohamed (Ep1 à Ep12) puis ses
-- 6 captures d'écran. Titres traduits de ses noms de fichiers ; « À l'écran ·
-- partie N » est provisoire. Les vidéos (liens Drive) sont en base, pas ici.
insert into _mohamed_modules values
  (1, 'Introduction à l''IA', null, 0),
  (2, 'Qui est Mohamed', null, null),
  (3, 'Ce que tu vas apprendre dans la formation', null, null),
  (4, 'Si tu bloques sur une étape', null, null),
  (5, 'Les défis que tu vas rencontrer', null, null),
  (6, 'Comment réussir dans ce domaine', null, null),
  (7, 'Le bon état d''esprit', null, null),
  (8, 'Ce qui t''attend', null, null),
  (9, 'La régularité bat le talent', null, null),
  (10, 'Les plus gros blocages', null, null),
  (11, 'L''histoire de Mohamed', null, null),
  (12, 'Quel est ton rôle', null, null),
  (13, 'À l''écran · partie 1', null, null),
  (14, 'À l''écran · partie 2', null, null),
  (15, 'À l''écran · partie 3', null, null),
  (16, 'À l''écran · partie 4', null, null),
  (17, 'À l''écran · partie 5', null, null),
  (18, 'À l''écran · partie 6', null, null);

insert into public.modules (position, title, is_intro, is_bonus, jour_parcours)
select pos, titre, false, false, jour
from _mohamed_modules
on conflict (position) do update
  set title = excluded.title, is_intro = false, is_bonus = false,
      jour_parcours = excluded.jour_parcours;

-- Une leçon par module. La vidéo se pose dans le back-office : ce fichier ne
-- touche jamais une vidéo déjà posée.
insert into public.lessons (module_id, position, title, video_path, duration_seconds)
select m.id, 1, v.titre, null, v.duree
from _mohamed_modules v
join public.modules m on m.position = v.pos
on conflict (module_id, position) do update
  set title = excluded.title,
      duration_seconds = excluded.duration_seconds,
      video_path = public.lessons.video_path;

drop table _mohamed_modules;

-- Les formules, recochées d'un coup selon dernier_module.
select * from public.formules_recalculer();

-- ---------------------------------------------------------------------
-- 4. Le parcours : jour 0 puis 7 jours — tout est [À FOURNIR]
-- ---------------------------------------------------------------------
-- Ni vidéo ni prompt : les colonnes video_url et prompt ne sont pas
-- touchées (vides sur une base neuve). Les prompts des jours 0 à 7 se
-- collent dans le back-office → Parcours 7 jours ; ils n'entrent jamais
-- dans ce dépôt. Un titre déjà corrigé dans le back-office est gardé.
insert into public.workshop_jours (jour, titre, resume) values
  (0, 'Ton introduction',                  '[À FOURNIR : workshop de Mohamed]'),
  (1, '[À FOURNIR : workshop de Mohamed]',  null),
  (2, '[À FOURNIR : workshop de Mohamed]',  null),
  (3, '[À FOURNIR : workshop de Mohamed]',  null),
  (4, '[À FOURNIR : workshop de Mohamed]',  null),
  (5, '[À FOURNIR : workshop de Mohamed]',  null),
  (6, '[À FOURNIR : workshop de Mohamed]',  null),
  (7, '[À FOURNIR : workshop de Mohamed]',  null)
on conflict (jour) do update
  set titre  = case when public.workshop_jours.titre like '%[À FOURNIR%'
                    then excluded.titre else public.workshop_jours.titre end,
      resume = coalesce(public.workshop_jours.resume, excluded.resume);

-- ---------------------------------------------------------------------
-- 5. La carte « accompagnement », éteinte
-- ---------------------------------------------------------------------
-- Ce que contient l'accompagnement de Mohamed est [À FOURNIR] : la carte
-- reste éteinte d'ici là.
insert into public.prochaines_etapes (id, actif, eyebrow, titre, texte, cta_libelle, cta_url, note)
values (
  1,
  false,
  'Accompagnement · Mohamed',
  'La suite avec Mohamed',
  '[À FOURNIR : ce que contient l''accompagnement, en deux ou trois phrases]',
  'Découvrir l''accompagnement',
  '#',
  null
)
on conflict (id) do update
  set eyebrow = excluded.eyebrow, titre = excluded.titre, texte = excluded.texte,
      cta_libelle = excluded.cta_libelle
  where public.prochaines_etapes.texte like '[À COMPL%' or public.prochaines_etapes.texte like '[À FOURNIR%';

-- ---------------------------------------------------------------------
-- Vérification
-- ---------------------------------------------------------------------
select m.position, m.title, m.jour_parcours,
       (l.video_path is not null or l.vimeo_url is not null) as a_une_video,
       string_agg(distinct pm.plan_code, ', ' order by pm.plan_code) as formules
  from public.modules m
  left join public.lessons l       on l.module_id = m.id
  left join public.plan_modules pm on pm.module_id = m.id
 group by m.position, m.title, m.jour_parcours, l.video_path, l.vimeo_url
 order by m.position;

-- 3 lignes attendues : mensuel 4, annuel 8, annuel_builder 11.
select p.code, p.label, count(pm.module_id) as modules
  from public.plans p
  left join public.plan_modules pm on pm.plan_code = p.code
 group by p.code, p.label, p.rank
 order by p.rank;

select jour, titre, video_url, (prompt is not null) as a_un_prompt from public.workshop_jours order by jour;
