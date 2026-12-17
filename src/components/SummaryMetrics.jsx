import React from 'react';
import { Waves, AlertCircle, Home, Info } from 'lucide-react';

export function SummaryMetrics({ region }) {
  // Determine severity badge classes
  const getSeverityBadgeClass = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'high':
        return 'severity-badge-high';
      case 'moderate':
        return 'severity-badge-moderate';
      case 'low':
        return 'severity-badge-low';
      default:
        return 'severity-badge-default';
    }
  };

  return (
    <div className="summary-metrics-container">
      <div className="metrics-header-row">
        <div className="metrics-meta">
          <span className="metrics-region-name">{region.name}</span>
          <span className="metrics-district-tag">{region.district}</span>
        </div>
        <div className="metrics-demo-notice">
          <Info size={13} />
          <span>*Sample Demonstration Data</span>
        </div>
      </div>

      <div className="metrics-cards-grid">
        {/* Metric 1: Estimated Flood-Affected Area */}
        <div className="metric-card" id="metric-affected-area">
          <div className="metric-icon-wrap area-theme">
            <Waves size={20} />
          </div>
          <div className="metric-body">
            <span className="metric-label">Estimated Flood-Affected Area</span>
            <div className="metric-value-row">
              <span className="metric-number">{region.affectedAreaKm2.toLocaleString()}</span>
              <span className="metric-unit">km²</span>
            </div>
            <span className="metric-subtext">Calculated via SAR backscatter threshold</span>
          </div>
        </div>

        {/* Metric 2: Flood Severity */}
        <div className="metric-card" id="metric-flood-severity">
          <div className="metric-icon-wrap severity-theme">
            <AlertCircle size={20} />
          </div>
          <div className="metric-body">
            <span className="metric-label">Flood Severity Level</span>
            <div className="metric-value-row">
              <span className={`severity-badge ${getSeverityBadgeClass(region.severity)}`}>
                <span className="status-indicator-dot"></span>
                {region.severity} Severity
              </span>
            </div>
            <span className="metric-subtext">Primary Basin: {region.primaryRiver}</span>
          </div>
        </div>

        {/* Metric 3: Number of Potentially Affected Settlements */}
        <div className="metric-card" id="metric-affected-settlements">
          <div className="metric-icon-wrap settlements-theme">
            <Home size={20} />
          </div>
          <div className="metric-body">
            <span className="metric-label">Potentially Affected Settlements</span>
            <div className="metric-value-row">
              <span className="metric-number">{region.affectedSettlementsCount}</span>
              <span className="metric-unit">habitations</span>
            </div>
            <span className="metric-subtext">Est. pop. at risk: ~{region.estimatedPopulationRisk}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
