'use client';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Header from '@/components/Header';
import styles from './audit.module.css';

export default function AuditPage() {
  const { authFetch, user } = useAuth();
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');

  const fetchLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: '200' });
      if (actionFilter) params.append('action', actionFilter);

      const res = await authFetch(`/api/audit?${params}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } catch (err) {
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [actionFilter, authFetch, toast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const formatDate = (d) => new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
  });

  const getActionIcon = (action) => {
    const icons = {
      'UPLOAD': '⬆️', 'DOWNLOAD': '⬇️', 'DELETE': '🗑️', 'VIEW': '👁️',
      'SHARE': '🔗', 'UNSHARE': '🔓', 'LOGIN': '🔑', 'REGISTER': '👤',
      'NEW_VERSION': '📝', 'UPDATE': '✏️'
    };
    return icons[action] || '📋';
  };

  const getActionBadge = (action) => {
    const badges = {
      'UPLOAD': 'success', 'DOWNLOAD': 'accent', 'DELETE': 'error',
      'SHARE': 'accent', 'LOGIN': 'warning', 'NEW_VERSION': 'success',
      'REGISTER': 'success', 'UNSHARE': 'warning', 'VIEW': 'accent', 'UPDATE': 'accent'
    };
    return badges[action] || 'accent';
  };

  const actions = ['UPLOAD', 'DOWNLOAD', 'DELETE', 'VIEW', 'SHARE', 'LOGIN', 'NEW_VERSION', 'UPDATE'];

  if (loading) {
    return <div className="loading-overlay"><div className="loading-spinner" /></div>;
  }

  return (
    <div>
      <Header title="Audit Logs" subtitle={`${logs.length} recorded events${user?.role === 'admin' ? ' (admin view)' : ''}`}>
        <select
          className="input-field"
          style={{ maxWidth: 160 }}
          value={actionFilter}
          onChange={e => setActionFilter(e.target.value)}
        >
          <option value="">All Actions</option>
          {actions.map(a => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </Header>

      <div className={styles.content}>
        {logs.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <h3>No audit logs</h3>
            <p>Activity will be recorded here as you use the system.</p>
          </div>
        ) : (
          <div className={styles.table}>
            <div className={styles.tableHeader}>
              <div className={styles.colTime}>Timestamp</div>
              <div className={styles.colUser}>User</div>
              <div className={styles.colAction}>Action</div>
              <div className={styles.colResource}>Resource</div>
              <div className={styles.colDetails}>Details</div>
            </div>
            <div className={styles.tableBody}>
              {logs.map((log, i) => (
                <div key={log.id} className={styles.tableRow} style={{ animationDelay: `${Math.min(i * 0.03, 0.5)}s` }}>
                  <div className={styles.colTime}>
                    <span className={styles.timeText}>{formatDate(log.created_at)}</span>
                  </div>
                  <div className={styles.colUser}>
                    <div className={styles.userAvatar} style={{ background: log.avatar_color }}>
                      {log.username?.charAt(0).toUpperCase()}
                    </div>
                    <span>{log.username}</span>
                  </div>
                  <div className={styles.colAction}>
                    <span className={`badge badge-${getActionBadge(log.action)}`}>
                      {getActionIcon(log.action)} {log.action}
                    </span>
                  </div>
                  <div className={styles.colResource}>
                    <span className={styles.resourceType}>{log.resource_type}</span>
                    {log.resource_name && (
                      <span className={styles.resourceName}>{log.resource_name}</span>
                    )}
                  </div>
                  <div className={styles.colDetails}>
                    <span className={styles.detailsText}>{log.details || '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
