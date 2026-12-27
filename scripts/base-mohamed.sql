-- =====================================================================
--  Mohamed — ce que l'espace membre ajoute à la base
--  À passer APRÈS l'INSTALLATION.sql du CRM de Mohamed
--  (~/Mohamed - BAse44/CRM/supabase/INSTALLATION.sql), PUIS
--  scripts/contenu-mohamed.sql.
--  Supabase → SQL Editor → New query → coller → Run. Rejouable.
--  Si INSTALLATION.sql est rejoué un jour, rejouer ce fichier ensuite :
--  il redéfinit is_module_unlocked.
--
--  1. modules.jour_parcours : un module rattaché à un jour du parcours
--     s'ouvre avec ce jour (0 = dès l'arrivée) ; les autres modules de la
--     formule s'ouvrent au « jour de déblocage » (réglé dans le back-office).
--  2. La candidature « Rejoindre l'équipe » : table `candidatures`.
--     ÉTEINTE chez Mohamed : l'interface ne la montre pas
--     (CANDIDATURE_ACTIVE = false dans src/lib/marque.js). La table et ses
--     fonctions sont créées quand même, vides, pour pouvoir l'allumer sans
--     repasser par la base. Ce n'est NI une offre d'emploi NI une promesse
--     de revenu ; aucun champ ne demande un mot de passe ni un montant.
--
--  Aucun prompt de workshop dans ce fichier : les prompts des jours 0 à 7
--  sont [À FOURNIR : workshop de Mohamed] et se posent dans le back-office.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Les modules suivent les jours du parcours
-- ---------------------------------------------------------------------
alter table public.modules add column if not exists jour_parcours int;

alter table public.modules drop constraint if exists modules_jour_parcours_check;
alter table public.modules add constraint modules_jour_parcours_check
  check (jour_parcours is null or jour_parcours between 0 and 7);

comment on column public.modules.jour_parcours is
  'Le jour du parcours qui ouvre ce module (0 à 7 ; 0 = dès l''arrivée). Vide : le module s''ouvre au jour de déblocage (workshop_reglages.jour_deblocage).';

-- Le verrou d'un module :
--   - l'équipe voit tout ;
--   - les introductions (jour 0) sont ouvertes dès l'arrivée ;
--   - sinon : introduction vue (vrai s'il n'y en a pas), module dans la
--     formule, et le jour atteint (son jour_parcours, ou le jour de
--     déblocage). Un bonus est ouvert dès l'arrivée.
-- Remplace la règle d'origine « les N premiers modules avant le jour 3 »
-- (modules_avant_j3 n'est plus lu).
create or replace function public.is_module_unlocked(p_member uuid, p_module bigint)
returns boolean
language sql stable security definer set search_path = public
as $$
  select is_equipe(p_member)
      or exists (select 1 from modules where id = p_module and is_intro)
      or (
        intro_terminee(p_member)
        and has_module(p_member, p_module)
        and (
          coalesce((select is_bonus from modules where id = p_module), false)
          or workshop_jour(p_member) >= coalesce(
               (select jour_parcours from modules where id = p_module),
               (select jour_deblocage from workshop_reglages where id = 1),
               7)
        )
      );
$$;

-- ---------------------------------------------------------------------
-- 2. « Rejoindre l'équipe » : les candidatures (éteintes dans l'interface)
-- ---------------------------------------------------------------------
create table if not exists public.candidatures (
  id             bigint generated always as identity primary key,
  member_id      uuid not null unique references public.members(id) on delete cascade,
  motivation     text not null check (char_length(motivation) between 1 and 3000),
  projet         text not null check (char_length(projet) between 1 and 2000),
  disponibilites text not null check (char_length(disponibilites) between 1 and 500),
  statut         text not null default 'a_l_etude'
                 check (statut in ('a_l_etude', 'retenue', 'pas_retenue')),
  note           text,                       -- interne à l'équipe, jamais montrée à l'élève
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.candidatures is
  'Candidatures « Rejoindre l''équipe » (éteintes dans l''interface de Mohamed) : une candidature, pas une promesse d''emploi ni de revenu. Aucun montant.';

-- La candidature est ouverte quand l'élève a terminé le Jour 7 (ou s'il est
-- dispensé du parcours). L'équipe n'a pas à candidater.
create or replace function public.candidature_ouverte(p_member uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from members where id = p_member and role = 'member')
     and (
       exists (select 1 from members where id = p_member and workshop_dispense)
       or exists (select 1 from workshop_avancement a
                   where a.member_id = p_member and a.jour = 7 and a.termine_at is not null)
     );
