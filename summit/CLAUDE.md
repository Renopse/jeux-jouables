# Summit — version jouable en ligne

Jeu de Thibaud Maurel, Pierrick et Renaud Libralesso. Répondre en français.

## Où c'est
- Page publique (jeu en ligne + solo) : https://renopse.github.io/jeux-jouables/summit/ — c'est `summit/index.html`, publié par GitHub Pages depuis `main`.
- Artefact Claude (solo + « Consignes pour Claude ») : slug `6a4ddeba-9dad-4467-b422-e6af114d2160`, déclare la capacité `comments`. Le jeu en ligne n'y marche pas (WebRTC interdit dans l'artefact).
- Version actuelle : **v1.9** (constante `VERSION` dans `src/engine.js`).

## Sources (`summit/src/`)
- `engine.js` : règles pures, état JSON, bots (recherche en faisceau). `__TILES__` remplacé au build par `tiles_compact.json`.
- `app.js` : interface (SVG des tuiles triangulaires et de la montagne), réseau PeerJS (hôte autoritaire, comme Roll 50), formulaire d'avis, panneau « Envoyer à Claude ».
- `shell.html` : HTML + CSS.
- `build.py` : produit `summit/index.html` (STANDALONE=true) et `src/artifact.html` (false). Toujours rebuild après une modif.
- `tests/sim.js` : `node tests/sim.js 300 4` (parties entre bots + conservation des tuiles). `tests/ui*.py` : Playwright (ui2 = hôte + invité via `#bctest`, servir `summit/` en HTTP).
- `pnp/extract_tiles.py` : extraction des tuiles depuis le PPTX « Tuiles Summit v2 - A4 6cm » (couleur lue sur les trapèzes, fond uni = blanc).

## Sources de vérité (Google Drive, compte akiro.r)
- Règles : « Regles Summit 2026 - corrections suivies.docx » (dossier PNP) et « Summit — Aide de jeu (nouvelle version).docx ».
- Tuiles alpinistes : « Tuiles Summit v2 - A4 6cm - non MAJ EN.pptx » → 129 tuiles (83 Grimpeurs, 46 Sherpas).
- Plateaux joueurs / tuiles héros : « Plateaux indiv - Tuiles Héros - Recrues - Expérience v2.pptx » (13,8 Mo, trop gros pour le connecteur : seul le texte a été lu).
- Montagne : sommet 45, zones d'avalanche 10 / 16 / 26 / 36.
- Retours : formulaire partagé « Retours – Jeux jouables » (champ jeu = « Summit »).

## Décisions validées par Renaud
- Dés : zone 10 = 2-3-4-2-3-4 ; zone 16 = 2-3-4-5-6-7 ; zone 26 = 1-2-3-1-2-3 ; zone 36 = 1 à 6.
- Recrues 4 et 5 : face vide au départ, s'ouvrent (Grimpeur puis Sherpa) quand les 3 premières sont sur Sherpa.
- Junko « secourir » = récupérer dans sa main un alpiniste emporté, comme une recrue ; ne modifie aucun dé. Sans pouvoir : sa propre cordée, une fois par manche (interprétation de Claude) ; pouvoir B : n'importe quelle cordée.

- Emplacements vides (2026-12-14) : on peut poser une tuile sur n'importe quel emplacement ; un trou coupe la cordée (pas de connexion entre ses voisins) ; un dé d'avalanche qui tombe sur un trou n'emporte personne ; Sami : Polyvalent avant le premier et après le dernier alpiniste. Moteur : `cord` = tableau par emplacement, `null` = vide (`trimCord` enlève les vides de fin).
- Rotation (2026-12-14) : la tuile tenue (glisser) tourne de 60° avec A/E et alterne pointe en haut / en bas ; elle se pose sur l'emplacement de sa forme le plus proche. Une tuile posée tourne de 120° (garde sa forme). 60° horaire : haut(r) → bas(r), bas(r) → haut(r+2).

