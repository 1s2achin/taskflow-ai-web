export interface ToolCallTrace {
  name: string;
  args: Record<string, unknown>;
  result: unknown;
}

export interface RagCitation {
  documentId: string;
  title: string;
  chunkIndex: number;
  similarity: number;
  excerpt: string;
}

export interface UploadedDocumentSummary {
  documentId: string;
  title: string;
  chunksStored: number;
}

export interface ChatResponse {
  sessionId: string;
  reply: string;
  citations: RagCitation[];
  toolTraces: ToolCallTrace[];
  uploadedDocument?: UploadedDocumentSummary;
}

export interface ChatHistoryMessage {
  id?: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  toolCalls?: ToolCallTrace[];
  citations?: RagCitation[];
  createdAt?: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeSearchHit {
  chunk: {
    id: string;
    documentId: string;
    title: string;
    chunkIndex: number;
    content: string;
  };
  similarity: number;
}

