import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'

/**
 * ÉTEINT chez Mohamed : l'onglet n'apparaît que si CANDIDATURE_ACTIVE est à
 * `true` (src/lib/marque.js).
 *
 * Back-office → Candidatures : les candidatures « Rejoindre l'équipe ».
 *
 * La liste vient de `candidatures_admin()` (administrateurs seulement), qui
 * renvoie aussi la note interne : l'élève, lui, ne la voit jamais. On change
 * le statut (à l'étude, retenue, pas retenue) et la note ; l'élève voit son
 * statut dans sa page « Rejoindre l'équipe ».
 *
 * Rien ici ne promet un poste ni un revenu : c'est un tri de candidatures.
 */
const STATUTS = [
  ['a_l_etude', "À l'étude"],
  ['retenue', 'Retenue'],
  ['pas_retenue', 'Pas retenue'],
]

export default function Candidatures() {
  const [lignes, setLignes] = useState(null)
  const [erreur, setErreur] = useState('')
  const [filtre, setFiltre] = useState('a_l_etude')

  async function charger() {
    const { data, error } = await supabase.rpc('candidatures_admin')
    setErreur(error ? error.message : '')
    setLignes(data || [])
  }

  useEffect(() => {
    charger()
  }, [])

  if (!lignes) return <p className="text-muted">Chargement…</p>

  const vues = filtre === 'toutes' ? lignes : lignes.filter((l) => l.statut === filtre)
  const compte = (cle) => lignes.filter((l) => l.statut === cle).length

  return (
    <>
      <p className="max-w-[70ch] text-sm">
        Les élèves qui ont terminé le parcours peuvent candidater pour rejoindre l'équipe. C'est une
        candidature, pas une promesse d'emploi : réponds par le statut, la note reste interne.
      </p>

      <div data-filtres-candidatures className="mt-4 flex flex-wrap items-center gap-2">
        {[...STATUTS, ['toutes', 'Toutes']].map(([cle, nom]) => (
          <button
            key={cle}
            onClick={() => setFiltre(cle)}
            className={`rounded-full px-4 py-2 text-[13.5px] font-semibold transition ${
              filtre === cle ? 'bg-accent text-on-accent' : 'border border-line-strong bg-surface text-navy'
            }`}
          >
            {nom}
            <span className="ml-1.5 font-mono text-[12px] opacity-70">
              {cle === 'toutes' ? lignes.length : compte(cle)}
            </span>
          </button>
        ))}
      </div>

      {erreur && <p className="mt-4 text-sm font-semibold text-red-600">La base ne répond pas : {erreur}</p>}

      <div className="mt-5 space-y-3">
        {vues.map((c) => (
          <CarteCandidature key={c.id} c={c} onSave={charger} />
        ))}
        {!vues.length && (
          <p className="card py-8 text-center text-sm text-muted">Aucune candidature dans cette catégorie.</p>
        )}
      </div>
    </>
  )
}

function CarteCandidature({ c, onSave }) {
  const [statut, setStatut] = useState(c.statut)
  const [note, setNote] = useState(c.note || '')
  const [busy, setBusy] = useState(false)
  const [ok, setOk] = useState(false)
  const [erreur, setErreur] = useState('')
  const change = statut !== c.statut || note !== (c.note || '')
  const nom = [c.first_name, c.last_name].filter(Boolean).join(' ') || c.email

  async function enregistrer() {
    setBusy(true)
    setErreur('')
    const { error } = await supabase
      .from('candidatures')
      .update({ statut, note: note.trim() || null, updated_at: new Date().toISOString() })
      .eq('id', c.id)
    setBusy(false)
    if (error) return setErreur(`Enregistrement impossible : ${error.message}`)
    setOk(true)
    setTimeout(() => setOk(false), 2000)
    onSave()
  }

  // Un lien n'est cliquable que s'il est en https : le reste s'affiche en texte.
  const lien = /^https:\/\/\S+$/.test((c.projet || '').trim()) ? c.projet.trim() : null

  return (
    <article data-candidature className="card p-4 sm:p-5">
      <header className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <b className="block font-title text-[16px] font-bold text-navy">{nom}</b>
          <span className="text-[12.5px] text-muted">
            {c.email}
            {c.plan_label ? ` · ${c.plan_label}` : ''} · le{' '}
            {new Date(c.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
        <span className={`pill ${c.statut === 'retenue' ? 'pill-success' : 'pill-muted'}`}>
          {STATUTS.find(([k]) => k === c.statut)?.[1] || c.statut}
        </span>
      </header>

      <dl className="mt-4 grid gap-4 text-[14px] lg:grid-cols-3">
        <Bloc titre="Motivation" texte={c.motivation} />
        <div>
          <dt className="eyebrow">Son site</dt>
          <dd className="mt-1 whitespace-pre-line break-words leading-relaxed text-navy">
            {lien ? (
              <a href={lien} target="_blank" rel="noopener noreferrer nofollow" className="text-accent-text underline underline-offset-2">
                {lien}
              </a>
            ) : (
              c.projet
            )}
          </dd>
        </div>
        <Bloc titre="Disponibilités" texte={c.disponibilites} />
      </dl>

      <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[200px_minmax(0,1fr)_auto] sm:items-start">
        <select className="field" value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Statut">
          {STATUTS.map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <textarea
          className="field min-h-[48px]"
          rows={1}
          placeholder="Note interne (l'élève ne la voit pas)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button className="btn" disabled={busy || !change} onClick={enregistrer}>
          {busy ? 'Enregistrement…' : ok ? 'Enregistré' : 'Enregistrer'}
        </button>
      </div>
      {erreur && <p className="mt-2 text-sm font-semibold text-red-600">{erreur}</p>}
    </article>
  )
}

function Bloc({ titre, texte }) {
  return (
    <div>
      <dt className="eyebrow">{titre}</dt>
      <dd className="mt-1 whitespace-pre-line break-words leading-relaxed text-navy">{texte}</dd>
    </div>
  )
}
