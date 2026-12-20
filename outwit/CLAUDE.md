# Outwit : Battle of the Gods — version jouable en ligne

Jeu de Yoel Sayada, Renaud et Pierrick Libralesso (2 joueurs, 15 min). Répondre en français.

## Où c'est
- Page publique : https://renopse.github.io/jeux-jouables/outwit/ (`outwit/index.html`, GitHub Pages depuis `main`).
- Artefact Claude : slug `6a0c9a54-6e23-41fd-ae66-d33c09450738` (mêmes fichiers, publiés avec publish_files). Dans l'artefact, les envois vers Google Forms sont bloqués : liens pré-remplis à la place.
- Version : constante `OUTWIT_VERSION` dans `data.js` (v1.1).

## Sources
- `data.js` : 10 clans, 50 cartes (Force, dégâts, demi-symboles G/D, code de pouvoir).
- `engine.js` : `resolve()` (un combat, pur), `linkFor()`, IA (`aiChooseCard`, `aiBet`, `aiAdjust` : espérance sur un modèle de mise adverse).
- `app.js` : interface, draft, mode 2 joueurs même écran, formulaires.
- `img/` : cartes et dos de clans en WebP 400 px, tirés du dossier Drive « Outwit/OUTWIT V2 LOW POLY ».

## Sources de vérité (Google Drive, dossier « Outwit »)
- Règles : « OUTWIT_Battle_of_the_Gods_Règles.docx ».
- Cartes : tableur « Liste des cartes Outwit ». **Le tableur fait toujours foi** sur les images (décision de l'utilisateur, 2026-12-20) : lien nordique « perdu », demi-symboles, Zeus ≥ 14, Susanoo ≥ 20, Perun sans condition, stats d'Ea/Ereshkigal/Ishtar/Enlil.
- Retours : formulaire commun « Retours – Jeux jouables » (jeu = Outwit). Parties : « Parties – Jeux jouables » (JSON envoyé en fin de partie depuis la page publique).

## Interprétations provisoires (le tableur ne tranche pas, à confirmer)
- Lien : demi-symboles qui se touchent du côté où la carte est posée, dans la rangée de son joueur ; le défenseur peut aussi lier.
- Thor/Freyja battus : 2/1 dégât(s) à l'adversaire. Veles : 1 dégât à l'adversaire. Seth : malus sur l'adversaire par orbe qu'il mise.
- Mésopotamiens « Si pas de lien : −1 PV » : le propriétaire perd 1 PV.
- Orbes gratuits (Celte, Morrigan) hors réserve ; bouclier ignore tous bonus/malus ; PV plafonnés à 10 ; Fenrir : 2 orbes forcés, sans puissance.
- Draft : 4 clans tirés au hasard.
