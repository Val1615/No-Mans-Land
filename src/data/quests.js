// v9 : quête test « La porte d'acier ». Déroulé et canon : docs/quetes/QUETE_TEST_LABO.md. Les étapes se lisent dans state.flags.
// v12 : suite jusqu'à l'entrée dans Steel-Megalopolis [décision : la quête s'arrête une fois en ville]. « show » = étape visible selon l'état.
export const QUESTS = [{
  id: 'porte', source: 'Le Scellé', end: 'q_steel', title: 'La porte d\'acier',
  visible: s => s.discovered.s_atelier || s.flags.q_start,
  steps: [
    { done: 'q_start', text: 'Demander à Ezequiel (l\'atelier, Le Scellé) qui a tenté la porte' },
    { done: 'q_cric', text: 'Trouver de quoi forcer : le cric d\'Anselme (épicerie, La Pompe)' },
    { done: 'q_signal', text: 'Choisir le moment : Teo (le guet, Le Transit)' },
    { done: 'q_fin', text: 'Forcer la porte d\'acier du Scellé' },
    { done: 'q_steel', text: 'Aller à Steel-Megalopolis : la route des patrouilles, au bout du Transit', show: s => !s.flags.q_steel && !s.flags.steel_refuse && !s.flags.steel_attaque && !s.flags.sol_passage },
    { done: 'sol_passage', text: 'Refoulé à la douane. Sol (la citerne, Les Sables) connaît peut-être un autre chemin', show: s => !s.flags.q_steel && (s.flags.steel_refuse || s.flags.steel_attaque) && !s.flags.sv_jete },
    { done: 'bruno_frere', text: 'Bruno (chez Mara, La Pompe) : demander le nom de son frère', show: s => !s.flags.q_steel && s.flags.sol_passage && !s.flags.sv_jete },
    { done: 'sv_passage', text: 'Trouver Elio dans la Sous-Ville, par la trappe au sud de la douane', show: s => !s.flags.q_steel && (s.flags.bruno_frere || s.flags.sv_jete) },
    { done: 'q_steel', text: 'Remonter à Center-Town par le monte-charge d\'Elio', show: s => !s.flags.q_steel && s.flags.sv_passage },
    { done: 'q_steel', text: 'Arrivé à Steel-Megalopolis.', show: s => !!s.flags.q_steel } ]
}];
export const QUEST_NOTES = { q_battant: 'Ezequiel : seul le bas du battant gauche bouge.', q_menti_anselme: 'Anselme : je lui ai dit que le cric était pour Mara.', q_trahi: 'Teo : je lui ai vendu le secret d\u2019Ezequiel.',
  steel_refuse: 'Douane de Steel : pas d\u2019implant, pas d\u2019entrée.', steel_fui: 'Douane de Steel : un soldat m\u2019a tiré dessus.', steel_capture: 'Douane de Steel : capturé, puis jeté dehors près d\u2019une trappe.', sv_jete: 'Jeté dans la Sous-Ville par les soldats.', sv_mot: 'Sous-Ville : la guetteuse m\u2019a laissé passer. Elio est à la Cuve.', sv_passage: 'Elio me fait remonter par le monte-charge.', bruno_frere: 'Le frère de Bruno s\u2019appelle Elio. Le mot : « quatorze poutres ».' };

