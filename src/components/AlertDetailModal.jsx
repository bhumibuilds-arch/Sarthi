import React from 'react';
import { X, ShieldAlert, CheckCircle2, Clock, AlertTriangle, Send, Mail, MessageSquare, MapPin, Navigation, Info } from 'lucide-react';

export function AlertDetailModal({
  isOpen,
  onClose,
  incident,
  onAcknowledge,
  onResolve,
  onPlanRescueRoute
}) {
  if (!isOpen || !incident) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-container alert-detail-dialog"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="alert-detail-title"
      >
        {/* Header */}
        <div className="modal-header-toolbar alert-modal-header">
          <div className="modal-title-with-icon">
            <ShieldAlert size={20} className="text-red" />
            <h3 id="alert-detail-title">Incident Telemetry & Authority Notification Dispatch</h3>
          </div>
          <button
            type="button"
            className="btn-modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="alert-detail-body">
          {/* Top Status & Verification Row */}
          <div className="alert-meta-status-banner">
            <div className="banner-left">
              <span className={`severity-chip-pill severity-${incident.severity.toLowerCase()}`}>
                {incident.severity} Priority Alert
              </span>
              <span className={`incident-status-chip status-${incident.status}`}>
                Status: {incident.status.toUpperCase()}
              </span>
            </div>

            <div className="banner-right">
              {incident.isHumanVerified ? (
                <span className="verification-badge verified">
                  <CheckCircle2 size={13} /> Ground Scout Verified
                </span>
              ) : (
                <span className="verification-badge unverified" title="Human verification required before confirmed emergency closure">
                  <AlertTriangle size={13} /> Ground Verification Required
                </span>
              )}
            </div>
          </div>

          {/* Incident Title & Description */}
          <div className="detail-section">
            <h3 className="incident-main-title">{incident.title}</h3>
            <p className="incident-description-text">{incident.description}</p>
          </div>

          {/* Human Verification Advisory Warning Box */}
          <div className={`verification-warning-callout ${incident.isHumanVerified ? 'callout-verified' : 'callout-unverified'}`}>
            <Info size={16} />
            <div>
              <strong>Field Verification Status:</strong> {incident.verificationNote}
              {!incident.isHumanVerified && (
                <span className="unverified-advisory-clause">
                  {' '}*Per standard NDRF SOP, unverified satellite anomalies must be physically ground-truthed by local SDRF / Police patrol before enacting statutory traffic prohibitions.
                </span>
              )}
            </div>
          </div>

          {/* Location & Road Impact Grid */}
          <div className="detail-grid-two-col">
            <div className="detail-box">
              <h4 className="detail-box-title">
                <MapPin size={15} className="text-blue" />
                Monitored Geographic Sector
              </h4>
              <div className="detail-line">
                <span className="lbl">Target Region:</span>
                <span className="val"><strong>{incident.regionName}</strong></span>
              </div>
              <div className="detail-line">
                <span className="lbl">Sector / District:</span>
                <span className="val">{incident.district}</span>
              </div>
              <div className="detail-line">
                <span className="lbl">Detection Timestamp:</span>
                <span className="val mono">{incident.detectionTime}</span>
              </div>
            </div>

            <div className="detail-box">
              <h4 className="detail-box-title">
                <Navigation size={15} className="text-orange" />
                Corridor & Highway Impact
              </h4>
              <div className="detail-line">
                <span className="lbl">Arterial Road:</span>
                <span className="val"><strong>{incident.roadName || 'General Regional Basin'}</strong></span>
              </div>
              <div className="detail-line">
                <span className="lbl">Accessibility:</span>
                <span className={`val road-status-pill road-${incident.roadStatus || 'open'}`}>
                  {(incident.roadStatus || 'open').replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <div className="detail-line">
                <span className="lbl">Recommended Action:</span>
                <span className="val">{incident.recommendedAction}</span>
              </div>
            </div>
          </div>

          {/* Authority Routing & Multi-Channel Delivery Status */}
          <div className="detail-section authority-routing-section">
            <h4 className="section-small-heading">Authority Notification Routing & Multi-Channel Telemetry</h4>
            
            <div className="authority-assigned-card">
              <div className="auth-card-top">
                <span className="auth-dept-tag">Assigned Response Taskforce</span>
                <span className="auth-status-ok">Configured Dispatch</span>
              </div>
              <h5 className="auth-name">{incident.assignedAuthority?.name || 'NDRF Regional Operations Cell'}</h5>
              <div className="auth-contacts-row">
                <span className="auth-contact-item">
                  <Mail size={13} /> {incident.assignedAuthority?.email || 'controlroom@ndrf.gov.in.demo'}
                </span>
                <span className="auth-contact-item">
                  <MessageSquare size={13} /> {incident.assignedAuthority?.phone || '+91-11-2436-3260 (Demo)'}
                </span>
              </div>
            </div>

            {/* Channels Breakdown */}
            <div className="channels-status-grid">
              {/* Channel 1: In-App */}
              <div className="channel-box in-app-channel">
                <div className="channel-box-head">
                  <span className="ch-title">In-App Command Feed</span>
                  <span className="ch-badge ch-delivered">DELIVERED</span>
                </div>
                <p className="ch-desc">Telemetry pushed to live tactical dashboard.</p>
                <span className="ch-time">
                  <Clock size={11} /> {incident.channels?.inApp?.timestamp || incident.detectionTime}
                </span>
              </div>

              {/* Channel 2: Email Gateway */}
              <div className="channel-box email-channel">
                <div className="channel-box-head">
                  <span className="ch-title">SMTP Email Gateway</span>
                  <span className={`ch-badge ${incident.channels?.email?.status === 'sent' ? 'ch-delivered' : 'ch-demo'}`}>
                    {incident.channels?.email?.status === 'sent' ? 'SENT' : 'DEMO MODE'}
                  </span>
                </div>
                <p className="ch-desc">
                  {incident.channels?.email?.message || 'Demo Mode — External notifications are not configured'}
                </p>
                <span className="ch-time">Recipient: {incident.assignedAuthority?.email}</span>
              </div>

              {/* Channel 3: SMS Gateway */}
              <div className="channel-box sms-channel">
                <div className="channel-box-head">
                  <span className="ch-title">SMS / Telco Gateway</span>
                  <span className={`ch-badge ${incident.channels?.sms?.status === 'sent' ? 'ch-delivered' : 'ch-demo'}`}>
                    {incident.channels?.sms?.status === 'sent' ? 'SENT' : 'DEMO MODE'}
                  </span>
                </div>
                <p className="ch-desc">
                  {incident.channels?.sms?.message || 'Demo Mode — External notifications are not configured'}
                </p>
                <span className="ch-time">Target: Liaison Officer Mobile</span>
              </div>
            </div>
          </div>

          {/* Audit Log / Operational Actions */}
          {incident.auditLog && incident.auditLog.length > 0 && (
            <div className="detail-section audit-trail-section">
              <h4 className="section-small-heading">Incident Audit Trail & Telemetry Logs</h4>
              <div className="audit-log-list">
                {incident.auditLog.map((log, idx) => (
                  <div key={idx} className="audit-log-item">
                    <span className="audit-time">{log.timestamp}</span>
                    <span className="audit-action"><strong>{log.action}</strong>: {log.details || log.officer || log.note || ''}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="modal-footer-toolbar alert-modal-footer">
          <div className="footer-meta-left">
            <span>Incident ID: <strong>{incident.id}</strong></span>
          </div>

          <div className="footer-actions-right">
            <button
              type="button"
              className="btn-action-plan-route"
              onClick={() => {
                onClose();
                if (onPlanRescueRoute) onPlanRescueRoute(incident);
              }}
              title="Calculate safest flood-aware route to this emergency location"
            >
              <Navigation size={15} />
              <span>Find Best Rescue Route</span>
            </button>

            {incident.status !== 'acknowledged' && incident.status !== 'resolved' && (
              <button
                type="button"
                className="btn-action-ack"
                onClick={() => onAcknowledge(incident.id)}
              >
                <CheckCircle2 size={16} />
                <span>Mark Acknowledged</span>
              </button>
            )}

            {incident.status !== 'resolved' && (
              <button
                type="button"
                className="btn-action-resolve"
                onClick={() => onResolve(incident.id)}
              >
                <span>Mark Incident Resolved</span>
              </button>
            )}

            <button
              type="button"
              className="btn-close-secondary"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
