# NÉCROGARDE — ÉCHO DE CENDRE

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/necrogarde/echo-de-cendre/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/necrogarde/echo-de-cendre/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Bounty :** [Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

Un jeu de combat local, original et sans build, dessiné et sonorisé en code dans le navigateur.

## Le duel

Deux gardiens maudits se rencontrent dans le **Bassin des Cendres**, un amphithéâtre de basalte sous une lune brisée.

- **BASTION — Le Pilier d’Ambre** : silhouette large, 1 100 PV, déplacement lent, gros marteau-massue. Ses coups sont plus lents mais armurent la pression ; **Séisme** possède une armure pendant son départ.
- **VESPÈRE — La Lune Fendue** : silhouette fine, 980 PV, déplacement rapide et longue fauchonne. **Aiguille** sort en 5 frames et punit les longues récupérations ; **Lune fendue** balaie loin.
- Chaque attaque possède un départ, des frames actives et une récupération propres. Les coups aériens, les projections et les combos récompensent la lecture.
- La garde consomme une jauge et impose un court temps de récupération. Une garde dans ses **7 premières frames** produit une **parade parfaite** : l’attaquant est étourdi, sans dégâts, et le défenseur gagne de l’Écho.
- L’Écho se construit en attaquant, bloquant et encaissant. À 50, il alimente l’attaque signature.
- Match au **meilleur des trois rounds**, chronomètre de 60 secondes, mort subite en cas d’égalité parfaite.

## Commandes

| Action | Joueur 1 · Bastion | Joueur 2 · Vespère |
| --- | --- | --- |
| Se déplacer | `A` / `D` | `←` / `→` |
| Sauter | `W` | `↑` |
| Garder | `S` | `↓` |
| Coup léger | `F` ou clic gauche | `K` ou pavé `1` |
| Coup lourd | `G` ou clic droit | `L` ou pavé `2` |
| Attaque Écho | `H` | `;` ou pavé `3` |

`Espace` / clic commence ou rejoue. `P` / `Échap` met en pause. `M` coupe le son. Le son se synthétise avec WebAudio après la première interaction.

## Jouer

Aucune dépendance, aucune compilation, aucune requête réseau.

```sh
node serve.ts
```

Ouvrez ensuite l’adresse locale affichée. Le jeu peut aussi être servi comme fichiers statiques depuis `game/`.

## Structure

- `game/src/combat.js` — rounds, collisions, garde, parry, K.O. et flux du match.
- `game/src/fighters.js` — états légaux, tampon d’entrées, portées et récupérations.
- `game/src/input.js` — clavier et souris locaux, file de presses sans perte.
- `game/src/art.js` — silhouettes et poses procédurales des deux combattants.
- `game/src/stage.js` — décor en profondeur et zone de combat dégagée.
- `game/src/effects.js` — étincelles ancrées, ondes, poussière et textes d’impact.
- `game/src/hud.js` — barres, chronomètre, jauges et écrans de victoire.
- `game/src/audio.js` — effets sonores originaux synthétisés.
- `game/src/renderer.js` — composition canvas et secousse d’écran.
- `game/src/shots.js` — captures reproductibles par entrées légales, sans triche.
- `main.ts` — copie `game/` et `screenshots/`, puis écrit `dossier.json`.

## Produire le dossier

Avec Node 22.18 ou plus récent :

```sh
MAKEFUN_OUTPUT_DIR=/tmp/opencode/fight-out node main.ts
```

Le résultat contient `game/`, `screenshots/` et `dossier.json`. `vendor/makefun-game.ts` est la copie intacte du kit.

## Licence

MIT — voir [LICENSE](LICENSE).
