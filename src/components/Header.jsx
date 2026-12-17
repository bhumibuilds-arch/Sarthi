import React from 'react';
import { Shield, Radio, FileText, Satellite, Bell, Settings } from 'lucide-react';

export function Header({
  regions,
  selectedRegionId,
  onSelectRegion,
  onOpenReport,
  onOpenConfig,
  alertCount = 0,
  onScrollToAlerts
}) {
  return (
    <header className="ndrf-header">
      <div className="header-container">
        {/* Brand & Emblem */}
        <div className="brand-group">
          <div className="emblem-wrapper">
            <Shield className="emblem-icon" size={28} />
          </div>
          <div className="title-group">
            <div className="brand-title-row">
              <h1 className="brand-title">FloodWatch NDRF</h1>
              <span className="badge-prototype">HACKATHON PROTOTYPE</span>
            </div>
            <p className="brand-subtitle">
              Space-Based Flood Inundation Mapping & Disaster Response Planning
            </p>
          </div>
        </div>

        {/* Center / Status */}
        <div className="header-status-group">
          <div className="status-pill" title="System running in demonstration mode">
            <span className="pulse-dot"></span>
            <span className="status-text">System Status: <strong>Operational (Demo Mode)</strong></span>
          </div>

          {/* Quick Alert Bell */}
          <button
            type="button"
            className="header-alert-pill"
            onClick={onScrollToAlerts}
            title="View Active Authority Alerts"
          >
            <Bell size={14} className={alertCount > 0 ? 'text-red' : ''} />
            <span>Alerts: <strong>{alertCount} Active</strong></span>
          </button>
        </div>

        {/* Actions & Region Quick Select */}
        <div className="header-controls">
          <div className="region-select-wrapper">
            <label htmlFor="header-region-select" className="region-select-label">
              <Satellite size={14} className="select-icon" /> Region:
            </label>
            <select
              id="header-region-select"
              className="region-dropdown"
              value={selectedRegionId}
              onChange={(e) => onSelectRegion(e.target.value)}
            >
              {Object.values(regions).map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn-header-config"
            onClick={onOpenConfig}
            title="Configure regional authorities and dispatch channels"
          >
            <Settings size={15} />
            <span>Authorities</span>
          </button>

          <button
            type="button"
            className="btn-generate-report"
            onClick={onOpenReport}
            id="btn-generate-sitrep"
            title="Generate Situation Report for the selected region"
          >
            <FileText size={16} />
            <span>Generate Report</span>
          </button>
        </div>
      </div>
    </header>
  );
}
