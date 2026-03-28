import { query, queryAll } from './db';
import { v4 as uuid } from 'uuid';

export async function logAudit(userId, action, resourceType, resourceId = null, resourceName = null, details = '', ipAddress = '') {
  await query(
    `INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, resource_name, details, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [uuid(), userId, action, resourceType, resourceId, resourceName, details, ipAddress]
  );
}

export async function getAuditLogs(filters = {}) {
  let sql = `
    SELECT al.*, u.username, u.avatar_color
    FROM audit_logs al
    JOIN users u ON al.user_id = u.id
  `;
  const conditions = [];
  const params = [];
  let paramIndex = 1;

  if (filters.userId) {
    conditions.push(`al.user_id = $${paramIndex++}`);
    params.push(filters.userId);
  }
  if (filters.action) {
    conditions.push(`al.action = $${paramIndex++}`);
    params.push(filters.action);
  }
  if (filters.resourceType) {
    conditions.push(`al.resource_type = $${paramIndex++}`);
    params.push(filters.resourceType);
  }
  if (filters.startDate) {
    conditions.push(`al.created_at >= $${paramIndex++}`);
    params.push(filters.startDate);
  }
  if (filters.endDate) {
    conditions.push(`al.created_at <= $${paramIndex++}`);
    params.push(filters.endDate);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY al.created_at DESC';

  if (filters.limit) {
    sql += ` LIMIT $${paramIndex++}`;
    params.push(filters.limit);
  }

  return await queryAll(sql, params);
}
