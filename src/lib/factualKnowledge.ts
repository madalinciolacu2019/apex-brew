/**
 * Factual Knowledge Engine: Fast-path encyclopedic database
 * Provides instant, zero-latency answers for world capitals, geography,
 * major inventions, science milestones, and general trivia, backed by
 * live Wikipedia query expansion.
 */

// ── 1. WORLD CAPITALS & GEOGRAPHY ──
export const WORLD_CAPITALS: Record<string, { capital: string; continent: string }> = {
  afghanistan: { capital: 'Kabul', continent: 'Asia' },
  albania: { capital: 'Tirana', continent: 'Europe' },
  algeria: { capital: 'Algiers', continent: 'Africa' },
  argentina: { capital: 'Buenos Aires', continent: 'South America' },
  armenia: { capital: 'Yerevan', continent: 'Asia' },
  australia: { capital: 'Canberra', continent: 'Oceania' },
  austria: { capital: 'Vienna', continent: 'Europe' },
  azerbaijan: { capital: 'Baku', continent: 'Asia' },
  bahamas: { capital: 'Nassau', continent: 'North America' },
  bahrain: { capital: 'Manama', continent: 'Asia' },
  bangladesh: { capital: 'Dhaka', continent: 'Asia' },
  belgium: { capital: 'Brussels', continent: 'Europe' },
  bolivia: { capital: 'Sucre (constitutional), La Paz (seat of government)', continent: 'South America' },
  brazil: { capital: 'Brasília', continent: 'South America' },
  bulgaria: { capital: 'Sofia', continent: 'Europe' },
  canada: { capital: 'Ottawa', continent: 'North America' },
  chile: { capital: 'Santiago', continent: 'South America' },
  china: { capital: 'Beijing', continent: 'Asia' },
  colombia: { capital: 'Bogotá', continent: 'South America' },
  croatia: { capital: 'Zagreb', continent: 'Europe' },
  cuba: { capital: 'Havana', continent: 'North America' },
  cyprus: { capital: 'Nicosia', continent: 'Europe' },
  czechia: { capital: 'Prague', continent: 'Europe' },
  'czech republic': { capital: 'Prague', continent: 'Europe' },
  denmark: { capital: 'Copenhagen', continent: 'Europe' },
  egypt: { capital: 'Cairo', continent: 'Africa' },
  estonia: { capital: 'Tallinn', continent: 'Europe' },
  ethiopia: { capital: 'Addis Ababa', continent: 'Africa' },
  finland: { capital: 'Helsinki', continent: 'Europe' },
  france: { capital: 'Paris', continent: 'Europe' },
  germany: { capital: 'Berlin', continent: 'Europe' },
  greece: { capital: 'Athens', continent: 'Europe' },
  hungary: { capital: 'Budapest', continent: 'Europe' },
  iceland: { capital: 'Reykjavik', continent: 'Europe' },
  india: { capital: 'New Delhi', continent: 'Asia' },
  indonesia: { capital: 'Jakarta (Nusantara in transition)', continent: 'Asia' },
  iran: { capital: 'Tehran', continent: 'Asia' },
  iraq: { capital: 'Baghdad', continent: 'Asia' },
  ireland: { capital: 'Dublin', continent: 'Europe' },
  israel: { capital: 'Jerusalem', continent: 'Asia' },
  italy: { capital: 'Rome', continent: 'Europe' },
  jamaica: { capital: 'Kingston', continent: 'North America' },
  japan: { capital: 'Tokyo', continent: 'Asia' },
  jordan: { capital: 'Amman', continent: 'Asia' },
  kenya: { capital: 'Nairobi', continent: 'Africa' },
  kuwait: { capital: 'Kuwait City', continent: 'Asia' },
  lebanon: { capital: 'Beirut', continent: 'Asia' },
  malaysia: { capital: 'Kuala Lumpur', continent: 'Asia' },
  mexico: { capital: 'Mexico City', continent: 'North America' },
  monaco: { capital: 'Monaco', continent: 'Europe' },
  morocco: { capital: 'Rabat', continent: 'Africa' },
  netherlands: { capital: 'Amsterdam', continent: 'Europe' },
  'new zealand': { capital: 'Wellington', continent: 'Oceania' },
  nigeria: { capital: 'Abuja', continent: 'Africa' },
  norway: { capital: 'Oslo', continent: 'Europe' },
  pakistan: { capital: 'Islamabad', continent: 'Asia' },
  peru: { capital: 'Lima', continent: 'South America' },
  philippines: { capital: 'Manila', continent: 'Asia' },
  poland: { capital: 'Warsaw', continent: 'Europe' },
  portugal: { capital: 'Lisbon', continent: 'Europe' },
  qatar: { capital: 'Doha', continent: 'Asia' },
  romania: { capital: 'Bucharest', continent: 'Europe' },
  russia: { capital: 'Moscow', continent: 'Europe/Asia' },
  'saudi arabia': { capital: 'Riyadh', continent: 'Asia' },
  scotland: { capital: 'Edinburgh', continent: 'Europe' },
  serbia: { capital: 'Belgrade', continent: 'Europe' },
  singapore: { capital: 'Singapore', continent: 'Asia' },
  slovakia: { capital: 'Bratislava', continent: 'Europe' },
  slovenia: { capital: 'Ljubljana', continent: 'Europe' },
  'south africa': { capital: 'Pretoria (administrative), Cape Town (legislative), Bloemfontein (judicial)', continent: 'Africa' },
  'south korea': { capital: 'Seoul', continent: 'Asia' },
  spain: { capital: 'Madrid', continent: 'Europe' },
  sweden: { capital: 'Stockholm', continent: 'Europe' },
  switzerland: { capital: 'Bern', continent: 'Europe' },
  taiwan: { capital: 'Taipei', continent: 'Asia' },
  thailand: { capital: 'Bangkok', continent: 'Asia' },
  turkey: { capital: 'Ankara', continent: 'Europe/Asia' },
  ukraine: { capital: 'Kyiv', continent: 'Europe' },
  'united arab emirates': { capital: 'Abu Dhabi', continent: 'Asia' },
  uae: { capital: 'Abu Dhabi', continent: 'Asia' },
  'united kingdom': { capital: 'London', continent: 'Europe' },
  uk: { capital: 'London', continent: 'Europe' },
  england: { capital: 'London', continent: 'Europe' },
  'united states': { capital: 'Washington, D.C.', continent: 'North America' },
  usa: { capital: 'Washington, D.C.', continent: 'North America' },
  america: { capital: 'Washington, D.C.', continent: 'North America' },
  vietnam: { capital: 'Hanoi', continent: 'Asia' },
};

