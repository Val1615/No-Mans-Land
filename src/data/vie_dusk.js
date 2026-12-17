// Courtes scènes autonomes, une seule fois par visite et par état du quartier.
// Les habitants gardent les volets clos. Aucun passant sur l’avenue du Service.
export const FOYERS = {
  steel_asia: {
    mobile:'ag_livreur', autre:'ag_porteur', halte:[24,31], vitesse:1.55,
    approche:7, sortie:[9.5,2], signal:'ag_entendu',
    echanges:{detour:['Tu me tamponnes le reçu ?', 'Va demander ça à Ah-Lam.', 'La dernière fois, il a gardé le tampon.', 'File au nord. À Lower-Town, longe le mur vers l’est. La ruelle est gratuite.']}
  },
  mara_in: {
    mobile:'bruno', signal:'a_volet', autre:'mara', halte:[2.5,2], vitesse:0.72,
    echanges:{
      avant:['T’as vu ma chaussette ?', 'Elle est sur la pompe.', 'Et l’autre ?', 'Sur ton pied, Bruno.'],
      aide:['Tu crois qu’on va encore les entendre ?', 'Les camions ?', 'Non. Les voisins. Quand ils pourront se parler.'],
      lente:['J’ai eu le temps de faire cuire un œuf.', 'Le seau est plein ?', 'J’aurais pu élever la poule.'],
      marche:['Anselme dit que son seau est vide.', 'Il l’a rempli ce matin.', 'Oui. Il vient de vendre le fond.'],
      clinique:['Vera a renvoyé les deux bouteilles.', 'Pleines ?', 'Vides. Elle a mis les prénoms des suivants dessus.'],
      repare:['Écoute.', 'J’entends rien.', 'Ça fait trois ans que je voulais entendre ça.'],
      vol:['Mara, quelqu’un a caché un bidon.', 'Tu as ouvert le volet ?', 'À peine. J’ai vu deux encoches sous le bouchon.', 'Laisse ce bidon dans la caisse derrière la ruine. Referme. Doucement.'],
      alerte:['Ça cognait dehors. J’ai fermé la porte.', 'Et le verrou ?', 'Je le tiens.']
    }
  },
  bar_in: {
    mobile:'ileana', signal:'a_comptoir', autre:'hector', halte:[4.5,3.5], vitesse:1.04,
    echanges:{
      avant:['T’as vu passer ma caravane ?', 'J’ai vu passer ton verre trois fois.', 'Lui, au moins, il revient.'],
      nuit:['Tu me réveilles si tu vois des phares ?', 'Si je vois des phares, je te couche.'],
      marche:['Tu me mets un fond d’eau ?', 'Avec ou sans reçu ?', 'Je vais finir par boire sec.'],
      repare:['Tu rinces les verres, maintenant ?', 'Depuis ce matin.', 'Je préférais quand je voyais pas le fond.'],
      clinique:['Garde deux verres propres.', 'Pour qui ?', 'Vera. Elle rapporte les bouteilles.'],
      vol:['Trois dollars pour un bidon plein ?', 'J’ai remis mes sous dans la boîte.', 'T’as reconnu les deux encoches ?', 'Celles de Sol. Il a laissé le bidon dans la caisse derrière la ruine.'],
      alerte:['Ça venait de la rue ?', 'Oui. Laisse la chaise contre la porte.']
    }
  }
};
export function humeur(s,foyer) {
  const f=s.flags;
  if (foyer.sortie) return 'detour';
  if (f.combat_rodeur_vol && !f.a_fini && !f.a_repris && !s.vieEntendue?.[s.location]) return 'vol';
  if (f.combat_rodeur_defaite || f.combat_rodeur_victoire || f.combat_rodeur_fuite || f.combat_rodeur_reddition) {
    if (!s.vieEntendue?.[s.location]) return 'alerte';
  }
  if (f.pompe_pose) {
    if (f.pompe_marche) return 'marche';
    if (f.pompe_clinique && foyer.echanges.clinique) return 'clinique';
    if (f.pompe_lente && foyer.echanges.lente) return 'lente';
    return 'repare';
  }
  if (f.pompe_aide && foyer.echanges.aide) return 'aide';
  const h=(s.heures??8)%24;
  return (h>=20||h<6) && foyer.echanges.nuit?'nuit':'avant';
}
