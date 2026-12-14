import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const rateLimitMap = new Map<string, { count: number; timestamp: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 240;

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/sw.js') {
    const res = NextResponse.next();
    res.headers.set('Content-Type', 'application/javascript; charset=utf-8');
    res.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.headers.set('Service-Worker-Allowed', '/');
    res.headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self'");
    return res;
  }

  // Protect /admin and /kitchen routes if session cookie is absent
  if (pathname.startsWith('/admin') || pathname.startsWith('/kitchen')) {
    const sessionCookie = request.cookies.get('apex_session')?.value;
    if (!sessionCookie) {
      const loginUrl = new URL('/auth', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname.startsWith('/api/')) {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const now = Date.now();
    const windowStart = now - RATE_LIMIT_WINDOW_MS;

    if (Math.random() < 0.02) {
      rateLimitMap.forEach((data, key) => {
        if (data.timestamp < windowStart) rateLimitMap.delete(key);
      });
    }

    const currentData = rateLimitMap.get(ip);
    if (currentData && currentData.timestamp > windowStart) {
      if (currentData.count >= MAX_REQUESTS_PER_WINDOW) {
        return new NextResponse(
          JSON.stringify({ error: 'Too Many Requests', message: 'Rate limit exceeded.' }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }
      currentData.count += 1;
      rateLimitMap.set(ip, currentData);
    } else {
      rateLimitMap.set(ip, { count: 1, timestamp: now });
    }

    // Same-origin CSRF check on state-changing API calls (supports reverse proxies / HTTPS tunnels)
    const method = request.method.toUpperCase();
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
      const origin = request.headers.get('origin');
      const host = request.headers.get('host');
      const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
      const allowedHosts = new Set([host, forwardedHost].filter((h): h is string => Boolean(h)));

      if (origin && allowedHosts.size > 0) {
        try {
          const originUrl = new URL(origin);
          if (!allowedHosts.has(originUrl.host)) {
            return new NextResponse(
              JSON.stringify({ error: 'Forbidden', message: 'Cross-origin mutation blocked.' }),
              { status: 403, headers: { 'Content-Type': 'application/json' } }
            );
          }
        } catch {
          return new NextResponse(
            JSON.stringify({ error: 'Forbidden', message: 'Invalid Origin header.' }),
            { status: 403, headers: { 'Content-Type': 'application/json' } }
          );
        }
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*', '/admin/:path*', '/kitchen/:path*', '/sw.js'],
};
