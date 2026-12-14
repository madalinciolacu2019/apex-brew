/**
 * STEM Solver: Math, Chemistry, and Physics Engine
 * Evaluates mathematical expressions, periodic table queries, chemical formulas,
 * and physical laws/constants with precision.
 */
import { masterMathSolver } from './mathMaster';

// ── 1. MATHEMATICAL SOLVER & FORMULAS ──
export function solveMath(query: string): string | null {
  const masterAns = masterMathSolver(query);
  if (masterAns) return masterAns;

  const q = query.trim().toLowerCase();

  // Percentage: "what is 15% of 80" or "15% of 80"
  const pctMatch = q.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const pct = parseFloat(pctMatch[1]);
    const total = parseFloat(pctMatch[2]);
    const res = (pct / 100) * total;
    return `${pct}% of ${total} is ${Number(res.toFixed(4))}.`;
  }

  // Square root: "sqrt of 144", "square root of 256", "sqrt(16)"
  const sqrtMatch = q.match(/(?:sqrt|square\s+root)\s*(?:of|\()?\s*(\d+(?:\.\d+)?)\)?/i);
  if (sqrtMatch) {
    const val = parseFloat(sqrtMatch[1]);
    const res = Math.sqrt(val);
    return `The square root of ${val} is ${Number(res.toFixed(4))}.`;
  }

  // Factorial: "5!" or "factorial of 6"
  const factMatch = q.match(/(?:factorial\s+of\s+(\d+)|(\d+)\s*!)/i);
  if (factMatch) {
    const n = parseInt(factMatch[1] || factMatch[2], 10);
    if (n < 0) return 'Factorial is not defined for negative numbers.';
    if (n > 100) return 'Value exceeds computable range.';
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return `${n}! = ${res}.`;
  }

  // Powers: "2^8", "2 to the power of 8", "5 squared", "3 cubed"
  const powMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:\^|\*\*|\s*to\s*the\s*power\s*of\s*)\s*(\d+(?:\.\d+)?)/i);
  if (powMatch) {
    const base = parseFloat(powMatch[1]);
    const exp = parseFloat(powMatch[2]);
    const res = Math.pow(base, exp);
    return `${base}^${exp} = ${Number(res.toFixed(4))}.`;
  }
  const sqMatch = q.match(/(\d+(?:\.\d+)?)\s*squared/i);
  if (sqMatch) {
    const base = parseFloat(sqMatch[1]);
    return `${base} squared is ${Number(Math.pow(base, 2).toFixed(4))}.`;
  }
  const cubeMatch = q.match(/(\d+(?:\.\d+)?)\s*cubed/i);
  if (cubeMatch) {
    const base = parseFloat(cubeMatch[1]);
    return `${base} cubed is ${Number(Math.pow(base, 3).toFixed(4))}.`;
  }

  // Trigonometry: "sin(30)", "cos(0)", "tan(45)"
  const trigMatch = q.match(/(sin|cos|tan)\s*\(\s*(\d+(?:\.\d+)?)\s*(?:deg|degrees)?\s*\)/i);
  if (trigMatch) {
    const fn = trigMatch[1].toLowerCase();
    const deg = parseFloat(trigMatch[2]);
    const rad = (deg * Math.PI) / 180;
    let res = 0;
    if (fn === 'sin') res = Math.sin(rad);
    if (fn === 'cos') res = Math.cos(rad);
    if (fn === 'tan') res = Math.tan(rad);
    return `${fn}(${deg}°) = ${Number(res.toFixed(4))}.`;
  }

  // Linear equation solver: "solve 2x + 10 = 30" or "2x + 5 = 15"
  const eqMatch = q.match(/(?:solve\s*(?:for\s*x\s*:?)?)?\s*(-?\d*(?:\.\d+)?)\s*x\s*([+-]\s*\d+(?:\.\d+)?)\s*=\s*(-?\d+(?:\.\d+)?)/i);
  if (eqMatch) {
    let aStr = eqMatch[1].replace(/\s+/g, '');
    let a = aStr === '' || aStr === '+' ? 1 : aStr === '-' ? -1 : parseFloat(aStr);
    let b = parseFloat(eqMatch[2].replace(/\s+/g, ''));
    let c = parseFloat(eqMatch[3].replace(/\s+/g, ''));
    if (a !== 0) {
      const x = (c - b) / a;
      return `For ${eqMatch[1] || ''}x ${eqMatch[2]} = ${c}, x = ${Number(x.toFixed(4))}.`;
    }
  }

  // Area of circle: "area of circle radius 5"
  const circleMatch = q.match(/area\s+of\s+(?:a\s+)?circle\s+(?:with\s+)?(?:radius|r)\s*(?:of|=)?\s*(\d+(?:\.\d+)?)/i);
  if (circleMatch) {
    const r = parseFloat(circleMatch[1]);
    const area = Math.PI * r * r;
    return `The area of a circle with radius ${r} is πr² = ${Number(area.toFixed(4))}.`;
  }

  // Pythagorean Theorem / Hypotenuse: "hypotenuse of 3 and 4"
  const pythMatch = q.match(/(?:hypotenuse|pythagorean)\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*(?:and|,)\s*(\d+(?:\.\d+)?)/i);
  if (pythMatch) {
    const a = parseFloat(pythMatch[1]);
    const b = parseFloat(pythMatch[2]);
    const c = Math.sqrt(a * a + b * b);
    return `By the Pythagorean theorem (c = √(a² + b²)), with legs ${a} and ${b}, the hypotenuse c = ${Number(c.toFixed(4))}.`;
  }

  // Standard Arithmetic Expression
  let expr = q.replace(/times|multiplied by/gi, '*')
              .replace(/divided by/gi, '/')
              .replace(/plus/gi, '+')
              .replace(/minus/gi, '-')
              .replace(/\b(?:and|so|now|also|please|can you|could you|tell me|what(?:'s|\s+is|\s+are)|how much(?:'s|\s+is|\s+are)|calculate|solve|evaluate)\b/gi, '')
              .replace(/[=?!]/gi, '')
              .trim();

  if (/^[\d\s\+\-\*\/\.\(\)%]+$/.test(expr) && /[\+\-\*\/%]/.test(expr)) {
    try {
      const sanitized = expr.replace(/%/g, '/100');
      const result = Function(`"use strict"; return (${sanitized})`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        return `${expr} = ${Number(result.toFixed(4))}.`;
      }
    } catch {
      return null;
    }
  }

  // Famous Math Theorems
  if (q.includes('pythagorean theorem')) {
    return 'The Pythagorean theorem states that in a right-angled triangle, the square of the hypotenuse is equal to the sum of the squares of the other two sides: a² + b² = c².';
  }
  if (q.includes('quadratic formula')) {
    return 'The quadratic formula for ax² + bx + c = 0 is: x = (-b ± √(b² - 4ac)) / (2a). The term b² - 4ac is the discriminant.';
  }
  if (q.includes("euler's identity") || q.includes('eulers identity')) {
    return "Euler's identity is e^(iπ) + 1 = 0, connecting the five fundamental mathematical constants: e, i, π, 1, and 0.";
  }

  return null;
}

