import React, { useRef, useState, useEffect } from 'react';
import { Eraser, Undo2, Redo2, RotateCcw, Check, X, ShieldAlert, Sparkles } from 'lucide-react';
import { api } from '../api';

export default function RepairCanvasModal({ asset, onClose, onRepairComplete }) {
  const [brushSize, setBrushSize] = useState(20);
  const [method, setMethod] = useState('telea'); // 'telea' | 'ns'
  const [isApplying, setIsApplying] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef({ x: 0, y: 0 });

  const imageUrl = asset ? api.getAssetFileUrl(asset.id) : null;

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current || !imageUrl) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;

    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      // Draw transparent initial state
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // Save initial blank mask state
      const initialSnapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
      setHistory([initialSnapshot]);
      setHistoryIndex(0);
    };
  }, [imageUrl]);

  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e) => {
    isDrawingRef.current = true;
    const pt = getCanvasCoords(e);
    lastPointRef.current = pt;
    drawStroke(pt.x, pt.y);
  };

  const drawStroke = (x, y) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)'; // Red translucent highlight for user visibility
    ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    lastPointRef.current = { x, y };
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const pt = getCanvasCoords(e);
    drawStroke(pt.x, pt.y);
  };

  const stopDrawing = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    // Push new snapshot to history stack
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(snapshot);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIdx = historyIndex - 1;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      ctx.putImageData(history[newIdx], 0, 0);
      setHistoryIndex(newIdx);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIdx = historyIndex + 1;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      ctx.putImageData(history[newIdx], 0, 0);
      setHistoryIndex(newIdx);
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory([snapshot]);
    setHistoryIndex(0);
  };

  const handleApplyRepair = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Build binary mask canvas (white = painted mark, black = background)
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = canvas.width;
    maskCanvas.height = canvas.height;
    const maskCtx = maskCanvas.getContext('2d');

    // Fill black
    maskCtx.fillStyle = '#000000';
    maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

    // Read user strokes
    const userCtx = canvas.getContext('2d');
    const userImgData = userCtx.getImageData(0, 0, canvas.width, canvas.height);
    const maskImgData = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);

    let hasStrokes = false;
    for (let i = 0; i < userImgData.data.length; i += 4) {
      const alpha = userImgData.data[i + 3];
      if (alpha > 20) {
        hasStrokes = true;
        maskImgData.data[i] = 255;
        maskImgData.data[i + 1] = 255;
        maskImgData.data[i + 2] = 255;
        maskImgData.data[i + 3] = 255;
      }
    }

    if (!hasStrokes) {
      alert('Please brush over the mark, scratch, or logo you wish to repair.');
      return;
    }

    maskCtx.putImageData(maskImgData, 0, 0);
    const maskDataUrl = maskCanvas.toDataURL('image/png');

    try {
      setIsApplying(true);
      const repairedAsset = await api.repairImage(asset.id, maskDataUrl, method);
      onRepairComplete(repairedAsset);
      onClose();
    } catch (err) {
      alert(`Repair failed: ${err.message}`);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '850px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Eraser size={18} color="var(--accent-blue)" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Visible Mark &amp; Object Repair</h3>
          </div>
          <button className="btn btn-ghost" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Disclaimer per PRD Section 9 */}
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)',
            padding: '8px 12px',
            fontSize: '0.76rem',
            color: 'var(--text-muted)',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <ShieldAlert size={16} color="#f59e0b" style={{ flexShrink: 0 }} />
          <span>
            Only use on images you own or are authorized to edit. Mathematical inpainting reconstructs pixels
            from surrounding scene context. This does not alter or remove cryptographic metadata.
          </span>
        </div>

        {/* Canvas Toolbar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '10px',
            padding: '8px 12px',
            backgroundColor: 'var(--bg-card)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          {/* Brush Size */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem' }}>
            <span>Brush Size:</span>
            <input
              type="range"
              min="5"
              max="60"
              value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
              style={{ width: '100px', accentColor: 'var(--accent-primary)' }}
            />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{brushSize}px</span>
          </div>

          {/* Algorithm */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}>
            <span>Method:</span>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              style={{
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '4px',
                padding: '3px 8px',
                fontSize: '0.78rem',
              }}
            >
              <option value="telea">Fast Marching (Telea)</option>
              <option value="ns">Fluid Dynamics (Navier-Stokes)</option>
            </select>
          </div>

          {/* Undo, Redo, Clear */}
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              className="btn btn-ghost"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              style={{ padding: '4px 8px' }}
              title="Undo stroke"
            >
              <Undo2 size={14} />
            </button>
            <button
              className="btn btn-ghost"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              style={{ padding: '4px 8px' }}
              title="Redo stroke"
            >
              <Redo2 size={14} />
            </button>
            <button
              className="btn btn-ghost"
              onClick={handleClear}
              style={{ padding: '4px 8px', fontSize: '0.76rem' }}
              title="Clear all strokes"
            >
              <RotateCcw size={14} />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Canvas Display Viewport */}
        <div
          style={{
            position: 'relative',
            maxHeight: '55vh',
            overflow: 'auto',
            backgroundColor: '#080b11',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            userSelect: 'none',
            padding: '10px',
          }}
        >
          {/* Base Photo Image */}
          <img
            src={imageUrl}
            alt="Base photo"
            style={{
              maxWidth: '100%',
              maxHeight: '52vh',
              display: 'block',
              pointerEvents: 'none',
              borderRadius: 'var(--radius-sm)',
            }}
          />

          {/* Mask Drawing Canvas overlay */}
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={handlePointerMove}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={handlePointerMove}
            onTouchEnd={stopDrawing}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              maxWidth: '100%',
              maxHeight: '52vh',
              cursor: 'crosshair',
              touchAction: 'none',
            }}
          />
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
          <button className="btn btn-secondary" onClick={onClose} disabled={isApplying}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleApplyRepair}
            disabled={isApplying}
            style={{ gap: '6px' }}
          >
            <Sparkles size={15} />
            <span>{isApplying ? 'Reconstructing pixels...' : 'Apply Repair'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
