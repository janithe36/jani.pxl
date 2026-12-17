import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import UploadDropzone from './components/UploadDropzone';
import ComparisonViewer from './components/ComparisonViewer';
import MetadataReport from './components/MetadataReport';
import EnhancementPanel from './components/EnhancementPanel';
import ExportPanel from './components/ExportPanel';
import RepairCanvasModal from './components/RepairCanvasModal';
import PrivacyModal from './components/PrivacyModal';
import EngineInfoModal from './components/EngineInfoModal';
import { api, resetSessionToken } from './api';

export default function App() {
  const [originalAsset, setOriginalAsset] = useState(null);
  const [enhancedAsset, setEnhancedAsset] = useState(null);
  const [selectedPreset, setSelectedPreset] = useState('natural');
  const [options, setOptions] = useState({
    exposure: 0,
    contrast: 0,
    temperature: 0,
    saturation: 0,
    denoise: 30,
    sharpness: 40,
    upscale: 1,
    engine: 'auto',
  });

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');

  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showEngineInfoModal, setShowEngineInfoModal] = useState(false);
  const [showRepairModal, setShowRepairModal] = useState(false);

  const [healthInfo, setHealthInfo] = useState({
    active_engine: 'PixelClean Neural CV & Color Engine',
    providers: [],
  });

  // Fetch health and provider capabilities on startup
  useEffect(() => {
    api.getHealth()
      .then((data) => {
        setHealthInfo(data);
      })
      .catch((err) => {
        console.warn('Backend health check error:', err);
      });
  }, []);

  // Handle image upload
  const handleFileSelected = async (file) => {
    try {
      setIsUploading(true);
      setUploadError(null);
      const asset = await api.uploadAsset(file);
      setOriginalAsset(asset);
      setEnhancedAsset(null);

      // Trigger default enhancement automatically on upload
      await triggerEnhance(asset.id, selectedPreset, options);
    } catch (err) {
      setUploadError(err.message || 'Failed to upload and validate image.');
    } finally {
      setIsUploading(false);
    }
  };

  // Trigger enhancement job
  const triggerEnhance = async (assetId, preset, opts) => {
    try {
      setIsProcessing(true);
      setProgressText('Validating image signature and dimensions...');

      const targetAssetId = assetId || (originalAsset && originalAsset.id);
      if (!targetAssetId) return;

      const job = await api.createEnhancementJob(targetAssetId, preset, opts);

      // Poll job status until complete
      const pollInterval = setInterval(async () => {
        try {
          const status = await api.getJobStatus(job.id);

          if (status.status === 'running') {
            if (status.progress_percent <= 30) {
              setProgressText('Analyzing scene geometry and dynamic range...');
            } else if (status.progress_percent <= 65) {
              setProgressText('Applying tone mapping, bilateral denoise, and sharpening...');
            } else {
              setProgressText('Re-encoding output and verifying photographic integrity...');
            }
          } else if (status.status === 'succeeded') {
            clearInterval(pollInterval);
            setIsProcessing(false);
            setProgressText('');
            if (status.output_asset_id) {
              const enhanced = await api.getAsset(status.output_asset_id);
              setEnhancedAsset(enhanced);
            }
          } else if (status.status === 'failed') {
            clearInterval(pollInterval);
            setIsProcessing(false);
            setProgressText('');
            alert(`Enhancement failed: ${status.error_message || 'Processing error'}`);
          }
        } catch (e) {
          clearInterval(pollInterval);
          setIsProcessing(false);
          setProgressText('');
        }
      }, 700);

    } catch (err) {
      setIsProcessing(false);
      setProgressText('');
      alert(`Could not start enhancement: ${err.message}`);
    }
  };

  // Handle Preset selection change
  const handlePresetSelect = (presetId) => {
    setSelectedPreset(presetId);
    if (originalAsset) {
      triggerEnhance(originalAsset.id, presetId, options);
    }
  };

  // Reset workspace
  const handleReset = () => {
    setOriginalAsset(null);
    setEnhancedAsset(null);
    setUploadError(null);
  };

  // Delete current data
  const handleDelete = async () => {
    if (!originalAsset) return;
    if (window.confirm('Permanently delete this photo, enhanced versions, and all derivatives?')) {
      try {
        await api.deleteAsset(originalAsset.id);
        handleReset();
        resetSessionToken();
        alert('Image and associated processing data permanently deleted.');
      } catch (err) {
        alert(`Deletion error: ${err.message}`);
      }
    }
  };

  // Callback when inpainting repair finishes
  const handleRepairComplete = (repairedAsset) => {
    setOriginalAsset(repairedAsset);
    setEnhancedAsset(null);
    triggerEnhance(repairedAsset.id, selectedPreset, options);
  };

  return (
    <div className="app-container">
      {/* Header */}
      <Header
        activeEngine={healthInfo.active_engine}
        hasAsset={Boolean(originalAsset)}
        onReset={handleReset}
        onDelete={handleDelete}
        onOpenPrivacy={() => setShowPrivacyModal(true)}
        onOpenEngineInfo={() => setShowEngineInfoModal(true)}
      />

      {/* Main Workspace */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {!originalAsset ? (
          /* Step 1: Upload View */
          <UploadDropzone
            onFileSelected={handleFileSelected}
            isUploading={isUploading}
            error={uploadError}
          />
        ) : (
          /* Step 2: Active Workspace (Comparison, Inspection, Presets, Export) */
          <div className="workspace-layout">
            {/* Left Area: Large Comparison Canvas */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <ComparisonViewer
                originalAsset={originalAsset}
                enhancedAsset={enhancedAsset}
                isProcessing={isProcessing}
                progressText={progressText}
              />
            </div>

            {/* Right Area: Controls & Metadata Panels */}
            <div className="sidebar-panel">
              {/* Enhancement Presets & Fine-Tuning */}
              <EnhancementPanel
                selectedPreset={selectedPreset}
                onSelectPreset={handlePresetSelect}
                options={options}
                onOptionsChange={setOptions}
                onTriggerEnhance={() => triggerEnhance(originalAsset.id, selectedPreset, options)}
                isProcessing={isProcessing}
                onOpenRepairModal={() => setShowRepairModal(true)}
                providers={healthInfo.providers}
              />

              {/* Technical Properties & Metadata Inspection */}
              <MetadataReport asset={enhancedAsset || originalAsset} />

              {/* Social Media Export & Cleaning */}
              <ExportPanel
                asset={enhancedAsset || originalAsset}
                isProcessing={isProcessing}
              />
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      {showPrivacyModal && (
        <PrivacyModal onClose={() => setShowPrivacyModal(false)} />
      )}

      {showEngineInfoModal && (
        <EngineInfoModal
          providers={healthInfo.providers}
          activeEngine={healthInfo.active_engine}
          onClose={() => setShowEngineInfoModal(false)}
        />
      )}

      {showRepairModal && (
        <RepairCanvasModal
          asset={enhancedAsset || originalAsset}
          onClose={() => setShowRepairModal(false)}
          onRepairComplete={handleRepairComplete}
        />
      )}
    </div>
  );
}
