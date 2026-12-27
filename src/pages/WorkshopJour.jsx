import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import Icone from '../components/Icone.jsx'
import BarreJours from '../components/BarreJours.jsx'
import CartePrompt, { CarteManuelle } from '../components/CartePrompt.jsx'
import VideoRessource from '../components/VideoRessource.jsx'
import LecteurLecon from '../components/LecteurLecon.jsx'
import { enregistrerAvancement, marquerLeconVue, moduleDuJour, tempsAvant, useWorkshop } from '../lib/useWorkshop.js'
import { lecteur } from '../lib/lecteur.js'
import { CANDIDATURE_ACTIVE, FORMATEUR, JOURS_WORKSHOP, OUTIL } from '../lib/marque.js'

/**
 * La page d'un jour, toujours dans le même ordre : le titre et la durée ; la
 * vidéo du jour (au jour 0 : les vidéos d'introduction) ; les étapes, les
 * prompts et « À vérifier » SEULEMENT si le back-office en contient (le
 * workshop de Mohamed est à fournir : rien de vide ne s'affiche, un repère
 * [À FOURNIR] le dit) ; « J'ai terminé » ; puis le jour suivant.
 *
 * Tout le contenu vient de la base (`mon_workshop`), qui ne le renvoie que
 * pour un jour ouvert. La vidéo « module:N » est la leçon du module N : le
 * serveur ne la signe que si ce module est ouvert pour l'élève.
 */
