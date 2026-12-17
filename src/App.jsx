import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { SummaryMetrics } from './components/SummaryMetrics';
import { FloodMap } from './components/FloodMap';
import { SatelliteAnalysis } from './components/SatelliteAnalysis';
import { AlertsPanel } from './components/AlertsPanel';
import { RescueSupport } from './components/RescueSupport';
import { ReportModal } from './components/ReportModal';
import { AuthorityNotificationsPanel } from './components/AuthorityNotificationsPanel';
import { AlertDetailModal } from './components/AlertDetailModal';
import { AuthorityConfigModal } from './components/AuthorityConfigModal';
import { DemoScenarioToolbar } from './components/DemoScenarioToolbar';
import { RescueRoutePlanner } from './components/RescueRoutePlanner';
import { OfflineRescueManager } from './components/OfflineRescueManager';
import { FLOOD_REGIONS } from './data/floodData';
import { generateReportData } from './utils/reportGenerator';
import {
  fetchIncidents,
  fetchServerStatus,
  createOrUpdateIncident,
  acknowledgeIncident,
  resolveIncident,
  triggerDemoScenario,
  resetDemoScenario
} from './utils/alertNotificationService';
import {
  getPendingFieldReports,
  synchronizePendingReports,
  getAllOfflinePackages
} from './utils/offlineStorage';
import {
  Map,
  Satellite,
  Shield,
  FileText,
  Info,
  AlertTriangle,
  Radio,
  Bell,
  Compass,
  Wifi,
  WifiOff,
  UploadCloud,
  Navigation,
  HardDrive,
  Route,
  ChevronRight
} from 'lucide-react';
import './App.css';

