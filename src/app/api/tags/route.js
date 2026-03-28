import { NextResponse } from 'next/server';
import { queryAll } from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';

export async function GET(request) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tags = await queryAll(`
      SELECT t.*, COUNT(dt.document_id) as document_count
      FROM tags t
      LEFT JOIN document_tags dt ON t.id = dt.tag_id
      GROUP BY t.id, t.name, t.color, t.created_at
      ORDER BY t.name
    `);

    return NextResponse.json({ tags });
  } catch (error) {
    console.error('Tags GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
