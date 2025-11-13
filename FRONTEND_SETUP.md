# Frontend Setup Guide

## Architecture Confirmed ✅

- **Backend (Agent Engine)**: RunPod at `82.221.170.234:3000`
- **Frontend (Vite)**: Local dev → GitHub → Vercel
- **Connection**: Frontend calls RunPod API

## Quick Setup

### 1. Create Vite Project (On Your Local Machine)

```bash
# Navigate to your project directory
cd /Users/embrace/Desktop/Leg2

# Create frontend directory
mkdir -p frontend
cd frontend

# Create Vite + React project
npm create vite@latest . -- --template react-ts

# Install dependencies
npm install

# Install axios for API calls
npm install axios

# Optional: Install UI library
npm install @tanstack/react-query  # For better API state management
```

### 2. Create Environment Files

**`.env.local`** (for local development):
```env
VITE_API_BASE=http://82.221.170.234:3000
VITE_API_KEY=your_agent_api_key_here
```

**`.env.production`** (for Vercel):
```env
VITE_API_BASE=http://82.221.170.234:3000
VITE_API_KEY=your_agent_api_key_here
```

Add to `.gitignore`:
```
.env.local
.env.production
```

### 3. Create API Client

**`src/services/api.ts`**:
```typescript
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://82.221.170.234:3000';
const API_KEY = import.meta.env.VITE_API_KEY || '';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
    ...(API_KEY && { 'X-Agent-Auth': API_KEY }),
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error('Authentication failed. Check your API key.');
    }
    return Promise.reject(error);
  }
);

export default api;
```

### 4. Test Locally

```bash
# Start dev server
npm run dev

# Open http://localhost:5173
# Frontend will call RunPod API at http://82.221.170.234:3000
```

### 5. Deploy to Vercel

```bash
# Initialize git (if not already)
git init

# Add files
git add .
git commit -m "Initial frontend commit"

# Push to GitHub
git remote add origin https://github.com/yourusername/agent-engine-frontend.git
git branch -M main
git push -u origin main

# Then on Vercel:
# 1. Go to vercel.com
# 2. "Add New Project"
# 3. Import your GitHub repo
# 4. Add environment variables:
#    - VITE_API_BASE: http://82.221.170.234:3000
#    - VITE_API_KEY: your_agent_api_key
# 5. Deploy
```

## CORS Configuration for RunPod Backend

You'll need to enable CORS on the RunPod backend. Update `cmd/agent/main.go`:

```go
import (
    "github.com/gorilla/handlers"
)

// In main function, after router creation, before routes:
corsMiddleware := handlers.CORS(
    handlers.AllowedOrigins([]string{
        "http://localhost:5173",  // Vite dev server
        "http://localhost:3000",  // Alternative port
        "https://*.vercel.app",   // Vercel preview deployments
        // Add your Vercel production URL here
    }),
    handlers.AllowedMethods([]string{"GET", "POST", "OPTIONS"}),
    handlers.AllowedHeaders([]string{"Content-Type", "X-Agent-Auth"}),
    handlers.AllowCredentials(false),
)

// Wrap router with CORS
http.Handle("/", corsMiddleware(router))
```

## API Endpoints Reference

### Health Check (No Auth)
```typescript
GET /healthz
Response: { status: "healthy", timestamp: "...", agents: 0 }
```

### Agent Management (Auth Required)
```typescript
// Start agent
POST /agent/start
Body: { fixture_id: 491911, player_a: 13019, player_b: 13070 }
Response: { agent_id: "...", status: "running", ... }

// Get all agents
GET /agent/status
Response: [{ id: "...", status: "running", ... }, ...]

// Stop agent
POST /agent/stop/{id}
Response: { message: "Agent stopped", ... }

// Get agent combos
GET /agent/{id}/combos
Response: [{ combo_id: "...", price: 2.5, ... }, ...]
```

### Discovery (Auth Required)
```typescript
POST /agent/discover
Body: { fixture_id: 491911 }
Response: { fixture_id: 491911, agents: [...], count: 476, ... }
```

### Coverage (Auth Required)
```typescript
GET /coverage/{fixture_id}/stats
Response: { all: 1000, tracked: 500, untracked: 500 }

GET /tick/{fixture_id}/{combo_signature}
Response: [{ timestamp: "...", price: 2.5, ... }, ...]
```

