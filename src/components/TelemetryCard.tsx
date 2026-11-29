import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { SimulationConfig, TelemetryData } from '../types/simulation';

interface TelemetryCardProps {
  config: SimulationConfig;
  telemetry: TelemetryData;
}

export const TelemetryCard: React.FC<TelemetryCardProps> = ({ config, telemetry }) => {
  const [collapsed, setCollapsed] = useState(false);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);

  // Real-time AC / DC Oscilloscope Waveform
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas || collapsed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle oscilloscope grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    const ampNorm = telemetry.dynamoVoltage / 6.0;
    const isDynamoGenerating = telemetry.powerSource === 'dynamo' || telemetry.powerSource === 'dynamo+charge';
    const isBatteryOnly = telemetry.powerSource === 'battery';

    if (isDynamoGenerating && ampNorm > 0.02) {
      // AC sinusoidal induced current wave
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const cycles = 2.5;
      for (let x = 0; x <= w; x++) {
        const phase = (x / w) * Math.PI * 2 * cycles - telemetry.magnetAngle;
        const y = h / 2 - Math.sin(phase) * (h * 0.38) * ampNorm;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // If storage is ON simultaneously, draw dashed DC output line
      if (config.storageEnabled) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        const dcY = h / 2 - (h * 0.32) * Math.max(0.45, ampNorm);
        ctx.moveTo(0, dcY);
        ctx.lineTo(w, dcY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (isBatteryOnly) {
      // Steady DC supply from storage battery
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const dcY = h / 2 - h * 0.28;
      ctx.moveTo(0, dcY);
      ctx.lineTo(w, dcY);
      ctx.stroke();
    } else {
      // Zero line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
    }
  }, [telemetry, config.storageEnabled, collapsed]);

  // Dynamic concise Vietnamese textbook explanation
  const getExplanation = (): string => {
    if (!config.isEngaged) {
      if (config.storageEnabled && telemetry.batteryLevel > 0) {
        return 'Núm xoay đã tách khỏi lốp xe nên nam châm không quay; bộ lưu trữ đang cấp điện một chiều giúp đèn vẫn sáng ổn định.';
      }
      return 'Núm xoay đã tách khỏi lốp xe nên nam châm không quay, từ thông qua cuộn dây không biến thiên → không có dòng điện cảm ứng.';
    }
    if (config.pedalSpeed === 0 || telemetry.rpm === 0) {
      if (config.storageEnabled && telemetry.batteryLevel > 0) {
        return 'Xe dừng đạp nên nam châm ngừng quay (dynamo ngừng phát điện), nhưng bộ lưu trữ tự động cấp điện giữ đèn sáng ổn định.';
      }
      return 'Bánh xe đứng yên nên nam châm không quay, số đường sức từ qua cuộn dây không đổi → không có dòng điện cảm ứng, đèn tắt.';
    }
    if (config.storageEnabled) {
      return 'Bánh xe quay làm núm xoay và nam châm quay theo → số đường sức từ qua cuộn dây biến thiên liên tục → sinh dòng điện làm đèn sáng và sạc vào bộ lưu trữ.';
    }
    return 'Khi bánh xe quay làm núm xoay và nam châm quay theo → số đường sức từ xuyên qua cuộn dây biến thiên liên tục → xuất hiện dòng điện cảm ứng xoay chiều làm đèn sáng.';
  };

  return (
    <aside
      style={{
        backgroundColor: 'rgba(15, 23, 42, 0.86)',
        borderColor: 'rgba(148, 163, 184, 0.22)',
      }}
      className="pointer-events-auto fixed top-3 left-3 sm:top-4 sm:left-4 z-20 w-[calc(100vw-24px)] max-w-[330px] rounded-xl border shadow-xl text-slate-100 transition-all duration-200"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="min-w-0">
          <h1 className="text-sm font-semibold tracking-tight text-slate-50 truncate">
            Dynamo xe đạp · Hình 11.10
          </h1>
          <p className="text-[11px] text-slate-400 truncate">
            Vật lí KHTN 9 · Cảm ứng điện từ
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Mở rộng bảng thông số' : 'Thu gọn bảng thông số'}
          className="shrink-0 rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {!collapsed && (
        <div className="border-t border-slate-800/80 px-3.5 pb-3 pt-2.5 space-y-2.5">
          {/* Numeric Telemetry Readouts */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-slate-900/80 px-2 py-1.5 border border-slate-800">
              <div className="text-[10px] text-slate-400 whitespace-nowrap">Tốc độ quay</div>
              <div className="font-mono-tabular text-xs sm:text-sm font-semibold text-slate-100 mt-0.5">
                {telemetry.rpm} <span className="text-[10px] font-normal text-slate-400">v/ph</span>
              </div>
            </div>
            <div className="rounded-lg bg-slate-900/80 px-2 py-1.5 border border-slate-800">
              <div className="text-[10px] text-slate-400 whitespace-nowrap">Độ sáng đèn</div>
              <div className="font-mono-tabular text-xs sm:text-sm font-semibold text-amber-400 mt-0.5">
                {telemetry.lampBrightness}%{' '}
                <span className="text-[10px] font-normal text-slate-400">
                  ({telemetry.dynamoVoltage.toFixed(1)}V)
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-slate-900/80 px-2 py-1.5 border border-slate-800">
              <div className="text-[10px] text-slate-400 whitespace-nowrap">Pin lưu trữ</div>
              <div
                className={`font-mono-tabular text-xs sm:text-sm font-semibold mt-0.5 ${
                  config.storageEnabled ? 'text-emerald-400' : 'text-slate-500'
                }`}
              >
                {config.storageEnabled ? `${telemetry.batteryLevel}%` : 'Tắt'}
              </div>
            </div>
          </div>

          {/* Mini Real-Time AC/DC Waveform Graph */}
          <div className="rounded-lg bg-slate-950/75 border border-slate-800/90 px-2.5 py-1.5">
            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
              <span>Đồ thị dòng điện cảm ứng</span>
              <span className="font-mono-tabular text-slate-300">
                {telemetry.powerSource === 'battery'
                  ? 'Một chiều (Pin)'
                  : telemetry.powerSource === 'off'
                    ? '0 mA'
                    : 'Xoay chiều (AC)'}
              </span>
            </div>
            <canvas
              ref={waveCanvasRef}
              width={280}
              height={42}
              className="w-full h-[42px] block"
            />
          </div>

          {/* Dynamic Textbook Explanation */}
          <p className="text-[11.5px] leading-relaxed text-slate-300">
            {getExplanation()}
          </p>
        </div>
      )}
    </aside>
  );
};
