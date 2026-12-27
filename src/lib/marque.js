/* Les noms affichés partout dans l'espace membre. Un seul endroit à
   modifier quand l'offre ou l'outil changent de nom. */

// Le nom affiché (logo, back-office, onglet du navigateur).
export const MARQUE = 'Mohamed'

// Le formateur, quand un texte s'adresse à l'élève en son nom.
export const FORMATEUR = 'Mohamed'

// L'offre, telle qu'elle figure sur la page de vente : lancer son activité
// avec l'IA en créant des sites et des applis pour les commerces de sa ville.
// Affiché sous le logo et à la connexion. [À VALIDER : l'intitulé exact]
export const OFFRE = 'Lance ton activité avec l’IA'

// La durée du parcours jour par jour, pour les textes (« en 7 jours »).
export const JOURS_PROGRAMME = 7

// Le parcours : un jour 0 (l'introduction), puis 7 jours. Le jour 0 s'ouvre
// à l'activation, puis un jour de plus toutes les 24 h. C'est la base qui
// compte (workshop_jour, plafond 7) : ce nombre ne sert qu'à l'affichage.
export const JOURS_WORKSHOP = 7

// Le logiciel IA avec lequel l'élève crée ses sites et ses apps. L'espace
// est réservé aux élèves connectés : on le nomme. Écrit pour se lire dans
// une phrase.
export const OUTIL = 'Base44'

// Ce que l'élève construit pendant le parcours, écrit pour se lire dans une
// phrase. [À FOURNIR : le nom de l'app du workshop de Mohamed, s'il y en a un]
export const NOM_APP = 'ton outil de prospection'
export const APP = 'ton outil de prospection'

// « Rejoindre l'équipe » (la candidature en fin de parcours) vient d'un
// autre client : elle n'existe pas chez Mohamed. À `false`, la page /equipe,
// son entrée de menu, ses rappels dans le parcours et l'onglet
// « Candidatures » du back-office disparaissent. Les tables et les fonctions
// restent en base (scripts/base-mohamed.sql) : passer à `true` suffit à tout
// rallumer.
export const CANDIDATURE_ACTIVE = false

// Les lives d'accompagnement, s'il y en a. Rien n'est annoncé pour l'instant.
// [À FOURNIR : le lien, le jour et l'heure]
export const LIVES = {
  jours: '',
  horaire: '',
  lien: '',
}

// La carte « accompagnement » affichée en fin de parcours. Le texte se règle
// dans le back-office (onglet Accompagnement) ; ces valeurs ne servent que
// si la base n'a rien. Aucun prix, aucun gain, aucune promesse.
export const ACCOMPAGNEMENT = {
  eyebrow: `Accompagnement · ${MARQUE}`,
  titre: `La suite avec ${FORMATEUR}`,
  texte: "[À FOURNIR : ce que contient l'accompagnement, en deux ou trois phrases]",
  bouton: "Découvrir l'accompagnement",
  lien: '',
}
