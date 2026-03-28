import { NextResponse } from 'next/server';
import { query, queryOne, queryAll } from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';
import { getFile, deleteFile, decryptFile, uploadFile, uploadVersionFile, encryptFile, getFileExtension } from '@/lib/storage';
import { logAudit } from '@/lib/audit';
import { v4 as uuid } from 'uuid';

export async function GET(request, { params }) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const doc = await queryOne(
      `SELECT d.*, u.username as owner_name, u.avatar_color as owner_color
       FROM documents d
       JOIN users u ON d.owner_id = u.id
       WHERE d.id = $1`,
      [id]
    );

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

    // Get tags
    const tags = await queryAll(
      `SELECT t.* FROM tags t
       JOIN document_tags dt ON t.id = dt.tag_id
       WHERE dt.document_id = $1`,
      [id]
    );

    // Get versions
    const versions = await queryAll(
      `SELECT dv.*, u.username as uploaded_by_name
       FROM document_versions dv
       JOIN users u ON dv.uploaded_by = u.id
       WHERE dv.document_id = $1
       ORDER BY dv.version_number DESC`,
      [id]
    );

    // Get shares
    const shares = await queryAll(
      `SELECT ds.*, u.username as shared_with_name, u.email as shared_with_email, u.avatar_color
       FROM document_shares ds
       JOIN users u ON ds.shared_with_id = u.id
       WHERE ds.document_id = $1`,
      [id]
    );

    await logAudit(user.id, 'VIEW', 'document', id, doc.name, 'Document viewed');

    return NextResponse.json({
      document: { ...doc, tags, versions, shares }
    });
  } catch (error) {
    console.error('Document GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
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
    const editShare = await queryOne(
      'SELECT id FROM document_shares WHERE document_id = $1 AND shared_with_id = $2 AND permission IN ($3, $4)',
      [id, user.id, 'edit', 'admin']
    );
    const hasEditAccess = doc.owner_id === user.id || editShare || user.role === 'admin';

    if (!hasEditAccess) {
      return NextResponse.json({ error: 'Edit access denied' }, { status: 403 });
    }

    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      // New version upload
      const formData = await request.formData();
      const file = formData.get('file');
      const changeNotes = formData.get('changeNotes') || '';

      if (!file) {
        return NextResponse.json({ error: 'No file provided' }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const newVersion = doc.current_version + 1;
      const ext = getFileExtension(file.name);
      const storedName = `${id}${ext}`;

      let fileBuffer = buffer;
      if (doc.is_encrypted) {
        fileBuffer = encryptFile(buffer);
      }

      // Upload new version
      const versionPath = await uploadVersionFile(fileBuffer, storedName, id, newVersion);
      // Update main file
      const mainPath = await uploadFile(fileBuffer, storedName, id);

      const versionId = uuid();
      await query(
        `INSERT INTO document_versions (id, document_id, version_number, file_path, file_size, uploaded_by, change_notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [versionId, id, newVersion, versionPath, buffer.length, user.id, changeNotes]
      );

      await query(
        `UPDATE documents SET current_version = $1, file_size = $2, file_path = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4`,
        [newVersion, buffer.length, mainPath, id]
      );

      await logAudit(user.id, 'NEW_VERSION', 'document', id, doc.name, `Version ${newVersion}: ${changeNotes}`);

      return NextResponse.json({ message: 'New version uploaded', version: newVersion });
    } else {
      // Metadata update
      const { name, description, tags } = await request.json();

      if (name) {
        await query('UPDATE documents SET name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [name, id]);
      }
      if (description !== undefined) {
        await query('UPDATE documents SET description = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [description, id]);
      }
      if (tags !== undefined) {
        // Remove existing tags
        await query('DELETE FROM document_tags WHERE document_id = $1', [id]);
        // Add new tags
        for (const tagName of tags) {
          let tag = await queryOne('SELECT id FROM tags WHERE name = $1', [tagName]);
          if (!tag) {
            const tagId = uuid();
            const tagColors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6'];
            const color = tagColors[Math.floor(Math.random() * tagColors.length)];
            await query('INSERT INTO tags (id, name, color) VALUES ($1, $2, $3)', [tagId, tagName, color]);
            tag = { id: tagId };
          }
          await query(
            'INSERT INTO document_tags (document_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [id, tag.id]
          );
        }
      }

      await logAudit(user.id, 'UPDATE', 'document', id, doc.name, 'Document metadata updated');
      return NextResponse.json({ message: 'Document updated' });
    }
  } catch (error) {
    console.error('Document PUT error:', error);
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
    const doc = await queryOne('SELECT * FROM documents WHERE id = $1', [id]);

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    if (doc.owner_id !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'Only the owner can delete this document' }, { status: 403 });
    }

    // Delete file from Supabase Storage
    await deleteFile(doc.file_path);

    // Delete all version files
    const versions = await queryAll('SELECT file_path FROM document_versions WHERE document_id = $1', [id]);
    for (const v of versions) {
      await deleteFile(v.file_path);
    }

    // Delete from database (cascades to versions, tags, shares)
    await query('DELETE FROM documents WHERE id = $1', [id]);

    await logAudit(user.id, 'DELETE', 'document', id, doc.name, 'Document deleted');

    return NextResponse.json({ message: 'Document deleted' });
  } catch (error) {
    console.error('Document DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
