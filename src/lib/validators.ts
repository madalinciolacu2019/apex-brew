import { z } from 'zod';
import { sanitizeText } from '@/lib/security-core';

const cleanString = (min = 1, max = 300) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .transform((v) => sanitizeText(v));

const optionalCleanString = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => sanitizeText(v))
    .optional()
    .or(z.literal('').transform(() => undefined));

export const loginSchema = z.object({
  identifier: cleanString(2, 120), // username or email
  password: z.string().min(4).max(128),
  remember: z.boolean().optional().default(true),
});

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(32)
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Username may only contain letters, numbers, dots, underscores, and hyphens')
    .transform((v) => v.toLowerCase()),
  email: z
    .string()
    .trim()
    .email('Valid email required')
    .max(120)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  fullName: cleanString(2, 100),
  phone: optionalCleanString(30),
  birthday: optionalCleanString(10),
});

export const updateProfileSchema = z.object({
  fullName: cleanString(2, 100),
  phone: optionalCleanString(30),
  birthday: optionalCleanString(10),
  preferences: z
    .object({
      favoriteCategory: optionalCleanString(50),
      milkPreference: optionalCleanString(50),
      seatingZone: optionalCleanString(50),
      dietaryNotes: optionalCleanString(250),
    })
    .optional(),
});

export const createReservationSchema = z.object({
  locationId: cleanString(2, 64),
  tableId: cleanString(2, 64),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:mm'),
  durationMin: z.coerce.number().int().min(45).max(240).optional(),
  guests: z.coerce.number().int().min(1).max(40),
  bookingType: z.enum(['STANDARD', 'GROUP', 'EVENT', 'SIMULATOR', 'VIP']).optional().default('STANDARD'),
  eventId: optionalCleanString(64),
  customerName: cleanString(2, 100),
  customerEmail: z.string().trim().email().max(120).transform((v) => v.toLowerCase()),
  customerPhone: cleanString(6, 32),
  specialRequests: optionalCleanString(500),
});

export const updateReservationAdminSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED']).optional(),
  tableId: cleanString(2, 64).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  durationMin: z.coerce.number().int().min(45).max(240).optional(),
  guests: z.coerce.number().int().min(1).max(20).optional(),
  adminNotes: optionalCleanString(500),
});

export const orderItemInputSchema = z.object({
  productId: cleanString(1, 64),
  quantity: z.coerce.number().int().min(1).max(50),
  selectedOptionIds: z.array(z.string().trim().max(64)).max(30).optional().default([]),
  removedIngredients: z.array(cleanString(1, 80)).max(20).optional().default([]),
  customLabel: optionalCleanString(600),
  notes: optionalCleanString(250),
});

export const createOrderSchema = z.object({
  idempotencyKey: optionalCleanString(80),
  locationId: cleanString(2, 64),
  orderMode: z.enum(['PICKUP', 'DINE_IN', 'SCHEDULED', 'DELIVERY']),
  scheduledFor: optionalCleanString(40), // ISO or HH:mm today
  pickupTimeLabel: optionalCleanString(60),
  deliveryAddress: optionalCleanString(260),
  reservationId: optionalCleanString(64),
  tableId: optionalCleanString(64),
  customerName: cleanString(2, 100),
  customerEmail: z.string().trim().email().max(120).transform((v) => v.toLowerCase()),
  customerPhone: cleanString(6, 32),
  specialInstructions: optionalCleanString(500),
  paymentMethod: z.enum(['PAY_AT_LOCATION', 'CASH_AT_COLLECTION', 'MANUAL_STAFF']),
  redeemRewardId: optionalCleanString(64),
  discountCode: optionalCleanString(40),
  items: z.array(orderItemInputSchema).min(1, 'Cart cannot be empty').max(40),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['NEW', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'REFUNDED', 'CANCELLED']).optional(),
  referenceNote: optionalCleanString(200),
  cancellationReason: optionalCleanString(250),
  orderItemId: optionalCleanString(64),
  stationStatus: z.enum(['QUEUED', 'PREPARING', 'READY']).optional(),
});

