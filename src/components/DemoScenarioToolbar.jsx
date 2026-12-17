import React, { useState } from 'react';
import { Play, RotateCcw, AlertTriangle, CheckCircle, ShieldAlert, Radio, ArrowRight } from 'lucide-react';

export function DemoScenarioToolbar({ onTriggerDemo, onResetDemo, isRunningDemo }) {
  const [demoStepMessage, setDemoStepMessage] = useState(null);

  const handleRun = async () => {
    setDemoStepMessage('Simulating satellite breach detection & routing to NDRF 1st Battalion...');
    await onTriggerDemo();
    setTimeout(() => {
      setDemoStepMessage('Alert dispatched! Road NH-715 marked potentially affected with unverified advisory.');
      setTimeout(() => setDemoStepMessage(null), 5000);
    }, 1200);
  };

  const handleReset = async () => {
    setDemoStepMessage('Resetting demo incidents to baseline state...');
    await onResetDemo();
    setTimeout(() => {
      setDemoStepMessage('Baseline restored.');
      setTimeout(() => setDemoStepMessage(null), 3000);
    }, 600);
  };

  return (
    <div className="demo-scenario-toolbar">
      <div className="scenario-info-col">
        <div className="scenario-badge-title">
          <Radio size={14} className="text-red" />
          <span>HACKATHON DEMONSTRATION WORKFLOW:</span>
        </div>
        <p className="scenario-desc">
          Test automated high-severity flood surge detection, road accessibility tracking (NH-715), and authority routing to NDRF 1st Bn (Guwahati).
        </p>
      </div>

      <div className="scenario-actions-col">
        {demoStepMessage && (
          <div className="scenario-live-msg">
            <CheckCircle size={14} className="text-green" />
            <span>{demoStepMessage}</span>
          </div>
        )}

        <button
          type="button"
          className="btn-trigger-demo-scenario"
          onClick={handleRun}
          disabled={isRunningDemo}
          id="btn-trigger-demo-scenario"
        >
          <Play size={14} />
          <span>Simulate High Flood & Road Blockage Alert</span>
        </button>

        <button
          type="button"
          className="btn-reset-demo-scenario"
          onClick={handleReset}
          title="Reset incident state to initial baseline"
          id="btn-reset-demo-scenario"
        >
          <RotateCcw size={14} />
          <span>Reset Demo</span>
        </button>
      </div>
    </div>
  );
}
