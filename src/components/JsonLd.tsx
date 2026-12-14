import React from 'react';
import { getCanonicalSiteUrl } from '@/lib/siteConfig';

interface RestaurantJsonLdProps {
  name?: string;
  description?: string;
  image?: string;
  url?: string;
  telephone?: string;
  priceRange?: string;
  servesCuisine?: string[];
  address?: {
    streetAddress: string;
    addressLocality: string;
    postalCode: string;
    addressCountry: string;
  };
}

export function RestaurantJsonLd({
  name = "APEX Bistro & Paddock Bento Lounge",
  description = "High-performance culinary hospitality inspired by world motorsport circuits. Sous-vide catalytic bistro dining, 3-Course Paddock Bento Boxes, and SCA 88+ artisanal roasts.",
  image,
  url,
  telephone = "+40 700 000 065",
  priceRange = "$$",
  servesCuisine = ["Modern European", "Artisanal Bento", "Specialty Coffee"],
  address = {
    streetAddress: "Bulevardul Tomis nr. 65",
    addressLocality: "Constanța",
    postalCode: "900725",
    addressCountry: "RO"
  }
}: RestaurantJsonLdProps) {
  const siteUrl = getCanonicalSiteUrl();
  const resolvedImage = image || `${siteUrl}/icons/icon-512x512.png`;
  const resolvedUrl = url || `${siteUrl}/restaurant`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "name": name,
    "image": resolvedImage,
    "url": resolvedUrl,
    "telephone": telephone,
    "priceRange": priceRange,
    "servesCuisine": servesCuisine,
    "description": description,
    "address": {
      "@type": "PostalAddress",
      ...address
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": "43.7347",
      "longitude": "7.4206"
    },
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        "opens": "07:00",
        "closes": "23:00"
      }
    ],
    "hasMenu": resolvedUrl,
    "acceptsReservations": "True"
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function StoreJsonLd() {
  const siteUrl = getCanonicalSiteUrl();
  const schema = {
    "@context": "https://schema.org",
    "@type": "Store",
    "name": "APEX BREWS Fuel Station",
    "description": "Precision-engineered motorsport coffee roastery and telemetry blends.",
    "url": siteUrl,
    "priceRange": "$$",
    "paymentAccepted": "Credit Card, PayPal, Cash on Pickup",
    "currenciesAccepted": "EUR, USD, GBP"
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
