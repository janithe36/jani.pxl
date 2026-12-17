import React, { useState } from 'react';
import { Sliders, Sparkles, ChevronDown, ChevronUp, Cpu, Eraser, Check, AlertCircle } from 'lucide-react';

export default function EnhancementPanel({
  selectedPreset,
  onSelectPreset,
  options,
  onOptionsChange,
  onTriggerEnhance,
  isProcessing,
  onOpenRepairModal,
  providers,
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const presets = [
    {
      id: 'natural',
      name: 'Natural',
      tag: 'Default',
      desc: 'Subtle denoising, gentle tone-mapping, true-to-life colors.',
    },
    {
      id: 'professional',
      name: 'Professional',
      tag: 'Balanced',
      desc: 'Enhanced dynamic range, refined vibrance, crisp definition.',
    },
    {
      id: 'detail_recovery',
      name: 'Detail Recovery',
      tag: 'Fine Detail',
      desc: 'Micro-contrast recovery for fur, foliage, and architectural stone.',
    },
  ];

  const handleSliderChange = (key, value) => {
    onOptionsChange({
      ...options,
      [key]: value,
    });
  };

  const resetAdvanced = () => {
    onOptionsChange({
      exposure: 0,
      contrast: 0,
      temperature: 0,
      saturation: 0,
      denoise: 30,
      sharpness: 40,
      upscale: 1,
      engine: options.engine || 'auto',
    });
  };

  return (
    <div className="panel-card" style={{ marginBottom: '16px' }}>
      <div className="panel-card-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={16} color="var(--accent-primary)" />
          <span>Enhancement Presets</span>
        </div>
      </div>

      {/* Preset Cards Selection Grid */}
      <div className="preset-grid">
        {presets.map((preset) => {
          const isActive = selectedPreset === preset.id;
          return (
            <div
              key={preset.id}
              className={`preset-card ${isActive ? 'active' : ''}`}
              onClick={() => onSelectPreset(preset.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelectPreset(preset.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                <span className="preset-title">{preset.name}</span>
                {isActive && <Check size={13} color="var(--accent-primary)" strokeWidth={3} />}
              </div>
              <div className="preset-desc">{preset.desc}</div>
            </div>
          );
        })}
      </div>

      {/* Engine Selection */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
          <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Cpu size={13} />
            <span>Processing Engine</span>
          </label>
        </div>
        <select
          value={options.engine || 'auto'}
          onChange={(e) => handleSliderChange('engine', e.target.value)}
          style={{
            width: '100%',
            backgroundColor: 'var(--bg-input)',
            color: 'var(--text-main)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)',
            padding: '7px 10px',
            fontSize: '0.82rem',
          }}
        >
          <option value="auto">Auto (PixelClean Neural CV / Gemini AI)</option>
          <option value="cv">PixelClean Neural CV &amp; Color Engine (High-Fidelity)</option>
          <option value="gemini">Google Gemini Cloud AI</option>
        </select>
      </div>

      {/* Advanced Fine-Tuning Accordion */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            className="btn btn-ghost"
            onClick={() => setShowAdvanced(!showAdvanced)}
            style={{ padding: '4px 0', fontSize: '0.8rem', gap: '6px' }}
          >
            <Sliders size={14} />
            <span>Fine-Tuning Controls</span>
            {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {showAdvanced && (
            <button
              className="btn btn-ghost"
              onClick={resetAdvanced}
              style={{ fontSize: '0.72rem', padding: '2px 6px' }}
            >
              Reset
            </button>
          )}
        </div>

        {showAdvanced && (
          <div style={{ marginTop: '14px' }}>
            {/* Exposure */}
            <div className="slider-group">
              <div className="slider-header">
                <span>Shadows &amp; Exposure</span>
                <span className="slider-val">{options.exposure > 0 ? `+${options.exposure}` : options.exposure}</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min="-50"
                max="50"
                value={options.exposure || 0}
                onChange={(e) => handleSliderChange('exposure', parseInt(e.target.value, 10))}
              />
            </div>

            {/* Contrast */}
            <div className="slider-group">
              <div className="slider-header">
                <span>Tonal Contrast</span>
                <span className="slider-val">{options.contrast > 0 ? `+${options.contrast}` : options.contrast}</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min="-50"
                max="50"
                value={options.contrast || 0}
                onChange={(e) => handleSliderChange('contrast', parseInt(e.target.value, 10))}
              />
            </div>

            {/* Temperature */}
            <div className="slider-group">
              <div className="slider-header">
                <span>Color Temperature</span>
                <span className="slider-val">{options.temperature > 0 ? `+${options.temperature} (Warm)` : options.temperature < 0 ? `${options.temperature} (Cool)` : 'Neutral'}</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min="-50"
                max="50"
                value={options.temperature || 0}
                onChange={(e) => handleSliderChange('temperature', parseInt(e.target.value, 10))}
              />
            </div>

            {/* Saturation */}
            <div className="slider-group">
              <div className="slider-header">
                <span>Photographic Vibrance</span>
                <span className="slider-val">{options.saturation > 0 ? `+${options.saturation}` : options.saturation}</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min="-50"
                max="50"
                value={options.saturation || 0}
                onChange={(e) => handleSliderChange('saturation', parseInt(e.target.value, 10))}
              />
            </div>

            {/* Denoise */}
            <div className="slider-group">
              <div className="slider-header">
                <span>Edge-Preserving Denoise</span>
                <span className="slider-val">{options.denoise ?? 30}</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min="0"
                max="100"
                value={options.denoise ?? 30}
                onChange={(e) => handleSliderChange('denoise', parseInt(e.target.value, 10))}
              />
            </div>

            {/* Sharpness */}
            <div className="slider-group">
              <div className="slider-header">
                <span>Unsharp Mask (Sharpness)</span>
                <span className="slider-val">{options.sharpness ?? 40}</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min="0"
                max="100"
                value={options.sharpness ?? 40}
                onChange={(e) => handleSliderChange('sharpness', parseInt(e.target.value, 10))}
              />
            </div>

            {/* 2x Upscale */}
            <div style={{ marginTop: '10px', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <input
                type="checkbox"
                id="upscale-check"
                checked={options.upscale === 2}
                onChange={(e) => handleSliderChange('upscale', e.target.checked ? 2 : 1)}
                style={{ marginTop: '3px', accentColor: 'var(--accent-primary)' }}
              />
              <label htmlFor="upscale-check" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <strong>2× Super-Resolution Upscaling (Lanczos-4)</strong>
                <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-faint)', marginTop: '2px' }}>
                  Increases pixel dimensions cleanly; cannot fabricate details never captured.
                </span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Main Trigger CTA Button */}
      <button
        className="btn btn-primary"
        onClick={onTriggerEnhance}
        disabled={isProcessing}
        style={{ width: '100%', padding: '10px', fontSize: '0.92rem', fontWeight: 600, marginBottom: '10px' }}
      >
        <Sparkles size={16} />
        <span>{isProcessing ? 'Processing Enhancement...' : 'Enhance Photo'}</span>
      </button>

      {/* Optional Inpainting Launch Button */}
      <button
        className="btn btn-secondary"
        onClick={onOpenRepairModal}
        disabled={isProcessing}
        style={{ width: '100%', padding: '8px', fontSize: '0.82rem', gap: '6px' }}
        title="Repair visible marks, scratches, or logos on photos you own"
      >
        <Eraser size={14} color="#38bdf8" />
        <span>Repair Visible Marks / Scratches</span>
      </button>
    </div>
  );
}
