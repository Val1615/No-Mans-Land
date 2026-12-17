# La sangle · Essai de gameplay à Dusk-Town

Base de comparaison [4081960](https://github.com/Val1615/No-Mans-Land/commit/4081960c55f14c3c57c57c30b753bf2f3eacb335). La variante reste séparée du jeu publié.

## Vérification en campagne

Accepter de livrer les quatre bidons de Sol aux Sables. Sur le chemin du retour, choisir de courir lorsque le rôdeur surgit. Passer le premier tour. À son contact, il consacre un point d’action à saisir la sangle. Le joueur dispose de son tour pour s’éloigner au-delà des huit cases adjacentes, porter un coup ou le faire céder. Une attaque ratée laisse la prise en place. S'il a déjà le bras blessé, il ne peut pas saisir le bidon.

Une seule tentative par rencontre. S’il tient toujours la sangle à son prochain tour, il prend un bidon et s’enfuit. Le joueur peut finir la livraison pour 8 dollars. Le raid ne peut plus détruire un autre bidon. Bruno et Mara, puis Ileana et Hector, en parlent à leur façon. L'ordre des visites est libre.

## Mesure reproductible

Lancer les deux commandes depuis la racine du dépôt.

```sh
npm test
node --experimental-vm-modules tests/mesure-rodeur.mjs
```

Le script charge les modules du répertoire courant. Pour comparer depuis une autre révision, lancer le même script par son chemin absolu depuis la racine de l'autre copie. Cent graines identiques par stratégie, personnage par défaut, 24 PV, pistolet, quatre bidons, première zone de Dusk. La mesure commence au premier tour et se termine à la sortie du combat. Elle exclut les dialogues et le trajet ultérieur.

| Stratégie | Quatre bidons à la sortie sur 100, base | Quatre bidons sur 100, essai | PV moyens perdus, essai |
|---|---:|---:|---:|
| Toujours finir son tour | 100 | 0 | 0 |
| Tir direct dès que possible | 100 | 74 | 1,90 |
| Une intimidation au départ, puis attendre | 100 | 64 | 0 |
| Rompre le contact dès la prise, puis attendre | 100 | 100 | 1,22 |

Sur la base, la prise n’existe pas et la dernière stratégie revient à attendre. Ces essais ne mesurent ni la difficulté avec tous les personnages ni le plaisir de jeu. Le recul fonctionne systématiquement dans la rue dégagée. Avant d'étendre cette règle, essayer un passage étroit et un second adversaire. Conserver une solution sans tir et prévenir le joueur avant chaque perte évitable.
