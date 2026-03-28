'use client';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Header from '@/components/Header';
import DocumentCard from '@/components/DocumentCard';
import UploadModal from '@/components/UploadModal';
import DocumentDetail from '@/components/DocumentDetail';
import styles from './documents.module.css';

export default function DocumentsPage() {
  const { authFetch } = useAuth();
  const toast = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [selectedTag, setSelectedTag] = useState('');
  const [tags, setTags] = useState([]);
  const [showUpload, setShowUpload] = useState(false);
  const [viewDoc, setViewDoc] = useState(null);
  const [shareDoc, setShareDoc] = useState(null);
  const [viewMode, setViewMode] = useState('grid');

  const fetchDocuments = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedTag) params.append('tag', selectedTag);
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);

      const res = await authFetch(`/api/documents?${params}`);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [search, selectedTag, sortBy, sortOrder, authFetch, toast]);

  const fetchTags = async () => {
    try {
      const res = await authFetch('/api/tags');
      if (res.ok) {
        const data = await res.json();
        setTags(data.tags || []);
      }
    } catch {}
  };

  useEffect(() => {
    fetchDocuments();
    fetchTags();
  }, [fetchDocuments]);

  const handleDelete = (docId) => {
    setDocuments(prev => prev.filter(d => d.id !== docId));
  };

  const handleUploadSuccess = () => {
    fetchDocuments();
    fetchTags();
  };

  if (loading) {
    return <div className="loading-overlay"><div className="loading-spinner" /></div>;
  }

  return (
    <div>
      <Header title="Documents" subtitle={`${documents.length} document${documents.length !== 1 ? 's' : ''}`}>
        <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Upload
        </button>
      </Header>

      <div className={styles.content}>
        <div className={styles.toolbar}>
          <div className={styles.searchBar}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              className={styles.searchInput}
              placeholder="Search documents..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className={styles.filters}>
            {tags.length > 0 && (
              <select
                className="input-field"
                style={{ maxWidth: 160 }}
                value={selectedTag}
                onChange={e => setSelectedTag(e.target.value)}
              >
                <option value="">All Tags</option>
                {tags.map(t => (
                  <option key={t.id} value={t.name}>{t.name} ({t.document_count})</option>
                ))}
              </select>
            )}

            <select
              className="input-field"
              style={{ maxWidth: 140 }}
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
            >
              <option value="created_at">Date</option>
              <option value="name">Name</option>
              <option value="file_size">Size</option>
            </select>

            <button
              className="btn-icon"
              onClick={() => setSortOrder(o => o === 'ASC' ? 'DESC' : 'ASC')}
              title={sortOrder === 'ASC' ? 'Ascending' : 'Descending'}
            >
              {sortOrder === 'ASC' ? '↑' : '↓'}
            </button>

            <div className={styles.viewToggle}>
              <button
                className={`btn-icon ${viewMode === 'grid' ? styles.activeView : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
              </button>
              <button
                className={`btn-icon ${viewMode === 'list' ? styles.activeView : ''}`}
                onClick={() => setViewMode('list')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <h3>No documents found</h3>
            <p>{search || selectedTag ? 'Try adjusting your search or filters' : 'Upload your first document to get started'}</p>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowUpload(true)}>
              Upload Document
            </button>
          </div>
        ) : (
          <div className={viewMode === 'grid' ? styles.docsGrid : styles.docsList}>
            {documents.map(doc => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                onDelete={handleDelete}
                onView={(d) => setViewDoc(d.id)}
                onShare={(d) => setShareDoc(d)}
              />
            ))}
          </div>
        )}
      </div>

      {showUpload && <UploadModal onClose={() => setShowUpload(false)} onSuccess={handleUploadSuccess} />}
      {viewDoc && <DocumentDetail docId={viewDoc} onClose={() => setViewDoc(null)} onUpdate={fetchDocuments} />}
    </div>
  );
}
