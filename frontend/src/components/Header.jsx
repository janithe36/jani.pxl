import React from 'react';
import { Camera, ShieldCheck, Sparkles, RefreshCw, Trash2, Info, Cpu } from 'lucide-react';

export default function Header({
  activeEngine,
  hasAsset,
  onReset,
  onDelete,
  onOpenPrivacy,
  onOpenEngineInfo,
}) {
  return (
    <header className="app-header">
      <div className="brand-wrapper">
        <div className="brand-logo" aria-hidden="true">
          <Camera size={18} strokeWidth={2.5} />
        </div>
        <div>
          <span className="brand-name">PixelClean</span>
        </div>
        <span className="brand-tag">Natural AI Photo Enhancer</span>
      </div>

      <div className="header-actions">
        {/* Engine status indicator */}
        <button
          className="btn btn-ghost"
          onClick={onOpenEngineInfo}
          title="Click to view engine details & model credentials"
          style={{ fontSize: '0.78rem', gap: '6px' }}
        >
          <Cpu size={14} color="#10b981" />
          <span>{activeEngine || 'Neural CV Engine'}</span>
        </button>

        {/* Privacy & Retention */}
        <button
          className="btn btn-ghost"
          onClick={onOpenPrivacy}
          title="Privacy & Data Retention Policy"
        >
          <ShieldCheck size={16} color="#10b981" />
          <span className="hide-mobile">Privacy</span>
        </button>

        {hasAsset && (
          <>
            <button
              className="btn btn-secondary"
              onClick={onReset}
              title="Upload another photo"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            >
              <RefreshCw size={14} />
              <span>New Photo</span>
            </button>

            <button
              className="btn btn-danger-ghost"
              onClick={onDelete}
              title="Permanently delete current image and all derivatives"
              style={{ padding: '6px 10px' }}
            >
              <Trash2 size={16} />
              <span className="hide-mobile">Delete Data</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
