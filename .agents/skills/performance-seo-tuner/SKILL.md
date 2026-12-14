---
name: performance-seo-tuner
description: Performance optimization, Core Web Vitals (LCP, INP, CLS), Next.js Image & Font tuning, OpenGraph social sharing tags, JSON-LD structured schema markup, and sitemap generation. Use when optimizing page speed, search engine rankings, or asset bundling.
---

# Performance & SEO Tuner Skill

This skill provides optimization techniques to achieve 95+ Google Lighthouse scores, instant First Contentful Paint, and high Google search visibility.

## Core Web Vitals Optimization

1. **Largest Contentful Paint (LCP < 2.5s)**:
   - Use `next/image` with `priority` on above-the-fold hero images.
   - Serve modern AVIF/WebP formats with appropriate `sizes` attributes.
   - Preconnect to external critical CDNs (`fonts.googleapis.com`, `images.unsplash.com`).

2. **Interaction to Next Paint (INP < 200ms)**:
   - Avoid heavy JavaScript calculations inside click or touch handlers.
   - Defer non-critical analytics and heavy 3D canvas loads using `next/dynamic` with `ssr: false`.

3. **Cumulative Layout Shift (CLS < 0.1)**:
   - Always specify explicit `width` and `height` (or aspect ratios) on image and video containers.
   - Reserve skeleton loading blocks for dynamic data components (menus, weather, telemetry).

## Search Engine Optimization (SEO) & Structured Data

1. **Metadata & OpenGraph**:
   - Dynamic `generateMetadata` exports on every page with unique titles, meta descriptions, and 1200x630px OG preview images.
   - Canonical URL tags to prevent duplicate indexing.

2. **JSON-LD Structured Data**:
   - `Restaurant` schema on `/restaurant` with menu items, opening hours, and address coordinates.
   - `Product` schema on `/menu` with pricing, availability, and brand specifications.
