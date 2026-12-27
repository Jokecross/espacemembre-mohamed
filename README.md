# Espace membre — Mohamed

Le portail des élèves de Mohamed, après le formulaire de la page de vente
(`~/Mohamed - BAse44/Page de vente`) et l'appel avec un sales (CRM :
`~/Mohamed - BAse44/CRM`). L'offre : une formation offerte pour lancer son activité avec l'IA, en
créant des sites et des applis pour les commerces de sa ville, sans savoir coder. L'élève ne
paie que le logiciel IA partenaire (Base44, nommé ici : l'espace est réservé aux élèves connectés).

Même mécanique que nos autres offres : le sales crée l'accès depuis le CRM après l'appel →
l'élève crée son mot de passe (`/bienvenue/<jeton>`) → modules ouverts selon sa formule
(mensuel / annuel / annuel_builder) + parcours jour 0 à 7.

Copie de l'espace d'un client précédent, le 27/12/2026. Vite + React + Tailwind, fonctions
`api/` sur Vercel, base Supabase partagée avec la page et le CRM.

**État : tout est en local.** Aucun projet Supabase, aucune clé, rien en ligne, pas de dépôt
git. Les vidéos et le workshop de Mohamed ne sont pas fournis. Le détail : `A-COMPLETER.md`.

## Règles
- Aucun chiffre de résultat, aucun témoignage sans accord écrit, aucune promesse de gain,
  aucun montant gagné ni prix de vente affiché.
- Les prompts du workshop n'entrent jamais dans le dépôt : ils se collent dans le back-office.
- La clé `service_role` ne va que dans Vercel, jamais dans un fichier, jamais avec `VITE_`.

## Charte (celle de sa page de vente et de ses présentations)
Thème clair : papier crème #F7F5EF, cartes blanches, bloc et champs #FBFAF6, filet #E3DFD3,
texte #14182B / #555A6C / #737787, accent doré #E9BC5A (survol #DFAC40, texte posé dessus :
la marine), doré en petit texte #8A6420, erreurs #B3310F. Le vert #1E8A5B est réservé à ce
qui est validé. Space Grotesk (titres), Inter (texte), en local dans `public/fonts`.
Tout vit dans les variables de `src/index.css`.

## La candidature « Rejoindre l'équipe » : éteinte
Fonction héritée du modèle, sans objet chez Mohamed. Un seul drapeau :
`CANDIDATURE_ACTIVE = false` dans `src/lib/marque.js`. À `false`, disparaissent : la route
`/equipe` (App.jsx), l'entrée de menu (Coquille.jsx), l'arrêt du tour guidé (TourGuide.jsx),
les liens dans le parcours (BarreJours.jsx, Workshop.jsx, WorkshopJour.jsx) et l'onglet
« Candidatures » du back-office (Admin.jsx). La table `candidatures` et ses fonctions restent
créées par `scripts/base-mohamed.sql` : passer le drapeau à `true` suffit à tout rallumer.

## Fichiers
```
src/lib/marque.js              MARQUE, FORMATEUR, OFFRE, OUTIL, CANDIDATURE_ACTIVE, accompagnement
src/lib/programme.js           modules de la formule + ceux des autres offres (fermés)
src/lib/useWorkshop.js         les jours tels que la base les ouvre
src/pages/Modules.jsx          accueil : prochaine action, outils, programme
src/pages/Lesson.jsx           une leçon (sans vidéo : « La vidéo de cette leçon arrive bientôt »)
src/pages/Workshop.jsx         le parcours : jour 0 + 7 jours
src/pages/WorkshopJour.jsx     un jour (sans contenu : un repère [À FOURNIR], puis « J'ai terminé »)
src/pages/Admin.jsx            back-office : invitations, suivi, membres, formules, contenu,
                               parcours, outils, accompagnement
src/pages/Rejoindre.jsx, Candidatures.jsx   la candidature, éteinte (voir plus haut)
api/invite-accept.js           crée le compte depuis une invitation (clé service_role)
api/reset-password.js          un admin pose un nouveau mot de passe
api/video-token.js             URL signée (3 h) de la vidéo, après contrôle du verrou
scripts/base-mohamed.sql        modules.jour_parcours, is_module_unlocked, candidatures
scripts/contenu-mohamed.sql     20 modules avec leur vidéo, formules, 8 jours sans prompt
scripts/deposer-videos.mjs     enverra videos-modules/ dans le seau « videos » (accord de Martin)
scripts/tests/lancer.sh        test des deux SQL sur un Postgres local jetable
scripts/captures.mjs           captures sur données de démonstration (Playwright)
```

## Le contenu
11 modules PROVISOIRES (les titres du programme de la page de vente), sans vidéo : les vrais
modules de Mohamed sont à fournir, puis `scripts/contenu-mohamed.sql` est à mettre à jour.

## Installer la base
Voir `supabase/LISEZMOI.md`.

## Aperçu local
    npm install
    npm run dev -- --host 127.0.0.1 --port 8265      # besoin d'un .env (voir .env.example)

Sans `.env`, `npm run build` passe mais la page s'arrête au chargement (clés manquantes).
Captures sur données de démonstration, sans base :

    VITE_SUPABASE_URL=https://demo.supabase.co VITE_SUPABASE_ANON_KEY=demo npx vite build --outDir dist-demo
    node scripts/captures.mjs                         # images dans captures/
