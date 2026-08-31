import React, { useState } from 'react';
import { X, Key, Check, RefreshCw, ExternalLink, Zap, ShieldCheck } from 'lucide-react';
import { getGroqApiKey, saveGroqApiKey } from '../services/geminiService';
import { useToast } from './Toast';

interface AISettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AISettingsModal: React.FC<AISettingsModalProps> = ({ isOpen, onClose }) => {
  const toast = useToast();

  const [groqKey, setGroqKey] = useState(getGroqApiKey());
  const [isTestingGroq, setIsTestingGroq] = useState(false);
  const [groqTestResult, setGroqTestResult] = useState<'idle' | 'success' | 'error'>('idle');

  if (!isOpen) return null;

  const handleSave = () => {
    saveGroqApiKey(groqKey.trim());
    toast.success('Groq API Key saved successfully!', 'Settings Updated');
    onClose();
  };

  const handleTestGroq = async () => {
    if (!groqKey.trim()) {
      toast.error('Please enter a Groq API key first');
      return;
    }
    setIsTestingGroq(true);
    setGroqTestResult('idle');
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqKey.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'qwen/qwen3.8-27b',
          messages: [{ role: 'user', content: 'Ping' }],
          max_tokens: 10
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson?.error?.message || `HTTP ${response.status}`);
      }

      setGroqTestResult('success');
      toast.success('Connected to Groq LPU in sub-second speed! ⚡', 'Groq Verified');
    } catch (err: any) {
      console.error('Groq test failed:', err);
      setGroqTestResult('error');
      toast.error(err.message || 'Groq API Key validation failed');
    } finally {
      setIsTestingGroq(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '520px', width: '92%' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="brand-icon-wrapper" style={{ width: '32px', height: '32px', background: 'linear-gradient(135deg, #f59e0b, #ff6b4a)' }}>
              <Zap size={18} color="#ffffff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem' }}>AI Itinerary Engine (Groq)</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Ultra-fast LPU inference powered by Groq Cloud
              </p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '1.5rem 1.75rem 1.85rem' }}>
          <div style={{ marginBottom: '1.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <label
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)'
                }}
              >
                Groq API Key (Free)
              </label>
              <span style={{ fontSize: '0.72rem', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', padding: '0.15rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                ⚡ Ultra-Fast LPU
              </span>
            </div>

            <div style={{ position: 'relative' }}>
              <input
                type="password"
                className="input"
                style={{
                  width: '100%',
                  paddingRight: '2.5rem',
                  fontFamily: 'monospace',
                  fontSize: '0.88rem'
                }}
                placeholder="gsk_..."
                value={groqKey}
                onChange={(e) => {
                  setGroqKey(e.target.value);
                  setGroqTestResult('idle');
                }}
              />
              <Key
                size={16}
                color="var(--text-muted)"
                style={{
                  position: 'absolute',
                  right: '0.9rem',
                  top: '50%',
                  transform: 'translateY(-50%)'
                }}
              />
            </div>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.45rem' }}>
              Generates rich, multi-day itineraries in ~2–4 seconds with real places & accurate GPS coordinates.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.4rem',
              padding: '0.75rem 1rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.8rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: groqTestResult === 'success' || (groqKey && groqTestResult !== 'error') ? 'var(--accent-emerald)' : 'var(--accent-gold)'
                }}
              />
              <span style={{ color: 'var(--text-secondary)' }}>
                {groqTestResult === 'success'
                  ? 'Groq Verified ⚡'
                  : groqKey
                  ? 'Key Configured'
                  : 'Key Not Set'}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleTestGroq}
              disabled={isTestingGroq || !groqKey.trim()}
              style={{ fontSize: '0.76rem', padding: '0.3rem 0.75rem' }}
            >
              {isTestingGroq ? (
                <>
                  <RefreshCw size={12} className="spin" /> Testing...
                </>
              ) : groqTestResult === 'success' ? (
                <>
                  <Check size={12} color="var(--accent-emerald)" /> Verified
                </>
              ) : (
                'Test Groq Key'
              )}
            </button>
          </div>

          {/* Model info card */}
          <div
            style={{
              background: 'rgba(255, 107, 74, 0.05)',
              border: '1px solid rgba(255, 107, 74, 0.15)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem 1rem',
              marginBottom: '1.4rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
              <ShieldCheck size={15} color="var(--accent-sunset)" />
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Configured Engine Models
              </span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4, margin: 0 }}>
              Primary: <strong>openai/gpt-oss-120b</strong> (120B reasoning model) with instant automatic failover to <strong>qwen/qwen3.8-27b</strong>.
            </p>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: '1rem',
              textAlign: 'center',
              marginBottom: '1.25rem'
            }}
          >
            <a
              href="https://console.groq.com/keys"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: '0.76rem',
                color: 'var(--accent-sunset-light)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                textDecoration: 'none'
              }}
            >
              <span>Get a free Groq API key (console.groq.com)</span>
              <ExternalLink size={11} />
            </a>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              style={{ padding: '0.55rem 1.4rem', fontWeight: 700 }}
            >
              Save Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
