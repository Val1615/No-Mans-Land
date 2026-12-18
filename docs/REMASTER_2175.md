# Dusk-Town et Steel — repères pour les essais

Lancer `python tests/serveur-local.py` depuis la racine du dépôt. Les liens ouvrent les scènes de développement. Pour vérifier le chemin complet, démarrer une partie depuis le menu.

| Scène | Manipulation | Résultat attendu |
|---|---|---|
| [La Pompe à 22 h](http://127.0.0.1:8177/?dev=1&essai=nuit) | Traverser la rue devant les commerces et approcher la pompe | L’eau coule après réparation. La lumière bleue signale les soins et les autres seuils sont ambrés. |
| [Clinique](http://127.0.0.1:8177/?dev=1&essai=clinique) | Observer le stock | Le bidon suppose une pompe réparée et une attribution à la clinique. |
| [Le Passage](http://127.0.0.1:8177/?dev=1&essai=bar) | Interrompre la conversation ambiante avant l’indice, puis revenir écouter | L’interruption seule ne révèle rien. La réaction de Mara reste disponible séparément. |
| [Caisse](http://127.0.0.1:8177/?dev=1&essai=caisse) | Récupérer le quatrième bidon | L’indice a déjà été entendu. La caisse change d’aspect à la reprise et ne donne plus de bidon. |
| [Poste](http://127.0.0.1:8177/?dev=1&essai=poste) | Remettre les quatre bidons, sauvegarder et recharger | Le lot reste visible. Une livraison partielle laisse trois bidons. Les anciennes sauvegardes sans quantité conservent le poste sans lot. |
| [Marché de Steel](http://127.0.0.1:8177/?dev=1&essai=barrage) | Observer le livreur puis négocier le passage | L’affichage suit le tarif et le droit de passage. Avoir entendu le détour ne suffit pas pour franchir le barrage. |
| [Rôdeur](http://127.0.0.1:8177/?dev=1&essai=rue) | Passer un tour et s’éloigner | La sangle n’apparaît que pendant la prise. |

## Rendu et sauvegardes

- `src/render/atelier.js` dessine les textures des accessoires en mémoire. `patine.js` traite le sol à la construction du lieu.
- `src/render/decors.js` relit les conséquences dans l’état du jeu, y compris après un chargement au même endroit. Les effets ne délivrent aucun objet et ne marquent aucun dialogue comme entendu.
- Les remises au poste enregistrent désormais `a_livre3` ou `a_livre4`. La récompense ou le contenu actuel de l’inventaire ne permettent pas de déduire une quantité passée.
- `src/render/view.js` gère la caméra, l’orientation et le pas des personnages. Les silhouettes et portraits proviennent du jeu. Les seuils restent pilotés par la géométrie des portes.
- `npm test` couvre les règles, les sauvegardes et les parcours. Pour contrôler le cadrage, la profondeur des éléments et les cibles au toucher, ouvrir les scènes en paysage et en portrait.
