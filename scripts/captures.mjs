/* Captures d'écran de l'espace membre Mohamed, sur des
   données de démonstration.

   Aucune vraie base : chaque appel à Supabase (REST, RPC, Auth) et à /api
   est intercepté par Playwright et reçoit une réponse fabriquée ici.
   Les personnes sont marquées « Démo ». Les modules n'ont pas de vidéo,
   comme dans scripts/contenu-mohamed.sql.

   1. Construire avec une URL factice (elle sert aussi à intercepter), dans
      un dossier à part pour ne pas écraser le vrai build :
        VITE_SUPABASE_URL=https://demo.supabase.co VITE_SUPABASE_ANON_KEY=demo npx vite build --outDir dist-demo
   2. Lancer :            node scripts/captures.mjs [dossier du build, dist-demo par défaut]
   Aucun serveur : Playwright sert les fichiers du build depuis le disque.
   Les images arrivent dans captures/ (ignoré par git et par Vercel). */

import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const require = createRequire('/Users/martinchevalier/.claude/skills/motion-design/tools/package.json')
const { chromium } = require('playwright')

const ICI = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(process.argv[2] || path.join(ICI, '..', 'dist-demo'))
const BASE = 'http://espace.demo'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' }
const SORTIE = path.join(ICI, '..', 'captures')
mkdirSync(SORTIE, { recursive: true })

/* ------------------------------------------------------------------ */
/*  Les données de démonstration (les mêmes titres que contenu-mohamed.sql) */
/* ------------------------------------------------------------------ */

const TITRES = [
  'Démarrer', 'Maîtriser Base44', 'Ton premier site, du vide au site fini', 'Créer une app',
  'Trouver les commerces sans site', 'Démarcher un commerce', 'Les scripts pour leur parler',
  'Livrer et se faire payer', 'Aller plus loin',
]
const A_FOURNIR = '[À FOURNIR : workshop de Mohamed]'
const JOURS = ['Ton introduction', ...Array(7).fill(A_FOURNIR)]
const JOUR_DEBLOCAGE = 3
const PLANS = [
  { code: 'mensuel', label: 'Mensuel Builder', rank: 1, dernier: 4 },
  { code: 'annuel', label: 'Annuel Starter', rank: 2, dernier: 7 },
  { code: 'annuel_builder', label: 'Annuel Builder', rank: 3, dernier: 9 },
]
const MODULES = TITRES.map((title, i) => ({
  id: i + 1, position: i + 1, title, description: null,
  is_intro: false, is_bonus: false, jour_parcours: i === 0 ? 0 : null,
}))
const numero = (m) => m.position
const LECONS = MODULES.map((m) => ({
  id: 100 + m.id, module_id: m.id, position: 1, title: m.title, duration_seconds: null,
  avertissement: null, sous_video: null, modules: { title: m.title, position: m.position, is_intro: m.is_intro },
}))
const PLAN_MODULES = PLANS.flatMap((p) => MODULES.filter((m) => numero(m) <= p.dernier).map((m) => ({ plan_code: p.code, module_id: m.id })))

function jourIso(dans) {
  const d = new Date()
  d.setDate(d.getDate() + dans)
  return d.toISOString()
}

function scenario(nom) {
  const s = {
    eleve: { id: '00000000-0000-4000-8000-000000000001', first_name: 'Démo', last_name: null, email: 'demo@exemple.fr', role: 'member', plan_code: 'mensuel', workshop_dispense: false },
    jour: 3,
    termines: [0, 1, 2],
    vus: [1, 2],
  }
  if (nom === 'admin') Object.assign(s, { eleve: { ...s.eleve, id: '00000000-0000-4000-8000-000000000009', first_name: 'Équipe', email: 'equipe@exemple.fr', role: 'admin', plan_code: null } })
  return s
}

