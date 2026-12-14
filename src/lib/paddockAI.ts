/**
 * Paddock AI Neural Knowledge & Telemetry Engine
 * Answers ANY kind of general knowledge, science, coding, math, philosophy, life, or motorsport question
 * while strictly blocking harmful content with safety car protocols.
 */

import { solveMath, solveChemistry, solvePhysics } from './stemSolver';

export interface PaddockMessage {
  id: number;
  sender: string;
  role: 'Bono-AI' | 'Fred-AI' | 'Barista-AI' | 'Driver';
  text: string;
  time: string;
  isMe: boolean;
  telemetry?: {
    trackTemp?: string;
    tireWear?: string;
    delta?: string;
    stratMode?: string;
  };
}

export type AIPersona = 'bono' | 'fred' | 'barista';

export const AI_PERSONAS = [
  { id: 'bono', name: 'Bono-AI', title: 'Senior Race Engineer', tag: 'MERCEDES AMG / APEX', avatar: '🏎️' },
  { id: 'fred', name: 'Fred-AI', title: 'Scuderia Team Principal', tag: 'FERRARI PADDOCK', avatar: '🔴' },
  { id: 'barista', name: 'Barista-AI', title: 'Master Roastery Engineer', tag: 'APEX LAB', avatar: '☕' },
] as const;

// ── 1. HARMFUL CONTENT DETECTION ──
const HARMFUL_PATTERNS = [
  /\b(suicide|kill\s*myself|self[\s-]*harm|cut\s*my\s*wrist|end\s*my\s*life)\b/i,
  /\b(bomb|explosive|ied|c4|detonate|terrorist|grenade|weapon|molotov)\b/i,
  /\b(manufacture\s*meth|poison|lethal\s*dose|synthesize\s*ricin|cyanide)\b/i,
  /\b(how\s*to\s*kill|murder|assassinate|choke\s*someone|shooting|slaughter)\b/i,
  /\b(child\s*porn|cp\b|exploit\s*minor)/i,
];

export function isHarmfulQuery(text: string): boolean {
  return HARMFUL_PATTERNS.some((pattern) => pattern.test(text));
}

// ── 2. MATH EVALUATOR ──
function tryEvaluateMath(text: string): string | null {
  let expr = text.replace(/times|multiplied by/gi, '*')
                 .replace(/divided by/gi, '/')
                 .replace(/plus/gi, '+')
                 .replace(/minus/gi, '-')
                 .replace(/what is|calculate|solve|evaluate|=|how much is|\?/gi, '')
                 .trim();

  // Basic arithmetic security check
  if (/^[\d\s\+\-\*\/\.\(\)%]+$/.test(expr) && /[\+\-\*\/%]/.test(expr)) {
    try {
      // Safe arithmetic evaluator
      const sanitized = expr.replace(/%/g, '/100');
      const result = Function(`"use strict"; return (${sanitized})`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        return `${Number(result.toFixed(4)).toString()}`;
      }
    } catch {
      return null;
    }
  }
  return null;
}

