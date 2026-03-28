import { NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';
import { getFile, decryptFile, getMimeType } from '@/lib/storage';
import { logAudit } from '@/lib/audit';

export async function GET(request, { params }) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const doc = await queryOne('SELECT * FROM documents WHERE id = $1', [id]);

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Check access
    const shareAccess = await queryOne(
      'SELECT id FROM document_shares WHERE document_id = $1 AND shared_with_id = $2',
      [id, user.id]
    );
    const hasAccess = doc.owner_id === user.id || shareAccess || user.role === 'admin';

    if (!hasAccess) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    let fileBuffer = await getFile(doc.file_path);
    if (!fileBuffer) {
      return NextResponse.json({ error: 'File not found in storage' }, { status: 404 });
    }

    if (doc.is_encrypted) {
      fileBuffer = decryptFile(fileBuffer);
    }

    const mimeType = getMimeType(doc.original_name);

    await logAudit(user.id, 'DOWNLOAD', 'document', id, doc.name, 'File downloaded');

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': mimeType,
        'Content-Disposition': `attachment; filename="${doc.original_name}"`,
        'Content-Length': fileBuffer.length.toString()
      }
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
