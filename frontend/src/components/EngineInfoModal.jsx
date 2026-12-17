import React from 'react';
import { Cpu, CheckCircle2, AlertCircle, X, Key, Shield } from 'lucide-react';

export default function EngineInfoModal({ providers, activeEngine, onClose }) {
  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '640px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Cpu size={20} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Enhancement Engines &amp; Configuration</h3>
          </div>
          <button className="btn btn-ghost" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.85rem' }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            PixelClean includes two genuine processing providers. Features are truthfully labeled based on actual capabilities:
          </div>

          {providers && providers.map((provider) => (
            <div
              key={provider.name}
              style={{
                backgroundColor: 'var(--bg-card)',
                border: `1px solid ${provider.available ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                borderRadius: 'var(--radius-md)',
                padding: '14px 16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.92rem' }}>
                  {provider.name}
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: provider.available ? 'var(--accent-faint)' : 'var(--bg-app)',
                    color: provider.available ? 'var(--accent-primary)' : 'var(--text-faint)',
                    border: `1px solid ${provider.available ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                  }}
                >
                  {provider.available ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                  <span>{provider.available ? 'Active & Ready' : 'Unconfigured'}</span>
                </span>
              </div>

              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '8px' }}>
                {provider.description}
              </div>

              {provider.model_version && (
                <div style={{ fontSize: '0.74rem', color: 'var(--text-faint)', marginBottom: '6px' }}>
                  Model version: <code>{provider.model_version}</code>
                </div>
              )}

              {provider.limitations && (
                <div style={{ fontSize: '0.72rem', color: 'var(--text-faint)' }}>
                  <strong>Limitations:</strong>
                  <ul style={{ paddingLeft: '16px', marginTop: '2px' }}>
                    {provider.limitations.map((lim, idx) => (
                      <li key={idx}>{lim}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}

          {/* Configuration Guide for Gemini */}
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)', fontWeight: 600, marginBottom: '4px' }}>
              <Key size={14} color="#38bdf8" />
              <span>Configuring Google Gemini Cloud AI</span>
            </div>
            <p style={{ marginBottom: '6px' }}>
              To enable the Google Gemini AI vision model, add your API key to <code>.env</code> in the project directory:
            </p>
            <pre style={{ backgroundColor: 'var(--bg-app)', padding: '6px 10px', borderRadius: '4px', fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: '#38bdf8' }}>
              GEMINI_API_KEY=your_gemini_api_key_here
            </pre>
          </div>
        </div>

        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
