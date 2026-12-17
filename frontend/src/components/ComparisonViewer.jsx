import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Split, Columns, Eye, ZoomIn, ZoomOut, Maximize2, Minimize2, Sparkles } from 'lucide-react';
import { api } from '../api';

export default function ComparisonViewer({ originalAsset, enhancedAsset, isProcessing, progressText }) {
  const [sliderPosition, setSliderPosition] = useState(50); // percentage 0 - 100
  const [isDragging, setIsDragging] = useState(false);
  const [viewMode, setViewMode] = useState('slider'); // 'slider' | 'side-by-side'
  const [isHoldingOriginal, setIsHoldingOriginal] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1); // 1 = fit, 1.5, 2
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef(null);

  const originalUrl = originalAsset ? api.getAssetFileUrl(originalAsset.id) : null;
  const enhancedUrl = enhancedAsset ? api.getAssetFileUrl(enhancedAsset.id) : null;

  // Slider drag handler
  const handleMove = useCallback((clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  }, []);

  const handleMouseDown = () => setIsDragging(true);
  const handleMouseUp = () => setIsDragging(false);

  useEffect(() => {
    const onMouseMove = (e) => {
      if (isDragging) handleMove(e.clientX);
    };
    const onTouchMove = (e) => {
      if (isDragging && e.touches[0]) handleMove(e.touches[0].clientX);
    };
    const onEnd = () => setIsDragging(false);

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onEnd);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [isDragging, handleMove]);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  if (!originalUrl) {
    return null;
  }

  // If no enhanced image yet, show original preview with processing overlay if active
  if (!enhancedUrl) {
    return (
      <div className="canvas-panel">
        <div className="canvas-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: 600 }}>Original Photo</span>
            <span style={{ color: 'var(--text-faint)', fontSize: '0.78rem' }}>
              {originalAsset.width} × {originalAsset.height}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="btn btn-ghost"
              onClick={() => setZoomLevel(zoomLevel === 1 ? 1.5 : 1)}
              style={{ padding: '4px 8px', fontSize: '0.78rem' }}
            >
              {zoomLevel === 1 ? <ZoomIn size={14} /> : <ZoomOut size={14} />}
              <span>{zoomLevel === 1 ? 'Zoom' : 'Reset'}</span>
            </button>
          </div>
        </div>

        <div className="canvas-viewport" style={{ overflow: 'auto' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <img
              src={originalUrl}
              alt="Original photograph"
              style={{
                maxWidth: zoomLevel === 1 ? '100%' : 'none',
                maxHeight: zoomLevel === 1 ? '70vh' : 'none',
                transform: zoomLevel > 1 ? `scale(${zoomLevel})` : 'none',
                transformOrigin: 'center center',
                transition: 'transform 0.2s ease',
                borderRadius: 'var(--radius-sm)',
                boxShadow: 'var(--shadow-lg)',
                display: 'block',
              }}
            />

            {/* Processing Overlay */}
            {isProcessing && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: 'rgba(8, 11, 17, 0.75)',
                  backdropFilter: 'blur(3px)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--radius-sm)',
                  zIndex: 20,
                  padding: '20px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    border: '3px solid var(--border-subtle)',
                    borderTopColor: 'var(--accent-primary)',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    marginBottom: '16px',
                  }}
                />
                <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
                  Enhancing Photo
                </h4>
                <p style={{ color: 'var(--accent-primary)', fontSize: '0.84rem' }}>
                  {progressText || 'Preserving photographic textures and balancing exposure...'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Active comparison state (Original vs Enhanced)
  return (
    <div className="canvas-panel" ref={containerRef}>
      {/* Canvas Toolbar Controls */}
      <div className="canvas-toolbar">
        {/* View Mode Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            className={`btn ${viewMode === 'slider' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setViewMode('slider')}
            style={{ padding: '4px 10px', fontSize: '0.78rem' }}
            title="Split-screen comparison slider"
          >
            <Split size={14} />
            <span className="hide-mobile">Slider</span>
          </button>
          <button
            className={`btn ${viewMode === 'side-by-side' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setViewMode('side-by-side')}
            style={{ padding: '4px 10px', fontSize: '0.78rem' }}
            title="Side-by-side view"
          >
            <Columns size={14} />
            <span className="hide-mobile">Side-by-Side</span>
          </button>
        </div>

        {/* Hold to View Original Button */}
        <button
          className="btn btn-secondary"
          onMouseDown={() => setIsHoldingOriginal(true)}
          onMouseUp={() => setIsHoldingOriginal(false)}
          onTouchStart={() => setIsHoldingOriginal(true)}
          onTouchEnd={() => setIsHoldingOriginal(false)}
          style={{
            padding: '4px 12px',
            fontSize: '0.78rem',
            backgroundColor: isHoldingOriginal ? 'var(--accent-amber)' : undefined,
            color: isHoldingOriginal ? '#000' : undefined,
            fontWeight: 600,
          }}
          title="Press and hold to view original photo"
        >
          <Eye size={14} />
          <span>{isHoldingOriginal ? 'Showing Original' : 'Hold for Original'}</span>
        </button>

        {/* Zoom & Fullscreen */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            className="btn btn-ghost"
            onClick={() => setZoomLevel(zoomLevel === 1 ? 1.5 : zoomLevel === 1.5 ? 2 : 1)}
            style={{ padding: '4px 8px', fontSize: '0.78rem' }}
            title="Toggle Zoom level (100%, 150%, 200%)"
          >
            <ZoomIn size={14} />
            <span>{zoomLevel === 1 ? '100%' : `${zoomLevel * 100}%`}</span>
          </button>

          <button
            className="btn btn-ghost"
            onClick={toggleFullscreen}
            style={{ padding: '4px 8px' }}
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="canvas-viewport" style={{ overflow: 'auto' }}>
        {viewMode === 'slider' && !isHoldingOriginal ? (
          /* Before / After Split Slider Mode */
          <div
            style={{
              position: 'relative',
              display: 'inline-block',
              overflow: 'hidden',
              borderRadius: 'var(--radius-sm)',
              boxShadow: 'var(--shadow-lg)',
              maxWidth: '100%',
              userSelect: 'none',
              transform: zoomLevel > 1 ? `scale(${zoomLevel})` : 'none',
              transformOrigin: 'center center',
              transition: 'transform 0.15s ease',
            }}
          >
            {/* Base Image: Enhanced Result */}
            <img
              src={enhancedUrl}
              alt="Enhanced photograph"
              style={{
                maxWidth: '100%',
                maxHeight: '70vh',
                display: 'block',
                pointerEvents: 'none',
              }}
            />

            {/* Clipped Image: Original Image */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                overflow: 'hidden',
                clipPath: `polygon(0 0, ${sliderPosition}% 0, ${sliderPosition}% 100%, 0 100%)`,
                pointerEvents: 'none',
              }}
            >
              <img
                src={originalUrl}
                alt="Original photograph"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>

            {/* Draggable Divider Line */}
            <div
              onMouseDown={handleMouseDown}
              onTouchStart={handleMouseDown}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${sliderPosition}%`,
                width: '4px',
                backgroundColor: '#ffffff',
                boxShadow: '0 0 10px rgba(0,0,0,0.7)',
                cursor: 'ew-resize',
                zIndex: 10,
                transform: 'translateX(-50%)',
              }}
            >
              {/* Center Grab Handle */}
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#080b11',
                }}
              >
                <Split size={16} />
              </div>
            </div>

            {/* Corner Labels */}
            <div
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                backgroundColor: 'rgba(8,11,17,0.75)',
                color: '#fff',
                fontSize: '0.72rem',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                pointerEvents: 'none',
                backdropFilter: 'blur(4px)',
              }}
            >
              Original
            </div>
            <div
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                backgroundColor: 'var(--accent-faint)',
                border: '1px solid var(--accent-border)',
                color: 'var(--accent-primary)',
                fontSize: '0.72rem',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                pointerEvents: 'none',
                backdropFilter: 'blur(4px)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Sparkles size={11} />
              Enhanced
            </div>
          </div>
        ) : viewMode === 'side-by-side' && !isHoldingOriginal ? (
          /* Side by Side Mode */
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '16px',
              maxWidth: '100%',
              width: '100%',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>
                Original
              </div>
              <img
                src={originalUrl}
                alt="Original"
                style={{
                  maxWidth: '100%',
                  maxHeight: '65vh',
                  borderRadius: 'var(--radius-sm)',
                  boxShadow: 'var(--shadow-md)',
                  display: 'inline-block',
                }}
              />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', marginBottom: '6px', fontWeight: 600 }}>
                Enhanced
              </div>
              <img
                src={enhancedUrl}
                alt="Enhanced"
                style={{
                  maxWidth: '100%',
                  maxHeight: '65vh',
                  borderRadius: 'var(--radius-sm)',
                  boxShadow: 'var(--shadow-md)',
                  display: 'inline-block',
                }}
              />
            </div>
          </div>
        ) : (
          /* Showing Original (Hold button active) */
          <div style={{ textAlign: 'center' }}>
            <img
              src={originalUrl}
              alt="Original photograph"
              style={{
                maxWidth: '100%',
                maxHeight: '70vh',
                borderRadius: 'var(--radius-sm)',
                boxShadow: 'var(--shadow-lg)',
                display: 'inline-block',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
