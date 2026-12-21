import { ChangeEvent, DragEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { FileText, Paperclip, Send, Sparkles, Wrench, X } from 'lucide-react';
import { api } from '../api';
import { RagCitation, ToolCallTrace, UploadedDocumentSummary } from '../types';

const ACCEPTED_FILE_TYPES =
  '.pdf,.txt,.md,.markdown,.csv,.tsv,.json,.yaml,.yml,.log,.xml,.html,.htm,.ts,.tsx,.js,.jsx,.py,.sql';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface UiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachmentName?: string;
  uploadedDocument?: UploadedDocumentSummary;
  citations?: RagCitation[];
  toolTraces?: ToolCallTrace[];
}

const STARTER_PROMPTS = [
  'What can you do?',
  'List all my current tasks',
  'Create an urgent task to fix the payment webhook timeout following our triage SOP',
  'Give me a prioritized daily standup plan based on my tasks',
];

export function ChatPanel({
  apiUrl,
  sessionId,
  onFirstPrompt,
}: {
  apiUrl: string;
  sessionId: string;
  onFirstPrompt?: (prompt: string) => void;
}) {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    setMessages([]);
    api
      .getChatHistory(apiUrl, sessionId)
      .then((history) => {
        if (!active) return;
        setMessages(
          history
            .filter((m) => m.role === 'user' || m.role === 'assistant')
            .map((m, idx) => ({
              id: m.id ?? `${idx}`,
              role: m.role as 'user' | 'assistant',
              content: m.content,
              citations: m.citations,
              toolTraces: m.toolCalls,
            })),
        );
      })
      .catch(() => {
        // Ignore initial load error if backend isn't up yet
      });
    return () => {
      active = false;
    };
  }, [apiUrl, sessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    const fileToSend = attachedFile;
    if ((!trimmed && !fileToSend) || loading) return;

    const displayPrompt =
      trimmed || (fileToSend ? `Analyze "${fileToSend.name}"` : '');

    if (messages.length === 0) {
      onFirstPrompt?.(displayPrompt);
    }

    setError(null);
    setInput('');
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        role: 'user',
        content: displayPrompt,
        attachmentName: fileToSend?.name,
      },
    ]);
    setLoading(true);

    try {
      const res = fileToSend
        ? await api.sendChatWithDocument(apiUrl, sessionId, trimmed, fileToSend, true)
        : await api.sendChat(apiUrl, sessionId, trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          citations: res.citations,
          toolTraces: res.toolTraces,
          uploadedDocument: res.uploadedDocument,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setError(null);
      setAttachedFile(file);
    }
  }

  function clearAttachedFile() {
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!loading) setIsDragging(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (loading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setError(null);
      setAttachedFile(file);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  }

  return (
    <div className="chat-container">
      <div className="chat-messages">
        <div className="chat-thread">
          {messages.length === 0 && !loading && (
            <div className="empty-state">
              <img src="/ai-icon.svg" alt="TaskFlow AI" className="empty-logo" />
              <h1 className="empty-title">TaskFlow AI Workspace</h1>
              <p className="empty-subtitle">
                Connected to your NestJS API Gateway, RAG knowledge base, and MCP task server.
              </p>
              <div className="starter-grid">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="starter-chip"
                    onClick={() => void sendMessage(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="msg-row user">
                <div className="msg-user-bubble">
                  {msg.attachmentName && (
                    <div className="msg-attachment-badge">
                      <FileText size={12} />
                      <span>{msg.attachmentName}</span>
                    </div>
                  )}
                  {msg.content}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="msg-row assistant">
                <div className="msg-assistant-card">
                  <div className="msg-assistant-header">
                    <img src="/ai-icon.svg" alt="TaskFlow AI" />
                    <span>TaskFlow AI</span>
                  </div>
                  <div className="msg-assistant-body">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>

                  {msg.uploadedDocument && (
                    <div className="msg-indexed-note">
                      <FileText size={12} />
                      <span>
                        Indexed &ldquo;{msg.uploadedDocument.title}&rdquo; into RAG (
                        {msg.uploadedDocument.chunksStored} chunk
                        {msg.uploadedDocument.chunksStored === 1 ? '' : 's'})
                      </span>
                    </div>
                  )}

                  {((msg.toolTraces && msg.toolTraces.length > 0) ||
                    (msg.citations && msg.citations.length > 0)) && (
                    <div className="meta-group">
                      {msg.toolTraces && msg.toolTraces.length > 0 && (
                        <details className="meta-details">
                          <summary>
                            <Wrench
                              size={12}
                              style={{ marginRight: 6, verticalAlign: 'middle' }}
                            />
                            MCP Tools Used ({msg.toolTraces.length})
                          </summary>
                          {msg.toolTraces.map((trace, i) => (
                            <div key={i} className="meta-item">
                              <strong>{trace.name}</strong>
                              <pre>
                                {JSON.stringify(
                                  { args: trace.args, result: trace.result },
                                  null,
                                  2,
                                )}
                              </pre>
                            </div>
                          ))}
                        </details>
                      )}

                      {msg.citations && msg.citations.length > 0 && (
                        <details className="meta-details">
                          <summary>
                            <Sparkles
                              size={12}
                              style={{ marginRight: 6, verticalAlign: 'middle' }}
                            />
                            RAG Sources ({msg.citations.length})
                          </summary>
                          {msg.citations.map((cit, i) => (
                            <div key={i} className="meta-item">
                              <strong>
                                [Source {i + 1}] {cit.title}
                              </strong>{' '}
                              <span>(score: {cit.similarity})</span>
                              <pre>{cit.excerpt}</pre>
                            </div>
                          ))}
                        </details>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ),
          )}

          {loading && (
            <div className="msg-row assistant">
              <div className="msg-assistant-card">
                <div className="msg-assistant-header">
                  <img src="/ai-icon.svg" alt="TaskFlow AI" />
                  <span>TaskFlow AI</span>
                </div>
                <div className="thinking-dots" aria-label="Thinking">
                  <span className="thinking-dot" />
                  <span className="thinking-dot" />
                  <span className="thinking-dot" />
                </div>
              </div>
            </div>
          )}

          {error && <div className="error-banner">{error}</div>}
          <div ref={bottomRef} />
        </div>
      </div>

      <div
        className={`composer-dock ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {attachedFile && (
          <div className="composer-attachment-bar">
            <div className="attachment-chip">
              <FileText size={14} />
              <span className="attachment-name">{attachedFile.name}</span>
              <span className="attachment-size">{formatBytes(attachedFile.size)}</span>
              <button
                type="button"
                className="attachment-remove"
                onClick={clearAttachedFile}
                aria-label="Remove attached document"
              >
                <X size={13} />
              </button>
            </div>
            <span className="attachment-note">Will be analyzed in chat &amp; indexed to RAG</span>
          </div>
        )}
        <form className="composer-form" onSubmit={handleSubmit}>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_FILE_TYPES}
            onChange={handleFileChange}
            hidden
          />
          <button
            type="button"
            className="composer-attach-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            title="Upload document (.pdf, .txt, .md, .csv, .json, etc.)"
            aria-label="Upload document"
          >
            <Paperclip size={16} />
          </button>
          <textarea
            ref={textareaRef}
            rows={1}
            className="composer-textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              attachedFile
                ? `Ask about ${attachedFile.name} (or press Send to summarize)...`
                : 'Ask TaskFlow AI or attach a document (.pdf, .txt, .md, .csv, .json)...'
            }
            disabled={loading}
          />
          <button
            className="composer-send-btn"
            type="submit"
            disabled={loading || (!input.trim() && !attachedFile)}
            aria-label="Send message"
          >
            <Send size={14} />
            <span>Send</span>
          </button>
        </form>
        <div className="composer-hint">
          <span>Session: {sessionId.slice(0, 14)}</span>
          <span>Attach or drop a file · Enter to send · Shift + Enter for new line</span>
        </div>
      </div>
    </div>
  );
}
