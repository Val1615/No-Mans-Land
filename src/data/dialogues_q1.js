// Dialogues du quartier 1 (v2). Statut : proposition, à relire avec Valentin.
// L'histoire des rafles s'apprend par fragments, selon qui parle. Chaque nœud : text, options [{ label, next?, action?, if? }].
import { POMPE_DIALOGUES } from './pompe.js';
export const DIALOGUES = {
  ...POMPE_DIALOGUES,
  bruno: {
    start: { text: 'Un peu à gauche. Encore. Merci. D’habitude je dois déplacer l’armoire pour cacher cette fenêtre.',
      alt: [
        { if: 'pompe_fin&pompe_marche', text: 'Il a mis une roue à son seau. T’as déjà vu un seau avec un essieu, toi ?' },
        { if: 'pompe_fin&pompe_lente', text: 'J’ai compté. Cent douze coups de levier pour un seau. Tu veux savoir combien pour un bain ? Moi aussi.' },
        { if: 'pompe_fin', text: 'Je suis sorti hier soir. J’ai croisé une femme qui ramenait son linge. J’avais oublié qu’on avait des voisins.' },
        { if: 'race_mutant', text: 'T’as fait comme moi ? Trois fois le tour de la maison avant d’oser frapper ?' }
      ], options: [
      { label: 'Tu vis ici ?', next: 'ici' }, { label: 'Pardon. Je te laisse.', next: 'end' } ] },
    ici: { text: 'Depuis deux saisons. Avant, j\'étais au nord, avec mon frère. Une patrouille est arrivée avant l\'aube. Ils avaient des lampes qui voient sous la peau. Lui, ils l\'ont trouvé.', options: [
      { label: 'Ils l\'ont emmené où ?', next: 'ou' }, { label: 'Je suis désolé.', next: 'desole' } ] },
    ou: { text: 'Personne ne pose la question deux fois. Mara dit qu\'ils ont aussi pris deux hommes d\'ici qui n\'avaient rien de mutant. Ils ont mal regardé. Ou ils s\'en fichaient.', options: [
      { label: 'Et toi, tu restes caché ici ?', next: 'reste' }, { label: 'Merci de m\'avoir dit ça.', next: 'end' } ] },
    desole: { text: 'Tout le monde l\'est. Ça ne fait pas revenir les gens, mais ça se dit.', options: [ { label: 'Je m\'en vais.', next: 'end' } ] },
    reste: { text: 'Je sors la nuit, je porte l\'eau pour Mara. Le jour, je compte les poutres du plafond. Il y en a quatorze.', options: [ { label: 'À bientôt, Bruno.', next: 'end' } ] }
  },
  vera: {
    start: { text: 'Sur la chaise, s’il te plaît. L’autre. Je viens de récupérer celle-là.',
      alt: [
        { if: 'pompe_clinique&!pompe_soin', text: 'Bruno m’a apporté ton eau. J’ai pu faire bouillir mes instruments. Tu as droit à la première utilisation.' },
        { if: 'pompe_fin&pompe_marche', text: 'Anselme me vend l’eau que je tirais ce matin. À prix coûtant, paraît-il. J’ignorais qu’il fallait nourrir le puits.' },
        { if: 'origine_errant', text: 'Cette desquamation au poignet, tu l’as depuis les terres brûlées ? Je peux regarder ?' },
        { if: 'hurt', text: 'Appuie là. Si le linge rougit, retourne-le. Si les deux côtés sont rouges, je te prends tout de suite.' }
      ], options: [
      { label: 'Profiter du soin offert.', action: 'heal:0;flag:pompe_soin', next: 'apres', if: 'hurt&pompe_clinique&!pompe_soin' },
      { label: 'Tu peux me remettre d\'aplomb ?', next: 'soin', if: 'hurt&!pompe_clinique|hurt&pompe_soin' },
      { label: 'Tu soignes qui, en général ?', next: 'qui' }, { label: 'Juste de passage.', next: 'end' } ] },
    soin: { text: 'Quinze dollars. Désinfection, deux points, et tu ne racontes à personne où tu as été recousu.', options: [
      { label: 'Payer 15 $', action: 'heal:15', next: 'apres' }, { label: 'Plus tard.', next: 'end' } ] },
    apres: { text: 'Voilà. Tu tiendras jusqu\'à la prochaine bêtise.', options: [ { label: 'Merci, Vera.', next: 'end' } ] },
    pauvre: { text: 'Je ne fais pas crédit. Le fil coûte plus cher que toi, ici.', options: [ { label: 'Compris.', next: 'end' } ] },
    qui: { text: 'Ceux qui ont couru trop tard. Après une descente, j\'ai des coupures, des chevilles tordues, et des gens qui ne disent plus rien pendant trois jours.', options: [
      { label: 'Il y en a souvent, des descentes ?', next: 'souvent' }, { label: 'Je vois.', next: 'end' } ] },
    souvent: { text: 'Assez pour que je garde toujours une civière pliée derrière la porte.', options: [ { label: 'Merci.', next: 'end' } ] }
  },
  hector: {
    start: { text: 'T’as deux minutes ? C’est ce qu’il reste à la soupe avant de devenir le plat du jour.',
      alt: [
        { if: 'pompe_fin&pompe_marche', text: 'Tu veux un verre d’eau ? J’ai le tarif d’Anselme. Pour un dollar de moins, je peux te servir un alcool très proche.' },
        { if: 'origine_flic', text: 'La chaise du fond, dos au mur, vue sur les deux portes. Je la garde pour les flics. Les anciens aussi.' }
      ], options: [
      { label:'Tu as vu passer un bidon de Sol ?', if:'combat_rodeur_vol&!a_repris&!a_fini', next:'encoches' },
      { label: 'Un repas (6 $)', action: 'buy:meal:6', next: 'repas' }, { label: 'Un verre (3 $)', action: 'buy:drink:3', next: 'verre' },
      { label: 'Pourquoi tout le monde se terre ?', next: 'terre' }, { label: 'Rien pour l\'instant.', next: 'end' } ] },
    encoches: {text:'Sous le bouchon, deux coups de lime. Je reconnais le bidon. Celui qui l’a pris, j’en sais rien. Si tu dis que je parle, qui va encore venir ici ?', options:[
      {label:'Je ne donnerai pas ton nom.',action:'flag:a_piste',next:'caisse'},
      {label:'Garde tes clients.',next:'end'}]},
    caisse:{text:'Le gars voulait trois dollars. Je les ai gardés. Il a planqué le bidon dans la caisse derrière la ruine, au sud du marché. Le bouchon est encore scellé.',options:[{label:'Merci.',next:'end'}]},
    repas: { text: 'Ragoût de lézard. Ne demande pas lequel.', options: [ { label: 'Autre chose ?', next: 'start' }, { label: 'Merci.', next: 'end' } ] },
    verre: { text: 'Distillé à l\'arrière. Ça brûle en descendant, et ça aide à dormir quand les camions passent.', options: [ { label: 'Autre chose ?', next: 'start' }, { label: 'Santé.', next: 'end' } ] },
    terre: { text: 'On est sur leur route. Les soldats de Steel font halte ici avant d\'aller fouiller les terres. Ils remplissent leurs gourdes, ils fouillent deux ou trois maisons, et ils repartent avec qui leur plaît.', options: [
      { label: 'Et personne ne se défend ?', next: 'defense' }, { label: 'Merci, Hector.', next: 'end' } ] },
    defense: { text: 'Avec quoi ? La seule défense qui marche, c\'est qu\'ils trouvent une ville morte. Alors on la leur montre. Tu as vu la façade de mon bar ? J\'ai mis un an à la rendre aussi moche.', options: [ { label: 'Elle est réussie.', next: 'end' } ] },
    pauvre: { text: 'Avec ça, je peux te laisser sentir ce qu’il y a dans la marmite.', options: [ { label: 'D\'accord.', next: 'end' } ] }
  },
  ileana: {
    start: { text: 'Assieds-toi si tu veux, mais ne me demande pas mon nom deux fois. Ileana. Voilà.', options: [
      { label: 'Tu n\'es pas d\'ici.', next: 'pasici' }, { label: 'Je te laisse tranquille.', next: 'end' } ] },
    pasici: { text: 'Ranch Liberté, avant. Les Invictos. On m\'a laissée partir, ou on ne m\'a pas retenue, selon qui raconte.', options: [
      { label: 'Et tu fais quoi à Dusk-Town ?', next: 'quoi' }, { label: 'Pourquoi être partie ?', next: 'pourquoi' } ] },
    quoi: { text: 'J\'attends une caravane qui ne vient pas. Au ranch, on dit que les gens d\'ici sont fous de vivre sur la route des soldats. Ici, on dit que ceux du ranch sont fous de vivre sans portes. Je n\'ai pas encore choisi.', options: [ { label: 'Bonne attente.', next: 'end' } ] },
    pourquoi: { text: 'Ça ne te regarde pas. Bois ton verre.', options: [ { label: 'Pardon.', next: 'end' } ] }
  },
  anselme: {
    start: { text: 'Entre, entre, et ferme. Quatre dollars la bouteille. La poussière au fond, c’est comme ça que tu vois qu’elle est pleine.', options: [
      { label: 'Une bouteille d\'eau (4 $)', action: 'buy:water:4', next: 'ok' }, { label: 'Une ration (5 $)', action: 'buy:ration:5', next: 'ok' },
      { label: 'Ta boutique a l\'air fermée depuis des années.', next: 'fermee' }, { label: 'Au revoir.', next: 'end' } ] },
    ok: { text: 'Je te rends la monnaie ou tu vas te rappeler qu’il te faut autre chose ?', options: [ { label: 'Oui.', next: 'start' }, { label: 'Non, merci.', next: 'end' } ] },
    fermee: { text: 'Merci, ça me fait plaisir. Rien dehors, pas de linge, pas de pot de fleurs, pas de fumée le jour. Ma femme avait un géranium sur le rebord. C\'est le géranium qu\'ils ont vu en premier.', options: [ { label: 'Je suis désolé.', next: 'start' }, { label: 'Au revoir.', next: 'end' } ] },
    pauvre: { text: 'Il te manque de quoi. Je ne fais pas crédit, même aux gens polis.', options: [ { label: 'Tant pis.', next: 'end' } ] }
  }
};
export const ITEMS = { meal: { name: 'Repas', heal: 5, consumeNow: true }, drink: { name: 'Verre', heal: 1, consumeNow: true }, water: { name: 'Eau filtrée', detail: 'Rend 4 PV.' },
  rustine: { name: 'Chambre à air', icon: 'reused/tires.webp', detail: 'Une bande de caoutchouc souple pour le joint de Mara.', quest: true },
  manchon: { name: 'Manchon marqué', icon: 'generated/gen_pump.webp', detail: 'Le premier seau revient à Anselme.', quest: true }, ration: { name: 'Ration' } };