// ── 2. CHEMISTRY SOLVER & PERIODIC TABLE ──
interface ChemicalElement {
  name: string;
  symbol: string;
  number: number;
  mass: number;
  category: string;
}

const PERIODIC_TABLE: ChemicalElement[] = [
  { name: 'Hydrogen', symbol: 'H', number: 1, mass: 1.008, category: 'Reactive Nonmetal' },
  { name: 'Helium', symbol: 'He', number: 2, mass: 4.0026, category: 'Noble Gas' },
  { name: 'Lithium', symbol: 'Li', number: 3, mass: 6.94, category: 'Alkali Metal' },
  { name: 'Beryllium', symbol: 'Be', number: 4, mass: 9.0122, category: 'Alkaline Earth Metal' },
  { name: 'Boron', symbol: 'B', number: 5, mass: 10.81, category: 'Metalloid' },
  { name: 'Carbon', symbol: 'C', number: 6, mass: 12.011, category: 'Reactive Nonmetal' },
  { name: 'Nitrogen', symbol: 'N', number: 7, mass: 14.007, category: 'Reactive Nonmetal' },
  { name: 'Oxygen', symbol: 'O', number: 8, mass: 15.999, category: 'Reactive Nonmetal' },
  { name: 'Fluorine', symbol: 'F', number: 9, mass: 18.998, category: 'Halogen' },
  { name: 'Neon', symbol: 'Ne', number: 10, mass: 20.180, category: 'Noble Gas' },
  { name: 'Sodium', symbol: 'Na', number: 11, mass: 22.990, category: 'Alkali Metal' },
  { name: 'Magnesium', symbol: 'Mg', number: 12, mass: 24.305, category: 'Alkaline Earth Metal' },
  { name: 'Aluminium', symbol: 'Al', number: 13, mass: 26.982, category: 'Post-transition Metal' },
  { name: 'Silicon', symbol: 'Si', number: 14, mass: 28.085, category: 'Metalloid' },
  { name: 'Phosphorus', symbol: 'P', number: 15, mass: 30.974, category: 'Reactive Nonmetal' },
  { name: 'Sulfur', symbol: 'S', number: 16, mass: 32.06, category: 'Reactive Nonmetal' },
  { name: 'Chlorine', symbol: 'Cl', number: 17, mass: 35.45, category: 'Halogen' },
  { name: 'Argon', symbol: 'Ar', number: 18, mass: 39.948, category: 'Noble Gas' },
  { name: 'Potassium', symbol: 'K', number: 19, mass: 39.098, category: 'Alkali Metal' },
  { name: 'Calcium', symbol: 'Ca', number: 20, mass: 40.078, category: 'Alkaline Earth Metal' },
  { name: 'Scandium', symbol: 'Sc', number: 21, mass: 44.956, category: 'Transition Metal' },
  { name: 'Titanium', symbol: 'Ti', number: 22, mass: 47.867, category: 'Transition Metal' },
  { name: 'Vanadium', symbol: 'V', number: 23, mass: 50.942, category: 'Transition Metal' },
  { name: 'Chromium', symbol: 'Cr', number: 24, mass: 51.996, category: 'Transition Metal' },
  { name: 'Manganese', symbol: 'Mn', number: 25, mass: 54.938, category: 'Transition Metal' },
  { name: 'Iron', symbol: 'Fe', number: 26, mass: 55.845, category: 'Transition Metal' },
  { name: 'Cobalt', symbol: 'Co', number: 27, mass: 58.933, category: 'Transition Metal' },
  { name: 'Nickel', symbol: 'Ni', number: 28, mass: 58.693, category: 'Transition Metal' },
  { name: 'Copper', symbol: 'Cu', number: 29, mass: 63.546, category: 'Transition Metal' },
  { name: 'Zinc', symbol: 'Zn', number: 30, mass: 65.38, category: 'Transition Metal' },
  { name: 'Silver', symbol: 'Ag', number: 47, mass: 107.87, category: 'Transition Metal' },
  { name: 'Tin', symbol: 'Sn', number: 50, mass: 118.71, category: 'Post-transition Metal' },
  { name: 'Gold', symbol: 'Au', number: 79, mass: 196.97, category: 'Transition Metal' },
  { name: 'Mercury', symbol: 'Hg', number: 80, mass: 200.59, category: 'Transition Metal' },
  { name: 'Lead', symbol: 'Pb', number: 82, mass: 207.2, category: 'Post-transition Metal' },
  { name: 'Uranium', symbol: 'U', number: 92, mass: 238.03, category: 'Actinide' },
  { name: 'Plutonium', symbol: 'Pu', number: 94, mass: 244, category: 'Actinide' },
];