## Example React Components

### 1. Health Check Component

**`src/components/HealthCheck.tsx`**:
```typescript
import { useState, useEffect } from 'react';
import api from '../services/api';

export function HealthCheck() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api.get('/healthz')
      .then(res => setHealth(res.data))
      .catch(err => console.error(err));
  }, []);

  return (
    <div>
      <h2>Backend Status</h2>
      {health ? (
        <p>Status: {health.status}</p>
      ) : (
        <p>Checking...</p>
      )}
    </div>
  );
}
```

### 2. Agent Status List

**`src/components/AgentList.tsx`**:
```typescript
import { useState, useEffect } from 'react';
import api from '../services/api';

interface Agent {
  id: string;
  status: string;
  fixture_id: number;
  processed_combos: number;
  successful_combos: number;
}

export function AgentList() {
  const [agents, setAgents] = useState<Agent[]>([]);

  useEffect(() => {
    const fetchAgents = () => {
      api.get('/agent/status')
        .then(res => setAgents(res.data))
        .catch(err => console.error(err));
    };

    fetchAgents();
    const interval = setInterval(fetchAgents, 5000); // Refresh every 5s

    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <h2>Active Agents ({agents.length})</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Status</th>
            <th>Fixture</th>
            <th>Processed</th>
            <th>Successful</th>
          </tr>
        </thead>
        <tbody>
          {agents.map(agent => (
            <tr key={agent.id}>
              <td>{agent.id.slice(0, 20)}...</td>
              <td>{agent.status}</td>
              <td>{agent.fixture_id}</td>
              <td>{agent.processed_combos}</td>
              <td>{agent.successful_combos}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

### 3. Start Agent Form

**`src/components/StartAgent.tsx`**:
```typescript
import { useState } from 'react';
import api from '../services/api';

export function StartAgent() {
  const [fixtureId, setFixtureId] = useState('');
  const [playerA, setPlayerA] = useState('');
  const [playerB, setPlayerB] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await api.post('/agent/start', {
        fixture_id: parseInt(fixtureId),
        player_a: parseInt(playerA),
        player_b: parseInt(playerB),
      });
      alert(`Agent started: ${res.data.agent_id}`);
      // Reset form
      setFixtureId('');
      setPlayerA('');
      setPlayerB('');
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="number"
        placeholder="Fixture ID"
        value={fixtureId}
        onChange={(e) => setFixtureId(e.target.value)}
        required
      />
      <input
        type="number"
        placeholder="Player A ID"
        value={playerA}
        onChange={(e) => setPlayerA(e.target.value)}
        required
      />
      <input
        type="number"
        placeholder="Player B ID"
        value={playerB}
        onChange={(e) => setPlayerB(e.target.value)}
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Starting...' : 'Start Agent'}
      </button>
    </form>
  );
}
```

## Testing Locally

```bash
# Terminal 1: RunPod backend (already running)
# Backend at: http://82.221.170.234:3000

# Terminal 2: Frontend dev server
cd frontend
npm run dev

# Frontend at: http://localhost:5173
# Will call RunPod API automatically
```

## Deploy to Vercel Checklist

- [ ] Frontend code pushed to GitHub
- [ ] Vercel project created and connected to GitHub repo
- [ ] Environment variables added in Vercel:
  - `VITE_API_BASE=http://82.221.170.234:3000`
  - `VITE_API_KEY=your_key`
- [ ] CORS enabled on RunPod backend (add Vercel domain)
- [ ] Deploy successful
- [ ] Test production deployment

## Security Notes

1. **API Key**: Store in Vercel environment variables, never commit
2. **CORS**: Only allow your Vercel domain in production
3. **Rate Limiting**: Backend already has rate limiting (100 req/min)
4. **HTTPS**: Vercel provides HTTPS automatically
5. **RunPod Access**: Consider using RunPod's custom domain or VPN for security

## Next Steps

1. ✅ Confirm architecture (this guide)
2. ⏳ Create Vite frontend project
3. ⏳ Build UI components
4. ⏳ Test locally with RunPod API
5. ⏳ Add CORS to RunPod backend
6. ⏳ Deploy to Vercel
7. ⏳ Update RunPod CORS with Vercel domain

