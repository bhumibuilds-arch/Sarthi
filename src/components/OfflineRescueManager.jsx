import React, { useState, useEffect } from 'react';
import {
  Wifi,
  WifiOff,
  Download,
  Database,
  Camera,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UploadCloud,
  FileText,
  MapPin,
  RefreshCw,
  HardDrive,
  Trash2,
  Image,
  Info,
  Check,
  Eye,
  AlertOctagon,
  Shield
} from 'lucide-react';
import { FLOOD_REGIONS } from '../data/floodData';
import { fetchOfflinePackage } from '../utils/alertNotificationService';
import {
  saveOfflinePackage,
  getAllOfflinePackages,
  deleteOfflinePackage,
  saveFieldReportLocally,
  getAllFieldReports,
  synchronizePendingReports,
  estimateStorageUsage,
  deleteFieldReport
} from '../utils/offlineStorage';

export function OfflineRescueManager({
  currentRegionId = 'assam',
  isSimulatedOffline,
  onToggleSimulatedOffline,
  onSyncComplete
}) {
  const [selectedDownloadRegion, setSelectedDownloadRegion] = useState(currentRegionId);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadStatusText, setDownloadStatusText] = useState('');
  const [downloadError, setDownloadError] = useState(null);

  const [offlinePackages, setOfflinePackages] = useState([]);
  const [fieldReports, setFieldReports] = useState([]);
  const [storageEstimate, setStorageEstimate] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState(null);

  // Field Report Form State
  const [scoutName, setScoutName] = useState('Havildar P. Gogoi (1st Bn NDRF)');
  const [roadName, setRoadName] = useState('NH-715 Kaziranga Arterial Link');
  const [observedCondition, setObservedCondition] = useState('water_present');
  const [waterDepthObs, setWaterDepthObs] = useState('0.45m standing water on road shoulders across 250m');
  const [passability, setPassability] = useState('High-clearance rescue trucks only');
  const [gpsCoords, setGpsCoords] = useState({ lat: 26.2415, lng: 92.3524, accuracy: 6 });
  const [isAcquiringGps, setIsAcquiringGps] = useState(false);
  const [photoBase64, setPhotoBase64] = useState(null);
  const [formSaveSuccess, setFormSaveSuccess] = useState(null);
  const [selectedViewPhoto, setSelectedViewPhoto] = useState(null);

  // Load existing offline packages & field reports from IndexedDB
  const refreshLocalData = async () => {
    try {
      const [pkgs, reports, storage] = await Promise.all([
        getAllOfflinePackages(),
        getAllFieldReports(),
        estimateStorageUsage()
      ]);
      setOfflinePackages(pkgs || []);
      setFieldReports(reports || []);
      setStorageEstimate(storage);
    } catch (e) {
      console.warn('Error loading local offline data:', e);
    }
  };

  useEffect(() => {
    refreshLocalData();
  }, []);

  // Handle Acquire Device GPS
  const handleAcquireGps = () => {
    if (!navigator.geolocation) {
      alert('Device geolocation API is not supported in this browser.');
      return;
    }
    setIsAcquiringGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsCoords({
          lat: Number(position.coords.latitude.toFixed(5)),
          lng: Number(position.coords.longitude.toFixed(5)),
          accuracy: Math.round(position.coords.accuracy)
        });
        setIsAcquiringGps(false);
      },
      (err) => {
        console.warn('GPS position error or permission denied:', err);
        // Fallback to region center
        const reg = FLOOD_REGIONS[selectedDownloadRegion] || FLOOD_REGIONS.assam;
        setGpsCoords({
          lat: reg.center[0],
          lng: reg.center[1],
          accuracy: 25
        });
        setIsAcquiringGps(false);
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  // Handle Photo File Upload
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      alert('Photo size exceeds 4MB. Please choose a smaller image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvt) => {
      setPhotoBase64(uploadEvt.target.result);
    };
    reader.readAsDataURL(file);
  };

  // Pre-Download Area for Offline Rescue
  const handleDownloadArea = async () => {
    setIsDownloading(true);
    setDownloadProgress(10);
    setDownloadError(null);
    setDownloadStatusText('Connecting to central GIS server...');

    try {
      await new Promise((r) => setTimeout(r, 400));
      setDownloadProgress(35);
      setDownloadStatusText('Fetching vector inundation polygons & watercourses...');

      // Download package from backend
      const pkg = await fetchOfflinePackage(selectedDownloadRegion);

      setDownloadProgress(65);
      setDownloadStatusText('Packaging road network geometries & precalculated routes...');
      await new Promise((r) => setTimeout(r, 450));

      setDownloadProgress(85);
      setDownloadStatusText('Writing vector bundles into browser IndexedDB...');

      await saveOfflinePackage(pkg);

      setDownloadProgress(100);
      setDownloadStatusText('Area successfully downloaded and ready for offline rescue!');
      await new Promise((r) => setTimeout(r, 400));
      await refreshLocalData();
    } catch (err) {
      console.error('Download area failed:', err);
      setDownloadError(err.message || 'Failed to download regional package.');
    } finally {
      setIsDownloading(false);
    }
  };

  // Delete downloaded package
  const handleDeletePackage = async (regionId) => {
    if (window.confirm(`Remove offline map and data for ${regionId}?`)) {
      await deleteOfflinePackage(regionId);
      await refreshLocalData();
    }
  };

  // Submit Offline Field Report
  const handleSaveFieldReport = async (e) => {
    e.preventDefault();
    if (!roadName) {
      alert('Please specify a road or settlement name.');
      return;
    }

    const reg = FLOOD_REGIONS[selectedDownloadRegion] || FLOOD_REGIONS.assam;
    const reportObj = {
      regionId: reg.id,
      regionName: reg.name,
      roadName,
      observedRoadCondition: observedCondition,
      floodObservations: waterDepthObs,
      passability,
      scoutName,
      latitude: gpsCoords.lat,
      longitude: gpsCoords.lng,
      gpsAccuracyMeters: gpsCoords.accuracy,
      photoBase64,
      isHumanVerified: true,
      syncStatus: isSimulatedOffline ? 'saved_offline' : 'pending'
    };

    try {
      const saved = await saveFieldReportLocally(reportObj);
      setFormSaveSuccess(`Report ${saved.reportId} saved successfully in local IndexedDB!`);
      // Reset some fields
      setWaterDepthObs('');
      setPhotoBase64(null);
      await refreshLocalData();

      // If online, try auto-sync
      if (!isSimulatedOffline) {
        handleSyncReports();
      }

      setTimeout(() => setFormSaveSuccess(null), 5000);
    } catch (err) {
      alert(`Error saving report locally: ${err.message}`);
    }
  };

  // Synchronize Pending Reports
  const handleSyncReports = async () => {
    if (isSimulatedOffline) {
      alert('Cannot synchronize while Simulated Offline Mode is active. Please restore connectivity first.');
      return;
    }

    setIsSyncing(true);
    setSyncStatusMsg('Synchronizing pending field reports with central command...');

    try {
      const res = await synchronizePendingReports('/api');
      if (res.success) {
        setSyncStatusMsg(`Sync complete! ${res.syncedCount} field report(s) uploaded to NDRF control room.`);
        if (onSyncComplete) onSyncComplete();
      } else {
        setSyncStatusMsg(`Sync warning: ${res.error || 'Check network connection'}`);
      }
      await refreshLocalData();
      setTimeout(() => setSyncStatusMsg(null), 4500);
    } catch (err) {
      setSyncStatusMsg(`Sync error: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Delete a local report
  const handleDeleteReport = async (reportId) => {
    await deleteFieldReport(reportId);
    await refreshLocalData();
  };

  const pendingCount = fieldReports.filter((r) => r.syncStatus !== 'synced').length;
  const isRegionReady = offlinePackages.some((p) => p.regionId === selectedDownloadRegion);

  return (
    <div className="offline-rescue-manager-container">
      {/* Connectivity Status Banner */}
      <div className={`connectivity-status-card ${isSimulatedOffline ? 'status-card-offline' : 'status-card-online'}`}>
        <div className="connectivity-info-left">
          <div className="connectivity-icon-wrap">
            {isSimulatedOffline ? (
              <WifiOff size={24} className="text-red" />
            ) : (
              <Wifi size={24} className="text-green" />
            )}
          </div>
          <div>
            <div className="conn-title-row">
              <span className={`conn-state-pill ${isSimulatedOffline ? 'pill-offline' : 'pill-online'}`}>
                {isSimulatedOffline ? 'OFFLINE MODE (FIELD DISCONNECTED)' : 'ONLINE (NDRF CENTRAL DISPATCH)'}
              </span>
              {pendingCount > 0 && (
                <span className="pill-pending-sync">
                  SYNC PENDING: {pendingCount} REPORT(S)
                </span>
              )}
            </div>
            <p className="conn-desc">
              {isSimulatedOffline
                ? 'Internet connection severed. Tactical map rendering from IndexedDB vector cache. Field reports will be stored locally.'
                : 'Full two-way telemetry connected. Automated satellite ingestion and immediate cloud sync active.'}
            </p>
          </div>
        </div>

        <div className="connectivity-actions-right">
          <button
            type="button"
            className={`btn-toggle-offline ${isSimulatedOffline ? 'btn-reconnect' : 'btn-disconnect'}`}
            onClick={onToggleSimulatedOffline}
          >
            {isSimulatedOffline ? (
              <>
                <Wifi size={15} />
                <span>Restore Online Connection</span>
              </>
            ) : (
              <>
                <WifiOff size={15} />
                <span>Simulate Field Disconnect (Go Offline)</span>
              </>
            )}
          </button>

          {pendingCount > 0 && (
            <button
              type="button"
              className="btn-sync-trigger"
              onClick={handleSyncReports}
              disabled={isSyncing || isSimulatedOffline}
              title={isSimulatedOffline ? 'Reconnect to sync' : 'Upload reports to server'}
            >
              <UploadCloud size={15} className={isSyncing ? 'spin-anim' : ''} />
              <span>{isSyncing ? 'Syncing...' : `Sync Pending (${pendingCount})`}</span>
            </button>
          )}
        </div>
      </div>

      {syncStatusMsg && (
        <div className="sync-feedback-banner">
          <CheckCircle2 size={16} className="text-blue" />
          <span>{syncStatusMsg}</span>
        </div>
      )}

      {/* Grid: Left = Pre-Download Area, Right = Field Reporting Form */}
      <div className="offline-ops-grid">
        {/* LEFT COLUMN: Pre-Download Operational Area */}
        <div className="ops-card predownload-card">
          <div className="ops-card-header">
            <div className="ops-card-title-group">
              <Download size={18} className="text-blue" />
              <div>
                <h3 className="ops-card-title">Offline Rescue Area Preparation</h3>
                <p className="ops-card-sub">Pre-download vector maps and road risks while internet is available</p>
              </div>
            </div>
            {isRegionReady && (
              <span className="ready-badge-chip">
                <Check size={12} /> Ready for Offline Use
              </span>
            )}
          </div>

          <div className="predownload-body">
            <div className="form-group">
              <label className="form-label" htmlFor="dl-region">Target Operational Sector / District:</label>
              <select
                id="dl-region"
                className="form-control"
                value={selectedDownloadRegion}
                onChange={(e) => setSelectedDownloadRegion(e.target.value)}
              >
                {Object.values(FLOOD_REGIONS).map((reg) => (
                  <option key={reg.id} value={reg.id}>
                    {reg.name} ({reg.district})
                  </option>
                ))}
              </select>
            </div>

            {/* Included Layers Checklist */}
            <div className="layers-checklist-box">
              <span className="checklist-heading">Data Layers Bundled in Download Package:</span>
              <div className="checklist-items-grid">
                <div className="chk-item">
                  <CheckCircle2 size={13} className="text-green" />
                  <span>Sentinel-1 SAR Vector Flood Polygons</span>
                </div>
                <div className="chk-item">
                  <CheckCircle2 size={13} className="text-green" />
                  <span>National & State Highway Vectors</span>
                </div>
                <div className="chk-item">
                  <CheckCircle2 size={13} className="text-green" />
                  <span>Affected Settlement Geometries & Population</span>
                </div>
                <div className="chk-item">
                  <CheckCircle2 size={13} className="text-green" />
                  <span>NDRF Staging Depots, Boat Launch Hubs & Shelters</span>
                </div>
                <div className="chk-item">
                  <CheckCircle2 size={13} className="text-green" />
                  <span>Precalculated Emergency Routing Corridors</span>
                </div>
                <div className="chk-item">
                  <CheckCircle2 size={13} className="text-green" />
                  <span>Offline Emergency Directory & SOP Playbooks</span>
                </div>
              </div>
            </div>

            {/* Download Progress Bar */}
            {isDownloading && (
              <div className="download-progress-wrap">
                <div className="progress-bar-rail">
                  <div className="progress-bar-fill" style={{ width: `${downloadProgress}%` }} />
                </div>
                <div className="progress-status-row">
                  <span>{downloadStatusText}</span>
                  <strong>{downloadProgress}%</strong>
                </div>
              </div>
            )}

            {downloadError && (
              <div className="download-error-box">
                <AlertTriangle size={15} />
                <span>{downloadError}</span>
              </div>
            )}

            {/* Download Action Button */}
            <div className="predownload-actions-row">
              <button
                type="button"
                className="btn-download-primary"
                onClick={handleDownloadArea}
                disabled={isDownloading || isSimulatedOffline}
              >
                <Download size={16} />
                <span>
                  {isDownloading
                    ? 'Downloading Package...'
                    : isRegionReady
                    ? 'Re-Download & Update Area Package'
                    : 'Download Area for Offline Rescue'}
                </span>
              </button>

              <span className="storage-hint-text">
                Approx. Vector Package: ~1.8 MB (IndexedDB)
              </span>
            </div>

            {/* OpenStreetMap Compliance Callout */}
            <div className="osm-compliance-callout">
              <Shield size={15} className="text-blue" />
              <div>
                <strong>OpenStreetMap Usage Policy Compliance:</strong> To respect OpenStreetMap tile caching policies, our offline implementation does not bulk-scrape raster tiles. The application stores GeoJSON vector geometries directly in browser IndexedDB, rendering emergency road vectors and inundation polygons on a canvas grid when offline.
              </div>
            </div>

            {/* Downloaded Packages Summary Table */}
            <div className="downloaded-pkgs-list">
              <h4 className="pkgs-list-title">
                <Database size={14} className="text-blue" />
                Downloaded Offline Packages in Browser Storage ({offlinePackages.length})
              </h4>

              {offlinePackages.length === 0 ? (
                <p className="no-pkgs-text">No operational area has been pre-downloaded yet.</p>
              ) : (
                <div className="pkgs-mini-cards">
                  {offlinePackages.map((pkg) => (
                    <div key={pkg.regionId} className="pkg-mini-card">
                      <div className="pkg-card-left">
                        <strong>{pkg.regionName}</strong>
                        <div className="pkg-meta-line">
                          <span>Updated: {new Date(pkg.downloadTimestamp || pkg.savedAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{((pkg.approxSizeBytes || 18000) / 1024).toFixed(1)} KB</span>
                          <span>•</span>
                          <span className="text-green">Offline Ready</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-remove-pkg"
                        onClick={() => handleDeletePackage(pkg.regionId)}
                        title="Remove downloaded package"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Offline Field Reporting Form */}
        <div className="ops-card field-report-card">
          <div className="ops-card-header">
            <div className="ops-card-title-group">
              <FileText size={18} className="text-orange" />
              <div>
                <h3 className="ops-card-title">Offline Field Reconnaissance Report</h3>
                <p className="ops-card-sub">Record ground truth road conditions without internet connection</p>
              </div>
            </div>
            <span className="field-scout-badge">Field Scout Mode</span>
          </div>

          <form className="field-report-form" onSubmit={handleSaveFieldReport}>
            {formSaveSuccess && (
              <div className="form-save-banner">
                <CheckCircle2 size={16} className="text-green" />
                <span>{formSaveSuccess}</span>
              </div>
            )}

            <div className="form-two-col">
              <div className="form-group">
                <label className="form-label" htmlFor="scout-name">Scout Name / Unit ID:</label>
                <input
                  id="scout-name"
                  type="text"
                  className="form-control"
                  value={scoutName}
                  onChange={(e) => setScoutName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="road-name-input">Road Corridor / Landmark:</label>
                <input
                  id="road-name-input"
                  type="text"
                  className="form-control"
                  value={roadName}
                  onChange={(e) => setRoadName(e.target.value)}
                  placeholder="e.g. NH-715 Km 46 or Laharighat Dyke"
                  required
                />
              </div>
            </div>

            {/* GPS Coordinates & Acquisition Button */}
            <div className="form-group gps-group-box">
              <div className="gps-header-row">
                <label className="form-label">
                  <MapPin size={13} className="text-blue" />
                  <span>Observed GPS Location:</span>
                </label>
                <button
                  type="button"
                  className="btn-acquire-gps"
                  onClick={handleAcquireGps}
                  disabled={isAcquiringGps}
                >
                  <RefreshCw size={12} className={isAcquiringGps ? 'spin-anim' : ''} />
                  <span>{isAcquiringGps ? 'Reading GPS...' : 'Acquire Device GPS'}</span>
                </button>
              </div>
              <div className="gps-values-row">
                <span className="gps-val">Lat: <strong>{gpsCoords.lat}</strong></span>
                <span className="gps-val">Lng: <strong>{gpsCoords.lng}</strong></span>
                <span className="gps-val accuracy-pill">Acc: ±{gpsCoords.accuracy}m</span>
              </div>
              <span className="gps-notice-text">
                *GPS hardware operates independently from cellular internet. Works offline with open sky.
              </span>
            </div>

            <div className="form-two-col">
              {/* Observed Road Condition */}
              <div className="form-group">
                <label className="form-label" htmlFor="observed-condition-select">Observed Road Surface Condition:</label>
                <select
                  id="observed-condition-select"
                  className="form-control select-condition"
                  value={observedCondition}
                  onChange={(e) => setObservedCondition(e.target.value)}
                >
                  <option value="open">Open (No Flooding)</option>
                  <option value="water_present">Water Present (Shoulder Submergence)</option>
                  <option value="potentially_blocked">Potentially Blocked (&gt;0.4m Standing Water)</option>
                  <option value="confirmed_closed">Confirmed Closed (Breached / Impassable)</option>
                  <option value="unknown">Unknown / Inaccessible for Inspection</option>
                </select>
              </div>

              {/* Passability Assessment */}
              <div className="form-group">
                <label className="form-label" htmlFor="passability-select">Passable Vehicle Category:</label>
                <select
                  id="passability-select"
                  className="form-control"
                  value={passability}
                  onChange={(e) => setPassability(e.target.value)}
                >
                  <option value="All vehicles">All vehicles (Light & Heavy)</option>
                  <option value="High-clearance rescue trucks only">High-clearance rescue trucks only</option>
                  <option value="Tractor / Agricultural machinery only">Tractor / Agricultural machinery only</option>
                  <option value="Inflatable motorboats only">Inflatable motorboats only</option>
                  <option value="Completely Impassable">Completely Impassable</option>
                </select>
              </div>
            </div>

            {/* Observations Text */}
            <div className="form-group">
              <label className="form-label" htmlFor="flood-obs-text">Flood & Structural Observations:</label>
              <textarea
                id="flood-obs-text"
                className="form-control textarea-obs"
                rows="2"
                value={waterDepthObs}
                onChange={(e) => setWaterDepthObs(e.target.value)}
                placeholder="Observed depth, flow velocity, debris, or bridge damage..."
              />
            </div>

            {/* Photo Attachment (Optional) */}
            <div className="form-group photo-upload-box">
              <label className="form-label" htmlFor="photo-upload-input">
                <Camera size={14} className="text-blue" />
                <span>Attach Ground Truth Photo (Saved in IndexedDB):</span>
              </label>
              <div className="photo-actions-row">
                <input
                  id="photo-upload-input"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="file-input-hidden"
                />
                <label htmlFor="photo-upload-input" className="btn-browse-photo">
                  <Image size={14} />
                  <span>{photoBase64 ? 'Change Photo' : 'Capture or Upload Photo'}</span>
                </label>
                {photoBase64 && (
                  <span className="photo-attached-tag">
                    <CheckCircle2 size={13} className="text-green" /> Photo Encoded (~{(photoBase64.length / 1024).toFixed(0)} KB)
                  </span>
                )}
              </div>
              {photoBase64 && (
                <div className="photo-preview-thumb">
                  <img src={photoBase64} alt="Reconnaissance preview" />
                  <button
                    type="button"
                    className="btn-remove-thumb"
                    onClick={() => setPhotoBase64(null)}
                  >
                    &times;
                  </button>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="form-submit-row">
              <button type="submit" className="btn-save-report-offline">
                <HardDrive size={16} />
                <span>Save Field Report Locally (Offline)</span>
              </button>
              <span className="offline-guarantee-text">
                Persisted in browser IndexedDB. Zero internet required.
              </span>
            </div>
          </form>
        </div>
      </div>

      {/* BOTTOM SECTION: Synced & Pending Field Reports Table */}
      <div className="field-reports-list-card">
        <div className="reports-table-top-bar">
          <div className="table-heading-group">
            <FileText size={18} className="text-blue" />
            <div>
              <h3 className="reports-table-heading">Field Reports & Synchronization Log</h3>
              <p className="reports-table-sub">
                Audit trail of scout observations created in the field and synchronized with central command
              </p>
            </div>
          </div>

          <div className="table-actions-right">
            {pendingCount > 0 && (
              <button
                type="button"
                className="btn-sync-action-small"
                onClick={handleSyncReports}
                disabled={isSyncing || isSimulatedOffline}
              >
                <UploadCloud size={14} />
                <span>Sync {pendingCount} Pending</span>
              </button>
            )}
            <button
              type="button"
              className="btn-refresh-list"
              onClick={refreshLocalData}
              title="Refresh local list"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        {fieldReports.length === 0 ? (
          <div className="no-reports-box">
            <p>No offline field reports recorded yet. Use the form above to log road inspections.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="ndrf-table field-reports-table">
              <thead>
                <tr>
                  <th>Report ID & Time</th>
                  <th>Scout Unit</th>
                  <th>Corridor / Landmark</th>
                  <th>Condition</th>
                  <th>Passability</th>
                  <th>GPS Coordinates</th>
                  <th>Photo</th>
                  <th>Sync Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {fieldReports.map((report) => (
                  <tr key={report.reportId} className={`report-row-${report.syncStatus}`}>
                    <td>
                      <div className="mono-id"><strong>{report.reportId}</strong></div>
                      <span className="text-xs text-muted">{report.createdAt}</span>
                    </td>
                    <td>
                      <span className="scout-name">{report.scoutName}</span>
                    </td>
                    <td>
                      <strong>{report.roadName}</strong>
                    </td>
                    <td>
                      <span className={`road-status-pill road-${report.observedRoadCondition}`}>
                        {report.observedRoadCondition.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className="text-xs">{report.passability}</span>
                    </td>
                    <td>
                      <span className="mono text-xs">{report.latitude}, {report.longitude}</span>
                    </td>
                    <td>
                      {report.photoBase64 ? (
                        <button
                          type="button"
                          className="btn-thumb-view"
                          onClick={() => setSelectedViewPhoto(report.photoBase64)}
                          title="View attached photo"
                        >
                          <Image size={14} />
                          <span>View</span>
                        </button>
                      ) : (
                        <span className="text-muted text-xs">—</span>
                      )}
                    </td>
                    <td>
                      <span className={`sync-status-badge sync-${report.syncStatus}`}>
                        {report.syncStatus === 'synced' && <Check size={11} />}
                        {report.syncStatus === 'saved_offline' && <HardDrive size={11} />}
                        {report.syncStatus === 'pending' && <Clock size={11} />}
                        {report.syncStatus.replace('_', ' ').toUpperCase()}
                      </span>
                      {report.syncedAt && (
                        <span className="synced-at-label text-xs">At {report.syncedAt}</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-del-report"
                        onClick={() => handleDeleteReport(report.reportId)}
                        title="Delete report"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Photo Modal */}
      {selectedViewPhoto && (
        <div className="modal-backdrop" onClick={() => setSelectedViewPhoto(null)}>
          <div className="modal-container photo-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-toolbar">
              <h3>Field Reconnaissance Photo</h3>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setSelectedViewPhoto(null)}
              >
                &times;
              </button>
            </div>
            <div className="photo-modal-body">
              <img src={selectedViewPhoto} alt="Field observation" className="modal-full-photo" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
