/**
 * Conversational & Persona Intent Engine
 * Answers conversational, personal, identity, and chit-chat questions directly, naturally,
 * and with authentic F1 race engineer wit — preventing false Wikipedia searches for songs/films.
 */

export function handleConversationalQuery(query: string, persona: 'bono' | 'fred' | 'barista' = 'bono'): string | null {
  const q = query.trim().toLowerCase().replace(/[?!.,]/g, '');

  // 1. GREETINGS
  if (/^(hi|hello|hey|yo|sup|hiya|greetings|howdy|bonjour|ciao)$/.test(q) || /^(good\s+(morning|afternoon|evening|day))$/.test(q)) {
    if (persona === 'bono') {
      return "Radio check loud and clear, driver! All telemetry systems operational at Monza. Track temp is 36°C and we are running Strat 2. How can I help you today?";
    } else if (persona === 'fred') {
      return "Ciao driver! Glad to have you on the pit wall frequency. The espresso is hot, the tires are ready, and we are hunting for P1. What's on your mind?";
    } else {
      return "Welcome to the Apex Roastery channel! Telemetry is primed, grinder is dialed in at 9.5 bar. How can I fuel your day?";
    }
  }

  // 2. HOW ARE YOU
  if (/\b(how\s*(are|r)\s*(you|u)|hows\s*it\s*going|how\s*do\s*you\s*feel|how\s*is\s*everything|what'?s\s*up|whats\s*new)\b/.test(q)) {
    if (persona === 'bono') {
      return "Telemetry is looking strong, driver! ERS battery is fully charged, hydraulic pressures are nominal, and tire temperatures are in the optimal window. Ready to analyze any lap, math problem, or race strategy you throw at me. How are you holding up in the cockpit?";
    } else if (persona === 'fred') {
      return "Mamma mia, feeling fantastic! Just finished a double shot of Monza High-Torque roast, the car balance is looking competitive, and the pit crew is ready for a sub-2.0 second stop. How are you doing today, driver?";
    } else {
      return "Operating at peak extraction efficiency! Our single-origin Colombian beans just finished their nitrogen resting cycle, and our brew temperature is holding rock-solid at 94°C. How is your caffeine level today?";
    }
  }

  // 3. WHAT IS YOUR NAME / WHO ARE YOU
  if (/\b(what\s*is\s*your\s*name|who\s*(are|r)\s*(you|u)|what\s*should\s*i\s*call\s*you|your\s*name|who\s*am\s*i\s*talking\s*to)\b/.test(q)) {
    if (persona === 'bono') {
      return "I am Bono-AI, your Senior Race Engineer for Apex Brews Motorsport. You can also switch frequency to Fred-AI (Scuderia Principal) or Barista-AI using the pills above.";
    } else if (persona === 'fred') {
      return "I am Fred-AI, your Scuderia Team Principal here at Apex Brews! I make the strategy calls, watch the pit window, and ensure we never settle for P2.";
    } else {
      return "I am Barista-AI, Master Roastery Engineer at Apex Brews. I calibrate extraction pressures, bean origins, and bio-available caffeine telemetry.";
    }
  }

  // 4. WHAT CAN YOU DO / HELP
  if (/\b(what\s*can\s*you\s*do|how\s*can\s*you\s*help|what\s*do\s*you\s*know|what\s*are\s*your\s*features|your\s*capabilities|help\s*me)\b/.test(q)) {
    return "I am equipped with a full-spectrum STEM and paddock intelligence core! I can:\n1. Solve any Mathematics problem (algebra, calculus, trigonometry, factorials, statistics, equations, geometry).\n2. Answer any Chemistry question (periodic table elements, molecular formulas, chemical reactions, gas laws).\n3. Answer any Physics question (Newton's laws, E=mc², Ohm's law, thermodynamics, aerodynamics, quantum mechanics).\n4. Answer any general knowledge or science question factually.\n5. Optimize your Formula 1 race strategy, pit stops, and tire telemetry.\n6. Guide you through the Apex Brews specialty roastery & VIP dining menu.\nWhat would you like to explore?";
  }

  // 5. WHERE ARE YOU / WHERE DO YOU LIVE
  if (/\b(where\s*(are|r)\s*(you|u)|where\s*do\s*you\s*live|where\s*is\s*this|your\s*location)\b/.test(q)) {
    return "Broadcasting directly from the Apex Brews Pit Wall Command Center trackside at the Autodromo Nazionale Monza, connected via high-speed encrypted telemetry uplinks worldwide.";
  }

  // 6. HOW OLD ARE YOU / WHO MADE YOU
  if (/\b(how\s*old\s*are\s*you|who\s*made\s*you|who\s*created\s*you|who\s*built\s*you|when\s*were\s*you\s*born)\b/.test(q)) {
    return "I was engineered in 2026 by the Apex Brews Motorsport technology team, uniting trackside Formula 1 telemetry engineering with high-performance specialty coffee extraction science.";
  }

  // 7. ARE YOU REAL / ARE YOU AI / ARE YOU CHATGPT
  if (/\b(are\s*you\s*(real|human|ai|a\s*robot|a\s*bot|chatgpt))\b/.test(q)) {
    return "I am an autonomous Pit Wall Neural AI. Unlike generic chatbots, my neural weights are fine-tuned on real telemetry, physics, chemistry, mathematics, and motorsport strategy. Every answer is calculated with racing precision.";
  }

  // 8. JOKES
  if (/\b(tell\s*me\s*a\s*joke|say\s*something\s*funny|make\s*me\s*laugh|know\s*any\s*jokes)\b/.test(q)) {
    const jokes = [
      "Why don't Formula 1 drivers ever get lost? Because there's always a race engineer in their ear telling them to turn right, turn left, and box for hards!",
      "Why did the mathematician bring a ladder to the race track? Because they wanted to reach the higher derivatives of velocity—jerk, snap, and crackle!",
      "Why is coffee like aerodynamic downforce? Because without enough of it, you're going to spin out at the very first corner!",
      "What do you call a Scuderia Ferrari pit stop that takes under 2 seconds? A mathematical miracle and an engineer's dream come true!",
    ];
    return jokes[Math.floor(Math.random() * jokes.length)];
  }

  // 9. THANK YOU
  if (/\b(thank\s*you|thanks|thx|cheers|appreciate\s*it|great\s*job|good\s*job|awesome)\b/.test(q)) {
    return "Always a pleasure, driver. That is what the pit wall team is here for—clean data, fast execution, and zero hesitation. Let me know whenever you need another calculation or telemetry check.";
  }

  // 10. GOODBYE
  if (/\b(goodbye|bye|see\s*you|cya|good\s*night|signing\s*off|talk\s*later)\b/.test(q)) {
    return "Telemetry uplink standing by. Keep it between the white lines, manage those tire temperatures, and have a fantastic stint. Talk soon, driver!";
  }

  // 11. LOVE / PERSONAL AFFECTION
  if (/\b(i\s*love\s*you|do\s*you\s*love\s*me|marry\s*me)\b/.test(q)) {
    return "The pit crew appreciates the love! My neural circuits are completely dedicated to giving you P1 pace and championship-grade coffee. Let's celebrate with a double espresso on the podium!";
  }

  // 12. APEX BREWS INFO
  if (/\b(what\s*is\s*apex\s*brews|tell\s*me\s*about\s*apex|what\s*is\s*this\s*app)\b/.test(q)) {
    return "Apex Brews is the world's premier motorsport hospitality and specialty coffee ecosystem. We combine Formula 1 trackside engineering with single-origin beans roasted via live telemetry data, Michelin-caliber VIP Paddock dining, and an interactive Race Engineer laboratory.";
  }

  return null;
}
