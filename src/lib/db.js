import pg from 'pg';
import dns from 'dns';

// Fix local DNS resolution issues
dns.setServers(['8.8.8.8', '1.1.1.1']);

const { Pool } = pg;

let pool;

function getPool() {
  if (!pool) {
    let poolConfig = {
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false,
      },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    };

    // Fix for local DNS blocking on neon endpoints (only in development)
    if (process.env.NODE_ENV !== 'production' && process.env.DATABASE_URL && process.env.DATABASE_URL.includes('aws.neon.tech')) {
      const url = new URL(process.env.DATABASE_URL);
      poolConfig = {
        user: url.username,
        password: url.password,
        database: url.pathname.slice(1),
        host: '54.209.204.248', // Fallback direct IP instead of blocked hostname
        port: parseInt(url.port || '5432', 10),
        ssl: {
          rejectUnauthorized: false,
          servername: url.hostname // Provide the hostname via SNI for Neon routing
        },
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
      };
    }

    pool = new Pool(poolConfig);
  }
  return pool;
}

let initialized = false;

async function initializeDb() {
  if (initialized) return;
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user' CHECK(role IN ('admin', 'user', 'viewer')),
      avatar_color TEXT DEFAULT '#6366f1',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      original_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      owner_id TEXT NOT NULL REFERENCES users(id),
      is_encrypted INTEGER DEFAULT 0,
      encryption_key TEXT,
      current_version INTEGER DEFAULT 1,
      description TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS document_versions (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      uploaded_by TEXT NOT NULL REFERENCES users(id),
      change_notes TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      color TEXT DEFAULT '#6366f1',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS document_tags (
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (document_id, tag_id)
    );

    CREATE TABLE IF NOT EXISTS document_shares (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      shared_with_id TEXT NOT NULL REFERENCES users(id),
      permission TEXT DEFAULT 'view' CHECK(permission IN ('view', 'edit', 'admin')),
      shared_by TEXT NOT NULL REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      action TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      resource_id TEXT,
      resource_name TEXT,
      details TEXT DEFAULT '',
      ip_address TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS collaborators (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id),
      is_active INTEGER DEFAULT 1,
      cursor_position TEXT DEFAULT '{}',
      last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Create indexes (IF NOT EXISTS works in PostgreSQL)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
    CREATE INDEX IF NOT EXISTS idx_documents_name ON documents(name);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_document_shares_doc ON document_shares(document_id);
    CREATE INDEX IF NOT EXISTS idx_document_shares_user ON document_shares(shared_with_id);
    CREATE INDEX IF NOT EXISTS idx_document_versions_doc ON document_versions(document_id);
  `);

  // Seed default admin user if no users exist
  const result = await pool.query('SELECT COUNT(*) as count FROM users');
  if (parseInt(result.rows[0].count) === 0) {
    const bcrypt = await import('bcryptjs');
    const { v4: uuid } = await import('uuid');
    const hash = bcrypt.default.hashSync('admin123', 10);
    await pool.query(
      `INSERT INTO users (id, username, email, password_hash, role, avatar_color) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuid(), 'admin', 'admin@docvault.com', hash, 'admin', '#8b5cf6']
    );

    const hash2 = bcrypt.default.hashSync('user123', 10);
    await pool.query(
      `INSERT INTO users (id, username, email, password_hash, role, avatar_color) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuid(), 'demo', 'demo@docvault.com', hash2, 'user', '#06b6d4']
    );
  }

  initialized = true;
}

// Helper: wraps all queries in a consistent async API
export async function query(text, params) {
  await initializeDb();
  const pool = getPool();
  const result = await pool.query(text, params);
  return result;
}

// Helper: get a single row
export async function queryOne(text, params) {
  const result = await query(text, params);
  return result.rows[0] || null;
}

// Helper: get all rows
export async function queryAll(text, params) {
  const result = await query(text, params);
  return result.rows;
}

export default { query, queryOne, queryAll };
