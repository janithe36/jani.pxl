import React from 'react';
import { ShieldCheck, Lock, Trash2, Clock, X, AlertTriangle } from 'lucide-react';

export default function PrivacyModal({ onClose }) {
  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '580px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={20} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Privacy &amp; Data Protection</h3>
          </div>
          <button className="btn btn-ghost" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {/* Storage & Isolation */}
          <div style={{ backgroundColor: 'var(--bg-card)', padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)', fontWeight: 600, marginBottom: '4px' }}>
              <Lock size={15} color="var(--accent-primary)" />
              <span>Strict Session Isolation</span>
            </div>
            <p>
              Your uploads are stored under randomized cryptographic keys and bound to an unguessable high-entropy session token.
              Other visitors or sessions cannot access, view, or modify your photographs (enforced with HTTP 403 Forbidden).
            </p>
          </div>

          {/* Retention & Deletion */}
          <div style={{ backgroundColor: 'var(--bg-card)', padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)', fontWeight: 600, marginBottom: '4px' }}>
              <Clock size={15} color="#38bdf8" />
              <span>Automatic 24-Hour Retention Policy</span>
            </div>
            <p>
              Uploaded assets, enhancement intermediates, and exported images are automatically expired and permanently purged from server storage after 24 hours.
              You can also delete your image and all derivatives immediately at any time by clicking <strong>Delete Data</strong> in the top header.
            </p>
          </div>

          {/* Processing Disclosures */}
          <div style={{ backgroundColor: 'var(--bg-card)', padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)', fontWeight: 600, marginBottom: '4px' }}>
              <ShieldCheck size={15} color="#f59e0b" />
              <span>Processing Disclosure &amp; AI Engines</span>
            </div>
            <p style={{ marginBottom: '6px' }}>
              • <strong>PixelClean Neural CV &amp; Color Engine:</strong> Runs entirely within the local server instance using pure computer vision and color science. No image bytes leave the server.
            </p>
            <p>
              • <strong>Google Gemini Cloud AI:</strong> When configured and selected, photographs are transmitted securely over TLS to Google Cloud for multimodal inference.
            </p>
          </div>

          {/* Metadata Cleaning Limitations */}
          <div style={{ fontSize: '0.78rem', color: 'var(--text-faint)', borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
            <strong>Cleaning Scope &amp; Limitations:</strong> Metadata cleaning removes standard EXIF, GPS, IPTC, and XMP structures while preserving ICC color profiles.
            Universal removal of proprietary encrypted camera tags, steganographic watermarks, or external platform labels cannot be guaranteed.
          </div>
        </div>

        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" onClick={onClose}>
            Understood
          </button>
        </div>
      </div>
    </div>
  );
}
