-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Location" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'CAFE',
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'România',
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "openingHours" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Europe/Bucharest',
    "currency" TEXT NOT NULL DEFAULT 'RON',
    "reservationDurationMin" INTEGER NOT NULL DEFAULT 90,
    "deliveryEnabled" BOOLEAN NOT NULL DEFAULT true,
    "deliveryFeeRon" REAL NOT NULL DEFAULT 15,
    "deliveryMinOrderRon" REAL NOT NULL DEFAULT 60,
    "deliveryRadiusKm" REAL NOT NULL DEFAULT 8,
    "paymentMethodsJson" TEXT NOT NULL DEFAULT '["PAY_AT_LOCATION","CASH_AT_COLLECTION"]',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "raceWeekendMode" BOOLEAN NOT NULL DEFAULT false,
    "latitude" REAL,
    "longitude" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Location" ("address", "city", "country", "createdAt", "currency", "email", "id", "isActive", "isPrimary", "latitude", "longitude", "name", "openingHours", "phone", "raceWeekendMode", "reservationDurationMin", "shortName", "slug", "timezone", "type", "updatedAt") SELECT "address", "city", "country", "createdAt", "currency", "email", "id", "isActive", "isPrimary", "latitude", "longitude", "name", "openingHours", "phone", "raceWeekendMode", "reservationDurationMin", "shortName", "slug", "timezone", "type", "updatedAt" FROM "Location";
DROP TABLE "Location";
ALTER TABLE "new_Location" RENAME TO "Location";
CREATE UNIQUE INDEX "Location_slug_key" ON "Location"("slug");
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
    "deliveryAddress" TEXT,
    "deliveryFeeRon" REAL NOT NULL DEFAULT 0,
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
INSERT INTO "new_Order" ("cancellationReason", "cancelledAt", "createdAt", "customerEmail", "customerName", "customerPhone", "discountCode", "discountRon", "estimatedPrepMin", "id", "idempotencyKey", "locationId", "loyaltyPointsEarned", "loyaltyPointsRedeemed", "orderMode", "orderNumber", "pickupTimeLabel", "prepStartedAt", "readyAt", "reservationId", "scheduledFor", "specialInstructions", "status", "stockDeducted", "subtotalRon", "tableId", "totalRon", "updatedAt", "userId") SELECT "cancellationReason", "cancelledAt", "createdAt", "customerEmail", "customerName", "customerPhone", "discountCode", "discountRon", "estimatedPrepMin", "id", "idempotencyKey", "locationId", "loyaltyPointsEarned", "loyaltyPointsRedeemed", "orderMode", "orderNumber", "pickupTimeLabel", "prepStartedAt", "readyAt", "reservationId", "scheduledFor", "specialInstructions", "status", "stockDeducted", "subtotalRon", "tableId", "totalRon", "updatedAt", "userId" FROM "Order";
DROP TABLE "Order";
ALTER TABLE "new_Order" RENAME TO "Order";
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");
CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "Order"("idempotencyKey");
CREATE INDEX "Order_locationId_status_createdAt_idx" ON "Order"("locationId", "status", "createdAt");
CREATE INDEX "Order_userId_idx" ON "Order"("userId");
CREATE INDEX "Order_reservationId_idx" ON "Order"("reservationId");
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
    "proteinG" INTEGER,
    "carbsG" INTEGER,
    "fatG" INTEGER,
    "caffeineMg" INTEGER,
    "prepTimeMin" INTEGER NOT NULL DEFAULT 5,
    "prepStationType" TEXT NOT NULL DEFAULT 'COFFEE_BAR',
    "telemetryCode" TEXT,
    "removableIngredients" TEXT NOT NULL DEFAULT '',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isSpecial" BOOLEAN NOT NULL DEFAULT false,
    "isBestseller" BOOLEAN NOT NULL DEFAULT false,
    "isNew" BOOLEAN NOT NULL DEFAULT false,
    "isSeasonal" BOOLEAN NOT NULL DEFAULT false,
    "isRecommended" BOOLEAN NOT NULL DEFAULT false,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Product" ("allergens", "caffeineMg", "calories", "categoryId", "createdAt", "description", "id", "imageUrl", "ingredients", "isAvailable", "isFeatured", "isSpecial", "name", "prepStationType", "prepTimeMin", "priceRon", "shortDescription", "sku", "slug", "telemetryCode", "updatedAt") SELECT "allergens", "caffeineMg", "calories", "categoryId", "createdAt", "description", "id", "imageUrl", "ingredients", "isAvailable", "isFeatured", "isSpecial", "name", "prepStationType", "prepTimeMin", "priceRon", "shortDescription", "sku", "slug", "telemetryCode", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");
CREATE UNIQUE INDEX "Product_sku_key" ON "Product"("sku");
CREATE INDEX "Product_categoryId_isAvailable_idx" ON "Product"("categoryId", "isAvailable");
CREATE INDEX "Product_isFeatured_idx" ON "Product"("isFeatured");
CREATE TABLE "new_ProductOption" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "groupName" TEXT NOT NULL,
    "optionName" TEXT NOT NULL,
    "priceDeltaRon" REAL NOT NULL DEFAULT 0,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "allowMultiple" BOOLEAN NOT NULL DEFAULT false,
    "maxSelections" INTEGER NOT NULL DEFAULT 1,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProductOption_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ProductOption" ("createdAt", "groupName", "id", "isAvailable", "isRequired", "optionName", "priceDeltaRon", "productId", "sortOrder", "updatedAt") SELECT "createdAt", "groupName", "id", "isAvailable", "isRequired", "optionName", "priceDeltaRon", "productId", "sortOrder", "updatedAt" FROM "ProductOption";
DROP TABLE "ProductOption";
ALTER TABLE "new_ProductOption" RENAME TO "ProductOption";
CREATE INDEX "ProductOption_productId_idx" ON "ProductOption"("productId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
