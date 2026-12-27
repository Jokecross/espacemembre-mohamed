#!/bin/bash
# Teste INSTALLATION.sql (le CRM de Mohamed, lu sans y toucher) + base-mohamed.sql
# + contenu-mohamed.sql sur un Postgres 16 local et jetable. Rien ne part vers
# Supabase. Pour tester sur une autre base commune :
#   BASE_CRM="/chemin/vers/un/CRM" bash scripts/tests/lancer.sh
set -euo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
CRM="${BASE_CRM:-$HOME/Mohamed - BAse44/CRM}"   # la base commune : CRM + page + espace
ESPACE="$(cd "$ICI/.." && pwd)"
PGBIN=/opt/homebrew/opt/postgresql@16/bin
PORT=55482
DATA="$(mktemp -d "${TMPDIR:-/tmp}/mohamed-pg.XXXXXX")"
q() { "$PGBIN/psql" -h 127.0.0.1 -p "$PORT" -U postgres -d mohamed -v ON_ERROR_STOP=1 "$@"; }
trap '"$PGBIN/pg_ctl" -D "$DATA" -m fast stop >/dev/null 2>&1 || true; rm -rf "$DATA"' EXIT
"$PGBIN/initdb" -D "$DATA" -U postgres --auth=trust -E UTF8 --locale=C >/dev/null
"$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k ''" -l "$DATA/serveur.log" -w start >/dev/null
"$PGBIN/createdb" -h 127.0.0.1 -p "$PORT" -U postgres mohamed
q -q -c 'alter database mohamed set search_path = "$user", public, extensions'
q -q -f "$CRM/docs/tests/stubs-supabase.sql" >/dev/null 2>&1
passer() { if q -q "${@:2}" -f "$1" > "$DATA/log" 2>&1; then echo "  ✓ $(basename "$1") ${*:2}"; else echo "  ✗ $(basename "$1")"; grep -E "ERROR|ERREUR" "$DATA/log" | head -5; exit 1; fi; }
passer "$CRM/supabase/INSTALLATION.sql"
passer "$ESPACE/base-mohamed.sql"
passer "$ESPACE/contenu-mohamed.sql"
passer "$ESPACE/base-mohamed.sql" --single-transaction
passer "$ESPACE/contenu-mohamed.sql" --single-transaction
q -f "$ICI/scenario-mohamed.sql" > "$DATA/scen.log" 2>&1 || { echo "  ✗ scénario"; grep -E "ERROR|ERREUR|---" "$DATA/scen.log" | tail -8; exit 1; }
grep -E "^--- |SCÉNARIO" "$DATA/scen.log" | sed 's/^/  /'
echo "Rejeu après le scénario (les données restent) :"
avant="$(q -At -f "$ICI/verif.sql")"
passer "$CRM/supabase/INSTALLATION.sql" --single-transaction
passer "$ESPACE/base-mohamed.sql" --single-transaction
passer "$ESPACE/contenu-mohamed.sql" --single-transaction
apres="$(q -At -f "$ICI/verif.sql")"
[ "$avant" = "$apres" ] && echo "  ✓ données intactes" || { echo "  ✗ avant $avant / après $apres"; exit 1; }
echo "Tout est passé."
