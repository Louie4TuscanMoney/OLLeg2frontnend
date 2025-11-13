import { useState } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import api from './services/api';
import { Agent, Combo, TickEntry, HealthResponse } from './types';
import './App.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchInterval: 5000, // Refresh every 5 seconds
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Dashboard />
    </QueryClientProvider>
  );
}

function Dashboard() {
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedCombo, setSelectedCombo] = useState<string | null>(null);

  // Health check
  const { data: health } = useQuery<HealthResponse>({
    queryKey: ['health'],
    queryFn: async () => {
      const res = await api.get('/healthz');
      return res.data;
    }
  });

  // Agents list
  const { data: agents = [], isLoading: agentsLoading } = useQuery<Agent[]>({
    queryKey: ['agents'],
    queryFn: async () => {
      const res = await api.get('/agent/status');
      return res.data;
    }
  });

  return (
    <div className="app">
      <header className="header">
        <h1>🎯 Agent Engine Dashboard</h1>
        <div className="health-status">
          <span className={`status-badge ${health?.status === 'healthy' ? 'healthy' : 'unhealthy'}`}>
            {health?.status === 'healthy' ? '🟢' : '🔴'} {health?.status || 'Checking...'}
          </span>
          <span className="agent-count">Active Agents: {health?.agents || 0}</span>
        </div>
      </header>

      <main className="main-content">
        <div className="agents-panel">
          <h2>Active Agents ({agents.length})</h2>
          {agentsLoading ? (
            <div className="loading">Loading agents...</div>
          ) : agents.length === 0 ? (
            <div className="empty-state">No agents running. Create agents to start processing.</div>
          ) : (
            <div className="agents-list">
              {agents.map((agent) => (
                  <AgentCard
                  key={agent.id}
                  agent={agent}
                  isSelected={selectedAgentId === agent.id}
                  onSelect={() => setSelectedAgentId(agent.id)}
                />
              ))}
            </div>
          )}
        </div>

        {selectedAgentId && (
          <div className="combos-panel">
            <h2>Combos for Agent: {selectedAgentId.slice(0, 20)}...</h2>
            <AgentCombos
              agentId={selectedAgentId}
              selectedCombo={selectedCombo}
              onSelectCombo={setSelectedCombo}
            />
          </div>
        )}

        {selectedCombo && selectedAgentId && (
          <div className="ticks-panel">
            <h2>Tick Data: {selectedCombo}</h2>
            <TickHistory agentId={selectedAgentId} comboSignature={selectedCombo} />
          </div>
        )}
      </main>
    </div>
  );
}

function AgentCard({ agent, isSelected, onSelect }: { agent: Agent; isSelected: boolean; onSelect: () => void }) {
  return (
    <div className={`agent-card ${isSelected ? 'selected' : ''}`} onClick={onSelect}>
      <div className="agent-header">
        <span className="agent-id">{agent.id.slice(0, 30)}...</span>
        <span className={`status-badge ${agent.status}`}>{agent.status}</span>
      </div>
      <div className="agent-details">
        <div>Fixture: {agent.fixture_id}</div>
        <div>Players: {agent.player_a_id} × {agent.player_b_id}</div>
        <div className="stats">
          <span>Processed: {agent.processed_combos || 0}</span>
          <span>Success: {agent.successful_combos || 0}</span>
          <span>Failed: {agent.failed_combos || 0}</span>
        </div>
      </div>
    </div>
  );
}

function AgentCombos({
  agentId,
  selectedCombo,
  onSelectCombo,
}: {
  agentId: string;
  selectedCombo: string | null;
  onSelectCombo: (combo: string) => void;
}) {
  const { data: combos = [], isLoading } = useQuery<Combo[]>({
    queryKey: ['combos', agentId],
    queryFn: async () => {
      const res = await api.get(`/agent/${agentId}/combos`);
      return res.data;
    },
    enabled: !!agentId,
    refetchInterval: 5000,
  });

  if (isLoading) {
    return <div className="loading">Loading combos...</div>;
  }

  if (combos.length === 0) {
    return <div className="empty-state">No combos yet. Agent is still processing...</div>;
  }

  return (
    <div className="combos-list">
      {combos.map((combo, idx) => (
        <div
          key={combo.combo_signature || combo.combo_id || idx}
          className={`combo-card ${selectedCombo === combo.combo_signature ? 'selected' : ''}`}
          onClick={() => combo.combo_signature && onSelectCombo(combo.combo_signature)}
        >
          <div className="combo-header">
            <span className="combo-signature">
              {combo.combo_signature?.slice(0, 50) || combo.combo_id || `Combo ${idx + 1}`}
            </span>
            {combo.price && (
              <span className="price-badge">${combo.price.toFixed(2)}</span>
            )}
          </div>
          <div className="combo-details">
            {combo.player_a_name && <div>Player A: {combo.player_a_name}</div>}
            {combo.player_b_name && <div>Player B: {combo.player_b_name}</div>}
            {combo.american_odds && <div>American: {combo.american_odds > 0 ? '+' : ''}{combo.american_odds}</div>}
            {combo.decimal_odds && <div>Decimal: {combo.decimal_odds.toFixed(2)}</div>}
            {combo.timestamp && <div className="timestamp">{new Date(combo.timestamp).toLocaleString()}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

function TickHistory({ agentId, comboSignature }: { agentId: string; comboSignature: string }) {
  // Get fixture ID from agent - try to extract from agentId or fetch agent details
  const { data: agent } = useQuery<Agent>({
    queryKey: ['agent', agentId],
    queryFn: async () => {
      // Try to get fixture_id from the agent
      const res = await api.get('/agent/status');
      const agents = res.data as Agent[];
      return agents.find(a => a.id === agentId) || agents[0];
    },
    enabled: !!agentId,
  });

  const fixtureId = agent?.fixture_id?.toString() || '';

  const { data: tickData, isLoading } = useQuery<{ ticks: TickEntry[]; count: number }>({
    queryKey: ['ticks', fixtureId, comboSignature],
    queryFn: async () => {
      const res = await api.get(`/tick/${fixtureId}/${encodeURIComponent(comboSignature)}`);
      return res.data;
    },
    enabled: !!fixtureId && !!comboSignature,
    refetchInterval: 5000,
  });

  if (isLoading) {
    return <div className="loading">Loading tick history...</div>;
  }

  if (!tickData || tickData.ticks.length === 0) {
    return <div className="empty-state">No tick data yet.</div>;
  }

  return (
    <div className="ticks-list">
      <div className="ticks-header">
        <span>Total Ticks: {tickData.count}</span>
      </div>
      <table className="ticks-table">
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>Price</th>
            <th>American</th>
            <th>Decimal</th>
            <th>Implied Prob</th>
            <th>Price Change</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {tickData.ticks.slice().reverse().map((tick, idx) => (
            <tr key={idx}>
              <td>{new Date(tick.timestamp).toLocaleString()}</td>
              <td>${tick.price.toFixed(2)}</td>
              <td>{tick.american_odds ? (tick.american_odds > 0 ? '+' : '') + tick.american_odds : '-'}</td>
              <td>{tick.decimal_odds ? tick.decimal_odds.toFixed(2) : '-'}</td>
              <td>{tick.implied_probability ? (tick.implied_probability * 100).toFixed(2) + '%' : '-'}</td>
              <td className={tick.price_change && tick.price_change > 0 ? 'positive' : tick.price_change && tick.price_change < 0 ? 'negative' : ''}>
                {tick.price_change ? (tick.price_change > 0 ? '+' : '') + tick.price_change.toFixed(2) : '-'}
              </td>
              <td>{tick.status || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;

