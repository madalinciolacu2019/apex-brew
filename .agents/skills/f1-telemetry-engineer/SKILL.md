---
name: f1-telemetry-engineer
description: Motorsport aerodynamics, pit stop telemetry calculations, tire degradation modeling, weather condition strategies, delta timing towers, and live race center logic. Use when developing motorsport features, telemetry HUDs, or race strategy calculators.
---

# F1 Telemetry & Race Engineering Skill

This skill provides domain expertise in Formula 1 engineering, telemetry data structures, pit strategy mathematics, and live timing HUD architecture.

## Telemetry Metrics & Calculations

1. **Delta & Sector Timing**:
   - Lap times formatted in standard FIA format: `M:SS.mmm` (e.g. `1:14.281`).
   - Sector deltas colored dynamically: Purple (`#A855F7`) for overall fastest, Green (`#22C55E`) for personal best, Yellow (`#EAB308`) for slower.

2. **Tire Compound Degradation Physics**:
   - **Soft (C5/C4 - Red)**: High initial grip (+1.2s/lap), rapid degradation curve (`deg = 0.08 * laps^1.4`).
   - **Medium (C3 - Yellow)**: Balanced pace (+0.6s/lap), linear degradation (`deg = 0.04 * laps`).
   - **Hard (C2/C1 - White)**: Endurance pace (baseline), low degradation (`deg = 0.015 * laps`).
   - **Intermediate (Green)**: Optimal damp track (standing water < 2mm).
   - **Wet (Blue)**: Extreme rain evacuation (standing water > 4mm).

3. **Pit Stop Window Optimization**:
   - Undercut delta calculation: `Delta = PitLoss (approx 21.5s) - OutlapDelta`.
   - Box window dynamically adjusted based on virtual safety car (VSC = ~12s pit loss) or full safety car (SC = ~14s pit loss).

4. **Dynamic Weather Matrix**:
   - Track temperature correlation with tire graining & coffee roast extraction thermodynamics.