export function App() {
  const [selectedRegionId, setSelectedRegionId] = useState('assam');
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'routes_offline' | 'alerts' | 'analysis' | 'architecture'
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [selectedDetailIncident, setSelectedDetailIncident] = useState(null);
  const [latestAnalysisResult, setLatestAnalysisResult] = useState(null);

  const [incidents, setIncidents] = useState([]);
  const [serverStatus, setServerStatus] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [isRunningDemo, setIsRunningDemo] = useState(false);

  // Feature 1 & 2: Routing & Offline State
  const [activeRescueRoute, setActiveRescueRoute] = useState(null);
  const [routeOrigin, setRouteOrigin] = useState(null);
  const [routeDestination, setRouteDestination] = useState(null);
  const [preselectedRouteIncident, setPreselectedRouteIncident] = useState(null);
  const [isSimulatedOffline, setIsSimulatedOffline] = useState(false);
  const [isDeviceOnline, setIsDeviceOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [downloadedPackagesCount, setDownloadedPackagesCount] = useState(0);

  const alertsSectionRef = useRef(null);
  const routeSectionRef = useRef(null);

  const currentRegion = FLOOD_REGIONS[selectedRegionId] || FLOOD_REGIONS.assam;

  // Load initial incidents, server status, and offline storage stats
  useEffect(() => {
    async function loadInitial() {
      const [incidentList, status, pendingReports, pkgs] = await Promise.all([
        fetchIncidents(),
        fetchServerStatus(),
        getPendingFieldReports().catch(() => []),
        getAllOfflinePackages().catch(() => [])
      ]);
      setIncidents(incidentList || []);
      setServerStatus(status);
      setPendingSyncCount(pendingReports?.length || 0);
      setDownloadedPackagesCount(pkgs?.length || 0);
    }
    loadInitial();
  }, []);

  // Monitor connectivity changes & execute automatic synchronization when online returns
  useEffect(() => {
    const handleOnline = async () => {
      setIsDeviceOnline(true);
      if (!isSimulatedOffline) {
        showToast('Internet connection restored. Synchronizing pending offline field reports...');
        try {
          const res = await synchronizePendingReports('/api');
          if (res.success && res.syncedCount > 0) {
            showToast(`Auto-Sync Success: ${res.syncedCount} field report(s) uploaded to Central NDRF.`);
          }
          const pending = await getPendingFieldReports().catch(() => []);
          setPendingSyncCount(pending.length);
        } catch (e) {
          console.warn('Auto sync on online event failed:', e);
        }
      }
    };

    const handleOffline = () => {
      setIsDeviceOnline(false);
      showToast('Device network lost. Switched to Offline Rescue Mode.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [isSimulatedOffline]);

  // Handle "Find Best Rescue Route" action from alerts or overview
  const handlePlanRescueRoute = (incident) => {
    if (incident?.regionId && FLOOD_REGIONS[incident.regionId]) {
      setSelectedRegionId(incident.regionId);
    }
    setPreselectedRouteIncident(incident);
    setActiveTab('routes_offline');
    showToast(`Rescue Route Planner loaded for target: ${incident?.title || 'Emergency Site'}`);
  };

  // Handle "View Full Route on Interactive Map"
  const handleFocusRouteOnMap = (route) => {
    setActiveRescueRoute(route);
    setActiveTab('dashboard');
    showToast(`Tactical Map centered on Route ${route.shortLabel}.`);
    setTimeout(() => {
      window.scrollTo({ top: 350, behavior: 'smooth' });
    }, 150);
  };

  // Automatic Alert Rule Engine:
  // Evaluates region severity & road accessibility when region changes or analysis is run
  useEffect(() => {
    async function evaluateAutoRules() {
      if (!currentRegion) return;

      // Rule 1: High Severity Region Alert
      if (currentRegion.severity === 'High') {
        const floodIncidentKey = `${currentRegion.id}-flood-high-severity`;
        const alreadyExists = incidents.some(
          (i) => i.incidentKey === floodIncidentKey && i.status !== 'resolved'
        );

        if (!alreadyExists) {
          const autoAlert = {
            incidentKey: floodIncidentKey,
            regionId: currentRegion.id,
            regionName: currentRegion.name,
            district: currentRegion.district,
            title: `High Flood Inundation Alert — ${currentRegion.district}`,
            severity: 'High',
            category: 'flood_inundation',
            description: `Automated detection: Satellite SAR thresholding indicates ${currentRegion.affectedAreaKm2} km² inundated. Basin: ${currentRegion.primaryRiver}.`,
            isHumanVerified: false,
            verificationNote: 'Space-based preliminary threshold. Ground reconnaissance required.',
            recommendedAction: currentRegion.responsePriority.summary,
            assignedAuthority: currentRegion.authority ? {
              id: currentRegion.authority.id,
              name: currentRegion.authority.authorityName,
              email: currentRegion.authority.email,
              phone: currentRegion.authority.phone
            } : null
          };

          const created = await createOrUpdateIncident(autoAlert);
          if (created) {
            setIncidents((prev) => {
              if (prev.some((p) => p.id === created.id)) return prev;
              return [created, ...prev];
            });
            showToast(`Auto-Alert Dispatched: High severity flood detected in ${currentRegion.district}`);
          }
        }
      }

      // Rule 2: Road Accessibility Alert
      if (currentRegion.roads && currentRegion.roads.length > 0) {
        for (const road of currentRegion.roads) {
          if (road.status === 'potentially_affected' || road.status === 'confirmed_closed') {
            const roadKey = `${currentRegion.id}-road-${road.id}`;
            const exists = incidents.some((i) => i.incidentKey === roadKey && i.status !== 'resolved');

            if (!exists) {
              const roadAlert = {
                incidentKey: roadKey,
                regionId: currentRegion.id,
                regionName: currentRegion.name,
                district: currentRegion.district,
                title: road.status === 'confirmed_closed'
                  ? `CRITICAL ACCESS: Confirmed Closure on ${road.name}`
                  : `ROAD ADVISORY: Potential Inundation on ${road.name}`,
                severity: road.status === 'confirmed_closed' ? 'High' : 'Moderate',
                category: 'road_accessibility',
                description: road.verificationNote,
                roadId: road.id,
                roadName: `${road.name} (${road.routeNumber || 'Link'})`,
                roadStatus: road.status,
                isHumanVerified: road.isHumanVerified,
                verificationNote: road.verificationNote,
                recommendedAction: road.priority,
                assignedAuthority: currentRegion.authority ? {
                  id: currentRegion.authority.id,
                  name: currentRegion.authority.authorityName,
                  email: currentRegion.authority.email,
                  phone: currentRegion.authority.phone
                } : null
              };

              const created = await createOrUpdateIncident(roadAlert);
              if (created) {
                setIncidents((prev) => {
                  if (prev.some((p) => p.id === created.id)) return prev;
                  return [created, ...prev];
                });
              }
            }
          }
        }
      }
    }

    evaluateAutoRules();
  }, [selectedRegionId, currentRegion]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const handleOpenReport = () => {
    setIsReportOpen(true);
  };

  const handleCloseReport = () => {
    setIsReportOpen(false);
  };

  const handleScrollToAlerts = () => {
    setActiveTab('dashboard');
    setTimeout(() => {
      alertsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // Acknowledge Incident Action
  const handleAcknowledge = async (incidentId) => {
    const updated = await acknowledgeIncident(incidentId);
    if (updated) {
      setIncidents((prev) => prev.map((item) => (item.id === incidentId ? updated : item)));
      if (selectedDetailIncident?.id === incidentId) {
        setSelectedDetailIncident(updated);
      }
      showToast(`Incident ${incidentId} marked as Acknowledged.`);
    }
  };

  // Resolve Incident Action
  const handleResolve = async (incidentId) => {
    const updated = await resolveIncident(incidentId);
    if (updated) {
      setIncidents((prev) => prev.map((item) => (item.id === incidentId ? updated : item)));
      if (selectedDetailIncident?.id === incidentId) {
        setSelectedDetailIncident(updated);
      }
      showToast(`Incident ${incidentId} marked as Resolved.`);
    }
  };

  // Trigger Demo Scenario Action
  const handleTriggerDemoScenario = async () => {
    setIsRunningDemo(true);
    // Switch to Assam
    setSelectedRegionId('assam');

    const demoIncident = await triggerDemoScenario();
    if (demoIncident) {
      setIncidents((prev) => {
        const filtered = prev.filter((i) => i.incidentKey !== demoIncident.incidentKey);
        return [demoIncident, ...filtered];
      });
      showToast('Demo Alert Triggered: High Flood Surge & NH-715 Blockage dispatched to NDRF 1st Bn!');
    }
    setIsRunningDemo(false);
  };

  // Reset Demo Scenario Action
  const handleResetDemo = async () => {
    setIsRunningDemo(true);
    const restored = await resetDemoScenario();
    setIncidents(restored || []);
    showToast('Demo incidents restored to clean baseline state.');
    setIsRunningDemo(false);
  };

  const activeAlertCount = incidents.filter((i) => i.status !== 'resolved').length;
  const currentReportData = generateReportData(currentRegion, latestAnalysisResult, incidents);

  return (
    <div className="floodwatch-app">
      {/* Top Header */}
      <Header
        regions={FLOOD_REGIONS}
        selectedRegionId={selectedRegionId}
        onSelectRegion={setSelectedRegionId}
        onOpenReport={handleOpenReport}
        onOpenConfig={() => setIsConfigOpen(true)}
        alertCount={activeAlertCount}
        onScrollToAlerts={handleScrollToAlerts}
      />

      {/* Navigation Sub-Bar */}
      <nav className="ndrf-subnav">
        <div className="subnav-container">
          <div className="nav-tabs-group">
            <button
              type="button"
              className={`nav-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <Map size={16} />
              <span>Inundation Dashboard & Map</span>
            </button>
            <button
              type="button"
              className={`nav-tab-btn ${activeTab === 'routes_offline' ? 'active' : ''}`}
              onClick={() => setActiveTab('routes_offline')}
            >
              <Compass size={16} />
              <span>Rescue Route & Offline Ops</span>
              {isSimulatedOffline ? (
                <span className="tab-pill-offline">OFFLINE</span>
              ) : pendingSyncCount > 0 ? (
                <span className="tab-counter-badge badge-amber">{pendingSyncCount}</span>
              ) : (
                <span className="tab-pill-online">ACTIVE</span>
              )}
            </button>
            <button
              type="button"
              className={`nav-tab-btn ${activeTab === 'alerts' ? 'active' : ''}`}
              onClick={() => setActiveTab('alerts')}
            >
              <Radio size={16} />
              <span>Live Alerts & Authority Dispatch</span>
              {activeAlertCount > 0 && <span className="tab-counter-badge">{activeAlertCount}</span>}
            </button>
            <button
              type="button"
              className={`nav-tab-btn ${activeTab === 'analysis' ? 'active' : ''}`}
              onClick={() => setActiveTab('analysis')}
            >
              <Satellite size={16} />
              <span>Satellite Image Analysis</span>
              {latestAnalysisResult && <span className="tab-badge-dot" />}
            </button>
            <button
              type="button"
              className={`nav-tab-btn ${activeTab === 'architecture' ? 'active' : ''}`}
              onClick={() => setActiveTab('architecture')}
            >
              <Shield size={16} />
              <span>NDRF Operational Framework</span>
            </button>
          </div>

          <div className="subnav-right-meta">
            <span className="basin-label">Active Monitoring Sector:</span>
            <span className="basin-val">{currentRegion.name}</span>
          </div>
        </div>
      </nav>

      {/* Floating Notification Toast */}
      {toastMessage && (
        <div className="floating-toast-alert" role="alert">
          <Bell size={16} className="text-red" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="main-content-wrapper">
        {/* Quick Demo Scenario Toolbar (Always Accessible) */}
        <DemoScenarioToolbar
          onTriggerDemo={handleTriggerDemoScenario}
          onResetDemo={handleResetDemo}
          isRunningDemo={isRunningDemo}
        />

        {activeTab === 'dashboard' && (
          <div className="dashboard-view-container">
            {/* 3 Compact Summary Indicators */}
            <SummaryMetrics region={currentRegion} />

            {/* Interactive Leaflet Map with Inundation, Roads & Active Rescue Routes */}
            <FloodMap
              region={currentRegion}
              activeRescueRoute={activeRescueRoute}
              routeOrigin={routeOrigin}
              routeDestination={routeDestination}
              isOffline={isSimulatedOffline || !isDeviceOnline}
              onClearRoute={() => setActiveRescueRoute(null)}
            />

            {/* Feature 3: Dedicated Section: Rescue Route & Offline Operations */}
            <div className="dashboard-routes-offline-section" ref={routeSectionRef}>
              <div className="section-card-banner">
                <div className="section-banner-left">
                  <div className="banner-icon-badge">
                    <Compass size={20} className="text-blue" />
                  </div>
                  <div>
                    <h3 className="section-heading">Rescue Route & Offline Operations</h3>
                    <p className="section-subheading">
                      Flood-aware tactical routing, offline vector cache in IndexedDB & field reconnaissance synchronization
                    </p>
                  </div>
                </div>

                <div className="section-banner-right">
                  <div className="conn-indicator-group">
                    <span className={`conn-status-tag ${isSimulatedOffline ? 'tag-offline' : 'tag-online'}`}>
                      {isSimulatedOffline ? <WifiOff size={13} /> : <Wifi size={13} />}
                      <span>{isSimulatedOffline ? 'OFFLINE' : 'ONLINE'}</span>
                    </span>
                    {pendingSyncCount > 0 && (
                      <span className="sync-pending-tag">
                        <UploadCloud size={13} />
                        <span>SYNC PENDING: {pendingSyncCount}</span>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn-open-route-suite"
                    onClick={() => setActiveTab('routes_offline')}
                  >
                    <Navigation size={14} />
                    <span>Find Best Rescue Route</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              {/* 4 Compact Operational Metrics */}
              <div className="routes-offline-stats-grid">
                <div className="ro-stat-box">
                  <span className="ro-stat-lbl">Active Rescue Incidents</span>
                  <div className="ro-stat-val text-red">
                    {incidents.filter((i) => i.status !== 'resolved').length}
                  </div>
                  <span className="ro-stat-sub">Awaiting tactical route analysis</span>
                </div>

                <div className="ro-stat-box">
                  <span className="ro-stat-lbl">Active Recommended Route</span>
                  <div className="ro-stat-val text-green">
                    {activeRescueRoute ? activeRescueRoute.shortLabel : 'Route C (High Ground)'}
                  </div>
                  <span className="ro-stat-sub">
                    {activeRescueRoute ? `${activeRescueRoute.distanceKm} km • Score ${activeRescueRoute.score}/100` : 'Elevated bypass corridor'}
                  </span>
                </div>

                <div className="ro-stat-box">
                  <span className="ro-stat-lbl">Offline Map Preparation</span>
                  <div className="ro-stat-val text-blue">
                    {downloadedPackagesCount > 0 ? `${downloadedPackagesCount} Region(s) Cached` : 'IndexedDB Vector Cache'}
                  </div>
                  <span className="ro-stat-sub">Zero OSM raster scraping</span>
                </div>

                <div className="ro-stat-box">
                  <span className="ro-stat-lbl">Pending Field Sync</span>
                  <div className="ro-stat-val text-amber">
                    {pendingSyncCount > 0 ? `${pendingSyncCount} Reports` : '0 Pending'}
                  </div>
                  <span className="ro-stat-sub">Auto-sync on reconnect</span>
                </div>
              </div>
            </div>

            {/* Bottom Dual Grid: Alerts & Rescue Support */}
            <div className="dashboard-lower-grid">
              {/* Left Column: Flood Severity & Early Alerts */}
              <div className="lower-grid-col-alerts">
                <AlertsPanel
                  alerts={currentRegion.alerts}
                  regionName={currentRegion.name}
                />
              </div>

              {/* Right Column: Rescue Support & Settlements */}
              <div className="lower-grid-col-rescue">
                <RescueSupport region={currentRegion} />
              </div>
            </div>

            {/* Dedicated Authority Notifications Section on Main Dashboard */}
            <div ref={alertsSectionRef}>
              <AuthorityNotificationsPanel
                incidents={incidents}
                onViewDetails={(inc) => setSelectedDetailIncident(inc)}
                onAcknowledge={handleAcknowledge}
                onResolve={handleResolve}
                onOpenConfig={() => setIsConfigOpen(true)}
                onPlanRescueRoute={handlePlanRescueRoute}
              />
            </div>

            {/* Embedded Quick Access to Satellite Analysis */}
            <div className="quick-analysis-banner">
              <div className="banner-text">
                <h4>Looking to inspect raw radar or multispectral earth observation frames?</h4>
                <p>Run client-side pixel extraction algorithms on Sentinel-1 SAR and Landsat flood scenes.</p>
              </div>
              <button
                type="button"
                className="btn-banner-action"
                onClick={() => setActiveTab('analysis')}
              >
                <Satellite size={16} />
                <span>Open Satellite Image Analysis</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'routes_offline' && (
          <div className="routes-offline-view-container">
            {/* 1. Rescue Route Optimization Module */}
            <RescueRoutePlanner
              region={currentRegion}
              incidents={incidents}
              preselectedIncident={preselectedRouteIncident}
              onSelectRouteForMap={(route, origin, dest) => {
                setActiveRescueRoute(route);
                setRouteOrigin(origin);
                setRouteDestination(dest);
              }}
              isOffline={isSimulatedOffline || !isDeviceOnline}
              onNavigateToMap={handleFocusRouteOnMap}
            />

            {/* 2. Offline Rescue Mode Manager & Sync */}
            <OfflineRescueManager
              currentRegionId={selectedRegionId}
              isSimulatedOffline={isSimulatedOffline}
              onToggleSimulatedOffline={() => {
                const next = !isSimulatedOffline;
                setIsSimulatedOffline(next);
                showToast(
                  next
                    ? 'Simulated Field Disconnect: Offline Rescue Mode ACTIVE. Tactical map rendering from IndexedDB vector cache.'
                    : 'Connectivity Restored: Online Live Telemetry ACTIVE.'
                );
              }}
              onSyncComplete={async () => {
                const pending = await getPendingFieldReports().catch(() => []);
                setPendingSyncCount(pending.length);
                showToast('Offline reports synchronized successfully.');
              }}
            />
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="alerts-view-container">
            <AuthorityNotificationsPanel
              incidents={incidents}
              onViewDetails={(inc) => setSelectedDetailIncident(inc)}
              onAcknowledge={handleAcknowledge}
              onResolve={handleResolve}
              onOpenConfig={() => setIsConfigOpen(true)}
              onPlanRescueRoute={handlePlanRescueRoute}
            />
          </div>
        )}

        {activeTab === 'analysis' && (
          <div className="analysis-view-container">
            <SatelliteAnalysis
              onAnalysisComplete={(res) => {
                setLatestAnalysisResult(res);
                // If high severity detected during image analysis, auto-trigger authority alert
                if (res?.severityLevel === 'High') {
                  createOrUpdateIncident({
                    incidentKey: `${currentRegion.id}-custom-sar-surge`,
                    regionId: currentRegion.id,
                    regionName: currentRegion.name,
                    district: currentRegion.district,
                    title: `Automated SAR Inundation Alert: ${res.detectedInundatedArea} Extracted`,
                    severity: 'High',
                    category: 'satellite_analysis',
                    description: `Custom Earth Observation frame analysis detected ${res.detectedInundatedArea} floodwater (${res.waterSurfaceRatio} surface ratio) using ${res.algorithm}.`,
                    isHumanVerified: false,
                    verificationNote: 'Automated satellite pixel extraction threshold. Ground truth check recommended.',
                    recommendedAction: 'Alert NDRF battalion control room; issue flood surge notification.',
                    assignedAuthority: currentRegion.authority ? {
                      id: currentRegion.authority.id,
                      name: currentRegion.authority.authorityName,
                      email: currentRegion.authority.email,
                      phone: currentRegion.authority.phone
                    } : null
                  }).then((created) => {
                    if (created) {
                      setIncidents((prev) => [created, ...prev.filter((i) => i.id !== created.id)]);
                      showToast(`High Inundation Alert generated from Satellite Image Analysis!`);
                    }
                  });
                }
              }}
            />
          </div>
        )}

        {activeTab === 'architecture' && (
          <div className="architecture-view-container">
            <div className="arch-card">
              <div className="arch-header">
                <Shield size={24} className="text-blue" />
                <div>
                  <h3 className="arch-title">Space-Based Flood Inundation Mapping & Authority Notification Architecture</h3>
                  <p className="arch-sub">Hackathon Prototype Technical Overview for NDRF & Disaster Management Teams</p>
                </div>
              </div>

              <div className="arch-content-grid">
                <div className="arch-block">
                  <h4>1. Satellite Ingestion & SAR Penetration</h4>
                  <p>
                    Integrates <strong>Sentinel-1 C-Band SAR</strong> (Synthetic Aperture Radar) and <strong>ISRO RISAT-1A / EOS-04</strong>. Because radar microwaves penetrate monsoon cloud cover and heavy rainfall, SAR enables continuous day-and-night flood monitoring when optical sensors are blinded.
                  </p>
                </div>

                <div className="arch-block">
                  <h4>2. Automated Inundation & Road Intersect Engine</h4>
                  <p>
                    Implements dual-polarization backscatter thresholding (VV/VH) and spatial intersection with National Highway (NH) and State Highway (SH) vector corridors to compute water depth margins, distinguishing between <em>potentially affected</em> margins and confirmed closures.
                  </p>
                </div>

                <div className="arch-block">
                  <h4>3. Smart Authority Notification Module</h4>
                  <p>
                    Automatically maps detected flood sectors to pre-configured NDRF Battalion Control Rooms, State EOCs, and DDMAs. Dispatches in-app commands while maintaining clean gateway interfaces for external SMTP email and telco SMS broadcasts.
                  </p>
                </div>

                <div className="arch-block">
                  <h4>4. Field Verification & Ground Truth Audit</h4>
                  <p>
                    Adheres strictly to disaster response SOPs: alerts without confirmed ground police scout verification are labeled with <em>"Ground Verification Required"</em> to avoid false highway shutdowns, tracked via full audit logs and downloadable SITREPs.
                  </p>
                </div>
              </div>

              <div className="arch-banner-disclaimer">
                <Info size={16} />
                <span>
                  <strong>Prototype Boundary:</strong> This hackathon demonstration decouples heavy GIS backends while providing a responsive, presentation-ready tactical interface with sample Indian flood basin scenarios and live authority notification simulation.
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Global Footer */}
      <footer className="ndrf-footer">
        <div className="footer-container">
          <div className="footer-left">
            <span><strong>FloodWatch NDRF</strong> &bull; Space-Based Flood Inundation Mapping Prototype</span>
            <span className="footer-pipe">|</span>
            <span className="footer-sub">Smart Flood Alert & Automatic Authority Notification System</span>
          </div>
          <div className="footer-right">
            <button
              type="button"
              className="btn-footer-report"
              onClick={handleOpenReport}
            >
              <FileText size={14} />
              <span>Generate Situation Report</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Situation Report Modal */}
      <ReportModal
        isOpen={isReportOpen}
        onClose={handleCloseReport}
        reportData={currentReportData}
      />

      {/* Alert Detail Modal */}
      <AlertDetailModal
        isOpen={Boolean(selectedDetailIncident)}
        onClose={() => setSelectedDetailIncident(null)}
        incident={selectedDetailIncident}
        onAcknowledge={handleAcknowledge}
        onResolve={handleResolve}
        onPlanRescueRoute={handlePlanRescueRoute}
      />

      {/* Authority Configuration Modal */}
      <AuthorityConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        onSaveAuthorities={(updatedList) => {
          showToast('Authority contact parameters saved.');
        }}
      />
    </div>
  );
}

export default App;
