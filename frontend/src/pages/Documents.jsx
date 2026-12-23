import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import useEscapeKey from '../hooks/useEscapeKey';
import dialogRef from '../utils/dialogRef';
import { formatDate, truncateHash, getStatusColor } from '../utils/formatters';
import { 
  fetchDocuments, 
  uploadDocument, 
  fetchDocumentDetail, 
  getDocumentDownloadUrl,
  downloadDocumentArtifact,
  downloadProofCertificate,
  uploadDocumentRevision 
} from '../lib/api';
import { 
  Upload, 
  Search, 
  FileText, 
  Clock, 
  Hash, 
  ChevronRight, 
  X, 
  Download, 
  Plus, 
  AlertCircle, 
  CheckCircle2, 
  Loader2,
  ExternalLink
} from 'lucide-react';
import EmptyState from '../components/EmptyState';
import './Documents.css';

export default function Documents() {
  const { wallet, role } = useAuth();
  const userRole = role || 'USER';
  const isAuditor = userRole === 'AUDITOR';

  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  
  // Upload State
  const [uploadTitle, setUploadTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  // Revision State
  const [revisionFile, setRevisionFile] = useState(null);
  const [revisionLoading, setRevisionLoading] = useState(false);
  const [revisionProgress, setRevisionProgress] = useState('');

  const fileInputRef = useRef(null);

  const loadDocs = async () => {
    try {
      const data = await fetchDocuments();
      if (data && data.length > 0) {
        setDocuments(data.map(d => ({
          documentId: d.document_id || d.documentId || 'doc_' + Math.random().toString(36).substring(2, 9),
          title: d.title || d.fileName || 'Untitled Document',
          latestVersion: d.latest_seq || d.latestVersion || 1,
          hash: d.sha256 || d.hash || 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
          status: d.state || d.status || 'ANCHORED',
          owner: d.creator_did || d.owner || (d.ownerAddress ? `${d.ownerAddress.slice(0, 6)}...${d.ownerAddress.slice(-4)}` : (userRole === 'ADMIN' ? 'Enterprise Admin' : `${userRole} User`)),
          ownerAddress: d.ownerAddress || d.owner_address || null,
          updatedAt: d.updated_at || d.updatedAt || Date.now(),
          createdAt: d.createdAt || d.created_at || d.updatedAt || Date.now(),
          versions: d.versions || [],
          txHash: d.tx_hash || d.txHash || null,
          cloudDocUrl: d.cloudDocUrl || d.cloud_doc_url || null,
          fileDataUrl: d.fileDataUrl || null,
          fileName: d.fileName || d.file_name || 'document',
        })));
      }
    } catch (err) {
      console.warn('Backend documents not reachable, using local state');
    }
  };

  useEffect(() => {
    loadDocs();
    const handleUpdate = () => loadDocs();
    window.addEventListener('sc_documents_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('sc_documents_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      if (!uploadTitle) setUploadTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
      if (!uploadTitle) setUploadTitle(e.dataTransfer.files[0].name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      setUploadError('Please select a confidential document file.');
      return;
    }
    setUploadLoading(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      await uploadDocument(uploadTitle, selectedFile, (msg) => {
        setUploadSuccess(msg);
      }, { role: userRole, wallet });
      setUploadSuccess('Document successfully anchored to Polygon Amoy!');
      setSelectedFile(null);
      setUploadTitle('');
      await loadDocs();
      setTimeout(() => {
        setShowUpload(false);
        setUploadSuccess('');
      }, 1500);
    } catch (err) {
      setUploadError(err.message || 'Failed to upload and anchor document');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDocClick = async (doc) => {
    setSelectedDoc(doc);
    try {
      const detail = await fetchDocumentDetail(doc.documentId);
      if (detail) {
        setSelectedDoc(prev => ({
          ...prev,
          ...detail,
          versions: detail.versions || prev.versions || [],
          cloudDocUrl: detail.cloudDocUrl || prev.cloudDocUrl,
          fileDataUrl: detail.fileDataUrl || prev.fileDataUrl,
          fileName: detail.fileName || prev.fileName,
        }));
      }
    } catch {}
  };

  const handleDownload = async (docId, versionId) => {
    try {
      const doc = documents.find(d => d.documentId === docId) || selectedDoc;
      if (doc) {
        await downloadDocumentArtifact(doc, versionId);
      }
    } catch (err) {
      console.error('Download error:', err);
      alert('Document download failed: ' + (err.message || 'File could not be retrieved'));
    }
  };

  const handleAddRevision = async (docId, fileToUpload) => {
    const file = fileToUpload || revisionFile;
    if (!file) return;
    setRevisionLoading(true);
    setRevisionProgress('Anchoring revision...');
    try {
      const res = await uploadDocumentRevision(docId, file, (msg) => {
        setRevisionProgress(msg);
      }, { role: userRole, wallet });
      setRevisionFile(null);
      if (res?.document) {
        setSelectedDoc(res.document);
        setDocuments(prev => prev.map(d => ((d.documentId || d.document_id) === docId ? res.document : d)));
      }
      loadDocs().catch(() => {});
    } catch (err) {
      alert('Revision upload failed: ' + err.message);
    } finally {
      setRevisionLoading(false);
      setRevisionProgress('');
    }
  };

  const filtered = documents.filter(d =>
    (d.title || '').toLowerCase().includes(search.toLowerCase()) || 
    (d.documentId || '').toLowerCase().includes(search.toLowerCase())
  );

  useEscapeKey(showUpload, () => setShowUpload(false));
  useEscapeKey(!!selectedDoc && !showUpload, () => setSelectedDoc(null));

  return (
    <div className="page">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1>Documents</h1>
            <p>Secure document management with SHA-256 proof and Merkle anchoring</p>
          </div>
          {!isAuditor ? (
            <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
              <Upload size={16} /> Upload Document
            </button>
          ) : (
            <span className="badge badge-info font-mono" style={{ padding: '6px 12px' }}>
              Auditor Mode (Read Only)
            </span>
          )}
        </div>
      </div>

      <div style={{ marginBottom: 'var(--space-md)', maxWidth: 480 }}>
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input 
            className="input search-input" 
            placeholder="Search documents" 
            aria-label="Search documents"
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>
      </div>

      <div className="table-container card" style={{ padding: 0 }}>
        <table className="table">
          <thead>
            <tr>
              <th>Document ID</th>
              <th>Title</th>
              <th>Version</th>
              <th>SHA-256</th>
              <th>TX Hash</th>
              <th>Status</th>
              <th>Owner</th>
              <th>Updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(doc => (
              <tr key={doc.documentId} style={{ cursor: 'pointer' }} onClick={() => handleDocClick(doc)}>
                <td className="font-mono text-sm" style={{ color: 'var(--color-link)', fontWeight: 600 }}>{doc.documentId || '-'}</td>
                <td style={{ fontWeight: 500 }}>{doc.title || doc.fileName || 'Untitled Document'}</td>
                <td><span className="badge badge-info">V{doc.latestVersion || 1}</span></td>
                <td className="font-mono text-xs">{doc.hash ? truncateHash(doc.hash) : '-'}</td>
                <td className="font-mono text-xs">
                  {doc.txHash && typeof doc.txHash === 'string' && doc.txHash.length === 66 && doc.txHash.startsWith('0x') ? (
                    <a 
                      href={`https://amoy.polygonscan.com/tx/${doc.txHash}`} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="flex items-center gap-xs text-action"
                      onClick={e => e.stopPropagation()}
                      title={`View on Polygonscan: ${doc.txHash}`}
                    >
                      {doc.txHash.slice(0, 8)}... <ExternalLink size={10} />
                    </a>
                  ) : (
                    <span className="text-tertiary font-mono">-</span>
                  )}
                </td>
                <td><span className={`badge badge-${getStatusColor(doc.status || 'ANCHORED')}`}>{doc.status || 'ANCHORED'}</span></td>
                <td className="text-sm">{doc.owner || (doc.ownerAddress ? `${doc.ownerAddress.slice(0, 6)}...${doc.ownerAddress.slice(-4)}` : 'Enterprise Principal')}</td>
                <td className="text-sm text-secondary">{formatDate(doc.updatedAt || Date.now())}</td>
                <td onClick={e => e.stopPropagation()} style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button 
                    className="btn btn-ghost btn-xs" 
                    title="Download Document"
                    onClick={() => handleDownload(doc.documentId, doc.latestVersion || 1)}
                    style={{ padding: '4px 6px', marginRight: 4 }}
                  >
                    <Download size={14} />
                  </button>
                  <ChevronRight size={16} className="text-tertiary" style={{ display: 'inline', verticalAlign: 'middle' }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <EmptyState 
            icon={FileText} 
            message="No documents uploaded" 
            description="Upload a document to anchor it on the blockchain." 
          />
        )}
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="modal-overlay" onClick={() => setShowUpload(false)}>
          <div className="modal-content card animate-fade-scale" role="dialog" aria-modal="true" aria-label="Upload document" tabIndex={-1} ref={dialogRef} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-lg)' }}>
              <h3>Upload Confidential Document</h3>
              <button className="btn-icon btn-ghost" onClick={() => setShowUpload(false)} aria-label="Close"><X size={18} /></button>
            </div>

            {uploadError && (
              <div className="flex items-center gap-sm p-3 text-sm mb-3 notice notice-error" role="alert">
                <AlertCircle size={16} /> {uploadError}
              </div>
            )}
            {uploadSuccess && (
              <div className="flex items-center gap-sm p-3 text-sm mb-3 notice notice-success" role="status">
                <CheckCircle2 size={16} /> {uploadSuccess}
              </div>
            )}

            <div style={{ marginBottom: 'var(--space-md)' }}>
              <label className="text-xs text-secondary mb-1 block">Document Title</label>
              <input 
                className="input w-full" 
                placeholder="e.g. Master Operational Lease Agreement" 
                value={uploadTitle} 
                onChange={e => setUploadTitle(e.target.value)} 
              />
            </div>

            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              onChange={handleFileChange} 
            />

            <div
              className={`upload-zone ${dragOver ? 'upload-zone-active' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{ cursor: 'pointer' }}
            >
              <Upload size={32} style={{ color: 'var(--color-link)', margin: '0 auto var(--space-md)' }} />
              <p style={{ fontWeight: 500, marginBottom: 4 }}>
                {selectedFile ? selectedFile.name : 'Drop file here or click to browse'}
              </p>
              <p className="text-sm text-tertiary">
                {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'The file is not written to the blockchain. Only its fingerprint is.'}
              </p>
            </div>

            <div className="upload-info">
              <div className="flex items-center gap-sm"><Hash size={14} /><span>SHA-256 computed on upload</span></div>
              <div className="flex items-center gap-sm"><Clock size={14} /><span>Fingerprint is combined into a Merkle root, then sealed on Polygon</span></div>
            </div>

            <button 
              className="btn btn-primary w-full" 
              style={{ marginTop: 'var(--space-md)' }} 
              onClick={handleUploadSubmit}
              disabled={uploadLoading || !selectedFile}
            >
              {uploadLoading ? <><Loader2 size={16} className="spin" /> Uploading...</> : 'Upload & Anchor'}
            </button>
          </div>
        </div>
      )}

      {/* Document Detail Panel */}
      {selectedDoc && (
        <div className="modal-overlay" onClick={() => setSelectedDoc(null)}>
          <div className="doc-detail-panel card animate-fade-scale" role="dialog" aria-modal="true" aria-label={selectedDoc.title} tabIndex={-1} ref={dialogRef} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-lg)' }}>
              <div>
                <span className="font-mono text-action" style={{ fontWeight: 600 }}>{selectedDoc.documentId}</span>
                <h3>{selectedDoc.title}</h3>
              </div>
              <button className="btn-icon btn-ghost" onClick={() => setSelectedDoc(null)} aria-label="Close"><X size={18} /></button>
            </div>

            <div className="grid-2" style={{ marginBottom: 'var(--space-lg)' }}>
              <div className="detail-field"><span className="text-xs text-tertiary">Latest Version</span><span className="badge badge-info">V{selectedDoc.latestVersion}</span></div>
              <div className="detail-field"><span className="text-xs text-tertiary">Status</span><span className={`badge badge-${getStatusColor(selectedDoc.status)}`}>{selectedDoc.status}</span></div>
              <div className="detail-field"><span className="text-xs text-tertiary">Owner</span><span className="text-sm">{selectedDoc.owner}</span></div>
              <div className="detail-field"><span className="text-xs text-tertiary">Created</span><span className="text-sm">{formatDate(selectedDoc.createdAt || selectedDoc.updatedAt)}</span></div>
            </div>

            <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-md)' }}>
              <div>
                <h4 style={{ margin: 0 }}>Version Timeline</h4>
                {revisionLoading && (
                  <div className="text-xs text-action font-mono" style={{ marginTop: 2 }}>
                    {revisionProgress || 'Anchoring to Polygon Amoy...'}
                  </div>
                )}
              </div>
              {!isAuditor && (
                <div>
                  <label 
                    className={`btn btn-ghost btn-sm ${revisionLoading ? 'opacity-50' : ''}`} 
                    style={{ cursor: revisionLoading ? 'wait' : 'pointer' }}
                  >
                    <Plus size={14} /> {revisionLoading ? 'Anchoring...' : 'Add Revision'}
                    <input 
                      type="file" 
                      disabled={revisionLoading}
                      style={{ display: 'none' }} 
                      onChange={e => {
                        if (e.target.files && e.target.files[0]) {
                          const file = e.target.files[0];
                          setRevisionFile(file);
                          handleAddRevision(selectedDoc.documentId, file);
                          e.target.value = '';
                        }
                      }} 
                    />
                  </label>
                </div>
              )}
            </div>

            <div className="version-timeline">
              {(selectedDoc.versions || []).map((v, i) => (
                <div key={v.version_id || v.versionId || i} className="version-item">
                  <div className="version-dot-line">
                    <div className={`version-dot ${i === 0 ? 'version-dot-latest' : ''}`} />
                    <div className="version-line" />
                  </div>
                  <div className="version-content card" style={{ padding: 'var(--space-md)' }}>
                    <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-xs)' }}>
                      <span className="badge badge-info">V{v.seq || v.versionId || (i + 1)}</span>
                      <div className="flex items-center gap-sm">
                        <span className={`badge badge-${getStatusColor(v.state || v.status || 'VERIFIABLE')}`}>{v.state || v.status || 'VERIFIABLE'}</span>
                        <button 
                          className="btn btn-ghost btn-xs" 
                          title="Download Document Version"
                          onClick={() => handleDownload(selectedDoc.documentId, v.version_id || v.versionId || v.seq)}
                        >
                          <Download size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="text-xs text-secondary" style={{ marginBottom: 4 }}>
                      <span className="font-mono">SHA-256: {v.sha256 || v.hash}</span>
                    </div>
                    <div className="text-xs text-secondary">
                      Merkle Root: <span className="font-mono">{v.merkleRoot ? truncateHash(v.merkleRoot) : 'not recorded'}</span>, batch <span className="font-mono">{v.batch_id || 'Active'}</span>
                    </div>
                    {(v.txHash || selectedDoc.txHash) && typeof (v.txHash || selectedDoc.txHash) === 'string' && (v.txHash || selectedDoc.txHash).length === 66 && (
                      <div className="text-xs" style={{ marginTop: 4 }}>
                        <a 
                          href={`https://amoy.polygonscan.com/tx/${v.txHash || selectedDoc.txHash}`} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="flex items-center gap-xs text-action font-mono"
                          title="View on Polygonscan"
                        >
                          TX: {(v.txHash || selectedDoc.txHash).slice(0, 12)}...{(v.txHash || selectedDoc.txHash).slice(-6)} <ExternalLink size={11} />
                        </a>
                      </div>
                    )}
                    <div className="text-xs text-tertiary" style={{ marginTop: 4 }}>{formatDate(v.created_at || v.anchoredAt || Date.now())}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Action Footer for Document & Verification Certificate Download */}
            <div 
              className="card" 
              style={{ 
                marginTop: 'var(--space-lg)', 
                padding: 'var(--space-md)', 
                background: 'var(--color-slate-50)', 
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 'var(--space-md)'
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{selectedDoc.title}</div>
                <div className="text-xs text-secondary font-mono">
                  {selectedDoc.fileName || `${selectedDoc.title}.pdf`}, SHA-256 {truncateHash(selectedDoc.hash)}
                </div>
              </div>

              <div className="flex items-center gap-sm">
                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => downloadProofCertificate(selectedDoc)}
                  title="Download verifiable cryptographic JSON anchor certificate"
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <FileText size={14} /> Download Certificate
                </button>
                <button 
                  className="btn btn-primary btn-sm"
                  onClick={() => handleDownload(selectedDoc.documentId, selectedDoc.latestVersion)}
                  title="Download confidential document file"
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Download size={14} /> Download Document
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