export default function WorkshopJour() {
  const { n } = useParams()
  const num = Number(n)
  const { jours, recharger } = useWorkshop()
  const [cases, setCases] = useState([])
  const [termine, setTermine] = useState(false)
  const [erreur, setErreur] = useState('')
  // La leçon derrière la vidéo du jour : undefined = on cherche, null = fermée.
  const [lecon, setLecon] = useState(undefined)

  const j = jours?.find((x) => x.jour === num)
  const positionVideo = j?.ouvert ? moduleDuJour(j.video_url) : null

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [num])

  // Ce qui est en base fait foi à l'arrivée sur un jour. Ensuite, c'est la
  // page qui mène, et les enregistrements se suivent un par un.
  const etat = useRef({ cases: [], termine: false })
  const file = useRef(Promise.resolve())
  const charge = j ? j.jour : null
  useEffect(() => {
    if (charge === null) return
    etat.current = { cases: Array.isArray(j.cases) ? j.cases : [], termine: !!j.termine }
    setCases(etat.current.cases)
    setTermine(etat.current.termine)
    setErreur('')
  }, [charge]) // eslint-disable-line react-hooks/exhaustive-deps

  // La leçon du module du jour. Les règles de la base ne la renvoient que si
  // le module est ouvert (introduction vue, jour atteint).
  useEffect(() => {
    if (!positionVideo) return setLecon(null)
    setLecon(undefined)
    let vivant = true
    supabase
      .from('lessons')
      .select('id, title, duration_seconds, modules!inner(position)')
      .eq('modules.position', positionVideo)
      .order('position')
      .limit(1)
      .then(({ data }) => vivant && setLecon(data?.[0] || null))
    return () => {
      vivant = false
    }
  }, [positionVideo])

  if (!Number.isInteger(num) || num < 0 || num > JOURS_WORKSHOP) return <Navigate to="/workshop" replace />
  if (!jours) return <p className="text-muted">Chargement…</p>
  if (!j) return <Navigate to="/workshop" replace />

  const precedent = jours.find((x) => x.jour === num - 1)
  const suivant = jours.find((x) => x.jour === num + 1)
  const aVerifier = Array.isArray(j.a_verifier) ? j.a_verifier : []
  const etapes = Array.isArray(j.etapes) ? j.etapes : []
  const prompts = (Array.isArray(j.prompts) ? j.prompts : []).filter((p) => (p.texte || '').trim())
  const depannage = (Array.isArray(j.depannage) ? j.depannage : []).filter((d) => (d.texte || '').trim())
  const toutCoche = aVerifier.every((_, i) => cases.includes(i))
  const nbPrompts = prompts.filter((x) => x.type !== 'manuel').length

  function sauver(nouvellesCases, nouveauTermine) {
    etat.current = { cases: nouvellesCases, termine: nouveauTermine }
    setCases(nouvellesCases)
    setTermine(nouveauTermine)
    file.current = file.current.then(async () => {
      const { cases: c, termine: t } = etat.current
      const e = await enregistrerAvancement(num, c, t)
      setErreur(e ? `Enregistrement impossible : ${e}` : '')
      // Terminer le jour, c'est aussi avoir vu sa vidéo : l'accueil suit.
      if (!e && t && lecon?.id) await marquerLeconVue(lecon.id)
      if (!e) await recharger()
    })
  }
  const basculer = (i) => {
    const avant = etat.current.cases
    const nouvelles = avant.includes(i) ? avant.filter((c) => c !== i) : [...avant, i].sort((a, b) => a - b)
    sauver(nouvelles, etat.current.termine && aVerifier.every((_, k) => nouvelles.includes(k)))
  }

  return (
    <div className="max-w-[860px]">
      <Link
        to="/workshop"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-navy"
      >
        <span className="rotate-180"><Icone nom="fleche" taille={15} /></span>
        Tous les jours
      </Link>

      {/* ---------- 1. Le titre et la durée ---------- */}
      <header className="mt-2 flex items-start gap-4">
        <span className={`jour-num ${j.ouvert ? 'atteint' : ''}`}>
          <small>Jour</small>
          <b>{num}</b>
        </span>
        <div className="min-w-0">
          <h1 data-titre-jour className="text-[25px] leading-tight sm:text-[34px]">
            Jour {num} · {j.titre}
          </h1>
          {(j.duree || lecon?.duration_seconds > 0) && (
            <p className="mt-2 inline-flex items-center gap-2 font-mono text-[12.5px] text-muted">
              <Icone nom="cible" taille={14} />
              {j.duree || `Vidéo · ${Math.max(1, Math.round(lecon.duration_seconds / 60))} min`}
            </p>
          )}
        </div>
      </header>
      {j.objectif && (
        <p data-objectif className="mt-4 max-w-[68ch] text-[15.5px] leading-relaxed text-navy">
          <b className="font-semibold text-accent-text">Objectif : </b>
          {j.objectif}
        </p>
      )}

      <BarreJours jours={jours} actuel={num} />

      {!j.ouvert ? (
        <div data-jour-ferme className="ligne-video verrou mt-5">
          <Icone nom="cadenas" taille={18} className="flex-none text-muted" />
          <p className="min-w-0 flex-1 text-[14.5px] text-navy">
            {tempsAvant(j.ouvre_le) ? `Le Jour ${num} s'ouvre dans ${tempsAvant(j.ouvre_le)}.` : `Le Jour ${num} n'est pas encore ouvert.`}
          </p>
        </div>
      ) : (
        <>
          {num > 0 && precedent && !precedent.termine && (
            <p data-ordre className="mt-4 rounded-[14px] border border-dashed border-line-strong bg-panel p-4 text-[14.5px] leading-relaxed text-navy">
              Tu n'as pas encore terminé le Jour {num - 1}. Fais les jours dans l'ordre : chaque jour s'appuie sur le
              précédent.{' '}
              <Link to={`/workshop/jour/${num - 1}`} className="font-semibold text-accent-text underline underline-offset-2">
                Retourner au Jour {num - 1}
              </Link>
            </p>
          )}

          {/* ---------- 2. La vidéo ---------- */}
          {num === 0 ? (
            <Introduction />
          ) : positionVideo ? (
            <section data-video className="mt-6">
              <h2 className="text-[19px] sm:text-[21px]">La vidéo du jour</h2>
              <div className="mt-3">
                {lecon === undefined ? (
                  <div className="aspect-video rounded-[16px] border border-line bg-surface" />
                ) : lecon ? (
                  <LecteurLecon lessonId={lecon.id} titre={`Vidéo du Jour ${num}`} onFin={() => marquerLeconVue(lecon.id)} />
                ) : (
                  <div data-video-fermee className="ligne-video verrou">
                    <Icone nom="cadenas" taille={18} className="flex-none text-muted" />
                    <p className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-navy">
                      Cette vidéo s'ouvre une fois tes vidéos d'introduction regardées.{' '}
                      <Link to="/workshop/jour/0" className="font-semibold text-accent-text underline underline-offset-2">
                        Aller au Jour 0
                      </Link>
                    </p>
                  </div>
                )}
              </div>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">
                Regarde la vidéo, puis reproduis-la avec {OUTIL}, sur ordinateur, à ton rythme.
              </p>
            </section>
          ) : j.video_url ? (
            <section data-video className="mt-6">
              <h2 className="text-[19px] sm:text-[21px]">La vidéo du jour</h2>
              <div className="mt-3">
                {j.video_url.startsWith('ressource:') ? (
                  <VideoRessource cle={j.video_url.slice('ressource:'.length)} titre={`Vidéo du Jour ${num}`} />
                ) : (
                  <div className="aspect-video overflow-hidden rounded-[14px] border border-line bg-black">
                    <iframe src={lecteur(j.video_url)} title={`Vidéo du Jour ${num}`} allow="fullscreen" allowFullScreen className="h-full w-full border-0" />
                  </div>
                )}
              </div>
            </section>
          ) : !etapes.length && !prompts.length ? (
            <p data-jour-vide className="mt-6">
              <span className="todo">[À FOURNIR : le contenu de ce jour (workshop de Mohamed)]</span>
            </p>
          ) : null}

          {/* ---------- 3. Les étapes (seulement si le back-office en a) ---------- */}
          {!!etapes.length && (
            <section data-etapes className="mt-7">
              <h2 className="text-[19px] sm:text-[21px]">Les étapes</h2>
              <ol className="mt-3 rounded-[16px] border border-line bg-surface p-4 sm:p-5">
                {etapes.map((texte, i) => (
                  <li key={i} className="relative flex gap-3.5 pb-5 last:pb-0">
                    {i < etapes.length - 1 && (
                      <span aria-hidden="true" className="absolute bottom-0 left-[16px] top-8 w-px bg-line-strong" />
                    )}
                    <span className="num-video !h-[30px] !w-[34px] !text-[13px]">{i + 1}</span>
                    <p className="min-w-0 flex-1 pt-[4px] text-[14.5px] leading-relaxed text-navy">{texte}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* ---------- 4. Les prompts (aucun fourni pour l'instant) ---------- */}
          {!!prompts.length && (
            <section data-prompts className="mt-7">
              <h2 className="text-[19px] sm:text-[21px]">{prompts.length > 1 ? 'Tes prompts du jour' : 'Ton prompt du jour'}</h2>
              {prompts.map((p) =>
                p.type === 'manuel' ? (
                  <CarteManuelle key={p.ordre} prompt={p} numero={`${num}.${p.ordre}`} />
                ) : (
                  <CartePrompt
                    key={p.ordre}
                    prompt={p}
                    numero={`${num}.${p.ordre}`}
                    rang={nbPrompts > 1 ? `Prompt ${prompts.filter((x) => x.type !== 'manuel' && x.ordre <= p.ordre).length} sur ${nbPrompts}` : null}
                  />
                ),
              )}
            </section>
          )}

          {/* ---------- 5. À vérifier ---------- */}
          {!!aVerifier.length && (
            <section data-verifier className="mt-7">
              <h2 className="text-[19px] sm:text-[21px]">À vérifier avant de continuer</h2>
              <ul className="mt-3 space-y-2">
                {aVerifier.map((texte, i) => {
                  const coche = cases.includes(i)
                  return (
                    <li key={i}>
                      <label
                        className={`flex min-h-[52px] cursor-pointer items-center gap-3.5 rounded-[14px] border px-4 py-3 transition ${
                          coche ? 'border-accent/50 bg-accent-pastel' : 'border-line bg-surface'
                        }`}
                      >
                        <input type="checkbox" className="peer sr-only" checked={coche} onChange={() => basculer(i)} />
                        <span
                          aria-hidden="true"
                          className={`grid h-6 w-6 flex-none place-items-center rounded-[7px] border-2 peer-focus-visible:ring-4 peer-focus-visible:ring-accent/30 ${
                            coche ? 'border-transparent bg-accent text-on-accent' : 'border-line-strong'
                          }`}
                        >
                          {coche && <Icone nom="valide" taille={15} epaisseur={2.8} />}
                        </span>
                        <span className="min-w-0 text-[14.5px] leading-relaxed text-navy">{texte}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {/* ---------- 6. Si ça ne marche pas (seulement s'il y a du contenu) ---------- */}
          {!!depannage.length && (
            <details data-depannage className="group mt-7 rounded-[14px] border border-line bg-surface">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-3 px-4 text-[15.5px] font-bold text-navy sm:px-5">
                <Icone nom="outil" taille={18} className="text-muted" />
                <span className="flex-1">Si ça ne marche pas</span>
                <span className="rotate-90 text-muted transition group-open:-rotate-90">
                  <Icone nom="fleche" taille={16} />
                </span>
              </summary>
              <div className="px-4 pb-4 sm:px-5">
                {depannage.map((d, i) => (
                  <CartePrompt
                    key={i}
                    numero={`${num}.sos${i + 1}`}
                    prompt={{ titre: d.titre, texte: d.texte, consigne: d.consigne, a_coller_dans: d.a_coller_dans }}
                  />
                ))}
              </div>
            </details>
          )}

          {/* ---------- 7. J'ai terminé ---------- */}
          <section data-terminer className="mt-7">
            {termine ? (
              <div className="flex flex-wrap items-center gap-3 rounded-[16px] border border-success/40 bg-success-bg p-4 sm:p-5">
                <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-success text-canvas">
                  <Icone nom="valide" taille={20} epaisseur={2.6} />
                </span>
                <p className="min-w-0 flex-1 font-title text-[15.5px] font-bold text-navy">Jour {num} terminé</p>
                <button type="button" onClick={() => sauver(etat.current.cases, false)} className="min-h-[44px] text-[13px] font-semibold text-muted underline underline-offset-2 hover:text-navy">
                  Annuler
                </button>
              </div>
            ) : (
              <>
                <button type="button" disabled={!toutCoche} onClick={() => sauver(etat.current.cases, true)} className="btn min-h-[56px] w-full text-[16px]">
                  <Icone nom="valide" taille={20} epaisseur={2.2} />
                  J'ai terminé le Jour {num}
                </button>
                {!toutCoche && (
                  <p className="mt-2 text-center text-[13px] text-muted">Coche d'abord chaque point de « À vérifier ».</p>
                )}
              </>
            )}
            {erreur && <p className="mt-2 text-sm font-semibold text-red-600">{erreur}</p>}
          </section>

          {/* ---------- 8. Le jour suivant, ou la candidature ---------- */}
          {suivant ? (
            <JourSuivant jour={suivant} />
          ) : !CANDIDATURE_ACTIVE ? null : (
            <Link data-suivant to="/equipe" className="ligne-video mt-7">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-[12px] border border-line-strong bg-canvas text-navy">
                <Icone nom="equipe" taille={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="eyebrow block">La fin du parcours</span>
                <b className="mt-0.5 block font-title text-[15px] font-bold leading-snug text-navy">
                  Rejoindre l'équipe : la candidature
                </b>
                <span className="mt-0.5 block text-[13px] text-muted">
                  {termine ? 'Ouverte : tu peux candidater.' : `S'ouvre quand tu as terminé le Jour ${num}.`}
                </span>
              </span>
              <Icone nom="fleche" taille={18} className="text-navy" />
            </Link>
          )}
        </>
      )}
    </div>
  )
}

/** Le jour 0 : les vidéos d'introduction (modules marqués is_intro), dans l'ordre. */
function Introduction() {
  const [lecons, setLecons] = useState(null)

  useEffect(() => {
    let vivant = true
    Promise.all([
      supabase
        .from('lessons')
        .select('id, title, duration_seconds, position, modules!inner(position, is_intro, jour_parcours)'),
      supabase.from('lesson_progress').select('lesson_id'),
    ]).then(([{ data }, { data: vues }]) => {
      if (!vivant) return
      const faites = new Set((vues || []).map((v) => v.lesson_id))
      setLecons(
        (data || [])
          // L'introduction : les modules marqués is_intro, sinon celui du jour 0.
          .filter((l) => l.modules?.is_intro || l.modules?.jour_parcours === 0)
          .map((l) => ({ ...l, vue: faites.has(l.id) }))
          .sort((a, b) => a.modules.position - b.modules.position || a.position - b.position),
      )
    })
    return () => {
      vivant = false
    }
  }, [])

  const suivante = lecons?.find((l) => !l.vue)?.id

  if (lecons?.length === 0) return null

  return (
    <>
      <section data-introduction className="mt-6">
        <h2 className="text-[19px] sm:text-[21px]">Pour commencer</h2>
        <p className="mt-1.5 max-w-[60ch] text-[14.5px] leading-relaxed text-muted">
          Regarde cette vidéo avant de créer ton app : {FORMATEUR} t'explique ce que tu vas vendre aux commerces.
          Ensuite, suis les étapes juste en dessous.
        </p>
        <ol className="mt-4 space-y-2.5">
          {lecons === null && <li className="text-sm text-muted">Chargement…</li>}
          {lecons?.map((l, i) => (
            <li key={l.id}>
              <Link to={`/lecon/${l.id}`} className={`ligne-video ${l.id === suivante ? 'prochaine' : ''}`}>
                <span className="num-video">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1">
                  <b className="block font-title text-[15px] font-semibold leading-snug text-navy">{l.title}</b>
                  {l.duration_seconds > 0 && (
                    <span className="mt-0.5 block font-mono text-[12px] text-muted">
                      {Math.max(1, Math.round(l.duration_seconds / 60))} min
                    </span>
                  )}
                </span>
                {l.vue ? (
                  <span className="pill pill-success">
                    <Icone nom="valide" taille={12} epaisseur={2.6} /> Vu
                  </span>
                ) : (
                  <span className={`rond-etat ${l.id === suivante ? 'bg-accent text-on-accent' : 'border border-line-strong text-navy'}`}>
                    <Icone nom="lecture" taille={14} />
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-6 text-[14px] leading-relaxed text-muted">
        Ensuite, un nouveau jour s'ouvre toutes les 24 heures.
      </p>
    </>
  )
}

function JourSuivant({ jour }) {
  const [reste, setReste] = useState(() => tempsAvant(jour.ouvre_le))
  useEffect(() => {
    setReste(tempsAvant(jour.ouvre_le))
    const t = setInterval(() => setReste(tempsAvant(jour.ouvre_le)), 30000)
    return () => clearInterval(t)
  }, [jour.ouvre_le])

  const corps = (
    <>
      <span className={`jour-num !h-12 !w-12 ${jour.ouvert ? '' : 'opacity-70'}`}>
        <small>Jour</small>
        <b className="!text-[19px]">{jour.jour}</b>
      </span>
      <span className="min-w-0 flex-1">
        <span className="eyebrow block">Le jour suivant</span>
        <b className="mt-0.5 block font-title text-[15px] font-bold leading-snug text-navy">{jour.titre}</b>
        {!jour.ouvert && (
          <span data-compte className="mt-0.5 block text-[13px] text-muted">
            {reste ? `Le Jour ${jour.jour} s'ouvre dans ${reste}` : `Le Jour ${jour.jour} s'ouvre bientôt`}
          </span>
        )}
      </span>
      <Icone nom={jour.ouvert ? 'fleche' : 'cadenas'} taille={18} className={jour.ouvert ? 'text-navy' : 'text-muted'} />
    </>
  )
  return jour.ouvert ? (
    <Link data-suivant to={`/workshop/jour/${jour.jour}`} className="ligne-video mt-7">{corps}</Link>
  ) : (
    <div data-suivant className="ligne-video verrou mt-7">{corps}</div>
  )
}
