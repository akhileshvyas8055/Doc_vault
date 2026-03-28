'use client';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import styles from './DocumentCard.module.css';

export default function DocumentCard({ doc, onDelete, onView, onShare }) {
  const { authFetch, user } = useAuth();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (type) => {
    if (type?.includes('pdf')) return '📕';
    if (type?.includes('word') || type?.includes('document')) return '📘';
    if (type?.includes('sheet') || type?.includes('excel')) return '📗';
    if (type?.includes('presentation') || type?.includes('powerpoint')) return '📙';
    if (type?.includes('image')) return '🖼️';
    if (type?.includes('video')) return '🎬';
    if (type?.includes('audio')) return '🎵';
    return '📄';
  };

  const handleDownload = async () => {
    try {
      const res = await authFetch(`/api/documents/${doc.id}/download`);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.original_name || doc.name;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Download started');
    } catch (err) {
      toast.error('Download failed: ' + err.message);
    }
    setMenuOpen(false);
  };

  const handlePreview = async () => {
    try {
      const res = await authFetch(`/api/documents/${doc.id}/download`);
      if (!res.ok) throw new Error('Preview failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      // Revoke after a minute to ensure the new tab has time to load it
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      toast.error('Preview failed: ' + err.message);
    }
    setMenuOpen(false);
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      const res = await authFetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error);
      }
      toast.success('Document deleted');
      onDelete?.(doc.id);
    } catch (err) {
      toast.error(err.message);
    }
    setMenuOpen(false);
  };

  const isOwner = doc.owner_id === user?.id;

  return (
    <div className={styles.card} onClick={() => onView?.(doc)}>
      <div className={styles.cardHeader}>
        <span className={styles.icon}>{getFileIcon(doc.file_type)}</span>
        <div className={styles.badges}>
          {doc.is_encrypted === 1 && <span className="badge badge-warning">🔐 Encrypted</span>}
          {doc.current_version > 1 && <span className="badge badge-accent">v{doc.current_version}</span>}
        </div>
        <div className={styles.menuWrapper}>
          <button
            className="btn-icon"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
          </button>
          {menuOpen && (
            <div className={styles.menu} onClick={e => e.stopPropagation()}>
              <button className={styles.menuItem} onClick={() => { onView?.(doc); setMenuOpen(false); }}>
                👁️ View Details
              </button>
              <button className={styles.menuItem} onClick={handlePreview}>
                👀 Preview
              </button>
              <button className={styles.menuItem} onClick={handleDownload}>
                ⬇️ Download
              </button>
              {isOwner && (
                <button className={styles.menuItem} onClick={() => { onShare?.(doc); setMenuOpen(false); }}>
                  🔗 Share
                </button>
              )}
              {(isOwner || user?.role === 'admin') && (
                <button className={`${styles.menuItem} ${styles.danger}`} onClick={handleDelete}>
                  🗑️ Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={styles.cardBody}>
        <h3 className={styles.fileName}>{doc.name}</h3>
        {doc.description && <p className={styles.description}>{doc.description}</p>}
      </div>

      <div className={styles.tags}>
        {doc.tags?.slice(0, 3).map(tag => (
          <span key={tag.id} className={styles.tag} style={{ background: `${tag.color}22`, color: tag.color }}>
            {tag.name}
          </span>
        ))}
        {doc.tags?.length > 3 && <span className={styles.moreTag}>+{doc.tags.length - 3}</span>}
      </div>

      <div className={styles.cardFooter}>
        <div className={styles.meta}>
          <div className={styles.ownerAvatar} style={{ background: doc.owner_color }}>
            {doc.owner_name?.charAt(0).toUpperCase()}
          </div>
          <span className={styles.metaText}>{doc.owner_name}</span>
        </div>
        <div className={styles.metaRight}>
          <span className={styles.metaText}>{formatSize(doc.file_size)}</span>
          <span className={styles.metaDot}>·</span>
          <span className={styles.metaText}>{formatDate(doc.created_at)}</span>
        </div>
      </div>
    </div>
  );
}
