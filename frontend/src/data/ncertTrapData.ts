export interface NcertTrapCard {
  id: string;
  subject: string;
  chapter: string;
  statement: string;
  isTrap: boolean;
  twistedPhrase: string;
  ruleSummary: string;
  tracks: Array<'NEET' | 'JEE' | 'CLASS_11_12' | 'CLASS_9_10'>;
}

export const NCERT_TRAP_BANK: NcertTrapCard[] = [
  // ─── BIOLOGY (NEET / Class 11 & 12) ─────────────────────────────────────
  {
    id: 'trap-bio-1',
    subject: 'Biology',
    chapter: 'Animal Kingdom',
    statement: 'All mammals without exception possess 7 cervical vertebrae in the neck region.',
    isTrap: true,
    twistedPhrase: 'All mammals without exception',
    ruleSummary: 'Two-toed/three-toed sloths (6 or 9) and manatees (6) are classic exceptions to the 7 cervical vertebrae rule.',
    tracks: ['NEET', 'CLASS_11_12'],
  },
  {
    id: 'trap-bio-2',
    subject: 'Biology',
    chapter: 'Biological Classification',
    statement: 'No virus contains both RNA and DNA; genetic material is strictly either DNA or RNA.',
    isTrap: false,
    twistedPhrase: 'either DNA or RNA',
    ruleSummary: 'Exact NCERT Class 11 Ch. 2 line: Viruses have either RNA or DNA as genetic material, never both.',
    tracks: ['NEET', 'CLASS_11_12'],
  },
  {
    id: 'trap-bio-3',
    subject: 'Biology',
    chapter: 'Biotechnology: Principles',
    statement: 'Exonucleases cut DNA at specific internal palindromic recognition sequences, whereas endonucleases remove nucleotides from the ends.',
    isTrap: true,
    twistedPhrase: 'Exonucleases cut DNA at specific internal... endonucleases remove from ends',
    ruleSummary: 'Functions are swapped! Exonucleases remove nucleotides from the ends; restriction endonucleases cut inside at specific sites.',
    tracks: ['NEET', 'CLASS_11_12'],
  },
  {
    id: 'trap-bio-4',
    subject: 'Biology',
    chapter: 'Plant Kingdom',
    statement: 'In gymnosperms, the male and female gametophytes do not have an independent free-living existence.',
    isTrap: false,
    twistedPhrase: 'do not have an independent free-living existence',
    ruleSummary: 'Exact NCERT line: Unlike bryophytes and pteridophytes, gymnosperm gametophytes remain retained within sporangia on sporophytes.',
    tracks: ['NEET', 'CLASS_11_12'],
  },
  {
    id: 'trap-bio-5',
    subject: 'Biology',
    chapter: 'Breathing & Exchange of Gases',
    statement: 'About 70% of CO2 is transported in blood dissolved physically in plasma, while 20-25% binds as carbamino-haemoglobin.',
    isTrap: true,
    twistedPhrase: '70% of CO2... dissolved physically in plasma',
    ruleSummary: 'Nearly 70% of CO2 is transported as bicarbonate ions (HCO3-), while only ~7% travels dissolved in plasma!',
    tracks: ['NEET', 'CLASS_11_12'],
  },
  {
    id: 'trap-bio-6',
    subject: 'Biology',
    chapter: 'Ecosystem',
    statement: 'The pyramid of energy is always upright and can never be inverted in any ecosystem.',
    isTrap: false,
    twistedPhrase: 'always upright and can never be inverted',
    ruleSummary: 'Exact NCERT rule: Because energy is lost as heat at every trophic transfer, pyramid of energy is strictly upright.',
    tracks: ['NEET', 'CLASS_11_12'],
  },
  {
    id: 'trap-bio-7',
    subject: 'Biology',
    chapter: 'Body Fluids & Circulation',
    statement: 'Human heart is myogenic, except during sympathetic stress when external vagus impulses originate each beat.',
    isTrap: true,
    twistedPhrase: 'except during sympathetic stress... originate each beat',
    ruleSummary: 'Normal beat ALWAYS originates auto-excitably from the SA node (myogenic); autonomic nerves only modulate rate, never originate the beat.',
    tracks: ['NEET', 'CLASS_11_12'],
  },

  // ─── CHEMISTRY (NEET / JEE / Class 11 & 12) ─────────────────────────────
  {
    id: 'trap-chem-1',
    subject: 'Chemistry',
    chapter: 'Classification of Elements',
    statement: 'Fluorine has a less negative electron gain enthalpy than Chlorine despite being more electronegative.',
    isTrap: false,
    twistedPhrase: 'less negative electron gain enthalpy than Chlorine',
    ruleSummary: 'Exact NCERT exception: Small 2p orbital size of F causes inter-electronic repulsion, making ΔegH of Cl (-349 kJ/mol) more negative than F (-328).',
    tracks: ['NEET', 'JEE', 'CLASS_11_12'],
  },
  {
    id: 'trap-chem-2',
    subject: 'Chemistry',
    chapter: 'The p-Block Elements',
    statement: 'Orthophosphorous acid (H3PO3) and hypophosphorous acid (H3PO2) are both tribasic reducing acids because each has three H atoms.',
    isTrap: true,
    twistedPhrase: 'both tribasic reducing acids',
    ruleSummary: 'Basicity depends only on -OH groups! H3PO3 is dibasic (2 P-OH, 1 P-H) and H3PO2 is monobasic (1 P-OH, 2 P-H). Only H3PO4 is tribasic.',
    tracks: ['NEET', 'JEE', 'CLASS_11_12'],
  },
  {
    id: 'trap-chem-3',
    subject: 'Chemistry',
    chapter: 'Chemical Bonding',
    statement: 'Among HX (HF, HCl, HBr, HI), HF has the lowest boiling point due to smallest molecular mass.',
    isTrap: true,
    twistedPhrase: 'HF has the lowest boiling point',
    ruleSummary: 'Intermolecular H-bonding gives HF the HIGHEST boiling point (HF > HI > HBr > HCl); HCl is the lowest!',
    tracks: ['NEET', 'JEE', 'CLASS_11_12'],
  },
  {
    id: 'trap-chem-4',
    subject: 'Chemistry',
    chapter: 'Electrochemistry',
    statement: 'With dilution, molar conductivity (Λm) of both strong and weak electrolytes increases, whereas conductivity (κ) decreases.',
    isTrap: false,
    twistedPhrase: 'molar conductivity increases... conductivity decreases',
    ruleSummary: 'Exact NCERT distinction: Number of ions per unit volume drops on dilution so κ falls, while total volume V rises more sharply so Λm increases.',
    tracks: ['NEET', 'JEE', 'CLASS_11_12'],
  },
  {
    id: 'trap-chem-5',
    subject: 'Chemistry',
    chapter: 'The d- & f-Block Elements',
    statement: 'Cu+ ions are stable in aqueous solution because hydration energy of Cu+ exceeds that of Cu2+.',
    isTrap: true,
    twistedPhrase: 'Cu+ ions are stable in aqueous solution',
    ruleSummary: 'Cu2+ has much higher negative hydration enthalpy than Cu+, compensating for IE2 — hence Cu+(aq) undergoes disproportionation (2Cu+ → Cu2+ + Cu).',
    tracks: ['NEET', 'JEE', 'CLASS_11_12'],
  },
  {
    id: 'trap-chem-6',
    subject: 'Chemistry',
    chapter: 'Chemical Kinetics',
    statement: 'The molecularity of a complex reaction is always fractional or equal to its slowest step.',
    isTrap: true,
    twistedPhrase: 'molecularity of a complex reaction is always fractional',
    ruleSummary: 'Molecularity applies ONLY to elementary reactions (whole number 1, 2, or 3) and can never be zero or fractional; complex reactions have order, not overall molecularity.',
    tracks: ['NEET', 'JEE', 'CLASS_11_12'],
  },

  // ─── PHYSICS (NEET / JEE / Class 11 & 12) ───────────────────────────────
  {
    id: 'trap-phy-1',
    subject: 'Physics',
    chapter: 'Electrostatic Potential & Charges',
    statement: 'In Gauss Law ∮ E·dA = q_enc / ε0, electric flux depends only on enclosed charge, whereas field E on the surface depends on all charges (inside and outside).',
    isTrap: false,
    twistedPhrase: 'flux depends only on enclosed charge, E depends on all charges',
    ruleSummary: 'Exact NCERT textbook subtle point! External charges contribute zero net flux through a closed surface, yet still change E at individual points.',
    tracks: ['NEET', 'JEE', 'CLASS_11_12'],
  },
  {
    id: 'trap-phy-2',
    subject: 'Physics',
    chapter: 'Gravitation',
    statement: 'Escape velocity from Earth surface depends on the angle of projection and the mass of the projected satellite.',
    isTrap: true,
    twistedPhrase: 'depends on the angle of projection and the mass',
    ruleSummary: 'Escape speed ve = sqrt(2GM/R) is strictly independent of BOTH body mass m and launch angle (ignoring air drag)!',
    tracks: ['NEET', 'JEE', 'CLASS_11_12'],
  },
  {
    id: 'trap-phy-3',
    subject: 'Physics',
    chapter: 'Moving Charges & Magnetism',
    statement: 'Work done by a purely magnetic Lorentz force F = q(v × B) on a moving charge is always zero.',
    isTrap: false,
    twistedPhrase: 'Work done... is always zero',
    ruleSummary: 'Since magnetic force q(v × B) is always perpendicular to velocity v, power P = F·v = 0, so speed and kinetic energy stay constant.',
    tracks: ['NEET', 'JEE', 'CLASS_11_12'],
  },
  {
    id: 'trap-phy-4',
    subject: 'Physics',
    chapter: 'Laws of Motion',
    statement: 'Action and reaction forces in Newton Third Law always act on the same body and cancel each other out.',
    isTrap: true,
    twistedPhrase: 'always act on the same body and cancel',
    ruleSummary: 'Action and reaction act on TWO DIFFERENT interacting bodies — therefore they NEVER cancel each other in free-body equilibrium!',
    tracks: ['NEET', 'JEE', 'CLASS_11_12', 'CLASS_9_10'],
  },

  // ─── CLASS 9 & 10 NCERT SCIENCE TRAPS ───────────────────────────────────
  {
    id: 'trap-sci-1',
    subject: 'Science',
    chapter: 'Metals & Non-Metals',
    statement: 'All metal oxides are purely basic in nature and never react with bases like NaOH.',
    isTrap: true,
    twistedPhrase: 'never react with bases like NaOH',
    ruleSummary: 'Amphoteric oxides (Al2O3, ZnO) react with BOTH acids AND bases to form salt and water!',
    tracks: ['CLASS_9_10'],
  },
  {
    id: 'trap-sci-2',
    subject: 'Science',
    chapter: 'Life Processes',
    statement: 'Arteries always carry oxygenated blood, whereas veins always carry deoxygenated blood.',
    isTrap: true,
    twistedPhrase: 'always carry oxygenated... always carry deoxygenated',
    ruleSummary: 'Pulmonary ARTERY carries deoxygenated blood from right ventricle to lungs; pulmonary VEIN carries oxygenated blood back to left atrium!',
    tracks: ['CLASS_9_10', 'NEET'],
  },
  {
    id: 'trap-sci-3',
    subject: 'Science',
    chapter: 'Acids, Bases & Salts',
    statement: 'Plaster of Paris is chemically calcium sulphate hemihydrate (CaSO4 · 1/2 H2O) obtained by heating gypsum at 373 K.',
    isTrap: false,
    twistedPhrase: 'calcium sulphate hemihydrate... at 373 K',
    ruleSummary: 'Exact NCERT Class 10 line! Above 373 K, gypsum loses all water to form dead burnt plaster (anhydrous CaSO4).',
    tracks: ['CLASS_9_10'],
  },
  {
    id: 'trap-sci-4',
    subject: 'Science',
    chapter: 'Light - Reflection & Refraction',
    statement: 'A concave mirror always forms a real and inverted image regardless of object position.',
    isTrap: true,
    twistedPhrase: 'always forms a real and inverted image',
    ruleSummary: 'When the object is placed between Pole (P) and Focus (F), a concave mirror forms a VIRTUAL, ERECT, and magnified image!',
    tracks: ['CLASS_9_10'],
  },
];

