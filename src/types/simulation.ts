export type CameraPreset = 'closeup' | 'overview';

export interface SimulationConfig {
  /** Pedal speed percentage (0 - 100) */
  pedalSpeed: number;
  /** Whether the dynamo knurled roller is pressed against the bicycle tire */
  isEngaged: boolean;
  /** Whether the modern energy storage unit (battery/capacitor) is switched ON */
  storageEnabled: boolean;
  /** Whether the dynamo outer housing is in cutaway/X-ray mode */
  cutawayEnabled: boolean;
  /** Whether magnetic field lines are visible */
  showFieldLines: boolean;
  /** Whether 3D Vietnamese part labels are visible */
  showLabels: boolean;
  /** Active camera preset */
  cameraPreset: CameraPreset;
}

export interface TelemetryData {
  /** Magnet & rotor speed in RPM */
  rpm: number;
  /** Instantaneous dynamo voltage amplitude (0 - 6.0 V) */
  dynamoVoltage: number;
  /** Effective lamp brightness percentage (0 - 100%) */
  lampBrightness: number;
  /** Energy storage unit charge percentage (0 - 100%) */
  batteryLevel: number;
  /** Current magnet angle in radians (for oscilloscope phase) */
  magnetAngle: number;
  /** Normalized instantaneous AC current (-1 to 1) */
  acInstant: number;
  /** Whether power is currently supplied by dynamo, battery, or off */
  powerSource: 'dynamo' | 'dynamo+charge' | 'battery' | 'off';
}

export interface LabelAnchorDef {
  id: string;
  label: string;
  sublabel?: string;
  /** Which camera views or states should emphasize this label */
  scope: 'dynamo' | 'global';
  /** Screen-space offset direction from projected anchor point */
  offsetX: number;
  offsetY: number;
}
