import { f1Races, F1Race, parseLocalDate } from './f1Calendar';

export interface GpRoastDrop {
  round: number;
  raceName: string;
  location: string;
  track: string;
  countryCode: string;
  roastName: string;
  beanOrigin: string;
  roastLevel: 'Light Aero' | 'Medium Apex' | 'Dark Downforce';
  tastingNotes: string[];
  altitude: string;
  process: string;
  dispatchDate: string; // Typically 5-6 days before Friday FP1
  raceStartDate: string;
  isUpcoming: boolean;
  isCurrent: boolean;
}

// 24 Curated Grand Prix Roasts matched geographically and thematically to each circuit
export const gpRoastsData: Omit<GpRoastDrop, 'isUpcoming' | 'isCurrent' | 'dispatchDate' | 'raceStartDate'>[] = [
  {
    round: 1,
    raceName: "Australian Grand Prix",
    location: "Melbourne, Australia",
    track: "Albert Park Circuit",
    countryCode: "AU",
    roastName: "Apex Flat White Reserve",
    beanOrigin: "Papua New Guinea Highlands & Colombia",
    roastLevel: "Medium Apex",
    tastingNotes: ["Macadamia", "Caramelized Brown Sugar", "Golden Honey"],
    altitude: "1,600m - 1,900m",
    process: "Washed & Sun-Dried"
  },
  {
    round: 2,
    raceName: "Chinese Grand Prix",
    location: "Shanghai, China",
    track: "Shanghai International Circuit",
    countryCode: "CN",
    roastName: "Yunnan Dragon Turbo Roast",
    beanOrigin: "Yunnan Baoshan Estate",
    roastLevel: "Light Aero",
    tastingNotes: ["Jasmine Blossoms", "Bergamot", "Plum Crisp"],
    altitude: "1,550m",
    process: "Anaerobic Natural"
  },
  {
    round: 3,
    raceName: "Japanese Grand Prix",
    location: "Suzuka, Japan",
    track: "Suzuka International Racing Course",
    countryCode: "JP",
    roastName: "Esses 130R Geisha Micro-Lot",
    beanOrigin: "Panama Boquete (Finished in Japanese Mizunara Oak)",
    roastLevel: "Light Aero",
    tastingNotes: ["White Peach", "Yuzu", "Silky Florals"],
    altitude: "1,800m",
    process: "Double Fermentation Washed"
  },
  {
    round: 4,
    raceName: "Bahrain Grand Prix",
    location: "Sakhir, Bahrain",
    track: "Bahrain International Circuit",
    countryCode: "BH",
    roastName: "Desert Night Qahwa Blend",
    beanOrigin: "Yemen Haraz Mocca & Ethiopia Yirgacheffe",
    roastLevel: "Medium Apex",
    tastingNotes: ["Cardamom Spark", "Dried Dates", "Dark Fig"],
    altitude: "2,200m",
    process: "Traditional Raised Beds"
  },
  {
    round: 5,
    raceName: "Saudi Arabian Grand Prix",
    location: "Jeddah, Saudi Arabia",
    track: "Jeddah Corniche Circuit",
    countryCode: "SA",
    roastName: "High-Speed Corniche Dark Roast",
    beanOrigin: "Ethiopia Guji & Guatemala Antigua",
    roastLevel: "Dark Downforce",
    tastingNotes: ["Cocoa Nibs", "Blood Orange", "Toasted Cacao"],
    altitude: "1,950m",
    process: "Natural"
  },
  {
    round: 6,
    raceName: "Miami Grand Prix",
    location: "Miami, United States",
    track: "Miami International Autodrome",
    countryCode: "US",
    roastName: "South Beach Nitro Colada",
    beanOrigin: "Costa Rica Tarrazú & Colombia Huila",
    roastLevel: "Light Aero",
    tastingNotes: ["Toasted Coconut", "Meyer Lemon", "Cane Sugar"],
    altitude: "1,700m",
    process: "Honey Process"
  },
  {
    round: 7,
    raceName: "Canadian Grand Prix",
    location: "Montreal, Canada",
    track: "Circuit Gilles Villeneuve",
    countryCode: "CA",
    roastName: "Wall of Champions Maple Bourbon",
    beanOrigin: "Guatemala Huehuetenango",
    roastLevel: "Medium Apex",
    tastingNotes: ["Quebec Maple", "Bourbon Vanilla", "Pecan Crunch"],
    altitude: "1,850m",
    process: "Bourbon-Cask Conditioned"
  },
  {
    round: 8,
    raceName: "Monaco Grand Prix",
    location: "Monte Carlo, Monaco",
    track: "Circuit de Monaco",
    countryCode: "MC",
    roastName: "Casino Square Diamond Reserve",
    beanOrigin: "Jamaica Blue Mountain & Gesha Village",
    roastLevel: "Light Aero",
    tastingNotes: ["Sweet Tangerine", "Champagne Sparkle", "Silky Cocoa"],
    altitude: "2,000m",
    process: "Slow Washed"
  },
  {
    round: 9,
    raceName: "Spanish Grand Prix",
    location: "Barcelona, Spain",
    track: "Circuit de Barcelona-Catalunya",
    countryCode: "ES",
    roastName: "Montmeló Cortado Intense",
    beanOrigin: "El Salvador Pacamara",
    roastLevel: "Dark Downforce",
    tastingNotes: ["Dark Chocolate Truffle", "Roasted Almond", "Black Cherry"],
    altitude: "1,600m",
    process: "Washed"
  },
  {
    round: 10,
    raceName: "Austrian Grand Prix",
    location: "Spielberg, Austria",
    track: "Red Bull Ring",
    countryCode: "AT",
    roastName: "Styrian Alpine Vienna Roast",
    beanOrigin: "Peru Chanchamayo & Honduras Marcala",
    roastLevel: "Medium Apex",
    tastingNotes: ["Almond Nougat", "Apricot Jam", "Milk Chocolate"],
    altitude: "1,750m",
    process: "Fully Washed"
  },
  {
    round: 11,
    raceName: "British Grand Prix",
    location: "Silverstone, Great Britain",
    track: "Silverstone Circuit",
    countryCode: "GB",
    roastName: "Copse 290kph Turbo Fuel",
    beanOrigin: "Kenya Nyeri AA Single Origin",
    roastLevel: "Light Aero",
    tastingNotes: ["Blackcurrant", "Grapefruit Zest", "Cranberry Tart"],
    altitude: "1,900m",
    process: "Double Washed Kenya Style"
  },
  {
    round: 12,
    raceName: "Belgian Grand Prix",
    location: "Spa-Francorchamps, Belgium",
    track: "Circuit de Spa-Francorchamps",
    countryCode: "BE",
    roastName: "Eau Rouge Praline Espresso",
    beanOrigin: "Rwanda Lake Kivu & Brazil Cerrado",
    roastLevel: "Dark Downforce",
    tastingNotes: ["Belgian Dark Praline", "Roasted Hazelnut", "Black Forest Molasses"],
    altitude: "1,800m",
    process: "Natural & Washed Blend"
  },
  {
    round: 13,
    raceName: "Hungarian Grand Prix",
    location: "Mogyoród, Hungary",
    track: "Hungaroring",
    countryCode: "HU",
    roastName: "Danube Summer Glaze",
    beanOrigin: "Ethiopia Sidama",
    roastLevel: "Light Aero",
    tastingNotes: ["Wild Strawberry", "Peach Nectar", "Honeyed Lavender"],
    altitude: "2,050m",
    process: "Natural Raised Bed"
  },
  {
    round: 14,
    raceName: "Dutch Grand Prix",
    location: "Zandvoort, Netherlands",
    track: "Circuit Zandvoort",
    countryCode: "NL",
    roastName: "Tarzan Corner Speculaas Spiced",
    beanOrigin: "Indonesia Sumatra Mandheling",
    roastLevel: "Dark Downforce",
    tastingNotes: ["Cinnamon Speculaas", "Cedar", "Rich Dark Molasses"],
    altitude: "1,500m",
    process: "Wet-Hulled (Giling Basah)"
  },
  {
    round: 15,
    raceName: "Italian Grand Prix",
    location: "Monza, Italy",
    track: "Autodromo Nazionale Monza",
    countryCode: "IT",
    roastName: "Temple of Speed Superleggera Espresso",
    beanOrigin: "Brazil Mogiana & Ethiopia Djimmah",
    roastLevel: "Dark Downforce",
    tastingNotes: ["99% Extra Dark Chocolate", "Spiced Tobacco", "Dense Crema Velvet"],
    altitude: "1,200m - 1,700m",
    process: "Traditional Italian Paddock Roasting"
  },
  {
    round: 16,
    raceName: "Madrid Grand Prix",
    location: "Madrid, Spain",
    track: "Madrid Street Circuit",
    countryCode: "ES",
    roastName: "Gran Vía Horchata Roast",
    beanOrigin: "Guatemala Antigua & Nicaragua",
    roastLevel: "Medium Apex",
    tastingNotes: ["Tigernut Sweetness", "Cinnamon Bark", "Praline"],
    altitude: "1,650m",
    process: "Honey Washed"
  },
  {
    round: 17,
    raceName: "Azerbaijan Grand Prix",
    location: "Baku, Azerbaijan",
    track: "Baku City Circuit",
    countryCode: "AZ",
    roastName: "Old City Castle Slipstream",
    beanOrigin: "Turkey & Colombia Huila Reserve",
    roastLevel: "Dark Downforce",
    tastingNotes: ["Pomegranate Molasses", "Roasted Walnut", "Dark Toffee"],
    altitude: "1,700m",
    process: "Extended Maceration"
  },
  {
    round: 18,
    raceName: "Singapore Grand Prix",
    location: "Marina Bay, Singapore",
    track: "Marina Bay Street Circuit",
    countryCode: "SG",
    roastName: "Night Race Humidity Overdrive",
    beanOrigin: "Vietnam Da Lat Robusta & Arabica Blend",
    roastLevel: "Dark Downforce",
    tastingNotes: ["Condensed Milk Caramel", "Smoked Cedar", "Heavy Cocoa"],
    altitude: "1,500m",
    process: "Butter-Roasted Micro Batch"
  },
  {
    round: 19,
    raceName: "United States Grand Prix",
    location: "Austin, United States",
    track: "Circuit of the Americas",
    countryCode: "US",
    roastName: "Turn 1 Lonestar Mesquite",
    beanOrigin: "Mexico Chiapas & Texas Pecan Essence",
    roastLevel: "Medium Apex",
    tastingNotes: ["Smoked Brown Sugar", "Roasted Pecan", "Wild Blackberry"],
    altitude: "1,600m",
    process: "Washed"
  },
  {
    round: 20,
    raceName: "Mexican Grand Prix",
    location: "Mexico City, Mexico",
    track: "Autódromo Hermanos Rodríguez",
    countryCode: "MX",
    roastName: "Foro Sol Cinnamon Mocha",
    beanOrigin: "Mexico Oaxaca High Altitude",
    roastLevel: "Dark Downforce",
    tastingNotes: ["Mexican Ceylon Cinnamon", "Dark Cocoa", "Chili Sparkle"],
    altitude: "2,100m",
    process: "Traditional Washed"
  },
  {
    round: 21,
    raceName: "São Paulo Grand Prix",
    location: "São Paulo, Brazil",
    track: "Autódromo José Carlos Pace (Interlagos)",
    countryCode: "BR",
    roastName: "Senna ‘S’ Cerrado Mineiro Single Estate",
    beanOrigin: "Brazil Minas Gerais Single Estate",
    roastLevel: "Medium Apex",
    tastingNotes: ["Roasted Peanut", "Creamy Toffee", "Milk Chocolate Bar"],
    altitude: "1,250m",
    process: "Pulped Natural"
  },
  {
    round: 22,
    raceName: "Las Vegas Grand Prix",
    location: "Las Vegas, United States",
    track: "Las Vegas Strip Circuit",
    countryCode: "US",
    roastName: "Neon Strip High Roller",
    beanOrigin: "Colombia Pink Bourbon",
    roastLevel: "Light Aero",
    tastingNotes: ["Passion Fruit", "Cotton Candy", "Champagne Acid"],
    altitude: "1,900m",
    process: "Koji Fermented Washed"
  },
  {
    round: 23,
    raceName: "Qatar Grand Prix",
    location: "Lusail, Qatar",
    track: "Lusail International Circuit",
    countryCode: "QA",
    roastName: "Lusail Night Apex Spiced",
    beanOrigin: "Ethiopia Guji & Cardamom Pods",
    roastLevel: "Medium Apex",
    tastingNotes: ["Wild Jasmine", "Sweet Cardamom", "Golden Raisins"],
    altitude: "2,000m",
    process: "Natural Sun Dried"
  },
  {
    round: 24,
    raceName: "Abu Dhabi Grand Prix",
    location: "Yas Island, Abu Dhabi",
    track: "Yas Marina Circuit",
    countryCode: "AE",
    roastName: "Yas Marina Finale 24K Gold Dust",
    beanOrigin: "Panama Geisha Private Reserve",
    roastLevel: "Light Aero",
    tastingNotes: ["White Florals", "Mango Puree", "Silky Champagne Finish"],
    altitude: "1,950m",
    process: "Anaerobic Thermal Shock"
  }
];

