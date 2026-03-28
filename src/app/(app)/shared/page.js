'use client';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Header from '@/components/Header';
import DocumentCard from '@/components/DocumentCard';
import DocumentDetail from '@/components/DocumentDetail';
import styles from '../documents/documents.module.css';

export default function SharedPage() {
  const { authFetch, user } = useAuth();
  const toast = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewDoc, setViewDoc] = useState(null);

  const fetchSharedDocs = useCallback(async () => {
    try {
      const res = await authFetch('/api/documents');
      if (res.ok) {
        const data = await res.json();
        // Filter only shared documents (not owned by current user)
        const sharedDocs = (data.documents || []).filter(d => d.owner_id !== user?.id);
        setDocuments(sharedDocs);
      }
    } catch (err) {
      toast.error('Failed to load shared documents');
    } finally {
      setLoading(false);
    }
  }, [authFetch, user, toast]);

  useEffect(() => {
    fetchSharedDocs();
  }, [fetchSharedDocs]);

  if (loading) {
    return <div className="loading-overlay"><div className="loading-spinner" /></div>;
  }

  return (
    <div>
      <Header title="Shared With Me" subtitle={`${documents.length} shared document${documents.length !== 1 ? 's' : ''}`} />

      <div className={styles.content}>
        {documents.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87" />
              <path d="M16 3.13a4 4 0 010 7.75" />
            </svg>
            <h3>No shared documents</h3>
            <p>When someone shares a document with you, it will appear here.</p>
          </div>
        ) : (
          <div className={styles.docsGrid}>
            {documents.map(doc => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                onView={(d) => setViewDoc(d.id)}
              />
            ))}
          </div>
        )}
      </div>

      {viewDoc && <DocumentDetail docId={viewDoc} onClose={() => setViewDoc(null)} />}
    </div>
  );
}
