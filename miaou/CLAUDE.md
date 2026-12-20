# Miaou² — version jouable en ligne

Jeu de Yoël Sayada, Enguerran Meurisse, Renaud et Pierrick Libralesso (2 à 5 joueurs, 15 min ; la règle s'appelle aussi « Jeju »). Répondre en français.

## Où c'est
- Page publique : https://renopse.github.io/jeux-jouables/miaou/ (`miaou/index.html`, GitHub Pages depuis `main`).
- Artefact Claude du jeu : slug `d2abc5d2-4279-4ec8-a466-fef8bcb19abf` (mêmes fichiers, publiés avec publish_files). Dans l'artefact, les envois vers Google Forms sont bloqués : liens pré-remplis à la place.
- Questionnaire des points de règle : artefact `11860990-6f67-494b-aaf2-a8d23dfec622` (réponses dans sa base, collection `reponses`, lire avec db_list).
- Version : constante `MIAOU_VERSION` dans `data.js` (v1.2).

## Sources
- `data.js` : animaux, biomes, mise en place par nombre de joueurs, barèmes, 41 cartes Forme (biome + cases), options par défaut `DEFAULT_OPTS`.
- `engine.js` : règles pures (état JSON), décompte, IA (`potential` = points acquis + potentiel, `aiChoose` glouton sur un coup, −0,35 × gain du meilleur adversaire).
- `app.js` : interface, mode IA / plusieurs humains sur le même écran, jeu en ligne (PeerJS comme Summit : l'hôte fait foi, code à 5 lettres, lien `#jCODE`, IA pour les places vides, bouton « → IA » pour remplacer un absent), variantes, formulaires communs. Le jeu en ligne ne marche que sur la page publique (WebRTC interdit dans l'artefact). Test réseau : `#bctest` (BroadcastChannel entre onglets).
- `img/` : WebP tirés du P&P « Miaou² - PP à JOUR » (tuiles `b-*`, jetons `a-*`, jetons rouges `r-*`, cartes `ani-*`, `lig-*` (verso vert), `cote-*`, `hab-*`, Formes `f01`–`f41`).
- `tests/sim.js` : `node tests/sim.js 100 3` (parties entre IA, J0 au hasard).

## Sources de vérité (Google Drive, dossier « Miaou² »)
- Règles : « Miaou Regles.docx » (titre interne « Jeju – Version 1.00 »).
- Matériel : P&P « Miaou² - PP à JOUR » (fourni par l'utilisateur, plus récent que « Old/Miaou² PNP A JOUR.pdf »). Dossiers « Objectifs Miaou² », « Tuiles Biomes Miaou² », « Ressources ». Le dossier « Old » contient des pistes abandonnées (GRAOU, Miaou Miaou).
- Retours : formulaire commun « Retours – Jeux jouables » (jeu = « Miaou² »). Parties : « Parties – Jeux jouables » (JSON envoyé en fin de partie depuis la page publique).

## Matériel lu sur le P&P
- 30 tuiles (6 par biome), dos à pions : 16 « 2+ », 4 « 3+ », 5 « 4+ », 5 « 5+ ». Le jeu suit la règle : 4×4 / 4×5 / 5×5 / 5×6, 4 / 5 / 5 / 6 tuiles par biome, sans Plaine à 2-3.
- Cartes Forme : 25 à 3 cases (ligne, diagonale, L, V, « baïonnette » × 5 biomes) et 16 à 2 cases. Points non imprimés.
- Carte Animal recto rouge « Présent dans tous les habitats » 1/2/5/9/15, verso vert « 1 PV par ligne / 1 PV par colonne ».
- À côté : 1-2-4-6-8-10 (une ancienne carte Loup 1-3-6-10 ignorée). Habitat : 1-4-9-16-25-36.

## Règles validées par l'utilisateur (questionnaire, 2026-12-20, 13/13)
- Forme : les 16 cartes à 2 cases ; il suffit qu'au moins une case de la forme soit sur le biome de la carte ; 2 PV (4 PV pour une forme à 3 cases si on les remet en variante) ; une seule fois.
- Animal : face rouge (biomes, 1/2/5/9/15). À côté : 4 voisins (côtés), 1-2-4-6-8-10. Habitat : 1-4-9-16-25-36 (au carré au-delà).
- 2-3 joueurs : sans Grenouille ni Plaine (cartes À côté Grenouille et Formes Plaine retirées aussi). Grilles 4×4 / 4×5 / 5×5 / 5×6, jetons 7 / 9 / 10 / 12 par animal.
- Pions « 4+ » sur quelques cartes : ignorés (reste de mise en page).
- Rivière renouvelée (3 identiques au choix, 4 d'office) : les 4 jetons sortent du jeu.
- Jeton rouge : sur le paysage ou sur un objectif.
- Fin : paysage plein → on finit le tour (derniers joueurs : objectifs seulement, sinon passer) ; égalité partagée.
- Nom : « Miaou² ». Modes : IA, même écran, et en ligne (ajouté en v1.1).
- Les autres options restent dans « Variantes » sur l'accueil.

## v1.2 : retours de Renaud et Pierrick (formulaire commun)
- Rivière : on pioche jusqu'à 3 animaux différents ; les identiques sont empilés (badge ×n). Pas de renouvellement dans ce mode. Ancienne rivière (4 jetons) en variante.
- Brouillard : seuls les 4 paysages du centre sont visibles au départ ; poser un animal révèle ses 4 voisins (côtés). Variante pour tout voir.
- Objectifs progressifs : on commence avec Forme + Animal. Deux rivières de 3 cartes (À côté, Habitat). En fin de son propre tour, on gagne un objectif quand la forme est réalisée, et un autre à 5 PV au total (une fois chacun) ; les deux doivent être de types différents. Ancienne distribution en variante.
- Jetons animaux recadrés plus serrés ; plus d'animation de pose ni de pastilles de couleur (contour sur la dernière case posée).
- Bug corrigé : la variable locale `act` masquait la fonction `act()` dans le gestionnaire de clics (boutons Passer / Renouveler cassés en v1.1).
- Statut des retours : colonne « Statut » de la feuille « Retours – Jeux jouables (réponses) » (« Fait v1.2 »).
