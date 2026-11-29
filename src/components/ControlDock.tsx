import React, { useState } from 'react';
import {
  BatteryCharging,
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Magnet,
  RotateCcw,
  Tag,
} from 'lucide-react';
import { SimulationConfig } from '../types/simulation';

interface ControlDockProps {
  config: SimulationConfig;
  onChange: (patch: Partial<SimulationConfig>) => void;
  onReset: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  config,
  onChange,
  onReset,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  return (
    <div className="pointer-events-none fixed bottom-3 left-0 right-0 z-20 flex flex-col items-center px-3">
      {/* Collapse / Expand Dock Handle */}
      <button
        type="button"
        onClick={() => setDockCollapsed((v) => !v)}
        style={{
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          borderColor: 'rgba(148, 163, 184, 0.25)',
        }}
        className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-t-lg rounded-b-sm border px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
      >
        {dockCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Hiện điều khiển</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Thu gọn</span>
          </>
        )}
      </button>

      {/* Main Floating Pill Control Bar */}
      {!dockCollapsed && (
        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            borderColor: 'rgba(148, 163, 184, 0.24)',
          }}
          className="pointer-events-auto w-full max-w-[960px] rounded-2xl border px-3.5 py-2.5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {/* 1. Pedal Speed Slider */}
            <div className="flex items-center gap-2.5 min-w-[190px] flex-1 sm:flex-initial">
              <label
                htmlFor="pedal-speed-slider"
                className="text-xs font-medium text-slate-200 whitespace-nowrap shrink-0"
              >
                Tốc độ đạp xe
              </label>
              <input
                id="pedal-speed-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={config.pedalSpeed}
                onChange={(e) => onChange({ pedalSpeed: Number(e.target.value) })}
                className="dynamo-slider w-24 sm:w-28"
              />
              <span className="font-mono-tabular text-xs font-semibold text-amber-400 w-9 text-right shrink-0">
                {config.pedalSpeed}%
              </span>
            </div>

            {/* Divider */}
            <div className="hidden lg:block h-6 w-px bg-slate-700/70" />

            {/* 2. Primary Mechanical & Electrical Toggles */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Engage / Disengage Roller */}
              <button
                type="button"
                onClick={() => onChange({ isEngaged: !config.isEngaged })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  config.isEngaged
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                {config.isEngaged ? 'Áp sát bánh xe' : 'Đã tách bánh xe'}
              </button>

              {/* Energy Storage Toggle */}
              <button
                type="button"
                onClick={() => onChange({ storageEnabled: !config.storageEnabled })}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                  config.storageEnabled
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <BatteryCharging className="w-3.5 h-3.5 shrink-0" />
                <span>Bộ lưu trữ: {config.storageEnabled ? 'Bật' : 'Tắt'}</span>
              </button>
            </div>

            {/* Divider */}
            <div className="hidden lg:block h-6 w-px bg-slate-700/70" />

            {/* 3. Visual Inspection & View Toggles */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Cutaway X-Ray */}
              <button
                type="button"
                onClick={() => onChange({ cutawayEnabled: !config.cutawayEnabled })}
                title="Bật/Tắt chế độ xuyên thấu vỏ Dynamo"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  config.cutawayEnabled
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>Xuyên thấu vỏ</span>
              </button>

              {/* Magnetic Field Lines */}
              <button
                type="button"
                onClick={() => onChange({ showFieldLines: !config.showFieldLines })}
                title="Hiện/Ẩn đường sức từ quanh nam châm"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  config.showFieldLines
                    ? 'bg-indigo-500/25 border-indigo-400/50 text-indigo-200'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <Magnet className="w-3.5 h-3.5 shrink-0" />
                <span>Đường sức từ</span>
              </button>

              {/* 3D Labels */}
              <button
                type="button"
                onClick={() => onChange({ showLabels: !config.showLabels })}
                title="Bật/Tắt nhãn chú thích tiếng Việt"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  config.showLabels
                    ? 'bg-slate-700/80 border-slate-500 text-slate-100'
                    : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                <Tag className="w-3.5 h-3.5 shrink-0" />
                <span>Nhãn</span>
              </button>

              {/* Quick Camera Switch */}
              <button
                type="button"
                onClick={() =>
                  onChange({
                    cameraPreset:
                      config.cameraPreset === 'closeup' ? 'overview' : 'closeup',
                  })
                }
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border bg-slate-800/90 border-slate-600/80 text-slate-100 hover:bg-slate-700 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <Camera className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                <span>
                  {config.cameraPreset === 'closeup'
                    ? 'Toàn cảnh Xe & Đèn'
                    : 'Cận cảnh Dynamo (11.10)'}
                </span>
              </button>

              {/* Reset */}
              <button
                type="button"
                onClick={onReset}
                title="Đặt lại mô phỏng mặc định"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Đặt lại</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
