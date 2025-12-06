// app/api/auth/[...nextauth]/route.ts - NextAuth route handler
import NextAuth from 'next-auth';
import { authConfig } from '@/auth.config';

const handler = NextAuth(authConfig);

export { handler as GET, handler as POST };
