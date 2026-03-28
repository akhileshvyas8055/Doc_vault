import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { v4 as uuid } from 'uuid';

export async function POST(request, { params }) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { email, permission } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const doc = await queryOne('SELECT * FROM documents WHERE id = $1', [id]);

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Only owner or admin can share
    if (doc.owner_id !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'Only the owner can share this document' }, { status: 403 });
    }

    const targetUser = await queryOne('SELECT * FROM users WHERE email = $1', [email]);
    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (targetUser.id === user.id) {
      return NextResponse.json({ error: 'Cannot share with yourself' }, { status: 400 });
    }

    // Check if already shared
    const existing = await queryOne(
      'SELECT id FROM document_shares WHERE document_id = $1 AND shared_with_id = $2',
      [id, targetUser.id]
    );
    if (existing) {
      await query('UPDATE document_shares SET permission = $1 WHERE id = $2', [permission || 'view', existing.id]);
    } else {
      await query(
        `INSERT INTO document_shares (id, document_id, shared_with_id, permission, shared_by)
         VALUES ($1, $2, $3, $4, $5)`,
        [uuid(), id, targetUser.id, permission || 'view', user.id]
      );
    }

    await logAudit(user.id, 'SHARE', 'document', id, doc.name, `Shared with ${targetUser.username} (${permission || 'view'})`);

    return NextResponse.json({ message: 'Document shared successfully' });
  } catch (error) {
    console.error('Share error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { shareId } = await request.json();

    const doc = await queryOne('SELECT * FROM documents WHERE id = $1', [id]);
    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    if (doc.owner_id !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    await query('DELETE FROM document_shares WHERE id = $1', [shareId]);

    await logAudit(user.id, 'UNSHARE', 'document', id, doc.name, 'Share access removed');

    return NextResponse.json({ message: 'Share removed' });
  } catch (error) {
    console.error('Unshare error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
