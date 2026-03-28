import { NextResponse } from 'next/server';
import { queryAll } from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';

export async function GET(request) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const searchQuery = searchParams.get('q') || '';

    if (!searchQuery) {
      return NextResponse.json({ users: [] });
    }

    const users = await queryAll(
      `SELECT id, username, email, role, avatar_color 
       FROM users 
       WHERE (username ILIKE $1 OR email ILIKE $2) AND id != $3
       LIMIT 10`,
      [`%${searchQuery}%`, `%${searchQuery}%`, user.id]
    );

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Users search error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
