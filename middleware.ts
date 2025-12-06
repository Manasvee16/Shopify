import { withAuth } from 'next-auth/middleware';

export default withAuth(
  function middleware(request) {
    // Middleware logic runs only if auth is present
    return;
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Protected routes require authentication
        if (
          req.nextUrl.pathname.startsWith('/dashboard') ||
          req.nextUrl.pathname.startsWith('/api/tenants') ||
          req.nextUrl.pathname.startsWith('/api/sync') ||
          req.nextUrl.pathname.startsWith('/api/webhooks') ||
          req.nextUrl.pathname.startsWith('/api/analytics') ||
          req.nextUrl.pathname === '/onboarding'
        ) {
          return !!token;
        }

        // Public routes
        return true;
      },
    },
    pages: {
      signIn: '/login',
      error: '/login',
      newUser: '/onboarding',
    },
  }
);

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/onboarding',
    '/api/tenants/:path*',
    '/api/sync/:path*',
    '/api/webhooks/:path*',
    '/api/analytics/:path*',
  ],
};
