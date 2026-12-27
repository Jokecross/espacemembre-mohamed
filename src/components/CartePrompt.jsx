import { useEffect, useRef, useState } from 'react'
import Icone from './Icone.jsx'
import { copierTexte } from '../lib/copier.js'

/** L'outil où coller le prompt, en gris : on ne nomme aucun logiciel côté
 *  élève (« l'outil IA »), et le vert reste rare. */
function Etiquette({ outil }) {
  if (!outil) return null
  return (
    <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-line-strong bg-panel px-3 py-1.5 font-mono text-[11.5px] font-medium leading-tight text-ink">
      <span aria-hidden="true" className="h-1.5 w-1.5 flex-none rounded-full bg-accent" />
      <span className="min-w-0">À coller dans : {outil}</span>
    </span>
  )
}

/** Une consigne qui commence par « Ensuite » se lit après le prompt. */
const estApres = (consigne) => /^ensuite\b/i.test((consigne || '').trim())

/**
 * Une carte par prompt : l'étiquette de l'outil, le titre, la consigne, le
 * prompt et le bouton « Copier le prompt ». Le workshop de Mohamed est à fournir :
 * la carte ne s'affiche que si le back-office en contient un.
 *
 * Le texte n'est jamais retouché : ce qui s'affiche est, au caractère près,
 * ce que le bouton copie.
 */
export default function CartePrompt({ prompt, numero, rang }) {
  const [copie, setCopie] = useState(false)
  const [echec, setEchec] = useState(false)
  const [entier, setEntier] = useState(false)
  const minuteur = useRef(null)
  useEffect(() => () => clearTimeout(minuteur.current), [])

  const texte = prompt.texte || ''
  const avant = prompt.consigne && !estApres(prompt.consigne) ? prompt.consigne : null
  const apres = prompt.consigne && estApres(prompt.consigne) ? prompt.consigne : null

  async function copier() {
    const ok = await copierTexte(texte)
    setEchec(!ok)
    if (!ok) return
    setCopie(true)
    clearTimeout(minuteur.current)
    minuteur.current = setTimeout(() => setCopie(false), 2000)
  }

  return (
    <section data-prompt={numero} className="mt-4 rounded-[16px] border border-line-strong bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Etiquette outil={prompt.a_coller_dans} />
        {rang && <span data-rang className="text-[12px] font-semibold uppercase tracking-[.12em] text-muted">{rang}</span>}
      </div>
      <h3 className="mt-3 text-[17px] font-bold leading-snug sm:text-[18px]">{prompt.titre}</h3>
      {avant && <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink">{avant}</p>}

      {!texte.trim() ? null : (
        <>
          <div className="relative mt-4">
            <pre
              data-prompt-texte
              tabIndex={0}
              className={`whitespace-pre-wrap break-words rounded-xl border border-line bg-canvas p-4 font-mono text-[12.5px] leading-[1.6] text-ink ${
                entier ? '' : 'max-h-[calc(1.6em*6+2rem+2px)] overflow-hidden'
              }`}
            >
              {texte}
            </pre>
            {!entier && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-px bottom-px h-10 rounded-b-xl"
                style={{ background: 'linear-gradient(180deg, rgb(var(--rgb-bg) / 0), rgb(var(--rgb-bg)))' }}
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => setEntier(!entier)}
            className="mt-1 min-h-[44px] text-sm font-bold text-navy underline underline-offset-2"
          >
            {entier ? 'Réduire' : 'Afficher tout'}
          </button>

          <button type="button" onClick={copier} aria-live="polite" className="btn mt-1 min-h-[56px] w-full text-[16px]">
            <Icone nom={copie ? 'valide' : 'copier'} taille={20} epaisseur={copie ? 2.2 : 1.6} />
            {copie ? 'Copié' : 'Copier le prompt'}
          </button>
          {echec && (
            <p className="mt-2 text-sm font-semibold text-red-600">
              Ton navigateur a bloqué la copie. Clique sur « Afficher tout », sélectionne le texte et copie-le à la main.
            </p>
          )}
        </>
      )}

      {apres && (
        <p className="mt-4 flex gap-2.5 border-t border-line pt-3.5 text-[14.5px] leading-relaxed text-ink">
          <Icone nom="fleche" taille={17} className="mt-[3px] text-accent" />
          <span className="min-w-0">{apres}</span>
        </p>
      )}
    </section>
  )
}

/** Une étape à faire à la main : pas de prompt, pas de bouton Copier. */
export function CarteManuelle({ prompt, numero, children }) {
  const lignes = (prompt.texte || '').split('\n').map((l) => l.trim()).filter(Boolean)
  return (
    <section data-manuel={numero} className="mt-4 rounded-[16px] border border-line-strong bg-surface p-4 sm:p-5">
      <Etiquette outil={prompt.a_coller_dans} />
      <h3 className="mt-3 text-[17px] font-bold leading-snug sm:text-[18px]">{prompt.titre}</h3>
      {prompt.consigne && <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink">{prompt.consigne}</p>}
      <ul className="mt-4 space-y-3">
        {lignes.map((l, i) => (
          <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-navy">
            <span aria-hidden="true" className="mt-[9px] h-[6px] w-[6px] flex-none rounded-full bg-accent" />
            <span className="min-w-0 flex-1">{l}</span>
          </li>
        ))}
      </ul>
      {children}
    </section>
  )
}
