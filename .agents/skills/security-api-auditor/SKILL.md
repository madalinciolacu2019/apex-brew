---
name: security-api-auditor
description: Web application security audits, OWASP Top 10 mitigation, API hardening, XSS sanitization, CSRF protection, rate limiting, secure HTTP headers, and authentication security. Use when auditing or securing routes, forms, and database access.
---

# Security & API Auditor Skill

This skill enforces high-security standards for web APIs, frontend forms, payment handling, and database communication.

## Core Security Protocols

1. **Input Sanitization & Schema Validation**:
   - Every API route handler must validate incoming request payloads using strict **Zod schemas**.
   - Strip malicious HTML and scripts using `xss` library before rendering or persisting user strings.
   - Disallow unexpected JSON fields (`z.object({ ... }).strict()`).

2. **HTTP Security Headers (Next.js `next.config.ts`)**:
   - `Content-Security-Policy` (CSP): Restrict script, frame, and connect origins to approved endpoints.
   - `X-Frame-Options: DENY`: Prevent clickjacking attacks.
   - `X-Content-Type-Options: nosniff`: Prevent MIME-type sniffing.
   - `Strict-Transport-Security` (HSTS): Enforce HTTPS connections for 1 year.

3. **Authentication & Authorization**:
   - Verify JWT bearer tokens on protected endpoints (`/api/admin/*`, `/api/profile-points`).
   - Never trust client-supplied user IDs without verifying the token signature against Supabase/Auth.

4. **Rate Limiting & DDoS Prevention**:
   - Limit checkout and email dispatch attempts per IP using in-memory or Redis sliding window rate-limiters.
   - Mask sensitive server error traces in production responses.
