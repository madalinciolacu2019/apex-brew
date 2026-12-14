-- CreateTable
CREATE TABLE "FavoriteProduct" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FavoriteProduct_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FavoriteProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PreparationStation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "locationId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "stationType" TEXT NOT NULL,
    "targetSlaMin" INTEGER NOT NULL DEFAULT 8,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PreparationStation_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WaitlistEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "waitlistCode" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "userId" TEXT,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "guests" INTEGER NOT NULL,
    "preferredZone" TEXT NOT NULL DEFAULT 'ANY',
    "requestedDate" TEXT NOT NULL,
    "requestedTime" TEXT NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'WAITING',
    "notifiedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WaitlistEntry_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "WaitlistEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Discount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "discountType" TEXT NOT NULL DEFAULT 'PERCENTAGE',
    "value" REAL NOT NULL,
    "minOrderRon" REAL NOT NULL DEFAULT 0,
    "maxDiscountRon" REAL,
    "targetTier" TEXT,
    "locationId" TEXT,
    "usageLimit" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "startsAt" DATETIME,
    "expiresAt" DATETIME,
    "isPersonalized" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Discount_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CorporateProfile" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "brandName" TEXT NOT NULL,
    "legalEntityName" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "overview" TEXT NOT NULL,
    "vision" TEXT NOT NULL,
    "mission" TEXT NOT NULL,
    "businessConcept" TEXT NOT NULL,
    "motorsportConnection" TEXT NOT NULL,
    "currentOperations" TEXT NOT NULL,
    "expansionStrategy" TEXT NOT NULL,
    "targetAudience" TEXT NOT NULL,
    "marketingStrategy" TEXT NOT NULL,
    "partnershipProposals" TEXT NOT NULL,
    "corporateEmail" TEXT NOT NULL,
    "licensingEmail" TEXT NOT NULL,
    "pressEmail" TEXT NOT NULL,
    "corporatePhone" TEXT NOT NULL,
    "headquartersAddress" TEXT NOT NULL,
    "legalDisclaimer" TEXT NOT NULL,
    "socialReachNote" TEXT,
    "verifiedSocialFollowers" INTEGER,
    "mediaKitVersion" TEXT NOT NULL DEFAULT '2026.1',
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PartnershipOpportunity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "deliverables" TEXT NOT NULL,
    "collaborationStatus" TEXT NOT NULL DEFAULT 'OPEN_OPPORTUNITY',
    "partnerName" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PartnershipApplication" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "contactPerson" TEXT NOT NULL,
    "businessEmail" TEXT NOT NULL,
    "phone" TEXT,
    "organizationType" TEXT NOT NULL,
    "partnershipCategory" TEXT NOT NULL,
    "proposedCollab" TEXT NOT NULL,
    "estimatedBudget" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "attachmentUrl" TEXT,
    "attachmentName" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "pipelineStage" TEXT NOT NULL DEFAULT 'INBOUND',
    "internalNotes" TEXT,
    "assignedTo" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PartnershipCommunicationLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "applicationId" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'INTERNAL_NOTE',
    "subject" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PartnershipCommunicationLog_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "PartnershipApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SustainabilityInitiative" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "evidenceBasis" TEXT NOT NULL,
    "metricLabel" TEXT NOT NULL,
    "metricValue" TEXT NOT NULL,
    "targetValue" TEXT,
    "progressPct" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "reportPeriod" TEXT NOT NULL DEFAULT '2026 Operational Log',
    "locationId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SustainabilityInitiative_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ContactMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "locationId" TEXT,
    "enquiryCategory" TEXT NOT NULL DEFAULT 'GENERAL',
    "companyName" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "attachmentUrl" TEXT,
    "attachmentName" TEXT,
    "internalNotes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContactMessage_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ContactMessage" ("createdAt", "email", "id", "locationId", "message", "name", "phone", "status", "subject") SELECT "createdAt", "email", "id", "locationId", "message", "name", "phone", "status", "subject" FROM "ContactMessage";
