import React from 'react';
import { LifeBuoy, MapPin, Users, ShieldAlert, Anchor, CheckCircle } from 'lucide-react';

export function RescueSupport({ region }) {
  const { name, district, settlements, rescuePoints, responsePriority } = region;

  return (
    <div className="rescue-support-card" id="rescue-support">
      {/* Section Header */}
      <div className="panel-header-row">
        <div className="panel-title-group">
          <LifeBuoy size={20} className="text-blue" />
          <h3 className="panel-title">Rescue & Evacuation Planning Support</h3>
        </div>
        <span className="demo-label-pill">
          Planning Guidelines (Demo)
        </span>
      </div>

      <div className="rescue-region-tagline">
        Target Sector: <strong>{name}</strong> ({district})
      </div>

      {/* Suggested Response Priority */}
      <div className="priority-directive-box">
        <div className="priority-header-line">
          <ShieldAlert size={16} className="text-red" />
          <span className="priority-title">Suggested Operational Priority:</span>
          <span className="priority-level-badge">{responsePriority.level}</span>
        </div>
        <p className="priority-summary-text">{responsePriority.summary}</p>
      </div>

      {/* Grid: Affected Settlements & Rescue Points */}
      <div className="rescue-grid-layout">
        {/* Sub-column 1: Potentially Affected Settlements */}
        <div className="rescue-subcolumn">
          <div className="subcolumn-header">
            <Users size={16} className="text-blue" />
            <h4>Potentially Affected Settlements ({settlements?.length || 0})</h4>
          </div>

          <div className="settlements-table-wrapper">
            <table className="settlements-table">
              <thead>
                <tr>
                  <th>Settlement</th>
                  <th>Est. Pop.</th>
                  <th>Access / Road Condition</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {settlements?.map((st) => (
                  <tr key={st.id} className={`urgency-row-${st.urgency}`}>
                    <td>
                      <strong>{st.name}</strong>
                      <div className="st-status-sub">{st.status}</div>
                    </td>
                    <td>~{st.population.toLocaleString()}</td>
                    <td>
                      <span className="access-tag">{st.access}</span>
                    </td>
                    <td>
                      <span className={`priority-badge priority-${st.urgency}`}>
                        {st.priority}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sub-column 2: Sample Rescue & Relief Staging Points */}
        <div className="rescue-subcolumn">
          <div className="subcolumn-header">
            <Anchor size={16} className="text-green" />
            <h4>Sample Pre-Positioned Assets & Shelters ({rescuePoints?.length || 0})</h4>
          </div>

          <div className="rescue-points-list">
            {rescuePoints?.map((rp) => (
              <div key={rp.id} className="rescue-point-item">
                <div className="rp-item-head">
                  <span className="rp-type-tag">{rp.type}</span>
                  <span className="rp-status-tag">
                    <CheckCircle size={12} /> {rp.status}
                  </span>
                </div>
                <h5 className="rp-name">{rp.name}</h5>
                <p className="rp-resources">
                  <strong>Staged Gear:</strong> {rp.resources}
                </p>
                <div className="rp-footer-meta">
                  <span className="rp-contact">Liaison: {rp.contact}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="rescue-notice-box">
        <p>
          *<strong>Notice:</strong> Demonstration planning markers for hackathon presentation. Operational NDRF battalion dispatch is managed via dedicated secure tactical networks.
        </p>
      </div>
    </div>
  );
}