function repondre(s, url, requete) {
  const u = new URL(url)
  const p = u.pathname.replace('/rest/v1/', '')
  const q = u.searchParams
  const eq = (cle) => q.get(cle)?.replace(/^eq\./, '')
  const equipe = s.eleve.role !== 'member'
  const plan = PLANS.find((x) => x.code === s.eleve.plan_code)
  const dans = (m) => equipe || m.is_intro || (plan && numero(m) <= plan.dernier)
  const ouvert = (m) => equipe || m.is_intro || (dans(m) && s.jour >= (m.jour_parcours ?? JOUR_DEBLOCAGE))

  switch (p) {
    case 'members':
      if (eq('id')) return [s.eleve]
      return [s.eleve, { id: 'd1', first_name: 'Démo', last_name: 'A', email: 'demo.a@exemple.fr', plan_code: 'annuel_builder', role: 'member', activated_at: jourIso(-9) }]
    case 'rpc/mon_guide':
      return { a_faire: false, tour_a_faire: false }
    case 'rpc/mon_etat_workshop':
      return { jour: equipe ? 7 : s.jour, jour_deblocage: JOUR_DEBLOCAGE, dispense: false, equipe, intro_ok: true, modules_avant: 1, fuseau: 'Europe/Paris', ouvre_le: null }
    case 'rpc/workshop_demarrer':
      return null
    case 'rpc/my_modules':
      return MODULES.filter(dans).map((m) => {
        const fait = s.vus.includes(m.id)
        return { ...m, lesson_count: 1, done_count: fait ? 1 : 0, completion: fait ? 1 : 0, unlocked: ouvert(m) }
      })
    case 'modules':
      return MODULES
    case 'plans':
      return PLANS.map(({ dernier, ...x }) => x)
    case 'plan_modules':
      return PLAN_MODULES
    case 'lessons': {
      let l = LECONS.filter((x) => ouvert(MODULES[x.module_id - 1]))
      if (eq('id')) l = l.filter((x) => String(x.id) === eq('id'))
      if (eq('module_id')) l = l.filter((x) => String(x.module_id) === eq('module_id'))
      if (eq('modules.position')) l = l.filter((x) => String(x.modules.position) === eq('modules.position'))
      if (eq('modules.is_intro')) l = l.filter((x) => String(x.modules.is_intro) === eq('modules.is_intro'))
      return l
    }
    case 'lesson_progress': {
      const l = s.vus.map((id) => ({ lesson_id: 100 + id }))
      return eq('lesson_id') ? l.filter((x) => String(x.lesson_id) === eq('lesson_id')) : l
    }
    case 'tools':
      return [{ id: 1, position: 1, name: 'Base44', description: '[À FOURNIR : le lien de Mohamed] — Démo', promo_code: null, url: '#' }]
    case 'workshop_reglages':
      return [{ id: 1, modules_avant_j3: 1, jour_deblocage: JOUR_DEBLOCAGE, video_systeme_url: null, prompt_j0: null, prompts_sos: {} }]
    case 'rpc/mon_workshop':
      return JOURS.map((titre, jour) => {
        const ok = equipe || jour <= s.jour
        const d = new Date()
        d.setHours(d.getHours() + 24 * (jour - s.jour) - 5)
        return {
          jour, titre, duree: null, objectif: null, ouvert: ok, ouvre_le: ok ? null : d.toISOString(),
          video_url: null, etapes: [], a_verifier: [], depannage: [], prompts: [],
          cases: [], termine: s.termines.includes(jour),
        }
      })
    case 'workshop_jours':
      return JOURS.map((titre, jour) => ({ jour, titre, resume: null, video_url: null, prompt: null, etapes: [], depannage: null }))
    case 'workshop_prompts':
      return []
    case 'prochaines_etapes':
      return [{ actif: false, eyebrow: 'Accompagnement · Mohamed', titre: 'La suite avec Mohamed', texte: "[À FOURNIR : ce que contient l'accompagnement, en deux ou trois phrases]", cta_libelle: "Découvrir l'accompagnement", cta_url: '#', note: null }]
    case 'invites':
      if (requete.method() !== 'GET') return { token: 'demo-0000' }
      return [
        { token: 'demo-1', plan_code: 'mensuel', label: 'Démo (en attente)', created_at: jourIso(0), expires_at: jourIso(14), used_at: null, created_by: s.eleve.id },
        { token: 'demo-2', plan_code: 'annuel', label: 'Démo (utilisé)', created_at: jourIso(-2), expires_at: jourIso(12), used_at: jourIso(-1), created_by: s.eleve.id },
      ]
    case 'rpc/plan_matrix':
      return MODULES.filter((m) => !m.is_intro).map((m) => ({ module_id: m.id, position: m.position, title: m.title, plan_codes: PLANS.filter((x) => numero(m) <= x.dernier).map((x) => x.code) }))
    case 'suivi_workshop':
      return [
        { id: 'd1', prenom: 'Démo A', email: 'demo.a@exemple.fr', plan_code: 'mensuel', j0_le: jourIso(-4), jour: 4, jours_termines: [0, 1], dernier_termine_at: jourIso(-2), jours_de_retard: 3 },
        { id: 'd2', prenom: 'Démo B', email: 'demo.b@exemple.fr', plan_code: 'annuel', j0_le: jourIso(-8), jour: 7, jours_termines: [0, 1, 2, 3, 4, 5, 6], dernier_termine_at: jourIso(-1), jours_de_retard: 1 },
      ]
    default:
      return []
  }
}

/* ------------------------------------------------------------------ */
/*  Le navigateur                                                      */
/* ------------------------------------------------------------------ */

