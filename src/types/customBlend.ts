export interface OriginOption {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  altitude: string;
  process: string;
  notes: string[];
  acidity: number;
  body: number;
  caffeine: number;
  sweetness: number;
}

export interface LiveryOption {
  id: string;
  name: string;
  team: string;
  primaryColor: string;
  secondaryColor: string;
  stripeColor: string;
  foilColor: string;
  badge: string;
}

export interface CustomBlendSpecs {
  blendName: string;
  driverNumber: string;
  driverTag?: string;
  liveryId: string;
  liveryName: string;
  liveryColor: string;
  roastLevel: 'Light Aero' | 'Medium Apex' | 'Dark Downforce';
  roastTemp: string;
  originA: {
    id: string;
    name: string;
    percentage: number;
    country: string;
    countryCode: string;
  };
  originB: {
    id: string;
    name: string;
    percentage: number;
    country: string;
    countryCode: string;
  };
  grindCompound: 'Softs' | 'Mediums' | 'Hards' | 'Garage Spec';
  grindDescription: string;
  weight: '250g' | '500g' | '1kg';
  stats: {
    caffeine: number;
    acidity: number;
    body: number;
    sweetness: number;
  };
  price: number;
  isSubscription?: boolean;
}

export const LIVERY_PRESETS: LiveryOption[] = [
  {
    id: 'rosso',
    name: 'Scuderia Rosso',
    team: 'Maranello Spec',
    primaryColor: '#E10600',
    secondaryColor: '#1A0000',
    stripeColor: '#FFFFFF',
    foilColor: '#FFD700',
    badge: 'SF-26'
  },
  {
    id: 'papaya',
    name: 'Papaya Velocity',
    team: 'Woking Aero',
    primaryColor: '#FF8000',
    secondaryColor: '#0C1821',
    stripeColor: '#00A3E0',
    foilColor: '#00D2BE',
    badge: 'MCL-26'
  },
  {
    id: 'racing-green',
    name: 'British Green',
    team: 'Silverstone Dynamics',
    primaryColor: '#00594C',
    secondaryColor: '#051E17',
    stripeColor: '#CCFF00',
    foilColor: '#CCFF00',
    badge: 'AMR-26'
  },
  {
    id: 'petronas',
    name: 'Silver Arrow Teal',
    team: 'Brackley Turbo',
    primaryColor: '#00D2BE',
    secondaryColor: '#1B1D1F',
    stripeColor: '#E10600',
    foilColor: '#FFFFFF',
    badge: 'W17-EQ'
  },
  {
    id: 'gold-champ',
    name: 'Championship Gold',
    team: 'Podium 1st Tier',
    primaryColor: '#FFD700',
    secondaryColor: '#121005',
    stripeColor: '#E10600',
    foilColor: '#FFD700',
    badge: 'WDC-01'
  },
  {
    id: 'stealth-carbon',
    name: 'Stealth Carbon',
    team: 'Apex Skunkworks',
    primaryColor: '#282830',
    secondaryColor: '#08080C',
    stripeColor: '#E10600',
    foilColor: '#888899',
    badge: 'XF-00'
  }
];

export const ORIGIN_OPTIONS: OriginOption[] = [
  {
    id: 'ethiopia-guji',
    name: 'Ethiopia Guji Highland',
    country: 'Ethiopia',
    countryCode: 'ET',
    altitude: '2,100m',
    process: 'Natural Sun-Dried',
    notes: ['Wild Jasmine', 'Bergamot', 'Peach Nectar'],
    acidity: 92,
    body: 55,
    caffeine: 78,
    sweetness: 88
  },
  {
    id: 'colombia-huila',
    name: 'Colombia Huila Pink Bourbon',
    country: 'Colombia',
    countryCode: 'CO',
    altitude: '1,850m',
    process: 'Anaerobic Washed',
    notes: ['Red Apple', 'Caramelized Panela', 'Milk Chocolate'],
    acidity: 75,
    body: 78,
    caffeine: 82,
    sweetness: 85
  },
  {
    id: 'brazil-cerrado',
    name: 'Brazil Cerrado Mineiro',
    country: 'Brazil',
    countryCode: 'BR',
    altitude: '1,200m',
    process: 'Pulped Natural',
    notes: ['Toasted Hazelnut', 'Dark Toffee', 'Dense Crema'],
    acidity: 42,
    body: 95,
    caffeine: 88,
    sweetness: 72
  },
  {
    id: 'sumatra-mandheling',
    name: 'Sumatra Mandheling Volcanic',
    country: 'Indonesia',
    countryCode: 'ID',
    altitude: '1,500m',
    process: 'Wet-Hulled Giling Basah',
    notes: ['Dark Cocoa', 'Cedar Smoke', 'Molasses'],
    acidity: 30,
    body: 98,
    caffeine: 95,
    sweetness: 60
  },
  {
    id: 'kenya-nyeri',
    name: 'Kenya Nyeri AA Turbo Lot',
    country: 'Kenya',
    countryCode: 'KE',
    altitude: '1,950m',
    process: 'Double Washed',
    notes: ['Blackcurrant', 'Grapefruit Zest', 'Sparkling Cane'],
    acidity: 96,
    body: 68,
    caffeine: 84,
    sweetness: 82
  },
  {
    id: 'guatemala-antigua',
    name: 'Guatemala Antigua Volcan',
    country: 'Guatemala',
    countryCode: 'GT',
    altitude: '1,700m',
    process: 'Washed Bourbon',
    notes: ['Spiced Cocoa', 'Pecan Praline', 'Orange Blossom'],
    acidity: 68,
    body: 82,
    caffeine: 80,
    sweetness: 86
  }
];

export const GRIND_COMPOUNDS = [
  {
    id: 'Softs' as const,
    name: 'Softs (Espresso Fine)',
    color: '#E10600',
    description: 'High-grip micro extraction for 9-bar machines & moka pots.',
    idealFor: 'Espresso / Stovetop'
  },
  {
    id: 'Mediums' as const,
    name: 'Mediums (Filter / Pour-Over)',
    color: '#FFD700',
    description: 'Optimal balance for V60, Chemex, AeroPress & Batch brew.',
    idealFor: 'V60 / Pour-Over / Drip'
  },
  {
    id: 'Hards' as const,
    name: 'Hards (Cold Brew / Coarse)',
    color: '#F8F9FA',
    description: 'Long-stint slow extraction for Cold Brew & French Press.',
    idealFor: 'Cold Brew / French Press'
  },
  {
    id: 'Garage Spec' as const,
    name: 'Garage Spec (Whole Bean)',
    color: '#888899',
    description: 'Unopened roasted whole beans for precision burr grinders.',
    idealFor: 'Home Burr Grinder'
  }
];
