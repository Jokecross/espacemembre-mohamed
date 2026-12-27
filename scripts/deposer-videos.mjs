/* Dépose les vidéos des modules dans le seau privé « videos » de Supabase.

   NE PAS LANCER sans l'accord de Martin.

     SUPABASE_URL=https://xxxx.supabase.co \
     SUPABASE_SERVICE_ROLE_KEY=… \
     node scripts/deposer-videos.mjs [--essai]

   Les 20 vidéos de Mohamed sont dans videos-modules/ (hors dépôt).

   - Lit videos-modules/module-NN.mp4 (un fichier par module, 01 à 20 ;
     50 Mo au plus par fichier sur le plan gratuit de Supabase) et leur
     image d'attente module-NN.jpg (affichée avant la lecture).
   - Les envoie dans videos/modules/module-NN.mp4.
   - scripts/contenu-mohamed.sql pose déjà lessons.video_path =
     'modules/module-NN.mp4'.
   - Un fichier déjà présent est remplacé (upsert) : rejouable.
   - --essai : liste ce qui serait envoyé, sans rien envoyer.

   La clé service_role est lue dans l'environnement, jamais écrite dans un
   fichier, jamais affichée. Elle ne sert qu'ici, sur ton ordinateur :
   elle ne va JAMAIS dans le front ni dans Vercel côté VITE_. */

import { createClient } from '@supabase/supabase-js'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const ICI = path.dirname(fileURLToPath(import.meta.url))
const DOSSIER = path.join(ICI, '..', 'videos-modules')
const SEAU = 'videos'
const essai = process.argv.includes('--essai')

const fichiers = (existsSync(DOSSIER) ? readdirSync(DOSSIER) : [])
  .filter((f) => /^module-\d{2}\.(mp4|jpg)$/.test(f))
  .sort()

if (!fichiers.length) {
  console.error(`Aucun fichier module-NN.mp4 / .jpg dans ${DOSSIER}`)
  process.exit(1)
}

console.log(`${fichiers.length} fichier(s) à déposer dans le seau « ${SEAU} », dossier modules/ :`)
for (const f of fichiers) console.log(`  ${f}  ${(statSync(path.join(DOSSIER, f)).size / 1e6).toFixed(1)} Mo`)
if (essai) {
  console.log('Essai : rien n’a été envoyé.')
  process.exit(0)
}

const url = process.env.SUPABASE_URL
const cle = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !cle) {
  console.error('Il manque SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY dans l’environnement.')
  process.exit(1)
}

const db = createClient(url, cle, { auth: { persistSession: false } })

let ok = 0
for (const f of fichiers) {
  const corps = readFileSync(path.join(DOSSIER, f))
  const { error } = await db.storage.from(SEAU).upload(`modules/${f}`, corps, {
    contentType: f.endsWith('.jpg') ? 'image/jpeg' : 'video/mp4',
    upsert: true,
    cacheControl: '3600',
  })
  if (error) {
    console.error(`  ✗ ${f} : ${error.message}`)
  } else {
    ok++
    console.log(`  ✓ ${f}`)
  }
}

console.log(`${ok} / ${fichiers.length} déposée(s).`)
process.exit(ok === fichiers.length ? 0 : 1)
