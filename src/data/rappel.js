// Pulse Plaza. Noor cherche le droit de rester pour la dernière chanson.
// Le Feed ne sait rien de son identité tant qu'on ne la transmet pas à Vasseur.
const end = { label: 'Je te laisse.', next: 'end' };
const back = { label: 'Attends…', next: 'start' };
const actif = 'rappel_debut&!rappel_fin';
export const RAPPEL = {
  pp_noor: {
    start: { text: 'Tu peux te décaler un peu ? Voilà. De là, sur le grand écran, on dirait que tes mains sont à moi.',
      alt: [
        { if: 'rappel_signale', text: 'Ils m’ont passé un bracelet. Tiens, regarde. (Son poignet tape contre sa cuisse, en mesure.) Même dans les toilettes.' },
        { if: 'rappel_libre', text: 'J’ai applaudi tout à l’heure. J’ai commencé trop tôt, j’ai fini trop tard. Ça m’a fait un bien fou.' },
        { if: 'rappel_bol', text: 'On m’a laissé le bol jusqu’au rappel. Faut que je fasse durer le bouillon.' },
        { if: 'rappel_rate', text: 'Ils ont zoomé. J’arrive à lire la taille de mon pull sur l’étiquette. T’as une autre idée ?' },
        { if: 'rappel_debut', text: 'Il reste deux morceaux. Après, ils rallument les spots et on va encore me demander pourquoi j’ai pas applaudi.' },
        { if: '!implant', text: 'Tes mains non plus, elles bougent pas ? Rapproche-toi de moi. On va faire croire à la caméra qu’on se tient la main.' }
      ], options: [
        { label: 'Pourquoi tu ne tapes pas dans tes mains ?', if: '!rappel_debut', next: 'retard' },
        { label: 'Je cherche une sortie discrète.', next: 'escalier' },
        { label: 'Tu tiens tant que ça à rester ?', if: actif, next: 'raison' }, end
      ] },
    retard: { text: 'J’ai pas d’implant. Quand je vois les autres lever les mains, le Feed m’a déjà mis un rond rouge autour de la tête. À la troisième fois, on me sort.',
      options: [
        { label: 'Je vais essayer de t’enlever ce rond.', action: 'flag:rappel_debut', next: 'raison' },
        { label: 'Bonne chance pour le prochain refrain.', next: 'end' }
      ] },
    raison: { text: 'Mon frère fait les chœurs sur le dernier titre. La seule fois où on l’entend bien, c’est quand les gens se taisent. Isaure, près du Clone, connaît le système.', options: [back, end] },
    escalier: { text: 'Au sud, derrière moi. L’escalier de service descend vers Center-Town. La guérite est de l’autre côté.', options: [back, end] }
  },
  pp_isaure: {
    start: { text: 'Évite de boire pendant le refrain. Hier, synchronisation du public en plein milieu de ma bière. J’ai encore de la mousse dans l’oreille.',
      alt: [
        { if: 'rappel_libre', text: 'Écoute. Ça part dans tous les sens. On dirait presque un concert.' },
        { if: 'rappel_bol', text: 'On a tous commandé des nouilles. Si la caméra demande, on attend qu’elles refroidissent.' },
        { if: 'rappel_signale', text: 'Tu vois le bracelet de Noor ? Regarde sa main. Le morceau est fini depuis une minute.' },
        { if: 'rappel_rate&!rappel_fin', text: 'Bon. Ils ont repéré la console. Essaie Pham, aux nouilles. Ou Vasseur, au nord de l’écran.' }
      ], options: [
        { label: 'La caméra suit quelqu’un sans implant.', if: actif + '&!rappel_rate', action: 'flag:rappel_pistes', next: 'sync' },
        { label: 'Qui donne le signal ?', next: 'signal' }, end
      ] },
    signal: { text: 'Vasseur loue l’écran. Le Feed envoie le signal aux implants. Essaie de te gratter le nez sur le dernier temps, tu comprendras.', options: [back, end] },
    sync: { text: 'Vasseur touche une prime par paire de mains. Les clients de Pham sont dispensés depuis l’accident de la soupe. Sinon, j’ai encore accès à la régie.',
      options: [
        { label: '[Électronique] Passer la place en répétition libre pour le rappel.', test: 'electronique:4', pass: 'libre', fail: 'rate' },
        { label: 'Je vais essayer les nouilles.', next: 'end' },
        { label: 'Je vais en parler à Vasseur.', next: 'end' }
      ] },
    libre: { enter: 'flag:rappel_libre;flag:rappel_fin', text: 'Voilà. (Deux personnes applaudissent. Quelqu’un siffle.) Ah merde. J’étais persuadée qu’on était plus nombreux à aimer ce morceau.', options: [end] },
    rate: { enter: 'flag:rappel_rate', text: 'Enlève tes mains de là. Le rond vient de doubler de taille. File chez Pham, au sud-est, avant qu’ils nous passent en gros plan.', options: [end] }
  },
  pp_pham: {
    start: { text: 'Assieds-toi de ce côté. La caméra du coin voit tout sauf mes casseroles.',
      alt: [{ if: 'rappel_bol', text: 'Le bol, je le veux avant la fermeture. Pour les baguettes, j’ai déjà passé ça en pertes.' }],
      options: [
        { label: 'Un bol pour la personne dans le rond rouge. Je paie. (2 cr)', if: actif, action: 'paycr:2', next: 'bol' },
        { label: 'Une ration contre un bol pour le rond rouge ?', if: actif + '&inv:ration>=1', action: 'take:ration', next: 'bol' },
        { label: 'Tu arrives encore à entendre la musique ?', next: 'musique' }, end
      ] },
    musique: { text: 'Quand elle s’arrête, je lève la tête. Quand elle reprend, mon bouillon a débordé.', options: [back, end] },
    pauvre: { text: 'Il me faut deux crédits ou une ration. Sinon, le monsieur au nord de l’écran distribue des bracelets. Demande à lire le dos du formulaire.', options: [back, end] },
    bol: { enter: 'flag:rappel_bol;flag:rappel_fin', text: 'Service ! (Il lève deux doigts vers la caméra. Le rond s’efface.) Les brûlés du dernier rappel ont eu gain de cause.', options: [end] }
  },
  pp_vasseur: {
    start: { text: 'Vous venez pour la location de la place ou pour les gens dessus ? Les tarifs sont au verso.',
      alt: [{ if: 'rappel_signale', text: 'Votre recommandation a été retenue. Vous toucherez une prime si vous nous trouvez encore neuf personnes.' },
        { if: 'rappel_libre', text: 'Vous entendez ce silence ? C’est le bruit que fait mon trimestre.' }],
      options: [
        { label: 'La personne entourée de rouge n’a pas d’implant.', if: actif, next: 'formulaire' },
        { label: 'On vous paie pour les applaudissements ?', next: 'prime' }, end
      ] },
    prime: { text: 'Au nombre de mains. Les soirs de match, je fais placer les cyborgs devant.', options: [back, end] },
    formulaire: { text: 'Un bracelet de participation. Gratuit. Pour le retirer, il faut l’accord du titulaire du contrat. (Il retourne la feuille.) C’est moi.',
      options: [
        { label: 'Donner le nom de Noor et toucher la prime. (+4 cr)', action: 'gaincr:4;flag:rappel_signale;flag:rappel_fin', next: 'signe' },
        { label: 'Replier le formulaire et le lui rendre.', next: 'end' }
      ] },
    signe: { text: 'Merci. (Un agent passe le bracelet à Noor. La caméra s’éloigne.) Vous voyez ? Les gens sont ravis de participer.', options: [end] }
  }
};
