import {
  ChatHistoryMessage,
  ChatResponse,
  KnowledgeSearchHit,
  Task,
  TaskStatus,
} from './types';

async function request<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  const url = `${baseUrl.replace(/\/+$/, '')}${path}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

async function requestFormData<T>(baseUrl: string, path: string, formData: FormData): Promise<T> {
  const url = `${baseUrl.replace(/\/+$/, '')}${path}`;
  const res = await fetch(url, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  sendChat(baseUrl: string, sessionId: string, message: string): Promise<ChatResponse> {
    return request<ChatResponse>(baseUrl, '/chat', {
      method: 'POST',
      body: JSON.stringify({ sessionId, message }),
    });
  },

  sendChatWithDocument(
    baseUrl: string,
    sessionId: string,
    message: string,
    file: File,
    ingestToKnowledge = true,
  ): Promise<ChatResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('sessionId', sessionId);
    if (message.trim()) {
      formData.append('message', message.trim());
    }
    formData.append('ingestToKnowledge', String(ingestToKnowledge));
    return requestFormData<ChatResponse>(baseUrl, '/chat/upload', formData);
  },

  getChatHistory(baseUrl: string, sessionId: string): Promise<ChatHistoryMessage[]> {
    return request<ChatHistoryMessage[]>(
      baseUrl,
      `/chat/${encodeURIComponent(sessionId)}/history`,
    );
  },

  clearChatSession(baseUrl: string, sessionId: string): Promise<{ cleared: boolean }> {
    return request<{ cleared: boolean }>(
      baseUrl,
      `/chat/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
    );
  },

  ingestKnowledge(
    baseUrl: string,
    payload: { documentId?: string; title: string; content: string },
  ): Promise<{ documentId: string; title: string; chunksStored: number }> {
    return request(baseUrl, '/knowledge/ingest', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  uploadKnowledgeFile(
    baseUrl: string,
    file: File,
    options?: { documentId?: string; title?: string },
  ): Promise<{
    documentId: string;
    title: string;
    chunksStored: number;
    filename: string;
    sizeBytes: number;
  }> {
    const formData = new FormData();
    formData.append('file', file);
    if (options?.documentId?.trim()) {
      formData.append('documentId', options.documentId.trim());
    }
    if (options?.title?.trim()) {
      formData.append('title', options.title.trim());
    }
    return requestFormData(baseUrl, '/knowledge/upload', formData);
  },

  searchKnowledge(baseUrl: string, query: string): Promise<KnowledgeSearchHit[]> {
    return request(baseUrl, `/knowledge/search?q=${encodeURIComponent(query)}`);
  },

  listTasks(baseUrl: string, status?: TaskStatus): Promise<Task[]> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return request<Task[]>(baseUrl, `/tasks${qs}`);
  },

  searchTasksSemantic(
    baseUrl: string,
    query: string,
  ): Promise<Array<{ task: Task; similarity: number }>> {
    return request(baseUrl, `/tasks/search?q=${encodeURIComponent(query)}`);
  },

  updateTaskStatus(baseUrl: string, id: string, status: TaskStatus): Promise<Task> {
    return request<Task>(baseUrl, `/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteTask(baseUrl: string, id: string): Promise<{ id: string; deleted: boolean }> {
    return request(baseUrl, `/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

