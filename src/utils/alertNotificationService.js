// Smart Flood Alert & Authority Notification Service Client
// Interfaces with /api backend with seamless localStorage fallback

const LOCAL_STORAGE_KEY = 'floodwatch_ndrf_incidents_v2';
const AUTHORITIES_STORAGE_KEY = 'floodwatch_ndrf_authorities_v2';

// Default initial incidents if localStorage is empty
const INITIAL_INCIDENTS = [
  {
    id: 'INC-AS-01',
    incidentKey: 'assam-flood-surge-bhuragaon',
    regionId: 'assam',
    regionName: 'Assam - Brahmaputra River Basin',
    district: 'Morigaon & Kaziranga Sector',
    title: 'High Flood Inundation Surge — Morigaon Diara Sector',
    severity: 'High',
    category: 'flood_surge',
    description: 'Satellite SAR analysis shows 482.6 km² flood inundation with river gauge 1.84m above danger level.',
    roadId: 'rd-as-1',
    roadName: 'NH-715 Kaziranga Arterial Link',
    roadStatus: 'potentially_affected',
    isHumanVerified: false,
    verificationNote: 'Satellite anomaly detected over Km 42-46. Ground scout verification required before declaring total highway closure.',
    detectionTime: '23 Oct 2026, 06:30 IST',
    timestamp: Date.now() - 3600000,
    status: 'sent',
    assignedAuthority: {
      id: 'auth-assam',
      name: 'NDRF 1st Battalion Control Room (Guwahati)',
      email: 'controlroom.1bn@ndrf.gov.in.demo',
      phone: '+91-361-280-5555'
    },
    channels: {
      inApp: { status: 'delivered', timestamp: '06:30:12 IST' },
      email: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' },
      sms: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' }
    },
    recommendedAction: 'Pre-position 8 IRBs at Jagiroad; dispatch scout team to verify NH-715 culvert clearance.',
    acknowledgedBy: 'Sub-Inspector R. Sharma (NDRF 1st Bn)',
    acknowledgedAt: '06:45 IST',
    resolvedAt: null
  },
  {
    id: 'INC-AS-02',
    incidentKey: 'assam-road-blockage-sh3',
    regionId: 'assam',
    regionName: 'Assam - Brahmaputra River Basin',
    district: 'Morigaon Sector',
    title: 'Road Submergence — SH-3 Laharighat Feeder Road',
    severity: 'High',
    category: 'road_accessibility',
    description: 'Water overflowing embankment across rural feeder corridor SH-3 between Laharighat and Bhuragaon.',
    roadId: 'rd-as-2',
    roadName: 'SH-3 Laharighat Feeder Road',
    roadStatus: 'confirmed_closed',
    isHumanVerified: true,
    verificationNote: 'Field verification confirmed by local police outpost: 0.85m standing water across 400m stretch near dyke breach. Route barricaded.',
    detectionTime: '23 Oct 2026, 07:15 IST',
    timestamp: Date.now() - 1800000,
    status: 'acknowledged',
    assignedAuthority: {
      id: 'auth-assam',
      name: 'NDRF 1st Battalion & DDMA Morigaon',
      email: 'controlroom.1bn@ndrf.gov.in.demo',
      phone: '+91-361-280-5555'
    },
    channels: {
      inApp: { status: 'delivered', timestamp: '07:15:05 IST' },
      email: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' },
      sms: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' }
    },
    recommendedAction: 'Reroute rescue vehicles via Mayong high ground route; boats required for hamlet access.',
    acknowledgedBy: 'DDMA Emergency Duty Officer',
    acknowledgedAt: '07:28 IST',
    resolvedAt: null
  }
];

export async function fetchServerStatus() {
  try {
    const res = await fetch('/api/status');
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    // Backend offline / static mode fallback
  }
  return {
    status: 'online-local',
    mode: 'Hackathon Demonstration Prototype (Local Mode)',
    service: 'FloodWatch NDRF Alert Service',
    externalChannels: {
      email: { configured: false, notice: 'Demo Mode — External notifications are not configured' },
      sms: { configured: false, notice: 'Demo Mode — External notifications are not configured' },
      inApp: { configured: true, notice: 'Active Live Telemetry Dispatch' }
    }
  };
}

export async function fetchIncidents() {
  try {
    const res = await fetch('/api/incidents');
    if (res.ok) {
      const data = await res.json();
      if (data.incidents && Array.isArray(data.incidents)) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data.incidents));
        return data.incidents;
      }
    }
  } catch (err) {
    // Fall back to localStorage
  }

  const local = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (local) {
    try {
      return JSON.parse(local);
    } catch (e) {}
  }
  return INITIAL_INCIDENTS;
}

