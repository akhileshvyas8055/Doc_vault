import { NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';

export async function GET(request) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userData = await queryOne(
      'SELECT id, username, email, role, avatar_color, created_at FROM users WHERE id = $1',
      [user.id]
    );

    if (!userData) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ user: userData });
  } catch (error) {
    console.error('Auth me error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