// Seuls les objectifs appris sont proposés. Les sauvegardes contenant déjà pompe_aide reprennent ici.
QUESTS.push({
  id: 'pompe', title: 'Le premier seau', source: 'La Pompe', end: 'pompe_fin',
  visible: s => s.flags.pompe_vue || s.flags.pompe_aide,
  steps: [
    { done: 'pompe_aide', text: 'Trouver la maison à la goutte, à l’ouest de la clinique' },
    { done: 'pompe_rustine', text: 'Fouiller les pneus face à la clinique ou voir Anselme à l’épicerie', show: s => !s.flags.pompe_marche },
    { done: 'pompe_marche', text: 'Prendre le manchon d’Anselme', show: s => s.flags.pompe_marche },
    { done: 'pompe_pose', text: 'Essayer la pompe entre l’épicerie et le bar ou rapporter le caoutchouc à Mara', show: s => !s.flags.pompe_marche && !s.flags.pompe_rate },
    { done: 'pompe_pose', text: 'Poser le manchon sur la pompe entre l’épicerie et le bar', show: s => s.flags.pompe_marche },
    { done: 'pompe_pose', text: 'Confier le reste du caoutchouc à Mara', show: s => s.flags.pompe_rate },
    { done: 'pompe_fin', text: 'Faire le point avec Mara, à l’ouest de la clinique' }
  ]
}, {
  id: 'rappel', title: 'À la demande générale', source: 'Noor · Pulse Plaza', end: 'rappel_fin',
  visible: s => s.flags.rappel_debut,
  steps: [
    { done: 'rappel_debut', text: 'Écouter Noor, près de l’escalier sud' },
    { done: 'rappel_pistes', text: 'Questionner Isaure près du Clone', show: s => !s.flags.rappel_fin || s.flags.rappel_pistes },
    { done: 'rappel_fin', text: 'Voir Pham aux nouilles ou Vasseur près de l’écran', show: s => s.flags.rappel_rate && !s.flags.rappel_fin },
    { done: 'rappel_fin', text: 'Essayer la régie avec Isaure, voir Pham ou parler à Vasseur', show: s => !s.flags.rappel_rate && !s.flags.rappel_fin },
    { done: 'rappel_fin', text: 'Le Feed a cessé de suivre Noor', show: s => s.flags.rappel_fin }
  ]
}, {
  id: 'benito', title: 'Une place à table', source: 'Carnet du chauffeur', end: 'benito_prevenu',
  visible: s => s.flags.benito_attente || s.flags.benito_temoignage || s.flags.benito_prevenu,
  steps: [
    { done: 'benito_temoignage', text: 'Recueillir le témoignage de Remedios sur le chauffeur' },
    { done: 'benito_prevenu', text: 'Donner des nouvelles de Benito à Anselme, à La Pompe', show: s => s.flags.benito_temoignage }
  ]
}, {
  id: 'eau', title: 'L’eau du poste', source: 'Sol · Les Sables', end: 'a_fini',
  visible: s => s.flags.a_debut,
  steps: [{ done: 'a_debut', text: 'Charger les bidons de Sol' }, { done:'a_repris', text:'Facultatif · Fouiller la caisse derrière la ruine au sud de La Pompe', show:s=>!!(s.flags.a_piste||s.flags.a_comptoir||s.flags.a_volet)&&!s.flags.a_fini }, { done: 'a_fini', text: 'Livrer l’eau derrière les sacs de sable au bout du Transit' }]
}, {
  id: 'dette', title: 'L’ardoise', source: 'Hector · Le Passage', end: 'b_fini',
  visible: s => s.flags.b_debut,
  steps: [{ done: 'b_regle', text: 'Parler à Ezequiel de son ardoise à l’atelier du Scellé' }, { done: 'b_fini', text: 'Retourner voir Hector au Passage' }]
});
Object.assign(QUEST_NOTES, {
  rappel_debut: 'Noor · Sans implant, impossible de suivre le rythme imposé par le Feed.',
  rappel_pistes: 'Isaure · Pham tient le stand de nouilles au sud-est. Vasseur loue la place au nord-est.',
  rappel_libre: 'Régie · Les spectateurs ont choisi quand applaudir.',
  rappel_rate: 'Isaure · La régie a repéré la tentative.',
  rappel_bol: 'Pham · Les clients qui mangent sont dispensés d’applaudir.',
  rappel_signale: 'Vasseur · J’ai donné le nom de Noor pour quatre crédits.',
  benito_attente: 'Anselme · Il espère encore des nouvelles du chauffeur.',
  benito_temoignage: 'Remedios · Elle a vu Benito repartir à pied vers la douane.',
  benito_prevenu: 'Épicerie · J’ai donné des nouvelles de Benito à Anselme.',
  pompe_vue: 'Avenue · Les traces de seaux vont vers la maison à la goutte.',
  pompe_aide: 'Mara · Le sifflement attire les patrouilles.',
  pompe_marche: 'Anselme · En échange du manchon, je lui ai promis le premier seau de chaque matin.',
  pompe_rate: 'Pompe · La lame a dérapé. Mara peut sauver le joint.',
  pompe_lente: 'Pompe · Le piston est silencieux. Le débit reste faible.',
  pompe_nette: 'Pompe · Le joint tient à plein débit.',
  pompe_clinique: 'Mara · J’ai fait porter ma part à Vera.',
  pompe_soin: 'Vera · Soins reçus en échange de l’eau.',
  pompe_cric: 'Anselme · Il m’a prêté le cric contre le service rendu.',
  a_volet: 'Chez Mara · Bruno a reconnu deux encoches sur le bidon caché derrière la ruine.',
  a_comptoir: 'Le Passage · Ileana et Hector ont parlé d’un bidon marqué dans une caisse derrière la ruine.',
  a_repris: 'La Pompe · La sangle est renouée. Les quatre bidons sont là.',
  ag_entendu: 'Asia-Ground · La porteuse conseille de longer le mur sud de Lower-Town vers l’est.',
  ag_indice: 'Lower-Town · La ruelle rejoint China Lake sans passer devant Ah-Lam.',
  a_garde: 'Le Transit · J’ai gardé le quatrième bidon.',
  b_outils: 'Ezequiel · Il m’a donné ses clés.',
  b_paye_moi: 'Ezequiel · J’ai réglé son ardoise.'
});

export function progress(q, s) {
  const steps = q.steps.filter(st => !st.show || st.show(s));
  const finished = !!s.flags[q.end];
  const current = finished ? null : steps.find(st => !s.flags[st.done]);
  return { steps, finished, current };
}
export function tracked(s) {
  const pinned = QUESTS.find(q => q.id === s.trackedQuest && q.visible(s) && !s.flags[q.end]);
  return pinned || QUESTS.find(q => q.visible(s) && !s.flags[q.end]);
}
