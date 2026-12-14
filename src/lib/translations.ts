export type Language = 'en' | 'ro' | 'it' | 'fr';

export interface Translations {
  [key: string]: {
    en: string;
    ro: string;
    it: string;
    fr: string;
  };
}

export const translations: Translations = {
  // Navigation
  nav_home: {
    en: 'Home',
    ro: 'Acasă',
    it: 'Home',
    fr: 'Accueil',
  },
  nav_dining: {
    en: 'Dining & Bento',
    ro: 'Restaurant & Bento',
    it: 'Ristorante & Bento',
    fr: 'Restaurant & Bento',
  },
  nav_coffee: {
    en: 'Coffee Fuel',
    ro: 'Meniu Cafea',
    it: 'Caffè Paddock',
    fr: 'Café Paddock',
  },
  nav_lab: {
    en: 'Custom Blend Lab',
    ro: 'Laborator Blend',
    it: 'Laboratorio Miscele',
    fr: 'Laboratoire de Café',
  },
  nav_pitbox: {
    en: 'Pitbox Cart',
    ro: 'Coș Pitbox',
    it: 'Carrello Pitbox',
    fr: 'Panier Pitbox',
  },
  nav_vip_pass: {
    en: 'Superlicense',
    ro: 'Superlicență',
    it: 'Superlicenza',
    fr: 'Superlicence',
  },
  nav_kiosk: {
    en: 'Sim & TV Kiosk',
    ro: 'TV Kiosk & Sim',
    it: 'Chiosco TV & Sim',
    fr: 'Kiosque TV & Sim',
  },
  nav_blueprint: {
    en: 'Tomis 65 Plan',
    ro: 'Plan Tomis 65',
    it: 'Piano Tomis 65',
    fr: 'Plan Tomis 65',
  },

  // Restaurant & Takeout
  dining_hero_title: {
    en: 'GRAND PRIX HOSPITALITY & PADDOCK TAKEOUT',
    ro: 'OSPITALITATE GRAND PRIX & PADDOCK TAKEOUT CONSTANȚA',
    it: 'OSPITALITÀ GRAND PRIX & ASPORTO PADDOCK',
    fr: 'HOSPITALITÉ GRAND PRIX & PADDOCK À EMPORTER',
  },
  dining_hero_subtitle: {
    en: 'Precision culinary performance curated for racing drivers, sim athletes, and specialty coffee enthusiasts.',
    ro: 'Performanță culinară ventless creată pentru pasionații de motorsport și cafea de specialitate pe Bd. Tomis 65.',
    it: 'Prestazioni culinarie ad alta precisione per piloti, sim-driver e appassionati di caffè.',
    fr: 'Excellence culinaire conçue pour les pilotes, sim-racers et passionnés de café de spécialité.',
  },
  tab_table_dining: {
    en: 'Table Dining Experience',
    ro: 'Servire la Masă (Tomis 65)',
    it: 'Esperienza Tavolo',
    fr: 'Expérience à Table',
  },
  tab_paddock_takeout: {
    en: 'Paddock Box Takeout',
    ro: 'Paddock Box la Pachet',
    it: 'Box Paddock Asporto',
    fr: 'Paddock Box à Emporter',
  },
  btn_build_bento: {
    en: 'BUILD 3-COURSE PADDOCK BENTO BOX',
    ro: 'CONFIGUREAZĂ PADDOCK BENTO BOX (3 FELURI)',
    it: 'COMPONI BENTO BOX 3 PORTATE',
    fr: 'CRÉER BENTO BOX 3 PLATS',
  },
  btn_book_table: {
    en: 'BOOK VIP TABLE',
    ro: 'REZERVĂ MASĂ / SIMULATOR',
    it: 'PRENOTA TAVOLO VIP',
    fr: 'RÉSERVER TABLE VIP',
  },
  btn_pack_box: {
    en: 'PACK IN BOX',
    ro: 'ADAUGĂ ÎN CUTIE',
    it: 'METTI NEL BOX',
    fr: 'AJOUTER AU BOX',
  },
  btn_order_dish: {
    en: 'ORDER DISH',
    ro: 'COMANDĂ PREPARAT',
    it: 'ORDINA PIATTO',
    fr: 'COMMANDER LE PLAT',
  },

  // Coffee & Menu
  coffee_hero_title: {
    en: 'PRECISION-ROASTED MOTORSPORT COFFEE',
    ro: 'CAFEA DE SPECIALITATE & SIM RACING • BD. TOMIS 65',
    it: 'CAFFÈ MOTORSPORT AD ALTA PRECISIONE',
    fr: 'CAFÉ MOTORSPORT DE HAUTE PRECISION',
  },
  coffee_hero_subtitle: {
    en: 'Engineered for peak cognitive focus and reaction times. Telemetry-controlled roasting profiles.',
    ro: 'Calibrată pentru focus maxim și timpi de reacție de top pe simulator. Comandă direct la masa ta prin cod QR.',
    it: 'Progettato per la massima concentrazione e tempi di reazione. Profili di tostatura telemetrici.',
    fr: 'Conçu pour une concentration et des temps de réaction optimaux. Profils de torréfaction télémétriques.',
  },
  menu_add_to_order: {
    en: 'Add to Order',
    ro: 'Adaugă în Comandă',
    it: 'Aggiungi all\'Ordine',
    fr: 'Ajouter à la Commande',
  },
  menu_added: {
    en: 'Added to Pitbox!',
    ro: 'Adăugat în Pitbox!',
    it: 'Aggiunto al Pitbox!',
    fr: 'Ajouté au Pitbox !',
  },
  menu_table_banner: {
    en: 'TABLE QR ORDERING • BD. TOMIS 65 CONSTANȚA',
    ro: 'COMANDĂ LA MASĂ QR • BD. TOMIS NR. 65 CONSTANȚA',
    it: 'ORDINE AL TAVOLO QR • BD. TOMIS 65 COSTANZA',
    fr: 'COMMANDE À TABLE QR • BD. TOMIS 65 CONSTANȚA',
  },
  menu_select_table: {
    en: 'Select Your Table / Sim Rig',
    ro: 'Alege Masa / Simulatorul Tău',
    it: 'Seleziona il Tuo Tavolo / Sim',
    fr: 'Sélectionnez Votre Table / Sim',
  },

  // Telemetry Bar
  telemetry_green_flag: {
    en: 'GREEN FLAG • TRACK OPTIMAL',
    ro: 'STEAG VERDE • CIRCUIT OPTIM (TOMIS 65)',
    it: 'BANDIERA VERDE • PISTA OTTIMALE',
    fr: 'DRAPEAU VERT • PISTE OPTIMALE',
  },
  telemetry_track_temp: {
    en: 'Track Temp',
    ro: 'Temp Pista',
    it: 'Temp Pista',
    fr: 'Temp Piste',
  },
  telemetry_air_temp: {
    en: 'Air Temp',
    ro: 'Temp Aer',
    it: 'Temp Aria',
    fr: 'Temp Air',
  },
  telemetry_pit_window: {
    en: 'Pit Window',
    ro: 'Fereastră Pit',
    it: 'Finestra Pit',
    fr: 'Fenêtre Pit',
  },

  // Loyalty & Wallet
  superlicense_title: {
    en: 'APEX DRIVER SUPERLICENSE',
    ro: 'SUPERLICENȚĂ PILOT APEX',
    it: 'SUPERLICENZA PILOTA APEX',
    fr: 'SUPERLICENCE PILOTE APEX',
  },
  wallet_save_pass: {
    en: 'SAVE TO WALLET',
    ro: 'SALVEAZĂ ÎN WALLET',
    it: 'SALVA NEL WALLET',
    fr: 'AJOUTER AU WALLET',
  },
  secret_menu_badge: {
    en: 'WORLD CHAMPION EXCLUSIVE',
    ro: 'EXCLUSIV CAMPION MONDIAL',
    it: 'ESCLUSIVA CAMPIONE DEL MONDO',
    fr: 'EXCLUSIVITÉ CHAMPION DU MONDE',
  },
};