export const productInputSchema = z.object({
  categoryId: cleanString(1, 64),
  name: cleanString(2, 120),
  slug: optionalCleanString(120),
  sku: optionalCleanString(64),
  shortDescription: cleanString(4, 220),
  description: cleanString(10, 1200),
  priceRon: z.coerce.number().min(1).max(5000),
  imageUrl: cleanString(2, 300),
  ingredients: cleanString(2, 600),
  allergens: cleanString(2, 300),
  calories: z.coerce.number().int().min(0).max(5000).nullable().optional(),
  proteinG: z.coerce.number().int().min(0).max(500).nullable().optional(),
  carbsG: z.coerce.number().int().min(0).max(500).nullable().optional(),
  fatG: z.coerce.number().int().min(0).max(500).nullable().optional(),
  caffeineMg: z.coerce.number().int().min(0).max(1000).nullable().optional(),
  prepTimeMin: z.coerce.number().int().min(1).max(120).default(5),
  prepStationType: z.enum(['COFFEE_BAR', 'KITCHEN', 'PASTRY_BAR']).optional().default('COFFEE_BAR'),
  telemetryCode: optionalCleanString(80),
  removableIngredients: optionalCleanString(500),
  isFeatured: z.boolean().default(false),
  isSpecial: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  isNew: z.boolean().default(false),
  isSeasonal: z.boolean().default(false),
  isRecommended: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  options: z
    .array(
      z.object({
        groupName: cleanString(1, 60),
        optionName: cleanString(1, 80),
        priceDeltaRon: z.coerce.number().min(-50).max(500).default(0),
        isRequired: z.boolean().default(false),
        allowMultiple: z.boolean().default(false),
        maxSelections: z.coerce.number().int().min(1).max(10).default(1),
      })
    )
    .optional(),
});

export const categoryInputSchema = z.object({
  name: cleanString(2, 80),
  slug: cleanString(2, 80),
  description: optionalCleanString(250),
  sortOrder: z.coerce.number().int().min(0).max(100).default(0),
  isActive: z.boolean().default(true),
});

export const inventoryUpdateSchema = z.object({
  name: cleanString(2, 120).optional(),
  category: cleanString(2, 60).optional(),
  unit: cleanString(1, 20).optional(),
  stockQuantity: z.coerce.number().min(0).max(1_000_000),
  minStockLevel: z.coerce.number().min(0).max(1_000_000),
  costPerUnitRon: z.coerce.number().min(0).max(10_000).optional(),
});

export const inventoryCreateSchema = z.object({
  locationId: cleanString(2, 64),
  sku: cleanString(2, 50),
  name: cleanString(2, 120),
  category: cleanString(2, 60).default('Ingredients'),
  unit: cleanString(1, 20),
  stockQuantity: z.coerce.number().min(0).max(1_000_000),
  minStockLevel: z.coerce.number().min(0).max(1_000_000),
  costPerUnitRon: z.coerce.number().min(0).max(10_000).default(0),
});

export const employeeCreateSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_.-]+$/)
    .transform((v) => v.toLowerCase()),
  email: z.string().trim().email().max(120).transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(128),
  fullName: cleanString(2, 100),
  phone: optionalCleanString(30),
  roleName: z.enum(['ADMIN', 'MANAGER', 'KITCHEN', 'STAFF']),
  locationId: cleanString(2, 64),
  jobTitle: cleanString(2, 80),
  department: z.enum(['MANAGEMENT', 'BARISTA', 'KITCHEN', 'FLOOR']),
  shiftNotes: optionalCleanString(250),
});

export const employeeUpdateSchema = z.object({
  roleName: z.enum(['ADMIN', 'MANAGER', 'KITCHEN', 'STAFF']).optional(),
  locationId: cleanString(2, 64).optional(),
  jobTitle: cleanString(2, 80).optional(),
  department: z.enum(['MANAGEMENT', 'BARISTA', 'KITCHEN', 'FLOOR']).optional(),
  shiftNotes: optionalCleanString(250),
  isActive: z.boolean().optional(),
});

