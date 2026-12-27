import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icone from './Icone.jsx'
import { supabase } from '../lib/supabase.js'

/**
 * Le bandeau qui annonce l'ouverture du reste du programme.
 *
 * Un module rattaché à un jour s'ouvre avec ce jour ; tous les autres de
 * sa formule arrivent au jour réglé dans le back-office (3 par défaut).
 * Plutôt que de laisser l'élève buter sur des cadenas
 * sans explication, on lui dit quand et pourquoi.
 */
/** Le nombre vient du réglage du back-office : aucun texte ne l'écrit en dur. */
export function videosOuvertes(n) {
  if (n === 1) return 'ton premier module'
  return n > 1 ? `tes ${n} premiers modules` : 'tes premiers modules'
}

export default function ProgrammeVerrouille({ etat }) {
  if (!etat || etat.dispense || etat.equipe) return null
  if (etat.jour >= etat.jour_deblocage) return null

  const restants = etat.jour_deblocage - etat.jour

  return (
    <section className="card flex flex-wrap items-center gap-4 border-accent/30 bg-panel p-5">
      <span className="grid h-12 w-12 flex-none place-items-center rounded-xl border border-line-strong bg-canvas text-muted">
        <Icone nom="cadenas" taille={20} />
      </span>

      {/* Largeur minimale : sous ce seuil, le bouton passe à la ligne au lieu
          d'écraser le texte en un mot par ligne. */}
      <div className="min-w-[200px] flex-1">
        <b className="block font-title font-bold text-navy">
          Le reste de ton programme s'ouvre au Jour {etat.jour_deblocage} de ton parcours
        </b>
        <span className="text-sm">
          {restants === 1
            ? 'Demain, tous les modules de ta formule seront accessibles. En attendant, avance sur ton parcours.'
            : `Encore ${restants} jours. En attendant, avance sur ton parcours.`}
        </span>
      </div>

      <Link to="/workshop" className="btn w-full whitespace-nowrap px-5 py-2.5 text-[13px] sm:w-auto">
        {etat.jour === 0 ? 'Voir mon parcours' : `Faire le Jour ${etat.jour}`}
      </Link>
    </section>
  )
}

/** L'état du workshop, partagé par la page d'accueil. */
export function useEtatWorkshop(actif = true) {
  const [etat, setEtat] = useState(null)
  useEffect(() => {
    if (!actif) return
    supabase.rpc('mon_etat_workshop').then(({ data }) => setEtat(data || null))
  }, [actif])
  return etat
}
