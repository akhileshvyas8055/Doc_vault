'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Header from '@/components/Header';
import styles from './dashboard.module.css';

export default function DashboardPage() {
  const { authFetch, user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState({ totalDocs: 0, sharedDocs: 0, encryptedDocs: 0, totalSize: 0 });
  const [recentDocs, setRecentDocs] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [docsRes, logsRes] = await Promise.all([
        authFetch('/api/documents'),
        authFetch('/api/audit?limit=10')
      ]);

      if (docsRes.ok) {
        const docsData = await docsRes.json();
        const docs = docsData.documents || [];
        setRecentDocs(docs.slice(0, 5));
        setStats({
          totalDocs: docs.length,
          sharedDocs: docs.filter(d => d.owner_id !== user?.id).length,
          encryptedDocs: docs.filter(d => d.is_encrypted).length,
          totalSize: docs.reduce((acc, d) => acc + (d.file_size || 0), 0)
        });
      }

      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setRecentLogs(logsData.logs || []);
      }
    } catch (err) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  };

  const formatDate = (d) => new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const getActionIcon = (action) => {
    const icons = {
      'UPLOAD': '⬆️', 'DOWNLOAD': '⬇️', 'DELETE': '🗑️', 'VIEW': '👁️',
      'SHARE': '🔗', 'UNSHARE': '🔓', 'LOGIN': '🔑', 'REGISTER': '👤',
      'NEW_VERSION': '📝', 'UPDATE': '✏️'
    };
    return icons[action] || '📋';
  };

  const getActionColor = (action) => {
    const colors = {
      'UPLOAD': '#10b981', 'DOWNLOAD': '#06b6d4', 'DELETE': '#ef4444',
      'SHARE': '#8b5cf6', 'LOGIN': '#f59e0b', 'NEW_VERSION': '#3b82f6'
    };
    return colors[action] || '#6b7280';
  };

  if (loading) {
    return <div className="loading-overlay"><div className="loading-spinner" /></div>;
  }

  const statCards = [
    { label: 'Total Documents', value: stats.totalDocs, icon: '📄', color: '#6366f1' },
    { label: 'Shared With Me', value: stats.sharedDocs, icon: '🤝', color: '#06b6d4' },
    { label: 'Encrypted Files', value: stats.encryptedDocs, icon: '🔐', color: '#f59e0b' },
    { label: 'Total Storage', value: formatSize(stats.totalSize), icon: '💾', color: '#10b981' },
  ];

  return (
    <div>
      <Header title={`Welcome back, ${user?.username}`} subtitle="Here's your document management overview" />

      <div className={styles.content}>
        <div className={styles.statsGrid}>
          {statCards.map((s, i) => (
            <div key={i} className={styles.statCard} style={{ animationDelay: `${i * 0.1}s` }}>
              <div className={styles.statIcon} style={{ background: `${s.color}15`, color: s.color }}>
                {s.icon}
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{s.value}</span>
                <span className={styles.statLabel}>{s.label}</span>
              </div>
              <div className={styles.statGlow} style={{ background: s.color }} />
            </div>
          ))}
        </div>

        <div className={styles.grid}>
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>📄 Recent Documents</h2>
            <div className={styles.docList}>
              {recentDocs.length === 0 ? (
                <div className="empty-state" style={{ padding: 30 }}>
                  <p>No documents yet. Upload your first file!</p>
                </div>
              ) : (
                recentDocs.map(doc => (
                  <div key={doc.id} className={styles.docItem}>
                    <span className={styles.docIcon}>
                      {doc.file_type?.includes('pdf') ? '📕' :
                       doc.file_type?.includes('image') ? '🖼️' :
                       doc.file_type?.includes('word') ? '📘' : '📄'}
                    </span>
                    <div className={styles.docInfo}>
                      <span className={styles.docName}>{doc.name}</span>
                      <span className={styles.docMeta}>{formatSize(doc.file_size)} · {formatDate(doc.created_at)}</span>
                    </div>
                    {doc.is_encrypted === 1 && <span className="badge badge-warning" style={{ fontSize: 10 }}>🔐</span>}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>📋 Recent Activity</h2>
            <div className={styles.activityList}>
              {recentLogs.length === 0 ? (
                <div className="empty-state" style={{ padding: 30 }}>
                  <p>No activity yet.</p>
                </div>
              ) : (
                recentLogs.map(log => (
                  <div key={log.id} className={styles.activityItem}>
                    <div className={styles.activityDot} style={{ background: getActionColor(log.action) }} />
                    <div className={styles.activityInfo}>
                      <span className={styles.activityAction}>
                        {getActionIcon(log.action)} {log.action}
                        {log.resource_name && <span className={styles.activityResource}> — {log.resource_name}</span>}
                      </span>
                      <span className={styles.activityTime}>{formatDate(log.created_at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
