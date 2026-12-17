# No Man’s Land · 2175

RPG narratif et tactique en vue isométrique. Le jeu tourne dans le navigateur avec Three.js. Dusk-Town se traverse à pied. La route des patrouilles mène à Steel-Megalopolis.

**Pour découvrir cette version**, commencez à La Pompe et examinez le levier entre l’épicerie et le bar. Le [bilan de reprise](docs/REPRISE_2175.md) décrit les changements, les limites et les parcours de test avec divulgâchage.

## Jouer

Depuis la racine du dépôt, lancez `python3 -m http.server 8765` ou `py -m http.server 8765` sous Windows. Ouvrez [la partie locale](http://localhost:8765/). Le [jeu publié](https://val1615.github.io/No-Mans-Land/) peut différer de cette branche.

- Cliquez ou touchez le sol pour marcher, une porte pour la franchir, une personne pour lui parler ou un objet interactif pour l’examiner.
- En dialogue, sélectionnez une réponse ou utilisez les touches 1 à 9. **Relire** affiche l’échange en cours. **Échap** revient aux choix ou ferme la conversation.
- **I** ouvre le sac, **J** le journal, **M** la carte. **H** réduit l’interface. Le choix de l’arme se fait avant le combat.
- L’accompagnement de Nilo reste désactivé dans cette version.

## Développement

`npm test` lance les contrôles du jeu et de l’éditeur sous Node.js. Pour le rendu réel, voir aussi les scénarios Playwright de [tests/](tests/).

Les documents de référence comprennent les [arbitrages du canon](docs/CANON_ARBITRAGES.md), le [catalogue graphique](docs/ASSETS_CATALOGUE.md), le [plan de Dusk-Town](docs/quartiers/DUSK_TOWN_PLAN.md) et le [suivi des rencontres](docs/rencontres/README.md).

## Éditeur de cartes

L’éditeur intégré est accessible dans [`editor/`](editor/). Il peut réellement enregistrer les cartes dans `src/data/editor-maps.json`, chargé par le jeu, via un commit GitHub ou l’écriture dans un dépôt local. [Mode d’emploi et validation](docs/EDITEUR_CARTES.md).
