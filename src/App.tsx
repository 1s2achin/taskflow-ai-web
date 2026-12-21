import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Server,
  Sun,
} from 'lucide-react';
import { ChatPanel } from './components/ChatPanel';
import { KnowledgePanel } from './components/KnowledgePanel';
import { StarfieldBackground, ThemeMode } from './components/StarfieldBackground';
import { TasksPanel } from './components/TasksPanel';

type Tab = 'chat' | 'knowledge' | 'tasks';

interface ChatSessionItem {
  id: string;
  title: string;
}

const SESSION_KEY = 'taskflow_session_id';
const SESSIONS_LIST_KEY = 'taskflow_sessions';
const THEME_KEY = 'taskflow_theme';

function loadTheme(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === 'light' ? 'light' : 'dark';
}

const TAB_META: Record<Tab, { title: string; badge: string }> = {
  chat: { title: 'Chat Agent', badge: 'MCP + RAG' },
  knowledge: { title: 'Knowledge Base', badge: 'Vector Store' },
  tasks: { title: 'Task Board', badge: 'MCP Synced' },
};

function loadSessions(activeId: string): ChatSessionItem[] {
  try {
    const raw = localStorage.getItem(SESSIONS_LIST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChatSessionItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (!parsed.some((s) => s.id === activeId)) {
          return [{ id: activeId, title: 'New session' }, ...parsed];
        }
        return parsed;
      }
    }
  } catch {
    // ignore malformed storage
  }
  return [{ id: activeId, title: 'New session' }];
}

function getOrCreateSessionId(): string {
  const existing = localStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const created = `web-${crypto.randomUUID().slice(0, 8)}`;
  localStorage.setItem(SESSION_KEY, created);
  return created;
}

export function App() {
  const [tab, setTab] = useState<Tab>('chat');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [apiUrl, setApiUrl] = useState(
    () => import.meta.env.VITE_API_URL ?? 'http://localhost:3002',
  );
  const [sessionId, setSessionId] = useState<string>(() => getOrCreateSessionId());
  const [sessions, setSessions] = useState<ChatSessionItem[]>(() => loadSessions(sessionId));

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function persistSessions(next: ChatSessionItem[]) {
    setSessions(next);
    localStorage.setItem(SESSIONS_LIST_KEY, JSON.stringify(next.slice(0, 20)));
  }

  function handleNewSession() {
    const nextId = `web-${crypto.randomUUID().slice(0, 8)}`;
    localStorage.setItem(SESSION_KEY, nextId);
    setSessionId(nextId);
    setTab('chat');
    persistSessions([{ id: nextId, title: 'New session' }, ...sessions]);
  }

  function handleSelectSession(id: string) {
    localStorage.setItem(SESSION_KEY, id);
    setSessionId(id);
    setTab('chat');
  }

  function handleFirstPrompt(prompt: string) {
    const snippet = prompt.trim().slice(0, 32) + (prompt.trim().length > 32 ? '…' : '');
    const updated = sessions.map((s) =>
      s.id === sessionId && (s.title === 'New session' || s.title === 'New chat')
        ? { ...s, title: snippet }
        : s,
    );
    persistSessions(updated);
  }

  const currentTab = TAB_META[tab];

  return (
    <>
      <StarfieldBackground theme={theme} />
      <div className="tf-shell">
      <aside className={`tf-sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <img src="/ai-icon.svg" alt="TaskFlow AI" width={24} height={24} />
            <span>TaskFlow AI</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSidebarOpen(false)}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={17} />
          </button>
        </div>

        <button type="button" className="sidebar-new-btn" onClick={handleNewSession}>
          <Plus size={15} />
          <span>New Session</span>
        </button>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav">
          <button
            type="button"
            className={`sidebar-item ${tab === 'chat' ? 'active' : ''}`}
            onClick={() => setTab('chat')}
          >
            <MessageSquare size={15} />
            <span>Chat Agent</span>
          </button>
          <button
            type="button"
            className={`sidebar-item ${tab === 'knowledge' ? 'active' : ''}`}
            onClick={() => setTab('knowledge')}
          >
            <BookOpen size={15} />
            <span>Knowledge Base</span>
          </button>
          <button
            type="button"
            className={`sidebar-item ${tab === 'tasks' ? 'active' : ''}`}
            onClick={() => setTab('tasks')}
          >
            <CheckSquare size={15} />
            <span>Task Board</span>
          </button>
        </nav>

        <div className="sidebar-section-label">Recent Sessions</div>
        <div className="sidebar-sessions">
          {sessions.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`session-item ${tab === 'chat' && s.id === sessionId ? 'active' : ''}`}
              onClick={() => handleSelectSession(s.id)}
              title={s.title}
            >
              <span className="session-dot" />
              <span className="session-title">{s.title}</span>
            </button>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="api-box-label">
            <Server size={12} />
            <span>API Gateway</span>
          </div>
          <input
            className="api-box-input"
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
            aria-label="Backend API URL"
          />
        </div>
      </aside>

      <div className="tf-main">
        <header className="tf-topbar">
          <div className="topbar-left">
            {!sidebarOpen && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSidebarOpen(true)}
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <PanelLeftOpen size={17} />
              </button>
            )}
            <div className="topbar-title">
              <span>{currentTab.title}</span>
              <span className="topbar-badge">{currentTab.badge}</span>
            </div>
          </div>

          <div className="topbar-actions">
            {tab === 'chat' && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleNewSession}
                style={{ padding: '6px 12px', fontSize: 12 }}
              >
                <Plus size={14} /> New Session
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>

        <main className="tf-content">
          {tab === 'chat' && (
            <ChatPanel
              apiUrl={apiUrl}
              sessionId={sessionId}
              onFirstPrompt={handleFirstPrompt}
            />
          )}
          {tab === 'knowledge' && <KnowledgePanel apiUrl={apiUrl} />}
          {tab === 'tasks' && <TasksPanel apiUrl={apiUrl} />}
        </main>
      </div>
    </div>
    </>
  );
}
