import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icone from '../components/Icone.jsx'
import BarreJours from '../components/BarreJours.jsx'
import { useEtatWorkshop } from '../components/ProgrammeVerrouille.jsx'
import { tempsAvant, useWorkshop } from '../lib/useWorkshop.js'
import { CANDIDATURE_ACTIVE, JOURS_WORKSHOP, NOM_APP, OUTIL } from '../lib/marque.js'

/**
 * L'accueil du parcours : la progression J0 → J7, puis la liste des jours.
 * Une page par jour ensuite (`WorkshopJour.jsx`). Le contenu des jours
 * (vidéo, étapes, prompts) est à fournir par Mohamed : rien n'est inventé,
 * et un jour sans contenu n'affiche aucun bloc vide.
 *
 * Le J0 est ouvert dès la création du compte, puis un jour de plus toutes les
 * 24 h. C'est la base qui le décide (`mon_workshop`), pas le navigateur.
 */
export default function Workshop() {
  const { jours } = useWorkshop()
  const etat = useEtatWorkshop(true)
  const [, tic] = useState(0)

  // Les comptes à rebours avancent sans recharger la page.
  useEffect(() => {
    const t = setInterval(() => tic((x) => x + 1), 30000)
    return () => clearInterval(t)
  }, [])

  if (!jours) return <p className="text-muted">Chargement…</p>

  const introAFaire = etat && !etat.intro_ok && !etat.dispense && !etat.equipe
  // Le jour à faire : le premier jour ouvert qui n'est pas terminé.
  const aFaire = jours.find((j) => j.ouvert && !j.termine)

  return (
    <>
      <p className="eyebrow">Ton parcours · {JOURS_WORKSHOP} jours</p>
      <h1 className="mt-2 text-[30px] sm:text-[40px]">
        Ton parcours, <span className="mot-cle">jour après jour</span>
      </h1>
      <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed">
        En 7 jours, tu construis {NOM_APP} : de quoi trouver des commerces, leur préparer une démo et te
        faire payer. Le jour 0 crée ton app ; ensuite, un nouveau jour s'ouvre toutes les 24 heures.
      </p>

      <BarreJours jours={jours} />

      {/* ---------- Comment ça marche : trois gestes, dans l'ordre ---------- */}
      <section data-comment className="mt-5 rounded-[16px] border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-[17px] sm:text-[19px]">Comment ça marche</h2>
        <ol className="mt-3.5 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {GESTES.map((g, i) => (
            <li key={g.titre} className="flex gap-3 sm:flex-col sm:gap-2.5">
              <span className="num-video !h-[30px] !w-[34px] !text-[13px]">{i + 1}</span>
              <span className="min-w-0">
                <b className="block font-title text-[14.5px] font-bold text-navy">{g.titre}</b>
                <span className="mt-0.5 block text-[13.5px] leading-relaxed text-muted">{g.texte}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {introAFaire && (
        <section className="carte-phare mt-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            <div className="min-w-0 flex-1">
              <h2 className="text-[20px] sm:text-[22px]">Commence par ton Jour 0</h2>
              <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed">
                Une vidéo, puis le prompt qui crée ton app. Tout le reste part de là.
              </p>
            </div>
            <Link to="/workshop/jour/0" className="btn whitespace-nowrap">
              Ouvrir le Jour 0
              <Icone nom="fleche" taille={18} />
            </Link>
          </div>
        </section>
      )}

      <ol className="mt-6 space-y-2.5">
        {jours.map((j) => (
          <LigneJour key={j.jour} j={j} phare={aFaire?.jour === j.jour} />
        ))}
      </ol>

      {/* ---------- La fin du parcours : la candidature (éteinte chez Mohamed) ---------- */}
      {CANDIDATURE_ACTIVE && (
      <Link to="/equipe" data-vers-equipe className="ligne-video mt-6 !border-dashed">
        <span className="grid h-[58px] w-[58px] flex-none place-items-center rounded-[12px] border border-line-strong bg-canvas text-navy">
          <Icone nom="equipe" taille={22} />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-title text-[15.5px] font-bold leading-snug text-navy">Après le Jour {JOURS_WORKSHOP} : rejoindre l'équipe</b>
          <span className="mt-0.5 block text-[13px] text-muted">
            Une candidature, ouverte quand le parcours est terminé. Pas une offre d'emploi.
          </span>
        </span>
        <Icone nom="fleche" taille={17} className="text-muted" />
      </Link>
      )}
    </>
  )
}

/** Ce que l'élève fait, dans l'ordre. */
const GESTES = [
  { titre: 'Ouvre le jour', texte: 'Chaque jour s’ouvre 24 heures après le précédent. Le jour 0 crée ton app.' },
  { titre: 'Passe à la pratique', texte: `Copie le prompt du jour, colle-le dans ${OUTIL}, puis sers-toi de ta nouvelle page avec un vrai commerce.` },
  { titre: 'Termine le jour', texte: 'Clique sur « J’ai terminé » : ta progression se met à jour, et le jour suivant t’attend.' },
]

function LigneJour({ j, phare }) {
  const reste = tempsAvant(j.ouvre_le)
  const corps = (
    <>
      <span className={`jour-num ${phare ? 'atteint' : ''}`}>
        <small>Jour</small>
        <b>{j.jour}</b>
      </span>
      <span className="min-w-0 flex-1">
        <b className={`block font-title text-[15.5px] font-bold leading-snug ${j.ouvert ? 'text-navy' : 'text-muted'}`}>
          {j.titre}
        </b>
        {j.duree && <span className="mt-0.5 block text-[13px] text-muted">{j.duree}</span>}
        {!j.ouvert && (
          <span className="mt-1 block text-[13px] font-semibold text-muted sm:hidden">
            {reste ? `S'ouvre dans ${reste}` : 'Bientôt'}
          </span>
        )}
      </span>
      {j.termine ? (
        <span className="pill pill-success">
          <Icone nom="valide" taille={12} epaisseur={2.6} /> Terminé
        </span>
      ) : j.ouvert ? (
        <span className={`rond-etat ${phare ? 'bg-accent text-on-accent' : 'border border-line-strong text-navy'}`}>
          <Icone nom="fleche" taille={16} />
        </span>
      ) : (
        <>
          <span className="hidden text-right text-[12px] font-semibold text-muted sm:block">
            {reste ? (
              <>
                s'ouvre dans
                <b className="block font-title text-[13.5px] text-navy">{reste}</b>
              </>
            ) : (
              'Bientôt'
            )}
          </span>
          <span className="rond-etat border border-line-strong text-muted">
            <Icone nom="cadenas" taille={15} />
          </span>
        </>
      )}
    </>
  )
  return (
    <li data-jour={j.jour} data-ouvert={j.ouvert ? 'oui' : 'non'}>
      {j.ouvert ? (
        <Link to={`/workshop/jour/${j.jour}`} className={`ligne-video ${phare ? '!border-accent/60' : ''}`}>
          {corps}
        </Link>
      ) : (
        <div className="ligne-video verrou">{corps}</div>
      )}
    </li>
  )
}
