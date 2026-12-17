// Dusk-Town, 2175. Prologue local du fil de l'eau. L'accord ne lie que le quartier.
// Les preuves et le règlement sont posés avant la réplique de sortie (Échap reste possible).
const leave = { label: 'Laisser le levier en place.', next: 'end' };
const retour = { label: 'Autre chose…', next: 'start' };
const fin = { label: 'Je te laisse.', next: 'end' };

export const POMPE_SPOTS = [
  { id: 'joint_pneus', location: 'dusk_q1', x: 12.5, z: 20.8, r: 1.25, kind: 'pickup',
    prop: 'tires', label: 'Découper le caoutchouc', anneau: true, flag: 'pompe_rustine', item: 'rustine',
    if: s => s.flags.pompe_aide && !s.flags.pompe_rustine && !s.flags.pompe_marche && !s.flags.pompe_pose,
    text: 'Sous la jante, la chambre à air plie sans craquer. Tu en découpes une bande.' },
  { id: 'pompe', location: 'dusk_q1', x: 28.2, z: 11.6, r: 1.15, kind: 'scene',
    prop: 'gen_pump', label: 'Examiner la pompe', scene: 'pompe', anneau: true,
    if: s => !s.flags.pompe_pose || !s.flags.pompe_fin }
];

export const POMPE_SCENE = {
  id: 'pompe', name: 'Pompe à bras', sprite: null, portrait: false, illustration: 'generated/gen_pump.webp',
  location: '_scene', x: 28.2, z: 11.6, dialogue: 'pompe', fige: true
};

