import React, { useState } from 'react';
import { Sparkles, X, Key, Check, RefreshCw, ExternalLink } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { getGeminiApiKey, saveGeminiApiKey } from '../services/geminiService';
import { useToast } from './Toast';

interface AISettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AISettingsModal: React.FC<AISettingsModalProps> = ({ isOpen, onClose }) => {
  const toast = useToast();
  const [apiKey, setApiKey] = useState(getGeminiApiKey());
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'idle' | 'success' | 'error'>('idle');

  if (!isOpen) return null;

  const handleSave = () => {
    saveGeminiApiKey(apiKey.trim());
    toast.success('Gemini AI API Key saved successfully!', 'Settings Updated');
    onClose();
  };

  const handleTest = async () => {
    if (!apiKey.trim()) {
      toast.error('Please enter an API key first');
      return;
    }
    setIsTesting(true);
    setTestResult('idle');
    try {
      const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
      let response: any = null;
      let usedModel = 'gemini-3.5-flash-lite';

      try {
        response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: 'Ping'
        });
      } catch {
        usedModel = 'gemini-3.7-flash';
        response = await ai.models.generateContent({
          model: 'gemini-3.7-flash',
          contents: 'Ping',
          config: {
            thinkingConfig: { thinkingBudget: 1024 }
          }
        });
      }

      if (response && response.text) {
        setTestResult('success');
        toast.success(`Connected successfully to ${usedModel}! ⚡`, 'API Verified');
      } else {
        setTestResult('error');
        toast.error('Failed to receive response from Gemini');
      }
    } catch (err: any) {
      console.error('API Key test failed:', err);
      setTestResult('error');
      toast.error(err.message || 'API Key validation failed');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '520px', width: '90%' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="brand-icon-wrapper" style={{ width: '32px', height: '32px' }}>
              <Sparkles size={18} color="#ffffff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem' }}>Google Gemini AI Settings</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Power your itineraries with Gemini 2.5 Flash
              </p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '1.5rem 1.75rem 1.85rem' }}>
          <div style={{ marginBottom: '1.35rem' }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.85rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '0.5rem'
              }}
            >
              Gemini API Key
            </label>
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
                placeholder="AQ... or AIzaSy..."
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setTestResult('idle');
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
              Stored locally on your device. Never shared with any third party.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.65rem',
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
                  background: testResult === 'success' || (apiKey && testResult !== 'error') ? 'var(--accent-emerald)' : 'var(--accent-gold)'
                }}
              />
              <span style={{ color: 'var(--text-secondary)' }}>
                {testResult === 'success'
                  ? 'Connection Verified'
                  : apiKey
                  ? 'Key Configured'
                  : 'Key Not Set (Using Curated Fallback)'}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleTest}
              disabled={isTesting || !apiKey.trim()}
              style={{ fontSize: '0.76rem', padding: '0.3rem 0.75rem' }}
            >
              {isTesting ? (
                <>
                  <RefreshCw size={12} className="spin" /> Testing...
                </>
              ) : testResult === 'success' ? (
                <>
                  <Check size={12} color="var(--accent-emerald)" /> Verified
                </>
              ) : (
                'Test Key'
              )}
            </button>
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
              Save Key
            </button>
          </div>

          <div
            style={{
              marginTop: '1.4rem',
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: '1rem',
              textAlign: 'center'
            }}
          >
            <a
              href="https://aistudio.google.com/app/apikey"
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
              <span>Get a free API Key on Google AI Studio</span>
              <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