## Encore provisoire
- Ordre des couleurs sur les tuiles héros et piste de harnais (il faut atteindre le n° de l'emplacement bloqué suivant ; Kim +1) : en attente d'un PDF des plateaux joueurs que Renaud doit fournir.
- Polyvalent-Polyvalent = couleur au choix.
- Sami (v1.9, retour de Renaud) : Polyvalent au début de la cordée (avant le premier alpiniste, toujours affiché) ; le Polyvalent de fin seulement quand le harnais est fini (8 emplacements) et les 8 emplacements occupés (`samiEnd` dans engine.js).
- Bots : Alex gagne très rarement (≈2 % à 3 joueurs en v1.8), probablement un défaut des bots ; Sami gagne le plus souvent.

## Retours traités
- 2026-12-14, v1.2 (2 retours de Renaud, interface) : infobulles des compétences au survol (côtés des tuiles, pastilles, connexions) ; volet héros + pouvoirs fixe à gauche, un clic ouvre le plateau complet par-dessus (expérience, harnais, recrues, pouvoirs), un autre clic le referme ; cliquer-glisser des tuiles (main → cordée, réordonner, cordée → main) ; clic sur un joueur = voir son plateau ; type « Interface » par défaut dans le formulaire d'avis.
- 2026-12-14, v1.3 (3 retours de Renaud, interface) : animation de rotation ; touches A (antihoraire) / E (horaire) pour la tuile tenue ou sélectionnée ; tuile lâchée hors de la cordée = retirée ; boutons Gauche/Droite supprimés ; tuiles plus grandes (jusqu'à 180 px) ; pop-up d'avis refermée après envoi et sans la phrase d'intro ; sur écran large (≥ 1100 px), tous les statuts dans le volet gauche (le plateau en double sous la cordée est masqué) ; finitions visuelles. En attente : « bots qui apprennent des parties gagnantes » (il faut stocker les parties hors du navigateur, décision de l'auteur).
- Rotation : r+1 = 120° antihoraire, r+2 = horaire (même sens pour les tuiles pointe en haut et pointe en bas).
- 2026-12-14, v1.4 : enregistrement automatique des parties pour améliorer les bots. Chaque manche est ajoutée à `G.hist` (main, cordée et rotations, couleurs activées/copiées, achats, or/camp avant, résultat) ; en fin de partie, le joueur solo ou l'hôte envoie le JSON une fois au formulaire commun « Parties – Jeux jouables » (Jeu = Summit). Feuille : `1K5BC_fHjiWC4q1ExDDlnEFrYOgXJYgs1A-LoT5k78N0`. Pour améliorer les bots : lire les parties, comparer les choix des gagnants à `botPlan`/`evalCord` dans `engine.js`, ajuster, vérifier avec `tests/sim.js`.
- 2026-12-14, v1.5 (retour de Renaud) : tuile posée sur l'emplacement visé (trous autorisés) ; rotation de 60° de la tuile tenue (pointe en haut ↔ en bas), avec l'emplacement visé surligné. Un clic sur une tuile de la main la pose au premier emplacement libre. Les bots jouent toujours sans trou.
- 2026-12-14, v1.6 (retour de Renaud) : chaque tuile de la main a ses boutons ⟲ ⟳ (60°, pointe en haut ↔ en bas ; A/E au survol) et garde son orientation ; un clic la pose au premier emplacement libre de sa forme. Aide des couleurs dans le volet gauche (clic = fenêtre agrandie). Séquence de fin de manche (`playReveal` dans app.js) : tes connexions une par une, montée des pions sur la montagne, pièces qui volent vers les joueurs, puis distribution animée de la main ; les bots attendent la fin (`SEQ.busy`), bouton « Passer ». Bandeau « Nouvelle version disponible » (la page GitHub reste en cache 10 min : c'est sans doute pourquoi Renaud ne voyait pas la v1.5).
- 2026-12-14, v1.7 (retours de Renaud) : le panneau « Résultat de la manche » garde l'état ouvert/fermé choisi (`ui.lastOpen`) ; bouton « ↶ Annuler le dernier coup » + Ctrl+Z (pile `UNDO` par joueur chez l'hôte, valable seulement si personne d'autre n'a joué depuis : compteur `G.seq`, drapeaux `G.undo`) ; recrues affichées comme pistes de jetons (face actuelle encadrée, prochain jeton en pointillés verts, total Grimpeurs/Sherpas piochés) ; carré vert sur l'emplacement de harnais atteint. Une tuile jamais tournée posée d'un clic va au premier emplacement libre, quelle que soit sa forme.
- 2026-12-14, v1.8 (retours de Renaud et Pierrick) : statistiques par personnage sur l'accueil (localStorage `summit-stats`, `G.gid`) ; fenêtre « Avis » plus reconstruite pendant la frappe ; tuiles du héros consultables (niveaux 1 à 8) ; une tuile glissée vers un emplacement de l'autre forme tourne d'elle-même ; aides textuelles retirées de l'écran principal ; cartes des autres joueurs sous la cordée ; achat d'or possible après validation (règles : « à tout moment ») ; piste de harnais affichée avec carré vert sur le pion ; harnais une case de moins (`harnNeed` = emplacements + Kim 1, retour de Pierrick, à confirmer avec le PDF).
- Bots v1.8, appris des 3 premières parties enregistrées (gagnants : Sami bot ×2, Kim joué par Renaud ×1) : les gagnants misaient sur les connexions et le camp de base plutôt que sur la hauteur de la manche. `evalCord` : poids de la montée 0,55 → 0,3 (la hauteur d'une manche ne rapporte que l'or du classement), gros bonus si la cordée atteint le sommet, pénalité pour les alpinistes exposés aux dés d'avalanche (`hitProb`, le héros n'est jamais emporté), et tout l'or au camp de base passé la case 18. Mesuré avec `tests/h2h.js` (même graine jouée deux fois, styles inversés) : nouveaux bots contre anciens (`style: 'old'`) 58 % à 2 joueurs, 55 % à 3, 61 % à 4 avec l'ancien harnais ; avec le harnais v1.8 : 60 % à 2, 51 % à 3, 58 % à 4. Les parties traitées sont supprimées de la feuille.
- 2026-12-14, v1.9 (2 retours de Renaud + 3 parties v1.7, gagnants : Kim, Sami, Tashi, tous bots) : les bots portent le nom de leur héros ; règle de Sami ci-dessus. Bots : les relais gagnés pendant la manche (connexions relais, pouvoirs Kim A/B, Sami A/B, Tashi B, Lynn B) montent le camp AVANT l'ascension ; les bots l'ignoraient et ne voyaient pas certaines cordées qui atteignent le sommet. `campGain` les ajoute à la hauteur visée (`BOTW.gain`), et une connexion Polyvalent-Polyvalent essaie aussi le relais. Mesure h2h (contre `style: 'old'`) : 2 j. 57,5 → 59,8 %, 3 j. 54,7 → 55,4 %, 4 j. inchangé (≈ 59 %). Rappel : gagne celui qui atteint le sommet ; égalité au sommet → camp de base, puis or.
