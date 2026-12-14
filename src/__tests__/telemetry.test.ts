/**
 * Unit tests for F1 Telemetry & Tire Degradation Math
 */

export function calculateTireGrip(compound: 'soft' | 'medium' | 'hard', laps: number): number {
  let degRate = 0.04;
  if (compound === 'soft') degRate = 0.08;
  if (compound === 'hard') degRate = 0.015;

  const wear = Math.min(100, Math.max(0, degRate * Math.pow(laps, 1.2) * 10));
  return Math.max(0, +(100 - wear).toFixed(1));
}

export function formatLapTime(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  return `${minutes}:${seconds.toString().padStart(2, '0')}.${millis.toString().padStart(3, '0')}`;
}

// Basic self-validation assertion runner
export function runTelemetryTests() {
  const tests = [
    {
      name: 'Format 74281ms to 1:14.281',
      pass: formatLapTime(74281) === '1:14.281',
    },
    {
      name: 'Soft tire degrades faster than hard tire after 10 laps',
      pass: calculateTireGrip('soft', 10) < calculateTireGrip('hard', 10),
    },
    {
      name: 'Tire grip stays within 0% to 100% boundary',
      pass: calculateTireGrip('soft', 0) === 100 && calculateTireGrip('soft', 100) >= 0,
    }
  ];

  return tests;
}