function jeton(id) {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  return `${b({ alg: 'HS256', typ: 'JWT' })}.${b({ sub: id, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 36000 })}.demo`
}

async function page(navigateur, largeur, nom, connecte = true) {
  const s = scenario(nom)
  const contexte = await navigateur.newContext({
    viewport: { width: largeur, height: largeur < 600 ? 844 : 900 },
    deviceScaleFactor: largeur < 600 ? 3 : 1,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
  })
  const pg = await contexte.newPage()
  pg.on('pageerror', (e) => console.log('   erreur dans la page :', e.message))

  await pg.route(`${BASE}/**`, (r) => {
    const chemin = decodeURIComponent(new URL(r.request().url()).pathname)
    let fichier = path.join(DIST, chemin)
    if (!fichier.startsWith(DIST) || !existsSync(fichier) || chemin === '/') fichier = path.join(DIST, 'index.html')
    r.fulfill({ status: 200, contentType: TYPES[path.extname(fichier)] || 'application/octet-stream', body: readFileSync(fichier) })
  })

  if (connecte) {
    const user = { id: s.eleve.id, aud: 'authenticated', role: 'authenticated', email: s.eleve.email, app_metadata: {}, user_metadata: {}, created_at: jourIso(-4) }
    const session = { access_token: jeton(s.eleve.id), token_type: 'bearer', expires_in: 36000, expires_at: Math.floor(Date.now() / 1000) + 36000, refresh_token: 'demo', user }
    await pg.addInitScript((v) => localStorage.setItem('sb-demo-auth-token', v), JSON.stringify(session))
    await pg.route('https://demo.supabase.co/auth/v1/**', (r) => r.fulfill({ json: user }))
  } else {
    await pg.route('https://demo.supabase.co/auth/v1/**', (r) => r.fulfill({ status: 400, json: { error: 'demo' } }))
  }

  await pg.route('https://demo.supabase.co/rest/v1/**', (r) => {
    const req = r.request()
    let corps = repondre(s, req.url(), req)
    const objet = /vnd\.pgrst\.object/.test(req.headers()['accept'] || '')
    if (objet && Array.isArray(corps)) corps = corps[0] ?? null
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) })
  })
  await pg.route('https://demo.supabase.co/storage/v1/**', (r) => r.fulfill({ json: {} }))
  // Aucune vidéo n'est encore fournie : le serveur répond comme api/video-token.js
  // pour une leçon sans contenu.
  await pg.route('**/api/video-token**', (r) =>
    r.fulfill({ status: 404, json: { error: "Cette leçon n'a pas encore de contenu." } }))
  return { pg, contexte }
}

async function capture(pg, fichier, pleine = true) {
  await pg.waitForLoadState('networkidle')
  await pg.evaluate(() => document.fonts.ready)
  await pg.waitForTimeout(700)
  if (pleine) await pg.addStyleTag({ content: 'body{position:relative} nav.fixed{position:absolute!important}' })
  await pg.screenshot({ path: path.join(SORTIE, fichier), fullPage: pleine })
  console.log('  ', fichier)
}

const attendre = (pg, texte) =>
  pg.getByText(texte).first().waitFor({ timeout: 8000 }).catch(() => console.log(`   (repère « ${texte} » absent, capture quand même)`))

const navigateur = await chromium.launch()
for (const largeur of [390, 1440]) {
  const x = `-${largeur}.png`
  console.log(`Largeur ${largeur}`)

  let { pg, contexte } = await page(navigateur, largeur, 'eleve', false)
  await pg.goto(`${BASE}/`)
  await attendre(pg, 'Accéder à mon')
  await capture(pg, `01-connexion${x}`, false)
  await contexte.close()

  ;({ pg, contexte } = await page(navigateur, largeur, 'eleve'))
  await pg.goto(`${BASE}/`)
  await attendre(pg, 'Dans les autres offres')
  await capture(pg, `02-accueil${x}`)

  await pg.goto(`${BASE}/workshop`)
  await attendre(pg, 'Comment ça marche')
  await capture(pg, `03-parcours${x}`)

  await pg.goto(`${BASE}/workshop/jour/3`)
  await attendre(pg, 'Tous les jours')
  await capture(pg, `04-jour-3${x}`)

  await pg.goto(`${BASE}/lecon/103`)
  await attendre(pg, "J'ai terminé cette leçon")
  await capture(pg, `05-lecon-sans-video${x}`)
  await contexte.close()

  ;({ pg, contexte } = await page(navigateur, largeur, 'admin'))
  await pg.goto(`${BASE}/admin`)
  await attendre(pg, "Créer un lien d'invitation")
  await capture(pg, `06-admin-invitations${x}`)
  await contexte.close()
}

await navigateur.close()