export function solveChemistry(query: string): string | null {
  const q = query.trim().toLowerCase();

  // Element Lookup by Name: "atomic number of gold", "symbol for potassium", "mass of carbon"
  for (const el of PERIODIC_TABLE) {
    const elName = el.name.toLowerCase();
    if (new RegExp(`\\b${elName}\\b`, 'i').test(q)) {
      if (q.includes('atomic number')) {
        return `The atomic number of ${el.name} (${el.symbol}) is ${el.number}. It has ${el.number} protons in its nucleus.`;
      }
      if (q.includes('symbol')) {
        return `The chemical symbol for ${el.name} is ${el.symbol} (Atomic number ${el.number}).`;
      }
      if (q.includes('atomic mass') || q.includes('mass of') || q.includes('weight of')) {
        return `The atomic mass of ${el.name} (${el.symbol}) is approximately ${el.mass} u (atomic mass units).`;
      }
      if (q.includes('element') || q.includes('periodic table') || new RegExp(`^what\\s+is\\s+${elName}\\??$`, 'i').test(q)) {
        return `${el.name} (symbol ${el.symbol}) is element ${el.number} on the periodic table with an atomic mass of ${el.mass} u. It is classified as a ${el.category}.`;
      }
    }
  }

  // Element Lookup by Symbol: "what is Fe on the periodic table", "element Au", "symbol Na"
  const symbolMatch = q.match(/(?:chemical\s+element|element|chemical\s+symbol|symbol)\s+([a-z]{1,2})\b/i) ||
                      q.match(/what\s+is\s+([a-z]{1,2})\s+(?:on\s+the\s+periodic\s+table|in\s+chemistry)\b/i);
  if (symbolMatch) {
    const sym = symbolMatch[1].toUpperCase();
    const el = PERIODIC_TABLE.find(e => e.symbol.toUpperCase() === sym);
    if (el) {
      return `The symbol ${el.symbol} represents ${el.name} (Atomic number ${el.number}, Atomic mass ${el.mass} u, ${el.category}).`;
    }
  }

  // Common Chemical Formulas
  const formulas: Record<string, string> = {
    water: 'The chemical formula for water is H2O (two hydrogen atoms bonded to one oxygen atom via polar covalent bonds).',
    'carbon dioxide': 'The chemical formula for carbon dioxide is CO2 (one carbon atom double-bonded to two oxygen atoms).',
    'carbon monoxide': 'The chemical formula for carbon monoxide is CO (a triple bond between carbon and oxygen).',
    salt: 'Common table salt is sodium chloride, chemical formula NaCl (an ionic lattice of Na⁺ and Cl⁻ ions).',
    'table salt': 'Common table salt is sodium chloride (NaCl).',
    glucose: 'The chemical formula for glucose is C6H12O6 (a fundamental simple sugar and carbohydrate in biology).',
    caffeine: 'The chemical formula for caffeine is C8H10N4O2 (1,3,7-trimethylxanthine, a natural central nervous system stimulant found in coffee beans).',
    methane: 'The chemical formula for methane is CH4 (the simplest alkane hydrocarbon with tetrahedral geometry).',
    ammonia: 'The chemical formula for ammonia is NH3 (one nitrogen atom bonded to three hydrogen atoms with trigonal pyramidal geometry).',
    'sulfuric acid': 'The chemical formula for sulfuric acid is H2SO4 (a diprotic strong mineral acid).',
    'hydrochloric acid': 'The chemical formula for hydrochloric acid is HCl (a strong monoprotic acid).',
    ethanol: 'The chemical formula for ethanol is C2H5OH (or CH3CH2OH), the active alcohol in beverages.',
    ozone: 'The chemical formula for ozone is O3 (an allotrope of oxygen with a bent molecular structure).',
  };

  for (const [key, formula] of Object.entries(formulas)) {
    if (q.includes(key) && (q.includes('formula') || q.includes('chemical') || q.includes('what is'))) {
      return formula;
    }
  }

  // Chemistry Core Laws & Concepts
  if (q.includes('avogadro')) {
    return "Avogadro's number is approximately 6.022 × 10²³ mol⁻¹. It defines the number of constituent particles (atoms, molecules, or ions) in one mole of a substance.";
  }
  if (q.includes('ideal gas law')) {
    return 'The Ideal Gas Law is PV = nRT, where P is pressure, V is volume, n is the number of moles of gas, R is the universal gas constant (8.314 J/(mol·K)), and T is absolute temperature in Kelvin.';
  }
  if (q.includes('ph scale') || q.includes('what is ph')) {
    return 'The pH scale measures the acidity or basicity of an aqueous solution as pH = -log10[H⁺]. Pure neutral water has a pH of 7.0 at 25°C. Values below 7 are acidic; values above 7 are basic (alkaline).';
  }
  if (q.includes('photosynthesis')) {
    return 'Photosynthesis is the chemical process by which plants and cyanobacteria convert light energy, carbon dioxide, and water into glucose and oxygen: 6CO2 + 6H2O + light → C6H12O6 + 6O2.';
  }
  if (q.includes('le chatelier')) {
    return "Le Chatelier's principle states that if a dynamic equilibrium is disturbed by changing conditions (temperature, pressure, or concentration), the position of equilibrium shifts to counteract the change.";
  }

  return null;
}

