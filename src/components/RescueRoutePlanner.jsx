import React, { useState, useEffect } from 'react';
import {
  Navigation,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Compass,
  Sliders,
  ChevronRight,
  Eye,
  Bookmark,
  Share2,
  Info,
  MapPin,
  RefreshCw,
  AlertOctagon,
  ArrowRight
} from 'lucide-react';
import { calculateRescueRoutes } from '../utils/rescueRoutingEngine';
import { calculateRescueRoutesApi } from '../utils/alertNotificationService';
import { saveRoutePlan } from '../utils/offlineStorage';

export function RescueRoutePlanner({
  region,
  incidents = [],
  preselectedIncident = null,
  onSelectRouteForMap,
  isOffline = false,
  onNavigateToMap
}) {
  const rescueBases = region?.rescuePoints || [];
  const settlements = region?.settlements || [];

  // Default origin: first rescue depot
  const [selectedOriginId, setSelectedOriginId] = useState(
    rescueBases[0]?.id || 'custom-base'
  );

  // Default destination: preselected incident or first settlement
  const [selectedDestId, setSelectedDestId] = useState(
    preselectedIncident?.id || settlements[0]?.id || 'custom-dest'
  );

  // Configurable weights
  const [distanceWeight, setDistanceWeight] = useState(0.35);
  const [riskWeight, setRiskWeight] = useState(0.65);
  const [showScoringModal, setShowScoringModal] = useState(false);

  // Calculated route state
  const [calculationResult, setCalculationResult] = useState(null);
  const [selectedRouteKey, setSelectedRouteKey] = useState('route-c'); // default to recommended
  const [isCalculating, setIsCalculating] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(null);

  // Auto-populate when preselected incident changes
  useEffect(() => {
    if (preselectedIncident) {
      // Find matching settlement or road if possible
      const match = settlements.find(
        (s) => s.name.toLowerCase().includes(preselectedIncident.district?.toLowerCase() || '') ||
               preselectedIncident.title?.toLowerCase().includes(s.name.toLowerCase())
      );
      if (match) {
        setSelectedDestId(match.id);
      } else {
        setSelectedDestId(`inc-${preselectedIncident.id}`);
      }
    }
  }, [preselectedIncident, settlements]);

  // Execute Route Calculation
  const handleCalculateRoutes = async () => {
    setIsCalculating(true);
    setSaveSuccessMsg(null);

    // Resolve Origin object
    let originObj = rescueBases.find((b) => b.id === selectedOriginId);
    if (!originObj) {
      originObj = {
        name: rescueBases[0]?.name || 'NDRF Forward Base',
        lat: rescueBases[0]?.lat || region?.center?.[0] || 26.12,
        lng: rescueBases[0]?.lng || region?.center?.[1] || 92.21,
        type: 'NDRF Staging Hub'
      };
    }

    // Resolve Destination object
    let destObj = null;
    if (selectedDestId.startsWith('inc-')) {
      const incId = selectedDestId.replace('inc-', '');
      const inc = incidents.find((i) => i.id === incId) || preselectedIncident;
      destObj = {
        name: inc ? inc.title : 'Incident Site',
        lat: region?.center?.[0] ? region.center[0] + 0.05 : 26.28,
        lng: region?.center?.[1] ? region.center[1] + 0.08 : 92.36,
        type: 'Emergency Incident'
      };
    } else {
      destObj = settlements.find((s) => s.id === selectedDestId);
      if (!destObj) {
        destObj = {
          name: settlements[0]?.name || 'Affected Settlement',
          lat: settlements[0]?.lat || 26.28,
          lng: settlements[0]?.lng || 92.36,
          type: 'Settlement'
        };
      }
    }

    const weights = {
      distanceWeight: Number(distanceWeight),
      riskWeight: Number(riskWeight)
    };

    try {
      let result = null;
      if (!isOffline) {
        // Try server calculation first
        try {
          result = await calculateRescueRoutesApi({
            regionId: region.id,
            origin: originObj,
            destination: destObj,
            weights
          });
        } catch (serverErr) {
          console.warn('[RoutePlanner] Server routing call failed, falling back to client engine:', serverErr);
          result = calculateRescueRoutes({
            region,
            origin: originObj,
            destination: destObj,
            weights,
            isOffline: false
          });
        }
      } else {
        // Client offline engine
        result = calculateRescueRoutes({
          region,
          origin: originObj,
          destination: destObj,
          weights,
          isOffline: true
        });
      }

      setCalculationResult(result);

      // Select recommended route by default
      if (result?.routes?.length > 0) {
        const recommended = result.routes.find((r) => r.id === result.recommendedRouteId) || result.routes[0];
        setSelectedRouteKey(recommended.key);

        if (onSelectRouteForMap) {
          onSelectRouteForMap(recommended, originObj, destObj);
        }
      }
    } catch (err) {
      console.error('[RoutePlanner] Calculation error:', err);
    } finally {
      setIsCalculating(false);
    }
  };

  // Initial calculation on mount or when region changes
  useEffect(() => {
    if (region) {
      handleCalculateRoutes();
    }
  }, [region?.id, selectedOriginId, selectedDestId]);

  // Switch Active Selected Route
  const handleSelectRouteCard = (route) => {
    setSelectedRouteKey(route.key);
    if (onSelectRouteForMap && calculationResult) {
      onSelectRouteForMap(route, calculationResult.origin, calculationResult.destination);
    }
  };

  // Save Route for Offline Use
  const handleSaveRoute = async (route) => {
    if (!route || !calculationResult) return;
    try {
      const plan = {
        planId: `SAVED-PLAN-${Date.now().toString(36).toUpperCase()}`,
        regionId: region.id,
        regionName: region.name,
        routeId: route.id,
        routeName: route.name,
        origin: calculationResult.origin,
        destination: calculationResult.destination,
        distanceKm: route.distanceKm,
        estimatedMinutes: route.estimatedMinutes,
        score: route.score,
        tag: route.tag,
        polyline: route.polyline,
        segments: route.segments,
        savedAt: new Date().toISOString()
      };
      await saveRoutePlan(plan);
      setSaveSuccessMsg(`Route saved to Offline Storage (${plan.planId}). Available without internet.`);
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (e) {
      console.error('Error saving route plan:', e);
    }
  };

  const activeRoute = calculationResult?.routes?.find((r) => r.key === selectedRouteKey) || calculationResult?.routes?.[0];

  return (
    <div className="rescue-route-planner-container">
      {/* Top Planner Header */}
      <div className="planner-header-card">
        <div className="planner-header-left">
          <div className="planner-icon-badge">
            <Compass size={22} className="text-blue" />
          </div>
          <div>
            <div className="planner-title-row">
              <h2 className="planner-main-title">Smart Rescue Route Optimization</h2>
              <span className={`engine-mode-pill ${isOffline ? 'mode-offline' : 'mode-online'}`}>
                {isOffline ? 'Local Offline Routing Engine' : 'Live Multi-Criteria SAR Engine'}
              </span>
            </div>
            <p className="planner-subtitle">
              Flood-aware pathfinding prioritizing verified high-ground corridors and physical road safety over deceptive shortest distances
            </p>
          </div>
        </div>

        <div className="planner-header-right">
          <button
            type="button"
            className="btn-recalculate-route"
            onClick={handleCalculateRoutes}
            disabled={isCalculating}
          >
            <RefreshCw size={15} className={isCalculating ? 'spin-anim' : ''} />
            <span>{isCalculating ? 'Computing Paths...' : 'Find Best Rescue Route'}</span>
          </button>
        </div>
      </div>

      {/* Input Selection & Weight Controls */}
      <div className="planner-controls-grid">
        {/* Origin Selector */}
        <div className="control-card">
          <label className="control-label" htmlFor="origin-select">
            <MapPin size={14} className="text-green" />
            <span>Rescue Base / Staging Camp</span>
          </label>
          <select
            id="origin-select"
            className="control-select"
            value={selectedOriginId}
            onChange={(e) => setSelectedOriginId(e.target.value)}
          >
            {rescueBases.map((base) => (
              <option key={base.id} value={base.id}>
                {base.name} ({base.type})
              </option>
            ))}
          </select>
          <span className="control-helper-text">
            {rescueBases.find((b) => b.id === selectedOriginId)?.resources || 'Pre-positioned motorboats and logistics depot'}
          </span>
        </div>

        {/* Destination Selector */}
        <div className="control-card">
          <label className="control-label" htmlFor="destination-select">
            <Navigation size={14} className="text-red" />
            <span>Emergency Destination / Village</span>
          </label>
          <select
            id="destination-select"
            className="control-select"
            value={selectedDestId}
            onChange={(e) => setSelectedDestId(e.target.value)}
          >
            <optgroup label="Monitored Settlements & Islands">
              {settlements.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} — Pop: {st.population?.toLocaleString()} ({st.status})
                </option>
              ))}
            </optgroup>
            {incidents.length > 0 && (
              <optgroup label="Active Emergency Incidents">
                {incidents.slice(0, 4).map((inc) => (
                  <option key={`inc-${inc.id}`} value={`inc-${inc.id}`}>
                    [{inc.severity}] {inc.title.slice(0, 48)}...
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <span className="control-helper-text">
            {selectedDestId.startsWith('inc-')
              ? 'Destination linked from live telemetry incident'
              : settlements.find((s) => s.id === selectedDestId)?.access || 'Target evacuation sector'}
          </span>
        </div>

        {/* Weights Sliders */}
        <div className="control-card weights-card">
          <div className="weights-header">
            <div className="weights-title">
              <Sliders size={14} className="text-blue" />
              <span>Safety vs Distance Weighting</span>
            </div>
            <button
              type="button"
              className="btn-view-formula"
              onClick={() => setShowScoringModal(true)}
            >
              <Info size={13} />
              <span>Scoring Rules</span>
            </button>
          </div>

          <div className="slider-row">
            <div className="slider-meta">
              <span>Risk Aversion Weight:</span>
              <strong>{Math.round(riskWeight * 100)}%</strong>
            </div>
            <input
              type="range"
              min="0.2"
              max="0.9"
              step="0.05"
              value={riskWeight}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setRiskWeight(val);
                setDistanceWeight(Number((1 - val).toFixed(2)));
              }}
              className="weight-slider slider-risk"
            />
          </div>

          <div className="slider-row">
            <div className="slider-meta">
              <span>Distance Priority:</span>
              <strong>{Math.round(distanceWeight * 100)}%</strong>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.8"
              step="0.05"
              value={distanceWeight}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setDistanceWeight(val);
                setRiskWeight(Number((1 - val).toFixed(2)));
              }}
              className="weight-slider slider-dist"
            />
          </div>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="route-save-alert-banner">
          <CheckCircle2 size={16} className="text-green" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Route Comparison Multi-Card Section */}
      {calculationResult && calculationResult.routes && (
        <div className="route-comparison-section">
          <div className="comparison-section-header">
            <div className="comparison-header-title">
              <h3>Route Alternative Analysis ({calculationResult.routes.length} Computed Pathways)</h3>
              <p>Direct geodesic distance: <strong>{calculationResult.directDistanceKm} km</strong></p>
            </div>

            <div className="comparison-header-badges">
              {calculationResult.summary?.closureDetected && (
                <span className="badge-warning-closure">
                  <AlertTriangle size={13} /> Confirmed Road Blockage Detected
                </span>
              )}
            </div>
          </div>

          {/* 3 Alternative Route Cards */}
          <div className="routes-cards-grid">
            {calculationResult.routes.map((route) => {
              const isSelected = route.key === selectedRouteKey;
              const isRecommended = route.id === calculationResult.recommendedRouteId;

              return (
                <div
                  key={route.key}
                  className={`route-card-item ${isSelected ? 'active-route-card' : ''} ${
                    route.hasConfirmedClosure ? 'route-card-blocked' : ''
                  }`}
                  onClick={() => handleSelectRouteCard(route)}
                >
                  <div className="route-card-top">
                    <div className="route-name-group">
                      <span className="route-key-badge">{route.shortLabel}</span>
                      {isRecommended && (
                        <span className="tag-recommended-pill">Recommended</span>
                      )}
                    </div>
                    <span className={`route-safety-tag tag-${route.tagType}`}>
                      {route.tag}
                    </span>
                  </div>

                  <h4 className="route-card-title">{route.name}</h4>

                  {/* Core Metrics */}
                  <div className="route-metrics-row">
                    <div className="metric-box">
                      <span className="m-lbl">Distance</span>
                      <span className="m-val">{route.distanceKm} km</span>
                    </div>
                    <div className="metric-box">
                      <span className="m-lbl">Est. Time</span>
                      <span className="m-val">{route.estimatedMinutes} min</span>
                    </div>
                    <div className="metric-box">
                      <span className="m-lbl">Safety Score</span>
                      <span className={`m-val score-${route.score >= 75 ? 'high' : route.score >= 40 ? 'med' : 'low'}`}>
                        {route.score} / 100
                      </span>
                    </div>
                  </div>

                  {/* Status Pills */}
                  <div className="route-card-attributes">
                    <div className="attr-item">
                      <span className="attr-lbl">Flood Exposure:</span>
                      <span className={`attr-val exposure-${route.floodExposure.toLowerCase()}`}>
                        {route.floodExposure}
                      </span>
                    </div>
                    <div className="attr-item">
                      <span className="attr-lbl">Unverified Segments:</span>
                      <span className="attr-val">
                        {route.potentiallyAffectedSegmentsCount > 0 ? (
                          <strong className="text-amber">{route.potentiallyAffectedSegmentsCount} section(s)</strong>
                        ) : (
                          <span className="text-green">0 (Clear)</span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Rationale Snippet */}
                  <div className="route-card-rationale">
                    <p>{route.rationale}</p>
                  </div>

                  <div className="route-card-footer">
                    <span className="route-view-btn">
                      {isSelected ? 'Currently Inspected' : 'Select to Inspect'}
                      <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed Inspection of Selected Route */}
          {activeRoute && (
            <div className="selected-route-deep-dive">
              <div className="deep-dive-header">
                <div>
                  <span className="deep-dive-subtitle">Inspecting Pathway:</span>
                  <h3 className="deep-dive-title">{activeRoute.name}</h3>
                </div>

                <div className="deep-dive-actions">
                  <button
                    type="button"
                    className="btn-deep-action btn-save-offline"
                    onClick={() => handleSaveRoute(activeRoute)}
                    title="Save this route plan to IndexedDB for offline access"
                  >
                    <Bookmark size={14} />
                    <span>Save for Offline Ops</span>
                  </button>

                  {onNavigateToMap && (
                    <button
                      type="button"
                      className="btn-deep-action btn-focus-map"
                      onClick={() => onNavigateToMap(activeRoute)}
                    >
                      <Eye size={14} />
                      <span>View on Interactive Map</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Rationale & Transparency Box */}
              <div className={`recommendation-rationale-box rationale-${activeRoute.tagType}`}>
                <div className="rationale-top">
                  <div className="rationale-heading">
                    {activeRoute.hasConfirmedClosure ? (
                      <ShieldAlert size={18} className="text-red" />
                    ) : activeRoute.score >= 75 ? (
                      <CheckCircle2 size={18} className="text-green" />
                    ) : (
                      <AlertTriangle size={18} className="text-amber" />
                    )}
                    <h4>Why this route was {activeRoute.score >= 75 ? 'Recommended' : activeRoute.hasConfirmedClosure ? 'Excluded' : 'Flagged with Caution'}:</h4>
                  </div>
                  <span className="score-big-pill">Composite Score: {activeRoute.score} / 100</span>
                </div>
                <p className="rationale-text">{activeRoute.rationale}</p>

                {/* Score Breakdown Pills */}
                {activeRoute.breakdown && (
                  <div className="breakdown-factors-row">
                    <span className="factor-chip">Base: 100</span>
                    {activeRoute.breakdown.floodDeduction > 0 && (
                      <span className="factor-chip chip-neg">Flood Risk: -{activeRoute.breakdown.floodDeduction}</span>
                    )}
                    {activeRoute.breakdown.closureDeduction < 0 && (
                      <span className="factor-chip chip-closure">Confirmed Closure: -100</span>
                    )}
                    {activeRoute.breakdown.affectedSegmentsPenalty > 0 && (
                      <span className="factor-chip chip-neg">Affected Segments: -{activeRoute.breakdown.affectedSegmentsPenalty}</span>
                    )}
                    {activeRoute.breakdown.unverifiedPenalty > 0 && (
                      <span className="factor-chip chip-warn">Uncertainty Penalty: -{activeRoute.breakdown.unverifiedPenalty}</span>
                    )}
                    {activeRoute.breakdown.distanceDeduction > 0 && (
                      <span className="factor-chip chip-neutral">Distance Offset: -{activeRoute.breakdown.distanceDeduction}</span>
                    )}
                    {activeRoute.breakdown.verifiedOpenBonus > 0 && (
                      <span className="factor-chip chip-pos">Verified Open Bonus: +{activeRoute.breakdown.verifiedOpenBonus}</span>
                    )}
                  </div>
                )}
              </div>

              {/* Segment-by-Segment Road Breakdown Table */}
              <div className="segments-table-wrapper">
                <div className="segments-table-header">
                  <h4 className="segments-table-title">Road Segment Analysis & Observed Conditions</h4>
                  <span className="segments-count">{activeRoute.segments?.length || 0} Road Segments</span>
                </div>

                <table className="ndrf-table segments-table">
                  <thead>
                    <tr>
                      <th>Road Corridor Segment</th>
                      <th>Length & Est. Time</th>
                      <th>Surface Status</th>
                      <th>Observed Water Depth</th>
                      <th>Verification Authority</th>
                      <th>Tactical Advisory</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeRoute.segments?.map((seg) => (
                      <tr key={seg.id} className={`seg-row-${seg.status}`}>
                        <td>
                          <strong>{seg.name}</strong>
                        </td>
                        <td>
                          <span className="mono">{seg.lengthKm} km</span> ({seg.transitTimeMins} mins)
                        </td>
                        <td>
                          <span className={`road-status-pill road-${seg.status}`}>
                            {seg.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td>
                          <span className="mono text-xs">{seg.waterDepth}</span>
                        </td>
                        <td>
                          {seg.isHumanVerified ? (
                            <span className="verification-badge verified text-xs">
                              <CheckCircle2 size={12} /> Ground Scout Verified
                            </span>
                          ) : (
                            <span className="verification-badge unverified text-xs">
                              <AlertTriangle size={12} /> Satellite Anomaly Only
                            </span>
                          )}
                        </td>
                        <td className="seg-note-cell">
                          <span className="text-xs text-muted">{seg.note}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Data Freshness & Disclaimer Banner */}
              <div className="route-safety-disclaimer">
                <AlertOctagon size={16} className="text-amber" />
                <div className="disclaimer-text">
                  <strong>NDRF Tactical Notice & Data Freshness:</strong> Data source: <em>{activeRoute.dataFreshness}</em>. Verification: <em>{activeRoute.verificationStatus}</em>. Per NDRF operational directives, do not treat any road as safe solely due to lack of satellite inundation detection. Unverified road warnings must be physically confirmed by a dispatched scout before moving relief convoys.
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Scoring Transparency Modal */}
      {showScoringModal && (
        <div className="modal-backdrop" onClick={() => setShowScoringModal(false)}>
          <div className="modal-container scoring-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-toolbar">
              <div className="modal-title-with-icon">
                <Sliders size={18} className="text-blue" />
                <h3>Flood-Aware Route Scoring Formula & Transparent Rules</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setShowScoringModal(false)}
              >
                &times;
              </button>
            </div>

            <div className="scoring-modal-body">
              <p className="scoring-lead">
                Unlike consumer map apps that optimize purely for shortest distance, the <strong>FloodWatch NDRF Routing Engine</strong> implements a multi-tiered safety objective function designed for emergency response vehicles.
              </p>

              <div className="scoring-rules-list">
                <div className="rule-card">
                  <h4>1. Absolute Exclusion of Confirmed Closures</h4>
                  <p>
                    If any segment along a candidate route has confirmed physical blockage (e.g. dyke breach, structural bridge collapse, or &gt;0.75m standing water), the route score is clamped to <strong>0 / 100</strong> and marked <em>Infeasible</em>.
                  </p>
                </div>

                <div className="rule-card">
                  <h4>2. Flood Exposure & Water Depth Penalties</h4>
                  <p>
                    Routes intersecting satellite flood boundaries receive proportional deductions based on SAR water classification: Critical (-50 pts), High (-40 pts), Moderate (-25 pts).
                  </p>
                </div>

                <div className="rule-card">
                  <h4>3. Unverified Uncertainty Penalties</h4>
                  <p>
                    Satellite-only anomalies carry operational uncertainty. Each unverified segment incurs an automatic safety deduction (-15 pts) to prevent sending high-tonnage convoys into unknown conditions without ground scout confirmation.
                  </p>
                </div>

                <div className="rule-card">
                  <h4>4. Configurable Distance vs Risk Weighting</h4>
                  <p>
                    Commanders can adjust the <strong>Risk Aversion Weight</strong> (default 65%) versus <strong>Distance Priority</strong> (35%). The system systematically prefers routes with verified zero risk, even when they add 10-15 km of travel over high ground.
                  </p>
                </div>
              </div>

              <div className="modal-footer-toolbar">
                <button
                  type="button"
                  className="btn-action-ack"
                  onClick={() => setShowScoringModal(false)}
                >
                  Understood
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