DROP TABLE "ContactMessage";
ALTER TABLE "new_ContactMessage" RENAME TO "ContactMessage";
CREATE INDEX "ContactMessage_enquiryCategory_status_createdAt_idx" ON "ContactMessage"("enquiryCategory", "status", "createdAt");
CREATE TABLE "new_Order" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderNumber" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "locationId" TEXT NOT NULL,
    "userId" TEXT,
    "reservationId" TEXT,
    "tableId" TEXT,
    "orderMode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "scheduledFor" DATETIME,
    "pickupTimeLabel" TEXT,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "specialInstructions" TEXT,
    "subtotalRon" REAL NOT NULL,
    "discountRon" REAL NOT NULL DEFAULT 0,
    "discountCode" TEXT,
    "totalRon" REAL NOT NULL,
    "estimatedPrepMin" INTEGER NOT NULL DEFAULT 10,
    "prepStartedAt" DATETIME,
    "readyAt" DATETIME,
    "cancelledAt" DATETIME,
    "cancellationReason" TEXT,
    "loyaltyPointsEarned" INTEGER NOT NULL DEFAULT 0,
    "loyaltyPointsRedeemed" INTEGER NOT NULL DEFAULT 0,
    "stockDeducted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Order_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Order_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "Reservation" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Order_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "Table" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Order" ("createdAt", "customerEmail", "customerName", "customerPhone", "discountRon", "id", "idempotencyKey", "locationId", "loyaltyPointsEarned", "loyaltyPointsRedeemed", "orderMode", "orderNumber", "pickupTimeLabel", "reservationId", "scheduledFor", "specialInstructions", "status", "stockDeducted", "subtotalRon", "tableId", "totalRon", "updatedAt", "userId") SELECT "createdAt", "customerEmail", "customerName", "customerPhone", "discountRon", "id", "idempotencyKey", "locationId", "loyaltyPointsEarned", "loyaltyPointsRedeemed", "orderMode", "orderNumber", "pickupTimeLabel", "reservationId", "scheduledFor", "specialInstructions", "status", "stockDeducted", "subtotalRon", "tableId", "totalRon", "updatedAt", "userId" FROM "Order";
DROP TABLE "Order";
ALTER TABLE "new_Order" RENAME TO "Order";
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");
CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "Order"("idempotencyKey");
CREATE INDEX "Order_locationId_status_createdAt_idx" ON "Order"("locationId", "status", "createdAt");
CREATE INDEX "Order_userId_idx" ON "Order"("userId");
CREATE INDEX "Order_reservationId_idx" ON "Order"("reservationId");
CREATE TABLE "new_OrderItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPriceRon" REAL NOT NULL,
    "optionsJson" TEXT NOT NULL DEFAULT '[]',
    "customizationSummary" TEXT,
    "notes" TEXT,
    "prepStation" TEXT NOT NULL DEFAULT 'COFFEE_BAR',
    "stationStatus" TEXT NOT NULL DEFAULT 'QUEUED',
    "lineTotalRon" REAL NOT NULL,
    CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_OrderItem" ("customizationSummary", "id", "lineTotalRon", "notes", "optionsJson", "orderId", "productId", "productName", "quantity", "unitPriceRon") SELECT "customizationSummary", "id", "lineTotalRon", "notes", "optionsJson", "orderId", "productId", "productName", "quantity", "unitPriceRon" FROM "OrderItem";
DROP TABLE "OrderItem";
ALTER TABLE "new_OrderItem" RENAME TO "OrderItem";
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");
CREATE INDEX "OrderItem_productId_idx" ON "OrderItem"("productId");
CREATE TABLE "new_Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortDescription" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priceRon" REAL NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "ingredients" TEXT NOT NULL,
    "allergens" TEXT NOT NULL,
    "calories" INTEGER,
    "caffeineMg" INTEGER,
    "prepTimeMin" INTEGER NOT NULL DEFAULT 5,
    "prepStationType" TEXT NOT NULL DEFAULT 'COFFEE_BAR',
    "telemetryCode" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isSpecial" BOOLEAN NOT NULL DEFAULT false,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Product" ("allergens", "caffeineMg", "calories", "categoryId", "createdAt", "description", "id", "imageUrl", "ingredients", "isAvailable", "isFeatured", "isSpecial", "name", "prepTimeMin", "priceRon", "shortDescription", "sku", "slug", "telemetryCode", "updatedAt") SELECT "allergens", "caffeineMg", "calories", "categoryId", "createdAt", "description", "id", "imageUrl", "ingredients", "isAvailable", "isFeatured", "isSpecial", "name", "prepTimeMin", "priceRon", "shortDescription", "sku", "slug", "telemetryCode", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");
