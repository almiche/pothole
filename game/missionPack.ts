type Mission = {
 title:string
 objective:string
 radio:string
 incident:'bus'|'bricks'|'ice'|'ufo'|'vote'
 chase:boolean
}

// Same zero-based order as campaign.ts. The campaign owns the optional stars.
export const missions:Mission[] = [
 {
  title:'Un café pour la route',
  objective:'Patch Lise’s bus lane at Marché',
  radio:'Lise · Deux cafés, deux bosses. Y m’en reste pu un.',
  incident:'bus',chase:false
 },
 {
  title:'Livraison de briques',
  objective:'Dodge the bricks and patch Bagels',
  radio:'Lise · Le camion de la Ville perd ses briques! Une par trou, en plus.',
  incident:'bricks',chase:false
 },
 {
  title:'Les gyrophares',
  objective:'Lose the patrol and tamp at Métro',
  radio:'Rémi · Le gars lance des briques pis c’est moi qu’on suit?',
  incident:'bricks',chase:true
 },
 {
  title:'Sous la brique',
  objective:'Level the truck damage at Dépanneur',
  radio:'Jo · J’ai ramassé une brique. Devine ce qui était collé en dessous? Ma copie rose!',
  incident:'bricks',chase:false
 },
 {
  title:'Le diable à deux roues',
  objective:'Fill the cart crossing at Marché',
  radio:'Sam · Mina tient le frigo, je tiens les œufs. Qui tient le diable?',
  incident:'bus',chase:false
 },
 {
  title:'Le lait en direct',
  objective:'Shake the cops and level Bagels',
  radio:'Mina · Détour a appelé la police. Ça lui prend du monde pour son direct!',
  incident:'bricks',chase:true
 },
 {
  title:'La vitre de la 24',
  objective:'Pack the bus stop patch at Métro',
  radio:'Détour · Rembobine! On voit la facture dans la vitre de l’autobus.',
  incident:'bus',chase:false
 },
 {
  title:'La neige est en retard',
  objective:'Race to fix Sam’s lane at Dépanneur',
  radio:'Sam · J’ai glissé à sept heures. Le premier flocon vient d’arriver.',
  incident:'ice',chase:false
 },
 {
  title:'Du verglas sur commande',
  objective:'Evade patrol and fill the Marché cut',
  radio:'Jo · Le baron du sel a dénoncé ton truck. Fais gaffe, ça glisse!',
  incident:'ice',chase:true
 },
 {
  title:'Le déglaçage de juillet',
  objective:'Level the icy loading zone at Bagels',
  radio:'Mina · Même adresse pour le sel pis le lift. Y loue-tu des skis aussi?',
  incident:'ice',chase:false
 },
 {
  title:'La lumière de trop',
  objective:'Tamp the projector route at Métro',
  radio:'Étienne · Le projecteur est dans sa boîte. Pourquoi ça éclaire encore?',
  incident:'vote',chase:false
 },
 {
  title:'Stationnement en orbite',
  objective:'Fill the UFO crater at Dépanneur',
  radio:'Lise · Tabarnak! Une soucoupe vient de se planter devant le dép!',
  incident:'ufo',chase:false
 },
 {
  title:'Le témoin de l’espace',
  objective:'Lose patrol and smooth Jo’s Marché route',
  radio:'Jo · Le pilote a son reçu. Sème les chars de police, je m’occupe du reste!',
  incident:'vote',chase:true
 },
 {
  title:'Tout le monde embarque',
  objective:'Pack the last patch at Bagels for the vote',
  radio:'Inès · Les voisins sont dans la 24. Ce soir, on leur montre les deux factures!',
  incident:'vote',chase:false
 }
]
