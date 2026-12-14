import type { LoyaltyRule } from '@prisma/client';

export type LoyaltyTier = 'ROOKIE' | 'DRIVER' | 'CHAMPION' | 'LEGEND';

const TIER_RANK: Record<LoyaltyTier, number> = {
  ROOKIE: 0,
  DRIVER: 1,
  CHAMPION: 2,
  LEGEND: 3,
};

export function computeTier(lifetimePoints: number, rule: Pick<LoyaltyRule, 'driverThreshold' | 'championThreshold' | 'legendThreshold'>): LoyaltyTier {
  if (lifetimePoints >= rule.legendThreshold) return 'LEGEND';
  if (lifetimePoints >= rule.championThreshold) return 'CHAMPION';
  if (lifetimePoints >= rule.driverThreshold) return 'DRIVER';
  return 'ROOKIE';
}

export function meetsTierRequirement(userTier: string, requiredTier: string): boolean {
  const u = TIER_RANK[(userTier as LoyaltyTier) || 'ROOKIE'] ?? 0;
  const r = TIER_RANK[(requiredTier as LoyaltyTier) || 'ROOKIE'] ?? 0;
  return u >= r;
}

export function calculateOrderPoints(totalRon: number, pointsPerTenRon = 10): number {
  return Math.max(0, Math.floor((totalRon / 10) * pointsPerTenRon));
}

export function generateMemberCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `PP-${num}`;
}
