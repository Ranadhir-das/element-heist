// Curated virtual exhibits. Formulae, rather than speculative new compounds,
// are only added when an explicit record exists.
export const extra = {
  Na: ['NaCl', 'NaHCO₃', 'Na₂CO₃', 'Na₂CO₃·10H₂O'],
  Cl: ['NaCl', 'KCl', 'AgCl'],
  Ca: ['CaCO₃', 'CaSO₄·2H₂O'],
  C: ['CaCO₃', 'NaHCO₃', 'CH₄', 'C₆H₁₂O₆'],
  N: ['N₂'],
  H: ['H₂', 'NH₃', 'CH₄'],
  O: ['O₂', 'CO₂', 'CaCO₃'],
  K: ['KCl'],
  Ag: ['AgCl'],
  Si: ['SiO₂'],
  S: ['CaSO₄·2H₂O'],
  Mg: ['MgCl₂'],
  Al: ['Al₂O₃'],
  F: ['CaF₂'],
  Ti: ['TiO₂'],
  Ba: ['BaSO₄'],
  P: ['Ca₃(PO₄)₂'],
  B: ['H₃BO₃'],
  Li: ['Li₂CO₃'],
  Fe: ['Fe₂O₃'],
  Cu: ['CuO'],
  Zn: ['ZnO'],
}
export const cards = {
  NaCl: [
    'Sodium chloride',
    'White ionic solid',
    'Table salt. The formula shows an ion ratio, not a discrete molecule.',
    '1 sodium : 1 chloride',
  ],
  'NaHCO₃': [
    'Sodium hydrogencarbonate',
    'White solid',
    'Baking soda. The hydrogen is part of the hydrogencarbonate ion.',
    'NaHCO₃ → Na⁺ + HCO₃⁻ in water',
  ],
  'Na₂CO₃': [
    'Sodium carbonate',
    'White solid',
    'Used to make glass. A carbonate ion needs two sodium ions.',
    'Na₂CO₃ → 2Na⁺ + CO₃²⁻ in water',
  ],
  'Na₂CO₃·10H₂O': [
    'Washing soda',
    'White crystalline hydrate',
    'The dot separates the salt from waters of crystallisation.',
    '10 water units per formula unit',
  ],
  'CaCO₃': [
    'Calcium carbonate',
    'White solid',
    'Chalk and limestone contain this carbonate.',
    'Ca²⁺ + CO₃²⁻ → CaCO₃↓',
  ],
  'CaSO₄·2H₂O': [
    'Gypsum',
    'Crystalline solid',
    'Used in plasterboard. Each formula unit includes two waters.',
    'Ca : S : O : H = 1 : 1 : 6 : 4',
  ],
  KCl: [
    'Potassium chloride',
    'White solid',
    'A potassium source in fertilisers.',
    'K⁺ and Cl⁻ balance 1:1',
  ],
  AgCl: [
    'Silver chloride',
    'White solid',
    'Light-sensitive precipitate.',
    'Ag⁺ + Cl⁻ → AgCl↓',
  ],
  'CO₂': [
    'Carbon dioxide',
    'Colourless gas',
    'Dissolves in sparkling water. Plants use carbon dioxide during photosynthesis.',
    'CO₂ + H₂O ⇌ H₂CO₃',
  ],
  'H₂O': [
    'Water',
    'Colourless liquid',
    'A polar solvent. At 1 atm pure water freezes near 0°C and boils near 100°C.',
    'H₃O⁺ + OH⁻ → 2H₂O',
  ],
  'O₂': [
    'Molecular oxygen',
    'Colourless gas',
    'Supports aerobic respiration. One molecule contains two oxygen atoms.',
    'O=O • double bond',
  ],
  'H₂': [
    'Molecular hydrogen',
    'Colourless gas',
    'The two atoms share a pair of electrons.',
    'H–H • single bond',
  ],
  'N₂': [
    'Molecular nitrogen',
    'Colourless gas',
    'The major component of air.',
    'N≡N • triple bond',
  ],
  'NH₃': [
    'Ammonia',
    'Colourless gas',
    'A weak base in water. The nitrogen atom has a lone pair.',
    'NH₃ + H₂O ⇌ NH₄⁺ + OH⁻',
  ],
  'CH₄': [
    'Methane',
    'Colourless gas',
    'This tetrahedral molecule is a greenhouse gas.',
    'Carbon forms four bonds',
  ],
  'Ca(OH)₂': [
    'Calcium hydroxide',
    'White solid',
    'Its clear saturated aqueous solution is called limewater.',
    'Ca(OH)₂ + CO₂ → CaCO₃ + H₂O',
  ],
  'C₆H₁₂O₆': [
    'Glucose model',
    'White crystalline solid',
    'An energy source in cells. Fructose has the same molecular formula.',
    'C : H : O = 1 : 2 : 1',
  ],
  'C₁₂H₂₂O₁₁': [
    'Sucrose model',
    'White crystalline solid',
    'An everyday disaccharide. Its molecular formula is shared by some other sugars.',
    '12 C + 22 H + 11 O atoms per molecule',
  ],
  'SiO₂': [
    'Silicon dioxide',
    'Solid',
    'A network solid in quartz.',
    'Si : O = 1 : 2',
  ],
  'MgCl₂': [
    'Magnesium chloride',
    'White solid',
    'An ionic compound.',
    'Mg²⁺ balances two Cl⁻ ions',
  ],
  'Al₂O₃': [
    'Aluminium oxide',
    'Solid',
    'A protective layer forms on aluminium surfaces.',
    '2 Al³⁺ balance 3 O²⁻',
  ],
  'CaF₂': [
    'Calcium fluoride',
    'Solid',
    'Found in fluorite.',
    'Ca²⁺ balances two F⁻ ions',
  ],
  'TiO₂': [
    'Titanium dioxide',
    'White solid',
    'A white pigment used in paints.',
    'Ti : O = 1 : 2',
  ],
  'BaSO₄': [
    'Barium sulfate',
    'White solid',
    'A sparingly soluble sulfate.',
    'Ba²⁺ + SO₄²⁻ → BaSO₄↓',
  ],
  'Ca₃(PO₄)₂': [
    'Calcium phosphate',
    'White solid',
    'The bracket multiplies the entire phosphate group.',
    '3 Ca, 2 P, 8 O',
  ],
  'H₃BO₃': [
    'Boric acid',
    'White crystalline solid',
    'Also written B(OH)₃.',
    '3 H, 1 B, 3 O',
  ],
  'Li₂CO₃': [
    'Lithium carbonate',
    'White solid',
    'Contains a polyatomic carbonate ion.',
    '2 Li⁺ balance CO₃²⁻',
  ],
  'Fe₂O₃': [
    'Iron(III) oxide',
    'Reddish brown solid',
    'Hematite is an iron ore. Rust is more complex than this formula.',
    '2 Fe³⁺ balance 3 O²⁻',
  ],
  CuO: [
    'Copper(II) oxide',
    'Black solid',
    'An oxide with copper in the +2 oxidation state.',
    'Cu : O = 1 : 1',
  ],
  ZnO: [
    'Zinc oxide',
    'White solid',
    'Used in ceramics and pigments.',
    'Zn : O = 1 : 1',
  ],
}
export function profile(t, l) {
  const a = t.items[l]
  if (!a)
    return [
      'Atomic detective • floor ' + l,
      'Number challenge',
      'How many protons in the nuclei of ' + l + ' atoms of ' + t.name + '?',
      'Each atom contains ' + t.atomicNumber + ' protons.',
    ]
  if (l === 0)
    return [
      t.name,
      t.atomicNumber >= 104
        ? 'Research record'
        : t.standardState || 'Element record',
      t.groupBlock + ' • ' + t.atomicNumber + ' protons',
      t.electronicConfiguration || 'No configuration on file',
    ]
  if (cards[a]) return cards[a]
  if (/[⁺⁻]/.test(a))
    return [
      a,
      'Aqueous ion model',
      'A superscript gives the net charge. An ion in solution has surrounding solvent molecules.',
      'Positive = cation • negative = anion',
    ]
  return [
    a,
    'Archive model',
    'Find the symbol ' + t.symbol + ' in this formula.',
    'Element number ' + t.atomicNumber,
  ]
}
