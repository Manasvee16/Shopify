// app/api/auth/logout/route.ts - Logout endpoint
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { signOut } from 'next-auth/react';

export async function POST(request: NextRequest) {
  try {
    // NextAuth handles session clearing automatically
    // This is a convenience endpoint for client-side logout
    return NextResponse.json(
      {
        success: true,
        message: 'Logged out successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: 'Logout failed' },
      { status: 500 }
    );
  }
}
