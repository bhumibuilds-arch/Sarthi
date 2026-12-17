// Demonstration Data for FloodWatch NDRF Prototype
// NOTE: All flood polygons, severity indices, and settlement statistics are synthetic demonstration datasets
// prepared for the hackathon prototype. These models are structured to be replaced by live ISRO/Copernicus SAR backscatter feeds.

export const FLOOD_REGIONS = {
  assam: {
    id: 'assam',
    name: 'Assam - Brahmaputra River Basin',
    district: 'Morigaon & Kaziranga Sector',
    center: [26.25, 92.35],
    zoom: 10,
    severity: 'High', // 'Low' | 'Moderate' | 'High'
    severityColor: '#ef4444',
    affectedAreaKm2: 482.6,
    affectedSettlementsCount: 47,
    estimatedPopulationRisk: '124,500',
    primaryRiver: 'Brahmaputra River & Kopili Confluence',
    satelliteSensor: 'Sentinel-1 C-Band SAR (10m resolution) / RISAT-1A',
    observationTime: 'Demonstration Acquisition (Synthetic Pass: 06:15 IST)',
    responsePriority: {
      level: 'Priority 1 - Immediate Boat Rescue',
      summary: 'High water surge in low-lying char areas. 12 riverine hamlets isolated. Deploy motorized inflatable craft from Jagiroad staging depot immediately.'
    },
    // Normal water body river polyline / polygon
    normalWaterBodies: [
      {
        name: 'Brahmaputra Main Channel',
        coordinates: [
          [26.38, 92.05],
          [26.35, 92.15],
          [26.32, 92.28],
          [26.29, 92.42],
          [26.27, 92.55],
          [26.30, 92.68],
          [26.33, 92.80]
        ],
        type: 'river'
      }
    ],
    // Flood Inundation Polygons (Demonstration)
    floodPolygons: [
      // Severe Inundation Area 1 (Red)
      {
        id: 'poly-as-1',
        name: 'Bhuragaon - Laharighat Floodplain Zone',
        severity: 'High',
        color: '#dc2626',
        fillColor: '#ef4444',
        fillOpacity: 0.55,
        estimatedDepth: '1.8m - 2.6m',
        waterType: 'Severe Inundation (>1.5m Depth)',
        coordinates: [
          [26.33, 92.20],
          [26.37, 92.26],
          [26.35, 92.38],
          [26.30, 92.44],
          [26.26, 92.38],
          [26.28, 92.25]
        ]
      },
      // Severe Inundation Area 2 (Red)
      {
        id: 'poly-as-2',
        name: 'Kaziranga Buffer - Bagori Lowlands',
        severity: 'High',
        color: '#dc2626',
        fillColor: '#ef4444',
        fillOpacity: 0.55,
        estimatedDepth: '2.1m - 3.2m',
        waterType: 'Severe Inundation (>1.5m Depth)',
        coordinates: [
          [26.28, 92.58],
          [26.32, 92.65],
          [26.31, 92.78],
          [26.26, 92.76],
          [26.24, 92.63]
        ]
      },
      // Moderate Inundation Area 3 (Orange)
      {
        id: 'poly-as-3',
        name: 'Mayong - Jagiroad Agricultural Buffer',
        severity: 'Moderate',
        color: '#d97706',
        fillColor: '#f97316',
        fillOpacity: 0.45,
        estimatedDepth: '0.6m - 1.4m',
        waterType: 'Moderate Inundation (0.5m - 1.5m Depth)',
        coordinates: [
          [26.25, 92.05],
          [26.29, 92.12],
          [26.26, 92.22],
          [26.21, 92.20],
          [26.20, 92.10]
        ]
      },
      // Moderate Inundation Area 4 (Orange)
      {
        id: 'poly-as-4',
        name: 'Mikirbheta Low-Lying Fringe',
        severity: 'Moderate',
        color: '#d97706',
        fillColor: '#f97316',
        fillOpacity: 0.45,
        estimatedDepth: '0.5m - 1.2m',
        waterType: 'Moderate Inundation (0.5m - 1.5m Depth)',
        coordinates: [
          [26.18, 92.35],
          [26.22, 92.42],
          [26.19, 92.52],
          [26.14, 92.48],
          [26.15, 92.38]
        ]
      }
    ],
    // Road & Highway Accessibility Network (Demonstration)
    roads: [
      {
        id: 'rd-as-1',
        name: 'NH-715 Kaziranga Arterial Link',
        routeNumber: 'NH-715',
        status: 'potentially_affected', // 'open' | 'potentially_affected' | 'confirmed_closed'
        severity: 'High',
        floodRisk: 'High (0.4m - 0.7m water on road shoulder)',
        isHumanVerified: false,
        verificationNote: 'Satellite optical/SAR boundary intersects Km 44-48. Water depth estimated at 0.4m-0.7m over road shoulders. Ground verification required.',
        priority: 'High Priority: Deploy road warning signs; pre-position diversion via Morigaon-Jagiroad bypass',
        coordinates: [
          [26.22, 92.20],
          [26.24, 92.35],
          [26.28, 92.52],
          [26.30, 92.70]
        ]
      },
      {
        id: 'rd-as-2',
        name: 'SH-3 Laharighat Feeder Road',
        routeNumber: 'SH-3',
        status: 'confirmed_closed',
        severity: 'High',
        floodRisk: 'Critical (0.85m standing water across 400m)',
        isHumanVerified: true,
        verificationNote: 'Field verification confirmed by local police outpost: 0.85m standing water across 400m stretch near dyke breach. Route barricaded.',
        priority: 'Critical Access Alert: Total closure; boat transfer only for relief operations',
        coordinates: [
          [26.26, 92.25],
          [26.31, 92.28],
          [26.33, 92.32]
        ]
      },
      {
        id: 'rd-as-3',
        name: 'Jagiroad-Morigaon High Ground Highway',
        routeNumber: 'MDR-12',
        status: 'open',
        severity: 'Low',
        floodRisk: 'Clear of floodwaters',
        isHumanVerified: true,
        verificationNote: 'High embankment elevation. No water encroachment observed.',
        priority: 'Designated Primary Evacuation Corridor (Passable for all heavy emergency vehicles)',
        coordinates: [
          [26.12, 92.20],
          [26.15, 92.32],
          [26.22, 92.36]
        ]
      }
    ],
    // Potentially Affected Settlements
    settlements: [
      {
        id: 'st-as-1',
        name: 'Laharighat Char',
        lat: 26.32,
        lng: 92.32,
        population: 4200,
        status: 'Surrounded / Islanded',
        access: 'Watercraft only (Road Cut-off)',
        priority: 'Urgent Evacuation',
        urgency: 'high'
      },
      {
        id: 'st-as-2',
        name: 'Bhuragaon Central',
        lat: 26.28,
        lng: 92.36,
        population: 6800,
        status: 'Partially Inundated',
        access: 'Tractor / High-axle truck',
        priority: 'Evacuation in progress',
        urgency: 'high'
      },
      {
        id: 'st-as-3',
        name: 'Bagori Settlement',
        lat: 26.28,
        lng: 92.68,
        population: 3100,
        status: 'Water encroaching fringe',
        access: 'Submerged Highway NH-715',
        priority: 'Precautionary Relocation',
        urgency: 'moderate'
      },
      {
        id: 'st-as-4',
        name: 'Dharamtul North',
        lat: 26.17,
        lng: 92.44,
        population: 5400,
        status: 'Agricultural flooding',
        access: 'Open with speed limits',
        priority: 'Monitoring / Supply drop',
        urgency: 'low'
      }
    ],
    // Sample Rescue & Relief Staging Points
    rescuePoints: [
      {
        id: 'rp-as-1',
        name: 'NDRF Staging Camp - Jagiroad Depot',
        lat: 26.12,
        lng: 92.21,
        type: 'NDRF Forward Base',
        resources: '12 Inflatable Motorboats (IRBs), 80 Personnel, Medical Post',
        status: 'Fully Operational',
        contact: 'NDRF 1st Bn Dispatch (Demo)'
      },
      {
        id: 'rp-as-2',
        name: 'Boat Launch Point - Morigaon Ghat',
        lat: 26.27,
        lng: 92.31,
        type: 'Boat Launch / Extraction Hub',
        resources: '6 OBM Gemini Craft, Life jackets, Medical First-Aid',
        status: 'Active Evacuation Point',
        contact: 'District Rescue Officer (Demo)'
      },
      {
        id: 'rp-as-3',
        name: 'Relief Camp - Morigaon College High Grounds',
        lat: 26.15,
        lng: 92.34,
        type: 'Designated Safe Shelter',
        resources: 'Capacity: 3,500 people, Clean Water RO Plant, Generator Backup',
        status: 'Receiving Evacuees',
        contact: 'Civil Administration (Demo)'
      }
    ],
    // Sample Demonstration Alerts
    alerts: [
      {
        id: 'alt-as-1',
        level: 'high',
        title: 'Severe Inundation Alert',
        location: 'Laharighat & Bhuragaon',
        text: 'Brahmaputra gauge 1.84m above danger mark. Backwater flow entering lowlands. Immediate evacuation suggested.',
        timestamp: '15 mins ago'
      },
      {
        id: 'alt-as-2',
        level: 'moderate',
        title: 'Embankment Seepage Advisory',
        location: 'Kopili River Right Dyke (Km 14)',
        text: 'Soil saturation at 92%. Continuous monitoring initiated by SDRF & water resources staff.',
        timestamp: '42 mins ago'
      },
      {
        id: 'alt-as-3',
        level: 'low',
        title: 'Weather Bulletin',
        location: 'Upper Catchment (Arunachal Foothills)',
        text: 'Rainfall intensity expected to decline to moderate within 18 hours according to IMD advisory.',
        timestamp: '2 hours ago'
      }
    ],
    authority: {
      id: 'auth-assam',
      authorityName: 'NDRF 1st Battalion Control Room (Patgaon, Guwahati)',
      department: 'National Disaster Response Force',
      email: 'controlroom.1bn@ndrf.gov.in.demo',
      phone: '+91-361-280-5555',
      secondary: 'DDMA Morigaon & SEOC Dispur'
    }
  },

  bihar: {
    id: 'bihar',
    name: 'Bihar - Ganga & Gandak Confluence',
    district: 'Patna & Vaishali Sector',
    center: [25.66, 85.22],
    zoom: 11,
    severity: 'High',
    severityColor: '#ef4444',
    affectedAreaKm2: 345.2,
    affectedSettlementsCount: 36,
    estimatedPopulationRisk: '98,000',
    primaryRiver: 'Ganga, Gandak & Sone Confluence',
    satelliteSensor: 'EOS-04 (RISAT-1A SAR) / Landsat-8 OLI',
    observationTime: 'Demonstration Acquisition (Synthetic Pass: 08:30 IST)',
    responsePriority: {
      level: 'Priority 1 - Riverine Island (Diara) Extraction',
      summary: 'Ganga water level crossed danger level at Digha Ghat. Diara communities stranded without road connectivity. Deploy deep-draft rescue craft.'
    },
    normalWaterBodies: [
      {
        name: 'Ganga Main Course',
        coordinates: [
          [25.64, 85.05],
          [25.65, 85.12],
          [25.63, 85.20],
          [25.62, 85.32],
          [25.60, 85.45]
        ],
        type: 'river'
      }
    ],
    floodPolygons: [
      {
        id: 'poly-bh-1',
        name: 'Raghopur Diara Inundation Zone',
        severity: 'High',
        color: '#dc2626',
        fillColor: '#ef4444',
        fillOpacity: 0.55,
        estimatedDepth: '1.6m - 2.4m',
        waterType: 'Severe Inundation (>1.5m Depth)',
        coordinates: [
          [25.61, 85.24],
          [25.64, 85.27],
          [25.63, 85.38],
          [25.58, 85.37],
          [25.58, 85.28]
        ]
      },
      {
        id: 'poly-bh-2',
        name: 'Hajipur Lowland Buffer',
        severity: 'High',
        color: '#dc2626',
        fillColor: '#ef4444',
        fillOpacity: 0.55,
        estimatedDepth: '1.4m - 2.0m',
        waterType: 'Severe Inundation (>1.5m Depth)',
        coordinates: [
          [25.68, 85.18],
          [25.71, 85.23],
          [25.69, 85.28],
          [25.65, 85.24]
        ]
      },
      {
        id: 'poly-bh-3',
        name: 'Danapur Diara Agricultural Belt',
        severity: 'Moderate',
        color: '#d97706',
        fillColor: '#f97316',
        fillOpacity: 0.45,
        estimatedDepth: '0.7m - 1.3m',
        waterType: 'Moderate Inundation (0.5m - 1.5m Depth)',
        coordinates: [
          [25.65, 85.08],
          [25.68, 85.14],
          [25.65, 85.18],
          [25.62, 85.11]
        ]
      }
    ],
    roads: [
      {
        id: 'rd-bh-1',
        name: 'Raghopur Pontoon Bridge Link',
        routeNumber: 'Rural Link-4',
        status: 'confirmed_closed',
        severity: 'High',
        floodRisk: 'Critical (Pontoon submerged & dismantled)',
        isHumanVerified: true,
        verificationNote: 'Pontoon link dismantled due to high velocity river discharge. Access limited to mechanized ferry.',
        priority: 'Critical Access Alert: Waterway transit only',
        coordinates: [
          [25.63, 85.22],
          [25.62, 85.28],
          [25.60, 85.34]
        ]
      },
      {
        id: 'rd-bh-2',
        name: 'Danapur-Digha Riverfront Embankment Road',
        routeNumber: 'SH-2',
        status: 'potentially_affected',
        severity: 'High',
        floodRisk: 'High (Water lapping at road crest)',
        isHumanVerified: false,
        verificationNote: 'Water lapping at embankment berm; physical check ordered by traffic police.',
        priority: 'Advisory: Restrict heavy vehicle movement',
        coordinates: [
          [25.64, 85.06],
          [25.65, 85.12],
          [25.63, 85.18]
        ]
      },
      {
        id: 'rd-bh-3',
        name: 'Patna-Bakhtiyarpur 4-Lane Highway (NH-31)',
        routeNumber: 'NH-31',
        status: 'open',
        severity: 'Low',
        floodRisk: 'Clear of floodwaters',
        isHumanVerified: true,
        verificationNote: 'Elevated highway fully operational with uninterrupted logistics.',
        priority: 'Main Supply Line',
        coordinates: [
          [25.58, 85.15],
          [25.56, 85.25],
          [25.54, 85.40]
        ]
      }
    ],
    settlements: [
      {
        id: 'st-bh-1',
        name: 'Raghopur Village West',
        lat: 25.61,
        lng: 85.29,
        population: 5100,
        status: 'Cut-off island settlement',
        access: 'Watercraft only',
        priority: 'Urgent Evacuation',
        urgency: 'high'
      },
      {
        id: 'st-bh-2',
        name: 'Rustampur Hamlet',
        lat: 25.59,
        lng: 85.34,
        population: 3400,
        status: 'Flooded ground floors',
        access: 'Boat only',
        priority: 'Medical assistance needed',
        urgency: 'high'
      },
      {
        id: 'st-bh-3',
        name: 'Sonepur Outskirts',
        lat: 25.70,
        lng: 85.20,
        population: 7200,
        status: 'Waterlogging in drains',
        access: 'Roads open with caution',
        priority: 'Pumping operations active',
        urgency: 'moderate'
      }
    ],
    rescuePoints: [
      {
        id: 'rp-bh-1',
        name: 'NDRF 9th Bn Dispatch - Digha Ghat',
        lat: 25.64,
        lng: 85.10,
        type: 'NDRF Riverine Operation Base',
        resources: '15 Rescue Boats, Divers team, SatCom relay unit',
        status: 'Active Deployment',
        contact: 'NDRF 9th Bn Control Room (Demo)'
      },
      {
        id: 'rp-bh-2',
        name: 'Relief Staging Depot - Gandhi Maidan Center',
        lat: 25.61,
        lng: 85.14,
        type: 'Central Relief Logistics Hub',
        resources: 'Food packets, Chlorinated water tankers, Ambulances',
        status: 'Stocked and Dispatched',
        contact: 'State Disaster Management Authority (Demo)'
      }
    ],
    alerts: [
      {
        id: 'alt-bh-1',
        level: 'high',
        title: 'River Surge Warning',
        location: 'Patna Digha Ghat',
        text: 'Ganga level 50.82m (Danger Mark: 50.45m). Discharge from Indrapuri barrage continuing.',
        timestamp: '25 mins ago'
      },
      {
        id: 'alt-bh-2',
        level: 'moderate',
        title: 'Diara Evacuation Notice',
        location: 'Raghopur Island Panchayats',
        text: 'Local administration order for non-essential personnel evacuation before dusk.',
        timestamp: '1 hour ago'
      },
      {
        id: 'alt-bh-3',
        level: 'low',
        title: 'Dam Release Status',
        location: 'Gandak Barrage Valmikinagar',
        text: 'Discharge steady at 1.85 lakh cusecs; no sudden surge reported upstream.',
        timestamp: '3 hours ago'
      }
    ],
    authority: {
      id: 'auth-bihar',
      authorityName: 'NDRF 9th Battalion Control Room (Bihta, Patna)',
      department: 'National Disaster Response Force',
      email: 'controlroom.9bn@ndrf.gov.in.demo',
      phone: '+91-612-234-9999',
      secondary: 'BSDMA Patna & State EOC'
    }
  },

  odisha: {
    id: 'odisha',
    name: 'Odisha - Mahanadi Delta',
    district: 'Cuttack & Kendrapada Sector',
    center: [20.48, 85.95],
    zoom: 10,
    severity: 'Moderate',
    severityColor: '#f97316',
    affectedAreaKm2: 198.4,
    affectedSettlementsCount: 22,
    estimatedPopulationRisk: '46,200',
    primaryRiver: 'Mahanadi & Kathajodi River Delta',
    satelliteSensor: 'Sentinel-2 MSI (NDWI Spectral Index) / Cartosat-2',
    observationTime: 'Demonstration Acquisition (Synthetic Pass: 10:45 IST)',
    responsePriority: {
      level: 'Priority 2 - Embankment Patrolling & Pre-Positioning',
      summary: 'Water discharge from Naraj barrage elevated. Waterlogging observed in Kendrapada lowlands. Pre-position ODRAF / NDRF 3rd Bn teams.'
    },
    normalWaterBodies: [
      {
        name: 'Mahanadi Main Arm',
        coordinates: [
          [20.52, 85.80],
          [20.50, 85.88],
          [20.48, 85.96],
          [20.46, 86.08],
          [20.44, 86.18]
        ],
        type: 'river'
      }
    ],
    floodPolygons: [
      {
        id: 'poly-od-1',
        name: 'Banki - Naraj Flood Spillway',
        severity: 'Moderate',
        color: '#d97706',
        fillColor: '#f97316',
        fillOpacity: 0.45,
        estimatedDepth: '0.8m - 1.5m',
        waterType: 'Moderate Inundation (0.5m - 1.5m Depth)',
        coordinates: [
          [20.46, 85.82],
          [20.49, 85.87],
          [20.47, 85.93],
          [20.43, 85.90],
          [20.43, 85.84]
        ]
      },
      {
        id: 'poly-od-2',
        name: 'Marsaghai - Kendrapada Delta Plains',
        severity: 'Moderate',
        color: '#d97706',
        fillColor: '#f97316',
        fillOpacity: 0.45,
        estimatedDepth: '0.5m - 1.2m',
        waterType: 'Moderate Inundation (0.5m - 1.5m Depth)',
        coordinates: [
          [20.48, 86.04],
          [20.52, 86.10],
          [20.49, 86.16],
          [20.44, 86.12]
        ]
      }
    ],
    roads: [
      {
        id: 'rd-od-1',
        name: 'Naraj-Cuttack Embankment Road',
        routeNumber: 'OD-MDR-4',
        status: 'potentially_affected',
        severity: 'Moderate',
        floodRisk: 'Moderate (Culvert waterlogging)',
        isHumanVerified: false,
        verificationNote: 'Waterlogging in roadside culverts; monitoring Naraj barrage discharge.',
        priority: 'Precautionary Speed Limit: 30 km/h; monitor embankment',
        coordinates: [
          [20.46, 85.80],
          [20.48, 85.86],
          [20.47, 85.92]
        ]
      },
      {
        id: 'rd-od-2',
        name: 'NH-16 Mahanadi River Bridge Corridor',
        routeNumber: 'NH-16',
        status: 'open',
        severity: 'Low',
        floodRisk: 'All Clear',
        isHumanVerified: true,
        verificationNote: 'Clear of floodwaters; structural clearance normal.',
        priority: 'Main Transit Open',
        coordinates: [
          [20.44, 85.85],
          [20.47, 85.90],
          [20.52, 85.94]
        ]
      }
    ],
    settlements: [
      {
        id: 'st-od-1',
        name: 'Banki Riverside Hamlet',
        lat: 20.46,
        lng: 85.86,
        population: 3200,
        status: 'Agricultural fields inundated',
        access: 'Road passable with caution',
        priority: 'Continuous embankment vigil',
        urgency: 'moderate'
      },
      {
        id: 'st-od-2',
        name: 'Marsaghai Panchayat',
        lat: 20.48,
        lng: 86.11,
        population: 4800,
        status: 'Waterlogging in rural paths',
        access: 'Accessible by local vehicles',
        priority: 'Relief materials distributed',
        urgency: 'low'
      }
    ],
    rescuePoints: [
      {
        id: 'rp-od-1',
        name: 'NDRF 3rd Bn Staging Base - Mundali',
        lat: 20.45,
        lng: 85.78,
        type: 'Regional Response Base',
        resources: '8 Rescue Boats, Deep flood water suits, Generator sets',
        status: 'On Standby / Pre-positioned',
        contact: 'NDRF 3rd Bn Mundali (Demo)'
      },
      {
        id: 'rp-od-2',
        name: 'Cyclone / Flood Shelter - Kendrapada High School',
        lat: 20.50,
        lng: 86.14,
        type: 'Designated Safe Shelter',
        resources: 'Capacity: 1,800, Food storage, Solar backup',
        status: 'Ready for Occupancy',
        contact: 'Block Development Officer (Demo)'
      }
    ],
    alerts: [
      {
        id: 'alt-od-1',
        level: 'moderate',
        title: 'Mahanadi Discharge Watch',
        location: 'Naraj Barrage',
        text: 'Current discharge 6.2 lakh cusecs. Flood flow safely passing through Kathajodi and Birupa channels.',
        timestamp: '30 mins ago'
      },
      {
        id: 'alt-od-2',
        level: 'low',
        title: 'Tidal Swell Advisory',
        location: 'Paradip Coastal Estuary',
        text: 'High tide predicted at 15:40 IST may temporarily slow delta drainage.',
        timestamp: '1.5 hours ago'
      }
    ],
    authority: {
      id: 'auth-odisha',
      authorityName: 'NDRF 3rd Battalion Control Room (Mundali, Cuttack)',
      department: 'National Disaster Response Force',
      email: 'controlroom.3bn@ndrf.gov.in.demo',
      phone: '+91-671-287-3333',
      secondary: 'ODRAF & SRC Odisha'
    }
  },

  kerala: {
    id: 'kerala',
    name: 'Kerala - Periyar Basin',
    district: 'Aluva & North Paravur Sector',
    center: [10.11, 76.36],
    zoom: 11,
    severity: 'Low',
    severityColor: '#10b981',
    affectedAreaKm2: 64.8,
    affectedSettlementsCount: 8,
    estimatedPopulationRisk: '14,300',
    primaryRiver: 'Periyar River',
    satelliteSensor: 'ResourceSat-2A / Sentinel-1 SAR',
    observationTime: 'Demonstration Acquisition (Synthetic Pass: 11:20 IST)',
    responsePriority: {
      level: 'Priority 3 - Routine Monitoring & Drainage Watch',
      summary: 'Water level below danger thresholds. Low-lying marshland drainage being monitored. No active evacuation needed.'
    },
    normalWaterBodies: [
      {
        name: 'Periyar Main Channel',
        coordinates: [
          [10.15, 76.42],
          [10.12, 76.36],
          [10.11, 76.32],
          [10.14, 76.25]
        ],
        type: 'river'
      }
    ],
    floodPolygons: [
      {
        id: 'poly-kl-1',
        name: 'Aluva Manappuram Sandbank Lowlands',
        severity: 'Low',
        color: '#059669',
        fillColor: '#10b981',
        fillOpacity: 0.35,
        estimatedDepth: '0.2m - 0.5m',
        waterType: 'Shallow Inundation (< 0.5m Depth)',
        coordinates: [
          [10.11, 76.34],
          [10.13, 76.36],
          [10.12, 76.38],
          [10.10, 76.36]
        ]
      }
    ],
    roads: [
      {
        id: 'rd-kl-1',
        name: 'Aluva Manappuram Lowland Access Road',
        routeNumber: 'KL-Local-1',
        status: 'potentially_affected',
        severity: 'Low',
        floodRisk: 'Low (Puddle water accumulation)',
        isHumanVerified: false,
        verificationNote: 'Shallow seepage in drainage ditches.',
        priority: 'Routine Monitoring',
        coordinates: [
          [10.11, 76.34],
          [10.12, 76.36],
          [10.13, 76.37]
        ]
      },
      {
        id: 'rd-kl-2',
        name: 'NH-544 Edappally-Angamaly Highway',
        routeNumber: 'NH-544',
        status: 'open',
        severity: 'Low',
        floodRisk: 'All Clear',
        isHumanVerified: true,
        verificationNote: 'Normal transit conditions confirmed.',
        priority: 'Normal transit open',
        coordinates: [
          [10.08, 76.34],
          [10.12, 76.36],
          [10.16, 76.38]
        ]
      }
    ],
    settlements: [
      {
        id: 'st-kl-1',
        name: 'Aluva Riverside Colony',
        lat: 10.11,
        lng: 76.35,
        population: 1800,
        status: 'Normal drainage',
        access: 'All roads clear',
        priority: 'Normal watch',
        urgency: 'low'
      }
    ],
    rescuePoints: [
      {
        id: 'rp-kl-1',
        name: 'NDRF Base - Ernakulam / Aluva Camp',
        lat: 10.12,
        lng: 76.34,
        type: 'Fire & Rescue Forward Unit',
        resources: '4 Inflatable Boats, Life Buoys, Pump sets',
        status: 'Standby / Routine Monitoring',
        contact: 'District Disaster Control (Demo)'
      }
    ],
    alerts: [
      {
        id: 'alt-kl-1',
        level: 'low',
        title: 'Reservoir Storage Normal',
        location: 'Idukki & Idamalayar Dams',
        text: 'Reservoir capacity at 64%. Shutters remain closed; no downstream release required.',
        timestamp: '1 hour ago'
      },
      {
        id: 'alt-kl-2',
        level: 'low',
        title: 'River Gauge Reading',
        location: 'Aluva Manappuram',
        text: 'Periyar river flowing 1.2m below warning mark. Normal flow pattern confirmed.',
        timestamp: '2 hours ago'
      }
    ],
    authority: {
      id: 'auth-kerala',
      authorityName: 'NDRF Regional Response Center (Aluva / Ernakulam)',
      department: 'National Disaster Response Force',
      email: 'rrc.aluva@ndrf.gov.in.demo',
      phone: '+91-484-262-1111',
      secondary: 'KSDMA & District Emergency Operations Centre'
    }
  }
};

