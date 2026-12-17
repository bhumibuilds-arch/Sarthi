import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, RotateCcw, Eye, EyeOff, MapPin, AlertOctagon, HelpCircle, Navigation } from 'lucide-react';

// Fix standard Leaflet default marker icons for bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// Custom SVGs for Rescue and Settlement markers
const createRescueIcon = () => {
  return L.divIcon({
    className: 'custom-map-marker marker-rescue',
    html: `
      <div style="background-color: #059669; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 6px rgba(0,0,0,0.35);">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14]
  });
};

const createSettlementIcon = (urgency) => {
  const bg = urgency === 'high' ? '#ef4444' : urgency === 'moderate' ? '#f97316' : '#64748b';
  return L.divIcon({
    className: 'custom-map-marker marker-settlement',
    html: `
      <div style="background-color: ${bg}; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">
        <span style="color: white; font-size: 10px; font-weight: bold;">!</span>
      </div>
    `,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -11]
  });
};

export function FloodMap({
  region,
  selectedMarkerId,
  onSelectMarker,
  activeRescueRoute = null,
  routeOrigin = null,
  routeDestination = null,
  isOffline = false,
  onClearRoute = null
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersGroupRef = useRef({
    riverLayer: null,
    polygonsLayer: null,
    roadsLayer: null,
    settlementsLayer: null,
    rescueLayer: null,
    routeLayer: null,
    tileLayer: null
  });

  const [showInundation, setShowInundation] = useState(true);
  const [showRoads, setShowRoads] = useState(true);
  const [showRescuePoints, setShowRescuePoints] = useState(true);
  const [showSettlements, setShowSettlements] = useState(true);
  const [showActiveRoute, setShowActiveRoute] = useState(true);
  const [baseMapType, setBaseMapType] = useState('osm'); // 'osm' | 'satellite'

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: region.center,
        zoom: region.zoom,
        zoomControl: false,
        attributionControl: false
      });

      // Add Zoom control at top-left
      L.control.zoom({ position: 'topleft' }).addTo(map);

      // Add Attribution control at bottom-right
      L.control.attribution({ position: 'bottomright', prefix: false })
        .addAttribution('&copy; <a href="https://openstreetmap.org" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors | NDRF Demonstration Layers')
        .addTo(map);

      // Create Layer Groups
      layersGroupRef.current.riverLayer = L.layerGroup().addTo(map);
      layersGroupRef.current.polygonsLayer = L.layerGroup().addTo(map);
      layersGroupRef.current.roadsLayer = L.layerGroup().addTo(map);
      layersGroupRef.current.settlementsLayer = L.layerGroup().addTo(map);
      layersGroupRef.current.rescueLayer = L.layerGroup().addTo(map);
      layersGroupRef.current.routeLayer = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;
    }

    return () => {
      // Cleanup on unmount
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Base Tile Layer when baseMapType changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (layersGroupRef.current.tileLayer) {
      map.removeLayer(layersGroupRef.current.tileLayer);
    }

    let url = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    let maxZoom = 19;

    if (baseMapType === 'satellite') {
      // ESRI World Imagery (High quality satellite basemap demonstration)
      url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      maxZoom = 18;
    }

    const tileLayer = L.tileLayer(url, { maxZoom });
    tileLayer.addTo(map);
    layersGroupRef.current.tileLayer = tileLayer;
  }, [baseMapType]);

  // Update Region Center & Data Layers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Fly to new region coordinates
    map.flyTo(region.center, region.zoom, {
      duration: 1.2,
      easeLinearity: 0.25
    });

    const { riverLayer, polygonsLayer, roadsLayer, settlementsLayer, rescueLayer } = layersGroupRef.current;

    // Clear previous layers
    riverLayer.clearLayers();
    polygonsLayer.clearLayers();
    roadsLayer.clearLayers();
    settlementsLayer.clearLayers();
    rescueLayer.clearLayers();

    // 1. Draw Normal Water Course (River Channel - Blue)
    if (region.normalWaterBodies) {
      region.normalWaterBodies.forEach((river) => {
        const polyline = L.polyline(river.coordinates, {
          color: '#0284c7', // vibrant river blue
          weight: 6,
          opacity: 0.85,
          smoothFactor: 1
        });

        polyline.bindPopup(`
          <div class="map-popup-card">
            <span class="popup-tag water-tag">Normal Water Course</span>
            <h4 class="popup-title">${river.name}</h4>
            <p class="popup-desc">Baseline monitored river channel. Normal flow regime under satellite observation.</p>
          </div>
        `);

        riverLayer.addLayer(polyline);
      });
    }

    // 2. Draw Flood Inundation Polygons (Orange / Red)
    if (region.floodPolygons) {
      region.floodPolygons.forEach((poly) => {
        const polygon = L.polygon(poly.coordinates, {
          color: poly.color,
          fillColor: poly.fillColor,
          fillOpacity: poly.fillOpacity,
          weight: 2
        });

        const isHigh = poly.severity.toLowerCase() === 'high';
        const tagClass = isHigh ? 'severe-tag' : 'moderate-tag';

        polygon.bindPopup(`
          <div class="map-popup-card">
            <span class="popup-tag ${tagClass}">
              ${poly.waterType}
            </span>
            <h4 class="popup-title">${poly.name}</h4>
            <div class="popup-detail-row">
              <span class="detail-label">Est. Water Depth:</span>
              <span class="detail-val"><strong>${poly.estimatedDepth}</strong></span>
            </div>
            <div class="popup-detail-row">
              <span class="detail-label">Severity Level:</span>
              <span class="detail-val">${poly.severity} Inundation</span>
            </div>
            <div class="popup-detail-row">
              <span class="detail-label">Satellite Observation:</span>
              <span class="detail-val">${region.satelliteSensor}</span>
            </div>
            <p class="popup-notice">*Synthetic flood boundary for hackathon demonstration.</p>
          </div>
        `);

        polygonsLayer.addLayer(polygon);
      });
    }

    // 3. Draw Road Accessibility Polylines
    if (region.roads) {
      region.roads.forEach((road) => {
        let color = '#10b981'; // Open (Green)
        let dashArray = null;
        let weight = 4;
        let tagClass = 'tag-road-open';
        let statusLabel = 'OPEN TO TRAFFIC';

        if (road.status === 'potentially_affected') {
          color = '#f59e0b'; // Amber / Orange
          dashArray = '8, 8';
          weight = 5;
          tagClass = 'tag-road-warning';
          statusLabel = 'POTENTIALLY AFFECTED (Water Margin)';
        } else if (road.status === 'confirmed_closed') {
          color = '#ef4444'; // Red
          weight = 6;
          tagClass = 'tag-road-danger';
          statusLabel = 'CONFIRMED ROAD CLOSURE';
        }

        const roadLine = L.polyline(road.coordinates, {
          color,
          weight,
          dashArray,
          opacity: 0.9,
          lineJoin: 'round'
        });

        roadLine.bindPopup(`
          <div class="map-popup-card">
            <span class="popup-tag ${tagClass}">${statusLabel}</span>
            <h4 class="popup-title">${road.name} (${road.routeNumber || 'Link'})</h4>
            <div class="popup-detail-row">
              <span class="detail-label">Accessibility:</span>
              <span class="detail-val"><strong>${road.status.replace('_', ' ').toUpperCase()}</strong></span>
            </div>
            <div class="popup-detail-row">
              <span class="detail-label">Flood Condition:</span>
              <span class="detail-val">${road.floodRisk}</span>
            </div>
            <div class="popup-detail-row">
              <span class="detail-label">Verification:</span>
              <span class="detail-val">${road.isHumanVerified ? '<span style="color: #059669; font-weight: bold;">Verified by Ground Team</span>' : '<span style="color: #d97706; font-weight: bold;">Unverified Satellite Estimate</span>'}</span>
            </div>
            <p class="road-verification-box">${road.verificationNote}</p>
            <div class="popup-detail-row">
              <span class="detail-label">Action Priority:</span>
              <span class="detail-val">${road.priority}</span>
            </div>
          </div>
        `);

        roadsLayer.addLayer(roadLine);
      });
    }

    // 4. Draw Potentially Affected Settlements
    if (region.settlements) {
      region.settlements.forEach((st) => {
        const marker = L.marker([st.lat, st.lng], {
          icon: createSettlementIcon(st.urgency)
        });

        marker.bindPopup(`
          <div class="map-popup-card">
            <span class="popup-tag settlement-tag">Potentially Affected Settlement</span>
            <h4 class="popup-title">${st.name}</h4>
            <div class="popup-detail-row">
              <span class="detail-label">Estimated Population:</span>
              <span class="detail-val">~${st.population.toLocaleString()}</span>
            </div>
            <div class="popup-detail-row">
              <span class="detail-label">Access Condition:</span>
              <span class="detail-val"><strong>${st.access}</strong></span>
            </div>
            <div class="popup-detail-row">
              <span class="detail-label">Inundation Status:</span>
              <span class="detail-val">${st.status}</span>
            </div>
            <div class="popup-detail-row">
              <span class="detail-label">Action Priority:</span>
              <span class="detail-val text-alert">${st.priority}</span>
            </div>
          </div>
        `);

        settlementsLayer.addLayer(marker);
      });
    }

    // 5. Draw Rescue Staging & Relief Points
    if (region.rescuePoints) {
      region.rescuePoints.forEach((rp) => {
        const marker = L.marker([rp.lat, rp.lng], {
          icon: createRescueIcon()
        });

        marker.bindPopup(`
          <div class="map-popup-card">
            <span class="popup-tag rescue-tag">Rescue & Relief Asset</span>
            <h4 class="popup-title">${rp.name}</h4>
            <div class="popup-detail-row">
              <span class="detail-label">Facility Type:</span>
              <span class="detail-val"><strong>${rp.type}</strong></span>
            </div>
            <div class="popup-detail-row">
              <span class="detail-label">Staged Equipment:</span>
              <span class="detail-val">${rp.resources}</span>
            </div>
            <div class="popup-detail-row">
              <span class="detail-label">Operational Status:</span>
              <span class="detail-val status-green">${rp.status}</span>
            </div>
            <p class="popup-notice">*Sample rescue point for disaster planning demonstration.</p>
          </div>
        `);

        rescueLayer.addLayer(marker);
      });
    }
  }, [region]);

  // Handle Layer Visibility Toggles
  useEffect(() => {
    const { polygonsLayer, roadsLayer, settlementsLayer, rescueLayer } = layersGroupRef.current;
    const map = mapInstanceRef.current;
    if (!map) return;

    if (showInundation && !map.hasLayer(polygonsLayer)) {
      map.addLayer(polygonsLayer);
    } else if (!showInundation && map.hasLayer(polygonsLayer)) {
      map.removeLayer(polygonsLayer);
    }

    if (showRoads && !map.hasLayer(roadsLayer)) {
      map.addLayer(roadsLayer);
    } else if (!showRoads && map.hasLayer(roadsLayer)) {
      map.removeLayer(roadsLayer);
    }

    if (showSettlements && !map.hasLayer(settlementsLayer)) {
      map.addLayer(settlementsLayer);
    } else if (!showSettlements && map.hasLayer(settlementsLayer)) {
      map.removeLayer(settlementsLayer);
    }

    if (showRescuePoints && !map.hasLayer(rescueLayer)) {
      map.addLayer(rescueLayer);
    } else if (!showRescuePoints && map.hasLayer(rescueLayer)) {
      map.removeLayer(rescueLayer);
    }
  }, [showInundation, showRoads, showSettlements, showRescuePoints]);

  // Render Active Rescue Route Polyline & Endpoints
  useEffect(() => {
    const map = mapInstanceRef.current;
    const { routeLayer } = layersGroupRef.current;
    if (!map || !routeLayer) return;

    routeLayer.clearLayers();

    if (!activeRescueRoute || !activeRescueRoute.polyline || !activeRescueRoute.polyline.length) {
      return;
    }

    if (!showActiveRoute) {
      if (map.hasLayer(routeLayer)) map.removeLayer(routeLayer);
      return;
    } else if (!map.hasLayer(routeLayer)) {
      map.addLayer(routeLayer);
    }

    // 1. Draw glowing background line for contrast
    const glowLine = L.polyline(activeRescueRoute.polyline, {
      color: '#ffffff',
      weight: 9,
      opacity: 0.9
    });
    glowLine.addTo(routeLayer);

    // 2. Draw colored route polyline
    const routeLine = L.polyline(activeRescueRoute.polyline, {
      color: activeRescueRoute.color || '#059669',
      weight: 6,
      opacity: 0.95,
      dashArray: activeRescueRoute.dashArray || null
    });

    routeLine.bindPopup(`
      <div class="map-popup-card">
        <span class="popup-tag ${activeRescueRoute.hasConfirmedClosure ? 'closure-tag' : 'rescue-tag'}">
          ${activeRescueRoute.tag || 'Rescue Route'}
        </span>
        <h4 class="popup-title">${activeRescueRoute.name}</h4>
        <div class="popup-grid">
          <div class="popup-meta-line">
            <span class="meta-label">Total Distance:</span>
            <span class="meta-value"><strong>${activeRescueRoute.distanceKm} km</strong></span>
          </div>
          <div class="popup-meta-line">
            <span class="meta-label">Est. Travel Time:</span>
            <span class="meta-value">${activeRescueRoute.estimatedMinutes} mins</span>
          </div>
          <div class="popup-meta-line">
            <span class="meta-label">Safety Score:</span>
            <span class="meta-value"><strong>${activeRescueRoute.score} / 100</strong></span>
          </div>
          <div class="popup-meta-line">
            <span class="meta-label">Recommendation:</span>
            <span class="meta-value">${activeRescueRoute.recommendationLevel || activeRescueRoute.tag}</span>
          </div>
        </div>
        <p class="popup-desc">${activeRescueRoute.rationale || ''}</p>
      </div>
    `);

    routeLine.addTo(routeLayer);

    // 3. Add Origin Marker (Rescue Base)
    const startPt = activeRescueRoute.polyline[0];
    const originIcon = L.divIcon({
      className: 'custom-map-marker marker-route-origin',
      html: `
        <div style="background-color: #059669; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 0 8px rgba(5,150,105,0.7); color: white; font-size: 10px; font-weight: bold;">
          BASE
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    const originMarker = L.marker(startPt, { icon: originIcon });
    originMarker.bindPopup(`
      <div class="map-popup-card">
        <span class="popup-tag rescue-tag">Rescue Route Origin</span>
        <h4 class="popup-title">${routeOrigin?.name || 'NDRF Staging Camp'}</h4>
        <p class="popup-desc">Starting deployment staging point for emergency craft.</p>
      </div>
    `);
    originMarker.addTo(routeLayer);

    // 4. Add Destination Marker
    const endPt = activeRescueRoute.polyline[activeRescueRoute.polyline.length - 1];
    const destIcon = L.divIcon({
      className: 'custom-map-marker marker-route-dest',
      html: `
        <div style="background-color: #dc2626; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 0 8px rgba(220,38,38,0.7); color: white; font-size: 10px; font-weight: bold;">
          DEST
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    const destMarker = L.marker(endPt, { icon: destIcon });
    destMarker.bindPopup(`
      <div class="map-popup-card">
        <span class="popup-tag alert-tag">Rescue Destination</span>
        <h4 class="popup-title">${routeDestination?.name || 'Affected Settlement / Incident'}</h4>
        <p class="popup-desc">Target evacuation location.</p>
      </div>
    `);
    destMarker.addTo(routeLayer);

    // Fit route bounds with padding
    try {
      map.fitBounds(routeLine.getBounds(), { padding: [40, 40], maxZoom: 13 });
    } catch (e) {}
  }, [activeRescueRoute, showActiveRoute, routeOrigin, routeDestination]);

  const handleResetView = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(region.center, region.zoom);
    }
  };

  return (
    <div className="flood-map-wrapper">
      {/* Top Map Toolbar */}
      <div className="map-toolbar">
        <div className="toolbar-left">
          <span className="map-title-indicator">
            <MapPin size={16} className="text-blue" />
            <strong>Interactive Inundation & Road Network Map:</strong> {region.name}
          </span>
          <span className="demo-data-badge" title="Separated demonstration layer">
            DEMO BOUNDARIES & ROADS
          </span>
          {isOffline && (
            <span className="offline-vector-badge">
              OFFLINE VECTOR MODE (INDEXEDDB CACHE)
            </span>
          )}
          {activeRescueRoute && (
            <span className="active-route-badge-pill" style={{ borderColor: activeRescueRoute.color || '#059669' }}>
              ACTIVE ROUTE: {activeRescueRoute.shortLabel} ({activeRescueRoute.distanceKm} km)
            </span>
          )}
        </div>

        <div className="toolbar-controls">
          {/* Base Layer Switcher */}
          <div className="basemap-toggle-group">
            <button
              type="button"
              className={`btn-basemap ${baseMapType === 'osm' ? 'active' : ''}`}
              onClick={() => setBaseMapType('osm')}
              title="OpenStreetMap Standard Vector"
            >
              Street Map
            </button>
            <button
              type="button"
              className={`btn-basemap ${baseMapType === 'satellite' ? 'active' : ''}`}
              onClick={() => setBaseMapType('satellite')}
              title="ESRI World Imagery Satellite Basemap"
            >
              Satellite Map
            </button>
          </div>

          {/* Reset Zoom */}
          <button
            type="button"
            className="btn-map-action"
            onClick={handleResetView}
            title="Reset to Region Center"
          >
            <RotateCcw size={14} />
            <span>Reset View</span>
          </button>
        </div>
      </div>

      {/* Map Container */}
      <div className="map-canvas-container">
        <div ref={mapContainerRef} className="leaflet-map-canvas" id="main-flood-map" />

        {/* Floating Layer Visibility Widget */}
        <div className="map-floating-overlay layer-controls-card">
          <div className="layer-card-title">
            <Layers size={14} />
            <span>Map Layers</span>
          </div>

          <label className="layer-checkbox-item">
            <input
              type="checkbox"
              checked={showInundation}
              onChange={(e) => setShowInundation(e.target.checked)}
            />
            <span className="layer-check-label">Flood Inundation Polygons</span>
          </label>

          <label className="layer-checkbox-item">
            <input
              type="checkbox"
              checked={showRoads}
              onChange={(e) => setShowRoads(e.target.checked)}
            />
            <span className="layer-check-label">Road & Highway Corridors</span>
          </label>

          <label className="layer-checkbox-item">
            <input
              type="checkbox"
              checked={showSettlements}
              onChange={(e) => setShowSettlements(e.target.checked)}
            />
            <span className="layer-check-label">Affected Settlements</span>
          </label>

          <label className="layer-checkbox-item">
            <input
              type="checkbox"
              checked={showRescuePoints}
              onChange={(e) => setShowRescuePoints(e.target.checked)}
            />
            <span className="layer-check-label">NDRF / Rescue Staging Hubs</span>
          </label>

          {activeRescueRoute && (
            <label className="layer-checkbox-item highlight-route-toggle">
              <input
                type="checkbox"
                checked={showActiveRoute}
                onChange={(e) => setShowActiveRoute(e.target.checked)}
              />
              <span className="layer-check-label">
                <strong>Active Rescue Route ({activeRescueRoute.shortLabel})</strong>
              </span>
            </label>
          )}
        </div>

        {/* Floating Legend */}
        <div className="map-floating-overlay map-legend-card">
          <div className="legend-title">Legend</div>
          <div className="legend-items">
            {activeRescueRoute && (
              <div className="legend-row legend-row-highlight">
                <span
                  className="legend-line-sample"
                  style={{
                    backgroundColor: activeRescueRoute.color || '#059669',
                    height: '4px',
                    borderRadius: '2px'
                  }}
                />
                <span className="legend-text">
                  <strong>Selected Route ({activeRescueRoute.tag})</strong>
                </span>
              </div>
            )}
            <div className="legend-row">
              <span className="legend-color-box bg-blue"></span>
              <span className="legend-text">Normal Water Course / River</span>
            </div>
            <div className="legend-row">
              <span className="legend-color-box bg-orange"></span>
              <span className="legend-text">Moderate Inundation (0.5m - 1.5m)</span>
            </div>
            <div className="legend-row">
              <span className="legend-color-box bg-red"></span>
              <span className="legend-text">Severe Inundation (&gt; 1.5m)</span>
            </div>
            <div className="legend-row">
              <span className="legend-line-sample road-open-line"></span>
              <span className="legend-text">Road: Open</span>
            </div>
            <div className="legend-row">
              <span className="legend-line-sample road-warning-line"></span>
              <span className="legend-text">Road: Potentially Affected (Unverified)</span>
            </div>
            <div className="legend-row">
              <span className="legend-line-sample road-danger-line"></span>
              <span className="legend-text">Road: Confirmed Closed (Verified)</span>
            </div>
            <div className="legend-row">
              <span className="legend-marker-dot bg-green"></span>
              <span className="legend-text">Rescue Staging / Relief Shelter</span>
            </div>
            <div className="legend-row">
              <span className="legend-marker-dot bg-settlement"></span>
              <span className="legend-text">Monitored Settlement at Risk</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Map Disclaimer Banner */}
      <div className="map-bottom-disclaimer">
        <AlertOctagon size={14} className="text-amber" />
        <span>
          <strong>Data Separation Notice:</strong> Basemap displays real cartography. Inundation zones, road blockage alerts, and rescue coordinates are demonstration models. Roads labeled <em>Potentially Affected</em> require on-ground field scout verification before official emergency closure.
        </span>
      </div>
    </div>
  );
}
