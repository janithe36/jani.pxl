import React, { useState } from 'react';
import { Camera, MapPin, ShieldAlert, FileText, CheckCircle2, ChevronDown, ChevronUp, Info, AlertTriangle } from 'lucide-react';

export default function MetadataReport({ asset }) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!asset || !asset.metadata_summary) {
    return null;
  }

  const { metadata_summary: meta, width, height, aspect_ratio, file_size_bytes, detected_mime_type, original_filename } = asset;
  const exif = meta.exif || {};
  const gps = meta.gps || {};

  const sizeMb = (file_size_bytes / (1024 * 1024)).toFixed(2);
  const megapixels = ((width * height) / 1000000).toFixed(1);

  return (
    <div className="panel-card" style={{ marginBottom: '16px' }}>
      <div className="panel-card-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileText size={16} color="var(--accent-primary)" />
          <span>Image Properties &amp; Metadata</span>
        </div>
        <button
          className="btn btn-ghost"
          onClick={() => setIsExpanded(!isExpanded)}
          style={{ padding: '2px 6px', fontSize: '0.78rem' }}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {/* Primary Technical Summary Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '8px',
          fontSize: '0.8rem',
          marginBottom: '12px',
        }}
      >
        <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 'var(--radius-sm)' }}>
          <span style={{ color: 'var(--text-faint)', display: 'block', fontSize: '0.72rem' }}>Dimensions</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}>
            {width} × {height} ({megapixels} MP)
          </span>
        </div>
        <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 'var(--radius-sm)' }}>
          <span style={{ color: 'var(--text-faint)', display: 'block', fontSize: '0.72rem' }}>Aspect Ratio &amp; Size</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}>
            {aspect_ratio} • {sizeMb} MB
          </span>
        </div>
        <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 'var(--radius-sm)' }}>
          <span style={{ color: 'var(--text-faint)', display: 'block', fontSize: '0.72rem' }}>Color Profile</span>
          <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
            {meta.color_profile || 'Standard sRGB'}
          </span>
        </div>
        <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 'var(--radius-sm)' }}>
          <span style={{ color: 'var(--text-faint)', display: 'block', fontSize: '0.72rem' }}>Format</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}>
            {detected_mime_type.replace('image/', '').toUpperCase()}
          </span>
        </div>
      </div>

      {/* Expanded EXIF & Sensor Parameters */}
      {isExpanded && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px', marginTop: '6px' }}>
          {/* Camera Info */}
          {(exif.make || exif.model || exif.lens_model) && (
            <div style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                <Camera size={13} color="var(--accent-primary)" />
                <span style={{ fontWeight: 600 }}>Camera &amp; Optics</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-main)', paddingLeft: '18px' }}>
                {exif.make && <div>Make: {exif.make}</div>}
                {exif.model && <div>Model: {exif.model}</div>}
                {exif.lens_model && <div>Lens: {exif.lens_model}</div>}
              </div>
            </div>
          )}

          {/* Exposure parameters */}
          {(exif.exposure_time || exif.f_number || exif.iso || exif.focal_length) && (
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
                Exposure Parameters
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}>
                {exif.exposure_time && <span style={{ background: 'var(--bg-card)', padding: '3px 7px', borderRadius: '4px' }}>{exif.exposure_time}</span>}
                {exif.f_number && <span style={{ background: 'var(--bg-card)', padding: '3px 7px', borderRadius: '4px' }}>ƒ/{exif.f_number}</span>}
                {exif.iso && <span style={{ background: 'var(--bg-card)', padding: '3px 7px', borderRadius: '4px' }}>ISO {exif.iso}</span>}
                {exif.focal_length && <span style={{ background: 'var(--bg-card)', padding: '3px 7px', borderRadius: '4px' }}>{exif.focal_length}mm</span>}
              </div>
            </div>
          )}

          {/* GPS Coordinates */}
          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              <MapPin size={13} color={gps.present ? '#f59e0b' : 'var(--text-faint)'} />
              <span style={{ fontWeight: 600 }}>Location (GPS)</span>
            </div>
            <div style={{ fontSize: '0.78rem', paddingLeft: '18px' }}>
              {gps.present && gps.latitude && gps.longitude ? (
                <div style={{ color: '#f59e0b' }}>
                  <span>Coordinates detected: {gps.latitude.toFixed(5)}, {gps.longitude.toFixed(5)}</span>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-faint)', marginTop: '2px' }}>
                    Tip: Use "Privacy Clean" or "Full Clean" on export to strip location.
                  </div>
                </div>
              ) : (
                <span style={{ color: 'var(--text-faint)' }}>No supported GPS coordinates detected</span>
              )}
            </div>
          </div>

          {/* C2PA / Content Credentials */}
          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              <ShieldAlert size={13} color={meta.c2pa_detected ? 'var(--accent-blue)' : 'var(--text-faint)'} />
              <span style={{ fontWeight: 600 }}>Provenance &amp; C2PA</span>
            </div>
            <div style={{ fontSize: '0.78rem', paddingLeft: '18px', color: 'var(--text-faint)' }}>
              {meta.c2pa_detected ? (
                <span style={{ color: 'var(--accent-blue)' }}>C2PA manifest header signatures detected in file binary.</span>
              ) : (
                <span>No standard C2PA manifest header markers detected.</span>
              )}
            </div>
          </div>

          {/* Verified Scope Limitations Notice */}
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: '8px 10px',
              fontSize: '0.72rem',
              color: 'var(--text-faint)',
              marginTop: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', marginBottom: '2px' }}>
              <Info size={12} />
              <strong>Verified Inspection Scope:</strong>
            </div>
            {meta.limitations && meta.limitations.map((lim, idx) => (
              <div key={idx}>• {lim}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
