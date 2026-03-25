"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { TelemetrySnapshot } from "@/lib/types";

interface Props {
  history: TelemetrySnapshot[];
  driver1: number;
  driver2: number;
}

const TOOLTIP_STYLE = {
  backgroundColor: "#e2e9f1",
  border: "none",
  boxShadow:
    "4px 4px 10px rgba(163,177,198,0.5), -3px -3px 8px rgba(255,255,255,0.4), inset 1px 1px 3px rgba(255,255,255,0.5), inset -1px -1px 3px rgba(163,177,198,0.3)",
  borderRadius: 12,
  fontSize: 11,
  fontWeight: 600,
  color: "#4a5568",
};

/** Soften a hex colour toward pastel */
function softenColour(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const sr = Math.round(r + (255 - r) * 0.25);
  const sg = Math.round(g + (255 - g) * 0.25);
  const sb = Math.round(b + (255 - b) * 0.25);
  return `#${sr.toString(16).padStart(2, "0")}${sg.toString(16).padStart(2, "0")}${sb.toString(16).padStart(2, "0")}`;
}

export default function HeadToHead({ history, driver1, driver2 }: Props) {
  const chartData = history.map((snap) => {
    const d1 = snap.drivers[driver1];
    const d2 = snap.drivers[driver2];
    return {
      time: new Date(snap.timestamp).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      [`throttle_${driver1}`]: d1?.throttle ?? null,
      [`throttle_${driver2}`]: d2?.throttle ?? null,
      [`brake_${driver1}`]: d1?.brake ?? null,
      [`brake_${driver2}`]: d2?.brake ?? null,
      [`speed_${driver1}`]: d1?.speed ?? null,
      [`speed_${driver2}`]: d2?.speed ?? null,
    };
  });

  const latest = history.at(-1);
  const label1 = latest?.drivers[driver1]?.nameAcronym ?? `#${driver1}`;
  const label2 = latest?.drivers[driver2]?.nameAcronym ?? `#${driver2}`;
  const colour1 = softenColour(latest?.drivers[driver1]?.teamColour ?? "#e8837c");
  const colour2 = softenColour(latest?.drivers[driver2]?.teamColour ?? "#7ca5e8");

  if (chartData.length === 0) {
    return (
      <div className="clay-card p-6">
        <p className="text-xs font-semibold text-[#a0aec0]">Accumulating data...</p>
      </div>
    );
  }

  const tickStyle = { fontSize: 9, fill: "#a0aec0", fontWeight: 600 };
  const gridStroke = "#d0d8e2";

  const renderChart = (
    title: string,
    titleColour: string,
    dataKey1: string,
    dataKey2: string,
    domain: [number, number],
    dashed?: boolean
  ) => (
    <div className="clay-inset p-4">
      <h3 className="mb-3 text-[10px] font-bold uppercase tracking-wider" style={{ color: titleColour }}>
        {title}
      </h3>
      <ResponsiveContainer width="100%" height={170}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
          <XAxis dataKey="time" tick={tickStyle} interval="preserveStartEnd" />
          <YAxis domain={domain} tick={tickStyle} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ color: "#718096", fontWeight: 700 }} />
          <Legend iconSize={8} wrapperStyle={{ fontSize: 10, fontWeight: 700, color: "#718096" }} />
          <Line
            type="monotone"
            dataKey={dataKey1}
            name={label1}
            stroke={colour1}
            dot={false}
            strokeWidth={2.5}
            strokeDasharray={dashed ? "5 3" : undefined}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey={dataKey2}
            name={label2}
            stroke={colour2}
            dot={false}
            strokeWidth={2.5}
            strokeDasharray={dashed ? "5 3" : undefined}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <div className="clay-card space-y-4 p-5">
      {renderChart("Throttle %", "#8bc98e", `throttle_${driver1}`, `throttle_${driver2}`, [0, 100])}
      {renderChart("Brake %", "#e8837c", `brake_${driver1}`, `brake_${driver2}`, [0, 100], true)}
      {renderChart("Speed (km/h)", "#7ca5e8", `speed_${driver1}`, `speed_${driver2}`, [0, 370])}
    </div>
  );
}
