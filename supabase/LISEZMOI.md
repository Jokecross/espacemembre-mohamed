# Base de données

L'espace membre partage la base Supabase de Mohamed avec la page de vente
(`~/Mohamed - BAse44/Page de vente`) et le CRM (`~/Mohamed - BAse44/CRM`).
Le projet Supabase n'existe pas encore : il se crée avec l'accord de Martin.

Dans Supabase → SQL Editor, dans cet ordre (tout est rejouable) :

    1. INSTALLATION.sql du CRM     ~/Mohamed - BAse44/CRM/supabase/INSTALLATION.sql
    2. scripts/base-mohamed.sql     les modules qui suivent les jours du parcours
                                   (modules.jour_parcours) et la table des
                                   candidatures (éteinte dans l'interface)
    3. scripts/contenu-mohamed.sql  les 9 modules provisoires et leur leçon
                                   (SANS vidéo), les formules, les 8 jours du
                                   parcours (sans vidéo ni prompt), la carte
                                   accompagnement (éteinte)

Les vidéos et le workshop sont [À FOURNIR] par Mohamed : ils se posent ensuite
dans le back-office (Contenu, Parcours 7 jours), sans repasser par le SQL.

Si INSTALLATION.sql est rejoué, rejouer ensuite 2 puis 3.

Test local (Postgres 16 jetable, rien ne part vers Supabase) :
`bash scripts/tests/lancer.sh`.
