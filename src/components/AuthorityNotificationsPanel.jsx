import React, { useState } from 'react';
import { Bell, ShieldAlert, CheckCircle2, Clock, Eye, AlertTriangle, Navigation, Filter, Check, RefreshCw, Send, Radio } from 'lucide-react';

export function AuthorityNotificationsPanel({
  incidents = [],
  onViewDetails,
  onAcknowledge,
  onResolve,
  onOpenConfig,
  onPlanRescueRoute
}) {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'high' | 'roads' | 'pending'

  // Summary Counters
  const totalActive = incidents.filter((i) => i.status !== 'resolved').length;
  const highPriorityCount = incidents.filter((i) => i.severity === 'High' && i.status !== 'resolved').length;
  const dispatchedCount = incidents.filter((i) => i.channels?.inApp?.status === 'delivered').length;
  const pendingAckCount = incidents.filter((i) => i.status === 'sent' || i.status === 'pending').length;

  // Filter incidents
  const filteredIncidents = incidents.filter((item) => {
    if (filterMode === 'high') {
      return item.severity === 'High';
    }
    if (filterMode === 'roads') {
      return item.category === 'road_accessibility' || Boolean(item.roadId);
    }
    if (filterMode === 'pending') {
      return item.status === 'sent' || item.status === 'pending';
    }
    return true; // 'all'
  });

  return (
    <div className="authority-notifications-panel" id="authority-notifications">
      {/* Panel Top Header */}
      <div className="auth-panel-header">
        <div className="auth-panel-title-group">
          <div className="auth-icon-badge">
            <Radio size={18} className="live-radio-pulse" />
          </div>
          <div>
            <h3 className="auth-panel-heading">Live Alerts & Automatic Authority Notifications</h3>
            <p className="auth-panel-sub">
              Automated flood detection & direct dispatch to NDRF battalions, district authorities & SDRF
            </p>
          </div>
        </div>

        <div className="auth-panel-actions">
          <button
            type="button"
            className="btn-configure-authorities"
            onClick={onOpenConfig}
            title="Configure regional authorities and dispatch channels"
          >
            Configure Authorities
          </button>
        </div>
      </div>

      {/* 4 Compact Stat Indicators */}
      <div className="auth-stats-grid">
        <div className="auth-stat-card">
          <span className="stat-label">Total Active Incidents</span>
          <div className="stat-number-row">
            <span className="stat-number">{totalActive}</span>
            <span className="stat-unit">incidents</span>
          </div>
          <span className="stat-sub">Across monitored sectors</span>
        </div>

        <div className="auth-stat-card stat-card-high">
          <span className="stat-label">High-Priority Alerts</span>
          <div className="stat-number-row">
            <span className="stat-number text-red">{highPriorityCount}</span>
            <span className="stat-unit">critical</span>
          </div>
          <span className="stat-sub">Requires boat evacuation</span>
        </div>

        <div className="auth-stat-card stat-card-dispatched">
          <span className="stat-label">Notifications Dispatched</span>
          <div className="stat-number-row">
            <span className="stat-number text-blue">{dispatchedCount}</span>
            <span className="stat-unit">sent</span>
          </div>
          <span className="stat-sub">In-App Live Telemetry</span>
        </div>

        <div className="auth-stat-card stat-card-ack">
          <span className="stat-label">Pending Acknowledgements</span>
          <div className="stat-number-row">
            <span className="stat-number text-amber">{pendingAckCount}</span>
            <span className="stat-unit">unacknowledged</span>
          </div>
          <span className="stat-sub">Awaiting field duty officer</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="auth-filter-bar">
        <div className="filter-chips-group">
          <button
            type="button"
            className={`filter-chip ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => setFilterMode('all')}
          >
            All Alerts ({incidents.length})
          </button>
          <button
            type="button"
            className={`filter-chip ${filterMode === 'high' ? 'active' : ''}`}
            onClick={() => setFilterMode('high')}
          >
            High Priority ({incidents.filter((i) => i.severity === 'High').length})
          </button>
          <button
            type="button"
            className={`filter-chip ${filterMode === 'roads' ? 'active' : ''}`}
            onClick={() => setFilterMode('roads')}
          >
            Road & Highway Access ({incidents.filter((i) => i.category === 'road_accessibility' || i.roadId).length})
          </button>
          <button
            type="button"
            className={`filter-chip ${filterMode === 'pending' ? 'active' : ''}`}
            onClick={() => setFilterMode('pending')}
          >
            Pending Action ({pendingAckCount})
          </button>
        </div>

        <div className="demo-gateway-notice">
          <span className="gateway-dot"></span>
          <span>External Gateways: <strong>Demo Mode</strong></span>
        </div>
      </div>

      {/* Incidents Table / List */}
      <div className="incidents-table-container">
        {filteredIncidents.length > 0 ? (
          <table className="incidents-table">
            <thead>
              <tr>
                <th>Alert / Incident</th>
                <th>Target Sector</th>
                <th>Severity</th>
                <th>Road Condition</th>
                <th>Assigned Authority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredIncidents.map((incident) => {
                const isHigh = incident.severity === 'High';
                const isResolved = incident.status === 'resolved';
                const isAck = incident.status === 'acknowledged';

                return (
                  <tr key={incident.id} className={`incident-row ${isResolved ? 'row-resolved' : ''}`}>
                    {/* Alert / Incident Title */}
                    <td className="incident-title-cell">
                      <div className="incident-cell-top">
                        <span className="incident-id-tag">{incident.id}</span>
                        <span className="incident-time-tag">
                          <Clock size={11} /> {incident.detectionTime}
                        </span>
                      </div>
                      <div className="incident-name-text">
                        <strong>{incident.title}</strong>
                      </div>
                      <div className="incident-verif-badge">
                        {incident.isHumanVerified ? (
                          <span className="verif-tag tag-verified" title="Field Scout Verified">
                            <CheckCircle2 size={11} /> Verified
                          </span>
                        ) : (
                          <span className="verif-tag tag-unverified" title="Satellite Anomaly - Physical Scout Required">
                            <AlertTriangle size={11} /> Unverified (Scout Required)
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Target Sector */}
                    <td className="incident-sector-cell">
                      <div className="sector-name">{incident.regionName}</div>
                      <div className="sector-dist">{incident.district}</div>
                    </td>

                    {/* Severity */}
                    <td>
                      <span className={`severity-chip-pill severity-${incident.severity.toLowerCase()}`}>
                        {incident.severity}
                      </span>
                    </td>

                    {/* Road Condition */}
                    <td>
                      {incident.roadName ? (
                        <div className="road-cell-wrap">
                          <span className="road-name-label">{incident.roadName}</span>
                          <span className={`road-status-pill road-${incident.roadStatus || 'open'}`}>
                            {(incident.roadStatus || 'open').replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted text-xs">Riverine Lowlands</span>
                      )}
                    </td>

                    {/* Assigned Authority */}
                    <td className="authority-cell">
                      <div className="auth-unit-name">
                        {incident.assignedAuthority?.name || 'NDRF Sector HQ'}
                      </div>
                      <div className="channel-indicators">
                        <span className="ch-pip inapp-pip" title="In-App: Delivered">In-App</span>
                        <span className="ch-pip email-pip" title="Email: Demo Mode">Email</span>
                        <span className="ch-pip sms-pip" title="SMS: Demo Mode">SMS</span>
                      </div>
                    </td>

                    {/* Status */}
                    <td>
                      <span className={`incident-status-chip status-${incident.status}`}>
                        {incident.status.toUpperCase()}
                      </span>
                      {incident.acknowledgedBy && (
                        <div className="ack-by-sub">Ack: {incident.acknowledgedBy}</div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="incident-actions-cell">
                      <div className="action-buttons-wrap">
                        {onPlanRescueRoute && (
                          <button
                            type="button"
                            className="btn-tbl-action btn-plan-route"
                            onClick={() => onPlanRescueRoute(incident)}
                            title="Find Best Rescue Route"
                          >
                            <Navigation size={13} />
                            <span>Route</span>
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn-tbl-action btn-view"
                          onClick={() => onViewDetails(incident)}
                          title="View Full Incident Telemetry"
                        >
                          <Eye size={13} />
                          <span>Details</span>
                        </button>

                        {!isAck && !isResolved && (
                          <button
                            type="button"
                            className="btn-tbl-action btn-ack"
                            onClick={() => onAcknowledge(incident.id)}
                            title="Acknowledge Alert"
                          >
                            <Check size={13} />
                            <span>Ack</span>
                          </button>
                        )}

                        {!isResolved && (
                          <button
                            type="button"
                            className="btn-tbl-action btn-resolve"
                            onClick={() => onResolve(incident.id)}
                            title="Resolve Incident"
                          >
                            <span>Resolve</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="no-incidents-box">
            <p>No active incidents found matching filter criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