export async function createOrUpdateIncident(incidentPayload) {
  try {
    const res = await fetch('/api/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(incidentPayload)
    });
    if (res.ok) {
      const data = await res.json();
      return data.incident;
    }
  } catch (err) {
    // Fall back to localStorage
  }

  // Local storage handling with deduplication
  const localList = (await fetchIncidents()) || [];
  const deduplicationKey = incidentPayload.incidentKey || `${incidentPayload.regionId}-${incidentPayload.category || 'general'}-${incidentPayload.roadId || 'none'}`;

  const existingIndex = localList.findIndex(
    (item) => item.incidentKey === deduplicationKey && item.status !== 'resolved'
  );

  const now = new Date();
  const timeFormatted = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
  const dateFormatted = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  if (existingIndex >= 0) {
    const updated = {
      ...localList[existingIndex],
      severity: incidentPayload.severity || localList[existingIndex].severity,
      description: incidentPayload.description || localList[existingIndex].description,
      roadStatus: incidentPayload.roadStatus || localList[existingIndex].roadStatus,
      isHumanVerified: incidentPayload.isHumanVerified !== undefined ? incidentPayload.isHumanVerified : localList[existingIndex].isHumanVerified,
      lastUpdated: `${dateFormatted}, ${timeFormatted}`
    };
    localList[existingIndex] = updated;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(localList));
    return updated;
  }

  const newId = `INC-${incidentPayload.regionId.toUpperCase().slice(0, 2)}-${Math.floor(1000 + Math.random() * 9000)}`;
  const newIncident = {
    ...incidentPayload,
    id: newId,
    incidentKey: deduplicationKey,
    detectionTime: `${dateFormatted}, ${timeFormatted}`,
    timestamp: Date.now(),
    status: 'sent',
    channels: {
      inApp: { status: 'delivered', timestamp: timeFormatted },
      email: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' },
      sms: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' }
    }
  };

  localList.unshift(newIncident);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(localList));
  return newIncident;
}

export async function acknowledgeIncident(incidentId, officerName = 'Officer On Duty (NDRF Command)') {
  try {
    const res = await fetch(`/api/incidents/${incidentId}/acknowledge`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ officerName })
    });
    if (res.ok) {
      const data = await res.json();
      return data.incident;
    }
  } catch (err) {}

  // Local fallback
  const list = (await fetchIncidents()) || [];
  const item = list.find((i) => i.id === incidentId);
  if (item) {
    const timeFormatted = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    item.status = 'acknowledged';
    item.acknowledgedBy = officerName;
    item.acknowledgedAt = timeFormatted;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
    return item;
  }
  return null;
}

export async function resolveIncident(incidentId, resolutionNote = 'Water receded below threshold. Normal access restored.') {
  try {
    const res = await fetch(`/api/incidents/${incidentId}/resolve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolutionNote })
    });
    if (res.ok) {
      const data = await res.json();
      return data.incident;
    }
  } catch (err) {}

  // Local fallback
  const list = (await fetchIncidents()) || [];
  const item = list.find((i) => i.id === incidentId);
  if (item) {
    const timeFormatted = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
    item.status = 'resolved';
    item.resolvedAt = timeFormatted;
    item.resolutionNote = resolutionNote;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
    return item;
  }
  return null;
}

export async function triggerDemoScenario() {
  try {
    const res = await fetch('/api/demo/trigger', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      return data.incident;
    }
  } catch (err) {}

  // Local fallback demo trigger
  const now = new Date();
  const timeFormatted = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
  const dateFormatted = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const demoIncident = {
    id: `INC-AS-DEMO-${Math.floor(100 + Math.random() * 900)}`,
    incidentKey: 'demo-assam-nh715-breach-2026',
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
      email: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' },
      sms: { status: 'demo_mode', message: 'Demo Mode — External notifications are not configured' }
    },
    recommendedAction: 'Immediate action: 1. Deploy 4 OBM rescue boats from Jagiroad. 2. Establish traffic diversion at Dharamtul junction. 3. Broadcast advisory to DDMA Morigaon.',
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: null
  };

  const list = (await fetchIncidents()) || [];
  list.unshift(demoIncident);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  return demoIncident;
}

export async function resetDemoScenario() {
  try {
    const res = await fetch('/api/demo/reset', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data.incidents));
      return data.incidents;
    }
  } catch (err) {}

  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_INCIDENTS));
  return INITIAL_INCIDENTS;
}

export async function fetchFieldReports() {
  try {
    const res = await fetch('/api/field-reports');
    if (res.ok) {
      const data = await res.json();
      return data.reports || [];
    }
  } catch (err) {
    console.warn('[AlertService] Failed to fetch server field reports, offline fallback');
  }
  return [];
}

export async function syncFieldReports(reports) {
  const res = await fetch('/api/field-reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reports })
  });
  if (!res.ok) {
    throw new Error(`Sync HTTP error ${res.status}`);
  }
  return await res.json();
}

export async function fetchOfflinePackage(regionId) {
  const res = await fetch(`/api/offline-package/${regionId}`);
  if (!res.ok) {
    throw new Error(`Failed to download offline package for ${regionId}: HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.package;
}

export async function calculateRescueRoutesApi({ regionId, origin, destination, weights }) {
  const res = await fetch('/api/routes/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ regionId, origin, destination, weights })
  });
  if (!res.ok) {
    throw new Error(`Route calculation failed: HTTP ${res.status}`);
  }
  return await res.json();
}

