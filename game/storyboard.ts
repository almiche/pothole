// Each panel is framed for one spoken beat. The two lines are displayed together.
export type Shot = 'bus'|'cup'|'crew'|'truck'|'rémi'|'inès'|'impact'|'phone'|'ice'|'fall'|'landing'|'slip'|'double'|'clear'
export type Beat = [Shot,string,string,string]
export const chapters: [Beat,Beat,Beat][] = [
 [
  ['bus','Lise','Six heures. Première run.','Six a.m. First trip of the day.'],
  ['cup','Lise','Mon café vient de payer son passage.','My coffee just paid its own fare.'],
  ['crew','Rémi','Garde-moi le change. On arrive.','Save me the change. We’re on our way.']
 ],[
  ['truck','Rémi','Même rue. Nouveau trou.','Same street. Brand new hole.'],
  ['slip','Inès','Réparé à deux heures quatorze?','Fixed at 2:14 a.m.?'],
  ['inès','Inès','Lise a appelé à quatre heures.','Lise called at four.']
 ],[
  ['impact','Lise','Le contremaître est revenu.','The foreman’s back.'],
  ['slip','Lise','Y étampe avant même de creuser!','He stamps it done before they even dig!'],
  ['rémi','Rémi','Agrandis la signature, Inès.','Zoom in on that signature, Inès.']
 ],[
  ['inès','Inès','Jo, t’as fait deux shifts hier?','Jo, did you work two shifts yesterday?'],
  ['double','Jo','Une rose. Une jaune. Deux chèques.','One pink. One yellow. Two cheques.'],
  ['truck','Jo','Pis moi, j’étais en congé.','And I had the day off.']
 ],[
  ['impact','Sam','On avait un diable pour deux.','We shared one hand truck.'],
  ['phone','Mina','C’est qui, lui, qui filme?','Who’s that guy filming us?'],
  ['crew','Rémi','Détour. Le roi du ralenti.','Detour. King of slow motion.']
 ],[
  ['phone','Détour','Souris, Montréal!','Smile, Montréal!'],
  ['cup','Mina','Chaque dégât, ça lui rapporte.','He gets paid for every spill.'],
  ['inès','Inès','Fais rouler la bande au complet.','Roll the whole tape.']
 ],[
  ['phone','Détour','Bon. V’là le bout que j’ai coupé.','Okay. Here’s the part I cut.'],
  ['clear','Inès','Pause! Dans la vitre, à gauche.','Freeze! In the window on the left.'],
  ['slip','Inès','Un flocon? En juillet?','A snowflake? In July?']
 ],[
  ['ice','Sam','Ça glissait déjà hier soir.','It was already slick last night.'],
  ['truck','Rémi','Pis la neige vient de commencer.','And it only just started snowing.'],
  ['inès','Inès','Qui a passé la commande?','Who ordered this weather?']
 ],[
  ['slip','Jo','Le baron du sel a son horaire.','The Salt Baron has his schedule.'],
  ['ice','Jo','Du verglas demain, pile à huit.','Freezing rain tomorrow at eight sharp.'],
  ['rémi','Rémi','Y peint ça au rouleau, son hiver?','Does he paint winter on with a roller?']
 ],[
  ['double','Mina','Le sel pis le lift. Même adresse.','The salt and the lift. Same address.'],
  ['truck','Inès','Même propriétaire aussi.','Same owner, too.'],
  ['crew','Rémi','Le patenteux. Ben voyons donc.','The Fixer. You’ve gotta be kidding.']
 ],[
  ['truck','Étienne','J’ai débranché le projecteur.','I unplugged the projector.'],
  ['inès','Inès','C’est quoi la lumière, d’abord?','Then what’s that light?'],
  ['fall','Étienne','Recule le truck!','Back up the truck!']
 ],[
  ['fall','Lise','Ça, c’est pas le vingt-quatre.','That’s definitely not the 24.'],
  ['landing','Pilote','C’est-tu gratuit le dimanche?','Is parking free on Sundays?'],
  ['slip','Inès','Son cratère est déjà facturé!','They’ve already billed us for the crater!']
 ],[
  ['landing','Pilote','J’ai gardé mon reçu.','I kept my receipt.'],
  ['double','Jo','Le cadran de l’hôtel le confirme.','The hotel clock backs him up.'],
  ['inès','Inès','Jo vient de signer. On y va.','Jo just signed. Let’s go.']
 ],[
  ['phone','Inès','Ce soir, pas de toune.','No opening song tonight.'],
  ['double','Inès','On projette les deux factures.','We’re projecting both bills.'],
  ['rémi','Rémi','Pis nos notes. Même les poches.','And our grades. Even the bad ones.']
 ],[
  ['double','Jo','Vote suspendu. Ils ont tout vu.','Vote suspended. They saw everything.'],
  ['clear','Lise','Regarde donc ça, Rémi.','Would you look at that, Rémi.'],
  ['bus','Lise','Mon café est encore dans sa tasse.','My coffee’s still in the cup.']
 ]
]