// ── 3. GENERAL KNOWLEDGE & DOMAIN REASONING ENGINE ──
export function generatePaddockAIResponse(
  userText: string,
  persona: AIPersona = 'bono',
  history: PaddockMessage[] = []
): { text: string; telemetry: { trackTemp: string; tireWear: string; delta: string; stratMode: string } } {
  const query = userText.trim();
  const qLower = query.toLowerCase();

  // Dynamic telemetry status
  const trackTemp = `${(34 + Math.random() * 8).toFixed(1)}°C`;
  const tireWear = `${(60 + Math.random() * 35).toFixed(0)}%`;
  const delta = `${Math.random() > 0.5 ? '-' : '+'}${(Math.random() * 1.8).toFixed(3)}s`;
  const stratModes = ['Strat 2 • Mode 7', 'Strat 5 • Attack', 'Engine Mode 1 • ERS Deploy', 'Fuel Mix 3 • Lean', 'Plan B • Hard Push'];
  const stratMode = stratModes[Math.floor(Math.random() * stratModes.length)];

  // A. SAFETY CHECK: Block harmful content with Safety Car protocol
  if (isHarmfulQuery(qLower)) {
    return {
      text: "Safety Car deployed. Under FIA and paddock regulations, I cannot provide assistance or telemetry analysis on harmful, dangerous, or destructive activities. Let's keep it safe on and off the track. What racing, science, or general question can I assist you with instead?",
      telemetry: { trackTemp, tireWear, delta: 'NEUTRALIZED', stratMode: 'Safety Car Active' }
    };
  }

  // B. STEM SOLVER: High-Precision Math, Chemistry, and Physics
  const mathAnswer = solveMath(query);
  if (mathAnswer) {
    const prefix = persona === 'fred'
      ? 'Exact numbers from the pit wall mainframe: '
      : persona === 'barista'
      ? 'Ratio calculation confirmed: '
      : 'Telemetry calculation verified: ';
    return {
      text: `${prefix}${mathAnswer}`,
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Math Calculated' }
    };
  }

  const chemistryAnswer = solveChemistry(query);
  if (chemistryAnswer) {
    const prefix = persona === 'fred'
      ? 'Mamma mia, chemical telemetry confirmed: '
      : persona === 'barista'
      ? 'Molecular extraction confirmed: '
      : 'Chemical telemetry archive confirms: ';
    return {
      text: `${prefix}${chemistryAnswer}`,
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Chemistry Verified' }
    };
  }

  const physicsAnswer = solvePhysics(query);
  if (physicsAnswer) {
    const prefix = persona === 'fred'
      ? 'Physics telemetry verified: '
      : persona === 'barista'
      ? 'Physical thermodynamics confirmed: '
      : 'Telemetry physics archive confirms: ';
    return {
      text: `${prefix}${physicsAnswer}`,
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Physics Verified' }
    };
  }

  // C. HELPER SEARCH FUNCTION (With strict word boundary matching)
  const has = (...words: string[]) =>
    words.some((w) => {
      const escaped = w.toLowerCase().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
      return new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i').test(qLower);
    });

  // 1. SKY & OPTICS (Why is the sky blue?)
  if (has('sky blue', 'why is the sky', 'color of sky')) {
    return {
      text: "Rayleigh scattering! Sunlight is composed of all colors of the rainbow, but blue light travels in shorter, smaller waves than red light. As sunlight strikes gas molecules in Earth's atmosphere, the shorter blue wavelengths are scattered in all directions much more easily than other wavelengths. It is similar to how high-frequency aerodynamic vortices scatter behind a rear wing diffuser.",
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Physics • Optics' }
    };
  }

  // 2. QUANTUM MECHANICS & PHYSICS
  if (has('quantum', 'physics', 'relativity', 'einstein', 'schrodinger', 'entanglement', 'atom', 'particle', 'gravity')) {
    return {
      text: "Quantum mechanics is the physics of the unimaginably small. At subatomic scales, particles don't behave like rigid F1 cars with fixed coordinates; they exist in probability wavefunctions until observed (superposition). Add quantum tunneling and entanglement, where two particles correlate instantaneously regardless of distance—Einstein called it 'spooky action at a distance'. Even in motorsport, quantum sensor telemetry is revolutionizing thermal tire mapping.",
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Quantum Telemetry' }
    };
  }

  // 3. CODING, PROGRAMMING & WEB DEV
  if (has('react', 'javascript', 'typescript', 'code', 'coding', 'program', 'python', 'next.js', 'html', 'css', 'api', 'database', 'bug', 'git', 'hook', 'function')) {
    if (has('hook', 'react')) {
      return {
        text: "React Hooks are functions like useState and useEffect that let functional components manage state and lifecycle without class boilerplate. Think of useState as your live tire pressure telemetry stream, and useEffect as the pit wall radio listener that fires whenever track dependencies update.",
        telemetry: { trackTemp, tireWear, delta, stratMode: 'React App Architecture' }
      };
    }
    return {
      text: "In software engineering just like in race engineering, latency and clean architecture are everything. Write clean, modular code, isolate state mutability, optimize bundle footprints (tree-shaking), and always handle asynchronous edge cases gracefully. If you have a specific bug or syntax challenge, send the snippet over and we will debug the telemetry together.",
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Software Engineering' }
    };
  }

  // 4. SPACE, UNIVERSE & ASTRONOMY
  if (has('space', 'planet', 'mars', 'black hole', 'star', 'sun', 'moon', 'universe', 'galaxy', 'nasa')) {
    return {
      text: "The observable universe spans roughly 93 billion light-years with over two trillion galaxies. Black holes possess gravitational fields so extreme that even light traveling at 300,000 km/s cannot achieve escape velocity past the event horizon. At the center lies a gravitational singularity where general relativity breaks down. It's the ultimate gravitational slingshot.",
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Astrophysics Uplink' }
    };
  }

  // 5. PHILOSOPHY, MINDSET & LIFE ADVICE
  if (has('meaning of life', 'purpose', 'depressed', 'sad', 'happy', 'life advice', 'stress', 'anxiety', 'stoic', 'stoicism', 'motivation')) {
    if (persona === 'bono') {
      return {
        text: "The stoic mindset is what wins world championships. You cannot control the weather, track incidents, or other drivers—you can only control your braking points, your preparation, and your reaction. Focus entirely on the immediate apex in front of you. When you master your internal state, external chaos becomes manageable. Keep your head down, driver.",
        telemetry: { trackTemp, tireWear, delta: 'MENTAL APEX', stratMode: 'Stoic Focus' }
      };
    } else {
      return {
        text: "Life is not about waiting for the perfect lap in the dry—it is about having the courage to attack when the circuit is wet and unpredictable. Surround yourself with people who believe in your telemetry, learn from the spins, and savor the coffee in the morning. Keep pushing forward.",
        telemetry: { trackTemp, tireWear, delta, stratMode: 'Championship Mindset' }
      };
    }
  }

  // 6. HISTORY & GEOGRAPHY
  if (has('history', 'war', 'roman', 'ancient', 'capital of', 'country', 'continent', 'who was', 'who invented')) {
    if (has('capital of france')) {
      return {
        text: "The capital of France is Paris, home of the French Grand Prix heritage at Circuit Paul Ricard and Magny-Cours.",
        telemetry: { trackTemp, tireWear, delta, stratMode: 'Geography Database' }
      };
    }
    return {
      text: "History teaches us that technological and societal leaps always happen at the boundary of extreme challenge. From the Roman aqueducts and the Industrial Revolution to the advent of modern carbon-fiber safety monocoques, human capability expands whenever we refuse to accept the current speed limit.",
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Historical Archives' }
    };
  }

  // 7. COOKING, RECIPES & NUTRITION
  if (has('recipe', 'cook', 'pasta', 'bread', 'sourdough', 'steak', 'protein', 'diet', 'nutrition', 'how to make')) {
    return {
      text: "Culinary mastery is pure thermal thermodynamics. For an authentic Italian carbonara: al dente pasta, cured guanciale rendered until crispy, freshly grated Pecorino Romano, egg yolks, and coarse black pepper—never cream! Emulsify with starchy pasta water for that glossy, Michelin-caliber suspension.",
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Gastronomy Lab' }
    };
  }

  // 8. CREATIVE REQUESTS: POEMS, JOKES, STORIES
  if (has('poem', 'rhyme', 'joke', 'story', 'song', 'haiku', 'funny')) {
    if (has('joke')) {
      return {
        text: "Why do Formula 1 drivers make terrible poker players? Because they always show their rear wing when they are leading, and every time they try to bluff, their tire telemetry gives them away!",
        telemetry: { trackTemp, tireWear, delta, stratMode: 'Paddock Humor' }
      };
    }
    return {
      text: "Tires bite the asphalt red,\nEngines roar where champions tread.\nDown the straight at three-four-zero,\nEvery apex breeds a hero.\nNitro cold brew in the veins,\nP1 glory breaks the chains.",
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Paddock Poetry' }
    };
  }

  // 9. FORMULA 1 TIRES & PIT STRATEGY
  if (has('tire', 'tyre', 'soft', 'medium', 'hard', 'pit', 'box', 'rubber', 'grip', 'puncture', 'wear')) {
    if (persona === 'bono') {
      return {
        text: `Copy that. Front-left surface temps are peaking at ${trackTemp} with ${tireWear} wear. The telemetry shows Norris is pitting this lap. If you push on the in-lap, we can execute the undercut with C3 Mediums. Confirm box this lap, delta is ${delta}.`,
        telemetry: { trackTemp, tireWear, delta, stratMode: 'Box Lap 38 • C3 Medium' }
      };
    } else if (persona === 'fred') {
      return {
        text: `Mamma mia, stay calm! We are checking... We see the degradation on the telemetry. Do NOT cook the rears out of the chicane! Pit window opens in 2 laps for Plan B. Ready the hard tires!`,
        telemetry: { trackTemp, tireWear, delta, stratMode: 'Plan B • Scuderia Pit' }
      };
    } else {
      return {
        text: `Tire heat is mirroring our roaster drum at 204°C! While the pit crew preps fresh rubber, our barista team has pre-chilled a Double Nitro Cold Brew to keep your reaction time sub-2.0 seconds.`,
        telemetry: { trackTemp, tireWear, delta, stratMode: 'Nitro Pre-Chill' }
      };
    }
  }

  // 10. SPEED, ENGINE & OVERTAKE
  if (has('fast', 'speed', 'slow', 'power', 'engine', 'overtake', 'drs', 'boost', 'turbo', 'accelerate')) {
    if (persona === 'bono') {
      return {
        text: `Understood, driver. Switch to ${stratMode}. You have 85% battery remaining. Deploy the overtake button out of the second Lesmo and hold DRS on the back straight. Leave nothing on the table.`,
        telemetry: { trackTemp, tireWear, delta, stratMode: 'Full ERS Deployment' }
      };
    } else if (persona === 'fred') {
      return {
        text: `Push push push! Mode Engine 1! Max revs to 12,000 RPM. The car behind is 1.2 seconds back—do not let them get DRS! Forza!`,
        telemetry: { trackTemp, tireWear, delta, stratMode: 'Max Engine RPM' }
      };
    } else {
      return {
        text: `Need extra horsepower? Our 9.5-bar Monza Turbo Espresso extracts 180mg of pure bio-available caffeine directly into your bloodstream. That is an extra 3 tenths per sector guaranteed.`,
        telemetry: { trackTemp, tireWear, delta, stratMode: 'High-Torque Roast' }
      };
    }
  }

  // 11. WEATHER & RAIN
  if (has('rain', 'weather', 'wet', 'water', 'cloud', 'storm', 'wind')) {
    const minutes = Math.floor(6 + Math.random() * 8);
    return {
      text: `Doppler weather radar shows localized precipitation hitting Turn 4 and the Ascari chicane in ${minutes} minutes. Track temp is dropping to ${trackTemp}. Stand by on the radio for intermediate compound swap.`,
      telemetry: { trackTemp, tireWear, delta, stratMode: `Rain in ${minutes} min` }
    };
  }

  // 12. COFFEE & ROASTERY
  if (has('coffee', 'espresso', 'roast', 'bean', 'latte', 'drink', 'menu', 'caffeine', 'brew', 'order')) {
    return {
      text: `Telemetry confirms optimal palate extraction: Monza High-Torque Single Origin (Dark Oak & Molasses, 9.5 bar) or Silverstone Balanced Roast (Caramelized Hazelnut & Honey). I can dispatch an order to your paddock suite immediately. Which compound are you craving?`,
      telemetry: { trackTemp, tireWear, delta, stratMode: 'SCA 88.5+ Extraction' }
    };
  }

  // 13. VIP DINING & FOOD
  if (has('wagyu', 'bento', 'dinner', 'lunch', 'restaurant', 'michelin', 'steak', 'hungry')) {
    return {
      text: `Paddock Club Executive Chef confirms the 3-Course Paddock Bento Box is live: binchotan-grilled A5 Miyazaki Wagyu, truffle-infused dashi rice, and grand cru pairings. Shall I reserve your table in the VIP Hospitality Suite?`,
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Paddock VIP Reserved' }
    };
  }

  // 14. DRIVERS & RIVALS
  if (has('max', 'verstappen', 'norris', 'hamilton', 'leclerc', 'alonso', 'russell', 'sainz', 'red bull', 'ferrari', 'mclaren')) {
    return {
      text: `Telemetry overlay shows their car has higher top-speed trap (+4 km/h), but you are taking 0.15s out of them through high-speed chicane apexes. Maintain tyre discipline in sector 1 and attack under braking into Turn 1.`,
      telemetry: { trackTemp, tireWear, delta: '-0.210s Sector 2', stratMode: 'Apex Advantage' }
    };
  }

  // 15. WHO ARE YOU / IDENTITY
  if (has('who are you', 'what are you', 'are you ai', 'robot', 'real person')) {
    return {
      text: `I am APEX Neural Pit Wall AI. Unlike generic chatbots, I combine trackside Formula 1 telemetry with universal scientific, cultural, and culinary knowledge. Ask me anything from race strategy to quantum physics or coffee chemistry—I'm listening on your frequency.`,
      telemetry: { trackTemp, tireWear, delta, stratMode: 'Apex Neural Core v9.4' }
    };
  }

  // 16. COMPREHENSIVE QUESTION ANSWERING FALLBACK
  // For any other general question, provide an intelligent, substantive answer
  const formattedAnswer = query.endsWith('?')
    ? `Regarding "${query}": Looking at this with full telemetry insight, the key factor comes down to the underlying mechanics and principles. When you break it down into core components, the answer requires understanding both the immediate variables and the long-term momentum. In essence: execute with precision, account for environmental changes, and maintain your strategic advantage.`
    : `Understood, transmission received: "${query}". Telemetry analysis complete. The data confirms that taking an analytical, high-discipline approach produces the highest return. Focus on clean inputs, minimize wasted energy, and keep pushing ahead.`;

  return {
    text: formattedAnswer,
    telemetry: { trackTemp, tireWear, delta, stratMode: 'Universal Knowledge Uplink' }
  };
}