CREATE UNIQUE INDEX "Product_sku_key" ON "Product"("sku");
CREATE INDEX "Product_categoryId_isAvailable_idx" ON "Product"("categoryId", "isAvailable");
CREATE INDEX "Product_isFeatured_idx" ON "Product"("isFeatured");
CREATE TABLE "new_Reservation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reservationCode" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "tableId" TEXT NOT NULL,
    "userId" TEXT,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "guests" INTEGER NOT NULL,
    "date" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "startAt" DATETIME NOT NULL,
    "endAt" DATETIME NOT NULL,
    "durationMin" INTEGER NOT NULL DEFAULT 90,
    "bookingType" TEXT NOT NULL DEFAULT 'STANDARD',
    "eventId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "specialRequests" TEXT,
    "adminNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Reservation_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Reservation_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "Table" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Reservation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Reservation" ("adminNotes", "createdAt", "customerEmail", "customerName", "customerPhone", "date", "durationMin", "endAt", "endTime", "guests", "id", "locationId", "reservationCode", "specialRequests", "startAt", "startTime", "status", "tableId", "updatedAt", "userId") SELECT "adminNotes", "createdAt", "customerEmail", "customerName", "customerPhone", "date", "durationMin", "endAt", "endTime", "guests", "id", "locationId", "reservationCode", "specialRequests", "startAt", "startTime", "status", "tableId", "updatedAt", "userId" FROM "Reservation";
DROP TABLE "Reservation";
ALTER TABLE "new_Reservation" RENAME TO "Reservation";
CREATE UNIQUE INDEX "Reservation_reservationCode_key" ON "Reservation"("reservationCode");
CREATE INDEX "Reservation_locationId_date_status_idx" ON "Reservation"("locationId", "date", "status");
CREATE INDEX "Reservation_tableId_startAt_endAt_idx" ON "Reservation"("tableId", "startAt", "endAt");
CREATE INDEX "Reservation_userId_idx" ON "Reservation"("userId");
CREATE TABLE "new_Table" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "locationId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "posX" REAL NOT NULL,
    "posY" REAL NOT NULL,
    "shape" TEXT NOT NULL DEFAULT 'RECT',
    "isWindow" BOOLEAN NOT NULL DEFAULT false,
    "hasSimulator" BOOLEAN NOT NULL DEFAULT false,
    "isVip" BOOLEAN NOT NULL DEFAULT false,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "blockReason" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Table_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Table" ("blockReason", "capacity", "code", "createdAt", "id", "isActive", "isBlocked", "locationId", "name", "posX", "posY", "shape", "updatedAt", "zone") SELECT "blockReason", "capacity", "code", "createdAt", "id", "isActive", "isBlocked", "locationId", "name", "posX", "posY", "shape", "updatedAt", "zone" FROM "Table";
DROP TABLE "Table";
ALTER TABLE "new_Table" RENAME TO "Table";
CREATE INDEX "Table_locationId_isActive_idx" ON "Table"("locationId", "isActive");
CREATE UNIQUE INDEX "Table_locationId_code_key" ON "Table"("locationId", "code");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "FavoriteProduct_userId_idx" ON "FavoriteProduct"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "FavoriteProduct_userId_productId_key" ON "FavoriteProduct"("userId", "productId");

-- CreateIndex
CREATE INDEX "PreparationStation_locationId_isActive_idx" ON "PreparationStation"("locationId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "PreparationStation_locationId_code_key" ON "PreparationStation"("locationId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "WaitlistEntry_waitlistCode_key" ON "WaitlistEntry"("waitlistCode");

-- CreateIndex
CREATE INDEX "WaitlistEntry_locationId_requestedDate_status_idx" ON "WaitlistEntry"("locationId", "requestedDate", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Discount_code_key" ON "Discount"("code");

-- CreateIndex
CREATE INDEX "Discount_isActive_targetTier_idx" ON "Discount"("isActive", "targetTier");

-- CreateIndex
CREATE UNIQUE INDEX "PartnershipOpportunity_slug_key" ON "PartnershipOpportunity"("slug");

-- CreateIndex
CREATE INDEX "PartnershipOpportunity_category_collaborationStatus_idx" ON "PartnershipOpportunity"("category", "collaborationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "PartnershipApplication_referenceCode_key" ON "PartnershipApplication"("referenceCode");

-- CreateIndex
CREATE INDEX "PartnershipApplication_status_pipelineStage_createdAt_idx" ON "PartnershipApplication"("status", "pipelineStage", "createdAt");

-- CreateIndex
CREATE INDEX "PartnershipApplication_businessEmail_idx" ON "PartnershipApplication"("businessEmail");

-- CreateIndex
CREATE INDEX "PartnershipCommunicationLog_applicationId_createdAt_idx" ON "PartnershipCommunicationLog"("applicationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SustainabilityInitiative_slug_key" ON "SustainabilityInitiative"("slug");

-- CreateIndex
CREATE INDEX "SustainabilityInitiative_category_isPublished_idx" ON "SustainabilityInitiative"("category", "isPublished");
