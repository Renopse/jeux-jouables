# Contribuer

Ce projet est développé à trois : deux joueurs et une IA (Claude). Tout le monde passe par le même chemin : une branche, une *pull request*, une relecture.

## Le chemin habituel

1. Choisissez ou ouvrez une *issue* qui décrit ce que vous voulez faire.
2. Créez une branche : `git switch -c borne-flipper` (un nom court qui dit ce que fait la branche).
3. Codez dans le dossier `salle-arcade/` (le dépôt contient aussi d'autres jeux : n'y touchez pas), testez dans le navigateur, lancez `node --test` depuis `salle-arcade/`.
4. Envoyez la branche et ouvrez une *pull request* vers `main`. Décrivez ce qui change et comment l'essayer.
5. Quelqu'un d'autre relit. Une fois fusionnée, la version en ligne (<https://renopse.github.io/jeux-jouables/salle-arcade/>) se met à jour toute seule en une minute ou deux (GitHub Pages).

## Règles du code

- **Pas d'outil de compilation, pas de dépendance npm** pour le jeu lui-même : du JavaScript moderne en modules (`import` / `export`), qu'un navigateur lit directement. Ça garde le projet ouvrable par n'importe qui.
- Textes du jeu **en français**, avec la typographie française (espaces avant `: ; ! ?`, apostrophe `’` dans les textes affichés).
- `src/world.js` ne doit jamais toucher au DOM ni au réseau : c'est ce qui permet de le tester en Node.
- Toute règle du monde partagé (prix, gains, fusion) vient avec un test dans `tests/`.

## Ajouter une borne (un mini-jeu)

1. Créez `src/games/ma-borne.js` :

   ```js
   import { canvas, steer, clamp } from './kit.js';

   export default {
     id: 'maborne',
     intro: 'Une ou deux phrases qui expliquent le jeu et ses commandes.',
     async run(el, k) {
       // el : la zone où dessiner le jeu (vide au départ)
       // k.on(cible, 'événement', fn) : écouteurs retirés automatiquement à la fin
       // k.loop(dt => { ... ; return true }) : boucle d'animation (dt en secondes), s'arrête sur false
       // k.wait(ms) : pause ; k.signal : annulé si le joueur quitte la partie
       // ...
       return 0.75; // le score, entre 0 et 1
     },
   };
   ```

   Un jeu dure **de 30 secondes à 4 minutes**, se joue **au clavier et au doigt**, et renvoie un score entre 0 et 1. C'est ce score que le reflet rejouera.

2. Déclarez-la dans `src/world.js`, dans `GAMES` : nom, couleur, prix, gain par partie (`pay`), gain par minute d'un reflet parfait (`rate`), et niveau de salle requis (`room`).
3. Branchez le module dans `src/main.js` (objet `GAME_MODULES`).
4. Essayez-la : bouton « Installer une borne ».

Exemples à lire : `rythme.js` (le plus court), `course.js` (une toile animée), `reussite.js` (des règles séparées et testées dans `reussite-rules.js`).

## Le monde partagé en deux mots

Chaque joueur garde sa copie du monde (dans le `localStorage` du navigateur) et l'envoie à l'autre. `merge(a, b)` combine deux copies sans rien perdre, quel que soit l'ordre :

- une borne ou un reflet : la modification la plus récente gagne ;
- les tickets : chaque joueur a ses compteurs « gagnés » et « dépensés », qui ne font que monter ; le solde commun est la somme ;
- les records : on garde le maximum.

Conséquence à connaître : si les deux joueurs dépensent les mêmes tickets hors ligne, le solde peut devenir négatif après la fusion. C'est voulu (rien n'est perdu), et rare.
