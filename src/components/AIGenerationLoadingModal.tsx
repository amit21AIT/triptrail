import React, { useEffect, useRef } from 'react';
import { Sparkles, X } from 'lucide-react';
import { formatCurrency } from '../types/trip';
import { CastleBuilder } from './CastleBuilder';
import './ai-generation.css';

interface AIGenerationLoadingModalProps {
  isOpen: boolean; destination: string; daysCount: number; partyType: string;
  budget?: number; currency?: string; specialInstructions?: string; onCancel?: () => void;
}

export const AIGenerationLoadingModal: React.FC<AIGenerationLoadingModalProps> = ({
  isOpen, destination, daysCount, partyType, budget = 75000, currency = 'INR', specialInstructions, onCancel,
}) => {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => previous?.focus();
  }, [isOpen]);
  if (!isOpen) return null;
  return <div className="blueprint-loading-backdrop">
    <div className="blueprint-loading-card" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="blueprint-loading-title" onKeyDown={(event) => {
      if (event.key === 'Escape') onCancel?.();
      if (event.key !== 'Tab') return;
      const buttons = panel.current?.querySelectorAll<HTMLButtonElement>('button');
      if (!buttons?.length) { event.preventDefault(); return; }
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { event.preventDefault(); first.focus(); }
    }}>
      {onCancel && <button type="button" className="blueprint-loading-close" aria-label="Cancel generation" onClick={onCancel}><X size={17} /></button>}
      <div className="blueprint-loading-eyebrow"><Sparkles size={12} /> A little imagination. A grand adventure.</div>
      <CastleBuilder />
      <h2 id="blueprint-loading-title">Building your <span>{destination}</span> escape</h2>
      <div className="blueprint-loading-specs"><strong>{daysCount} days</strong><i /><span>{partyType}</span><i /><strong>{formatCurrency(budget, currency)}</strong></div>
      <p className="blueprint-loading-description">Good adventures come together, one detail at a time.<br />Your AI trip blueprint is taking shape.</p>
      {specialInstructions?.trim() && <p className="blueprint-loading-request"><Sparkles size={13} /><span>Keeping in mind: {specialInstructions.trim()}</span></p>}
      <div className="blueprint-loading-status" role="status"><span className="blueprint-loading-dots" aria-hidden="true"><i /><i /><i /></span> Creating your blueprint</div>
      <small className="blueprint-loading-note">This can take a few minutes. Leave this window open.</small>
      {onCancel && <button type="button" className="blueprint-loading-cancel" onClick={onCancel}>Cancel generation</button>}
    </div>
  </div>;
};
