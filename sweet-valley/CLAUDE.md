# Sweet Valley — version jouable en ligne

Jeu de Renaud, Pierrick et Loïc (tuiles hexagonales recto paysage / verso objectif, Vallées partagées entre voisins, 2 à 6 joueurs). Répondre en français.

## Où c'est
- Page publique : https://renopse.github.io/jeux-jouables/sweet-valley/ (`sweet-valley/index.html`, GitHub Pages depuis `main`). L'ancienne adresse https://renopse.github.io/ProjetPLMRenaud/ renvoie ici.
- Le fichier publié est **assemblé** : ne pas le modifier à la main. Modifier `src/`, puis `python3 sweet-valley/build.py`.
- Version : première entrée de `src/changelog.js` (une entrée par version, en français, lisible par les auteurs).

## Sources (`src/`)
- `template.html` : page, styles, règle affichée dans le jeu ; marqueurs `/*@@fichier@@*/` remplacés par les scripts.
- `data.js` : les 125 tuiles dessinées (`t` terrain F/P/M/L, `r` rivières, `p` chemins, `i` items, `b` pont, `s` dessin SVG).
- `engine.js` : items (`ITEMS`), objectifs (`OBJROWS`, nombre par défaut `def` = colonne D de l'onglet « Objectifs » du gsheet « Liste des objectifs »), paquet (`buildDeck` : au-delà de 125, copies de faces choisies pour équilibrer items, terrains et rivières/chemins ; un objectif lié à un item n'est jamais sur une tuile qui porte 2 fois cet item), scores, bots.
- `ui.js` : interface, dessin des tuiles (`landscapeG`, `tileArt`, `specialSVG`, `riverPath`), icônes d'objectifs (`objIcon`), réseau (PeerJS, l'hôte fait foi ; relais MQTT de secours), boîte de retours.
- `peerjs.js` : PeerJS 1.5.4.
- `pnp/print.js` : planche à imprimer. `node sweet-valley/pnp/print.js <dossier>` → `decoupe.pdf` (feuilles recto-verso A4, hexagones R = 30 mm, graine fixe 20261215, tuiles tour et bonus, dernière page = feuille de score) et `deck.json`. Dernière version générée, à déposer dans le Drive : `pnp/planche-de-decoupe-v1.24.pdf` et `pnp/feuille-de-score-v1.24.pdf`.

## Sources de vérité (Google Drive, dossier « Sweet Valley »)
- Règle : Google Doc « Règle Sweet Valley ». Objectifs et nombres : gsheet « Liste des objectifs », onglet « Objectifs ».
- PDF publiés : « Sweet Valley - Planche de découpe recto-verso (vX) » et « Sweet Valley - Feuille de score (vX) ».
- Les anciennes versions vont dans le sous-dossier **OLD** : ne jamais supprimer ni écraser un fichier ; copier un Google Doc dans OLD avant de le modifier.
- Ne pas modifier les fichiers des co-auteurs (ex. la couverture de Pierrick).

## Retours
- Formulaire commun « Retours – Jeux jouables » (jeu = « Sweet Valley »), envoyé par la boîte « Instructions pour Claude » du jeu. Statut dans la colonne « Statut » (« Fait v1.22 », etc.).
- Ancienne feuille propre au jeu (« Instructions Claude ») : plus alimentée depuis la v1.22 ; ses lignes ont été recopiées dans la feuille commune.

### Retours traités
- v1.24 (31/12/2026, « Joueur ») : rivières encore « autoroute », papillon plus bleu, fonds d'objectifs bleu clair / gris trop proches. Rivières : `riverPath` (eau d'une seule teinte, berges irrégulières, méandres, vaguelettes décalées, **jamais de trait central** ; axe et largeur fixes aux bords pour le raccord entre tuiles) ; `data.js` ne contient plus que `<river d="…"/>`, remplacé par le dessin dans `tileArt`. Papillon : dessin SVG `#papillon` (`butterfly`, `itemGlyph`, `itemHTML`) au lieu de l'emoji 🦋, orange avec la police Noto (PDF, Android) ; l'emoji ne reste que dans les listes déroulantes de consignes. Fonds : `FAMCOL`, une teinte franche par famille (absence = violet).
- v1.23 (31/12/2026, Pierrick) « Parfois on ne peut pas annuler son coup » : le coup d'un bot joué juste après dans la même Vallée est annulé avec celui du joueur (`botAfter`, `undoOwn`) ; à 3 joueurs ou plus, celui dont le coup termine le tour le valide (`S.wait` dans `advance`). Toujours impossible, volontairement : si un autre humain a joué après dans la même Vallée. Variante 2 joueurs inchangée (choix alternés dans une offre commune).
