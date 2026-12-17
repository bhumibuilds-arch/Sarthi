import React, { useState } from 'react';
import { X, Shield, Mail, Phone, Settings, Save, AlertTriangle, CheckCircle, Info } from 'lucide-react';

export function AuthorityConfigModal({ isOpen, onClose, authorities, onSaveAuthorities }) {
  if (!isOpen) return null;

  const [authList, setAuthList] = useState(
    authorities && authorities.length > 0
      ? authorities
      : [
          {
            id: 'auth-assam',
            regionId: 'assam',
            regionName: 'Assam - Brahmaputra River Basin',
            department: 'National Disaster Response Force (NDRF)',
            authorityName: 'NDRF 1st Battalion Control Room (Patgaon, Guwahati)',
            email: 'controlroom.1bn@ndrf.gov.in.demo',
            phone: '+91-361-280-5555',
            channels: { inApp: true, email: true, sms: true }
          },
          {
            id: 'auth-bihar',
            regionId: 'bihar',
            regionName: 'Bihar - Ganga & Gandak Confluence',
            department: 'National Disaster Response Force (NDRF)',
            authorityName: 'NDRF 9th Battalion Control Room (Bihta, Patna)',
            email: 'controlroom.9bn@ndrf.gov.in.demo',
            phone: '+91-612-234-9999',
            channels: { inApp: true, email: true, sms: true }
          },
          {
            id: 'auth-odisha',
            regionId: 'odisha',
            regionName: 'Odisha - Mahanadi Delta',
            department: 'National Disaster Response Force (NDRF)',
            authorityName: 'NDRF 3rd Battalion Control Room (Mundali, Cuttack)',
            email: 'controlroom.3bn@ndrf.gov.in.demo',
            phone: '+91-671-287-3333',
            channels: { inApp: true, email: true, sms: true }
          },
          {
            id: 'auth-kerala',
            regionId: 'kerala',
            regionName: 'Kerala - Periyar Basin',
            department: 'National Disaster Response Force (NDRF)',
            authorityName: 'NDRF Regional Response Center (Aluva / Ernakulam)',
            email: 'rrc.aluva@ndrf.gov.in.demo',
            phone: '+91-484-262-1111',
            channels: { inApp: true, email: true, sms: true }
          }
        ]
  );

  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleChange = (index, field, value) => {
    setAuthList((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
    setSavedSuccess(false);
  };

  const handleChannelToggle = (index, channel) => {
    setAuthList((prev) => {
      const next = [...prev];
      const channels = { ...next[index].channels, [channel]: !next[index].channels?.[channel] };
      next[index] = { ...next[index], channels };
      return next;
    });
    setSavedSuccess(false);
  };

  const handleSave = () => {
    if (onSaveAuthorities) {
      onSaveAuthorities(authList);
    }
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
    }, 3000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-container auth-config-dialog"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-config-title"
      >
        {/* Header */}
        <div className="modal-header-toolbar">
          <div className="modal-title-with-icon">
            <Settings size={20} className="text-blue" />
            <h3 id="auth-config-title">Authority Routing & Dispatch Configuration</h3>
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

        {/* Body */}
        <div className="auth-config-body">
          {/* Safety Notice Warning */}
          <div className="config-safety-notice">
            <AlertTriangle size={18} className="text-amber" />
            <div>
              <strong>Demonstration Testing Notice:</strong> Fictional demonstration contact details are used by default.
              Do not configure or broadcast actual operational emergency dispatches to real civilian authorities during hackathon evaluations.
            </div>
          </div>

          <div className="auth-cards-list">
            {authList.map((auth, idx) => (
              <div key={auth.id || idx} className="auth-edit-card">
                <div className="auth-edit-head">
                  <span className="auth-region-pill">{auth.regionName}</span>
                  <span className="auth-id-tag">ID: {auth.id}</span>
                </div>

                <div className="auth-form-grid">
                  <div className="form-field">
                    <label>Authority / Battalion Unit Name:</label>
                    <input
                      type="text"
                      value={auth.authorityName}
                      onChange={(e) => handleChange(idx, 'authorityName', e.target.value)}
                      className="auth-input"
                    />
                  </div>

                  <div className="form-field">
                    <label>Department / Agency:</label>
                    <input
                      type="text"
                      value={auth.department}
                      onChange={(e) => handleChange(idx, 'department', e.target.value)}
                      className="auth-input"
                    />
                  </div>

                  <div className="form-field">
                    <label>Official Demonstration Email:</label>
                    <input
                      type="email"
                      value={auth.email}
                      onChange={(e) => handleChange(idx, 'email', e.target.value)}
                      className="auth-input"
                    />
                  </div>

                  <div className="form-field">
                    <label>Hotline / Liaison Phone (Demo):</label>
                    <input
                      type="text"
                      value={auth.phone}
                      onChange={(e) => handleChange(idx, 'phone', e.target.value)}
                      className="auth-input"
                    />
                  </div>
                </div>

                {/* Notification Preferences */}
                <div className="auth-prefs-row">
                  <span className="pref-label">Automatic Dispatch Channels:</span>
                  <label className="pref-check">
                    <input
                      type="checkbox"
                      checked={auth.channels?.inApp ?? true}
                      onChange={() => handleChannelToggle(idx, 'inApp')}
                    />
                    <span>In-App Dashboard</span>
                  </label>
                  <label className="pref-check">
                    <input
                      type="checkbox"
                      checked={auth.channels?.email ?? true}
                      onChange={() => handleChannelToggle(idx, 'email')}
                    />
                    <span>Email Advisory</span>
                  </label>
                  <label className="pref-check">
                    <input
                      type="checkbox"
                      checked={auth.channels?.sms ?? true}
                      onChange={() => handleChannelToggle(idx, 'sms')}
                    />
                    <span>SMS / Telco Gateway</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="modal-footer-toolbar">
          <div className="footer-meta-left">
            {savedSuccess && (
              <span className="save-success-msg">
                <CheckCircle size={15} /> Configuration saved successfully!
              </span>
            )}
          </div>
          <div className="footer-actions-right">
            <button type="button" className="btn-modal-action btn-save-config" onClick={handleSave}>
              <Save size={15} />
              <span>Save Configuration</span>
            </button>
            <button type="button" className="btn-close-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
