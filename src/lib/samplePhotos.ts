/**
 * Preset Sample Photos (Encoded as crisp SVG Data URIs)
 * Allows instant 1-tap testing of AI Vision telemetry directly in the browser.
 */

export interface PresetPhoto {
  id: string;
  name: string;
  category: string;
  prompt: string;
  dataUri: string;
  meta: {
    width: number;
    height: number;
    aspectRatio: string;
    dominantColor: string;
    brightness: number;
    edgeDensity: number;
    detectedCategory: string;
    fileName: string;
    mimeType: string;
  };
}

// 1. Formula 1 Ferrari Red Race Car on Track
const F1_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="%23111827"/>
      <stop offset="60%" stop-color="%231f2937"/>
      <stop offset="100%" stop-color="%23374151"/>
    </linearGradient>
    <linearGradient id="ferrariRed" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="%23b91c1c"/>
      <stop offset="50%" stop-color="%23e10600"/>
      <stop offset="100%" stop-color="%23ef4444"/>
    </linearGradient>
  </defs>
  <rect width="400" height="240" fill="url(%23bg)"/>
  <rect y="160" width="400" height="80" fill="%2318181b"/>
  <line x1="0" y1="180" x2="400" y2="180" stroke="%23e10600" stroke-width="4" stroke-dasharray="20 10"/>
  <line x1="0" y1="200" x2="400" y2="200" stroke="%23ffffff" stroke-width="2" stroke-dasharray="10 10"/>
  <!-- Rear Wing -->
  <rect x="50" y="80" width="12" height="45" fill="%23000"/>
  <path d="M40 80 L90 75 L90 85 L40 90 Z" fill="url(%23ferrariRed)"/>
  <!-- Cockpit & Halo -->
  <path d="M160 110 C170 90 210 90 220 110 Z" fill="%230f172a"/>
  <circle cx="190" cy="105" r="10" fill="%23fbbf24"/>
  <!-- Chassis Body -->
  <path d="M60 120 L280 125 L340 145 L320 155 L70 155 Z" fill="url(%23ferrariRed)"/>
  <!-- Front Wing -->
  <path d="M330 145 L370 148 L370 155 L330 155 Z" fill="%23000"/>
  <!-- Wheels -->
  <circle cx="100" cy="155" r="24" fill="%23000" stroke="%23dc2626" stroke-width="4"/>
  <circle cx="100" cy="155" r="12" fill="%23374151"/>
  <circle cx="290" cy="155" r="24" fill="%23000" stroke="%23dc2626" stroke-width="4"/>
  <circle cx="290" cy="155" r="12" fill="%23374151"/>
  <text x="20" y="35" fill="%23ffffff" font-family="sans-serif" font-weight="900" font-size="16">SF-25 MONZA TELEMETRY</text>
  <text x="20" y="55" fill="%23e10600" font-family="monospace" font-size="12">CHASSIS 01 • SPEED: 342 KM/H</text>
</svg>`;

// 2. Specialty Espresso Coffee with Latte Art
const COFFEE_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
  <defs>
    <radialGradient id="crema" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="%23d97706"/>
      <stop offset="70%" stop-color="%2378350f"/>
      <stop offset="100%" stop-color="%23451a03"/>
    </radialGradient>
  </defs>
  <rect width="400" height="240" fill="%231c1917"/>
  <!-- Saucer -->
  <ellipse cx="200" cy="140" rx="140" ry="60" fill="%23292524" stroke="%2378716c" stroke-width="2"/>
  <!-- Cup Rim -->
  <ellipse cx="200" cy="120" rx="100" ry="50" fill="%23f5f5f4" stroke="%23d6d3d1" stroke-width="4"/>
  <!-- Liquid / Crema -->
  <ellipse cx="200" cy="120" rx="88" ry="42" fill="url(%23crema)"/>
  <!-- Latte Art Heart -->
  <path d="M200 115 C180 95 160 115 200 140 C240 115 220 95 200 115 Z" fill="%23fef3c7" opacity="0.9"/>
  <!-- Steam -->
  <path d="M180 75 Q170 55 185 40" stroke="%23ffffff" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.3"/>
  <path d="M205 70 Q215 50 200 35" stroke="%23ffffff" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.3"/>
  <text x="20" y="35" fill="%23f59e0b" font-family="sans-serif" font-weight="900" font-size="16">APEX NITRO ESPRESSO</text>
  <text x="20" y="55" fill="%23a8a29e" font-family="monospace" font-size="12">ROAST: ETHIOPIAN YIRGACHEFFE • CREMA 9.2 BAR</text>
</svg>`;