export const POMPE_DIALOGUES = {
  pompe: {
    start: { text: 'Une chaussette d’enfant bâillonne le bec. À la première pression, un sifflement aigu traverse l’avenue. Trois volets se ferment.',
      alt: [
        { if: 'pompe_pose', text: 'Un fond d’eau claire dans le seau. Sur le bec, la chaussette sèche au soleil.' },
        { if: 'pompe_rate', text: 'La tige est de travers. Il reste assez de caoutchouc pour un joint, à condition de confier le couteau à quelqu’un d’autre.' },
        { if: 'pompe_aide', text: 'Sous le sifflement, le levier vibre. Une flèche et deux mots gravés au dos. « CUIR DESSOUS. » Quelqu’un a remonté la rondelle à l’envers.' },
        { if: 'pompe_vue', text: 'Du fil de fer maintient la chaussette. Une goutte pend au bout du gros orteil.' }
      ], options: [
        { label: 'Lire la plaque de maintenance.', next: 'plaque', if: '!pompe_pose' },
        { label: 'Suivre les traces de seaux.', action: 'flag:pompe_vue;reveal:mara_house', next: 'traces', if: '!pompe_aide&!pompe_vue' },
        { label: '[Mécanique] Tailler le joint et retourner la rondelle.', if: 'inv:rustine>=1&!pompe_pose&!pompe_rate',
          test: 'mecanique:4', partialAt: 3, pass: 'net', partial: 'lent', fail: 'rate' },
        { label: '[Oasis] Faire tremper le cuir, comme à la ferme.', if: 'origine_fermiere&inv:rustine>=1&!pompe_pose&!pompe_rate', next: 'net' },
        { label: 'Enfiler le manchon d’Anselme.', if: 'inv:manchon>=1&!pompe_pose', next: 'marque' },
        leave
      ] },
    plaque: { text: '« En cas de fuite, adressez-vous au personnel de permanence. » Une seconde main a gravé, tout en bas, « Il a fui. »',
      options: [{ label: 'Revenir au levier.', next: 'start' }, leave] },
    traces: { text: 'Deux sillons dans le sable, à hauteur des talons. Ils remontent vers la maison à la goutte, à l’ouest de la clinique.',
      options: [{ label: 'Retenir l’adresse.', next: 'end' }] },
    net: { enter: 'take:rustine;flag:pompe_pose;flag:pompe_nette', text: 'Au troisième coup, le seau déborde. Tu en donnes un quatrième, juste pour le plaisir. Aucun volet ne bouge.', options: [leave] },
    lent: { enter: 'take:rustine;flag:pompe_pose;flag:pompe_lente', text: 'Le sifflement cesse. Une minute pour remplir une tasse. Derrière toi, une main passe un deuxième seau sous la porte.', options: [leave] },
    rate: { enter: 'flag:pompe_rate;hurt:2', text: 'La lame dérape. Deux gouttes de sang sur le cuir. Le troisième coup de sifflet, cette fois, vient de chez Mara.', options: [leave] },
    marque: { enter: 'take:manchon;flag:pompe_pose', text: 'Le collier se referme avec un petit déclic. « A. — PREMIER SEAU. » Il a même fait frapper le métal.', options: [leave] }
  },
  mara: {
    start: { text: 'Doucement avec la porte. Tiens, prends ce seau. Si quelqu’un regarde par la fenêtre, tu viens de me le rendre.',
      alt: [
        { if: 'pompe_fin&pompe_marche', text: 'Anselme a apporté son seau ce matin. Il a fallu être deux pour le descendre de sa charrette.' },
        { if: 'pompe_fin&pompe_lente', text: 'J’ai remis une chaise près du levier. On a le temps de finir une partie de cartes entre deux seaux.' },
        { if: 'pompe_fin', text: 'Bruno a dormi jusqu’à midi. La dernière fois que ça lui est arrivé, il avait de la fièvre.' },
        { if: 'pompe_pose', text: 'J’ai entendu l’eau tomber dans le seau, d’ici. Ça faisait un bail.' },
        { if: 'pompe_rate', text: 'Le chiffon propre, là. Sur ta main. Tu me montreras ce qui reste du joint après.' },
        { if: 'pompe_marche', text: 'Tu as trouvé un manchon ? Fais voir le collier. Je reconnais ce poinçon.' },
        { if: 'pompe_rustine', text: 'Plie le caoutchouc en deux. Encore. Bon, ça devrait tenir.' },
        { if: 'pompe_aide', text: 'Deux seaux pour la clinique, un pour le bar. On verra demain pour la lessive.' },
        { if: 'origine_fermiere', text: 'Pose ta gourde. Ta mère me laissait toujours le fond pour mes tomates. Elle les appelait mes trois rescapées.' },
        { if: 'pompe_vue', text: 'C’était toi, le grand concert de tout à l’heure ? La prochaine fois, ouvre la bouche. On te donnera à boire.' },
        { if: 'implant', text: 'Le petit voyant sous ta peau, tu peux le couvrir ? D’en face, on dirait une veilleuse.' }
      ], options: [
        { label: 'Anselme a fourni le manchon. Le premier seau est pour lui.', if: 'pompe_pose&pompe_marche&!pompe_fin', next: 'prix' },
        { label: 'Essaie le levier.', if: 'pompe_pose&!pompe_marche&!pompe_fin', next: 'bilan' },
        { label: 'Tu peux finir le joint ?', if: 'inv:rustine>=1&!pompe_pose', next: 'main' },
        { label: 'Où chercher, déjà ?', if: 'pompe_aide&!pompe_pose&!pompe_marche&!pompe_rustine', next: 'aide' },
        { label: 'C’est toi qui pompes la nuit ?', if: '!pompe_aide', next: 'pompe' },
        { label: 'Seau vide. Moi aussi.', if: 'intelligence>=1&intelligence<=3&!pompe_aide', next: 'vide' },
        { label: 'Il n’y avait personne dans la rue.', next: 'personne', action: 'reveal:clinic' }, fin
      ] },
    personne: { text: 'Tant mieux. Vera, à la clinique d’à côté, a déjà passé la matinée à retirer des plombs. Elle les garde dans un pot de confiture.', options: [
      { label: 'Qui a tiré ?', next: 'qui' }, retour ] },
    qui: { text: 'Les camions de la capitale ont ralenti devant chez elle. J’ai compté neuf coups. Pour le reste, demande à Vera.', options: [retour, fin] },
    vide: { text: 'Toi, au moins, on sait quand t’as soif. Tiens. Tu sais découper des ronds ?', options: [
      { label: 'Oui. Carrés aussi.', action: 'give:water;flag:pompe_aide', next: 'aide' }, fin ] },
    pompe: { text: 'Cette nuit le joint a sifflé deux fois. Du bout de l’avenue, un type a sifflé la suite. Il portait des bottes du Service.',
      options: [{ label: 'Qu’est-ce qu’il te faut ?', action: 'flag:pompe_aide', next: 'aide' },
        { label: 'Et le bruit de l’eau ?', next: 'chaussette' }, { label: 'Je préfère partir avant qu’il revienne.', next: 'end' }] },
    chaussette: { text: 'Tu as vu la chaussette ? C’était pour le bruit de l’eau dans le seau. Pour le piston, j’ai essayé l’autre. Voilà où j’en suis.', options: [
      { label: 'D’accord. Je m’en occupe.', action: 'flag:pompe_aide', next: 'aide' }, fin ] },
    aide: { text: 'Du caoutchouc souple. Les pneus en face de la clinique, côté sud de l’avenue. Sinon, Anselme a un manchon neuf à l’épicerie.',
      options: [{ label: 'Et après ?', next: 'suite' }, { label: 'Je vais voir.', next: 'end' }] },
    suite: { text: 'Entre l’épicerie et le bar. Nilo a gravé le sens du joint sur le levier. Si tu hésites, rapporte-moi le caoutchouc.', options: [fin] },
    main: { text: 'Passe. Je vais le tailler à la lampe. Il sera un peu épais, faudra pomper longtemps.', options: [
      { label: 'Lui donner le caoutchouc.', action: 'take:rustine;flag:pompe_pose;flag:pompe_lente', next: 'bilan' },
      { label: 'Je le garde pour l’instant.', next: 'end' }] },
    bilan: { text: 'Le seau est plein avant que j’aie le temps de me redresser. Prends ces deux bouteilles. Et si Anselme te demande qui t’a donné l’eau, dis-lui qu’il a plu.',
      alt: [{ if: 'pompe_lente', text: 'Ça coule tout doux. Bruno va pouvoir remplir les seaux pendant que je dors. Tiens, j’ai gardé une bouteille pour toi.' }],
      options: [
        { label: 'Prendre les deux bouteilles.', if: 'pompe_nette', action: 'give:water:2;flag:pompe_fin', next: 'end' },
        { label: 'Prendre la bouteille.', if: 'pompe_lente', action: 'give:water;flag:pompe_fin', next: 'end' },
        { label: 'Garde ça pour la clinique.', action: 'flag:pompe_clinique;flag:pompe_fin', next: 'don' }
      ] },
    don: { text: 'Bruno ! Prends la petite porte, va porter ça à Vera. Et cette fois tu me rapportes les bouteilles.', options: [fin] },
    prix: { text: 'Le premier seau, c’était celui de Vera. Quand tu iras te faire recoudre, évite de lui dire combien tu l’as vendu.', options: [
      { label: 'Je lui dirai.', action: 'flag:pompe_fin', next: 'end' }, { label: 'Baisser les yeux.', action: 'flag:pompe_fin', next: 'end' }] }
  }
};
