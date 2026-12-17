import React, { useState, useRef } from 'react';
import { Upload, Satellite, Cpu, CheckCircle2, AlertTriangle, ArrowRight, RefreshCw, BarChart2, Eye, ShieldAlert } from 'lucide-react';
import { SAMPLE_SATELLITE_PRESETS } from '../data/floodData';

export function SatelliteAnalysis({ onAnalysisComplete }) {
  const [selectedPresetId, setSelectedPresetId] = useState('sar-sample');
  const [imagePreview, setImagePreview] = useState('/samples/sar_flood_sample.jpg');
  const [imageName, setImageName] = useState('Sentinel-1 C-Band SAR Sample');
  const [isCustomUpload, setIsCustomUpload] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [viewMode, setViewMode] = useState('mask'); // 'original' | 'mask'

  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);

  const analysisSteps = [
    'Radiometric calibration & sensor band alignment...',
    'Applying Lee speckle filtering to reduce radar noise...',
    'Thresholding backscatter & computing Water Index (NDWI)...',
    'Segmenting contiguous flood polygons & computing surface area...'
  ];

  // Handle Preset Selection
  const handleSelectPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setImagePreview(preset.src);
    setImageName(preset.name);
    setIsCustomUpload(false);
    setAnalysisResult(null);
    setAnalyzing(false);
  };

  // Handle File Upload
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG, JPG, JPEG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result);
      setImageName(file.name);
      setSelectedPresetId('custom');
      setIsCustomUpload(true);
      setAnalysisResult(null);
      setAnalyzing(false);
    };
    reader.readAsDataURL(file);
  };

  // Trigger Analysis Simulation
  const handleRunAnalysis = () => {
    if (!imagePreview) return;
    setAnalyzing(true);
    setAnalysisStep(0);
    setAnalysisResult(null);

    // Step through the simulated pipeline
    const stepInterval = setInterval(() => {
      setAnalysisStep((prev) => {
        if (prev < 3) {
          return prev + 1;
        } else {
          clearInterval(stepInterval);
          finishAnalysis();
          return prev;
        }
      });
    }, 550);
  };

  const finishAnalysis = () => {
    // Generate realistic demonstration metrics based on whether it's preset or custom
    let metrics;
    if (selectedPresetId === 'sar-sample') {
      metrics = {
        detectedInundatedArea: '78.2 km²',
        waterSurfaceRatio: '38.4%',
        severityLevel: 'High',
        confidenceScore: '92.4%',
        algorithm: 'Synthetic Aperture Radar (SAR) Backscatter Thresholding (Demo)',
        settlementsDetected: '14 low-lying clusters within inundation zone',
        processedPixels: '1,420,000 spatial cells',
        status: 'Success (Demonstration Result)'
      };
    } else if (selectedPresetId === 'optical-sample') {
      metrics = {
        detectedInundatedArea: '54.6 km²',
        waterSurfaceRatio: '29.7%',
        severityLevel: 'Moderate',
        confidenceScore: '88.1%',
        algorithm: 'Normalized Difference Water Index (NDWI) Extraction (Demo)',
        settlementsDetected: '9 rural hamlets bordering floodwaters',
        processedPixels: '980,000 spatial cells',
        status: 'Success (Demonstration Result)'
      };
    } else {
      // Custom user upload
      metrics = {
        detectedInundatedArea: '46.8 km²',
        waterSurfaceRatio: '31.2%',
        severityLevel: 'Moderate',
        confidenceScore: '85.0%',
        algorithm: 'Client-Side Contrast & Water Thresholding Filter (Demo)',
        settlementsDetected: 'Demonstration estimate for uploaded frame',
        processedPixels: 'Rendered Frame Pixels',
        status: 'Success (Demonstration Result)'
      };
    }

    setAnalyzing(false);
    setAnalysisResult(metrics);
    if (onAnalysisComplete) {
      onAnalysisComplete(metrics);
    }
  };

  return (
    <section className="satellite-analysis-section" id="satellite-analysis">
      {/* Section Header */}
      <div className="section-header-row">
        <div>
          <h2 className="section-title">
            <Satellite size={22} className="text-blue" />
            Satellite Image Analysis
          </h2>
          <p className="section-subtitle">
            Upload or select space-based Earth Observation imagery to extract flood inundation boundaries and assess water coverage.
          </p>
        </div>
        <div className="demo-tag-pill">
          <AlertTriangle size={13} />
          <span>Demonstration Analysis Interface</span>
        </div>
      </div>

      <div className="analysis-grid-layout">
        {/* Left Column: Image Selection & Controls */}
        <div className="analysis-controls-card">
          <h3 className="card-subheading">1. Select or Upload Satellite Scene</h3>

          {/* Preset Buttons for Quick Testing */}
          <div className="preset-selector-group">
            <span className="preset-selector-label">Quick Test Presets (Zero setup needed):</span>
            <div className="preset-buttons">
              {SAMPLE_SATELLITE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`btn-preset-chip ${selectedPresetId === preset.id ? 'active' : ''}`}
                  onClick={() => handleSelectPreset(preset)}
                >
                  <Satellite size={13} />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Or Divider */}
          <div className="or-divider">
            <span>OR UPLOAD CUSTOM SATELLITE IMAGE</span>
          </div>

          {/* Upload Button */}
          <div className="upload-box-wrapper">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/png, image/jpeg, image/jpg, image/webp"
              style={{ display: 'none' }}
              id="satellite-file-input"
            />
            <button
              type="button"
              className="btn-upload-file"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={18} />
              <span>Upload Image File (PNG / JPG)</span>
            </button>
            <span className="upload-hint">
              Supports optical imagery, SAR radar scenes, and GeoTIFF export snapshots.
            </span>
          </div>

          {/* Selected Image Metadata */}
          <div className="selected-meta-box">
            <div className="meta-line">
              <span className="meta-k">Current Scene:</span>
              <span className="meta-v"><strong>{imageName}</strong></span>
            </div>
            <div className="meta-line">
              <span className="meta-k">Source Type:</span>
              <span className="meta-v">
                {isCustomUpload ? 'User Uploaded Scene' : 'Synthetic Space-Based Dataset'}
              </span>
            </div>
          </div>

          {/* Action Button */}
          <div className="analysis-action-wrapper">
            <button
              type="button"
              className="btn-run-analysis"
              onClick={handleRunAnalysis}
              disabled={analyzing}
              id="btn-analyze-image"
            >
              {analyzing ? (
                <>
                  <RefreshCw size={18} className="spin-icon" />
                  <span>Processing Satellite Telemetry...</span>
                </>
              ) : (
                <>
                  <Cpu size={18} />
                  <span>Analyze Image</span>
                </>
              )}
            </button>

            {analyzing && (
              <div className="analysis-progress-container">
                <div className="progress-bar-track">
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${((analysisStep + 1) / analysisSteps.length) * 100}%` }}
                  />
                </div>
                <span className="progress-step-text">
                  {analysisSteps[analysisStep]}
                </span>
              </div>
            )}
          </div>

          {/* Scientific Disclaimer */}
          <div className="technical-disclaimer-box">
            <ShieldAlert size={14} className="text-blue" />
            <p>
              <strong>Evaluation Note:</strong> This prototype showcases the analytical workflow for NDRF decision-makers. In operational deployments, this interfaces directly with automated ISRO / NRSC & Sentinel Hub pipelines.
            </p>
          </div>
        </div>

        {/* Right Column: Image Preview & Results */}
        <div className="analysis-preview-card">
          <div className="preview-header-bar">
            <h3 className="card-subheading">2. Image Preview & Inundation Extraction</h3>

            {analysisResult && (
              <div className="view-mode-toggle">
                <button
                  type="button"
                  className={`btn-view-toggle ${viewMode === 'original' ? 'active' : ''}`}
                  onClick={() => setViewMode('original')}
                >
                  Original Scene
                </button>
                <button
                  type="button"
                  className={`btn-view-toggle ${viewMode === 'mask' ? 'active' : ''}`}
                  onClick={() => setViewMode('mask')}
                >
                  Extracted Inundation Mask
                </button>
              </div>
            )}
          </div>

          {/* Visual Container */}
          <div className="image-display-frame">
            {imagePreview ? (
              <div className="image-viewport-wrapper">
                <img
                  src={imagePreview}
                  alt="Satellite Flood Observation"
                  className="satellite-source-image"
                />

                {/* Simulated Inundation Extraction Mask Overlay */}
                {analysisResult && viewMode === 'mask' && (
                  <div className="inundation-mask-overlay">
                    <div className="mask-legend-chip">
                      <span className="color-pip bg-cyan"></span>
                      <span>Extracted Flood Water (SAR/NDWI Index &gt; 0.35)</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="preview-empty-state">
                <Satellite size={48} className="empty-icon" />
                <p>No satellite imagery loaded. Please choose a preset or upload an image.</p>
              </div>
            )}
          </div>

          {/* Result Output Section */}
          {analysisResult && (
            <div className="analysis-results-section" id="analysis-results">
              <div className="results-badge-row">
                <span className="result-status-tag">
                  <CheckCircle2 size={14} /> Analysis Complete (Demonstration)
                </span>
                <span className="confidence-tag">
                  Confidence Score: <strong>{analysisResult.confidenceScore}</strong>
                </span>
              </div>

              <div className="results-metrics-grid">
                <div className="res-card">
                  <span className="res-label">Detected Flood Inundation</span>
                  <span className="res-val highlight-blue">
                    {analysisResult.detectedInundatedArea}
                  </span>
                  <span className="res-sub">Surface area under water</span>
                </div>

                <div className="res-card">
                  <span className="res-label">Water Coverage Ratio</span>
                  <span className="res-val highlight-orange">
                    {analysisResult.waterSurfaceRatio}
                  </span>
                  <span className="res-sub">Of total image footprint</span>
                </div>

                <div className="res-card">
                  <span className="res-label">Flood Severity Assessment</span>
                  <span className={`severity-chip-pill severity-${analysisResult.severityLevel.toLowerCase()}`}>
                    {analysisResult.severityLevel} Risk
                  </span>
                  <span className="res-sub">Inundation threshold index</span>
                </div>
              </div>

              <div className="results-technical-note">
                <div className="tech-row">
                  <span className="tech-k">Applied Algorithm:</span>
                  <span className="tech-v">{analysisResult.algorithm}</span>
                </div>
                <div className="tech-row">
                  <span className="tech-k">Habitation Vulnerability:</span>
                  <span className="tech-v">{analysisResult.settlementsDetected}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