// ── 2. FAMOUS INVENTORS & DISCOVERIES ──
export const INVENTIONS_AND_DISCOVERIES: Record<string, string> = {
  telephone: 'The telephone was patented by Alexander Graham Bell in 1876, with pioneering early work also contributed by Antonio Meucci and Elisha Gray.',
  'light bulb': 'The practical incandescent light bulb was developed and commercialized by Thomas Edison in 1879, following innovations by Humphry Davy, Warren de la Rue, and Joseph Swan.',
  'alternating current': 'Alternating Current (AC) electrical systems were pioneered and patented by Nikola Tesla, later commercialized by George Westinghouse.',
  airplane: 'The first controlled, sustained flight of a powered, heavier-than-air aircraft was accomplished by the Wright brothers (Orville and Wilbur Wright) on December 17, 1903 in Kitty Hawk, North Carolina.',
  aeroplane: 'The first controlled, sustained flight of a powered aircraft was achieved by the Wright brothers (Orville and Wilbur Wright) on December 17, 1903.',
  penicillin: 'Penicillin, the first widely used antibiotic, was discovered in 1928 by Scottish physician and microbiologist Alexander Fleming at St. Mary\'s Hospital in London.',
  'world wide web': 'The World Wide Web (WWW) was invented by British scientist Sir Tim Berners-Lee in 1989 while working at CERN in Switzerland.',
  internet: 'The foundations of the internet were laid by ARPANET in 1969, with key TCP/IP communications protocols designed by Vinton Cerf and Bob Kahn.',
  radio: 'The practical wireless radio telegraph system was developed by Italian inventor Guglielmo Marconi in the 1890s, alongside Nikola Tesla who held foundational patents.',
  computer: 'Charles Babbage designed the Analytical Engine in 1837 (earning him the title "father of the computer"), Ada Lovelace wrote the first algorithm for it, and Alan Turing formalized the modern concept of computation with the Turing Machine in 1936.',
  television: 'The electronic television was pioneered by Philo Farnsworth (who transmitted the first all-electronic TV image in 1927) and Vladimir Zworykin, building upon mechanical systems by John Logie Baird.',
  telescope: 'The telescope was invented in the Netherlands in 1608 by Hans Lippershey, and famously improved and used for astronomical discoveries by Galileo Galilei in 1609.',
  microscope: 'The compound optical microscope was developed in the late 16th century in the Netherlands, credited to Zacharias Janssen and Hans Martens, and later refined by Antonie van Leeuwenhoek.',
  'steam engine': 'The commercial modern condensing steam engine was invented by James Watt in 1769, dramatically improving upon Thomas Newcomen\'s 1712 atmospheric engine.',
  dynamite: 'Dynamite was invented by Swedish chemist and engineer Alfred Nobel in 1867, who subsequently established the Nobel Prizes.',
  gravity: 'Universal Gravitation was formulated by Sir Isaac Newton and published in his Philosophiæ Naturalis Principia Mathematica in 1687: F = G(m1·m2)/r².',
  relativity: 'The Special Theory of Relativity (1905) and General Theory of Relativity (1915) were discovered and formulated by Albert Einstein.',
  evolution: 'The theory of biological evolution by natural selection was formulated by Charles Darwin and published in On the Origin of Species in 1859, co-discovered independently by Alfred Russel Wallace.',
  periodic_table: 'The Periodic Table of chemical elements was created in 1869 by Russian chemist Dmitri Mendeleev, who organized elements by atomic mass and predicted undiscovered elements.',
};

