export interface TeamPrincipalReserveItem {
  id: number;
  name: string;
  subtitle: string;
  batchCode: string;
  price: number;
  image: string;
  description: string;
  tastingNotes: string[];
  servingRitual: string;
  stats: {
    intensity: string;
    heat: string;
    scaScore: string;
  };
  color: string;
}

export const TEAM_PRINCIPAL_RESERVE_ITEMS: TeamPrincipalReserveItem[] = [
  {
    id: 8801,
    name: '24K Gold-Leaf Panama Geisha Espresso',
    subtitle: 'Boquete Hacienda La Esmeralda • 1,950m Altitude',
    batchCode: 'BATCH #004 / 25',
    price: 28.0,
    image: '/menu_espresso_turbo.png',
    description:
      'Ultra-rare Panama Geisha micro-lot crowned with edible 24-karat Italian gold leaf. Served on a forged carbon-fiber tray with chilled Acqua Panna & a 70% Valrhona dark chocolate truffle.',
    tastingNotes: ['Jasmine Blossom', 'Bergamot Nectar', 'White Peach', '24K Gold Leaf'],
    servingRitual: 'Forged Carbon Tray • Sparkling Acqua Panna • Valrhona Truffle',
    stats: {
      intensity: '99%',
      heat: '93.5°C',
      scaScore: '94.5 SCA',
    },
    color: 'yellow',
  },
  {
    id: 8802,
    name: 'Barrel-Aged Dom Pérignon Cold Brew Flight',
    subtitle: 'Vintage Champagne Oak Cask • 24-Hour Cryo Extraction',
    batchCode: 'BATCH #009 / 15',
    price: 42.0,
    image: '/menu_cold_brew_wet.png',
    description:
      'Three-glass Riedel crystal flight: nitrogen-infused Ethiopian Yirgacheffe aged in French Champagne oak casks, smoked Madagascar vanilla cold foam, and yuzu-infused espresso tonic.',
    tastingNotes: ['Toasted Brioche', 'Champagne Oak', 'Blood Orange', 'Velvet Cacao'],
    servingRitual: '3-Glass Crystal Flight • Dry Ice Aromatic Mist • Gold Spoon',
    stats: {
      intensity: '92%',
      heat: '3.0°C',
      scaScore: '93.0 SCA',
    },
    color: 'yellow',
  },
  {
    id: 8803,
    name: 'Private Ceramic & Titanium Cup Locker',
    subtitle: 'Heated Glass Vault @ Bd. Tomis nr. 65 • Annual Key',
    batchCode: 'VAULT #012 / 30',
    price: 190.0,
    image: '/merch_cups.png',
    description:
      'Own your personal laser-engraved Grade-5 Titanium & Japanese ceramic cup permanently stored in our illuminated heated glass vault at Bulevardul Tomis nr. 65. Includes priority barista table summoning.',
    tastingNotes: ['Custom Laser Engraving', 'Heated 62°C Glass Locker', 'VIP Priority Service'],
    servingRitual: 'Dedicated Physical Vault Key & NFC Digital Pass',
    stats: {
      intensity: '100% VIP',
      heat: '62.0°C Vault',
      scaScore: 'BOSS TIER',
    },
    color: 'yellow',
  },
];

export interface PrivateVaultConfig {
  engravedInitials: string;
  driverNumber: string;
  cupFinish: '24K Gold & Forged Carbon' | 'Brushed Titanium & Rosso Corsa' | 'Obsidian Ceramic & Platinum';
  lockerSlot: string;
  defaultDrinkName: string;
  defaultDrinkPrice: number;
  defaultTemp: string;
  defaultMilk: string;
  defaultTable: string;
}

export interface PaddockBellBroadcast {
  id: string;
  bossName: string;
  roundTitle: string;
  price: number;
  message: string;
  timestamp: string;
  type: 'champagne_bell' | 'ceo_gift';
  targetTable?: string;
}

export interface SupercarValetConfig {
  enabled: boolean;
  carModel: string;
  licensePlate: string;
  etaMinutes: string;
  trayStyle: 'Forged Carbon Window Tray' | '24K Gold VIP Carrier';
}

export const VAULT_STORAGE_KEY = 'apex_private_vault_v1';
export const BELL_STORAGE_KEY = 'apex_paddock_bell_v1';
export const VALET_STORAGE_KEY = 'apex_supercar_valet_v1';
export const RACE_WEEKEND_MODE_KEY = 'apex_race_weekend_vip_mode_v1';

export const DEFAULT_VAULT_CONFIG: PrivateVaultConfig = {
  engravedInitials: 'BOSS',
  driverNumber: '01',
  cupFinish: '24K Gold & Forged Carbon',
  lockerSlot: 'VAULT BAY #07 • BD. TOMIS 65',
  defaultDrinkName: 'Double Ristretto • 24K Gold Geisha',
  defaultDrinkPrice: 14.0,
  defaultTemp: '93.5°C',
  defaultMilk: 'Oat Micro-Foam (Pirelli Spec)',
  defaultTable: 'VIP',
};

export const DEFAULT_VALET_CONFIG: SupercarValetConfig = {
  enabled: false,
  carModel: 'Porsche 911 GT3 RS',
  licensePlate: 'CT 01 BOS',
  etaMinutes: '4 mins',
  trayStyle: 'Forged Carbon Window Tray',
};

export function getStoredVaultConfig(): PrivateVaultConfig {
  if (typeof window === 'undefined') return DEFAULT_VAULT_CONFIG;
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (raw) return { ...DEFAULT_VAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_VAULT_CONFIG;
}

export function saveVaultConfig(config: PrivateVaultConfig) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new Event('apex-boss-sync'));
  } catch {
    // ignore
  }
}

export function getStoredBellBroadcasts(): PaddockBellBroadcast[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BELL_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [
    {
      id: 'bell-init-1',
      bossName: 'TEAM PRINCIPAL ALEX',
      roundTitle: '24K Gold Espresso Round for the Sim Arena',
      price: 54.0,
      message: '🏎️ TEAM PRINCIPAL ALEX JUST BOUGHT THE PADDOCK A ROUND! (12× Double Apex Espressos)',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'champagne_bell',
    },
  ];
}

export function pushBellBroadcast(broadcast: Omit<PaddockBellBroadcast, 'id' | 'timestamp'>): PaddockBellBroadcast {
  const entry: PaddockBellBroadcast = {
    ...broadcast,
    id: `bell-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
  if (typeof window !== 'undefined') {
    try {
      const existing = getStoredBellBroadcasts();
      const updated = [entry, ...existing].slice(0, 12);
      localStorage.setItem(BELL_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event('apex-boss-sync'));
    } catch {
      // ignore
    }
  }
  return entry;
}

export function getRaceWeekendMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(RACE_WEEKEND_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setRaceWeekendMode(active: boolean) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(RACE_WEEKEND_MODE_KEY, active ? 'true' : 'false');
    window.dispatchEvent(new Event('apex-boss-sync'));
  } catch {
    // ignore
  }
}
