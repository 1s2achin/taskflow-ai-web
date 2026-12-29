import { ChangeEvent, DragEvent, FormEvent, useRef, useState } from 'react';
import { BookPlus, FileText, FileUp, Search, X } from 'lucide-react';
import { api } from '../api';
import { KnowledgeSearchHit } from '../types';

const ACCEPTED_FILE_TYPES =
  '.pdf,.txt,.md,.markdown,.csv,.tsv,.json,.yaml,.yml,.log,.xml,.html,.htm,.ts,.tsx,.js,.jsx,.py,.sql';

type IngestMode = 'file' | 'text';

export function KnowledgePanel({ apiUrl }: { apiUrl: string }) {
  const [ingestMode, setIngestMode] = useState<IngestMode>('file');

  const [documentId, setDocumentId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [ingestStatus, setIngestStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDocId, setUploadDocId] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<KnowledgeSearchHit[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searching, setSearching] = useState(false);

  async function handleIngest(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setError(null);
    setIngestStatus(null);
    setSubmitting(true);
    try {
      const res = await api.ingestKnowledge(apiUrl, {
        documentId: documentId.trim() || undefined,
        title: title.trim(),
        content: content.trim(),
      });
      setIngestStatus(`Indexed "${res.title}" (${res.documentId}) -> ${res.chunksStored} chunk(s)`);
      setDocumentId('');
      setTitle('');
      setContent('');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  function applySelectedFile(file: File) {
    setError(null);
    setSelectedFile(file);
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name);
    }
  }

  function handleFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) applySelectedFile(file);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) applySelectedFile(file);
  }

  async function handleFileUpload(e: FormEvent) {
    e.preventDefault();
    if (!selectedFile) return;
    setError(null);
    setIngestStatus(null);
    setUploadingFile(true);
    try {
      const res = await api.uploadKnowledgeFile(apiUrl, selectedFile, {
        documentId: uploadDocId.trim() || undefined,
        title: uploadTitle.trim() || undefined,
      });
      setIngestStatus(
        `Indexed "${res.filename}" as "${res.title}" (${res.documentId}) -> ${res.chunksStored} chunk(s)`,
      );
      setSelectedFile(null);
      setUploadTitle('');
      setUploadDocId('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setError(null);
    setSearching(true);
    try {
      const results = await api.searchKnowledge(apiUrl, query.trim());
      setHits(results);
      setHasSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="panel-scroll">
      <div className="panel-inner">
        {error && <div className="error-banner">{error}</div>}
        {ingestStatus && <div className="status-banner">{ingestStatus}</div>}

        <div className="card">
          <div className="card-header-row">
            <div>
              <h2>Add to Knowledge Base</h2>
              <p className="card-subtitle">
                Content is chunked, embedded, and stored in the vector database for RAG retrieval.
              </p>
            </div>

            <div className="segmented-tabs" role="tablist" aria-label="Ingestion method">
              <button
                type="button"
                role="tab"
                aria-selected={ingestMode === 'file'}
                className={`segmented-tab ${ingestMode === 'file' ? 'active' : ''}`}
                onClick={() => setIngestMode('file')}
              >
                <FileUp size={14} />
                <span>Upload File</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={ingestMode === 'text'}
                className={`segmented-tab ${ingestMode === 'text' ? 'active' : ''}`}
                onClick={() => setIngestMode('text')}
              >
                <FileText size={14} />
                <span>Paste Text</span>
              </button>
            </div>
          </div>

          {ingestMode === 'file' ? (
            <form className="form-grid" onSubmit={(e) => void handleFileUpload(e)}>
              <div
                className={`upload-dropzone ${isDragging ? 'dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_FILE_TYPES}
                  onChange={handleFileSelected}
                  hidden
                />
                <FileUp size={20} />
                {selectedFile ? (
                  <div className="upload-selected">
                    <strong>{selectedFile.name}</strong>
                    <span>{(selectedFile.size / 1024).toFixed(1)} KB</span>
                    <button
                      type="button"
                      className="attachment-remove"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      aria-label="Clear selected file"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ) : (
                  <div>
                    <strong>Click to choose a file or drag &amp; drop here</strong>
                    <div className="upload-hint">
                      Supports PDF, TXT, Markdown, CSV, JSON, YAML, XML, and code files (max 10 MB)
                    </div>
                  </div>
                )}
              </div>
              <input
                placeholder="Document Title (defaults to filename)"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
              />
              <details className="advanced-field">
                <summary>Advanced: Custom Document ID (optional)</summary>
                <input
                  placeholder="Auto-generated UUID if left blank"
                  value={uploadDocId}
                  onChange={(e) => setUploadDocId(e.target.value)}
                />
              </details>
              <div>
                <button className="btn" type="submit" disabled={uploadingFile || !selectedFile}>
                  <FileUp size={14} />{' '}
                  {uploadingFile ? 'Uploading & Indexing...' : 'Upload & Index Document'}
                </button>
              </div>
            </form>
          ) : (
            <form className="form-grid" onSubmit={(e) => void handleIngest(e)}>
              <input
                placeholder="Document Title (e.g. Engineering Triage SOP)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <textarea
                rows={5}
                placeholder="Paste an SOP, meeting note, or reference snippet to index..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
              <details className="advanced-field">
                <summary>Advanced: Custom Document ID (optional)</summary>
                <input
                  placeholder="Auto-generated UUID if left blank"
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                />
              </details>
              <div>
                <button
                  className="btn"
                  type="submit"
                  disabled={submitting || !title.trim() || !content.trim()}
                >
                  <BookPlus size={14} /> {submitting ? 'Embedding & Storing...' : 'Index Text'}
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="card">
          <h2>Search Knowledge Base</h2>
          <p className="card-subtitle">
            Run a semantic vector search to inspect which chunks are retrieved for a query.
          </p>
          <form
            style={{ display: 'flex', gap: 10, marginBottom: 14 }}
            onSubmit={(e) => void handleSearch(e)}
          >
            <input
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'var(--bg)',
                color: 'var(--text)',
              }}
              placeholder="Search knowledge base (e.g. how to handle payment outage)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="btn" type="submit" disabled={searching || !query.trim()}>
              <Search size={14} /> {searching ? 'Searching...' : 'Search'}
            </button>
          </form>

          {hasSearched && hits.length === 0 ? (
            <div className="empty-hint">
              No matching chunks found. Try rephrasing your query or indexing a document first.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {hits.map((hit) => (
                <div key={hit.chunk.id} className="task-item" style={{ flexDirection: 'column' }}>
                  <div style={{ fontSize: 13 }}>
                    <strong>{hit.chunk.title}</strong>{' '}
                    <span className="pill">score: {hit.similarity.toFixed(3)}</span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--muted)' }}>{hit.chunk.content}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
