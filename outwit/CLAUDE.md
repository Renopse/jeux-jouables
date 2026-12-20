# Outwit : Battle of the Gods — version jouable en ligne

Jeu de Yoel Sayada, Renaud et Pierrick Libralesso (2 joueurs, 15 min). Répondre en français.

## Où c'est
- Page publique : https://renopse.github.io/jeux-jouables/outwit/ (`outwit/index.html`, GitHub Pages depuis `main`).
- Artefact Claude : slug `6a0c9a54-6e23-41fd-ae66-d33c09450738` (mêmes fichiers, publiés avec publish_files). Dans l'artefact, les envois vers Google Forms sont bloqués : liens pré-remplis à la place.
- Version : constante `OUTWIT_VERSION` dans `data.js` (v1.4).

## Sources
- `data.js` : 10 clans, 50 cartes (Force, dégâts, demi-symboles G/D, code de pouvoir).
- `engine.js` : `resolve()` (un combat, pur), `linkFor()`, IA (`aiChooseCard`, `aiBet`, `aiAdjust` : espérance sur un modèle de mise adverse).
- `app.js` : interface, draft, mode 2 joueurs même écran, match en 3 manches et draft des pouvoirs bonus, formulaires.
- `img/` : cartes et dos de clans en WebP 400 px, tirés du dossier Drive « Outwit/OUTWIT V2 LOW POLY ».

## Sources de vérité (Google Drive, dossier « Outwit »)
- Règles : « OUTWIT_Battle_of_the_Gods_Règles.docx ».
- Cartes : tableur « Liste des cartes Outwit ». **Le tableur fait toujours foi** sur les images (décision de l'utilisateur, 2026-12-20) : lien nordique « perdu », demi-symboles, Zeus ≥ 14, Susanoo ≥ 20, Perun sans condition, stats d'Ea/Ereshkigal/Ishtar/Enlil.
- Retours : formulaire commun « Retours – Jeux jouables » (jeu = Outwit). Parties : « Parties – Jeux jouables » (JSON envoyé en fin de partie depuis la page publique).

## Règles confirmées par l'utilisateur (2026-12-20)
- Lien : seul compte le lien fait par la carte jouée (côté où elle est posée, dans la rangée de son joueur) ; vaut aussi pour le défenseur.
- Bouclier : la Force du porteur ne peut pas être changée.
- PV non plafonnés.
- Mésopotamiens « Si pas de lien : −1 PV » : le propriétaire perd 1 PV.
- Thor/Freyja battus : 2/1 dégât(s) à l'adversaire.
- Orbes gratuits (Celte, Morrigan) hors réserve ; Fenrir : 2 orbes forcés, sans puissance.
- Draft : 4 clans tirés au hasard.
- Pas d'autre couverture (celle du Drive n'est pas utilisée).
- Veles : si son joueur a perdu le combat précédent, + Force égale à la Force (imprimée) de la carte adverse.
- Seth : −1 Force et −1 dégât pour Seth lui-même par orbe misé par l'adversaire.

## Match en 3 manches (v1.4, demandé par l'utilisateur le 2026-12-20)
- Vocabulaire : une **manche** = une partie complète ; un **tour** = un combat (5 par manche). Le tableur emploie ces mots ainsi.
- Premier à 2 manches gagnées (5 manches au plus si nuls). Mêmes clans tout le match ; PV, orbes, deck et main remis à zéro à chaque manche ; le premier attaquant alterne.
- Entre deux manches : 3 pouvoirs bonus révélés, le perdant choisit, puis le gagnant parmi les 2 restants, le dernier est défaussé. Pouvoirs cumulés, chacun au plus une fois par match.
- Pouvoirs : `window.BONUS` dans `data.js`, tirés de l'onglet « Liste de pouvoirs bonus » du tableur (16 pouvoirs choisis par l'utilisateur via l'artefact `13317902-23ba-4ea4-8d08-aee90a587d6e`). Effets en combat dans `resolve()` (`s.bp`, `s.firstAtt`), effets de début de manche dans `startManche()`.
- Interprétations à confirmer : Second = mise toujours après avoir vu la mise adverse (s'annule avec un Odin contraire) ; Disette = main de départ de 3 cartes ; Prolongation = 6 tours par manche ; Première frappe = +5 Force (l'utilisateur a écrit « +5 atk ») ; Liens renforcés = effets chiffrés des liens ×2 (Yoruba et lien chinois inchangés) ; Épuration = carte retirée pour le reste du match.
