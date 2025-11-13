export interface Agent {
  id: string;
  status: 'running' | 'stopped' | 'paused';
  fixture_id: number;
  player_a_id: number;
  player_b_id: number;
  processed_combos?: number;
  successful_combos?: number;
  failed_combos?: number;
  status2_combos?: number;
  cycle_number?: number;
  started_at?: string;
}

export interface Combo {
  combo_id?: string;
  combo_signature?: string;
  player_a_name?: string;
  player_b_name?: string;
  market_a?: string;
  market_b?: string;
  selection_a?: string;
  selection_b?: string;
  price?: number;
  american_odds?: number;
  decimal_odds?: number;
  implied_probability?: number;
  timestamp?: string;
  status?: string;
}

export interface TickEntry {
  timestamp: string;
  price: number;
  american_odds?: number;
  decimal_odds?: number;
  implied_probability?: number;
  price_change?: number;
  volume?: number;
  status?: string;
  cycle_number?: number;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
  agents: number;
}

