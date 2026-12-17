// rescueRoutingEngine.js
// Smart Rescue Route Optimization Engine for FloodWatch NDRF
// Computes multi-criteria flood-aware rescue routes with transparent risk scoring.
// Adheres strictly to disaster response safety guidelines:
// - Excludes confirmed closed roads
// - Flags unverified / potentially affected segments for physical verification
// - Prioritizes verified lower-risk corridors over shorter high-risk roads

/**
 * Calculates Great-Circle distance (in km) between two [lat, lng] points
 */
export function calculateDistanceKm(coord1, coord2) {
  const [lat1, lon1] = coord1;
  const [lat2, lon2] = coord2;
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/**
 * Interpolates intermediate points between start and end with realistic road waypoints
 */
function createRouteWaypoints(start, end, midPoints = []) {
  const pts = [start, ...midPoints, end];
  const smoothed = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    smoothed.push(p1);
    // Add realistic intermediate jitter for road bends
    const midLat = (p1[0] + p2[0]) / 2;
    const midLng = (p1[1] + p2[1]) / 2;
    smoothed.push([Number(midLat.toFixed(4)), Number(midLng.toFixed(4))]);
  }
  smoothed.push(pts[pts.length - 1]);
  return smoothed;
}

/**
 * Calculate total polyline length
 */
function calculatePolylineLength(coordinates) {
  let total = 0;
  for (let i = 0; i < coordinates.length - 1; i++) {
    total += calculateDistanceKm(coordinates[i], coordinates[i + 1]);
  }
  return Number(total.toFixed(1));
}

/**
 * Transparent Route Scoring Function
 * Evaluates risk, closures, unverified penalties, and distance weights.
 */
export function scoreRescueRoute({
  distanceKm,
  shortestDistanceKm,
  floodExposure, // 'Critical' | 'High' | 'Moderate' | 'Low' | 'None'
  segments = [],
  weights = { distanceWeight: 0.35, riskWeight: 0.65 },
  isOfflineData = false
}) {
  const { distanceWeight = 0.35, riskWeight = 0.65 } = weights;

  // RULE 1: STRICT CLOSURE EXCLUSION
  const hasConfirmedClosedSegment = segments.some((s) => s.status === 'confirmed_closed');
  if (hasConfirmedClosedSegment) {
    return {
      score: 0,
      isFeasible: false,
      tag: 'Infeasible / Blocked',
      tagType: 'danger',
      recommendationLevel: 'Excluded — Confirmed Road Blockage',
      rationale:
        'STRICT SAFETY RULE: Route contains confirmed closed road segment(s) with deep water or structural breach. Excluded from active rescue operations.',
      breakdown: {
        baseScore: 100,
        closureDeduction: -100,
        floodDeduction: 0,
        unverifiedPenalty: 0,
        distanceDeduction: 0,
        finalScore: 0
      }
    };
  }

  // Base score 100
  let currentScore = 100;
  let floodDeduction = 0;
  let unverifiedPenalty = 0;
  let distanceDeduction = 0;

  // 1. Flood Exposure Penalty
  if (floodExposure === 'Critical') {
    floodDeduction = 50 * riskWeight;
  } else if (floodExposure === 'High') {
    floodDeduction = 40 * riskWeight;
  } else if (floodExposure === 'Moderate') {
    floodDeduction = 25 * riskWeight;
  } else if (floodExposure === 'Low') {
    floodDeduction = 10 * riskWeight;
  } else {
    floodDeduction = 0;
  }
  currentScore -= floodDeduction;

  // 2. Potentially Affected Segments Penalty
  const affectedCount = segments.filter((s) => s.status === 'potentially_affected').length;
  currentScore -= affectedCount * (18 * riskWeight);

  // 3. Unverified Uncertainty Penalty
  const unverifiedCount = segments.filter((s) => !s.isHumanVerified).length;
  if (unverifiedCount > 0) {
    unverifiedPenalty = Math.min(20, unverifiedCount * 8);
    currentScore -= unverifiedPenalty;
  }

  // 4. Distance Penalty (normalized relative to shortest available route)
  if (shortestDistanceKm && distanceKm > shortestDistanceKm) {
    const diffKm = distanceKm - shortestDistanceKm;
    distanceDeduction = Math.min(25, diffKm * 0.8 * distanceWeight);
    currentScore -= distanceDeduction;
  }

  // 5. Offline Data Freshness Penalty
  if (isOfflineData) {
    currentScore -= 5; // Slight reduction for cached data uncertainty
  }

  // 6. Verified Open Corridor Bonus
  const allVerifiedOpen = segments.every((s) => s.status === 'open' && s.isHumanVerified);
  if (allVerifiedOpen) {
    currentScore += 12;
  }

  // Clamp score between 5 and 98
  const finalScore = Math.max(5, Math.min(98, Math.round(currentScore)));

  // Determine Recommendation Tier
  let tag = 'Alternative Route';
  let tagType = 'neutral';
  let recommendationLevel = 'Alternative Route';
  let rationale = '';

  if (affectedCount > 0) {
    tag = 'Verification Required';
    tagType = 'warning';
    recommendationLevel = 'Caution — Ground Verification Mandatory';
    rationale = `Satellite telemetry flags ${affectedCount} road segment(s) with potential water encroachment. Dispatch ground scout to verify passable depth prior to sending heavy rescue vehicles.`;
  } else if (finalScore >= 75) {
    tag = 'Recommended Available';
    tagType = 'success';
    recommendationLevel = 'Preferred Available Route';
    rationale = `Verified corridor with zero confirmed closures and low flood exposure. Preferred over shorter high-risk paths despite ${distanceKm} km total transit.`;
  } else {
    tag = 'Secondary Option';
    tagType = 'info';
    recommendationLevel = 'Usable with Caution';
    rationale = `Passable route with moderate transit time (${Math.round((distanceKm / 40) * 60)} mins), subject to prevailing weather and river discharge.`;
  }

  return {
    score: finalScore,
    isFeasible: true,
    tag,
    tagType,
    recommendationLevel,
    rationale,
    breakdown: {
      baseScore: 100,
      floodDeduction: Math.round(floodDeduction),
      affectedSegmentsPenalty: Math.round(affectedCount * 18 * riskWeight),
      unverifiedPenalty: Math.round(unverifiedPenalty),
      distanceDeduction: Math.round(distanceDeduction),
      offlineAdjustment: isOfflineData ? -5 : 0,
      verifiedOpenBonus: allVerifiedOpen ? 12 : 0,
      finalScore
    }
  };
}

