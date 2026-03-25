"use client";

import type { RaceControlMessage } from "@/lib/types";

interface Props {
  messages: RaceControlMessage[];
}

const FLAG_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  GREEN:           { bg: "bg-[#8bc98e]", text: "text-white",    label: "GREEN" },
  YELLOW:          { bg: "bg-[#e8d06c]", text: "text-[#5a4e1a]", label: "YELLOW" },
  RED:             { bg: "bg-[#e8837c]", text: "text-white",    label: "RED" },
  BLUE:            { bg: "bg-[#7ca5e8]", text: "text-white",    label: "BLUE" },
  CHEQUERED:       { bg: "bg-[#4a5568]", text: "text-white",    label: "FINISH" },
  BLACK_AND_WHITE: { bg: "bg-[#c4cdd8]", text: "text-[#2d3748]", label: "B&W" },
  VSC:             { bg: "bg-[#e8d06c]", text: "text-[#5a4e1a]", label: "VSC" },
  SC:              { bg: "bg-[#e8d06c]", text: "text-[#5a4e1a]", label: "SC" },
};

export default function RaceControlLog({ messages }: Props) {
  return (
    <div className="clay-card flex flex-col overflow-hidden p-0" style={{ maxHeight: 420 }}>
      {/* Header */}
      <div className="flex-shrink-0 px-5 py-3">
        <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#a0aec0]">
          Race Control
        </h2>
      </div>

      {/* Scrollable message list */}
      <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-4">
        {messages.length === 0 && (
          <p className="text-xs font-medium text-[#c4cdd8]">No messages yet...</p>
        )}
        {[...messages].reverse().map((msg, i) => {
          const flagInfo = msg.flag ? FLAG_STYLES[msg.flag] : undefined;
          const time = new Date(msg.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          });

          return (
            <div
              key={`${msg.timestamp}-${i}`}
              className="clay-inset px-4 py-3"
            >
              {/* Message text */}
              <p className="text-[11px] font-bold leading-snug text-[#2d3748]">
                {msg.message}
              </p>

              {/* Footer: timestamp + flag badge */}
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-[9px] font-semibold text-[#a0aec0]">
                  {time}
                </span>
                {flagInfo && (
                  <span
                    className={`inline-block rounded-lg px-2 py-0.5 text-[8px] font-extrabold ${flagInfo.bg} ${flagInfo.text}`}
                    style={{
                      boxShadow:
                        "2px 2px 4px rgba(163,177,198,0.4), -1px -1px 3px rgba(255,255,255,0.3), inset 1px 1px 2px rgba(255,255,255,0.3)",
                    }}
                  >
                    {flagInfo.label}
                  </span>
                )}
                {msg.driverNumber && (
                  <span className="text-[9px] font-bold text-[#718096]">
                    #{msg.driverNumber}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