export const eventInputSchema = z.object({
  locationId: cleanString(2, 64),
  title: cleanString(3, 140),
  subtitle: optionalCleanString(180),
  description: cleanString(10, 1500),
  category: z.enum(['RACE_WATCH_PARTY', 'TASTING_NIGHT', 'SIMULATOR_TOURNAMENT', 'SPECIAL_DINNER']),
  circuitName: optionalCleanString(120),
  eventDate: z.string().min(10).max(40),
  imageUrl: cleanString(2, 300),
  totalSeats: z.coerce.number().int().min(2).max(500),
  priceRon: z.coerce.number().min(0).max(5000).default(0),
  isFeatured: z.boolean().default(false),
  isRaceWeekend: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const eventReservationSchema = z.object({
  eventId: cleanString(2, 64),
  guestName: cleanString(2, 100),
  guestEmail: z.string().trim().email().max(120).transform((v) => v.toLowerCase()),
  guestPhone: cleanString(6, 32),
  seats: z.coerce.number().int().min(1).max(12),
  notes: optionalCleanString(350),
});

export const loyaltyRuleSchema = z.object({
  pointsPerTenRon: z.coerce.number().int().min(1).max(100),
  driverThreshold: z.coerce.number().int().min(50).max(50_000),
  championThreshold: z.coerce.number().int().min(100).max(100_000),
  legendThreshold: z.coerce.number().int().min(200).max(250_000),
  welcomeBonusPoints: z.coerce.number().int().min(0).max(5000),
  birthdayBonusPoints: z.coerce.number().int().min(0).max(5000),
});

export const rewardInputSchema = z.object({
  code: cleanString(2, 40),
  name: cleanString(2, 100),
  description: cleanString(4, 300),
  pointsCost: z.coerce.number().int().min(10).max(100_000),
  rewardType: z.enum(['DISCOUNT_RON', 'FREE_PRODUCT', 'SPECIAL_PERK']),
  valueRon: z.coerce.number().min(0).max(2000),
  minTier: z.enum(['ROOKIE', 'DRIVER', 'CHAMPION', 'LEGEND']),
  isBirthdayExclusive: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const contactMessageSchema = z.object({
  locationId: optionalCleanString(64),
  enquiryCategory: z
    .enum(['GENERAL', 'CORPORATE_PARTNERSHIP', 'LICENSING', 'EVENT_COLLABORATION', 'MEDIA', 'SUPPLIER'])
    .optional()
    .default('GENERAL'),
  companyName: optionalCleanString(120),
  name: cleanString(2, 100),
  email: z.string().trim().email().max(120).transform((v) => v.toLowerCase()),
  phone: optionalCleanString(32),
  subject: cleanString(3, 140),
  message: cleanString(10, 2500),
  attachmentUrl: optionalCleanString(300),
  attachmentName: optionalCleanString(140),
});

export const waitlistCreateSchema = z.object({
  locationId: cleanString(2, 64),
  customerName: cleanString(2, 100),
  customerEmail: z.string().trim().email().max(120).transform((v) => v.toLowerCase()),
  customerPhone: cleanString(6, 32),
  guests: z.coerce.number().int().min(1).max(40),
  preferredZone: z
    .enum(['ANY', 'INTERIOR_LOUNGE', 'PITWALL_TERRACE', 'WINDOW_PANORAMA', 'SIMULATOR_BAY', 'VIP_PADDOCK'])
    .default('ANY'),
  requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  requestedTime: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:mm'),
  notes: optionalCleanString(350),
});

export const discountInputSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/)
    .transform((v) => v.toUpperCase()),
  title: cleanString(3, 120),
  description: cleanString(4, 300),
  discountType: z.enum(['PERCENTAGE', 'FIXED_RON']),
  value: z.coerce.number().min(1).max(1000),
  minOrderRon: z.coerce.number().min(0).max(5000).default(0),
  maxDiscountRon: z.coerce.number().min(1).max(5000).nullable().optional(),
  targetTier: z.enum(['ROOKIE', 'DRIVER', 'CHAMPION', 'LEGEND']).nullable().optional(),
  locationId: optionalCleanString(64),
  usageLimit: z.coerce.number().int().min(1).max(100_000).nullable().optional(),
  expiresAt: optionalCleanString(40),
  isPersonalized: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const partnershipApplicationSchema = z.object({
  companyName: cleanString(2, 140),
  contactPerson: cleanString(2, 100),
  businessEmail: z.string().trim().email().max(120).transform((v) => v.toLowerCase()),
  phone: optionalCleanString(32),
  organizationType: cleanString(2, 80),
  partnershipCategory: z.enum([
    'MOTORSPORT_ORG',
    'FIA_INITIATIVE',
    'F1_LICENSING',
    'EVENT_ORGANIZER',
    'COFFEE_BEVERAGE',
    'TECHNOLOGY',
    'AUTOMOTIVE',
    'SUSTAINABILITY',
    'LOCAL_BUSINESS',
  ]),
  proposedCollab: cleanString(5, 400),
  estimatedBudget: cleanString(2, 80),
  message: cleanString(10, 3000),
  attachmentUrl: optionalCleanString(300),
  attachmentName: optionalCleanString(140),
});

export const partnershipAdminUpdateSchema = z.object({
  id: cleanString(2, 64),
  status: z
    .enum(['NEW', 'IN_REVIEW', 'SHORTLISTED', 'MEETING_SCHEDULED', 'APPROVED', 'DECLINED', 'ARCHIVED'])
    .optional(),
  pipelineStage: z
    .enum(['INBOUND', 'QUALIFICATION', 'PROPOSAL', 'LEGAL_REVIEW', 'ACTIVE_PARTNER', 'CLOSED'])
    .optional(),
  internalNotes: optionalCleanString(1500),
  assignedTo: optionalCleanString(100),
  communicationLog: z
    .object({
      channel: z.enum(['INTERNAL_NOTE', 'EMAIL_OUTBOUND', 'CALL_SUMMARY', 'MEETING_NOTE', 'STATUS_CHANGE']),
      subject: cleanString(2, 140),
      summary: cleanString(4, 1500),
    })
    .optional(),
});

export const corporateProfileUpdateSchema = z.object({
  brandName: cleanString(2, 120),
  legalEntityName: cleanString(2, 140),
  tagline: cleanString(4, 200),
  overview: cleanString(10, 2000),
  vision: cleanString(10, 1500),
  mission: cleanString(10, 1500),
  businessConcept: cleanString(10, 1500),
  motorsportConnection: cleanString(10, 1500),
  currentOperations: cleanString(10, 1500),
  expansionStrategy: cleanString(10, 1500),
  targetAudience: cleanString(10, 1200),
  marketingStrategy: cleanString(10, 1200),
  partnershipProposals: cleanString(10, 1500),
  corporateEmail: z.string().trim().email().max(120),
  licensingEmail: z.string().trim().email().max(120),
  pressEmail: z.string().trim().email().max(120),
  corporatePhone: cleanString(5, 40),
  headquartersAddress: cleanString(5, 200),
  legalDisclaimer: cleanString(20, 2000),
  socialReachNote: optionalCleanString(300),
  verifiedSocialFollowers: z.coerce.number().int().min(0).max(100_000_000).nullable().optional(),
  mediaKitVersion: cleanString(2, 24),
});

export const sustainabilityInitiativeSchema = z.object({
  id: optionalCleanString(64),
  category: z.enum([
    'WASTE_REDUCTION',
    'REUSABLE_PACKAGING',
    'RESPONSIBLE_SOURCING',
    'ENERGY_EFFICIENCY',
    'COMMUNITY_PROJECTS',
    'ROAD_SAFETY_EDUCATION',
  ]),
  title: cleanString(3, 140),
  summary: cleanString(10, 1200),
  evidenceBasis: cleanString(5, 600),
  metricLabel: cleanString(2, 100),
  metricValue: cleanString(1, 100),
  targetValue: optionalCleanString(100),
  progressPct: z.coerce.number().int().min(0).max(100).default(0),
  status: z.enum(['ACTIVE', 'PILOT', 'PLANNED', 'COMPLETED']).default('ACTIVE'),
  reportPeriod: cleanString(2, 80).default('2026 Operational Log'),
  locationId: optionalCleanString(64),
  isPublished: z.boolean().default(true),
});

export const partnershipOpportunitySchema = z.object({
  id: optionalCleanString(64),
  category: z.enum([
    'MOTORSPORT_ORG',
    'FIA_INITIATIVE',
    'F1_LICENSING',
    'EVENT_ORGANIZER',
    'COFFEE_BEVERAGE',
    'TECHNOLOGY',
    'AUTOMOTIVE',
    'SUSTAINABILITY',
    'LOCAL_BUSINESS',
  ]),
  title: cleanString(3, 140),
  subtitle: cleanString(3, 200),
  description: cleanString(10, 1500),
  deliverables: cleanString(4, 800),
  collaborationStatus: z.enum(['OPEN_OPPORTUNITY', 'PILOT_DISCUSSION', 'CONFIRMED_PARTNER']).default('OPEN_OPPORTUNITY'),
  partnerName: optionalCleanString(160),
  isActive: z.boolean().default(true),
});
