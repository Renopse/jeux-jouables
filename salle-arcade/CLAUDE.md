# Salle d'arcade — jeu à deux

Jeu original de Renaud (avec un ami qui contribue sur GitHub sans Claude) : salle d'arcade en 2D vue de dessus, on installe des bornes et on y joue ; les deux joueurs partagent la même salle et les mêmes tickets mais jouent chacun de leur côté. Répondre en français.

## Où c'est
- Page publique : https://renopse.github.io/jeux-jouables/salle-arcade/ (GitHub Pages depuis `main`, aucun outil de compilation).
- Artefact Claude : slug `663caaa2-445b-412e-bde1-c6cfc8566aeb` (le jeu à deux en ligne n'y marche pas : WebRTC bloqué).
- Questionnaire de cadrage v0.2 : artefact `6a003f5a-48fd-43d8-b376-37439b8b4b4f` (réponses dans sa base, document `answers/arcade`).
- Version : v0.1. Conception et chiffres : `docs/CONCEPTION.md`. Règles de contribution : `CONTRIBUTING.md`.

## Sources
- `src/world.js` : moteur pur du monde partagé (pas de DOM) : bornes, prix, tickets (compteurs `earned`/`spent` par joueur, fusion par max), reflets (après 3 parties, gain/min = rate × meilleur score, 12 h hors ligne max), agrandissement.
- `src/main.js` : interface, déplacement, construction, réseau. `src/render.js` : dessin de la salle.
- `src/games/*.js` : mini-jeux (`run(el, k)` → qualité 0..1). `reussite-rules.js` : règles de la Réussite (FreeCell 28 cartes).
- `src/net/local.js` (BroadcastChannel, `?profil=2` pour un 2e joueur dans le même navigateur) et `src/net/p2p.js` (PeerJS 1.5.4, id `salle-arcade-<code>`, le premier arrivé est l'hôte).
- Tests : `node --test` depuis `salle-arcade/` (moteur + solvabilité de la Réussite).

## Règles
- Pas de compilation ni de dépendance npm ; `world.js` reste testable en Node.
- L'ami contribue par branches et pull requests : ne pas réécrire l'historique de `main`.
