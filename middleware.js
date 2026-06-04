import { NextResponse } from 'next/server';

// Pages that don't need auth
const PUBLIC_PATHS = ['/api/auth/login', '/api/auth/callback', '/api/auth/logout', '/blocked'];

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // Allow public paths through
  if (PUBLIC_PATHS.some(p => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // Check for auth session cookie
  const session = request.cookies.get('pw_session');

  if (!session || !isValidSession(session.value)) {
    // Not logged in — redirect to Google login
    const loginUrl = new URL('/api/auth/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Logged in — let them through
  return NextResponse.next();
}

function isValidSession(token) {
  try {
    // Decode base64 session token
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const session = JSON.parse(decoded);
    // Check it's a ceipal.com email and not expired
    const expired = Date.now() > session.exp;
    const validDomain = session.email && session.email.endsWith('@ceipal.com');
    return !expired && validDomain;
  } catch {
    return false;
  }
}

export const config = {
  // Apply middleware to all routes except static files
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
