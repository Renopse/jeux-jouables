# Notes de conception

## Intention

- Un univers **commun** à deux joueurs : la même salle, les mêmes tickets, les bornes de l'un sont jouables par l'autre.
- Chacun **crée et essaie indépendamment** : on construit et on joue sans attendre l'autre, même hors ligne.
- Des **mini-jeux courts** (de 30 s à 4 min), au clavier et au doigt.
- Des **reflets** : après 3 parties, une copie de vous joue la borne à votre meilleur score. Repris des « Reflets d'Aurélys », le prototype précédent.
- Plus tard : sortir par la porte de la salle vers un monde plus grand (contenu à définir).

## Boucle de jeu (v0.1)

1. On joue une borne → tickets (selon le score) et un record personnel.
2. Après 3 parties, on peut installer son reflet devant la borne → tickets par minute, selon le record, y compris hors ligne (12 h au plus).
3. Les tickets servent à installer d'autres bornes et à agrandir la salle. Chaque agrandissement débloque un nouveau type de borne (Saut au niveau 1, Réussite au niveau 2).
4. Améliorer son record rend le reflet meilleur : on a une raison de rejouer.

## Chiffres de départ (à régler en jouant)

| | Prix | Gain par partie (score 100 %) | Reflet parfait |
|---|---|---|---|
| Course, Rythme, Mémoire | 40 (×1,5 par borne du même type) | 15 tickets | 2 tickets/min |
| Saut (salle niveau 1) | 90 | 28 | 3,5 tickets/min |
| Réussite (salle niveau 2) | 160 | 50 | 6 tickets/min |

- Reflet : 30 tickets, ×1,7 pour chaque reflet supplémentaire du même joueur.
- Agrandir la salle : 300 tickets, ×2,6 par niveau (4 niveaux).
- Cadeau de départ : 120 tickets et une borne Rythme offerte.

## Réseau

- `BroadcastChannel` entre onglets (tests à deux sur une machine, paramètre `?profil=2`).
- PeerJS (WebRTC) entre machines : un code de salle, le premier arrivé est l'hôte. Aucune donnée ne reste sur un serveur : chaque joueur garde sa copie, fusionnée à la reconnexion.
- Limite : si vous n'êtes jamais connectés en même temps, vos salles ne se fusionnent pas. Une base partagée (par exemple Supabase ou Firebase) réglerait ça, mais demande de créer un compte : à décider.
