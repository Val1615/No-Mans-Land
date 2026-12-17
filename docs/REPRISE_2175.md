# No Man’s Land · Reprise du 17 décembre 2026

**Point de départ** — Révision `78dc188`. Le jeu se déroule en 2175, vingt-sept ans avant la journée du 5 octobre 2202 racontée dans le tome I. Les scènes ajoutées sont des propositions pour le jeu. Elles ne fixent aucun fait nouveau du roman.

## Ce qui mérite de changer en premier

Le premier chapitre d’*Un réveil tardif* donne une bonne indication de mise en scène. Klay croit Dusk-Town désaffectée. Il suffit que la patrouille se mette à surveiller l’avenue pour que la question change. Qui aurait intérêt à se montrer dans cette rue ?

D’où la première interaction proposée à La Pompe. Une chaussette d’enfant a été nouée au bec. On pousse le levier. Trois volets se ferment. À ce moment-là, le joueur a déjà une question à poser à Mara. S’il trouve simplement un joint neuf, quelqu’un devra encore décider à qui revient l’eau.

C’est la piste à retenir de la référence à Fallout 2. Écrire d’abord ce que chacun veut obtenir du personnage, puis les moyens de négocier. Un trait d’humour fonctionne quand il révèle un coût. À Steel, un vendeur de nouilles peut soustraire quelqu’un à la surveillance de la foule parce que le public a déjà été brûlé en applaudissant sur commande.

## État du jeu dans cette branche

| Domaine | Constat vérifiable | Conséquence pour la suite |
|---|---|---|
| Monde | 39 lieux déclarés, dont 22 intérieurs. Les 97 entrées de circulation comprennent les retours, jonctions et bords de carte. 102 fiches de personnages portent un sprite. | Compter les situations où l’on peut agir. Plusieurs fiches peuvent représenter une même personne. Les rencontres de route sont assemblées à part. |
| Écriture | 115 arbres statiques, 461 nœuds, 773 options. 66 arbres comptent trois nœuds ou moins. Ces chiffres excluent les rencontres ajoutées en cours de partie et les créations de l’éditeur. | Les figurants peuvent rester brefs. Les témoins, commerçants et responsables d’accès méritent une deuxième visite qui change quelque chose. |
| Progression | La porte d’acier conduit jusqu’à l’entrée dans Steel. Le journal sait désormais suivre six affaires, dont les services de Sol et d’Hector. | La suite de l’intrigue principale à Steel reste à écrire. Le laboratoire reste scellé. |
| Route | Quatre rencontres jouables sur huit prévues. Embuscade, caravane, Verriers et survivant sous les pins sont intégrés. | Convoi, patrouille, tempête et mutants errants ont des fiches de conception. Les nouvelles scènes de cette branche ne changent pas ce décompte. |

### Interface et règles de jeu

Voir également [les essais de combat et de vie de quartier](ESSAI_TACTIQUE.md).

- **Dialogues.** Le bandeau conserve le nom et le lieu. Le mode défilant permet de terminer la réplique avant de répondre. Les mouvements réduits donnent le texte immédiatement. La relecture conserve au maximum 60 entrées pendant la conversation. Les réponses périmées et les raccourcis derrière la relecture sont bloqués.
- **Journal.** Le joueur choisit l’affaire à suivre. L’interface montre la prochaine action et ce qui a déjà été fait. Le choix survit au chargement. Les affaires terminées se replient et le suivi passe à la suivante. La carte de Dusk indique aussi le quartier depuis un intérieur relié à la rue.
- **Combat.** Dans le sac, quand on possède une arme, on peut préparer le prochain engagement à mains nues ou choisir une arme disponible. Coût en PA, dégâts, portée utile et capacité viennent des mêmes données que le combat. Si l’arme a été vendue, le choix automatique prend le relais. Aucun changement d’arme en plein tour.
- **Écriture de Steel.** Les 73 réponses « Et sinon ? » ont été remplacées dans les échanges de 65 interlocuteurs de Mega-Line, Fréquence Strip, Pulse Plaza, Steel Arena, China Lake et du Dôme. Il s’agit surtout de questions propres à chaque métier, lieu ou incident. Le Dôme conserve ses conditions d’accès. Les nouvelles branches les plus développées sont à La Pompe et à Pulse Plaza.