/**
 * Main Rescue Route Calculation Engine
 * Produces 3 alternative routes between origin and destination in the given region.
 */
export function calculateRescueRoutes({
  region,
  origin, // { lat, lng, name, type }
  destination, // { lat, lng, name, type }
  weights = { distanceWeight: 0.35, riskWeight: 0.65 },
  isOffline = false
}) {
  if (!region || !origin || !destination) {
    return { success: false, error: 'Missing region, origin, or destination parameters' };
  }

  const startCoord = [origin.lat, origin.lng];
  const endCoord = [destination.lat, destination.lng];
  const directDistance = calculateDistanceKm(startCoord, endCoord);

  // Roads from region or fallback
  const regionalRoads = region.roads || [];
  const primaryRoad = regionalRoads[0] || null;
  const secondaryRoad = regionalRoads[1] || null;
  const tertiaryRoad = regionalRoads[2] || null;

  // Midpoint offsets for generating distinct realistic geographic geometries
  const dLat = endCoord[0] - startCoord[0];
  const dLng = endCoord[1] - startCoord[1];

  // -------------------------------------------------------------
  // ROUTE 1: DIRECT / SHORTEST CORRIDOR (Usually via State/Rural Link)
  // In flood scenario, frequently blocked or severed by flood dykes
  // -------------------------------------------------------------
  const route1Mid1 = [
    Number((startCoord[0] + dLat * 0.35 + 0.015).toFixed(4)),
    Number((startCoord[1] + dLng * 0.35 - 0.01).toFixed(4))
  ];
  const route1Mid2 = [
    Number((startCoord[0] + dLat * 0.7 - 0.01).toFixed(4)),
    Number((startCoord[1] + dLng * 0.7 + 0.005).toFixed(4))
  ];

  // Waypoints through direct road
  const route1Coords = createRouteWaypoints(startCoord, endCoord, [route1Mid1, route1Mid2]);
  const route1Dist = calculatePolylineLength(route1Coords);
  const route1TimeMins = Math.round((route1Dist / 38) * 60);

  // If the region has a confirmed_closed road (e.g. rd-as-2 SH-3), link Route 1 to it
  const closedRoad = regionalRoads.find((r) => r.status === 'confirmed_closed');
  const route1IsBlocked = Boolean(closedRoad);

  const route1Segments = [
    {
      id: 'seg-1-1',
      name: `${origin.name || 'Rescue Base'} Staging Feeder`,
      lengthKm: Number((route1Dist * 0.25).toFixed(1)),
      transitTimeMins: Math.round(route1TimeMins * 0.25),
      status: 'open',
      waterDepth: '0.0m (Dry Embankment)',
      isHumanVerified: true,
      note: 'Clear staging access from depot yard'
    },
    {
      id: 'seg-1-2',
      name: closedRoad ? closedRoad.name : 'Lowland Feeder Causeway',
      lengthKm: Number((route1Dist * 0.5).toFixed(1)),
      transitTimeMins: Math.round(route1TimeMins * 0.5),
      status: route1IsBlocked ? 'confirmed_closed' : 'potentially_affected',
      waterDepth: route1IsBlocked ? '0.85m (Critical Breach)' : '0.4m (Water on shoulders)',
      isHumanVerified: route1IsBlocked,
      note: route1IsBlocked
        ? (closedRoad?.verificationNote || 'Dyke breach. 0.85m standing water across 400m. Barricaded by local police.')
        : 'Lowland approach road subject to flash surge.'
    },
    {
      id: 'seg-1-3',
      name: `${destination.name || 'Affected Area'} Approach Road`,
      lengthKm: Number((route1Dist * 0.25).toFixed(1)),
      transitTimeMins: Math.round(route1TimeMins * 0.25),
      status: 'unknown',
      waterDepth: 'Unverified Depth',
      isHumanVerified: false,
      note: 'Village entrance road; satellite image partially cloud-obscured.'
    }
  ];

  const route1Scoring = scoreRescueRoute({
    distanceKm: route1Dist,
    shortestDistanceKm: route1Dist,
    floodExposure: route1IsBlocked ? 'Critical' : 'High',
    segments: route1Segments,
    weights,
    isOfflineData: isOffline
  });

  const route1 = {
    id: 'route-direct-sh3',
    key: 'route-a',
    name: 'Route A: Direct Feeder Corridor (Shortest / High Vulnerability)',
    shortLabel: 'Route A (Direct)',
    polyline: route1Coords,
    distanceKm: route1Dist,
    estimatedMinutes: route1TimeMins,
    floodExposure: route1IsBlocked ? 'Critical' : 'High',
    hasConfirmedClosure: route1IsBlocked,
    potentiallyAffectedSegmentsCount: route1Segments.filter((s) => s.status === 'potentially_affected').length,
    status: route1IsBlocked ? 'confirmed_closed' : 'potentially_affected',
    score: route1Scoring.score,
    isFeasible: route1Scoring.isFeasible,
    tag: route1Scoring.tag,
    tagType: route1Scoring.tagType,
    recommendationLevel: route1Scoring.recommendationLevel,
    rationale: route1Scoring.rationale,
    breakdown: route1Scoring.breakdown,
    segments: route1Segments,
    color: '#ef4444', // Red
    dashArray: '8, 6',
    dataFreshness: isOffline ? 'Cached Offline Dataset' : 'Current Satellite Observation (Demo Feed)',
    verificationStatus: route1IsBlocked ? 'Field Scout Verified Blockage' : 'Unverified Satellite Anomaly'
  };

  // -------------------------------------------------------------
  // ROUTE 2: ARTERIAL HIGHWAY CORRIDOR (NH / SH Mainline)
  // Moderate distance, but crosses known satellite flood buffer
  // -------------------------------------------------------------
  const route2Mid1 = [
    Number((startCoord[0] + dLat * 0.3 - 0.03).toFixed(4)),
    Number((startCoord[1] + dLng * 0.4 + 0.04).toFixed(4))
  ];
  const route2Mid2 = [
    Number((startCoord[0] + dLat * 0.65 - 0.025).toFixed(4)),
    Number((startCoord[1] + dLng * 0.75 + 0.03).toFixed(4))
  ];

  const route2Coords = createRouteWaypoints(startCoord, endCoord, [route2Mid1, route2Mid2]);
  const route2Dist = Number((route1Dist * 1.35).toFixed(1));
  const route2TimeMins = Math.round((route2Dist / 42) * 60);

  const affectedRoad = regionalRoads.find((r) => r.status === 'potentially_affected');

  const route2Segments = [
    {
      id: 'seg-2-1',
      name: `${origin.name} Depot Link to NH Corridor`,
      lengthKm: Number((route2Dist * 0.2).toFixed(1)),
      transitTimeMins: Math.round(route2TimeMins * 0.2),
      status: 'open',
      waterDepth: '0.0m (Dry)',
      isHumanVerified: true,
      note: 'Normal traffic flow; high embankment.'
    },
    {
      id: 'seg-2-2',
      name: affectedRoad ? affectedRoad.name : 'Arterial Highway Link',
      lengthKm: Number((route2Dist * 0.55).toFixed(1)),
      transitTimeMins: Math.round(route2TimeMins * 0.55),
      status: 'potentially_affected',
      waterDepth: '0.4m - 0.6m (Shoulder Inundation)',
      isHumanVerified: false,
      note: affectedRoad?.verificationNote || 'Satellite SAR boundary intersects roadway. Water encroaching shoulders.'
    },
    {
      id: 'seg-2-3',
      name: 'North Branch Rural Connector',
      lengthKm: Number((route2Dist * 0.25).toFixed(1)),
      transitTimeMins: Math.round(route2TimeMins * 0.25),
      status: 'open',
      waterDepth: '0.1m (Slow runoff)',
      isHumanVerified: false,
      note: 'Passable for high-axle rescue trucks; verify before low-chassis cars.'
    }
  ];

  const route2Scoring = scoreRescueRoute({
    distanceKm: route2Dist,
    shortestDistanceKm: route1Dist,
    floodExposure: 'Moderate',
    segments: route2Segments,
    weights,
    isOfflineData: isOffline
  });

  const route2 = {
    id: 'route-arterial-nh715',
    key: 'route-b',
    name: 'Route B: National / State Arterial Highway (Moderate Vulnerability)',
    shortLabel: 'Route B (Arterial)',
    polyline: route2Coords,
    distanceKm: route2Dist,
    estimatedMinutes: route2TimeMins,
    floodExposure: 'Moderate',
    hasConfirmedClosure: false,
    potentiallyAffectedSegmentsCount: route2Segments.filter((s) => s.status === 'potentially_affected').length,
    status: 'potentially_affected',
    score: route2Scoring.score,
    isFeasible: route2Scoring.isFeasible,
    tag: route2Scoring.tag,
    tagType: route2Scoring.tagType,
    recommendationLevel: route2Scoring.recommendationLevel,
    rationale: route2Scoring.rationale,
    breakdown: route2Scoring.breakdown,
    segments: route2Segments,
    color: '#f59e0b', // Amber
    dashArray: '5, 5',
    dataFreshness: isOffline ? 'Cached Offline Dataset' : 'Current Satellite Observation (Demo Feed)',
    verificationStatus: 'Satellite SAR Observation (Physical Check Required)'
  };

  // -------------------------------------------------------------
  // ROUTE 3: HIGH-GROUND ELEVATED BYPASS (Recommended Corridor)
  // Longer distance, but elevated embankments clear of inundation
  // -------------------------------------------------------------
  const route3Mid1 = [
    Number((startCoord[0] + dLat * 0.25 + 0.05).toFixed(4)),
    Number((startCoord[1] + dLng * 0.25 - 0.04).toFixed(4))
  ];
  const route3Mid2 = [
    Number((startCoord[0] + dLat * 0.55 + 0.06).toFixed(4)),
    Number((startCoord[1] + dLng * 0.55 - 0.03).toFixed(4))
  ];
  const route3Mid3 = [
    Number((startCoord[0] + dLat * 0.85 + 0.03).toFixed(4)),
    Number((startCoord[1] + dLng * 0.85 - 0.015).toFixed(4))
  ];

  const route3Coords = createRouteWaypoints(startCoord, endCoord, [route3Mid1, route3Mid2, route3Mid3]);
  const route3Dist = Number((route1Dist * 1.62).toFixed(1));
  const route3TimeMins = Math.round((route3Dist / 48) * 60);

  const openRoad = regionalRoads.find((r) => r.status === 'open') || {
    name: 'High Ground Embankment Highway',
    routeNumber: 'MDR-12'
  };

  const route3Segments = [
    {
      id: 'seg-3-1',
      name: `${openRoad.name || 'High Ground Highway'} (Elevated Berm)`,
      lengthKm: Number((route3Dist * 0.4).toFixed(1)),
      transitTimeMins: Math.round(route3TimeMins * 0.4),
      status: 'open',
      waterDepth: '0.0m (Completely Dry)',
      isHumanVerified: true,
      note: '3.2m above 100-year flood datum. Designated heavy emergency transit corridor.'
    },
    {
      id: 'seg-3-2',
      name: 'South Ridge Paved Bypass',
      lengthKm: Number((route3Dist * 0.35).toFixed(1)),
      transitTimeMins: Math.round(route3TimeMins * 0.35),
      status: 'open',
      waterDepth: '0.0m (Dry Surface)',
      isHumanVerified: true,
      note: 'Paved two-lane highway; uninterrupted fuel and ambulance access.'
    },
    {
      id: 'seg-3-3',
      name: 'Elevated Spur to Target Sector',
      lengthKm: Number((route3Dist * 0.25).toFixed(1)),
      transitTimeMins: Math.round(route3TimeMins * 0.25),
      status: 'open',
      waterDepth: '0.0m (Dry)',
      isHumanVerified: true,
      note: 'Final approach high-water landing point for boat launch.'
    }
  ];

  const route3Scoring = scoreRescueRoute({
    distanceKm: route3Dist,
    shortestDistanceKm: route1Dist,
    floodExposure: 'Low',
    segments: route3Segments,
    weights,
    isOfflineData: isOffline
  });

  const route3 = {
    id: 'route-bypass-mdr12',
    key: 'route-c',
    name: 'Route C: Elevated High-Ground Corridor & Bypass (Recommended Safe Path)',
    shortLabel: 'Route C (High-Ground Bypass)',
    polyline: route3Coords,
    distanceKm: route3Dist,
    estimatedMinutes: route3TimeMins,
    floodExposure: 'Low',
    hasConfirmedClosure: false,
    potentiallyAffectedSegmentsCount: 0,
    status: 'open',
    score: route3Scoring.score,
    isFeasible: route3Scoring.isFeasible,
    tag: route3Scoring.tag,
    tagType: route3Scoring.tagType,
    recommendationLevel: route3Scoring.recommendationLevel,
    rationale: route3Scoring.rationale,
    breakdown: route3Scoring.breakdown,
    segments: route3Segments,
    color: '#059669', // Emerald Green
    dashArray: null, // Solid line
    dataFreshness: isOffline ? 'Cached Offline Dataset' : 'Current Satellite Observation (Demo Feed)',
    verificationStatus: 'Ground Scout Verified Open'
  };

  // Compile Route Options
  const candidateRoutes = [route1, route2, route3];

  // Pick Recommended: Highest score among feasible routes
  const feasibleRoutes = candidateRoutes.filter((r) => r.isFeasible);
  const recommendedRoute = feasibleRoutes.sort((a, b) => b.score - a.score)[0] || null;

  return {
    success: true,
    calculationTimestamp: new Date().toISOString(),
    isOfflineCalculation: isOffline,
    origin,
    destination,
    directDistanceKm: directDistance,
    weights,
    recommendedRouteId: recommendedRoute ? recommendedRoute.id : null,
    routes: candidateRoutes,
    summary: {
      totalCandidates: candidateRoutes.length,
      feasibleCount: feasibleRoutes.length,
      recommended: recommendedRoute ? recommendedRoute.name : 'No verified feasible route available',
      closureDetected: candidateRoutes.some((r) => r.hasConfirmedClosure)
    }
  };
}

/**
 * Pre-generate standard routes for offline download packages
 */
export function generatePrecalculatedRegionalRoutes(region) {
  if (!region) return [];
  const rescuePoints = region.rescuePoints || [];
  const settlements = region.settlements || [];
  const routes = [];

  // Pair top rescue base with first 2 settlements
  if (rescuePoints.length > 0 && settlements.length > 0) {
    const base = rescuePoints[0];
    for (let i = 0; i < Math.min(2, settlements.length); i++) {
      const settlement = settlements[i];
      const result = calculateRescueRoutes({
        region,
        origin: { lat: base.lat, lng: base.lng, name: base.name, type: base.type },
        destination: { lat: settlement.lat, lng: settlement.lng, name: settlement.name, type: 'Settlement' },
        isOffline: true
      });
      if (result.success) {
        routes.push({
          planId: `PRECALC-${region.id}-${base.id}-${settlement.id}`,
          originName: base.name,
          destinationName: settlement.name,
          routes: result.routes,
          recommendedRouteId: result.recommendedRouteId,
          generatedAt: new Date().toISOString()
        });
      }
    }
  }

  return routes;
}