$$;

revoke all on function public.candidature_ouverte(uuid) from public, anon;
grant execute on function public.candidature_ouverte(uuid) to authenticated;

alter table public.candidatures enable row level security;

-- Les droits par colonne : l'élève n'écrit que ses trois champs et ne lit
-- jamais la note ; l'admin change le statut et la note. Supabase donne
-- tous les droits par défaut : on les reprend d'abord.
revoke all on public.candidatures from anon, authenticated;
grant select (id, member_id, motivation, projet, disponibilites, statut, created_at, updated_at)
  on public.candidatures to authenticated;
grant insert (member_id, motivation, projet, disponibilites) on public.candidatures to authenticated;
grant update (statut, note, updated_at) on public.candidatures to authenticated;

drop policy if exists "eleve envoie sa candidature" on public.candidatures;
create policy "eleve envoie sa candidature" on public.candidatures
  for insert to authenticated
  with check (member_id = auth.uid() and public.candidature_ouverte(auth.uid()));

drop policy if exists "eleve lit sa candidature" on public.candidatures;
create policy "eleve lit sa candidature" on public.candidatures
  for select to authenticated
  using (member_id = auth.uid() or public.is_admin(auth.uid()));

drop policy if exists "admin traite les candidatures" on public.candidatures;
create policy "admin traite les candidatures" on public.candidatures
  for update to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

drop policy if exists "admin supprime une candidature" on public.candidatures;
create policy "admin supprime une candidature" on public.candidatures
  for delete to authenticated
  using (public.is_admin(auth.uid()));
grant delete on public.candidatures to authenticated;

-- Ce que voit l'élève : si c'est ouvert, et sa candidature SANS la note.
create or replace function public.ma_candidature()
returns json
language sql stable security definer set search_path = public
as $$
  select json_build_object(
    'ouverte', public.candidature_ouverte(auth.uid()),
    'candidature', (
      select json_build_object(
        'statut', c.statut, 'created_at', c.created_at, 'updated_at', c.updated_at,
        'motivation', c.motivation, 'projet', c.projet, 'disponibilites', c.disponibilites)
        from candidatures c where c.member_id = auth.uid()
    )
  );
$$;

revoke all on function public.ma_candidature() from public, anon;
grant execute on function public.ma_candidature() to authenticated;

-- Ce que voit l'admin (back-office → Candidatures) : tout, note comprise.
create or replace function public.candidatures_admin()
returns table (
  id             bigint,
  member_id      uuid,
  first_name     text,
  last_name      text,
  email          text,
  plan_label     text,
  motivation     text,
  projet         text,
  disponibilites text,
  statut         text,
  note           text,
  created_at     timestamptz,
  updated_at     timestamptz
)
language sql stable security definer set search_path = public
as $$
  select c.id, c.member_id, m.first_name, m.last_name, m.email, p.label,
         c.motivation, c.projet, c.disponibilites, c.statut, c.note, c.created_at, c.updated_at
    from candidatures c
    join members m on m.id = c.member_id
    left join plans p on p.code = m.plan_code
   where public.is_admin(auth.uid())
   order by c.created_at desc;
$$;

revoke all on function public.candidatures_admin() from public, anon;
grant execute on function public.candidatures_admin() to authenticated;

create index if not exists candidatures_statut_idx on public.candidatures (statut, created_at desc);

-- PostgREST recharge la liste des tables et des fonctions.
notify pgrst, 'reload schema';

-- Vérification.
select (select count(*) from public.candidatures) as candidatures,
       (select count(*) from public.modules where jour_parcours is not null) as modules_rattaches_a_un_jour;
