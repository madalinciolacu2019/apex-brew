import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const circuits = [
    {
      name: 'AUTODROMO NAZIONALE MONZA',
      country: 'Italy',
      trackTemp: +(34.5 + Math.random() * 2.5).toFixed(1),
      airTemp: +(25.8 + Math.random() * 1.5).toFixed(1),
      humidity: Math.floor(45 + Math.random() * 15),
      windSpeed: '12 km/h NE',
      status: 'GREEN FLAG',
      rainChance: 12,
      tireRecommendation: 'C3 Medium / C4 Soft',
      pitLoss: '23.8s',
      discountActive: false,
      discountPercentage: 0
    },
    {
      name: 'CIRCUIT DE MONACO',
      country: 'Monaco',
      trackTemp: +(38.2 + Math.random() * 2.0).toFixed(1),
      airTemp: +(27.4 + Math.random() * 1.2).toFixed(1),
      humidity: Math.floor(52 + Math.random() * 10),
      windSpeed: '8 km/h S',
      status: 'GREEN FLAG',
      rainChance: 5,
      tireRecommendation: 'C5 HyperSoft',
      pitLoss: '19.4s',
      discountActive: false,
      discountPercentage: 0
    },
    {
      name: 'SILVERSTONE CIRCUIT',
      country: 'United Kingdom',
      trackTemp: +(22.1 + Math.random() * 3.0).toFixed(1),
      airTemp: +(18.3 + Math.random() * 2.0).toFixed(1),
      humidity: Math.floor(65 + Math.random() * 20),
      windSpeed: '24 km/h W',
      status: 'WET TRACK CAUTION',
      rainChance: 45,
      tireRecommendation: 'C1 Hard / Intermediates',
      pitLoss: '20.2s',
      discountActive: true,
      discountPercentage: 15
    }
  ];

  // Pick current active circuit or rotate
  const selected = circuits[0];

  return NextResponse.json({
    success: true,
    timestamp: new Date().toISOString(),
    circuit: selected.name,
    country: selected.country,
    trackTemp: selected.trackTemp,
    airTemp: selected.airTemp,
    humidity: selected.humidity,
    windSpeed: selected.windSpeed,
    status: selected.status,
    rainChance: selected.rainChance,
    tireRecommendation: selected.tireRecommendation,
    pitLoss: selected.pitLoss,
    discountActive: selected.discountActive,
    discountPercentage: selected.discountPercentage
  });
}
