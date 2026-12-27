import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import Icone from '../components/Icone.jsx'
import { JOURS_WORKSHOP, MARQUE } from '../lib/marque.js'

/**
 * ÉTEINT chez Mohamed : la page n'est montée que si CANDIDATURE_ACTIVE est à
 * `true` (src/lib/marque.js). Gardée telle quelle pour pouvoir la rallumer.
 *
 * « Rejoindre l'équipe » : une CANDIDATURE, ouverte quand l'élève a terminé
 * le dernier jour du parcours. Ce n'est ni une offre d'emploi ni une
 * promesse de revenu, et la page le dit.
 *
 * Trois champs, rien de plus : la motivation, le projet (un lien public ou
 * une description) et les disponibilités. Aucun champ ne demande un mot de
 * passe ni un montant.
 *
 * La base fait foi : `ma_candidature()` dit si la candidature est ouverte
 * et renvoie celle de l'élève (sans la note interne de l'équipe).
 */
const STATUTS = {
  a_l_etude: { libelle: "À l'étude", classe: 'pill-muted' },
  retenue: { libelle: 'Retenue', classe: 'pill-success' },
  pas_retenue: { libelle: 'Pas retenue', classe: 'pill-muted' },
}

export default function Rejoindre({ member }) {
  const [etat, setEtat] = useState(null)
  const [form, setForm] = useState({ motivation: '', projet: '', disponibilites: '', compris: false })
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')

  async function charger() {
    const { data, error } = await supabase.rpc('ma_candidature')
    setEtat(error ? { erreur: error.message } : data || {})
  }

  useEffect(() => {
    charger()
  }, [])

  async function envoyer(e) {
    e.preventDefault()
    setErreur('')
    setBusy(true)
    const { error } = await supabase.from('candidatures').insert({
      member_id: member.id,
      motivation: form.motivation.trim(),
      projet: form.projet.trim(),
      disponibilites: form.disponibilites.trim(),
    })
    setBusy(false)
    if (error)
      return setErreur(
        /duplicate|unique/i.test(error.message)
          ? 'Tu as déjà envoyé une candidature.'
          : `Envoi impossible : ${error.message}`,
      )
    charger()
  }

  if (!etat) return <p className="text-muted">Chargement…</p>

  const candidature = etat.candidature
  const statut = STATUTS[candidature?.statut] || STATUTS.a_l_etude

  return (
    <div className="max-w-[760px]">
      <p className="eyebrow">Rejoindre l'équipe · candidature</p>
      <h1 className="mt-2 text-[30px] leading-tight sm:text-[40px]">
        Rejoindre l'équipe de {MARQUE} : <span className="mot-cle">candidate</span>
      </h1>
      <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed">
        À la fin du parcours, tu peux proposer ta candidature pour rejoindre l'équipe. L'équipe étudie chaque
        dossier, et tu suis sa réponse ici.
      </p>

      <p data-pas-promesse className="mt-4 rounded-[14px] border border-line bg-surface px-4 py-3.5 text-[14px] leading-relaxed text-ink">
        <b className="text-navy">C'est une candidature, pas une offre d'emploi.</b> Elle ne vaut ni promesse de poste,
        ni promesse de rémunération ou de revenu. Toutes les candidatures ne sont pas retenues.
      </p>

      {etat.erreur && (
        <p className="mt-5 text-sm font-semibold text-red-600">La base ne répond pas : {etat.erreur}</p>
      )}

      {candidature ? (
        /* ---------- Déjà envoyée : le suivi ---------- */
        <section data-candidature-envoyee className="carte-phare mt-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-success text-canvas">
              <Icone nom="valide" taille={20} epaisseur={2.6} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[20px]">Ta candidature est envoyée</h2>
              <p className="text-[13px] text-muted">
                Le {new Date(candidature.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
            <span className={`pill ${statut.classe}`}>{statut.libelle}</span>
          </div>
          <dl className="mt-5 space-y-4 border-t border-line pt-4 text-[14.5px]">
            <Rappel titre="Ta motivation" texte={candidature.motivation} />
            <Rappel titre="Ton site" texte={candidature.projet} />
            <Rappel titre="Tes disponibilités" texte={candidature.disponibilites} />
          </dl>
        </section>
      ) : !etat.ouverte ? (
        /* ---------- Pas encore ouverte ---------- */
        <section data-candidature-fermee className="ligne-video verrou mt-6 !items-start">
          <span className="rond-etat mt-0.5 border border-line-strong text-muted">
            <Icone nom="cadenas" taille={15} />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block font-title text-[15.5px] font-bold text-navy">
              La candidature s'ouvre à la fin de ton parcours
            </b>
            <span className="mt-1 block text-[14px] leading-relaxed text-muted">
              Termine le Jour {JOURS_WORKSHOP} (« J'ai terminé le Jour {JOURS_WORKSHOP} ») : ce formulaire s'ouvre
              aussitôt.
            </span>
            <Link to="/workshop" className="btn-ghost mt-4 w-full sm:w-auto">
              Voir mon parcours
              <Icone nom="fleche" taille={16} />
            </Link>
          </span>
        </section>
      ) : (
        /* ---------- Le formulaire ---------- */
        <form data-candidature-formulaire onSubmit={envoyer} className="card mt-6 space-y-5 p-5 sm:p-7">
          <Champ
            titre="Ta motivation"
            aide="Pourquoi tu veux rejoindre l'équipe, et ce que tu peux y apporter."
            requis
          >
            <textarea
              className="field min-h-[130px]"
              maxLength={3000}
              required
              value={form.motivation}
              onChange={(e) => setForm({ ...form, motivation: e.target.value })}
            />
          </Champ>

          <Champ
            titre="Ton site"
            aide="Un lien public vers un site ou une app que tu as créés, ou une description. Jamais un accès à ton compte."
            requis
          >
            <textarea
              className="field min-h-[110px]"
              maxLength={2000}
              required
              value={form.projet}
              onChange={(e) => setForm({ ...form, projet: e.target.value })}
            />
          </Champ>

          <Champ titre="Tes disponibilités" aide="Les jours, les horaires, le temps que tu peux y consacrer." requis>
            <input
              className="field"
              maxLength={500}
              required
              value={form.disponibilites}
              onChange={(e) => setForm({ ...form, disponibilites: e.target.value })}
            />
          </Champ>

          <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-relaxed text-ink">
            <input
              type="checkbox"
              required
              checked={form.compris}
              onChange={(e) => setForm({ ...form, compris: e.target.checked })}
              className="mt-1 h-4 w-4 flex-none accent-[#14182b]"
            />
            <span>
              J'ai compris que c'est une candidature : elle ne vaut ni promesse d'emploi, ni promesse de revenu.
            </span>
          </label>

          {erreur && <p className="text-sm font-semibold text-red-600">{erreur}</p>}

          <button className="btn w-full sm:w-auto" disabled={busy}>
            {busy ? 'Envoi…' : 'Envoyer ma candidature'}
            {!busy && <Icone nom="fleche" taille={18} />}
          </button>
        </form>
      )}
    </div>
  )
}

function Champ({ titre, aide, requis, children }) {
  return (
    <label className="block">
      <span className="block font-title text-[15px] font-semibold text-navy">
        {titre}
        {requis && <span className="ml-1 text-muted">*</span>}
      </span>
      {aide && <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">{aide}</span>}
      <span className="mt-2 block">{children}</span>
    </label>
  )
}

function Rappel({ titre, texte }) {
  return (
    <div>
      <dt className="eyebrow">{titre}</dt>
      <dd className="mt-1 whitespace-pre-line leading-relaxed text-navy">{texte}</dd>
    </div>
  )
}
