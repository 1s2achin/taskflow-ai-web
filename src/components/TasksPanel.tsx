import { FormEvent, useEffect, useState } from 'react';
import { RefreshCw, Search, Trash2 } from 'lucide-react';
import { api } from '../api';
import { Task, TaskStatus } from '../types';

export function TasksPanel({ apiUrl }: { apiUrl: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadTasks(filter: TaskStatus | '' = statusFilter) {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listTasks(apiUrl, filter || undefined);
      setTasks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTasks(statusFilter);
  }, [apiUrl, statusFilter]);

  async function handleSemanticSearch(e: FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) {
      await loadTasks(statusFilter);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const results = await api.searchTasksSemantic(apiUrl, searchQuery.trim());
      setTasks(results.map((r) => r.task));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(id: string, status: TaskStatus) {
    await api.updateTaskStatus(apiUrl, id, status);
    await loadTasks(statusFilter);
  }

  async function handleDelete(id: string) {
    await api.deleteTask(apiUrl, id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <div className="panel-scroll">
      <div className="panel-inner">
        {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <h2 style={{ margin: 0 }}>Tasks ({tasks.length})</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as TaskStatus | '')}
              style={{
                padding: '7px 10px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'var(--bg)',
                color: 'var(--text)',
              }}
            >
              <option value="">All statuses</option>
              <option value="todo">todo</option>
              <option value="in_progress">in_progress</option>
              <option value="done">done</option>
              <option value="cancelled">cancelled</option>
            </select>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => void loadTasks(statusFilter)}
              disabled={loading}
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>

        <form
          style={{ display: 'flex', gap: 10, marginBottom: 14 }}
          onSubmit={(e) => void handleSemanticSearch(e)}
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
            placeholder="Semantic task search (e.g. webhook failure)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button className="btn" type="submit" disabled={loading}>
            <Search size={14} /> Search
          </button>
        </form>

        <div style={{ display: 'grid', gap: 10 }}>
          {tasks.length === 0 && !loading && (
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>
              No tasks found in API store. (Note: if USE_IN_MEMORY_DB=true, tasks created via MCP
              chat live in mcp-server memory; switch USE_IN_MEMORY_DB=false with Postgres to share
              tasks across both apps.)
            </div>
          )}

          {tasks.map((task) => (
            <div key={task.id} className="task-item">
              <div>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{task.title}</div>
                {task.description && (
                  <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 6 }}>
                    {task.description}
                  </div>
                )}
                <div>
                  <span className="pill">{task.priority}</span>
                  <span className="pill">{task.status}</span>
                  {task.tags.map((tag) => (
                    <span key={tag} className="pill">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <select
                  value={task.status}
                  onChange={(e) => void handleStatusChange(task.id, e.target.value as TaskStatus)}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text)',
                    fontSize: 12,
                  }}
                >
                  <option value="todo">todo</option>
                  <option value="in_progress">in_progress</option>
                  <option value="done">done</option>
                  <option value="cancelled">cancelled</option>
                </select>
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => void handleDelete(task.id)}
                  title="Delete task"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}