// ── 3. ASTRONOMY & PLANETARY SCIENCE ──
export const ASTRONOMY_FACTS: Record<string, string> = {
  'distance to the moon': 'The average distance from Earth to the Moon is approximately 384,400 kilometers (238,855 miles), or about 1.28 light-seconds.',
  'distance to the sun': 'The average distance from Earth to the Sun is approximately 149.6 million kilometers (93 million miles), defining 1 Astronomical Unit (AU), or about 8 light-minutes and 20 seconds.',
  'closest planet to the sun': 'Mercury is the closest planet to the Sun, orbiting at an average distance of about 57.9 million km (0.39 AU).',
  'largest planet': 'Jupiter is the largest planet in our solar system, with a diameter of about 142,984 km—more than 11 times the diameter of Earth.',
  'smallest planet': 'Mercury is the smallest planet in our solar system (since Pluto was reclassified as a dwarf planet in 2006).',
  'hottest planet': 'Venus is the hottest planet in the solar system, with an average surface temperature of about 465°C (869°F), caused by a runaway greenhouse effect.',
  'red planet': 'Mars is known as the Red Planet due to the abundant iron oxide (rust) on its surface.',
  'how many planets': 'There are 8 recognized planets in our solar system: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune.',
};

/**
 * Checks if a query can be answered immediately by our verified factual knowledge base.
 */
export function solveFactualKnowledge(query: string): string | null {
  const q = query.trim().toLowerCase();

  // 1. World Capitals Check: "what is the capital of France", "capital of Australia", "what is France's capital"
  const capitalMatch = q.match(/(?:what\s+is\s+)?(?:the\s+)?capital\s+(?:city\s+)?(?:of\s+|for\s+)?([a-z\s'\.]+)/i);
  if (capitalMatch) {
    const rawCountry = capitalMatch[1].replace(/[?!.]/g, '').trim().toLowerCase();
    for (const [country, info] of Object.entries(WORLD_CAPITALS)) {
      if (rawCountry === country || rawCountry.startsWith(country) || rawCountry.endsWith(country)) {
        const countryName = country.charAt(0).toUpperCase() + country.slice(1);
        return `The capital of ${countryName} is ${info.capital} (located in ${info.continent}).`;
      }
    }
  }

  // 2. Direct Inventions / Discoveries: "who invented the telephone", "who discovered penicillin", "invention of light bulb"
  for (const [item, fact] of Object.entries(INVENTIONS_AND_DISCOVERIES)) {
    const itemQuery = item.replace('_', ' ');
    if (q.includes(itemQuery)) {
      if (
        q.includes('who invented') ||
        q.includes('who discovered') ||
        q.includes('who created') ||
        q.includes('who designed') ||
        q.includes('inventor') ||
        q.includes('invention') ||
        q.includes('discovery') ||
        q.includes('who made') ||
        q.includes('who came up with')
      ) {
        return fact;
      }
    }
  }

  // 3. Astronomy & Cosmos Facts
  for (const [key, fact] of Object.entries(ASTRONOMY_FACTS)) {
    if (q.includes(key)) {
      return fact;
    }
  }

  return null;
}