### Décors, sons et chargement

La pompe et les pneus utilisent leurs sprites existants. Leur surface visible et le bouton d’action servent à interagir. La source sonore de la pompe change selon le résultat. Les trois nouveaux fichiers de [bruitage](../assets/audio/atelier/) sont synthétiques. Le texte reste compréhensible en mode muet. Pour Théo et Maëlle au Dôme, les silhouettes existantes remplacent provisoirement deux portraits absents.

L’ancien préchargement finissait par demander les 1 200 images distinctes du catalogue de décors, soit 38 245 780 octets. La nouvelle partie à La Pompe en demande 22 pour le lieu, puis 47 au total avec ses voisins directs, soit 3 039 286 octets. La file de fond utilise trois téléchargements simultanés au maximum et change de destination quand le joueur se déplace. Elle respecte le mode économie de données lorsqu’il est signalé.

Ces volumes proviennent des chemins du catalogue et de la taille des fichiers. Musique, interface, modèles de personnages et autres ressources extérieures au catalogue sont exclus. Le temps de démarrage réel, la mémoire GPU et les images par seconde restent à mesurer. Les textures déjà visitées restent en mémoire.

## Parcours de test avec divulgâchage

### 1. Le premier seau · La Pompe

1. Examiner la pompe entre l’épicerie et le bar, lire la plaque, puis suivre les traces. On peut aussi aller directement chez Mara, dans la maison à la goutte, à l’ouest de la clinique.
2. Accepter de l’aider et sauvegarder avant de récupérer une pièce. Les pneus sont en face de la clinique, au sud de l’avenue. L’épicerie propose une autre solution.
3. Essayer les voies ci-dessous sur des sauvegardes distinctes. Revoir Mara après la pose puis revenir chez la personne qui a bénéficié du marché.

| Décision | Conséquence à vérifier |
|---|---|
| Tailler le joint avec Mécanique, ou utiliser le savoir de l’Oasis | Plein débit et deux bouteilles si la réparation est parfaite. Une seule bouteille si le débit est faible. |
| Rater la découpe | La blessure coûte jusqu’à deux PV. La pièce reste récupérable et Mara peut finir le travail. Recharger après l’échec ne permet pas de relancer le dé. |
| Confier directement la découpe à Mara | Débit faible, sans risque de blessure. |
| Céder sa part à Vera | Un soin gratuit à la clinique lorsque le personnage est blessé. Le soin tient compte de sa physiologie. |
| Accepter le manchon avant de prendre le caoutchouc | Le premier seau de chaque matin passe de la clinique à Anselme. Une fois le marché réglé chez Mara, demander le cric à l’épicier pendant La porte d’acier ouvre un prêt gratuit. |

Le marché agit sur les répliques et l’accès au cric. Il n’existe pas de simulation quotidienne des réserves d’eau. Le régulateur du scénario plus large reste un sujet distinct.

### 2. Une place à table · Route et épicerie

Récupérer le carnet du chauffeur dans la boîte à gants de l’embuscade. Le montrer à Remedios à la caravane, parmi les objets qu’on lui propose. Revoir Anselme avec le témoignage. Essayer ensuite l’ordre inverse, en montrant le carnet à Anselme avant de rencontrer Remedios. Le joueur conserve le carnet. L’assiette laissée sur le comptoir prend un autre sens au retour.

Les rencontres restent aléatoires. Une sauvegarde antérieure ne reçoit pas automatiquement le témoignage. Cette histoire locale ne dépend d’aucune hypothèse sur la filière de Remedios.

### 3. À la demande générale · Pulse Plaza

Parler à Noor près de l’escalier sud, puis à Isaure près du Clone. Examiner l’écran du Feed avant et après le choix. Il n’y a pas de compte à rebours.

