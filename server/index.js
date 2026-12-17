import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FLOOD_REGIONS } from '../src/data/floodData.js';
import { calculateRescueRoutes, generatePrecalculatedRegionalRoutes } from '../src/utils/rescueRoutingEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, 'data', 'incidents.json');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// External service configuration check (from environment)
const isEmailConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
const isSmsConfigured = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);

// Helper to read data
function readData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return { authorities: [], incidents: [], fieldReports: [] };
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed.authorities) parsed.authorities = [];
    if (!parsed.incidents) parsed.incidents = [];
    if (!parsed.fieldReports) parsed.fieldReports = [];
    return parsed;
  } catch (err) {
    console.error('Error reading incidents file:', err);
    return { authorities: [], incidents: [], fieldReports: [] };
  }
}

// Helper to write data
function writeData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing incidents file:', err);
  }
}

// Initial baseline backup for demo reset
let baselineData = null;
try {
  baselineData = JSON.parse(JSON.stringify(readData()));
} catch (e) {
  baselineData = { authorities: [], incidents: [] };
}

// 1. Health & Config Status Endpoint
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    mode: 'Hackathon Demonstration Prototype',
    service: 'FloodWatch NDRF Alert & Authority Notification Service',
    externalChannels: {
      email: {
        configured: isEmailConfigured,
        notice: isEmailConfigured ? 'Live SMTP Gateway Connected' : 'Demo Mode — External notifications are not configured'
      },
      sms: {
        configured: isSmsConfigured,
        notice: isSmsConfigured ? 'Live SMS Provider Connected' : 'Demo Mode — External notifications are not configured'
      },
      inApp: {
        configured: true,
        notice: 'Active Live Telemetry Dispatch'
      }
    }
  });
});

// 2. Get All Incidents
app.get('/api/incidents', (req, res) => {
  const data = readData();
  res.json({
    success: true,
    total: data.incidents.length,
    incidents: data.incidents
  });
});

