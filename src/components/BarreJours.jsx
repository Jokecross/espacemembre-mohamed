import { Link } from 'react-router-dom'
import Icone from './Icone.jsx'
import { CANDIDATURE_ACTIVE } from '../lib/marque'

/**
 * La barre de progression J0 → J7 (verrouillé / ouvert / terminé), avec
 * l'accès « Outils et ressources » toujours à portée (et la candidature
 * « Rejoindre l'équipe » quand CANDIDATURE_ACTIVE est allumé).
 */
export default function BarreJours({ jours, actuel }) {
  const faits = jours.filter((j) => j.termine).length
  return (
    <div data-barre-jours className="card mt-5 p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="eyebrow">Ta progression</p>
        <p className="text-[12.5px] font-semibold text-muted">
          {faits} jour{faits > 1 ? 's' : ''} terminé{faits > 1 ? 's' : ''} sur {jours.length}
        </p>
      </div>

      <ol className="mt-3 grid grid-cols-8 gap-1.5 sm:gap-2">
        {jours.map((j) => {
          const etat = j.termine ? 'termine' : j.ouvert ? 'ouvert' : 'verrou'
          const classes =
            etat === 'termine'
              ? 'border-line-strong bg-panel text-navy [&_svg]:text-success'
              : etat === 'ouvert'
                ? 'border-accent/60 bg-accent-pastel text-navy'
                : 'border-line-strong bg-canvas text-muted'
          const contenu = (
            <>
              <span className="text-[12.5px] font-bold leading-none sm:text-[13.5px]">J{j.jour}</span>
              <span className="mt-1 grid h-[14px] place-items-center">
                {etat === 'termine' ? (
                  <Icone nom="valide" taille={13} epaisseur={2.6} />
                ) : etat === 'verrou' ? (
                  <Icone nom="cadenas" taille={12} />
                ) : (
                  <span className="h-[5px] w-[5px] rounded-full bg-accent" />
                )}
              </span>
            </>
          )
          const base = `flex min-h-[48px] flex-col items-center justify-center rounded-[10px] border ${classes} ${
            actuel === j.jour ? 'ring-2 ring-accent/70 ring-offset-2 ring-offset-surface' : ''
          }`
          return (
            <li key={j.jour} data-etat={etat}>
              {j.ouvert ? (
                <Link to={`/workshop/jour/${j.jour}`} className={base} aria-label={`Jour ${j.jour}, ${etat === 'termine' ? 'terminé' : 'ouvert'}`}>
                  {contenu}
                </Link>
              ) : (
                <span className={base} aria-label={`Jour ${j.jour}, verrouillé`}>
                  {contenu}
                </span>
              )}
            </li>
          )
        })}
      </ol>

      <div className={`mt-4 grid grid-cols-1 gap-2.5 ${CANDIDATURE_ACTIVE ? 'sm:grid-cols-2' : ''}`}>
        {CANDIDATURE_ACTIVE && (
          <Link to="/equipe" className="btn-ghost w-full justify-between">
            <span className="flex items-center gap-2.5">
              <Icone nom="equipe" taille={18} />
              Rejoindre l'équipe
            </span>
            <span className="pill pill-muted">Candidature</span>
          </Link>
        )}
        <Link to="/outils" className="btn-ghost w-full justify-between">
          <span className="flex items-center gap-2.5">
            <Icone nom="ressources" taille={18} />
            Outils et ressources
          </span>
          <Icone nom="fleche" taille={17} className="text-muted" />
        </Link>
      </div>
    </div>
  )
}
