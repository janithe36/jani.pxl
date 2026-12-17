import React, { useState } from 'react';
import { Download, ShieldCheck, Crop, Sliders, CheckCircle2, AlertCircle, FileCheck } from 'lucide-react';
import { api } from '../api';

export default function ExportPanel({ asset, isProcessing }) {
  const [format, setFormat] = useState('jpeg');
  const [quality, setQuality] = useState(92);
  const [aspectRatioPreset, setAspectRatioPreset] = useState('original');
  const [metadataPolicy, setMetadataPolicy] = useState('privacy_clean'); // 'preserve' | 'privacy_clean' | 'full_clean'
  const [isExporting, setIsExporting] = useState(false);
  const [lastExport, setLastExport] = useState(null);

  if (!asset) return null;

  const ratios = [
    { id: 'original', label: 'Original', desc: asset.aspect_ratio || 'Free' },
    { id: '4:5', label: 'Instagram (4:5)', desc: 'Portrait feed' },
    { id: '1:1', label: 'Square (1:1)', desc: 'Grid / Feed' },
    { id: '9:16', label: 'Stories (9:16)', desc: 'Reels / TikTok' },
    { id: '1.91:1', label: 'Landscape (1.91:1)', desc: 'Twitter / FB feed' },
  ];

  // Calculate estimated output dimensions based on crop preset
  const calculateExportDims = () => {
    const w = asset.width;
    const h = asset.height;
    if (aspectRatioPreset === 'original') return { w, h };
    if (aspectRatioPreset === '1:1') {
      const s = Math.min(w, h);
      return { w: s, h: s };
    }
    if (aspectRatioPreset === '4:5') {
      const targetRatio = 4 / 5;
      if (w / h > targetRatio) return { w: Math.round(h * targetRatio), h };
      return { w, h: Math.round(w / targetRatio) };
    }
    if (aspectRatioPreset === '9:16') {
      const targetRatio = 9 / 16;
      if (w / h > targetRatio) return { w: Math.round(h * targetRatio), h };
      return { w, h: Math.round(w / targetRatio) };
    }
    if (aspectRatioPreset === '1.91:1') {
      const targetRatio = 1.91;
      if (w / h > targetRatio) return { w: Math.round(h * targetRatio), h };
      return { w, h: Math.round(w / targetRatio) };
    }
    return { w, h };
  };

  const exportDims = calculateExportDims();
  const estMb = ((exportDims.w * exportDims.h * (format === 'png' ? 4 : 0.6) * (quality / 100)) / (1024 * 1024)).toFixed(1);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const req = {
        asset_id: asset.id,
        format,
        quality,
        aspect_ratio_preset: aspectRatioPreset,
        metadata_policy: metadataPolicy,
      };

      const res = await api.exportImage(req);
      setLastExport(res);

      // Trigger automatic browser download
      const downloadLink = document.createElement('a');
      downloadLink.href = res.download_url;
      downloadLink.download = res.filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

    } catch (err) {
      alert(`Export failed: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="panel-card">
      <div className="panel-card-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Download size={16} color="var(--accent-primary)" />
          <span>Social Media Export &amp; Cleaning</span>
        </div>
      </div>

      {/* 1. Aspect Ratio Presets */}
      <div style={{ marginBottom: '14px' }}>
        <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Crop size={13} />
          <span>Aspect Ratio &amp; Crop</span>
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
          {ratios.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`btn ${aspectRatioPreset === r.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setAspectRatioPreset(r.id)}
              style={{
                padding: '6px 4px',
                fontSize: '0.74rem',
                flexDirection: 'column',
                lineHeight: 1.2,
              }}
            >
              <span>{r.label}</span>
              <span style={{ fontSize: '0.66rem', opacity: 0.75 }}>{r.desc}</span>
            </button>
          ))}
        </div>
        {aspectRatioPreset !== 'original' && (
          <div style={{ fontSize: '0.72rem', color: 'var(--text-faint)', marginTop: '5px' }}>
            Center crop preview: {exportDims.w} × {exportDims.h} px
          </div>
        )}
      </div>

      {/* 2. Format & Quality */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
        <div>
          <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
            Format
          </label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            style={{
              width: '100%',
              backgroundColor: 'var(--bg-input)',
              color: 'var(--text-main)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 8px',
              fontSize: '0.82rem',
            }}
          >
            <option value="jpeg">JPEG (Standard)</option>
            <option value="png">PNG (Lossless)</option>
            <option value="webp">WebP (Optimized)</option>
          </select>
        </div>

        {format !== 'png' ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              <span>Quality</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{quality}%</span>
            </div>
            <input
              type="range"
              min="50"
              max="100"
              value={quality}
              onChange={(e) => setQuality(parseInt(e.target.value, 10))}
              className="range-slider"
              style={{ marginTop: '8px' }}
            />
          </div>
        ) : (
          <div style={{ fontSize: '0.76rem', color: 'var(--text-faint)', alignSelf: 'center', paddingTop: '16px' }}>
            Lossless maximum fidelity
          </div>
        )}
      </div>

      {/* 3. Metadata Cleaning Policy */}
      <div style={{ marginBottom: '16px' }}>
        <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <ShieldCheck size={13} color="var(--accent-primary)" />
          <span>Metadata Cleaning Policy</span>
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              backgroundColor: 'var(--bg-card)',
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              border: metadataPolicy === 'privacy_clean' ? '1px solid var(--accent-primary)' : '1px solid transparent',
            }}
          >
            <input
              type="radio"
              name="meta_policy"
              value="privacy_clean"
              checked={metadataPolicy === 'privacy_clean'}
              onChange={() => setMetadataPolicy('privacy_clean')}
              style={{ accentColor: 'var(--accent-primary)', marginTop: '2px' }}
            />
            <div style={{ fontSize: '0.78rem' }}>
              <strong style={{ color: 'var(--text-main)' }}>Privacy Clean (Recommended)</strong>
              <div style={{ color: 'var(--text-faint)', fontSize: '0.72rem' }}>
                Strips GPS, serial numbers, author, &amp; software. Retains camera specs &amp; ICC color profile.
              </div>
            </div>
          </label>

          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              backgroundColor: 'var(--bg-card)',
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              border: metadataPolicy === 'full_clean' ? '1px solid var(--accent-primary)' : '1px solid transparent',
            }}
          >
            <input
              type="radio"
              name="meta_policy"
              value="full_clean"
              checked={metadataPolicy === 'full_clean'}
              onChange={() => setMetadataPolicy('full_clean')}
              style={{ accentColor: 'var(--accent-primary)', marginTop: '2px' }}
            />
            <div style={{ fontSize: '0.78rem' }}>
              <strong style={{ color: 'var(--text-main)' }}>Full Clean</strong>
              <div style={{ color: 'var(--text-faint)', fontSize: '0.72rem' }}>
                Re-encodes pure pixel data. Strips all EXIF, XMP, and IPTC while preserving ICC color profile.
              </div>
            </div>
          </label>

          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              backgroundColor: 'var(--bg-card)',
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              border: metadataPolicy === 'preserve' ? '1px solid var(--accent-primary)' : '1px solid transparent',
            }}
          >
            <input
              type="radio"
              name="meta_policy"
              value="preserve"
              checked={metadataPolicy === 'preserve'}
              onChange={() => setMetadataPolicy('preserve')}
              style={{ accentColor: 'var(--accent-primary)', marginTop: '2px' }}
            />
            <div style={{ fontSize: '0.78rem' }}>
              <strong style={{ color: 'var(--text-main)' }}>Preserve All Metadata</strong>
              <div style={{ color: 'var(--text-faint)', fontSize: '0.72rem' }}>
                Retains all existing embedded metadata in output file.
              </div>
            </div>
          </label>
        </div>
      </div>

      {/* Export Action Button */}
      <button
        className="btn btn-primary"
        onClick={handleExport}
        disabled={isExporting || isProcessing}
        style={{ width: '100%', padding: '10px', fontSize: '0.92rem', fontWeight: 600 }}
      >
        <Download size={16} />
        <span>{isExporting ? 'Exporting & Verifying...' : `Export & Download (${format.toUpperCase()})`}</span>
      </button>

      {/* Post-Export Verification Report Box */}
      {lastExport && lastExport.verification_report && (
        <div
          style={{
            marginTop: '16px',
            backgroundColor: 'var(--accent-faint)',
            border: '1px solid var(--accent-border)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 14px',
            fontSize: '0.78rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-primary)', fontWeight: 600, marginBottom: '6px' }}>
            <CheckCircle2 size={15} />
            <span>Export Verified Safe</span>
          </div>

          <div style={{ color: 'var(--text-main)', marginBottom: '4px' }}>
            File: <code>{lastExport.filename}</code> ({Math.round(lastExport.file_size_bytes / 1024)} KB)
          </div>

          <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>
            Policy: <strong>{lastExport.metadata_policy}</strong> • Method: {lastExport.verification_report.cleaning_method}
          </div>

          {lastExport.verification_report.stripped_fields.length > 0 && (
            <div style={{ marginTop: '6px', color: 'var(--text-muted)', fontSize: '0.72rem' }}>
              ✓ Stripped fields: {lastExport.verification_report.stripped_fields.join(', ')}
            </div>
          )}

          <div style={{ marginTop: '4px', color: 'var(--text-muted)', fontSize: '0.72rem' }}>
            ✓ ICC Color Profile: {lastExport.verification_report.color_profile_preserved ? 'Preserved (zero shift)' : 'Standard sRGB'}
          </div>

          {lastExport.verification_report.limitations && (
            <div style={{ marginTop: '6px', color: 'var(--text-faint)', fontSize: '0.70rem', borderTop: '1px solid var(--accent-border)', paddingTop: '4px' }}>
              Scope: Verified against standard EXIF, GPS, and ICC specifications.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
