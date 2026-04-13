"use client";

import { Download } from "lucide-react";

interface MonthData {
  key: string;
  label: string;
  license: number;
  print: number;
  project: number;
}

export default function RevenueClient({ months }: { months: MonthData[] }) {
  const maxVal = Math.max(...months.map((m) => m.license + m.print + m.project), 1);

  function exportCSV() {
    const rows = [
      ["Month", "License Revenue", "Print Revenue", "Project Commissions", "Total"],
      ...months.map((m) => [
        m.label,
        m.license.toFixed(2),
        m.print.toFixed(2),
        m.project.toFixed(2),
        (m.license + m.print + m.project).toFixed(2),
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pixelsbee-revenue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Stacked bar chart */}
      <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-6">
          <p className="text-white font-bold text-sm">Monthly Revenue (Last 12 Months)</p>
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/8 text-gray-400 hover:text-white text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        <div className="flex items-end gap-2 h-40">
          {months.map((m) => {
            const total = m.license + m.print + m.project;
            const totalPx = Math.max((total / maxVal) * 152, 2);
            const licH = total > 0 ? (m.license / total) * totalPx : 0;
            const printH = total > 0 ? (m.print / total) * totalPx : 0;
            const projH = total > 0 ? (m.project / total) * totalPx : 0;

            return (
              <div key={m.key} className="flex-1 flex flex-col items-center gap-1 group relative">
                {/* Tooltip */}
                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-[#1a1a1a] border border-white/10 rounded-xl p-2.5 text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 space-y-1">
                  <p className="text-white font-semibold">${total.toFixed(0)}</p>
                  <p className="text-amber-400">License: ${m.license.toFixed(0)}</p>
                  <p className="text-blue-400">Print: ${m.print.toFixed(0)}</p>
                  <p className="text-green-400">Projects: ${m.project.toFixed(0)}</p>
                </div>
                {/* Stacked bar */}
                <div className="w-full flex flex-col-reverse rounded-t-sm overflow-hidden" style={{ height: `${totalPx}px` }}>
                  <div style={{ height: `${licH}px` }} className="w-full bg-amber-400/60 hover:bg-amber-400/80 transition-colors" />
                  <div style={{ height: `${printH}px` }} className="w-full bg-blue-400/60 hover:bg-blue-400/80 transition-colors" />
                  <div style={{ height: `${projH}px` }} className="w-full bg-green-400/60 hover:bg-green-400/80 transition-colors" />
                </div>
                <span className="text-gray-600 text-xs">{m.label}</span>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-5 mt-5 pt-4 border-t border-white/8 text-xs">
          <span className="flex items-center gap-1.5 text-gray-400"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Licenses</span>
          <span className="flex items-center gap-1.5 text-gray-400"><span className="w-2.5 h-2.5 rounded-full bg-blue-400" /> Prints</span>
          <span className="flex items-center gap-1.5 text-gray-400"><span className="w-2.5 h-2.5 rounded-full bg-green-400" /> Projects</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8 text-gray-500 text-xs uppercase tracking-wider">
                <th className="text-left px-5 py-3">Month</th>
                <th className="text-right px-4 py-3">Licenses</th>
                <th className="text-right px-4 py-3">Prints</th>
                <th className="text-right px-4 py-3 hidden sm:table-cell">Projects</th>
                <th className="text-right px-5 py-3">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {[...months].reverse().map((m) => {
                const total = m.license + m.print + m.project;
                return (
                  <tr key={m.key} className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-3 text-white font-medium">{m.label}</td>
                    <td className="px-4 py-3 text-right text-amber-400">${m.license.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right text-blue-400">${m.print.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right text-green-400 hidden sm:table-cell">${m.project.toFixed(2)}</td>
                    <td className="px-5 py-3 text-right text-white font-semibold">${total.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
