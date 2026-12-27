import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase.js'

/** Le fuseau de l'élève : il ne sert plus au déblocage (24 h pile), seulement au suivi. */
function fuseauNavigateur() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

async function moi() {
  const { data } = await supabase.auth.getSession()
  return data.session?.user?.id || null
}

/**
 * Les jours J0 à J7 tels que la base les ouvre (`mon_workshop`).
 *
 * C'est la base qui décide de ce qui est ouvert : un jour à venir revient
 * sans vidéo ni contenu. Changer l'heure de son ordinateur ne donne rien.
 */
export function useWorkshop() {
  const [jours, setJours] = useState(null)

  const recharger = useCallback(
    () => supabase.rpc('mon_workshop').then(({ data }) => setJours(data || [])),
    [],
  )

  useEffect(() => {
    supabase.rpc('workshop_demarrer', { p_fuseau: fuseauNavigateur() }).then(() => recharger())
  }, [recharger])

  return { jours, recharger }
}

/** La vidéo d'un jour : « module:N » = la leçon du module en position N
 *  (le fichier modules/module-NN.mp4 du seau privé). Renvoie la position,
 *  ou null si la vidéo est un lien posé à la main. */
export function moduleDuJour(videoUrl) {
  const m = /^module:(\d+)$/.exec(videoUrl || '')
  return m ? Number(m[1]) : null
}

/** Marque une leçon comme vue (sans erreur si elle l'est déjà). */
export async function marquerLeconVue(lessonId) {
  const id = await moi()
  if (!id || !lessonId) return
  await supabase
    .from('lesson_progress')
    .upsert({ lesson_id: lessonId, member_id: id }, { onConflict: 'member_id,lesson_id', ignoreDuplicates: true })
}

/** Enregistre les cases cochées et, s'il y a lieu, « J'ai terminé ». */
export async function enregistrerAvancement(jour, cases, termine) {
  const id = await moi()
  if (!id) return 'Tu es déconnecté. Reconnecte-toi, puis réessaie.'
  const { error } = await supabase.from('workshop_avancement').upsert({
    member_id: id,
    jour,
    cases,
    termine_at: termine ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  })
  return error ? error.message : null
}

/** « 6 h 12 », « 1 j 3 h », « 12 min » : le temps avant l'ouverture d'un jour. */
export function tempsAvant(iso) {
  if (!iso) return null
  const ms = new Date(iso) - new Date()
  if (ms <= 0) return null
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  if (h >= 24) return `${Math.floor(h / 24)} j ${h % 24} h`
  if (h >= 1) return `${h} h ${String(m).padStart(2, '0')}`
  return `${Math.max(1, m)} min`
}
