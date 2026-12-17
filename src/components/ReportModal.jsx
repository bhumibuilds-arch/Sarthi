import React from 'react';
import { X, Download, Printer, Shield, CheckCircle2, AlertOctagon, FileText, Navigation, Radio } from 'lucide-react';
import { downloadReportAsText } from '../utils/reportGenerator';

export function ReportModal({ isOpen, onClose, reportData }) {
  if (!isOpen || !reportData) return null;

  const handleDownload = () => {
    downloadReportAsText(reportData);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-container report-modal-dialog"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
      >
        {/* Modal Toolbar */}
        <div className="modal-header-toolbar">
          <div className="modal-title-with-icon">
            <FileText size={20} className="text-blue" />
            <h3 id="report-modal-title">NDRF Inundation & Alert Situation Report (SITREP)</h3>
          </div>

          <div className="modal-actions-right">
            <button
              type="button"
              className="btn-modal-action btn-print"
              onClick={handlePrint}
              title="Print or Save as PDF"
            >
              <Printer size={16} />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              className="btn-modal-action btn-download"
              onClick={handleDownload}
              title="Download text report file"
            >
              <Download size={16} />
              <span>Download (.txt)</span>
            </button>
            <button
              type="button"
              className="btn-modal-close"
              onClick={onClose}
              aria-label="Close modal"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Printable Report Document Body */}
        <div className="printable-report-body" id="printable-sitrep">
          {/* Official NDRF Style Header */}
          <div className="sitrep-doc-header">
            <div className="sitrep-emblem-badge">
              <Shield size={36} color="#0b2545" />
            </div>
            <div className="sitrep-heading-text">
              <h2>NATIONAL DISASTER RESPONSE FORCE (NDRF)</h2>
              <h4>DIRECTORATE GENERAL &bull; FLOOD INUNDATION & RESCUE DISPATCH CELL</h4>
              <p className="doc-subtitle">Space-Based Earth Observation, Road Accessibility & Authority Notification SITREP</p>
            </div>
          </div>

          {/* Demonstration Notice Watermark Strip */}
          <div className="sitrep-demo-strip">
            <AlertOctagon size={16} />
            <span>
              <strong>NOTICE:</strong> {reportData.classification}
            </span>
          </div>

          {/* Metadata Grid */}
          <div className="sitrep-metadata-table">
            <div className="meta-cell">
              <span className="lbl">Report Reference:</span>
              <span className="val mono">{reportData.reportId}</span>
            </div>
            <div className="meta-cell">
              <span className="lbl">Generated Timestamp:</span>
              <span className="val">{reportData.generatedAt}</span>
            </div>
            <div className="meta-cell">
              <span className="lbl">Monitored Region:</span>
              <span className="val"><strong>{reportData.regionName}</strong></span>
            </div>
            <div className="meta-cell">
              <span className="lbl">District / Sector:</span>
              <span className="val">{reportData.district}</span>
            </div>
            <div className="meta-cell">
              <span className="lbl">River Basin:</span>
              <span className="val">{reportData.primaryRiver}</span>
            </div>
            <div className="meta-cell">
              <span className="lbl">Analysis Status:</span>
              <span className="val status-highlight">{reportData.analysisStatus}</span>
            </div>
          </div>

          {/* Key Indicators Summary Table */}
          <h4 className="sitrep-section-heading">1. INUNDATION ASSESSMENT SUMMARY (DEMO METRICS)</h4>
          <div className="sitrep-summary-cards">
            <div className="sitrep-card">
              <span className="c-title">Estimated Inundation Area</span>
              <span className="c-val">{reportData.estimatedAreaKm2} km²</span>
              <span className="c-sub">Calculated via SAR threshold</span>
            </div>
            <div className="sitrep-card">
              <span className="c-title">Assessed Flood Severity</span>
              <span className={`c-val severity-text-${reportData.severity.toLowerCase()}`}>
                {reportData.severity}
              </span>
              <span className="c-sub">Risk category based on water depth</span>
            </div>
            <div className="sitrep-card">
              <span className="c-title">Potentially Affected Settlements</span>
              <span className="c-val">{reportData.settlementsCount} Habitations</span>
              <span className="c-sub">In high & moderate water buffer</span>
            </div>
          </div>

          {/* Operational Response Directive */}
          <h4 className="sitrep-section-heading">2. OPERATIONAL RESCUE DIRECTIVE</h4>
          <div className="sitrep-directive-box">
            <div className="dir-title">
              <strong>Action Level:</strong> {reportData.responsePriority.level}
            </div>
            <p className="dir-desc">{reportData.responsePriority.summary}</p>
          </div>

          {/* Road Accessibility Network */}
          <h4 className="sitrep-section-heading">3. ROAD NETWORK & HIGHWAY ACCESSIBILITY ASSESSMENT</h4>
          {reportData.roadsList && reportData.roadsList.length > 0 ? (
            <table className="sitrep-table">
              <thead>
                <tr>
                  <th>Route / Corridor</th>
                  <th>Accessibility Status</th>
                  <th>Flood Exposure</th>
                  <th>Verification Level</th>
                  <th>Response Directive</th>
                </tr>
              </thead>
              <tbody>
                {reportData.roadsList.map((road, idx) => (
                  <tr key={road.id || idx}>
                    <td><strong>{road.name}</strong> ({road.routeNumber || 'Link'})</td>
                    <td>
                      <span className={`road-status-pill road-${road.status}`}>
                        {road.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td>{road.floodRisk}</td>
                    <td>
                      {road.isHumanVerified ? (
                        <span style={{ color: '#059669', fontWeight: 'bold' }}>✓ Verified</span>
                      ) : (
                        <span style={{ color: '#d97706', fontWeight: 'bold' }}>⚠️ Ground Scout Required</span>
                      )}
                    </td>
                    <td>{road.priority}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-muted text-xs">No arterial roads recorded for this sector.</p>
          )}

          {/* Active Incident & Authority Dispatch Log */}
          {reportData.activeIncidents && reportData.activeIncidents.length > 0 && (
            <>
              <h4 className="sitrep-section-heading">4. AUTOMATED ALERTS & AUTHORITY NOTIFICATION LOG</h4>
              <table className="sitrep-table">
                <thead>
                  <tr>
                    <th>Alert Ref</th>
                    <th>Incident Title</th>
                    <th>Severity</th>
                    <th>Target Authority</th>
                    <th>Dispatch Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.activeIncidents.map((inc, idx) => (
                    <tr key={inc.id || idx}>
                      <td className="mono">{inc.id}</td>
                      <td><strong>{inc.title}</strong></td>
                      <td><span className={`tag-prio`}>{inc.severity}</span></td>
                      <td>{inc.assignedAuthority?.name || 'NDRF Unit'}</td>
                      <td>{inc.status.toUpperCase()} (In-App Delivered)</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {/* Potentially Affected Settlements */}
          <h4 className="sitrep-section-heading">5. SETTLEMENT RISK BREAKDOWN (SAMPLING)</h4>
          <table className="sitrep-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Settlement Name</th>
                <th>Est. Population</th>
                <th>Access & Water Condition</th>
                <th>Evacuation Priority</th>
              </tr>
            </thead>
            <tbody>
              {reportData.settlementsList?.map((s, idx) => (
                <tr key={s.id || idx}>
                  <td>{idx + 1}</td>
                  <td><strong>{s.name}</strong></td>
                  <td>~{s.population.toLocaleString()}</td>
                  <td>{s.access} ({s.status})</td>
                  <td><span className="tag-prio">{s.priority}</span></td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Rescue Points */}
          <h4 className="sitrep-section-heading">6. PRE-POSITIONED ASSETS & RELIEF SHELTERS</h4>
          <table className="sitrep-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Asset / Shelter Name</th>
                <th>Category</th>
                <th>Resources & Capacity</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {reportData.rescuePoints?.map((rp, idx) => (
                <tr key={rp.id || idx}>
                  <td>{idx + 1}</td>
                  <td><strong>{rp.name}</strong></td>
                  <td>{rp.type}</td>
                  <td>{rp.resources}</td>
                  <td>{rp.status}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Satellite Telemetry Note */}
          <div className="sitrep-footer-disclaimer">
            <p>
              <strong>Methodology Note:</strong> This document was prepared by the FloodWatch NDRF Hackathon Prototype. Demonstration data models are engineered to seamlessly bind with real ISRO / Copernicus SAR telemetry pipelines for live disaster mitigation and NDRF battalion tasking.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="modal-footer-toolbar">
          <span className="footer-doc-id">Reference: {reportData.reportId}</span>
          <button type="button" className="btn-close-secondary" onClick={onClose}>
            Close Window
          </button>
        </div>
      </div>
    </div>
  );
}
