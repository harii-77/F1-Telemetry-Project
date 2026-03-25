"use client";

import type { WeatherData } from "@/lib/types";

interface Props {
  weather: WeatherData | undefined;
}

interface GaugeConfig {
  value: number;
  max: number;
  label: string;
  unit: string;
  ringColour: string;    // pastel stroke
  trackColour: string;   // background ring
  icon?: string;         // optional emoji/symbol
}

/**
 * Single circular gauge — clay-circle-inset with SVG progress ring.
 */
function ClayGauge({ value, max, label, unit, ringColour, trackColour, icon }: GaugeConfig) {
  const r = 36; // radius
  const circumference = 2 * Math.PI * r;
  const progress = Math.min(value / max, 1);
  const offset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center gap-1.5">
      {/* Inset circle container */}
      <div
        className="relative flex items-center justify-center"
        style={{
          width: 90,
          height: 90,
          borderRadius: "50%",
          background: "#dfe6ee",
          boxShadow:
            "inset 4px 4px 8px rgba(163,177,198,0.6), inset -4px -4px 8px rgba(255,255,255,0.5), 3px 3px 6px rgba(163,177,198,0.3), -2px -2px 5px rgba(255,255,255,0.3)",
        }}
      >
        <svg width={80} height={80} viewBox="0 0 80 80">
          {/* Background ring */}
          <circle
            cx={40}
            cy={40}
            r={r}
            fill="none"
            stroke={trackColour}
            strokeWidth={6}
            strokeLinecap="round"
            transform="rotate(-90 40 40)"
          />
          {/* Progress ring */}
          <circle
            cx={40}
            cy={40}
            r={r}
            fill="none"
            stroke={ringColour}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 40 40)"
            style={{ transition: "stroke-dashoffset 0.5s ease" }}
          />

          {/* Value text */}
          <text
            x={40}
            y={icon ? 36 : 40}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={18}
            fontWeight={800}
            fill="#2d3748"
          >
            {typeof value === "number" && !Number.isInteger(value)
              ? value.toFixed(1)
              : value}
          </text>

          {/* Icon/symbol below value */}
          {icon && (
            <text
              x={40}
              y={52}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={12}
              fill={ringColour}
            >
              {icon}
            </text>
          )}
        </svg>
      </div>

      {/* Label + unit */}
      <div className="text-center">
        <span className="block text-[9px] font-bold uppercase tracking-wider text-[#a0aec0]">
          {label}
        </span>
        {unit && (
          <span className="block text-[8px] font-semibold text-[#c4cdd8]">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

/** Rain icon as a small clay indicator */
function RainGauge({ rainfall }: { rainfall: number }) {
  const labels = ["DRY", "LIGHT", "HEAVY"];
  const colours = ["#8bc98e", "#7ca5e8", "#a98ce8"];
  const icons = ["☀", "🌧", "⛈"];
  const idx = Math.min(rainfall, 2);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className="relative flex items-center justify-center"
        style={{
          width: 90,
          height: 90,
          borderRadius: "50%",
          background: "#dfe6ee",
          boxShadow:
            "inset 4px 4px 8px rgba(163,177,198,0.6), inset -4px -4px 8px rgba(255,255,255,0.5), 3px 3px 6px rgba(163,177,198,0.3), -2px -2px 5px rgba(255,255,255,0.3)",
        }}
      >
        <div className="text-center">
          <span className="block text-2xl">{icons[idx]}</span>
          <span className="block text-[9px] font-bold" style={{ color: colours[idx] }}>
            {labels[idx]}
          </span>
        </div>
      </div>

      <div className="text-center">
        <span className="block text-[9px] font-bold uppercase tracking-wider text-[#a0aec0]">
          Rain
        </span>
      </div>
    </div>
  );
}

export default function WeatherPanel({ weather }: Props) {
  if (!weather) {
    return (
      <div className="clay-card flex items-center justify-center px-5 py-4">
        <span className="text-xs font-medium text-[#c4cdd8]">Weather data loading...</span>
      </div>
    );
  }

  return (
    <div className="clay-card px-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ClayGauge
          value={weather.trackTemp}
          max={60}
          label="Track"
          unit="°C"
          ringColour="#e8837c"
          trackColour="#edd5d3"
        />
        <ClayGauge
          value={weather.airTemp}
          max={45}
          label="Air"
          unit="°C"
          ringColour="#e8a86c"
          trackColour="#edddd3"
        />
        <ClayGauge
          value={weather.humidity}
          max={100}
          label="Humidity"
          unit="%"
          ringColour="#7ca5e8"
          trackColour="#d3deef"
          icon="💧"
        />
        <RainGauge rainfall={weather.rainfall} />
        <ClayGauge
          value={weather.windSpeed}
          max={15}
          label={`Wind ${weather.windDirection}`}
          unit="m/s"
          ringColour="#a98ce8"
          trackColour="#ddd3ed"
        />
      </div>
    </div>
  );
}
