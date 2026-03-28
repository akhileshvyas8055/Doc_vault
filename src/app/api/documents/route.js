import { NextResponse } from 'next/server';
import { query, queryOne, queryAll } from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';
import { uploadFile, uploadVersionFile, encryptFile, getFileExtension } from '@/lib/storage';
import { logAudit } from '@/lib/audit';
import { v4 as uuid } from 'uuid';

export async function GET(request) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const tag = searchParams.get('tag') || '';
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = searchParams.get('sortOrder') || 'DESC';

    let sql = `
      SELECT DISTINCT d.*, u.username as owner_name, u.avatar_color as owner_color,
        STRING_AGG(DISTINCT t.name, ',') as tag_names,
        STRING_AGG(DISTINCT t.color, ',') as tag_colors,
        STRING_AGG(DISTINCT t.id, ',') as tag_ids
      FROM documents d
      JOIN users u ON d.owner_id = u.id
      LEFT JOIN document_tags dt ON d.id = dt.document_id
      LEFT JOIN tags t ON dt.tag_id = t.id
      LEFT JOIN document_shares ds ON d.id = ds.document_id
      WHERE (d.owner_id = $1 OR ds.shared_with_id = $2)
    `;

    const params = [user.id, user.id];
    let paramIndex = 3;

    if (search) {
      sql += ` AND (d.name ILIKE $${paramIndex} OR d.description ILIKE $${paramIndex + 1} OR d.original_name ILIKE $${paramIndex + 2})`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      paramIndex += 3;
    }

    if (tag) {
      sql += ` AND t.name = $${paramIndex}`;
      params.push(tag);
      paramIndex++;
    }

    sql += ` GROUP BY d.id, u.username, u.avatar_color`;

    const validSortFields = ['created_at', 'name', 'file_size', 'updated_at'];
    const safeSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = sortOrder === 'ASC' ? 'ASC' : 'DESC';
    sql += ` ORDER BY d.${safeSortBy} ${safeSortOrder}`;

    const documents = await queryAll(sql, params);

    // Process tags into arrays
    const processedDocs = documents.map(doc => ({
      ...doc,
      tags: doc.tag_names
        ? doc.tag_names.split(',').map((name, i) => ({
            id: doc.tag_ids.split(',')[i],
            name,
            color: doc.tag_colors.split(',')[i]
          }))
        : []
    }));

    return NextResponse.json({ documents: processedDocs });
  } catch (error) {
    console.error('Documents GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const description = formData.get('description') || '';
    const encrypt = formData.get('encrypt') === 'true';
    const tagsStr = formData.get('tags') || '';

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const docId = uuid();
    const versionId = uuid();
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileSize = buffer.length;
    const ext = getFileExtension(file.name);
    const storedName = `${docId}${ext}`;

    let fileBuffer = buffer;
    if (encrypt) {
      fileBuffer = encryptFile(buffer);
    }

    // Upload to Supabase Storage
    const filePath = await uploadFile(fileBuffer, storedName, docId);

    // Also create version 1
    const versionPath = await uploadVersionFile(fileBuffer, storedName, docId, 1);

    // Insert document record
    await query(
      `INSERT INTO documents (id, name, original_name, file_type, file_size, file_path, owner_id, is_encrypted, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [docId, file.name, file.name, file.type || 'application/octet-stream', fileSize, filePath, user.id, encrypt ? 1 : 0, description]
    );

    // Insert version record
    await query(
      `INSERT INTO document_versions (id, document_id, version_number, file_path, file_size, uploaded_by, change_notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [versionId, docId, 1, versionPath, fileSize, user.id, 'Initial upload']
    );

    // Handle tags
    if (tagsStr) {
      const tagNames = tagsStr.split(',').map(t => t.trim()).filter(Boolean);
      for (const tagName of tagNames) {
        let tag = await queryOne('SELECT id FROM tags WHERE name = $1', [tagName]);
        if (!tag) {
          const tagId = uuid();
          const tagColors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6', '#14b8a6', '#f97316'];
          const color = tagColors[Math.floor(Math.random() * tagColors.length)];
          await query('INSERT INTO tags (id, name, color) VALUES ($1, $2, $3)', [tagId, tagName, color]);
          tag = { id: tagId };
        }
        await query(
          'INSERT INTO document_tags (document_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [docId, tag.id]
        );
      }
    }

    await logAudit(user.id, 'UPLOAD', 'document', docId, file.name, `File uploaded${encrypt ? ' (encrypted)' : ''}`);

    return NextResponse.json({
      document: {
        id: docId,
        name: file.name,
        file_type: file.type,
        file_size: fileSize,
        is_encrypted: encrypt,
        description,
        created_at: new Date().toISOString()
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Documents POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