// ── 3. PHYSICS SOLVER & FUNDAMENTAL LAWS ──
export function solvePhysics(query: string): string | null {
  const q = query.trim().toLowerCase();

  // Newton's Laws
  if (q.includes("newton's second law") || q.includes('newtons second law') || q.includes('second law of motion')) {
    return "Newton's Second Law of Motion states that force equals mass times acceleration: F = ma. The acceleration of an object is directly proportional to the net force acting on it and inversely proportional to its mass.";
  }
  if (q.includes("newton's first law") || q.includes('newtons first law') || q.includes('law of inertia')) {
    return "Newton's First Law (Law of Inertia) states that an object at rest stays at rest, and an object in motion stays in motion with the same speed and direction, unless acted upon by an unbalanced external force.";
  }
  if (q.includes("newton's third law") || q.includes('newtons third law')) {
    return "Newton's Third Law states that for every action, there is an equal and opposite reaction: F_A = -F_B.";
  }

  // Ohm's Law
  if (q.includes("ohm's law") || q.includes('ohms law')) {
    return "Ohm's Law states that electric current (I) through a conductor is directly proportional to voltage (V) and inversely proportional to resistance (R): V = I × R (or I = V / R).";
  }

  // Kinetic & Potential Energy
  if (q.includes('kinetic energy formula') || q.includes('formula for kinetic energy')) {
    return 'The formula for kinetic energy is Ek = (1/2)mv², where m is mass in kilograms and v is velocity in meters per second. The unit is Joules (J).';
  }
  if (q.includes('potential energy formula') || q.includes('gravitational potential energy')) {
    return 'The formula for gravitational potential energy near Earth is Ep = mgh, where m is mass, g is gravitational acceleration (~9.81 m/s²), and h is height in meters.';
  }

  // Mass-Energy Equivalence
  if (q.includes('e=mc^2') || q.includes('e=mc2') || q.includes('mass-energy equivalence') || q.includes('einstein equation')) {
    return "Einstein's mass-energy equivalence equation is E = mc², stating that mass and energy are interchangeable. E is energy, m is mass, and c is the speed of light in vacuum (~3 × 10⁸ m/s). Because c² is approximately 9 × 10¹⁶ m²/s², even a tiny amount of mass holds enormous energy.";
  }

  // Speed of Light & Sound
  if (q.includes('speed of light')) {
    return 'The speed of light in vacuum (c) is exactly 299,792,458 meters per second (approx. 300,000 km/s or 186,282 miles/second). It is the universal cosmic speed limit.';
  }
  if (q.includes('speed of sound')) {
    return 'The speed of sound in dry air at 20°C (68°F) is approximately 343 meters per second (1,235 km/h or 767 mph). It travels faster through liquids and solids than through air.';
  }

  // Acceleration of Gravity
  if (q.includes('acceleration due to gravity') || q.includes('value of g') || q.includes('gravity on earth')) {
    return 'Standard gravitational acceleration on Earth (g) is approximately 9.80665 m/s² (commonly rounded to 9.81 m/s² or 32.2 ft/s²).';
  }

  // Bernoulli's Principle & Aerodynamics
  if (q.includes('bernoulli') || q.includes('downforce formula') || q.includes('how does downforce work')) {
    return "Bernoulli's principle states that an increase in the speed of a fluid occurs simultaneously with a decrease in static pressure. In Formula 1 aerodynamics, inverted airfoils and underfloor Venturi tunnels accelerate airflow beneath the car to create lower pressure, generating aerodynamic downforce (F_L = 0.5 × Cl × ρ × A × v²) that glues the chassis to the track.";
  }

  // Laws of Thermodynamics
  if (q.includes('thermodynamics')) {
    if (q.includes('first law')) {
      return 'The First Law of Thermodynamics (Law of Conservation of Energy) states that energy cannot be created or destroyed, only transformed from one form to another: ΔU = Q - W.';
    }
    if (q.includes('second law')) {
      return 'The Second Law of Thermodynamics states that the total entropy of an isolated system always increases over time, meaning natural processes are irreversible and heat cannot spontaneously flow from a colder to a hotter body.';
    }
    return 'The Laws of Thermodynamics govern energy: 1st Law (Conservation of Energy), 2nd Law (Entropy increases), 3rd Law (Entropy approaches zero at Absolute Zero -273.15°C / 0K), and the Zeroth Law (Thermal Equilibrium).';
  }

  // Quantum Constants & Principles
  if (q.includes('planck') || q.includes('planck constant')) {
    return "Planck's constant (h) is approximately 6.62607015 × 10⁻³⁴ Joule-seconds (J·s). It relates the energy of a photon to its frequency (E = hf) and is the foundational quantum of action.";
  }
  if (q.includes('heisenberg') || q.includes('uncertainty principle')) {
    return "Heisenberg's Uncertainty Principle states that it is impossible to simultaneously measure both the exact position (x) and momentum (p) of a subatomic particle with absolute precision: Δx × Δp ≥ ℏ/2.";
  }

  return null;
}
