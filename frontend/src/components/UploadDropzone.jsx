import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, AlertCircle, FileCheck, Sparkles, Shield } from 'lucide-react';

export default function UploadDropzone({ onFileSelected, isUploading, error }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndPass(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndPass(e.target.files[0]);
    }
  };

  const validateAndPass = (file) => {
    // Basic browser-level pre-validation (backend performs full binary magic-bytes validation)
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type) && !file.name.match(/\.(jpe?g|png|webp)$/i)) {
      alert('Please select a supported JPEG, PNG, or WebP photograph.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      alert('File exceeds the 25 MB safety limit.');
      return;
    }
    onFileSelected(file);
  };

  // Preset demo sample generator so user can test immediately with one click!
  const loadDemoPhoto = async (type) => {
    // Generate high-resolution photographic canvas with real textures
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');

    if (type === 'cat') {
      // Warm feline portrait palette
      const grad = ctx.createLinearGradient(0, 0, 1200, 800);
      grad.addColorStop(0, '#2d1b14');
      grad.addColorStop(0.5, '#4a2c20');
      grad.addColorStop(1, '#1b120c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1200, 800);

      // Subject silhouette / fur tones
      ctx.fillStyle = '#b46d3b';
      ctx.beginPath();
      ctx.ellipse(600, 500, 320, 260, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ears
      ctx.fillStyle = '#8f4f24';
      ctx.beginPath();
      ctx.moveTo(420, 380); ctx.lineTo(360, 200); ctx.lineTo(500, 290); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(780, 380); ctx.lineTo(840, 200); ctx.lineTo(700, 290); ctx.fill();

      // Eyes with cat iris
      ctx.fillStyle = '#55a350';
      ctx.beginPath(); ctx.ellipse(510, 420, 38, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(690, 420, 38, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.ellipse(510, 420, 10, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(690, 420, 10, 24, 0, 0, Math.PI * 2); ctx.fill();

      // Fur texture noise & whiskers
      ctx.strokeStyle = '#fefefe';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(560, 470 + i * 4);
        ctx.lineTo(340, 450 + i * 14);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(640, 470 + i * 4);
        ctx.lineTo(860, 450 + i * 14);
        ctx.stroke();
      }

      // Atmospheric text
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '600 24px Inter, sans-serif';
      ctx.fillText('Sample: Feline Wildlife Portrait (Simulated 50mm f/1.8)', 60, 740);

    } else if (type === 'campus') {
      // Architectural campus scene
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 500);
      skyGrad.addColorStop(0, '#3a6088');
      skyGrad.addColorStop(1, '#93b5d5');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, 1200, 500);

      // Grass lawn
      ctx.fillStyle = '#3f6831';
      ctx.fillRect(0, 500, 1200, 300);

      // Building facade (brick/stone)
      ctx.fillStyle = '#7a3b30';
      ctx.fillRect(250, 240, 700, 360);
      // Columns
      ctx.fillStyle = '#e8dec8';
      for (let c = 320; c < 900; c += 100) {
        ctx.fillRect(c, 300, 40, 300);
      }
      // Roof pediment
      ctx.beginPath();
      ctx.moveTo(220, 240);
      ctx.lineTo(600, 120);
      ctx.lineTo(980, 240);
      ctx.fillStyle = '#e8dec8';
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 24px Inter, sans-serif';
      ctx.fillText('Sample: University Quad Architecture (Simulated 24mm f/8)', 60, 740);

    } else {
      // Nature & Foliage scene
      const forestGrad = ctx.createLinearGradient(0, 0, 1200, 800);
      forestGrad.addColorStop(0, '#193318');
      forestGrad.addColorStop(0.5, '#2b5329');
      forestGrad.addColorStop(1, '#0e1f0e');
      ctx.fillStyle = forestGrad;
      ctx.fillRect(0, 0, 1200, 800);

      // Subtle foliage circles
      for (let i = 0; i < 35; i++) {
        const x = (i * 97) % 1200;
        const y = (i * 63) % 700;
        const r = 40 + (i % 5) * 20;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(76, 175, 80, 0.4)' : 'rgba(139, 195, 74, 0.35)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 24px Inter, sans-serif';
      ctx.fillText('Sample: Deep Forest Foliage & Canopy (Simulated 35mm f/2.8)', 60, 740);
    }

    canvas.toBlob((blob) => {
      const file = new File([blob], `${type}_demo_photograph.jpg`, { type: 'image/jpeg' });
      validateAndPass(file);
    }, 'image/jpeg', 0.94);
  };

  return (
    <div style={{ maxWidth: '820px', margin: '40px auto', padding: '0 20px', width: '100%' }}>
      {/* Intro hero banner */}
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, letterSpacing: '-0.03em', marginBottom: '8px' }}>
          Enhance Photographs Naturally
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.98rem', maxWidth: '620px', margin: '0 auto' }}>
          Refines exposure, tonal balance, noise, and true textures without synthetic AI distortion.
          Inspects and cleans metadata while preserving ICC color profiles.
        </p>
      </div>

      {/* Error alert if any */}
      {error && (
        <div
          style={{
            backgroundColor: 'var(--accent-red-faint)',
            border: '1px solid var(--accent-red)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: '#fca5a5',
            fontSize: '0.9rem',
          }}
        >
          <AlertCircle size={20} color="#ef4444" style={{ flexShrink: 0 }} />
          <div>{error}</div>
        </div>
      )}

      {/* Main Dropzone Box */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current && fileInputRef.current.click()}
        style={{
          border: `2px dashed ${isDragOver ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
          backgroundColor: isDragOver ? 'var(--accent-faint)' : 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          padding: '48px 24px',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all var(--transition-normal)',
          boxShadow: isDragOver ? '0 0 20px rgba(16, 185, 129, 0.25)' : 'var(--shadow-md)',
        }}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
        />

        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: 'var(--bg-card)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {isUploading ? (
            <div
              style={{
                width: '28px',
                height: '28px',
                border: '3px solid var(--border-subtle)',
                borderTopColor: 'var(--accent-primary)',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }}
            />
          ) : (
            <Upload size={28} color="var(--accent-primary)" />
          )}
        </div>

        <h3 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: '6px' }}>
          {isUploading ? 'Validating and uploading photo...' : 'Drag and drop your photograph here'}
        </h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '18px' }}>
          or browse files from your computer or camera roll
        </p>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'var(--bg-card)',
            padding: '6px 14px',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.78rem',
            color: 'var(--text-faint)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <FileCheck size={14} color="#10b981" />
          <span>Supports JPEG, PNG, WebP up to 25 MB &amp; 50 MP</span>
        </div>
      </div>

      {/* Quick Test Demo Samples */}
      <div style={{ marginTop: '28px', textAlign: 'center' }}>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-faint)', marginBottom: '12px' }}>
          Or instantly test with photographic test scenes:
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => loadDemoPhoto('cat')}
            disabled={isUploading}
            style={{ fontSize: '0.82rem', padding: '6px 14px' }}
          >
            🐾 Cat / Wildlife
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => loadDemoPhoto('nature')}
            disabled={isUploading}
            style={{ fontSize: '0.82rem', padding: '6px 14px' }}
          >
            🌿 Nature / Leaves
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => loadDemoPhoto('campus')}
            disabled={isUploading}
            style={{ fontSize: '0.82rem', padding: '6px 14px' }}
          >
            🏛️ Campus / Architecture
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