- Passer la régie en répétition libre avec Électronique. En cas d’échec, les deux autres solutions restent accessibles.
- Chez Oncle Pham, au sud-est, payer deux crédits ou échanger une ration. Revenir sans ressources pour vérifier le refus.
- Au nord, lire le contrat de Vasseur. On peut encore le replier. Dénoncer Noor rapporte quatre crédits une seule fois.

Reparler à Noor et à Isaure après chaque issue. La réaction du Feed est pour l’instant décrite à l’inspection. Le rond rouge et le bracelet ne disposent pas encore d’une animation dédiée.

## Contrôles et limites

`npm test` exécute [les scénarios du jeu](../tests/dusk-story.mjs), puis les tests de l’éditeur. La suite couvre notamment déplacements, dialogues, récompenses uniques, reprise de sauvegardes, préparation des combats, géométrie, caméra Three.js et sélection du levier. Certains tests injectent un état de départ ou un tirage déterministe. Pour le carnet, le test applique l’effet du témoignage sans attendre une caravane aléatoire.

Le navigateur graphique n’a pas pu démarrer dans l’environnement de vérification. La simulation du DOM et les calculs de caméra ne valident ni les pixels ni le mixage audio. Avant publication, contrôler les points suivants.

1. À 390 × 844 et 1280 × 720, lire une réponse longue à 130 %, ouvrir le sac puis revenir. Vérifier la dernière réponse, le bouton de fermeture et l’absence de clic sur le décor à travers le panneau.
2. À la souris et au doigt, viser le levier puis les pneus depuis deux angles. Comparer les trois sons à la musique de Dusk, puis couper le son.
3. Avec le cache vide, parcourir La Pompe, Le Transit, la route et Steel. Relever les fichiers absents, le temps avant le premier déplacement et la mémoire après retour à Dusk.

## Priorités suivantes

1. **Achever le trajet de Dusk.** Faire réagir Vera au mensonge sur le cric et Teo aux conséquences du passage. Une confidence trahie devrait modifier au moins une rencontre ultérieure. Vérifier que le personnage sans argent et sans implant garde une sortie.
2. **Reprendre les rencontres dans l’ordre prévu.** Comparer le comportement de Roque avec le correctif local signalé dans le bilan de novembre. Produire ensuite le convoi et ses quatre cargaisons, la patrouille, la tempête, puis les errants. Donner au péage ses voies d’intimidation et de contournement.
3. **Donner une suite à Steel.** Faire reconnaître au premier contrôle une décision prise sur la route. Garder les Groovy à l’écran et respecter les restrictions d’accès du Dôme. Laisser au joueur le choix de contester une information, de la vendre ou de s’en servir pour passer.
4. **Préparer les nouveaux visuels sur des scènes stables.** Commencer par les deux portraits du Dôme, puis les états visibles du Feed et du levier. Contrôler les silhouettes à l’échelle réelle de jeu et le contraste sur sable clair avant de multiplier les variantes.

## Documents consultés

- [Conception du jeu](../reference/roman-docs/No-Mans-Land_Reconstruction/02_CONCEPTION_ET_BILAN/01_Conception-complete.md), tome I *Un réveil tardif* (passages de Dusk-Town au chapitre I) et [arbitrages du canon](CANON_ARBITRAGES.md).
- [Maquette archivée et écriture](../reference/maquette/No-Mans-Land_Reconstruction/07_MAQUETTE_ARCHIVE_v0.13/WRITING.md), [référence de dialogue](dialogues/REFERENCE_STYLE_FALLOUT2.md), [interface](ui/INTERFACE_V8.md) et [direction A](ui/propositions/direction-A.png).
- [La Pompe](quartiers/DUSK_TOWN_Q1.md), [Dôme Fréquence](villes/steel/quartiers/dome_frequence/DOME_FREQUENCE.md), [pause de novembre](RAPPORT_PAUSE_2026-11-18.md) et [rencontres](rencontres/README.md).
