# Détours · 2175

Branche de travail issue de La sangle (0692472). Lancer `python tests/serveur-local.py` depuis la racine. Le menu Human Corp reste disponible à [l’adresse locale](http://127.0.0.1:8177/). Les accès ci-dessous nécessitent le paramètre dev=1 et utilisent les emplacements DEV. Recharger le lien pour recommencer.

| Accès | Geste à essayer | Ce qu’il faut surveiller |
|---|---|---|
| [Rue](http://127.0.0.1:8177/?dev=1&essai=rue) / [ruine](http://127.0.0.1:8177/?dev=1&essai=passage) | Finir le premier tour, puis s’écarter au-delà du contact | Le rôdeur ne doit jamais prendre le bidon avant la riposte. |
| [Camion](http://127.0.0.1:8177/?dev=1&essai=moteur) | Comparer un tir même manqué avec un recul silencieux | Le premier coup attire les phares. La variante est trop favorable au tir. |
| [Duo](http://127.0.0.1:8177/?dev=1&essai=duo) / [témoin](http://127.0.0.1:8177/?dev=1&essai=temoin) | Passer un tour, puis viser la tireuse | Guetteur orange, tireuse rouge. La perte d’appui fait décrocher le guetteur dans le duo. |
| [Passage](http://127.0.0.1:8177/?dev=1&essai=bar) / [Mara](http://127.0.0.1:8177/?dev=1&essai=mara) | Écouter, sortir et contourner la ruine au sud du marché | Caisse à (22,8 m, 30 m), quatre bidons au poste pour 12 dollars. On peut en livrer trois pour 8. |
| [Barrage](http://127.0.0.1:8177/?dev=1&essai=barrage) | Attendre la fin de l’échange, suivre le livreur vers le nord, puis longer le mur sud de Lower-Town vers l’est | La sortie gratuite ne confère pas le droit de franchir le barrage. |

Les combats supplémentaires restent dans le banc DEV. En campagne, le contrat de Sol, la réaction des deux foyers et le trajet de Steel utilisent les véritables acteurs et sorties. Le camion reste une hypothèse. Aucun nouveau corps armé à Dusk. La porte du laboratoire reste scellée.

## Points de contrôle

- `npm test` comprend la campagne, les tests de l’éditeur et `tests/detours.mjs`. Le parcours de Steel passe par le cric, le guet, la porte, un voyage sans rencontre et la douane.
- `node --experimental-vm-modules tests/mesure-rodeur.mjs` conserve le protocole de La sangle.
- `node --experimental-vm-modules tests/mesures-detours.mjs ../essais.csv ../tours.jsonl` écrit 3 000 essais à partir de la révision courante. Le dernier argument est facultatif. Pour les deux anciennes révisions lancer le même script par chemin absolu depuis leur répertoire de travail.
- `src/core/detours.js` installe les rencontres à la demande. Les gardes de paiement, le journal et les indices restent dans les données ordinaires. L’écoute est validée à la fin de la dernière bulle, après une seconde à portée. Le décor de la caisse apparaît avec la piste.
- Une tentative chez Ah-Lam consomme les deux approches. Distinguer tentative, prix mémorisé et droit de passage. La porte et la conversation doivent annoncer le même tarif.
- Le clic sur le centre creux d’un anneau à La Pompe est résolu après les interactions prioritaires, dans un rayon de 0,85 m autour du seuil. Vérifier à nouveau les bords après tout déplacement de façade.

La victoire contre le duo ne suffit pas à valider sa conception. Pour juger la répétition, compter les paires de tours où la même séquence vise les mêmes cibles, puis publier séparément les combats terminés au premier tour.
