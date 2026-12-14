---
name: fullstack-test-engineer
description: Comprehensive testing methodologies for Next.js 15/16 App Router, React 19 Server/Client Components, Vitest, Playwright E2E, API route mocking, and cart/checkout regression testing. Use when writing, maintaining, or automating test suites.
---

# Fullstack Test Engineering Skill

This skill defines industry-standard patterns for end-to-end (E2E), integration, and unit testing across modern Next.js and React applications.

## Test Pyramid & Strategy

1. **Unit Tests (Vitest / Jest)**:
   - Pure functions, pricing calculations, VAT algorithms, and custom blend blend ratios.
   - Fast execution (<100ms) with zero external network dependencies.

2. **Component & Hook Tests (React Testing Library)**:
   - Render Client Components with Context Providers (`CartProvider`, `AuthProvider`, `SoundProvider`).
   - Simulate user actions: clicking buttons, filling inputs, opening drawers.
   - Assert accessibility roles: `getByRole('button', { name: /add to cart/i })`.

3. **API Route Tests (Next.js Route Handlers)**:
   - Test `POST /api/checkout`, `POST /api/email/dispatch`, `GET /api/track-weather`.
   - Validate input validation via Zod schemas.
   - Test both success and error responses (400 Bad Request, 401 Unauthorized, 503 Service Unavailable).

4. **E2E Journeys (Playwright)**:
   - Critical path journeys:
     1. User lands on Home -> navigates to `/restaurant`.
     2. Builds a 3-Course Bento Box -> adds to Pitbox cart.
     3. Opens Pitbox -> applies promo coupon `PITSTOP15`.
     4. Enters driver details -> submits order -> receives order confirmation pass.
