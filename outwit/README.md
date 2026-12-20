# Outwit – Battle of the Gods

Version jouable dans le navigateur du jeu de cartes **Outwit : Battle of the Gods** (2 joueurs, 15 min).

- Contre une IA ou à deux sur le même écran
- Draft des clans (4 clans tirés) ou clans au hasard
- 50 cartes de dieux en 10 clans, système de liens et de mises secrètes d'orbes
- Bouton « Retours » : ouvre le formulaire « Parties – Jeux jouables » pré-rempli avec le résumé de la partie

## Lancer

Ouvrir `index.html` via un serveur statique (GitHub Pages, ou `python3 -m http.server`).

## Fichiers

- `data.js` : les cartes et les clans (source : tableur « Liste des cartes Outwit »)
- `engine.js` : règles (résolution d'un combat) et IA
- `app.js` : interface
- `img/` : illustrations des cartes et dos de clans