export function resolveTrapTrackKey(examGoal: string): 'NEET' | 'JEE' | 'CLASS_11_12' | 'CLASS_9_10' {
  const g = (examGoal || '').toLowerCase();
  if (g.includes('neet')) return 'NEET';
  if (g.includes('jee')) return 'JEE';
  if (g.includes('11') || g.includes('12')) return 'CLASS_11_12';
  return 'CLASS_9_10';
}

export function getNcertTrapsForTrack(examGoal: string, subjectFilter?: string): NcertTrapCard[] {
  const trackKey = resolveTrapTrackKey(examGoal);
  const trackPool = NCERT_TRAP_BANK.filter((c) => c.tracks.includes(trackKey));
  const pool = trackPool.length > 0 ? trackPool : NCERT_TRAP_BANK;

  if (!subjectFilter || subjectFilter.toLowerCase() === 'all') {
    return pool;
  }
  const s = subjectFilter.toLowerCase();
  const matched = pool.filter((c) => {
    const cs = c.subject.toLowerCase();
    if (s.includes('bot') || s.includes('zoo') || s.includes('bio')) return cs === 'biology';
    if (s.includes('phy')) return cs === 'physics';
    if (s.includes('chem')) return cs === 'chemistry';
    if (s.includes('sci')) return cs === 'science' || trackKey !== 'CLASS_9_10';
    return cs.includes(s);
  });
  return matched.length >= 3 ? matched : pool;
}

export function pickTrapDeck(examGoal: string, subjectFilter?: string, size = 5): NcertTrapCard[] {
  const pool = [...getNcertTrapsForTrack(examGoal, subjectFilter)];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(size, pool.length));
}
