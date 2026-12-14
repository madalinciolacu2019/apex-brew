import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🏁 Seeding APEX Paddock Café & Bistro SQLite database...');

  // 1. Roles
  const roleDefs = [
    {
      name: 'ADMIN',
      description: 'Full platform, multi-location, menu, inventory, staff, and analytics administrator',
      permissions: JSON.stringify(['*']),
    },
    {
      name: 'MANAGER',
      description: 'Location manager with orders, reservations, menu, inventory, and events control',
      permissions: JSON.stringify(['orders:*', 'reservations:*', 'menu:*', 'inventory:*', 'events:*', 'analytics:read']),
    },
    {
      name: 'KITCHEN',
      description: 'Kitchen & Espresso Barista station operator',
      permissions: JSON.stringify(['orders:read', 'orders:status', 'inventory:read']),
    },
    {
      name: 'STAFF',
      description: 'Floor host & cashier staff',
      permissions: JSON.stringify(['orders:read', 'orders:status', 'payments:mark', 'reservations:read', 'reservations:status']),
    },
    {
      name: 'CUSTOMER',
      description: 'Registered café guest & Paddock Pass member',
      permissions: JSON.stringify(['profile:own', 'orders:own', 'reservations:own', 'loyalty:own']),
    },
  ];

  const roles: Record<string, { id: string }> = {};
  for (const r of roleDefs) {
    const saved = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description, permissions: r.permissions },
      create: r,
    });
    roles[r.name] = saved;
  }

  // 2. Loyalty Rules & Rewards
  await prisma.loyaltyRule.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      pointsPerTenRon: 10, // 1 point per 1 RON
      rookieThreshold: 0,
      driverThreshold: 250,
      championThreshold: 750,
      legendThreshold: 1500,
      welcomeBonusPoints: 50,
      birthdayBonusPoints: 150,
    },
  });

  const rewardDefs = [
    {
      code: 'RW-ESPRESSO',
      name: 'Complimentary Telemetry Double Espresso',
      description: 'Redeem for 18 RON off any signature espresso or ristretto extraction.',
      pointsCost: 120,
      rewardType: 'DISCOUNT_RON',
      valueRon: 18,
      minTier: 'ROOKIE',
      isBirthdayExclusive: false,
    },
    {
      code: 'RW-PASTRY-PIT',
      name: 'Artisan Croissant & Specialty Coffee Pairing',
      description: '28 RON credit toward your morning coffee and warm laminated pastry.',
      pointsCost: 220,
      rewardType: 'DISCOUNT_RON',
      valueRon: 28,
      minTier: 'DRIVER',
      isBirthdayExclusive: false,
    },
    {
      code: 'RW-CHAMPION-BRUNCH',
      name: 'Champion Paddock Brunch Voucher (55 RON)',
      description: '55 RON reward applicable to any Breakfast, Food, or Specials order.',
      pointsCost: 420,
      rewardType: 'DISCOUNT_RON',
      valueRon: 55,
      minTier: 'CHAMPION',
      isBirthdayExclusive: false,
    },
    {
      code: 'RW-LEGEND-TABLE',
      name: 'Legend VIP Tasting Flight & Priority Booth (110 RON)',
      description: '110 RON credit for our single-origin tasting flight & chef specials.',
      pointsCost: 800,
      rewardType: 'DISCOUNT_RON',
      valueRon: 110,
      minTier: 'LEGEND',
      isBirthdayExclusive: false,
    },
    {
      code: 'RW-BIRTHDAY-PODIUM',
      name: 'Birthday Podium Dessert & Signature Drink',
      description: 'Annual birthday celebration perk for Paddock Pass members.',
      pointsCost: 100,
      rewardType: 'DISCOUNT_RON',
      valueRon: 38,
      minTier: 'ROOKIE',
      isBirthdayExclusive: true,
    },
  ];

  for (const rw of rewardDefs) {
    await prisma.reward.upsert({
      where: { code: rw.code },
      update: rw,
      create: rw,
    });
  }

  // 3. Multi-Location Setup (Primary Flagship Café + Future Expansion Restaurant Preview)
  const openingHoursConstanta = JSON.stringify({
    monday: '07:30 - 22:00',
    tuesday: '07:30 - 22:00',
    wednesday: '07:30 - 22:00',
    thursday: '07:30 - 22:30',
    friday: '07:30 - 23:30',
    saturday: '08:30 - 23:30',
    sunday: '08:30 - 22:30',
  });

  const openingHoursBucharest = JSON.stringify({
    monday: '08:00 - 23:00',
    tuesday: '08:00 - 23:00',
    wednesday: '08:00 - 23:00',
    thursday: '08:00 - 23:30',
    friday: '08:00 - 00:00',
    saturday: '09:00 - 00:00',
    sunday: '09:00 - 23:00',
  });

  const locConstanta = await prisma.location.upsert({
    where: { slug: 'constanta-flagship' },
    update: {
      name: 'APEX Paddock Café — Constanța Flagship',
      shortName: 'Constanța • Tomis 65',
      type: 'CAFE',
      address: 'Bulevardul Tomis 65, Peninsula Zone',
      city: 'Constanța',
      country: 'România',
      phone: '+40 241 550 190',
      email: 'constanta@apexpaddock.ro',
      openingHours: openingHoursConstanta,
      reservationDurationMin: 90,
      deliveryEnabled: true,
      deliveryFeeRon: 15,
      deliveryMinOrderRon: 60,
      deliveryRadiusKm: 10,
      paymentMethodsJson: JSON.stringify(['PAY_AT_LOCATION', 'CASH_AT_COLLECTION']),
      isPrimary: true,
      isActive: true,
      latitude: 44.1765,
      longitude: 28.6518,
    },
    create: {
      slug: 'constanta-flagship',
      name: 'APEX Paddock Café — Constanța Flagship',
      shortName: 'Constanța • Tomis 65',
      type: 'CAFE',
      address: 'Bulevardul Tomis 65, Peninsula Zone',
      city: 'Constanța',
      country: 'România',
      phone: '+40 241 550 190',
      email: 'constanta@apexpaddock.ro',
      openingHours: openingHoursConstanta,
      reservationDurationMin: 90,
      deliveryEnabled: true,
      deliveryFeeRon: 15,
      deliveryMinOrderRon: 60,
      deliveryRadiusKm: 10,
      paymentMethodsJson: JSON.stringify(['PAY_AT_LOCATION', 'CASH_AT_COLLECTION']),
      isPrimary: true,
      isActive: true,
      raceWeekendMode: true,
      latitude: 44.1765,
      longitude: 28.6518,
    },
  });

  const locBucharest = await prisma.location.upsert({
    where: { slug: 'bucharest-bistro' },
    update: {
      name: 'APEX Grand Prix Café & Bistro — București Floreasca',
      shortName: 'București • Floreasca 112',
      type: 'RESTAURANT',
      address: 'Calea Floreasca 112, Sector 1',
      city: 'București',
      country: 'România',
      phone: '+40 21 310 4480',
      email: 'bucuresti@apexpaddock.ro',
      openingHours: openingHoursBucharest,
      reservationDurationMin: 120,
      deliveryEnabled: true,
      deliveryFeeRon: 18,
      deliveryMinOrderRon: 75,
      deliveryRadiusKm: 12,
      paymentMethodsJson: JSON.stringify(['PAY_AT_LOCATION', 'CASH_AT_COLLECTION']),
      isPrimary: false,
      isActive: true,
      latitude: 44.4622,
      longitude: 26.1012,
    },
    create: {
      slug: 'bucharest-bistro',
      name: 'APEX Grand Prix Café & Bistro — București Floreasca',
      shortName: 'București • Floreasca 112',
      type: 'RESTAURANT',
      address: 'Calea Floreasca 112, Sector 1',
      city: 'București',
      country: 'România',
      phone: '+40 21 310 4480',
      email: 'bucuresti@apexpaddock.ro',
      openingHours: openingHoursBucharest,
      reservationDurationMin: 120,
      deliveryEnabled: true,
      deliveryFeeRon: 18,
      deliveryMinOrderRon: 75,
      deliveryRadiusKm: 12,
      paymentMethodsJson: JSON.stringify(['PAY_AT_LOCATION', 'CASH_AT_COLLECTION']),
      isPrimary: false,
      isActive: true,
      raceWeekendMode: false,
      latitude: 44.4622,
      longitude: 26.1012,
    },
  });

  // 4. Users & Employees
  const adminHash = await bcrypt.hash('ApexAdmin2026!', 12);
  const managerHash = await bcrypt.hash('ApexManager2026!', 12);
  const kitchenHash = await bcrypt.hash('ApexKitchen2026!', 12);
  const staffHash = await bcrypt.hash('ApexStaff2026!', 12);
  const driverHash = await bcrypt.hash('ApexDriver2026!', 12);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@apexpaddock.ro' },
    update: { username: 'admin', passwordHash: adminHash, roleId: roles.ADMIN.id, isActive: true },
    create: {
      username: 'admin',
      email: 'admin@apexpaddock.ro',
      passwordHash: adminHash,
      fullName: 'Andrei Ionescu (Race Director)',
      phone: '+40 722 100 001',
      roleId: roles.ADMIN.id,
      isActive: true,
    },
  });

  const managerUser = await prisma.user.upsert({
    where: { email: 'manager@apexpaddock.ro' },
    update: { username: 'manager', passwordHash: managerHash, roleId: roles.MANAGER.id, isActive: true },
    create: {
      username: 'manager',
      email: 'manager@apexpaddock.ro',
      passwordHash: managerHash,
      fullName: 'Elena Dumitrescu (Floor Manager)',
      phone: '+40 722 100 002',
      roleId: roles.MANAGER.id,
      isActive: true,
    },
  });

  const kitchenUser = await prisma.user.upsert({
    where: { email: 'kitchen@apexpaddock.ro' },
    update: { username: 'kitchen', passwordHash: kitchenHash, roleId: roles.KITCHEN.id, isActive: true },
    create: {
      username: 'kitchen',
      email: 'kitchen@apexpaddock.ro',
      passwordHash: kitchenHash,
      fullName: 'Matei Radu (Head Barista & Pass)',
      phone: '+40 722 100 003',
      roleId: roles.KITCHEN.id,
      isActive: true,
    },
  });

  const staffUser = await prisma.user.upsert({
    where: { email: 'staff@apexpaddock.ro' },
    update: { username: 'staff', passwordHash: staffHash, roleId: roles.STAFF.id, isActive: true },
    create: {
      username: 'staff',
      email: 'staff@apexpaddock.ro',
      passwordHash: staffHash,
      fullName: 'Bianca Marin (Hospitality Host)',
      phone: '+40 722 100 004',
      roleId: roles.STAFF.id,
      isActive: true,
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: 'driver@apexpaddock.ro' },
    update: { username: 'driver', passwordHash: driverHash, roleId: roles.CUSTOMER.id, isActive: true },
    create: {
      username: 'driver',
      email: 'driver@apexpaddock.ro',
      passwordHash: driverHash,
      fullName: 'Alexandru Popescu',
      phone: '+40 744 880 912',
      birthday: '1996-12-06',
      preferences: JSON.stringify({
        favoriteCategory: 'coffee',
        milkPreference: 'Oat Milk',
        seatingZone: 'PITWALL_TERRACE',
        dietaryNotes: 'No artificial syrups',
      }),
      roleId: roles.CUSTOMER.id,
      isActive: true,
    },
  });

  // Loyalty account for demo customer & admin
  const customerLoyalty = await prisma.loyaltyAccount.upsert({
    where: { userId: customerUser.id },
    update: {},
    create: {
      userId: customerUser.id,
      memberCode: 'PP-0016',
      points: 420,
      lifetimePoints: 840,
      tier: 'CHAMPION',
    },
  });

  await prisma.loyaltyAccount.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      memberCode: 'PP-0001',
      points: 1650,
      lifetimePoints: 2100,
      tier: 'LEGEND',
    },
  });

  const existingTxCount = await prisma.loyaltyTransaction.count({
    where: { loyaltyAccountId: customerLoyalty.id },
  });
  if (existingTxCount === 0) {
    await prisma.loyaltyTransaction.createMany({
      data: [
        {
          loyaltyAccountId: customerLoyalty.id,
          type: 'BONUS',
          points: 50,
          description: 'Welcome to Paddock Pass Enrollment Bonus',
        },
        {
          loyaltyAccountId: customerLoyalty.id,
          type: 'EARN',
          points: 490,
          description: 'Season Race Watch & Specialty Coffee Purchases',
        },
        {
          loyaltyAccountId: customerLoyalty.id,
          type: 'REDEEM',
          points: -120,
          description: 'Redeemed Complimentary Telemetry Double Espresso',
        },
      ],
    });
  }

  // Employees
  const empSeeds = [
    {
      employeeCode: 'EMP-001',
      userId: adminUser.id,
      locationId: locConstanta.id,
      roleId: roles.ADMIN.id,
      jobTitle: 'Founder & Race Control Director',
      department: 'MANAGEMENT',
      shiftNotes: 'Multi-location executive access',
    },
    {
      employeeCode: 'EMP-002',
      userId: managerUser.id,
      locationId: locConstanta.id,
      roleId: roles.MANAGER.id,
      jobTitle: 'Café General Manager',
      department: 'MANAGEMENT',
      shiftNotes: 'Morning & Race Weekend lead',
    },
    {
      employeeCode: 'EMP-003',
      userId: kitchenUser.id,
      locationId: locConstanta.id,
      roleId: roles.KITCHEN.id,
      jobTitle: 'Head Specialty Barista & Kitchen Pass',
      department: 'BARISTA',
      shiftNotes: 'La Marzocco 9-bar calibration specialist',
    },
    {
      employeeCode: 'EMP-004',
      userId: staffUser.id,
      locationId: locBucharest.id,
      roleId: roles.STAFF.id,
      jobTitle: 'Paddock Lounge Host',
      department: 'FLOOR',
      shiftNotes: 'București Floreasca hospitality desk',
    },
  ];

  for (const emp of empSeeds) {
    await prisma.employee.upsert({
      where: { employeeCode: emp.employeeCode },
      update: emp,
      create: emp,
    });
  }

  // 5. Visual Floor Plan Tables (Constanța + București)
  const constantaTables = [
    { code: 'T1', name: 'Window Panorama 01', zone: 'WINDOW_PANORAMA', capacity: 2, posX: 16, posY: 20, shape: 'ROUND', isWindow: true, hasSimulator: false, isVip: false },
    { code: 'T2', name: 'Window Panorama 02', zone: 'WINDOW_PANORAMA', capacity: 2, posX: 34, posY: 20, shape: 'ROUND', isWindow: true, hasSimulator: false, isVip: false },
    { code: 'T3', name: 'Telemetry Booth 03', zone: 'INTERIOR_LOUNGE', capacity: 4, posX: 16, posY: 50, shape: 'BOOTH', isWindow: false, hasSimulator: false, isVip: false },
    { code: 'T4', name: 'Telemetry Booth 04', zone: 'INTERIOR_LOUNGE', capacity: 4, posX: 34, posY: 50, shape: 'BOOTH', isWindow: false, hasSimulator: false, isVip: false },
    { code: 'T5', name: 'Grandstand Group Table 05', zone: 'INTERIOR_LOUNGE', capacity: 8, posX: 25, posY: 80, shape: 'RECT', isWindow: false, hasSimulator: false, isVip: false },
    { code: 'TP1', name: 'Pit-Wall Terrace 01', zone: 'PITWALL_TERRACE', capacity: 2, posX: 60, posY: 22, shape: 'ROUND', isWindow: true, hasSimulator: false, isVip: false },
    { code: 'TP2', name: 'Pit-Wall Terrace 02', zone: 'PITWALL_TERRACE', capacity: 4, posX: 78, posY: 22, shape: 'RECT', isWindow: true, hasSimulator: false, isVip: false },
    { code: 'TP3', name: 'Pit-Wall Terrace 03', zone: 'PITWALL_TERRACE', capacity: 6, posX: 60, posY: 50, shape: 'RECT', isWindow: false, hasSimulator: false, isVip: false },
    { code: 'SIM1', name: 'Aero Simulator Pod 01', zone: 'SIMULATOR_BAY', capacity: 4, posX: 82, posY: 50, shape: 'BOOTH', isWindow: false, hasSimulator: true, isVip: false },
    { code: 'SIM2', name: 'Aero Simulator Pod 02', zone: 'SIMULATOR_BAY', capacity: 2, posX: 88, posY: 66, shape: 'ROUND', isWindow: false, hasSimulator: true, isVip: false },
    { code: 'VIP1', name: 'Parc Fermé VIP Suite 01', zone: 'VIP_PADDOCK', capacity: 10, posX: 70, posY: 84, shape: 'VIP', isWindow: true, hasSimulator: false, isVip: true },
  ];

  const bucharestTables = [
    { code: 'B1', name: 'Floreasca Window 01', zone: 'WINDOW_PANORAMA', capacity: 2, posX: 20, posY: 24, shape: 'ROUND', isWindow: true, hasSimulator: false, isVip: false },
    { code: 'B2', name: 'Chicane Lounge 02', zone: 'INTERIOR_LOUNGE', capacity: 4, posX: 42, posY: 28, shape: 'RECT', isWindow: false, hasSimulator: false, isVip: false },
    { code: 'B3', name: 'Chef Pass Group Table 03', zone: 'INTERIOR_LOUNGE', capacity: 8, posX: 28, posY: 64, shape: 'BOOTH', isWindow: false, hasSimulator: false, isVip: false },
    { code: 'BT1', name: 'Floreasca Garden 01', zone: 'PITWALL_TERRACE', capacity: 4, posX: 70, posY: 26, shape: 'RECT', isWindow: true, hasSimulator: false, isVip: false },
    { code: 'BSIM1', name: 'Direct-Drive Sim Bay', zone: 'SIMULATOR_BAY', capacity: 4, posX: 78, posY: 50, shape: 'BOOTH', isWindow: false, hasSimulator: true, isVip: false },
    { code: 'BVIP', name: 'Parc Fermé Private Dining', zone: 'VIP_PADDOCK', capacity: 12, posX: 74, posY: 80, shape: 'VIP', isWindow: true, hasSimulator: false, isVip: true },
  ];

  const tableMap: Record<string, string> = {};
  for (const t of constantaTables) {
    const saved = await prisma.table.upsert({
      where: { locationId_code: { locationId: locConstanta.id, code: t.code } },
      update: t,
      create: { ...t, locationId: locConstanta.id },
    });
    tableMap[`CT-${t.code}`] = saved.id;
  }

  for (const t of bucharestTables) {
    const saved = await prisma.table.upsert({
      where: { locationId_code: { locationId: locBucharest.id, code: t.code } },
      update: t,
      create: { ...t, locationId: locBucharest.id },
    });
    tableMap[`BU-${t.code}`] = saved.id;
  }

  // 6. Menu Categories (Exact 6 requested categories)
  const categoryDefs = [
    { slug: 'coffee', name: 'Coffee', description: 'Precision 9-bar specialty espresso & single-origin filter extractions.', sortOrder: 1 },
    { slug: 'drinks', name: 'Drinks', description: 'Cold-pressed botanical tonics, ceremonial matcha, and craft zero-proof elixirs.', sortOrder: 2 },
    { slug: 'breakfast', name: 'Breakfast', description: 'Morning grid fuel: organic eggs, laminated viennoiserie, and sourdough plates.', sortOrder: 3 },
    { slug: 'food', name: 'Food', description: 'All-day motorsport bistro plates, artisan focaccia sandwiches, and warm bowls.', sortOrder: 4 },
    { slug: 'desserts', name: 'Desserts', description: 'Pâtisserie-grade tarts, dark chocolate ganache, and espresso-infused sweets.', sortOrder: 5 },
    { slug: 'specials', name: 'Specials', description: 'Limited Grand Prix weekend micro-lots and seasonal chef signatures.', sortOrder: 6 },
  ];

  const categories: Record<string, { id: string }> = {};
  for (const c of categoryDefs) {
    const saved = await prisma.category.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
    categories[c.slug] = saved;
  }

  // 7. Products (Prices in RON, rich ingredients, allergens, customizations)
  const productDefs = [
    // COFFEE
    {
      slug: 'apex-double-espresso',
      sku: 'CF-001',
      categorySlug: 'coffee',
      name: 'Apex Telemetry Double Espresso',
      shortDescription: 'Velvety 18g Ethiopian & Brazilian specialty blend pulled at 9.2 bar.',
      description: 'Precision-calibrated 36g double ristretto-espresso extraction featuring notes of dark cocoa, roasted hazelnut, and blood orange zest. Pulled at 93.0°C on purified mineral water.',
      priceRon: 16,
      imageUrl: '/menu_espresso_turbo.png',
      ingredients: '100% Specialty Arabica Coffee (Ethiopia Yirgacheffe 60%, Brazil Cerrado 40%), Filtered Mineral Water',
      allergens: 'None',
      calories: 8,
      caffeineMg: 145,
      prepTimeMin: 3,
      telemetryCode: '9.2 BAR • 93°C • 28s',
      isFeatured: true,
      isSpecial: false,
      options: [
        { groupName: 'Bean Origin', optionName: 'House Telemetry Blend', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Bean Origin', optionName: 'Single-Origin Colombia Geisha', priceDeltaRon: 7, sortOrder: 2 },
        { groupName: 'Extra Shot', optionName: 'Triple Shot (+9g)', priceDeltaRon: 5, sortOrder: 3 },
      ],
    },
    {
      slug: 'chicane-velvet-flat-white',
      sku: 'CF-002',
      categorySlug: 'coffee',
      name: 'Chicane Velvet Flat White',
      shortDescription: 'Silky micro-foam poured over a bright double ristretto base.',
      description: 'Double ristretto married with 60°C textured whole jersey milk for natural caramel sweetness and crisp latte art contrast.',
      priceRon: 22,
      imageUrl: '/menu_flat_white.png',
      ingredients: 'Specialty Arabica Double Ristretto, Pasteurized Whole Milk (3.8% fat)',
      allergens: 'Milk (Lactose)',
      calories: 130,
      caffeineMg: 140,
      prepTimeMin: 4,
      telemetryCode: '60°C MICROFOAM • 180ML',
      isFeatured: true,
      isSpecial: false,
      options: [
        { groupName: 'Milk Choice', optionName: 'Whole Organic Milk', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Milk Choice', optionName: 'Barista Oat Milk', priceDeltaRon: 4, sortOrder: 2 },
        { groupName: 'Milk Choice', optionName: 'Pea / Almond Milk', priceDeltaRon: 4, sortOrder: 3 },
        { groupName: 'Sweetness', optionName: 'Unsweetened', priceDeltaRon: 0, sortOrder: 4 },
        { groupName: 'Sweetness', optionName: 'Madagascar Vanilla Bean Syrup', priceDeltaRon: 3, sortOrder: 5 },
      ],
    },
    {
      slug: 'pole-position-latte',
      sku: 'CF-003',
      categorySlug: 'coffee',
      name: 'Pole Position Hazelnut Praline Latte',
      shortDescription: 'House-roasted Piedmont hazelnut praline with double espresso & steamed milk.',
      description: 'Crafted with our slow-simmered hazelnut paste (never artificial syrup), double specialty espresso, and velvety steamed milk dusted with raw cacao.',
      priceRon: 25,
      imageUrl: '/menu_latte_apex.png',
      ingredients: 'Specialty Espresso, Whole Milk, Roasted Piedmont Hazelnut Paste, Raw Organic Cacao, Cane Sugar',
      allergens: 'Milk (Lactose), Tree Nuts (Hazelnuts)',
      calories: 215,
      caffeineMg: 145,
      prepTimeMin: 5,
      telemetryCode: 'SECTOR 1 FAVORITE • 280ML',
      isFeatured: true,
      isSpecial: false,
      options: [
        { groupName: 'Temperature', optionName: 'Hot (62°C)', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Temperature', optionName: 'Over Crystal Ice', priceDeltaRon: 0, sortOrder: 2 },
        { groupName: 'Milk Choice', optionName: 'Whole Milk', priceDeltaRon: 0, sortOrder: 3 },
        { groupName: 'Milk Choice', optionName: 'Barista Oat Milk', priceDeltaRon: 4, sortOrder: 4 },
      ],
    },
    {
      slug: 'pitwall-cortado',
      sku: 'CF-004',
      categorySlug: 'coffee',
      name: 'Pit-Wall Precision Cortado',
      shortDescription: 'Equal 1:1 balance of double espresso and warm textured milk.',
      description: 'Designed for quick pit-stops: intense chocolate-forward espresso cut with an equal measure of glossy steamed milk in a heavy Gibraltar glass.',
      priceRon: 19,
      imageUrl: '/menu_cortado.png',
      ingredients: 'Specialty Arabica Espresso, Steamed Whole Milk',
      allergens: 'Milk (Lactose)',
      calories: 75,
      caffeineMg: 145,
      prepTimeMin: 3,
      telemetryCode: '1:1 RATIO • 120ML',
      isFeatured: false,
      isSpecial: false,
      options: [
        { groupName: 'Milk Choice', optionName: 'Whole Milk', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Milk Choice', optionName: 'Barista Oat Milk', priceDeltaRon: 3, sortOrder: 2 },
      ],
    },
    {
      slug: 'v60-single-origin-pour-over',
      sku: 'CF-005',
      categorySlug: 'coffee',
      name: 'V60 Single-Origin Filter Lab',
      shortDescription: 'Hand-brewed Kenyan AA filter coffee with blackcurrant & bergamot clarity.',
      description: 'Multi-pulse manual V60 pour-over brewed at 92°C for crisp acidity, floral aromatics, and clean tea-like body. Served in a borosilicate carafe.',
      priceRon: 26,
      imageUrl: '/menu_pour_over.png',
      ingredients: '100% Washed Kenya Nyeri AA Specialty Arabica, Remineralized Water',
      allergens: 'None',
      calories: 5,
      caffeineMg: 165,
      prepTimeMin: 6,
      telemetryCode: 'TDS 1.38% • 250ML CARAFE',
      isFeatured: false,
      isSpecial: false,
      options: [
        { groupName: 'Serving', optionName: 'Hot Carafe', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Serving', optionName: 'Japanese Flash-Iced', priceDeltaRon: 2, sortOrder: 2 },
      ],
    },

    // DRINKS
    {
      slug: 'wet-weather-nitro-cold-brew',
      sku: 'DR-001',
      categorySlug: 'drinks',
      name: 'Wet-Compound Citrus Cold Brew Tonic',
      shortDescription: '18-hour cold-steeped Ethiopian coffee layered over botanical tonic & blood orange.',
      description: 'Crisp, effervescent refresher pairing slow-extracted fruity cold brew with artisanal quinine tonic water and dehydrated blood orange wheel.',
      priceRon: 26,
      imageUrl: '/menu_cold_brew_wet.png',
      ingredients: '18h Cold Brew Arabica, Botanical Indian Tonic Water, Fresh Blood Orange, Rosemary Sprig',
      allergens: 'None',
      calories: 65,
      caffeineMg: 155,
      prepTimeMin: 3,
      telemetryCode: '4°C CHILLED • NITRO CASCADE',
      isFeatured: true,
      isSpecial: false,
      options: [
        { groupName: 'Citrus Garnish', optionName: 'Blood Orange & Rosemary', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Citrus Garnish', optionName: 'Pink Grapefruit Zest', priceDeltaRon: 0, sortOrder: 2 },
      ],
    },
    {
      slug: 'suzuka-ceremonial-matcha',
      sku: 'DR-002',
      categorySlug: 'drinks',
      name: 'Suzuka Uji Ceremonial Matcha Latte',
      shortDescription: 'First-harvest Uji matcha hand-whisked with oat or dairy milk.',
      description: 'Stone-ground Japanese ceremonial grade matcha whisked to 75°C with bamboo chasen for pure umami richness and sustained L-theanine focus.',
      priceRon: 27,
      imageUrl: '/menu_iced_tea.png',
      ingredients: 'Uji First-Harvest Ceremonial Matcha, Barista Oat Milk, Agave Nectar (optional)',
      allergens: 'Gluten (Oats)',
      calories: 140,
      caffeineMg: 75,
      prepTimeMin: 4,
      telemetryCode: 'UJI GRADE A • L-THEANINE',
      isFeatured: false,
      isSpecial: false,
      options: [
        { groupName: 'Temperature', optionName: 'Iced', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Temperature', optionName: 'Warm (70°C)', priceDeltaRon: 0, sortOrder: 2 },
        { groupName: 'Sweetness', optionName: 'Unsweetened', priceDeltaRon: 0, sortOrder: 3 },
        { groupName: 'Sweetness', optionName: 'Light Organic Agave', priceDeltaRon: 2, sortOrder: 4 },
      ],
    },
    {
      slug: 'black-carbon-charcoal-mocha',
      sku: 'DR-003',
      categorySlug: 'drinks',
      name: 'Carbon-Chassis Dark Mocha Frappé',
      shortDescription: '70% Belgian dark chocolate, double espresso, and cold velvet cream.',
      description: 'Blended dark couverture chocolate ganache, chilled espresso, and Madagascar vanilla bean topped with sea-salt cocoa dust.',
      priceRon: 28,
      imageUrl: '/menu_frappe.png',
      ingredients: '70% Belgian Dark Chocolate, Double Espresso, Milk, Light Cream, Maldon Sea Salt',
      allergens: 'Milk (Lactose), Soy Lecithin',
      calories: 310,
      caffeineMg: 145,
      prepTimeMin: 5,
      telemetryCode: '70% CACAO • BLENDED',
      isFeatured: false,
      isSpecial: false,
      options: [
        { groupName: 'Topping', optionName: 'Sea-Salt Cocoa Foam', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Topping', optionName: 'No Cream (Lighter)', priceDeltaRon: 0, sortOrder: 2 },
      ],
    },

    // BREAKFAST
    {
      slug: 'parc-ferme-truffle-eggs-benedict',
      sku: 'BF-001',
      categorySlug: 'breakfast',
      name: 'Parc Fermé Truffle Brioche & Poached Eggs',
      shortDescription: 'Two organic poached eggs, toasted butter brioche, black truffle hollandaise & chives.',
      description: 'Farm-fresh free-range eggs poached to 64°C over warm Normandy-butter brioche, finished with airy Umbrian black truffle hollandaise and baby watercress.',
      priceRon: 44,
      imageUrl: '/tifosi_croissant.png',
      ingredients: 'Free-Range Eggs, Butter Brioche, Clarified Butter, Black Truffle Paste, Lemon Juice, Watercress',
      allergens: 'Eggs, Gluten (Wheat), Milk (Butter)',
      calories: 540,
      caffeineMg: 0,
      prepTimeMin: 12,
      telemetryCode: 'MORNING STINT • HIGH PROTEIN',
      isFeatured: true,
      isSpecial: false,
      options: [
        { groupName: 'Protein Add-On', optionName: 'Classic Vegetarian', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Protein Add-On', optionName: 'Smoked Wild Salmon (+14 RON)', priceDeltaRon: 14, sortOrder: 2 },
        { groupName: 'Protein Add-On', optionName: 'Crispy Pancetta (+10 RON)', priceDeltaRon: 10, sortOrder: 3 },
      ],
    },
    {
      slug: 'artisan-butter-croissant',
      sku: 'BF-002',
      categorySlug: 'breakfast',
      name: '27-Layer Normandy Butter Croissant',
      shortDescription: 'Crisp honeycomb-laminated French butter pastry baked fresh every morning.',
      description: '72-hour cold-fermented sourdough viennoiserie laminated with 84% AOP cultured butter, served warm with house raspberry-hibiscus compote.',
      priceRon: 17,
      imageUrl: '/croissant.png',
      ingredients: 'French T55 Wheat Flour, Cultured AOP Butter, Organic Milk, Egg Wash, Raspberry Compote',
      allergens: 'Gluten (Wheat), Milk, Eggs',
      calories: 320,
      caffeineMg: 0,
      prepTimeMin: 3,
      telemetryCode: 'FRESH BAKED 07:00',
      isFeatured: false,
      isSpecial: false,
      options: [
        { groupName: 'Filling', optionName: 'Classic Butter + Compote', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Filling', optionName: 'Roasted Pistachio Cream (+6 RON)', priceDeltaRon: 6, sortOrder: 2 },
      ],
    },
    {
      slug: 'silverstone-cheddar-herb-scone',
      sku: 'BF-003',
      categorySlug: 'breakfast',
      name: 'aged Cheddar, Chive & Smoked Butter Scone',
      shortDescription: 'Savory British-inspired buttermilk scone with whipped sea-salt butter.',
      description: 'Crumbly savory scone folded with 18-month aged cheddar and fresh garden chives, split warm and paired with whipped smoked butter.',
      priceRon: 19,
      imageUrl: '/scone.png',
      ingredients: 'Wheat Flour, Buttermilk, Mature Cheddar Cheese, Fresh Chives, Smoked Sea-Salt Butter',
      allergens: 'Gluten (Wheat), Milk, Eggs',
      calories: 360,
      caffeineMg: 0,
      prepTimeMin: 4,
      telemetryCode: 'SAVORY WARM-UP',
      isFeatured: false,
      isSpecial: false,
      options: [],
    },

    // FOOD
    {
      slug: 'monza-burrata-prosciutto-focaccia',
      sku: 'FD-001',
      categorySlug: 'food',
      name: 'Monza Rosemary Focaccia & Pugliese Burrata',
      shortDescription: '48h sourdough focaccia, creamy burrata, prosciutto crudo, pistachio pesto & arugula.',
      description: 'Crisp-air olive oil focaccia baked on stone, layered with 24-month aged prosciutto crudo, chilled creamy Pugliese burrata, Bronte pistachio basil pesto, and confit cherry tomatoes.',
      priceRon: 49,
      imageUrl: '/paddock_lounge.png',
      ingredients: 'Sourdough Wheat Focaccia, Pugliese Burrata, Prosciutto Crudo, Pistachios, Basil, Extra Virgin Olive Oil, Arugula',
      allergens: 'Gluten (Wheat), Milk (Lactose), Tree Nuts (Pistachios)',
      calories: 640,
      caffeineMg: 0,
      prepTimeMin: 10,
      telemetryCode: 'ALL-DAY PADDOCK BISTRO',
      isFeatured: true,
      isSpecial: false,
      options: [
        { groupName: 'Style', optionName: 'With Prosciutto Crudo', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Style', optionName: 'Vegetarian (Roasted Artichoke & Sun-Dried Tomato)', priceDeltaRon: 0, sortOrder: 2 },
      ],
    },
    {
      slug: 'wagyu-paddock-smash-sliders',
      sku: 'FD-002',
      categorySlug: 'food',
      name: 'Paddock Club Black Angus Truffle Sliders (Duo)',
      shortDescription: 'Dry-aged Black Angus duo, aged gruyère, caramelized shallots & rosemary fries.',
      description: 'Two seared dry-aged Black Angus patties on toasted potato buns with melted cave-aged gruyère, espresso-balsamic caramelized shallots, and crisp rosemary sea-salt fries.',
      priceRon: 58,
      imageUrl: '/coffee_split.png',
      ingredients: 'Dry-Aged Black Angus Beef, Potato Brioche Buns, Gruyère Cheese, Shallots, Espresso-Balsamic Glaze, Potatoes, Rosemary',
      allergens: 'Gluten (Wheat), Milk, Eggs, Mustard',
      calories: 780,
      caffeineMg: 5,
      prepTimeMin: 15,
      telemetryCode: 'HOT KITCHEN PASS',
      isFeatured: false,
      isSpecial: false,
      options: [
        { groupName: 'Side Choice', optionName: 'Rosemary Sea-Salt Fries', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Side Choice', optionName: 'Truffle Parmesan Fries (+8 RON)', priceDeltaRon: 8, sortOrder: 2 },
        { groupName: 'Side Choice', optionName: 'Citrus Arugula Salad', priceDeltaRon: 0, sortOrder: 3 },
      ],
    },

    // DESSERTS
    {
      slug: 'carbon-fudge-espresso-brownie',
      sku: 'DS-001',
      categorySlug: 'desserts',
      name: 'Carbon-Weave Espresso Dark Ganache Brownie',
      shortDescription: 'Valrhona 70% dark chocolate brownie infused with ristretto & flaky sea salt.',
      description: 'Dense, fudgy dark chocolate brownie baked with a shot of Apex ristretto, topped with glossy dark ganache and Maldon sea-salt crystals.',
      priceRon: 24,
      imageUrl: '/brownie.png',
      ingredients: '70% Dark Chocolate, Butter, Free-Range Eggs, Cane Sugar, Specialty Ristretto, Almond Flour, Sea Salt',
      allergens: 'Eggs, Milk, Tree Nuts (Almonds)',
      calories: 410,
      caffeineMg: 35,
      prepTimeMin: 4,
      telemetryCode: 'GLUTEN-FREE ALMOND BASE',
      isFeatured: false,
      isSpecial: false,
      options: [
        { groupName: 'Serving', optionName: 'Chilled Ganache Cut', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Serving', optionName: 'Warmed + Madagascar Vanilla Gelato (+9 RON)', priceDeltaRon: 9, sortOrder: 2 },
      ],
    },
    {
      slug: 'san-sebastian-burnt-cheesecake',
      sku: 'DS-002',
      categorySlug: 'desserts',
      name: 'Basque Burnt Vanilla Bean Cheesecake',
      shortDescription: 'Caramelized crust, custard-soft center, and warm dark chocolate pour.',
      description: 'High-heat baked Basque cheesecake with Bourbon vanilla seeds, silky molten interior, and a pitcher of warm 64% dark chocolate sauce poured tableside.',
      priceRon: 29,
      imageUrl: '/cheesecake.png',
      ingredients: 'Cream Cheese, Heavy Cream, Free-Range Eggs, Cane Sugar, Bourbon Vanilla Bean, Dark Chocolate',
      allergens: 'Milk (Lactose), Eggs, Gluten (Trace Wheat)',
      calories: 460,
      caffeineMg: 10,
      prepTimeMin: 4,
      telemetryCode: 'PODIUM SIGNATURE',
      isFeatured: true,
      isSpecial: false,
      options: [],
    },
    {
      slug: 'amalfi-yuzu-lemon-tart',
      sku: 'DS-003',
      categorySlug: 'desserts',
      name: 'Amalfi Lemon & Yuzu Torched Meringue Tart',
      shortDescription: 'Crisp almond sablé shell filled with bright yuzu-lemon curd & Italian meringue.',
      description: 'Zesty Amalfi lemon and Japanese yuzu curd set inside a buttery almond pastry shell, crowned with flame-kissed Italian meringue.',
      priceRon: 26,
      imageUrl: '/lemon_tart.png',
      ingredients: 'Amalfi Lemon Juice, Yuzu Puree, Butter, Wheat Flour, Almond Meal, Eggs, Sugar',
      allergens: 'Gluten (Wheat), Eggs, Milk, Tree Nuts (Almonds)',
      calories: 350,
      caffeineMg: 0,
      prepTimeMin: 4,
      telemetryCode: 'CITRUS AERO BALANCE',
      isFeatured: false,
      isSpecial: false,
      options: [],
    },

    // SPECIALS
    {
      slug: 'grand-prix-weekend-tasting-flight',
      sku: 'SP-001',
      categorySlug: 'specials',
      name: 'Grand Prix 3-Stage Extraction Flight',
      shortDescription: 'Espresso + Cortado + Flash-Chilled Filter served on a carbon-slate tray.',
      description: 'Experience a single micro-lot Panama Pacamara prepared three ways: pure double espresso, silky cortado, and aromatic flash-chilled filter — accompanied by tasting telemetry cards.',
      priceRon: 42,
      imageUrl: '/brake_dust_latte.png',
      ingredients: 'Panama Pacamara Micro-Lot Arabica, Organic Whole or Oat Milk, Remineralized Water',
      allergens: 'Milk (or Gluten if Oat Milk selected)',
      calories: 110,
      caffeineMg: 220,
      prepTimeMin: 8,
      telemetryCode: 'RACE WEEKEND LIMITED',
      isFeatured: true,
      isSpecial: true,
      options: [
        { groupName: 'Milk Pairing', optionName: 'Organic Whole Milk', priceDeltaRon: 0, sortOrder: 1 },
        { groupName: 'Milk Pairing', optionName: 'Barista Oat Milk', priceDeltaRon: 0, sortOrder: 2 },
      ],
    },
    {
      slug: 'red-sector-velvet-gateau',
      sku: 'SP-002',
      categorySlug: 'specials',
      name: 'Racing Red Raspberry & Mascarpone Gateau',
      shortDescription: 'Velvet cocoa sponge layered with mascarpone mousse & tart raspberry coulis.',
      description: 'Limited-edition motorsport patisserie slice combining ruby raspberry coulis, whipped Italian mascarpone, and crisp dark chocolate aero shards.',
      priceRon: 31,
      imageUrl: '/red_velvet_cake.png',
      ingredients: 'Mascarpone Cheese, Raspberries, Cocoa Powder, Wheat Flour, Eggs, Dark Chocolate, Sugar',
      allergens: 'Milk, Eggs, Gluten (Wheat)',
      calories: 430,
      caffeineMg: 15,
      prepTimeMin: 4,
      telemetryCode: 'LIMITED EDITION',
      isFeatured: false,
      isSpecial: true,
      options: [],
    },
  ];

  const smartProductMeta: Record<
    string,
    {
      isBestseller?: boolean;
      isNew?: boolean;
      isSeasonal?: boolean;
      isRecommended?: boolean;
      proteinG?: number;
      carbsG?: number;
      fatG?: number;
      removableIngredients?: string;
    }
  > = {
    'apex-double-espresso': { isBestseller: true, isRecommended: true, proteinG: 1, carbsG: 1, fatG: 0 },
    'chicane-velvet-flat-white': { isBestseller: true, isRecommended: true, proteinG: 7, carbsG: 10, fatG: 7 },
    'pole-position-latte': { isBestseller: true, isSeasonal: true, proteinG: 8, carbsG: 22, fatG: 10 },
    'pitwall-cortado': { isRecommended: true, proteinG: 4, carbsG: 5, fatG: 4 },
    'v60-single-origin-pour-over': { isNew: true, isRecommended: true, proteinG: 0, carbsG: 1, fatG: 0 },
    'wet-weather-nitro-cold-brew': { isSeasonal: true, isRecommended: true, proteinG: 0, carbsG: 15, fatG: 0, removableIngredients: 'Fresh Blood Orange, Rosemary Sprig' },
    'suzuka-ceremonial-matcha': { isNew: true, proteinG: 4, carbsG: 18, fatG: 5 },
    'black-carbon-charcoal-mocha': { isSeasonal: true, proteinG: 7, carbsG: 36, fatG: 14, removableIngredients: 'Light Cream, Maldon Sea Salt' },
    'parc-ferme-truffle-eggs-benedict': {
      isBestseller: true,
      isRecommended: true,
      proteinG: 24,
      carbsG: 34,
      fatG: 32,
      removableIngredients: 'Black Truffle Hollandaise, Baby Watercress, Chives',
    },
    'artisan-butter-croissant': {
      isBestseller: true,
      proteinG: 6,
      carbsG: 34,
      fatG: 18,
      removableIngredients: 'Raspberry-Hibiscus Compote',
    },
    'silverstone-cheddar-herb-scone': {
      isNew: true,
      proteinG: 9,
      carbsG: 38,
      fatG: 19,
      removableIngredients: 'Whipped Smoked Butter, Fresh Chives',
    },
    'monza-burrata-prosciutto-focaccia': {
      isBestseller: true,
      isRecommended: true,
      proteinG: 29,
      carbsG: 52,
      fatG: 34,
      removableIngredients: 'Prosciutto Crudo, Pugliese Burrata, Pistachio Basil Pesto, Arugula, Confit Cherry Tomatoes',
    },
    'wagyu-paddock-smash-sliders': {
      isBestseller: true,
      isRecommended: true,
      proteinG: 42,
      carbsG: 56,
      fatG: 41,
      removableIngredients: 'Gruyère Cheese, Caramelized Shallots, Espresso-Balsamic Glaze, Rosemary',
    },
    'carbon-fudge-espresso-brownie': {
      isRecommended: true,
      proteinG: 6,
      carbsG: 42,
      fatG: 24,
      removableIngredients: 'Maldon Sea-Salt Crystals',
    },
    'san-sebastian-burnt-cheesecake': {
      isBestseller: true,
      isRecommended: true,
      proteinG: 9,
      carbsG: 39,
      fatG: 29,
      removableIngredients: 'Warm Dark Chocolate Sauce',
    },
    'amalfi-yuzu-lemon-tart': {
      isSeasonal: true,
      isNew: true,
      proteinG: 5,
      carbsG: 44,
      fatG: 17,
    },
    'grand-prix-weekend-tasting-flight': {
      isSeasonal: true,
      isRecommended: true,
      isNew: true,
      proteinG: 4,
      carbsG: 6,
      fatG: 4,
    },
    'red-sector-velvet-gateau': {
      isSeasonal: true,
      isNew: true,
      proteinG: 7,
      carbsG: 46,
      fatG: 23,
      removableIngredients: 'Dark Chocolate Aero Shards, Raspberry Coulis',
    },
  };

  function buildRichCustomizerOptions(
    categorySlug: string,
    baseOptions: Array<{ groupName: string; optionName: string; priceDeltaRon: number; sortOrder: number }>
  ) {
    if (categorySlug === 'coffee' || categorySlug === 'drinks' || (categorySlug === 'specials' && baseOptions.length > 0)) {
      const isCoffee = categorySlug === 'coffee';
      const groups: Array<{
        groupName: string;
        optionName: string;
        priceDeltaRon: number;
        allowMultiple: boolean;
        maxSelections: number;
        sortOrder: number;
      }> = [];
      let order = 1;
      const pushGroup = (
        groupName: string,
        allowMultiple: boolean,
        maxSelections: number,
        items: Array<[string, number]>
      ) => {
        for (const [optionName, priceDeltaRon] of items) {
          groups.push({
            groupName,
            optionName,
            priceDeltaRon,
            allowMultiple,
            maxSelections,
            sortOrder: order++,
          });
        }
      };

      if (isCoffee) {
        pushGroup('Coffee Type', false, 1, [
          ['House Telemetry Arabica Blend', 0],
          ['Single-Origin Ethiopia Yirgacheffe', 4],
          ['Colombia Geisha Micro-Lot', 8],
          ['Swiss Water Organic Decaf', 2],
        ]);
        pushGroup('Espresso Shots', false, 1, [
          ['Double Ristretto (18g Standard)', 0],
          ['Single Espresso Shot (9g)', 0],
          ['Triple Extraction (+9g)', 5],
          ['Quad Paddock Extraction (+18g)', 9],
        ]);
      } else {
        for (const bo of baseOptions) {
          groups.push({
            groupName: bo.groupName,
            optionName: bo.optionName,
            priceDeltaRon: bo.priceDeltaRon,
            allowMultiple: false,
            maxSelections: 1,
            sortOrder: order++,
          });
        }
      }

      pushGroup('Milk Type', false, 1, [
        ['Whole Organic Jersey Milk', 0],
        ['Barista Oat Milk', 4],
        ['Roasted Almond Milk', 4],
        ['Coconut Barista Milk', 4],
        ['Lactose-Free Dairy Milk', 2],
        ['No Milk (Pure Extraction)', 0],
      ]);
      pushGroup('Drink Size', false, 1, [
        ['Regular Ceramic (240 ml)', 0],
        ['Small / Cortado Cut (160 ml)', 0],
        ['Large Grand Prix (350 ml)', 5],
      ]);
      pushGroup('Temperature', false, 1, [
        ['Barista Precision (62°C)', 0],
        ['Extra Hot (68°C)', 0],
        ['Warm Ready-to-Sip (54°C)', 0],
        ['Over Crystal Ice', 0],
      ]);
      pushGroup('Syrups', true, 3, [
        ['Madagascar Bourbon Vanilla', 3],
        ['Salted Artisan Caramel', 3],
        ['Roasted Piedmont Hazelnut', 4],
        ['Sugar-Free Vanilla Bean', 3],
      ]);
      pushGroup('Toppings', true, 3, [
        ['Raw Organic Cacao Dust', 0],
        ['Ceylon Cinnamon Dust', 0],
        ['Artisan Whipped Cream', 3],
        ['70% Dark Chocolate Shavings', 4],
      ]);
      pushGroup('Extra Ingredients', true, 3, [
        ['Velvet Vanilla Cold Foam', 5],
        ['Wildflower Honey Drizzle', 3],
        ['Cardamom Pod Infusion', 2],
      ]);

      return groups;
    }

    if (categorySlug === 'food' || categorySlug === 'breakfast') {
      const groups: Array<{
        groupName: string;
        optionName: string;
        priceDeltaRon: number;
        allowMultiple: boolean;
        maxSelections: number;
        sortOrder: number;
      }> = [];
      let order = 1;

      if (baseOptions.length > 0) {
        for (const bo of baseOptions) {
          groups.push({
            groupName: bo.groupName,
            optionName: bo.optionName,
            priceDeltaRon: bo.priceDeltaRon,
            allowMultiple: false,
            maxSelections: 1,
            sortOrder: order++,
          });
        }
      } else {
        for (const [optName, delta] of [
          ['House Sourdough / Artisan Base', 0],
          ['Gluten-Free Seeded Loaf', 6],
        ] as Array<[string, number]>) {
          groups.push({
            groupName: 'Base Ingredient Choice',
            optionName: optName,
            priceDeltaRon: delta,
            allowMultiple: false,
            maxSelections: 1,
            sortOrder: order++,
          });
        }
      }

      for (const [optName, delta] of [
        ['Fresh Pugliese Burrata (60g)', 12],
        ['24-Month Prosciutto Crudo', 11],
        ['Organic Poached Free-Range Egg', 6],
        ['Sliced Hass Avocado', 8],
        ['24-Month Parmigiano Reggiano', 6],
        ['Shaved Black Umbrian Truffle', 15],
      ] as Array<[string, number]>) {
        groups.push({
          groupName: 'Extra Ingredients',
          optionName: optName,
          priceDeltaRon: delta,
          allowMultiple: true,
          maxSelections: 5,
          sortOrder: order++,
        });
      }

      if (!baseOptions.some((b) => b.groupName === 'Side Choice')) {
        for (const [optName, delta] of [
          ['Standard Bistro Plating', 0],
          ['Citrus Arugula & Pine Nut Salad', 7],
          ['Rosemary Sea-Salt Baby Potatoes', 8],
          ['Warm Stone-Baked Focaccia', 6],
        ] as Array<[string, number]>) {
          groups.push({
            groupName: 'Side Garnish',
            optionName: optName,
            priceDeltaRon: delta,
            allowMultiple: false,
            maxSelections: 1,
            sortOrder: order++,
          });
        }
      }

      for (const [optName, delta] of [
        ['Roasted Garlic & Truffle Aioli', 4],
        ['Bronte Pistachio Basil Pesto', 5],
        ['Calabrian Chili Crisp Oil', 3],
        ['Aged Espresso-Balsamic Reduction', 3],
      ] as Array<[string, number]>) {
        groups.push({
          groupName: 'Sauces',
          optionName: optName,
          priceDeltaRon: delta,
          allowMultiple: true,
          maxSelections: 3,
          sortOrder: order++,
        });
      }

      return groups;
    }

    // Desserts & Pastry
    const groups: Array<{
      groupName: string;
      optionName: string;
      priceDeltaRon: number;
      allowMultiple: boolean;
      maxSelections: number;
      sortOrder: number;
    }> = baseOptions.map((bo, idx) => ({
      groupName: bo.groupName,
      optionName: bo.optionName,
      priceDeltaRon: bo.priceDeltaRon,
      allowMultiple: false,
      maxSelections: 1,
      sortOrder: idx + 1,
    }));

    let order = groups.length + 1;
    for (const [optName, delta] of [
      ['Madagascar Vanilla Bean Gelato Scoop', 9],
      ['Warm 64% Dark Chocolate Ganache Pour', 5],
      ['Fresh Berry & Mint Garnish', 4],
    ] as Array<[string, number]>) {
      groups.push({
        groupName: 'Pastry Accompaniments',
        optionName: optName,
        priceDeltaRon: delta,
        allowMultiple: true,
        maxSelections: 3,
        sortOrder: order++,
      });
    }
    return groups;
  }

  const productRecords: Record<string, { id: string; priceRon: number; name: string }> = {};
  for (const p of productDefs) {
    const { categorySlug, options, ...fields } = p;
    const meta = smartProductMeta[p.slug] || {};
    const prepStationType =
      categorySlug === 'coffee' || categorySlug === 'drinks' || (categorySlug === 'specials' && p.slug.includes('flight'))
        ? 'COFFEE_BAR'
        : categorySlug === 'desserts' || categorySlug === 'specials'
        ? 'PASTRY_BAR'
        : 'KITCHEN';

    const productData = {
      ...fields,
      prepStationType,
      isBestseller: meta.isBestseller ?? false,
      isNew: meta.isNew ?? false,
      isSeasonal: meta.isSeasonal ?? fields.isSpecial ?? false,
      isRecommended: meta.isRecommended ?? fields.isFeatured ?? false,
      proteinG: meta.proteinG ?? null,
      carbsG: meta.carbsG ?? null,
      fatG: meta.fatG ?? null,
      removableIngredients: meta.removableIngredients ?? '',
      categoryId: categories[categorySlug].id,
    };

    const saved = await prisma.product.upsert({
      where: { slug: p.slug },
      update: productData,
      create: productData,
    });
    productRecords[p.slug] = { id: saved.id, priceRon: saved.priceRon, name: saved.name };

    // Replace options idempotently with full Coffee / Food Customizer groups
    const richOptions = buildRichCustomizerOptions(categorySlug, options);
    await prisma.productOption.deleteMany({ where: { productId: saved.id } });
    if (richOptions.length > 0) {
      await prisma.productOption.createMany({
        data: richOptions.map((o) => ({
          productId: saved.id,
          groupName: o.groupName,
          optionName: o.optionName,
          priceDeltaRon: o.priceDeltaRon,
          isRequired: false,
          allowMultiple: o.allowMultiple,
          maxSelections: o.maxSelections,
          isAvailable: true,
          sortOrder: o.sortOrder,
        })),
      });
    }

    // Associate with BOTH locations (demonstrating multi-location menu availability)
    await prisma.locationProduct.upsert({
      where: { locationId_productId: { locationId: locConstanta.id, productId: saved.id } },
      update: { isAvailable: true },
      create: { locationId: locConstanta.id, productId: saved.id, isAvailable: true },
    });
    await prisma.locationProduct.upsert({
      where: { locationId_productId: { locationId: locBucharest.id, productId: saved.id } },
      update: { isAvailable: true },
      create: { locationId: locBucharest.id, productId: saved.id, isAvailable: true },
    });
  }

  // 8. Inventory Items & Product Stock Links
  const invSeeds = [
    { sku: 'INV-BEANS-HOUSE', name: 'Apex Telemetry Arabica Blend Beans', category: 'Coffee Beans', unit: 'g', stockQuantity: 8500, minStockLevel: 2000, costPerUnitRon: 0.14 },
    { sku: 'INV-BEANS-MICRO', name: 'Panama Pacamara Micro-Lot Beans', category: 'Coffee Beans', unit: 'g', stockQuantity: 620, minStockLevel: 800, costPerUnitRon: 0.32 }, // Low stock alert demo!
    { sku: 'INV-MILK-WHOLE', name: 'Organic Whole Jersey Milk', category: 'Dairy & Plant', unit: 'ml', stockQuantity: 24000, minStockLevel: 6000, costPerUnitRon: 0.01 },
    { sku: 'INV-MILK-OAT', name: 'Barista Oat Milk', category: 'Dairy & Plant', unit: 'ml', stockQuantity: 3200, minStockLevel: 4000, costPerUnitRon: 0.016 }, // Low stock alert demo!
    { sku: 'INV-MATCHA-UJI', name: 'Uji Ceremonial Matcha Powder', category: 'Tea & Botanicals', unit: 'g', stockQuantity: 950, minStockLevel: 250, costPerUnitRon: 0.65 },
    { sku: 'INV-PASTRY-CROISSANT', name: 'Normandy Butter Croissant Batch', category: 'Bakery', unit: 'pcs', stockQuantity: 42, minStockLevel: 12, costPerUnitRon: 5.5 },
    { sku: 'INV-BURRATA', name: 'Fresh Pugliese Burrata 125g', category: 'Kitchen', unit: 'pcs', stockQuantity: 28, minStockLevel: 10, costPerUnitRon: 14.0 },
    { sku: 'INV-CHEESECAKE', name: 'Basque Burnt Cheesecake Portions', category: 'Pastry', unit: 'portions', stockQuantity: 24, minStockLevel: 8, costPerUnitRon: 9.5 },
  ];

  const invMap: Record<string, string> = {};
  for (const item of invSeeds) {
    const savedCt = await prisma.inventoryItem.upsert({
      where: { locationId_sku: { locationId: locConstanta.id, sku: item.sku } },
      update: item,
      create: { ...item, locationId: locConstanta.id },
    });
    invMap[item.sku] = savedCt.id;

    await prisma.inventoryItem.upsert({
      where: { locationId_sku: { locationId: locBucharest.id, sku: item.sku } },
      update: { ...item, stockQuantity: Math.round(item.stockQuantity * 1.2) },
      create: { ...item, locationId: locBucharest.id, stockQuantity: Math.round(item.stockQuantity * 1.2) },
    });
  }

  // Link key products to inventory so orders automatically deduct stock
  const usageLinks = [
    { slug: 'apex-double-espresso', sku: 'INV-BEANS-HOUSE', qty: 18 },
    { slug: 'chicane-velvet-flat-white', sku: 'INV-BEANS-HOUSE', qty: 18 },
    { slug: 'chicane-velvet-flat-white', sku: 'INV-MILK-WHOLE', qty: 160 },
    { slug: 'pole-position-latte', sku: 'INV-BEANS-HOUSE', qty: 18 },
    { slug: 'pole-position-latte', sku: 'INV-MILK-WHOLE', qty: 220 },
    { slug: 'grand-prix-weekend-tasting-flight', sku: 'INV-BEANS-MICRO', qty: 36 },
    { slug: 'suzuka-ceremonial-matcha', sku: 'INV-MATCHA-UJI', qty: 4 },
    { slug: 'artisan-butter-croissant', sku: 'INV-PASTRY-CROISSANT', qty: 1 },
    { slug: 'monza-burrata-prosciutto-focaccia', sku: 'INV-BURRATA', qty: 1 },
    { slug: 'san-sebastian-burnt-cheesecake', sku: 'INV-CHEESECAKE', qty: 1 },
  ];

  for (const link of usageLinks) {
    const prod = productRecords[link.slug];
    const invId = invMap[link.sku];
    if (prod && invId) {
      await prisma.productInventoryUsage.upsert({
        where: { productId_inventoryItemId: { productId: prod.id, inventoryItemId: invId } },
        update: { quantityUsed: link.qty },
        create: { productId: prod.id, inventoryItemId: invId, quantityUsed: link.qty },
      });
    }
  }

  // 9. Events (Race Viewing & Café Experiences)
  const now = new Date();
  const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  inThreeDays.setHours(16, 0, 0, 0);
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  inSevenDays.setHours(19, 30, 0, 0);
  const inTwelveDays = new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000);
  inTwelveDays.setHours(18, 0, 0, 0);

  const eventSeeds = [
    {
      slug: 'abu-dhabi-twilight-finale-watch-party',
      locationId: locConstanta.id,
      title: 'Abu Dhabi Twilight Finale — Live Pit-Wall Screening',
      subtitle: '4K Laser Projection • Live Telemetry Timing Wall • Welcome Espresso Tonic',
      description: 'Join fellow motorsport enthusiasts for the twilight season finale screening at our Constanța Flagship Lounge. Includes a welcome Wet-Compound Cold Brew Tonic, live sector timing commentary, and reserved grandstand seating.',
      category: 'RACE_WATCH_PARTY',
      circuitName: 'Yas Marina Twilight Circuit (Editorial Showcase)',
      eventDate: inThreeDays,
      imageUrl: '/paddock_tracks.png',
      totalSeats: 48,
      priceRon: 45,
      isFeatured: true,
      isRaceWeekend: true,
    },
    {
      slug: 'micro-lot-cupping-telemetry-night',
      locationId: locConstanta.id,
      title: '9-Bar Extraction Lab & Panama Geisha Cupping Night',
      subtitle: 'Hosted by Head Roaster • Refractometer TDS Tasting Session',
      description: 'An intimate sensory workshop exploring how water chemistry, roast curves, and pressure profiling shape sweetness and clarity across four rare micro-lot coffees.',
      category: 'TASTING_NIGHT',
      circuitName: 'Roastery Sensory Bay • Tomis 65',
      eventDate: inSevenDays,
      imageUrl: '/circuit_academy.png',
      totalSeats: 18,
      priceRon: 65,
      isFeatured: true,
      isRaceWeekend: false,
    },
    {
      slug: 'hot-lap-time-trial-challenge',
      locationId: locConstanta.id,
      title: 'Friday Night Time-Trial Simulator Shootout',
      subtitle: 'Fastest Clean Lap Wins 500 Paddock Pass Points & Brunch for Two',
      description: 'Step into our direct-drive Aero Simulator Bay for a 5-lap qualifying shootout on classic European high-speed circuits, paired with zero-proof botanical cocktails and bistro sliders.',
      category: 'SIMULATOR_TOURNAMENT',
      circuitName: 'Spa-Francorchamps / Monza Historic Layout (Sample Event)',
      eventDate: inTwelveDays,
      imageUrl: '/paddock_teams.png',
      totalSeats: 24,
      priceRon: 35,
      isFeatured: false,
      isRaceWeekend: true,
    },
  ];

  for (const ev of eventSeeds) {
    await prisma.event.upsert({
      where: { slug: ev.slug },
      update: ev,
      create: ev,
    });
  }

  // 10. Sample Reservations & Live Kitchen Orders (Idempotent check)
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    const todayStr = new Date().toISOString().split('T')[0];
    const resStart = new Date(`${todayStr}T19:00:00`);
    const resEnd = new Date(resStart.getTime() + 90 * 60 * 1000);

    const sampleRes = await prisma.reservation.create({
      data: {
        reservationCode: 'RES-9016',
        locationId: locConstanta.id,
        tableId: tableMap['CT-TP2'],
        userId: customerUser.id,
        customerName: customerUser.fullName,
        customerEmail: customerUser.email,
        customerPhone: customerUser.phone || '+40 744 880 912',
        guests: 4,
        date: todayStr,
        startTime: '19:00',
        endTime: '20:30',
        startAt: resStart,
        endAt: resEnd,
        durationMin: 90,
        status: 'APPROVED',
        specialRequests: 'Direct view of the race telemetry screen if available.',
      },
    });

    // Order 1: NEW incoming pickup order for Kitchen Dashboard demo
    await prisma.order.create({
      data: {
        orderNumber: 'APX-1001',
        locationId: locConstanta.id,
        userId: customerUser.id,
        orderMode: 'PICKUP',
        status: 'NEW',
        pickupTimeLabel: 'In 15 mins',
        customerName: customerUser.fullName,
        customerEmail: customerUser.email,
        customerPhone: customerUser.phone || '+40 744 880 912',
        specialInstructions: 'Extra hot cup please',
        subtotalRon: 44,
        discountRon: 0,
        totalRon: 44,
        loyaltyPointsEarned: 44,
        stockDeducted: true,
        items: {
          create: [
            {
              productId: productRecords['chicane-velvet-flat-white'].id,
              productName: 'Chicane Velvet Flat White',
              quantity: 2,
              unitPriceRon: 22,
              customizationSummary: 'Barista Oat Milk, Unsweetened',
              lineTotalRon: 44,
            },
          ],
        },
        payment: {
          create: {
            method: 'PAY_AT_LOCATION',
            status: 'PENDING',
            amountRon: 44,
          },
        },
      },
    });

    // Order 2: PREPARING dine-in pre-order linked to reservation & table TP2
    await prisma.order.create({
      data: {
        orderNumber: 'APX-1002',
        locationId: locConstanta.id,
        userId: customerUser.id,
        reservationId: sampleRes.id,
        tableId: tableMap['CT-TP2'],
        orderMode: 'DINE_IN',
        status: 'PREPARING',
        pickupTimeLabel: '19:00 Arrival (Table TP2)',
        customerName: customerUser.fullName,
        customerEmail: customerUser.email,
        customerPhone: customerUser.phone || '+40 744 880 912',
        specialInstructions: 'Serve espresso flight after savory focaccia.',
        subtotalRon: 91,
        discountRon: 0,
        totalRon: 91,
        loyaltyPointsEarned: 91,
        stockDeducted: true,
        items: {
          create: [
            {
              productId: productRecords['monza-burrata-prosciutto-focaccia'].id,
              productName: 'Monza Rosemary Focaccia & Pugliese Burrata',
              quantity: 1,
              unitPriceRon: 49,
              customizationSummary: 'With Prosciutto Crudo',
              lineTotalRon: 49,
            },
            {
              productId: productRecords['grand-prix-weekend-tasting-flight'].id,
              productName: 'Grand Prix 3-Stage Extraction Flight',
              quantity: 1,
              unitPriceRon: 42,
              customizationSummary: 'Barista Oat Milk',
              lineTotalRon: 42,
            },
          ],
        },
        payment: {
          create: {
            method: 'PAY_AT_LOCATION',
            status: 'PENDING',
            amountRon: 91,
          },
        },
      },
    });

    // Order 3: COMPLETED paid order (so today's revenue & analytics are populated)
    await prisma.order.create({
      data: {
        orderNumber: 'APX-1000',
        locationId: locConstanta.id,
        orderMode: 'PICKUP',
        status: 'COMPLETED',
        pickupTimeLabel: 'Collected',
        customerName: 'Mihai Georgescu',
        customerEmail: 'mihai@example.ro',
        customerPhone: '+40 731 400 210',
        subtotalRon: 73,
        discountRon: 0,
        totalRon: 73,
        loyaltyPointsEarned: 0,
        stockDeducted: true,
        items: {
          create: [
            {
              productId: productRecords['parc-ferme-truffle-eggs-benedict'].id,
              productName: 'Parc Fermé Truffle Brioche & Poached Eggs',
              quantity: 1,
              unitPriceRon: 44,
              customizationSummary: 'Classic Vegetarian',
              lineTotalRon: 44,
            },
            {
              productId: productRecords['san-sebastian-burnt-cheesecake'].id,
              productName: 'Basque Burnt Vanilla Bean Cheesecake',
              quantity: 1,
              unitPriceRon: 29,
              customizationSummary: 'Standard',
              lineTotalRon: 29,
            },
          ],
        },
        payment: {
          create: {
            method: 'CASH_AT_COLLECTION',
            status: 'PAID',
            amountRon: 73,
            markedPaidById: adminUser.id,
            markedPaidAt: new Date(),
            referenceNote: 'Paid at counter POS',
          },
        },
      },
    });

    await prisma.notification.create({
      data: {
        userId: customerUser.id,
        locationId: locConstanta.id,
        type: 'RESERVATION',
        title: 'Table TP2 Confirmed — Constanța Flagship',
        message: 'Your reservation RES-9016 for 4 guests at 19:00 is approved and linked with Dine-In Order APX-1002.',
        linkUrl: '/account',
      },
    });
  }

  // 11. Multi-Location Preparation Stations (Separate Coffee Bar, Kitchen, and Pastry Queues)
  const stationDefs = [
    { code: 'COFFEE_BAR', name: '9-Bar Espresso & Beverage Bar', stationType: 'COFFEE_BAR', targetSlaMin: 5 },
    { code: 'KITCHEN', name: 'Hot Bistro & Stone-Oven Kitchen', stationType: 'KITCHEN', targetSlaMin: 14 },
    { code: 'PASTRY_BAR', name: 'Viennoiserie & Pâtisserie Pass', stationType: 'PASTRY_BAR', targetSlaMin: 6 },
  ];
  for (const loc of [locConstanta, locBucharest]) {
    for (const st of stationDefs) {
      await prisma.preparationStation.upsert({
        where: { locationId_code: { locationId: loc.id, code: st.code } },
        update: st,
        create: { ...st, locationId: loc.id },
      });
    }
  }

  // 12. Discounts & Personalized Member Offers
  const discountDefs = [
    {
      code: 'APEXWELCOME10',
      title: '10% Welcome Pit-Stop Offer',
      description: '10% off orders above 40 RON for any guest or new member.',
      discountType: 'PERCENTAGE',
      value: 10,
      minOrderRon: 40,
      maxDiscountRon: 35,
      targetTier: null,
      isPersonalized: false,
      isActive: true,
    },
    {
      code: 'DRIVER15',
      title: 'Driver Tier Personalized 15% Espresso & Brunch Perk',
      description: 'Exclusive 15% personalized discount unlocked at Driver tier and above.',
      discountType: 'PERCENTAGE',
      value: 15,
      minOrderRon: 50,
      maxDiscountRon: 45,
      targetTier: 'DRIVER',
      isPersonalized: true,
      isActive: true,
    },
    {
      code: 'CHAMPION25',
      title: 'Champion Tier 25 RON Bistro Credit',
      description: '25 RON off dine-in or scheduled orders over 110 RON for Champion & Legend members.',
      discountType: 'FIXED_RON',
      value: 25,
      minOrderRon: 110,
      maxDiscountRon: 25,
      targetTier: 'CHAMPION',
      isPersonalized: true,
      isActive: true,
    },
    {
      code: 'RACEWEEKEND12',
      title: 'Race Weekend Screening 12% Perk',
      description: '12% off group and race-screening pre-orders above 80 RON.',
      discountType: 'PERCENTAGE',
      value: 12,
      minOrderRon: 80,
      maxDiscountRon: 50,
      targetTier: null,
      isPersonalized: false,
      isActive: true,
    },
  ];
  for (const d of discountDefs) {
    await prisma.discount.upsert({
      where: { code: d.code },
      update: d,
      create: d,
    });
  }

  // Seed default saved favorites for demo customer
  for (const favSlug of ['apex-double-espresso', 'chicane-velvet-flat-white', 'monza-burrata-prosciutto-focaccia']) {
    if (productRecords[favSlug]) {
      await prisma.favoriteProduct.upsert({
        where: { userId_productId: { userId: customerUser.id, productId: productRecords[favSlug].id } },
        update: {},
        create: { userId: customerUser.id, productId: productRecords[favSlug].id },
      });
    }
  }

  // 13. Corporate Profile & Media Kit Data (100% factual, zero fabricated claims or unauthorized affiliations)
  await prisma.corporateProfile.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      brandName: 'APEX Paddock Café & Bistro',
      legalEntityName: 'APEX Paddock Hospitality S.R.L.',
      tagline: 'Independent Motorsport-Inspired Specialty Coffee House & Contemporary Bistro',
      overview:
        'APEX Paddock Café & Bistro is an independently operated specialty hospitality platform combining precision 9-bar Arabica coffee extraction, contemporary bistro dining, direct-drive racing simulation lounges, and community motorsport viewing events.',
      vision:
        'To build Eastern Europe’s benchmark motorsport-culture hospitality network — uniting specialty roastery craftsmanship, responsible urban gastronomy, and safe sim-racing community spaces.',
      mission:
        'Deliver transparent, precision-crafted coffee and bistro hospitality supported by real-time digital ordering, interactive floor-plan reservations, and inclusive motorsport fan gatherings.',
      businessConcept:
        'A hybrid daytime specialty roastery café and evening motorsport bistro operating across flagship café and restaurant formats, engineered around digital Paddock Pass loyalty, QR table ordering, and multi-station kitchen telemetry.',
      motorsportConnection:
        'Inspired by race engineering discipline — thermal stability, flow-rate telemetry, ergonomic cockpit design, and pit-crew teamwork — expressed strictly through original industrial design, original editorial content, and community sim-racing.',
      currentOperations:
        'Operating configured venues in Constanța (Bulevardul Tomis 65 — Flagship Café & Sim Bay) and București (Calea Floreasca 112 — Bistro & Private Dining) on a unified multi-location management platform.',
      expansionStrategy:
        'Phased rollout to high-footfall urban technology and university hubs (Cluj-Napoca, Timișoara, Brașov) via standardized Preparation Stations, centralized inventory telemetry, and regional roastery supply partners.',
      targetAudience:
        'Specialty coffee aficionados, motorsport and sim-racing communities, corporate hospitality hosts, engineering students, and urban remote professionals.',
      marketingStrategy:
        'Community-led race screening nights, Paddock Pass loyalty retention, transparent single-origin cupping workshops, sim-racing time-trial events, and B2B corporate hospitality packages.',
      partnershipProposals:
        'We welcome structured dialogues across specialty green-coffee sourcing, commercial espresso hardware, direct-drive simulation rigs, sustainable packaging, road-safety awareness workshops, and formal licensing or event enquiries.',
      corporateEmail: 'partnerships@apexpaddock.ro',
      licensingEmail: 'licensing@apexpaddock.ro',
      pressEmail: 'media@apexpaddock.ro',
      corporatePhone: '+40 241 550 190',
      headquartersAddress: 'Bulevardul Tomis 65, Constanța, România',
      legalDisclaimer:
        'LEGAL & TRADEMARK NOTICE: APEX Paddock Café & Bistro (APEX Paddock Hospitality S.R.L.) is an independently owned and operated hospitality business. It is NOT officially affiliated with, endorsed by, sponsored by, or connected to Formula 1, Formula One Licensing B.V., the Fédération Internationale de l’Automobile (FIA), or any championship constructor or driver unless explicit written authorization is formally executed and published.',
      socialReachNote: 'Social media reach figures are only published when connected to verified channel audits.',
      verifiedSocialFollowers: null,
      mediaKitVersion: '2026.2',
    },
  });

  // 14. Partnership Opportunities (Clearly separated as OPEN_OPPORTUNITY — zero fabricated official partnerships)
  const opportunityDefs = [
    {
      slug: 'motorsport-organizations-clubs',
      category: 'MOTORSPORT_ORG',
      title: 'National & Regional Motorsport Organizations',
      subtitle: 'Karting clubs, sim-racing leagues, and collegiate Formula Student engineering teams',
      description: 'Host season briefings, engineering design reviews, and community watch gatherings in our multi-screen hospitality lounges.',
      deliverables: 'Dedicated lounge reservation blocks • Telemetry projector & audio feed • Custom catering & zero-proof beverage packages',
      collaborationStatus: 'OPEN_OPPORTUNITY',
      sortOrder: 1,
    },
    {
      slug: 'fia-road-safety-initiatives',
      category: 'FIA_INITIATIVE',
      title: 'Road Safety & Safe-Driving Community Initiatives',
      subtitle: 'Prospective alignment with FIA-inspired Vision Zero & youth road-safety awareness campaigns',
      description: 'Open invitation for accredited road-safety foundations and national automobile clubs to co-host reaction-time and zero-alcohol driving workshops using our simulator bays.',
      deliverables: 'Complimentary educational venue hours • Zero-proof botanical drink menu spotlights • Simulator reaction & braking distance demos',
      collaborationStatus: 'OPEN_OPPORTUNITY',
      sortOrder: 2,
    },
    {
      slug: 'formula-1-licensing-enquiries',
      category: 'F1_LICENSING',
      title: 'Official Motorsport Licensing & Broadcast Rights Enquiries',
      subtitle: 'Dedicated compliance desk for rights holders, commercial licensing agents, and broadcast distributors',
      description: 'Structured corporate channel for commercial venue screening licenses, authorized merchandise distribution proposals, and IP compliance verification.',
      deliverables: 'Direct legal & executive review • Documented venue capacity & technical specs • Strict brand-guideline adherence',
      collaborationStatus: 'OPEN_OPPORTUNITY',
      sortOrder: 3,
    },
    {
      slug: 'racing-event-organizers',
      category: 'EVENT_ORGANIZER',
      title: 'Racing Event & Festival Organizers',
      subtitle: 'Pop-up specialty espresso bars for track days, hillclimbs, and automotive concours events',
      description: 'Deploy our mobile 9-bar espresso and cold-brew telemetry unit to accredited motorsport paddocks, classic car rallies, and exhibition halls.',
      deliverables: 'Self-contained mobile espresso bar • Certified specialty baristas • Digital QR ordering & Paddock Pass integration',
      collaborationStatus: 'OPEN_OPPORTUNITY',
      sortOrder: 4,
    },
    {
      slug: 'coffee-beverage-brands',
      category: 'COFFEE_BEVERAGE',
      title: 'Specialty Coffee Roasters & Craft Beverage Producers',
      subtitle: 'Direct-trade green bean importers, micro-lot farms, and botanical tonic makers',
      description: 'Collaborate on seasonal guest espresso hoppers, refractometer cupping nights, and co-developed zero-proof aperitifs.',
      deliverables: 'Featured micro-lot menu placement • Transparent farm & altitude attribution • Co-hosted sensory workshops',
      collaborationStatus: 'OPEN_OPPORTUNITY',
      sortOrder: 5,
    },
    {
      slug: 'technology-telemetry-companies',
      category: 'TECHNOLOGY',
      title: 'Technology, Sim-Hardware & Telemetry Companies',
      subtitle: 'Direct-drive wheel makers, acoustic engineering brands, and hospitality POS innovators',
      description: 'Showcase force-feedback cockpits, low-latency displays, and precision brewing sensors inside our physical Engineering Bay.',
      deliverables: 'Permanent in-venue hardware showcase • Supervised guest demo sessions • Real-world durability & UX feedback',
      collaborationStatus: 'OPEN_OPPORTUNITY',
      sortOrder: 6,
    },
    {
      slug: 'automotive-manufacturers-dealers',
      category: 'AUTOMOTIVE',
      title: 'Automotive Brands & Performance Dealerships',
      subtitle: 'Morning owners-club drives, EV charging hospitality, and private launch breakfasts',
      description: 'Partner on weekend cars-and-coffee mornings, private customer handovers, and executive dining experiences.',
      deliverables: 'Reserved terrace & VIP suite buyouts • Bespoke tasting menus • Curated guest welcome kits',
      collaborationStatus: 'OPEN_OPPORTUNITY',
      sortOrder: 7,
    },
    {
      slug: 'sustainability-circular-economy',
      category: 'SUSTAINABILITY',
      title: 'Sustainability & Circular Economy Organizations',
      subtitle: 'Spent coffee-ground upcycling, reusable cup networks, and composting partners',
      description: 'Scale measurable waste diversion across our cafés through closed-loop packaging, spent-chaff composting, and energy monitoring.',
      deliverables: 'Auditable monthly waste & packaging logs • In-store returnable cup incentives • Joint community impact reports',
      collaborationStatus: 'OPEN_OPPORTUNITY',
      sortOrder: 8,
    },
    {
      slug: 'local-artisans-suppliers',
      category: 'LOCAL_BUSINESS',
      title: 'Local Artisans, Bakeries & Regional Farms',
      subtitle: 'Dobrogea & Muntenia dairy farms, organic micro-greens, and sourdough bakers',
      description: 'Shorten our cold-chain footprint by supplying daily fresh dairy, free-range eggs, and seasonal produce directly to our kitchens.',
      deliverables: 'Predictable standing weekly purchase orders • Menu provenance credit • Prompt local supplier settlement',
      collaborationStatus: 'CONFIRMED_PARTNER',
      partnerName: 'Regional Dobrogea & Muntenia Artisan Supply Network (Verified Local Sourcing)',
      sortOrder: 9,
    },
  ];

  for (const opp of opportunityDefs) {
    await prisma.partnershipOpportunity.upsert({
      where: { slug: opp.slug },
      update: opp,
      create: opp,
    });
  }

  // 15. Evidence-Based Sustainability & Community Initiatives
  const sustainabilityDefs = [
    {
      slug: 'spent-coffee-grounds-composting',
      category: 'WASTE_REDUCTION',
      title: 'Spent Espresso Puck & Roastery Chaff Diversion',
      summary: 'Daily collection of spent Arabica coffee grounds separated at the knock-box for local urban gardening and mushroom substrate partners.',
      evidenceBasis: 'Measured via daily barista closing weigh-ins and collection transfer logs at Constanța & București.',
      metricLabel: 'Grounds Separated for Compost / Reuse',
      metricValue: '85% of bar puck output',
      targetValue: '95% diversion target',
      progressPct: 85,
      status: 'ACTIVE',
      reportPeriod: 'Q4 2026 Operational Log',
      locationId: locConstanta.id,
      sortOrder: 1,
    },
    {
      slug: 'returnable-cup-byo-discount',
      category: 'REUSABLE_PACKAGING',
      title: 'Reusable Tumbler & Ceramic Dine-In Default',
      summary: 'All dine-in and simulator orders are served strictly in durable ceramic or borosilicate glass; takeaway guests receive reusable cup incentives and FSC-certified paper lids.',
      evidenceBasis: 'Tracked via POS dine-in vs. takeaway cup inventory depletion ratios.',
      metricLabel: 'Single-Use Cup Reduction on Dine-In',
      metricValue: '100% ceramic/glass dine-in',
      targetValue: '50% reusable takeaway share',
      progressPct: 78,
      status: 'ACTIVE',
      reportPeriod: 'Q4 2026 Operational Log',
      locationId: null,
      sortOrder: 2,
    },
    {
      slug: 'traceable-specialty-arabica-sourcing',
      category: 'RESPONSIBLE_SOURCING',
      title: 'Lot-Traceable Specialty Arabica & Regional Dairy',
      summary: 'Every coffee menu item lists origin region and processing method; dairy and eggs are sourced from inspected Romanian producers.',
      evidenceBasis: 'Verified against green-coffee lot certificates and supplier delivery invoices.',
      metricLabel: 'Menu Coffee Lot Traceability',
      metricValue: '100% origin-documented lots',
      targetValue: '100% maintained',
      progressPct: 100,
      status: 'ACTIVE',
      reportPeriod: 'Q4 2026 Operational Log',
      locationId: null,
      sortOrder: 3,
    },
    {
      slug: 'inverter-espresso-boiler-efficiency',
      category: 'ENERGY_EFFICIENCY',
      title: 'Insulated Multi-Boiler Standby & LED Telemetry Lighting',
      summary: 'Scheduled night-standby thermal profiles on espresso boilers, induction kitchen ranges, and low-wattage architectural LED fixtures.',
      evidenceBasis: 'Monitored via smart sub-meter schedules and closing checklist compliance.',
      metricLabel: 'Off-Hours Boiler Standby Reduction',
      metricValue: 'Scheduled 23:30–06:30 eco-mode',
      targetValue: 'Full sub-meter telemetry',
      progressPct: 80,
      status: 'ACTIVE',
      reportPeriod: 'Q4 2026 Operational Log',
      locationId: locConstanta.id,
      sortOrder: 4,
    },
    {
      slug: 'student-engineering-study-hours',
      category: 'COMMUNITY_PROJECTS',
      title: 'Engineering & Barista Apprenticeship Community Hours',
      summary: 'Hosting local university engineering study groups and open sensory brewing workshops during weekday off-peak hours.',
      evidenceBasis: 'Recorded through Event & Reservation system bookings.',
      metricLabel: 'Monthly Community Workshop Capacity',
      metricValue: '36+ workshop seats / month',
      targetValue: '60 seats / month',
      progressPct: 68,
      status: 'ACTIVE',
      reportPeriod: 'Q4 2026 Operational Log',
      locationId: locConstanta.id,
      sortOrder: 5,
    },
    {
      slug: 'zero-proof-pitwall-road-safety',
      category: 'ROAD_SAFETY_EDUCATION',
      title: 'Zero-Proof Pit-Wall & Reaction-Time Awareness',
      summary: 'Promoting 0.0% ABV botanical matchas, cold-brew tonics, and simulator braking-distance demonstrations emphasizing sober, attentive driving.',
      evidenceBasis: 'Verified 100% zero-alcohol daytime café beverage menu and simulator briefing prompts.',
      metricLabel: 'Zero-Proof Signature Beverage Share',
      metricValue: '100% non-alcoholic café menu',
      targetValue: 'Quarterly road-safety open day',
      progressPct: 90,
      status: 'ACTIVE',
      reportPeriod: 'Q4 2026 Operational Log',
      locationId: null,
      sortOrder: 6,
    },
  ];

  for (const s of sustainabilityDefs) {
    await prisma.sustainabilityInitiative.upsert({
      where: { slug: s.slug },
      update: s,
      create: s,
    });
  }

  console.log('✅ Seed completed! Locations, menu (RON), tables, inventory, events, loyalty, and staff accounts ready.');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