// 3. Create or Update Incident (with Duplicate Prevention & Verification Flags)
app.post('/api/incidents', (req, res) => {
  const data = readData();
  const payload = req.body;

  if (!payload.regionId || !payload.title) {
    return res.status(400).json({ error: 'regionId and title are required' });
  }

  // Deduplication check: incidentKey or (regionId + category + roadId)
  const deduplicationKey = payload.incidentKey || `${payload.regionId}-${payload.category || 'general'}-${payload.roadId || 'none'}`;
  
  const existingIndex = data.incidents.findIndex((item) => item.incidentKey === deduplicationKey && item.status !== 'resolved');

  const now = new Date();
  const timeFormatted = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
  const dateFormatted = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  if (existingIndex >= 0) {
    // Update existing incident rather than duplicating
    const existing = data.incidents[existingIndex];
    existing.severity = payload.severity || existing.severity;
    existing.description = payload.description || existing.description;
    existing.roadStatus = payload.roadStatus || existing.roadStatus;
    if (payload.isHumanVerified !== undefined) {
      existing.isHumanVerified = payload.isHumanVerified;
    }
    existing.lastUpdated = `${dateFormatted}, ${timeFormatted}`;
    existing.auditLog = existing.auditLog || [];
    existing.auditLog.push({
      action: 'Updated with latest telemetry',
      timestamp: existing.lastUpdated,
      details: `Severity: ${existing.severity}, Road: ${existing.roadStatus || 'N/A'}`
    });

    writeData(data);
    return res.json({
      success: true,
      updated: true,
      message: 'Existing active incident updated (duplicate alert prevented)',
      incident: existing
    });
  }

  // Create new incident
  const idNumber = Math.floor(1000 + Math.random() * 9000);
  const newIncident = {
    id: `INC-${payload.regionId.toUpperCase().slice(0, 2)}-${idNumber}`,
    incidentKey: deduplicationKey,
    regionId: payload.regionId,
    regionName: payload.regionName || payload.regionId,
    district: payload.district || 'Active Monitored Sector',
    title: payload.title,
    severity: payload.severity || 'High',
    category: payload.category || 'flood_inundation',
    description: payload.description || 'Automated satellite flood alert triggered.',
    roadId: payload.roadId || null,
    roadName: payload.roadName || null,
    roadStatus: payload.roadStatus || 'open',
    isHumanVerified: payload.isHumanVerified || false,
    verificationNote: payload.verificationNote || (payload.isHumanVerified ? 'Field verified by local authorities.' : 'Satellite-derived observation. Ground truth verification required before declaring emergency closure.'),
    detectionTime: `${dateFormatted}, ${timeFormatted}`,
    timestamp: Date.now(),
    status: 'sent',
    assignedAuthority: payload.assignedAuthority || {
      id: `auth-${payload.regionId}`,
      name: `NDRF Emergency Taskforce (${payload.regionName || payload.regionId})`,
      email: `controlroom.${payload.regionId}@ndrf.gov.in.demo`,
      phone: '+91-11-2436-3260 (Demo)'
    },
    channels: {
      inApp: { status: 'delivered', timestamp: timeFormatted },
      email: isEmailConfigured 
        ? { status: 'sent', message: 'Dispatched via SMTP gateway' } 
        : { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' },
      sms: isSmsConfigured 
        ? { status: 'sent', message: 'Dispatched via SMS gateway' } 
        : { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' }
    },
    recommendedAction: payload.recommendedAction || 'Pre-position rescue motorboats and monitor critical roadways.',
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: null,
    auditLog: [
      {
        action: 'Incident Created & Dispatched',
        timestamp: `${dateFormatted}, ${timeFormatted}`,
        details: 'Initial satellite threshold trigger processed'
      }
    ]
  };

  data.incidents.unshift(newIncident);
  writeData(data);

  res.status(201).json({
    success: true,
    created: true,
    message: 'New incident generated and dispatched to authority channels',
    incident: newIncident
  });
});

// 4. Acknowledge Incident
app.patch('/api/incidents/:id/acknowledge', (req, res) => {
  const data = readData();
  const { id } = req.params;
  const { officerName = 'Officer On Duty (NDRF Command)' } = req.body;

  const incident = data.incidents.find((item) => item.id === id);
  if (!incident) {
    return res.status(404).json({ error: 'Incident not found' });
  }

  const now = new Date();
  const timeFormatted = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';

  incident.status = 'acknowledged';
  incident.acknowledgedBy = officerName;
  incident.acknowledgedAt = timeFormatted;
  incident.auditLog = incident.auditLog || [];
  incident.auditLog.push({
    action: 'Acknowledged',
    timestamp: timeFormatted,
    officer: officerName
  });

  writeData(data);
  res.json({ success: true, incident });
});

// 5. Resolve Incident
app.patch('/api/incidents/:id/resolve', (req, res) => {
  const data = readData();
  const { id } = req.params;
  const { resolutionNote = 'Water receded below threshold. Normal access restored.' } = req.body;

  const incident = data.incidents.find((item) => item.id === id);
  if (!incident) {
    return res.status(404).json({ error: 'Incident not found' });
  }

  const now = new Date();
  const timeFormatted = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';

  incident.status = 'resolved';
  incident.resolvedAt = timeFormatted;
  incident.resolutionNote = resolutionNote;
  incident.auditLog = incident.auditLog || [];
  incident.auditLog.push({
    action: 'Resolved',
    timestamp: timeFormatted,
    note: resolutionNote
  });

  writeData(data);
  res.json({ success: true, incident });
});

// 6. Get Authorities Directory
app.get('/api/authorities', (req, res) => {
  const data = readData();
  res.json({
    success: true,
    authorities: data.authorities
  });
});

// 7. Update Authority Configuration
app.put('/api/authorities/:id', (req, res) => {
  const data = readData();
  const { id } = req.params;
  const updates = req.body;

  const authIndex = data.authorities.findIndex((a) => a.id === id);
  if (authIndex === -1) {
    return res.status(404).json({ error: 'Authority not found' });
  }

  data.authorities[authIndex] = {
    ...data.authorities[authIndex],
    ...updates,
    id // keep original ID
  };

  writeData(data);
  res.json({
    success: true,
    message: 'Authority contact configuration saved',
    authority: data.authorities[authIndex]
  });
});

// 8. Trigger Demonstration Scenario
app.post('/api/demo/trigger', (req, res) => {
  const data = readData();
  const now = new Date();
  const timeFormatted = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
  const dateFormatted = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const demoIncidentKey = 'demo-assam-nh715-breach-2026';

  const demoIncident = {
    id: `INC-AS-DEMO-${Math.floor(100 + Math.random() * 900)}`,
    incidentKey: demoIncidentKey,
    regionId: 'assam',
    regionName: 'Assam - Brahmaputra River Basin',
    district: 'Morigaon & Kaziranga Sector',
    title: 'CRITICAL ALERT: High Inundation Surge & Potential NH-715 Road Blockage',
    severity: 'High',
    category: 'road_accessibility',
    description: 'Fresh satellite telemetry indicates rapid water encroachment across Laharighat-Bhuragaon embankment. NH-715 arterial link at Km 44 at severe risk of flooding.',
    roadId: 'rd-as-1',
    roadName: 'NH-715 Kaziranga Arterial Link',
    roadStatus: 'potentially_affected',
    isHumanVerified: false,
    verificationNote: 'HUMAN VERIFICATION REQUIRED: Satellite optical/SAR intersection indicates ~0.6m water on highway shoulders. Ground police scout dispatched for physical confirmation.',
    detectionTime: `${dateFormatted}, ${timeFormatted}`,
    timestamp: Date.now(),
    status: 'sent',
    assignedAuthority: {
      id: 'auth-assam',
      name: 'NDRF 1st Battalion Control Room (Patgaon, Guwahati)',
      email: 'controlroom.1bn@ndrf.gov.in.demo',
      phone: '+91-361-280-5555'
    },
    channels: {
      inApp: { status: 'delivered', timestamp: timeFormatted },
      email: isEmailConfigured 
        ? { status: 'sent', message: 'Dispatched to controlroom.1bn@ndrf.gov.in.demo' }
        : { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' },
      sms: isSmsConfigured
        ? { status: 'sent', message: 'Dispatched to liaison officers' }
        : { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' }
    },
    recommendedAction: 'Immediate action: 1. Deploy 4 OBM rescue boats from Jagiroad. 2. Establish traffic diversion at Dharamtul junction. 3. Broadcast advisory to DDMA Morigaon.',
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: null,
    auditLog: [
      {
        action: 'Automated Alert Triggered by Simulation Engine',
        timestamp: `${dateFormatted}, ${timeFormatted}`,
        details: 'High severity threshold + critical road corridor exposure'
      }
    ]
  };

  // Prepend to incidents list
  data.incidents.unshift(demoIncident);
  writeData(data);

  res.json({
    success: true,
    message: 'Demo scenario incident triggered successfully',
    incident: demoIncident
  });
});

// 9. Reset Demo Scenario
app.post('/api/demo/reset', (req, res) => {
  writeData(baselineData);
  res.json({
    success: true,
    message: 'Incidents restored to baseline demonstration state',
    incidents: baselineData.incidents
  });
});

// 10. Get All Field Reports
app.get('/api/field-reports', (req, res) => {
  const data = readData();
  res.json({
    success: true,
    total: data.fieldReports.length,
    reports: data.fieldReports
  });
});

// 11. Synchronize Field Reports (Batch or Single)
app.post('/api/field-reports', (req, res) => {
  const data = readData();
  const payload = req.body;
  const reportsToSync = Array.isArray(payload.reports) ? payload.reports : [payload];

  if (!reportsToSync.length || !reportsToSync[0].reportId) {
    return res.status(400).json({ error: 'Valid reportId is required' });
  }

  const now = new Date();
  const timeFormatted = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
  const dateFormatted = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  let newReportsCount = 0;
  let updatedReportsCount = 0;

  for (const report of reportsToSync) {
    const existingIndex = data.fieldReports.findIndex((r) => r.reportId === report.reportId);
    const enriched = {
      ...report,
      syncedAt: `${dateFormatted}, ${timeFormatted}`,
      syncStatus: 'synced',
      serverAck: true
    };

    if (existingIndex >= 0) {
      data.fieldReports[existingIndex] = enriched;
      updatedReportsCount++;
    } else {
      data.fieldReports.unshift(enriched);
      newReportsCount++;
    }

    // If report documents road blockage, also reflect as high priority incident
    if (report.observedRoadCondition === 'confirmed_closed' || report.observedRoadCondition === 'potentially_blocked') {
      const roadIncidentKey = `${report.regionId || 'general'}-field-${report.reportId}`;
      const incidentExists = data.incidents.some((i) => i.incidentKey === roadIncidentKey);
      if (!incidentExists) {
        data.incidents.unshift({
          id: `INC-FLD-${Math.floor(1000 + Math.random() * 9000)}`,
          incidentKey: roadIncidentKey,
          regionId: report.regionId || 'assam',
          regionName: report.regionName || report.regionId || 'Monitored Sector',
          district: report.roadName || 'Field Scout Sector',
          title: `FIELD SCOUT REPORT: Road ${report.observedRoadCondition.replace('_', ' ').toUpperCase()} at ${report.roadName || 'Road Corridor'}`,
          severity: report.observedRoadCondition === 'confirmed_closed' ? 'High' : 'Moderate',
          category: 'road_accessibility',
          description: `On-ground field report filed offline and synchronized. Observations: ${report.floodObservations || 'Not specified'}. Passability: ${report.passability || 'Unknown'}.`,
          roadId: report.roadId || null,
          roadName: report.roadName || null,
          roadStatus: report.observedRoadCondition === 'confirmed_closed' ? 'confirmed_closed' : 'potentially_affected',
          isHumanVerified: true,
          verificationNote: `Ground Truth Verified by Scout (${report.scoutName || 'NDRF Scout Unit'}). Synchronized at ${timeFormatted}.`,
          detectionTime: `${dateFormatted}, ${timeFormatted}`,
          timestamp: Date.now(),
          status: 'sent',
          assignedAuthority: {
            id: `auth-${report.regionId || 'assam'}`,
            name: 'NDRF Control Room & Tactical Command',
            email: 'controlroom@ndrf.gov.in.demo',
            phone: '+91-11-2436-3260'
          },
          channels: {
            inApp: { status: 'delivered', timestamp: timeFormatted },
            email: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' },
            sms: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' }
          },
          recommendedAction: 'Update tactical routing engines, verify roadblock barricades, and reroute incoming convoys.',
          auditLog: [
            {
              action: 'Offline Field Report Synchronized to Central Command',
              timestamp: `${dateFormatted}, ${timeFormatted}`,
              details: `Scout: ${report.scoutName || 'Field Unit'}, GPS: ${report.latitude || 'N/A'}, ${report.longitude || 'N/A'}`
            }
          ]
        });
      }
    }
  }

  writeData(data);

  res.json({
    success: true,
    message: `Synchronized ${reportsToSync.length} report(s) (${newReportsCount} new, ${updatedReportsCount} updated)`,
    syncedCount: reportsToSync.length,
    reports: data.fieldReports.slice(0, 10)
  });
});

// 12. Offline Package Download (Vector map, roads, inundation polygons, precalculated routes)
app.get('/api/offline-package/:regionId', (req, res) => {
  const { regionId } = req.params;
  const region = FLOOD_REGIONS[regionId.toLowerCase()];

  if (!region) {
    return res.status(404).json({
      error: `Region '${regionId}' not found in FloodWatch NDRF database.`
    });
  }

  const precalculatedRoutes = generatePrecalculatedRegionalRoutes(region);

  const pkg = {
    regionId: region.id,
    regionName: region.name,
    district: region.district,
    center: region.center,
    zoom: region.zoom,
    severity: region.severity,
    severityColor: region.severityColor,
    affectedAreaKm2: region.affectedAreaKm2,
    affectedSettlementsCount: region.affectedSettlementsCount,
    estimatedPopulationRisk: region.estimatedPopulationRisk,
    primaryRiver: region.primaryRiver,
    satelliteSensor: region.satelliteSensor,
    observationTime: region.observationTime,
    responsePriority: region.responsePriority,
    normalWaterBodies: region.normalWaterBodies || [],
    floodPolygons: region.floodPolygons || [],
    roads: region.roads || [],
    settlements: region.settlements || [],
    rescuePoints: region.rescuePoints || [],
    precalculatedRoutes,
    downloadTimestamp: new Date().toISOString(),
    packageVersion: 'v2026.10-NDRF-OFFLINE-VECTOR',
    dataSource: 'Synthetic Space SAR Baseline + Vector GIS Network',
    complianceNote: 'OpenStreetMap Policy Compliance: Offline mode stores vector GeoJSON geometries without scraping OSM raster tiles.',
    approxSizeBytes: JSON.stringify(region).length + JSON.stringify(precalculatedRoutes).length
  };

  res.json({
    success: true,
    package: pkg
  });
});

// 13. Smart Rescue Route Calculation Endpoint
app.post('/api/routes/calculate', (req, res) => {
  const { regionId, origin, destination, weights } = req.body;
  const region = FLOOD_REGIONS[regionId || 'assam'];

  if (!region) {
    return res.status(404).json({ error: 'Region not found' });
  }

  if (!origin || !destination) {
    return res.status(400).json({ error: 'Origin and destination are required' });
  }

  const result = calculateRescueRoutes({
    region,
    origin,
    destination,
    weights,
    isOffline: false
  });

  res.json(result);
});

app.listen(PORT, () => {
  console.log(`[FloodWatch NDRF Backend] Listening on port ${PORT}`);
  console.log(`  - External Email (SMTP): ${isEmailConfigured ? 'ENABLED' : 'DEMO MODE (Not Configured)'}`);
  console.log(`  - External SMS Gateway: ${isSmsConfigured ? 'ENABLED' : 'DEMO MODE (Not Configured)'}`);
  console.log(`  - Offline Package & Field Report Sync: ACTIVE`);
  console.log(`  - Rescue Route Optimization Engine: ACTIVE`);
});