// Preset Sample Imagery for Image Analysis Demonstration
export const SAMPLE_SATELLITE_PRESETS = [
  {
    id: 'sar-sample',
    name: 'Sentinel-1 C-Band SAR (Radar Backscatter)',
    description: 'High-contrast Synthetic Aperture Radar image showing Brahmaputra floodplains. Dark patches denote specular radar bounce on smooth flood water surfaces.',
    src: '/samples/sar_flood_sample.jpg',
    sourceSensor: 'Copernicus Sentinel-1 SAR (IW Mode, VV Polarization)',
    spatialResolution: '10 meters',
    demonstrationMetrics: {
      waterSurfaceRatio: '38.4%',
      detectedInundatedArea: '78.2 km²',
      severityLevel: 'High',
      confidenceScore: '92.4%',
      algorithm: 'Otsu SAR Dual-Polarization Thresholding + Speckle Filtering (Simulated Demo)'
    }
  },
  {
    id: 'optical-sample',
    name: 'Multispectral True-Color Flood Scene',
    description: 'High-resolution multispectral scene capturing muddy river discharge spilling into agricultural fields and bordering village boundaries.',
    src: '/samples/optical_flood_sample.jpg',
    sourceSensor: 'Landsat-8 OLI / Sentinel-2 MSI',
    spatialResolution: '15 meters',
    demonstrationMetrics: {
      waterSurfaceRatio: '29.7%',
      detectedInundatedArea: '54.6 km²',
      severityLevel: 'Moderate',
      confidenceScore: '88.1%',
      algorithm: 'Normalized Difference Water Index (NDWI) + Morphological Boundary Closure (Simulated Demo)'
    }
  }
];
