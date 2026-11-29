/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import { DynamoViewport } from './components/DynamoViewport';
import { TelemetryCard } from './components/TelemetryCard';
import { ControlDock } from './components/ControlDock';
import { SimulationConfig, TelemetryData } from './types/simulation';

const INITIAL_CONFIG: SimulationConfig = {
  pedalSpeed: 55,
  isEngaged: true,
  storageEnabled: false,
  cutawayEnabled: true,
  showFieldLines: true,
  showLabels: true,
  cameraPreset: 'closeup',
};

const INITIAL_TELEMETRY: TelemetryData = {
  rpm: 990,
  dynamoVoltage: 3.3,
  lampBrightness: 58,
  batteryLevel: 35,
  magnetAngle: 0,
  acInstant: 0,
  powerSource: 'dynamo',
};

export default function App() {
  const [config, setConfig] = useState<SimulationConfig>(INITIAL_CONFIG);
  const [telemetry, setTelemetry] = useState<TelemetryData>(INITIAL_TELEMETRY);
  const [resetSignal, setResetSignal] = useState(0);

  const handleConfigChange = useCallback((patch: Partial<SimulationConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    setConfig(INITIAL_CONFIG);
    setTelemetry(INITIAL_TELEMETRY);
    setResetSignal((n) => n + 1);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0b1120]">
      {/* Full-viewport 3D Simulation Canvas */}
      <DynamoViewport
        config={config}
        resetSignal={resetSignal}
        onTelemetry={setTelemetry}
      />

      {/* Top-Left Collapsible Telemetry & Physics Explanation Card */}
      <TelemetryCard config={config} telemetry={telemetry} />

      {/* Bottom Floating Compact Control Dock */}
      <ControlDock
        config={config}
        onChange={handleConfigChange}
        onReset={handleReset}
      />
    </main>
  );
}
