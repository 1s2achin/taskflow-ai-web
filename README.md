# TaskFlow AI — MCP + RAG Workspace

React + TypeScript + Vite frontend workspace for the **TaskFlow AI** NestJS MCP + RAG backend.

## Features

- **Chat Agent (`MCP + RAG`)**: Multi-turn chat (`POST /chat`) with Markdown rendering (`react-markdown`), expandable **MCP Tool Traces**, and **RAG Citations** (`[Source N]`).
- **Knowledge Base (`Vector Store`)**: Ingest SOPs/documents (`POST /knowledge/ingest`) and test live vector similarity search (`GET /knowledge/search`).
- **Task Board (`MCP Synced`)**: View, filter, semantically search (`GET /tasks/search`), update, and delete tasks.
- **Session Management**: Collapsible sidebar with `localStorage`-persisted chat sessions and quick session switching.
- **Live API Gateway Config**: Switch the backend URL directly from the sidebar (`API Gateway` input, defaulting to `VITE_API_URL` or `http://localhost:3002`).
- **Dark / Light Theme**: Persistent theme toggle with an animated `StarfieldBackground`.

## Tech Stack

- **Framework:** React 19 + TypeScript 5.7
- **Build Tool:** Vite 6
- **UI & Markdown:** `lucide-react`, `react-markdown`

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and adjust `VITE_API_URL` if needed (default: `http://localhost:3002`):
   ```bash
   cp .env.example .env
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

   Make sure your NestJS backend (`apps/mcp-server` and `apps/api`) is running.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build for production |
| `npm run preview` | Preview the production build locally |

## Project Structure

```text
src/
├── components/
│   ├── ChatPanel.tsx            # Multi-turn chat, MCP tool traces & RAG citations
│   ├── KnowledgePanel.tsx       # Document ingestion & vector similarity search
│   ├── StarfieldBackground.tsx  # Theme-aware animated background
│   └── TasksPanel.tsx           # Task board & semantic task search
├── api.ts                       # Backend API client
├── App.tsx                      # Workspace shell, sidebar, sessions & theme state
├── main.tsx                     # App entry point
├── styles.css                   # Global styles & theme variables
└── types.ts                     # Shared TypeScript interfaces
```

