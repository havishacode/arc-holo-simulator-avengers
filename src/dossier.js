/* Dossier copy for the "learn more" panel: the history of each archive entry
   and the working principles behind it. Keyed by model id. */
export const DOSSIERS = {
  shield: {
    kicker: 'Vibranium · 1941 · Strategic Scientific Reserve',
    lead: 'A pressed disc of an alloy that was still an experiment when it was poured.',
    history: [
      'The shield started as a request, not a design: an officer bound for the front wanted something small enough to carry into a room and thick enough to walk back out of. In 1941 the alloy was still a laboratory experiment — a vibranium melt poured in with steel and iron and left to cool in a round ladle.',
      'The batch never fully set, so the disc was pressed from the still-warm plate instead of being machined from a billet. That is why no two early castings weigh exactly the same, and why the finished shield keeps a faint hammered texture under the enamel.',
      'It went to the front, was lost in the ice, was pulled out of the water seventy years later, and has been carried by four different people since. Every owner has added one thing to it — a strap, a mount, a fresh coat of paint — and none of them have changed its shape. The disc is the only part of the design that has never been redesigned.',
    ],
    working: [
      'Vibranium does not stop a hit, it spreads one. Its lattice takes in a vibration and passes it through the plate, shedding it as heat and sound instead of driving it into the arm behind the shield. A hammer blow arrives at the straps a few milliseconds late and much weaker.',
      'The dish does the same job geometrically. A flat plate would take the impact at a single point; a shallow dome sends the impulse sideways along its own surface, so the force is carried tangentially into the rim instead of straight through the middle.',
      'The rim is the only structural ring — the thinnest section with the longest lever — so that is where the alloy is worked hardest. Two leather straps across the forearm are the entire interface: everything the wearer feels through the shield arrives by those bands, and when it is thrown they are the only thing telling the hand where the disc went.',
    ],
    specs: [
      ['Diameter', '1.2 m'],
      ['Mass', '5.4 kg'],
      ['Structure', 'Pressed vibranium-steel alloy'],
      ['Balance', '12 mm forward of strap line'],
      ['First field use', '1943, Alps'],
    ],
  },
  ironman: {
    kicker: 'Stark Armour · Mark L · Nanoparticle shell',
    lead: 'The armour stopped being a vehicle the day the power supply became small enough to wear.',
    history: [
      'The Mark I was built in a cave out of scrapped missile parts: a welded iron shell over a rocket motor, held together with whatever the toolbox had. It could walk, it could take a beating, and it could fly for about ninety seconds. Everything since has been an argument with those ninety seconds.',
      'The real breakthrough was never the armour. It was the power supply: the reactor that kept a captive alive was miniaturised from a room-sized plant into a fist-sized cell, and once the suit no longer had to carry a generator it stopped being a vehicle and became clothing.',
      'The Mark L is the end of that line. The plates are stored as a nanoparticle slurry rather than as sheets of metal. There are no hinges to jam because there are no hinges — the shell is grown around the body in flight and pulled back into the chest housing afterwards. What used to be a workshop is now a reservoir.',
    ],
    working: [
      'An arc reactor is a closed magnetic bottle. Ionised gas is held in a torus by its own field and drawn through a collector, so the reaction never touches the housing. Output is measured in gigajoules per second; the suit spends most of it, and the repulsors take it in bursts.',
      'Nanoparticle armour behaves like a very fast printer. Billions of particles carry a charge and a template; the suit fields shape them into plates, joint by joint, from the boots upward. Damage is repaired the same way, by re-flowing the affected region instead of replacing a panel.',
      'Flight is five points of thrust — two palms, two boot soles and the unibeam — fighting gravity and each other. The suit\'s computer trims each one several hundred times a second. That is why it can hover on one hand, and why flying it badly is a full-body workout (and several broken bones).',
      'The faceplate slides up off the face on a hinge behind the ears, so the jaw stays sealed while the plate is open. The optics are two slit sensors feeding a HUD overlay: the wearer sees the room and the suit\'s reading of the room at the same time.',
    ],
    specs: [
      ['Shell', 'Nanoparticle alloy, field-formed'],
      ['Power', 'Arc reactor, palladium-free'],
      ['Thrust points', '5'],
      ['Service ceiling', '15,000 m'],
      ['First flight', '2008'],
    ],
  },
  spiderman: {
    kicker: 'Suit tech · Web formula 4.2 · Printed shell',
    lead: 'A liquid that becomes a solid on the way out of the nozzle, and is gone by dinner.',
    history: [
      'The first suit was made on a bedroom floor: a red hoodie, a pair of track pants, and a sewing machine borrowed from an aunt. The lenses were the only bought part. Everything that made it work — the web fluid, the shooters, the strength to use them — came later, out of a chemistry set and a lot of broken glassware.',
      'The web formula was the hard problem. It had to be liquid in the cartridge, a solid the moment it left the nozzle, and gone within two hours, or the city would be covered in the stuff by Thursday. The answer was a shear-thinning polymer: still under pressure, solid under tension.',
      'The suit has been rebuilt five times since. The current version is a printed shell over a compression under-layer, with the webbing printed rather than stitched, so the fabric can stretch without the pattern distorting.',
    ],
    working: [
      'One cartridge holds a pressurised polymer solution. A pinch of the palm opens a valve and the fluid is forced through a narrow nozzle; the pressure drop aligns the polymer chains and it sets on contact with air into a fibre that will hold body weight.',
      'The webbing is strong in tension and weak in shear, which is the whole trick: it holds a falling person but tears cleanly when it has to, and it can be split with a fingernail along its own length.',
      'The suit\'s webbing is not decoration. Printed lines on a stretch fabric act as a stiffening grid, so the red sections hold their shape over the chest while the blue panels do the moving. The lenses are tinted polycarbonate over a white mesh: eyes from the street, mirrors from inside.',
      'The shooters sit at the wrist, pointing along the forearm, so a palm-down gesture points them down the street. The cartridge is the only consumable; the housing is a machined block with a spring valve and no electronics at all.',
    ],
    specs: [
      ['Shell', 'Printed stretch mesh over compression layer'],
      ['Web tensile', '120 kg per strand'],
      ['Cartridge', '40 ml, pressurised'],
      ['Dissolve time', '2 hours'],
      ['Lenses', 'Tinted polycarbonate'],
    ],
  },
  batons: {
    kicker: 'Field gear · Widow harness · Twin stun batons',
    lead: 'Training equipment that grew a capacitor, and never changed its balance.',
    history: [
      'The batons started as training equipment: a pair of steel rods used for balance drills long before anyone thought to run current through them. Recruits learned the spin on plain metal, so the weapon had to feel the same once the cells were fitted.',
      'The field version added telescoping sections and a capacitor in each half. It was built to be carried where a rifle could not go and to end a fight without a sound, and it has stayed essentially the same for thirty years — which is the highest compliment field gear gets.',
      'The pair on the harness are matched, not identical: one runs a slightly hotter cell, the other a longer grip, so the off-hand baton can be thrown and the main-hand one kept.',
    ],
    working: [
      'Each baton is two telescoping steel sections locked by a quarter turn at the grip. Extended, the joint sits past the centre of percussion, so a swing puts the load into the shaft instead of into the lock.',
      'A capacitor in the grip dumps its charge between two tungsten contacts at the tip. Tungsten survives the arc without pitting; the arc itself is a few centimetres long, brief, and enough to interrupt a nerve signal without stopping a heart — which is the point.',
      'The cells recharge from the harness rail, which is also the holster: two magnetic clamps hold the batons flat against the belt and release on a wrist flick, never on a fall. The lanyard loop is the last resort — if a baton leaves the hand mid-swing, the loop brings it back.',
    ],
    specs: [
      ['Length', '62 cm extended / 34 cm collapsed'],
      ['Mass', '0.7 kg each'],
      ['Discharge', '50 kV, 50 ms'],
      ['Contacts', 'Tungsten'],
      ['Holster', 'Dual magnetic clamps'],
    ],
  },
};
