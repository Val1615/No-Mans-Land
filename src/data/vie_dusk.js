// Courtes scènes autonomes, une seule fois par visite et par état du quartier.
// Les habitants gardent les volets clos. Aucun passant sur l’avenue du Service.
export const FOYERS = {
  mara_in: {
    mobile:'bruno', autre:'mara', halte:[2.5,2], vitesse:0.72,
    echanges:{
      avant:['T’as vu ma chaussette ?', 'Elle est sur la pompe.', 'Et l’autre ?', 'Sur ton pied, Bruno.'],
      aide:['Tu crois qu’on va encore les entendre ?', 'Les camions ?', 'Non. Les voisins. Quand ils pourront se parler.'],
      lente:['J’ai eu le temps de faire cuire un œuf.', 'Le seau est plein ?', 'J’aurais pu élever la poule.'],
      marche:['Anselme dit que son seau est vide.', 'Il l’a rempli ce matin.', 'Oui. Il vient de vendre le fond.'],
      clinique:['Vera a renvoyé les deux bouteilles.', 'Pleines ?', 'Vides. Elle a mis les prénoms des suivants dessus.'],
      repare:['Écoute.', 'J’entends rien.', 'Ça fait trois ans que je voulais entendre ça.'],
      vol:['Il allait où, le type avec le bidon ?', 'Au bar.', 'Pour boire de l’eau ?', 'Il y a des chaises, Bruno.'],
      alerte:['Ça cognait dehors. J’ai fermé la porte.', 'Et le verrou ?', 'Je le tiens.']
    }
  },
  bar_in: {
    mobile:'ileana', autre:'hector', halte:[4.5,3.5], vitesse:1.04,
    echanges:{
      avant:['T’as vu passer ma caravane ?', 'J’ai vu passer ton verre trois fois.', 'Lui, au moins, il revient.'],
      nuit:['Tu me réveilles si tu vois des phares ?', 'Si je vois des phares, je te couche.'],
      marche:['Tu me mets un fond d’eau ?', 'Avec ou sans reçu ?', 'Je vais finir par boire sec.'],
      repare:['Tu rinces les verres, maintenant ?', 'Depuis ce matin.', 'Je préférais quand je voyais pas le fond.'],
      vol:['T’as vu le type avec le bidon ?', 'Il a demandé deux verres.', 'Il était tout seul.', 'Il a dit que ça faisait moins triste.'],
      alerte:['Ça venait de la rue ?', 'Oui. Laisse la chaise contre la porte.']
    }
  }
};
export function humeur(s,foyer) {
  const f=s.flags;
  if (f.combat_rodeur_vol && !s.vieEntendue?.[s.location]) return 'vol';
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
