import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'

/**
 * Le lecteur d'une leçon, hors de la page leçon (le parcours jour par jour).
 *
 * L'adresse de lecture est signée par le serveur (api/video-token), qui
 * vérifie d'abord que le module est ouvert pour l'élève. Elle expire au
 * bout de trois heures.
 */
export default function LecteurLecon({ lessonId, titre, onFin }) {
  const [video, setVideo] = useState(null)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (!lessonId) return
    let vivant = true
    setVideo(null)
    setErreur('')
    supabase.auth.getSession().then(async ({ data: s }) => {
      try {
        const res = await fetch(`/api/video-token?lessonId=${lessonId}`, {
          headers: { Authorization: `Bearer ${s.session?.access_token}` },
        })
        if (!vivant) return
        if (res.ok) setVideo(await res.json())
        else setErreur((await res.json().catch(() => ({}))).error || "La vidéo n'est pas disponible pour l'instant.")
      } catch {
        if (vivant) setErreur("La vidéo n'a pas pu être chargée.")
      }
    })
    return () => {
      vivant = false
    }
  }, [lessonId])

  return (
    <div className="rounded-[16px] border border-line-strong bg-surface p-[5px]">
      <div className="aspect-video overflow-hidden rounded-[12px] bg-black">
        {video?.kind === 'lecteur' ? (
          <iframe
            key={video.url}
            src={video.url}
            title={titre}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : video?.kind ? (
          <video
            key={video.url}
            src={video.url}
            poster={video.poster}
            controls
            playsInline
            controlsList="nodownload"
            onEnded={onFin}
            onContextMenu={(e) => e.preventDefault()}
            className="h-full w-full"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 bg-surface px-6 text-center">
            {/pas encore de contenu/.test(erreur) ? (
              <>
                <span className="text-[15px] font-semibold text-navy">La vidéo arrive bientôt</span>
                <span className="todo">[À FOURNIR : la vidéo n'est pas encore déposée]</span>
              </>
            ) : (
              <span className="text-sm text-muted">{erreur || 'Préparation de la vidéo…'}</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