// 3. Chalkboard with Calculus & Physics Equation
const MATH_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
  <rect width="400" height="240" fill="%23064e3b" stroke="%2378350f" stroke-width="12"/>
  <text x="30" y="50" fill="%23ffffff" font-family="serif" font-size="22" font-style="italic">ax² + bx + c = 0</text>
  <text x="30" y="90" fill="%23fef08a" font-family="serif" font-size="20">x = (-b ± √(b² - 4ac)) / (2a)</text>
  <text x="30" y="140" fill="%2367e8f9" font-family="serif" font-size="22">∫ (3x² + 2x) dx = x³ + x² + C</text>
  <text x="30" y="190" fill="%23f472b6" font-family="serif" font-size="24" font-weight="bold">E = mc² • F = ma</text>
  <text x="240" y="50" fill="%23a7f3d0" font-family="monospace" font-size="14">Δ = b² - 4ac</text>
  <circle cx="320" cy="130" r="35" stroke="%23ffffff" stroke-width="2" fill="none"/>
  <line x1="320" y1="130" x2="355" y2="130" stroke="%23ffffff" stroke-width="2"/>
  <text x="330" y="125" fill="%23ffffff" font-family="serif" font-size="12">r</text>
  <text x="290" y="190" fill="%23ffffff" font-family="serif" font-size="14">A = πr²</text>
</svg>`;

// 4. Golden Retriever Dog in Park
const DOG_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
  <defs>
    <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="%2315803d"/>
      <stop offset="100%" stop-color="%23166534"/>
    </linearGradient>
  </defs>
  <rect width="400" height="150" fill="%2338bdf8"/>
  <circle cx="340" cy="40" r="25" fill="%23fde047"/>
  <rect y="150" width="400" height="90" fill="url(%23grass)"/>
  <!-- Dog Body -->
  <ellipse cx="200" cy="160" rx="55" ry="35" fill="%23d97706"/>
  <!-- Legs -->
  <rect x="160" y="175" width="12" height="35" rx="5" fill="%23b45309"/>
  <rect x="180" y="175" width="12" height="35" rx="5" fill="%23b45309"/>
  <rect x="220" y="175" width="12" height="35" rx="5" fill="%23b45309"/>
  <rect x="240" y="175" width="12" height="35" rx="5" fill="%23b45309"/>
  <!-- Head -->
  <circle cx="150" cy="130" r="26" fill="%23f59e0b"/>
  <!-- Ears -->
  <path d="M135 120 C125 140 135 155 140 145 Z" fill="%23b45309"/>
  <!-- Snout -->
  <ellipse cx="135" cy="140" rx="14" ry="10" fill="%23fbbf24"/>
  <circle cx="130" cy="138" r="4" fill="%23000"/>
  <!-- Eyes -->
  <circle cx="145" cy="125" r="3" fill="%23000"/>
  <!-- Wagging Tail -->
  <path d="M250 150 Q280 130 275 110" stroke="%23d97706" stroke-width="10" stroke-linecap="round" fill="none"/>
  <text x="20" y="35" fill="%23ffffff" font-family="sans-serif" font-weight="900" font-size="16">GOLDEN RETRIEVER PUPPY</text>
  <text x="20" y="55" fill="%23ffffff" font-family="monospace" font-size="12">BREED: CANINE • SETTING: SUNNY OUTDOOR PARK</text>
</svg>`;

export const SAMPLE_PRESET_PHOTOS: PresetPhoto[] = [
  {
    id: 'f1-car',
    name: '🏎️ F1 Car',
    category: 'motorsport',
    prompt: 'What can you see in this photo?',
    dataUri: F1_SVG,
    meta: {
      width: 400,
      height: 240,
      aspectRatio: 'Landscape',
      dominantColor: '#E10600',
      brightness: 75,
      edgeDensity: 0.28,
      detectedCategory: 'motorsport',
      fileName: 'f1-monza-chassis.svg',
      mimeType: 'image/svg+xml',
    },
  },
  {
    id: 'coffee',
    name: '☕ Espresso',
    category: 'coffee',
    prompt: 'Tell me what you see in this coffee cup',
    dataUri: COFFEE_SVG,
    meta: {
      width: 400,
      height: 240,
      aspectRatio: 'Landscape',
      dominantColor: '#78350F',
      brightness: 92,
      edgeDensity: 0.19,
      detectedCategory: 'coffee',
      fileName: 'latte-art-espresso.svg',
      mimeType: 'image/svg+xml',
    },
  },
  {
    id: 'math',
    name: '📐 Math Equations',
    category: 'math',
    prompt: 'What equations and formulas can you see on this board?',
    dataUri: MATH_SVG,
    meta: {
      width: 400,
      height: 240,
      aspectRatio: 'Landscape',
      dominantColor: '#064E3B',
      brightness: 110,
      edgeDensity: 0.42,
      detectedCategory: 'math',
      fileName: 'chalkboard-calculus.svg',
      mimeType: 'image/svg+xml',
    },
  },
  {
    id: 'dog',
    name: '🐕 Dog in Park',
    category: 'animal',
    prompt: 'What animal is shown here and what is the setting?',
    dataUri: DOG_SVG,
    meta: {
      width: 400,
      height: 240,
      aspectRatio: 'Landscape',
      dominantColor: '#38BDF8',
      brightness: 165,
      edgeDensity: 0.22,
      detectedCategory: 'animal',
      fileName: 'golden-retriever.svg',
      mimeType: 'image/svg+xml',
    },
  },
];
