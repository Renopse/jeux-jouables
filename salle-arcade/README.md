# Salle d'arcade

Un jeu à deux dans le navigateur. On se déplace dans une salle d'arcade vue de dessus, on y **installe des bornes** (course, saut, rythme, mémoire, réussite…) et on **y joue**. Après trois parties sur une borne, votre **reflet** sait y jouer : installé devant la borne, il rejoue votre meilleur score et gagne des tickets même quand vous êtes absent.

Les deux joueurs partagent **la même salle et les mêmes tickets**, mais chacun construit et joue de son côté, à son rythme. Les deux salles se fusionnent dès que vous êtes connectés en même temps.

> Version 0.1 : une première salle jouable. La suite (le monde au-delà de la porte, d'autres bornes, un compagnon quand on joue seul…) se décide ensemble dans les *issues*.

## Jouer

- **En ligne** : <https://renopse.github.io/jeux-jouables/salle-arcade/>
- **À deux** : bouton « Jouer à deux » → « Créer la salle » → envoyez le lien à votre partenaire. Le premier connecté devient l'hôte ; il n'y a aucun serveur à nous, la mise en relation passe par le service gratuit de [PeerJS](https://peerjs.com/).
- **Commandes** : flèches ou ZQSD pour marcher, **E** pour utiliser une borne, **B** pour construire. Sur téléphone : touchez le sol pour marcher, touchez une borne pour y aller.

## Lancer le jeu sur son ordinateur

Aucune installation, aucune compilation : ce sont des fichiers HTML, CSS et JavaScript.

```bash
git clone https://github.com/Renopse/jeux-jouables.git
cd jeux-jouables/salle-arcade
python3 -m http.server 8000        # ou : npx serve .
```

Puis ouvrez <http://localhost:8000>. (Ouvrir `index.html` directement en double-cliquant ne marche pas : les modules JavaScript exigent un petit serveur.)

**Tester à deux sur une seule machine** : ouvrez deux onglets, `http://localhost:8000/` et `http://localhost:8000/?profil=2`. Le second onglet est un autre joueur ; les deux se voient et partagent la salle.

## Tests

```bash
node --test
```

Il faut Node 20 ou plus récent. Les tests vérifient le moteur du monde partagé (prix, reflets, fusion des deux salles) et les règles de la Réussite. Lancez-les avant chaque envoi (depuis le dossier `salle-arcade`).

## Organisation du code

| Fichier | Rôle |
|---|---|
| `index.html`, `style.css` | La page et son style |
| `src/main.js` | Boucle du jeu, déplacement, construction, fenêtres, jeu à deux |
| `src/render.js` | Dessin de la salle sur le `<canvas>` |
| `src/world.js` | **Le monde partagé** : bornes, tickets, records, reflets, fusion. Sans DOM, testé en Node |
| `src/net/local.js` | Deux onglets du même navigateur se parlent (`BroadcastChannel`) |
| `src/net/p2p.js` | Deux machines se parlent en pair à pair (PeerJS / WebRTC) |
| `src/games/*.js` | Les mini-jeux, un fichier par borne |
| `tests/*.test.js` | Les tests |
| `docs/` | Notes de conception |

Pour **ajouter une borne**, suivez le guide dans [CONTRIBUTING.md](CONTRIBUTING.md).
