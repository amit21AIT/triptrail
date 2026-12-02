export interface AIGenerationLogEntry {
  id: string;
  timestamp: string;
  localTime: string;
  destination: string;
  daysCount: number;
  startDate?: string;
  endDate?: string;
  partyType: string;
  vibes: string[];
  budget: number;
  specialInstructions?: string;
  durationMs: number;
  durationSeconds: string;
  status: 'success' | 'fallback' | 'error';
  model: string;
  blueprintTitles?: string[];
  errorMessage?: string;
}

const STORAGE_KEY = 'triptrail_ai_generation_logs';
const MAX_LOGS = 100;

export function getAIGenerationLogs(): AIGenerationLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to parse AI generation logs from storage:', err);
    return [];
  }
}

export function logAIGenerationRun(entry: Omit<AIGenerationLogEntry, 'id' | 'timestamp' | 'localTime' | 'durationSeconds'>): AIGenerationLogEntry {
  const now = new Date();
  const fullEntry: AIGenerationLogEntry = {
    ...entry,
    id: `ai_log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    timestamp: now.toISOString(),
    localTime: now.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'medium'
    }),
    durationSeconds: `${(entry.durationMs / 1000).toFixed(2)}s`
  };

  if (!import.meta.env.DEV) return fullEntry;

  try {
    const existing = getAIGenerationLogs();
    const updated = [fullEntry, ...existing].slice(0, MAX_LOGS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save AI log entry:', err);
  }

  // Pretty Console Log for Developers & Operators
  const badgeStyle = fullEntry.status === 'success'
    ? 'background: #059669; color: white; padding: 2px 8px; border-radius: 4px; font-weight: bold;'
    : 'background: #d97706; color: white; padding: 2px 8px; border-radius: 4px; font-weight: bold;';

  console.groupCollapsed(`%c AI Generation: ${fullEntry.destination} (%c${fullEntry.durationSeconds}%c) `, 'background: #ff6b4a; color: white; font-weight: bold; padding: 2px 6px; border-radius: 3px;', badgeStyle, '');
  console.log('Timestamp:', fullEntry.localTime);
  console.log('Destination:', fullEntry.destination);
  if (fullEntry.startDate) {
    console.log('Trip Dates:', `${fullEntry.startDate} to ${fullEntry.endDate || fullEntry.startDate} (${fullEntry.daysCount} Days)`);
  }
  console.log('Duration / Party / Budget:', `${fullEntry.daysCount} Days • ${fullEntry.partyType} • ₹${fullEntry.budget.toLocaleString('en-IN')}`);
  console.log('Vibes:', fullEntry.vibes);
  if (fullEntry.specialInstructions) {
    console.log('Special Instructions:', fullEntry.specialInstructions);
  }
  console.log('Status:', fullEntry.status);
  console.log('Model:', fullEntry.model);
  if (fullEntry.blueprintTitles && fullEntry.blueprintTitles.length > 0) {
    console.log('Generated Blueprints:', fullEntry.blueprintTitles);
  }
  if (fullEntry.errorMessage) {
    console.error('Error Details:', fullEntry.errorMessage);
  }
  console.log('All Logs in Storage: window.__getAILogs()');
  console.groupEnd();

  return fullEntry;
}

export function clearAIGenerationLogs(): void {
  localStorage.removeItem(STORAGE_KEY);
  console.info('[TripTrail AI] AI generation logs cleared.');
}

// Global browser dev helpers
if (import.meta.env.DEV && typeof window !== 'undefined') {
  (window as any).__getAILogs = getAIGenerationLogs;
  (window as any).__clearAILogs = clearAIGenerationLogs;
  (window as any).__exportAILogs = () => {
    const logs = getAIGenerationLogs();
    console.log(JSON.stringify(logs, null, 2));
    return logs;
  };
}
