'use client';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import styles from './DocumentDetail.module.css';

export default function DocumentDetail({ docId, onClose, onUpdate }) {
  const { authFetch, user } = useAuth();
  const toast = useToast();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('info');
  const [shareEmail, setShareEmail] = useState('');
  const [sharePermission, setSharePermission] = useState('view');
  const [newVersionFile, setNewVersionFile] = useState(null);
  const [changeNotes, setChangeNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchDocument();
  }, [docId]);

  const fetchDocument = async () => {
    try {
      const res = await authFetch(`/api/documents/${docId}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setDoc(data.document);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!shareEmail) return;
    try {
      const res = await authFetch(`/api/documents/${docId}/share`, {
        method: 'POST',
        body: JSON.stringify({ email: shareEmail, permission: sharePermission })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success('Document shared successfully');
      setShareEmail('');
      fetchDocument();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemoveShare = async (shareId) => {
    try {
      const res = await authFetch(`/api/documents/${docId}/share`, {
        method: 'DELETE',
        body: JSON.stringify({ shareId })
      });
      if (!res.ok) throw new Error('Failed to remove share');
      toast.success('Share removed');
      fetchDocument();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleNewVersion = async () => {
    if (!newVersionFile) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', newVersionFile);
      formData.append('changeNotes', changeNotes);

      const res = await authFetch(`/api/documents/${docId}`, {
        method: 'PUT',
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Version ${data.version} uploaded!`);
      setNewVersionFile(null);
      setChangeNotes('');
      fetchDocument();
      onUpdate?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const res = await authFetch(`/api/documents/${docId}/download`);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.original_name || doc.name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePreview = async () => {
    try {
      const res = await authFetch(`/api/documents/${docId}/download`);
      if (!res.ok) throw new Error('Preview failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      toast.error('Preview failed: ' + err.message);
    }
  };

  const formatDate = (d) => new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (loading) return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="loading-overlay"><div className="loading-spinner" /></div>
      </div>
    </div>
  );

  if (!doc) return null;

  const isOwner = doc.owner_id === user?.id;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{doc.name}</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
              Uploaded by {doc.owner_name} · {formatDate(doc.created_at)}
            </p>
          </div>
          <button className="btn-icon" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className={styles.tabs}>
          {['info', 'versions', 'sharing'].map(t => (
            <button
              key={t}
              className={`${styles.tab} ${tab === t ? styles.activeTab : ''}`}
              onClick={() => setTab(t)}
            >
              {t === 'info' && '📋 Info'}
              {t === 'versions' && `📂 Versions (${doc.versions?.length || 0})`}
              {t === 'sharing' && `🔗 Sharing (${doc.shares?.length || 0})`}
            </button>
          ))}
        </div>

        <div className={styles.tabContent}>
          {tab === 'info' && (
            <div className="animate-fadeIn">
              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>File Type</span>
                  <span className={styles.infoValue}>{doc.file_type}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Size</span>
                  <span className={styles.infoValue}>{formatSize(doc.file_size)}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Version</span>
                  <span className={styles.infoValue}>v{doc.current_version}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Encrypted</span>
                  <span className={styles.infoValue}>{doc.is_encrypted ? '🔐 Yes' : 'No'}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Updated</span>
                  <span className={styles.infoValue}>{formatDate(doc.updated_at)}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Owner</span>
                  <span className={styles.infoValue}>{doc.owner_name}</span>
                </div>
              </div>

              {doc.description && (
                <div className={styles.descSection}>
                  <h4 className={styles.sectionTitle}>Description</h4>
                  <p className={styles.descText}>{doc.description}</p>
                </div>
              )}

              {doc.tags?.length > 0 && (
                <div className={styles.tagsSection}>
                  <h4 className={styles.sectionTitle}>Tags</h4>
                  <div className={styles.tagList}>
                    {doc.tags.map(tag => (
                      <span key={tag.id} className="badge" style={{ background: `${tag.color}22`, color: tag.color }}>
                        {tag.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                <button className="btn btn-secondary" onClick={handlePreview}>👀 Preview</button>
                <button className="btn btn-primary" onClick={handleDownload}>⬇️ Download</button>
              </div>
            </div>
          )}

          {tab === 'versions' && (
            <div className="animate-fadeIn">
              {(isOwner || user?.role === 'admin') && (
                <div className={styles.versionUpload}>
                  <h4 className={styles.sectionTitle}>Upload New Version</h4>
                  <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current?.click()}>
                      📎 Select File
                    </button>
                    <input ref={fileInputRef} type="file" style={{ display: 'none' }} onChange={e => setNewVersionFile(e.target.files[0])} />
                    {newVersionFile && <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{newVersionFile.name}</span>}
                  </div>
                  <input
                    className="input-field"
                    placeholder="Change notes..."
                    value={changeNotes}
                    onChange={e => setChangeNotes(e.target.value)}
                    style={{ marginBottom: 10 }}
                  />
                  <button className="btn btn-primary btn-sm" onClick={handleNewVersion} disabled={!newVersionFile || uploading}>
                    {uploading ? 'Uploading...' : 'Upload Version'}
                  </button>
                </div>
              )}

              <div className={styles.versionList}>
                {doc.versions?.map(v => (
                  <div key={v.id} className={styles.versionItem}>
                    <div className={styles.versionDot} />
                    <div className={styles.versionInfo}>
                      <div className={styles.versionHeader}>
                        <span className={styles.versionNum}>Version {v.version_number}</span>
                        <span className={styles.versionDate}>{formatDate(v.created_at)}</span>
                      </div>
                      <p className={styles.versionNotes}>{v.change_notes || 'No notes'}</p>
                      <span className={styles.versionBy}>by {v.uploaded_by_name} · {formatSize(v.file_size)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'sharing' && (
            <div className="animate-fadeIn">
              {isOwner && (
                <div className={styles.shareForm}>
                  <h4 className={styles.sectionTitle}>Share Document</h4>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <input
                      className="input-field"
                      placeholder="Enter email address..."
                      value={shareEmail}
                      onChange={e => setShareEmail(e.target.value)}
                    />
                    <select
                      className="input-field"
                      style={{ maxWidth: 120 }}
                      value={sharePermission}
                      onChange={e => setSharePermission(e.target.value)}
                    >
                      <option value="view">👁️ View</option>
                      <option value="edit">✏️ Edit</option>
                      <option value="admin">🔑 Admin</option>
                    </select>
                    <button className="btn btn-primary btn-sm" onClick={handleShare}>Share</button>
                  </div>
                </div>
              )}

              <div className={styles.shareList}>
                <h4 className={styles.sectionTitle}>Shared With</h4>
                {doc.shares?.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Not shared with anyone yet.</p>
                ) : (
                  doc.shares?.map(s => (
                    <div key={s.id} className={styles.shareItem}>
                      <div className={styles.shareAvatar} style={{ background: s.avatar_color }}>
                        {s.shared_with_name?.charAt(0).toUpperCase()}
                      </div>
                      <div className={styles.shareInfo}>
                        <span className={styles.shareName}>{s.shared_with_name}</span>
                        <span className={styles.shareEmail}>{s.shared_with_email}</span>
                      </div>
                      <span className={`badge badge-accent`}>{s.permission}</span>
                      {isOwner && (
                        <button className="btn-icon" onClick={() => handleRemoveShare(s.id)} title="Remove access">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="2" strokeLinecap="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
