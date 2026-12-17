import React from 'react';
import { Bell, AlertTriangle, ShieldCheck, Clock, Info } from 'lucide-react';

export function AlertsPanel({ alerts, regionName }) {
  const getBadgeConfig = (level) => {
    switch (level?.toLowerCase()) {
      case 'high':
        return {
          className: 'alert-badge-high',
          label: 'High Risk',
          icon: <AlertTriangle size={12} />
        };
      case 'moderate':
        return {
          className: 'alert-badge-moderate',
          label: 'Moderate Risk',
          icon: <AlertTriangle size={12} />
        };
      case 'low':
      default:
        return {
          className: 'alert-badge-low',
          label: 'Advisory / Low',
          icon: <ShieldCheck size={12} />
        };
    }
  };

  return (
    <div className="alerts-panel-card" id="alerts-panel">
      {/* Panel Header */}
      <div className="panel-header-row">
        <div className="panel-title-group">
          <Bell size={18} className="text-blue" />
          <h3 className="panel-title">Flood Alerts & Early Warnings</h3>
        </div>
        <span className="demo-label-pill">
          <Info size={12} /> Demonstration Feed
        </span>
      </div>

      <div className="panel-subtext">
        Real-time telemetry advisory for <strong>{regionName}</strong> and adjoining catchments:
      </div>

      {/* Alerts List */}
      <div className="alerts-compact-list">
        {alerts && alerts.length > 0 ? (
          alerts.map((alert) => {
            const badge = getBadgeConfig(alert.level);
            return (
              <div key={alert.id} className="alert-compact-row">
                <div className="alert-top-line">
                  <span className={`simple-severity-badge ${badge.className}`}>
                    {badge.icon}
                    {badge.label}
                  </span>
                  <span className="alert-location-text">{alert.location}</span>
                  <span className="alert-time-text">
                    <Clock size={11} /> {alert.timestamp}
                  </span>
                </div>
                <p className="alert-content-text">{alert.text}</p>
              </div>
            );
          })
        ) : (
          <div className="alerts-empty-state">
            <p>No active alerts recorded for this sector.</p>
          </div>
        )}
      </div>
    </div>
  );
}