export function getFullRoastCalendar(referenceDate: Date = new Date()): GpRoastDrop[] {
  const refTime = referenceDate.getTime();

  return f1Races.map((race) => {
    const meta = gpRoastsData.find(d => d.round === race.round) || {
      round: race.round,
      raceName: race.name,
      location: race.location,
      track: race.track,
      countryCode: "F1",
      roastName: `${race.name} Special Reserve`,
      beanOrigin: "Select Grand Prix Single Origin",
      roastLevel: "Medium Apex",
      tastingNotes: ["Dark Chocolate", "Caramel", "Citrus Spark"],
      altitude: "1,800m",
      process: "Specialty Washed"
    };

    const startDate = parseLocalDate(race.startDate, "00:00:00");
    const endDate = parseLocalDate(race.endDate, "23:59:59");
    const dispatchDateObj = new Date(startDate.getTime() - (6 * 24 * 60 * 60 * 1000));
    const dispatchDateStr = dispatchDateObj.toISOString().split('T')[0];

    const isCurrent = refTime >= dispatchDateObj.getTime() && refTime <= endDate.getTime();
    const isUpcoming = refTime < dispatchDateObj.getTime();

    return {
      ...meta,
      raceName: race.name,
      location: race.location,
      track: race.track,
      dispatchDate: dispatchDateStr,
      raceStartDate: race.startDate,
      isCurrent,
      isUpcoming
    };
  });
}

export function getCurrentOrNextRoastDrop(referenceDate: Date = new Date()): {
  current: GpRoastDrop | null;
  next: GpRoastDrop | null;
} {
  const calendar = getFullRoastCalendar(referenceDate);
  const current = calendar.find(c => c.isCurrent) || null;
  const next = calendar.find(c => c.isUpcoming) || calendar[0];

  return { current, next };
}
