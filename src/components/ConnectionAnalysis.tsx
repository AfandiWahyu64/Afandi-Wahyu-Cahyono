import React from 'react';
import { Check, XCircle } from 'lucide-react';
import { BridgeAnalysisResult, BridgeInputs } from '../types/bridge';

interface ConnectionAnalysisProps {
  inputs: BridgeInputs;
  analysis: BridgeAnalysisResult;
}

const fmt = (val: number, decimals = 1) =>
  val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

const mechanismLabel = (m: BridgeInputs['cleat']['boltMechanism']) => {
  if (m === 'slip-critical') return 'Slip-Critical (HSFG) + Tumpu';
  if (m === 'bearing-excluded') return 'Tipe Tumpu (Ulir di Luar Bidang Geser)';
  return 'Tipe Tumpu (Ulir di Dalam Bidang Geser)';
};

export const ConnectionAnalysis: React.FC<ConnectionAnalysisProps> = ({
  inputs,
  analysis,
}) => {
  const { cleatConnection: cleat, endPlateConnection: ep } = analysis;
  const { cleat: cleatIn, endPlate: epIn } = inputs;
  const cgBeam = inputs.crossGirderBeam;
  const stBeam = inputs.stringerBeam;

  // --- Dimensi SVG Skema Cleat 2L Stringer-CG ---
  const clW = 540;
  const clH = 260;
  const beamY0 = 36;
  const beamH = 180;
  const beamFlangeH = 12;
  const cleatTopY = beamY0 + 28;
  const cleatDrawH = Math.min(beamH - 2 * beamFlangeH - 16, Math.max(84, (cleatIn.angleLength / Math.max(200, stBeam.h)) * beamH));

  // --- Dimensi SVG Skema Flush End-Plate CG-Rangka (Baut di antara flange atas & bawah) ---
  const epW = 640;
  const epH = 310;
  const drawScale = 195 / Math.max(cgBeam.h, 500);
  const cgDrawH = cgBeam.h * drawScale;
  const cgDrawBf = Math.max(85, Math.min(145, cgBeam.bf * drawScale * 1.45));
  const cgDrawTf = Math.max(7, cgBeam.tf * drawScale * 1.3);
  const cgDrawTw = Math.max(4, cgBeam.tw * drawScale * 1.6);
  const epDrawW = Math.max(cgDrawBf + 12, Math.min(165, epIn.plateWidth * drawScale * 1.45));
  const epCx = 135;
  const epTopY = 48;
  const epBotY = epTopY + cgDrawH;
  const gaugeDraw = Math.min(epDrawW - 24, Math.max(36, (epIn.gaugeHorizontal / Math.max(120, epIn.plateWidth)) * epDrawW));

  const maxRowTension = Math.max(10, ...ep.rowDemands.map((r) => r.tensionPerBolt));

  return (
    <section id="sambungan-baut" className="space-y-8 scroll-mt-20">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-semibold text-slate-900">
          05. Analisa Sambungan Ujung: Cleat Siku (Stringer–CG) &amp; Flush End-Plate (CG–Rangka Utama)
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Evaluasi sambungan pelat siku ganda (2L Cleat) pada pertemuan Stringer–Cross Girder serta sambungan Flush End-Plate pada pertemuan Cross Girder–Rangka Utama dengan baut mutu tinggi JIS B 1186 F10T (F_u = 1000 MPa).
        </p>
      </div>

      {/* ===================================================================== */}
      {/* BAGIAN A: SAMBUNGAN CLEAT SIKU STRINGER - CROSS GIRDER (JIS F10T)     */}
      {/* ===================================================================== */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 bg-[#1E5B88] text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">
              A. Sambungan Cleat Siku Ganda (Stringer ke Cross Girder) — Baut {cleat.boltSpec.label}
            </h3>
            <p className="text-xs text-sky-100 mt-0.5">
              2L {cleatIn.angleLeg}×{cleatIn.angleLeg}×{cleatIn.angleThickness} mm (L = {cleatIn.angleLength} mm, fy = {cleatIn.angleFy} MPa) · {mechanismLabel(cleatIn.boltMechanism)}
            </p>
          </div>
          <span
            className={`text-xs font-mono font-bold px-2.5 py-1 rounded ${
              cleat.allPassed
                ? 'bg-emerald-600 text-white'
                : 'bg-rose-600 text-white'
            }`}
          >
            {cleat.allPassed ? '✓ MEMENUHI' : '✖ TIDAK MEMENUHI'} · DCR {fmt(cleat.dcrPct, 1)}%
          </span>
        </div>

        <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Kiri: Tabel Kapasitas & Kebutuhan Baut F10T */}
          <div className="xl:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="bg-sky-50/60 border border-sky-200 rounded-md p-3">
                <span className="text-[11px] text-sky-900 block">Gaya Geser Ujung V_u</span>
                <span className="text-lg font-mono font-bold tabular-nums text-slate-900">
                  {fmt(cleat.vuDesign, 1)} kN
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                <span className="text-[11px] text-slate-600 block">1 Baut / 1 Bidang</span>
                <span className="text-lg font-mono font-bold tabular-nums text-slate-900">
                  {fmt(cleat.governingBoltSinglePlane, 1)} kN
                </span>
              </div>
              <div className="bg-indigo-50/60 border border-indigo-200 rounded-md p-3">
                <span className="text-[11px] text-indigo-900 block">Baut Sisi Stringer (2 Bidang)</span>
                <span className="text-lg font-mono font-bold tabular-nums text-indigo-900">
                  {cleat.nBoltsStringerSide} bh{' '}
                  <span className="text-xs font-normal text-slate-600">
                    (min {cleat.nReqStringerSide})
                  </span>
                </span>
              </div>
              <div className="bg-teal-50/60 border border-teal-200 rounded-md p-3">
                <span className="text-[11px] text-teal-900 block">Baut Sisi CG (1 Bidang)</span>
                <span className="text-lg font-mono font-bold tabular-nums text-teal-900">
                  {cleat.nBoltsCgSide} bh{' '}
                  <span className="text-xs font-normal text-slate-600">
                    (min {cleat.nReqCgSide})
                  </span>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2 px-3">Pemeriksaan Sambungan Cleat 2L</th>
                    <th className="py-2 px-3">Syarat</th>
                    <th className="py-2 px-3">Aktual</th>
                    <th className="py-2 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cleat.criteria.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3">
                        <span className="font-medium text-slate-900 block">{c.label}</span>
                        <span className="font-mono text-[11px] text-slate-500">{c.reference}</span>
                      </td>
                      <td className="py-2 px-3 font-mono text-xs text-slate-600 tabular-nums">
                        {c.requirement}
                      </td>
                      <td className="py-2 px-3 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {c.actual}
                      </td>
                      <td className="py-2 px-3 text-center whitespace-nowrap">
                        {c.passed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Memenuhi</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Tidak</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Kanan: Skema Visual Sambungan Cleat Siku 2L */}
          <div className="xl:col-span-5 border border-slate-200 rounded-md p-3 bg-slate-50/50">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-800">
                Skema Double-Angle Web Cleat (2L)
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                Total: {cleat.nBoltsStringerSide + cleat.nBoltsCgSide} baut M{cleat.boltSpec.diameter} F10T
              </span>
            </div>
            <svg
              data-export-svg="conn-cleat"
              viewBox={`0 0 ${clW} ${clH}`}
              className="w-full h-auto bg-white border border-slate-200 rounded"
              role="img"
              aria-label="Skema sambungan cleat siku ganda Stringer ke Cross Girder dengan baut JIS F10T"
            >
              {/* Web Cross Girder (kiri, potongan melintang CG) */}
              <rect x="46" y="18" width="66" height="14" fill="#334155" />
              <rect x="74" y="32" width="10" height="196" fill="#475569" />
              <rect x="46" y="228" width="66" height="14" fill="#334155" />
              <text x="79" y="13" textAnchor="middle" className="fill-slate-700 text-[9.5px] font-mono font-semibold">
                Web CG (tw={cgBeam.tw})
              </text>

              {/* Profil Stringer (kanan, tampak samping) */}
              <rect x="118" y={beamY0} width="182" height={beamFlangeH} fill="#1e293b" />
              <rect
                x="118"
                y={beamY0 + beamFlangeH}
                width="182"
                height={beamH - 2 * beamFlangeH}
                fill="#e2e8f0"
                stroke="#475569"
                strokeWidth="1"
              />
              <rect x="118" y={beamY0 + beamH - beamFlangeH} width="182" height={beamFlangeH} fill="#1e293b" />
              <text x="242" y={beamY0 - 6} textAnchor="middle" className="fill-slate-700 text-[9.5px] font-mono font-semibold">
                Stringer ({stBeam.label})
              </text>

              {/* Pelat Siku Cleat 2L (tampak samping) */}
              <rect
                x="84"
                y={cleatTopY}
                width="74"
                height={cleatDrawH}
                fill="#dbeafe"
                fillOpacity="0.88"
                stroke="#1d4ed8"
                strokeWidth="1.5"
              />
              <rect
                x="84"
                y={cleatTopY}
                width="14"
                height={cleatDrawH}
                fill="#93c5fd"
                stroke="#1d4ed8"
                strokeWidth="1.2"
              />

              {/* Baut pada sisi Web Stringer & sisi Web CG */}
              {Array.from({ length: cleatIn.boltRows }, (_, i) => {
                const cy =
                  cleatTopY +
                  16 +
                  (cleatIn.boltRows > 1
                    ? (i * (cleatDrawH - 32)) / (cleatIn.boltRows - 1)
                    : (cleatDrawH - 32) / 2);
                return (
                  <g key={i}>
                    {/* Baut di kaki CG */}
                    <rect x="66" y={cy - 4} width="26" height="8" rx="1.5" fill="#b45309" />
                    {/* Baut di badan Stringer */}
                    {Array.from({ length: cleatIn.boltColsStringerWeb }, (_, c) => (
                      <circle
                        key={c}
                        cx={118 + c * 22}
                        cy={cy}
                        r={4.5}
                        fill="#b45309"
                        stroke="#ffffff"
                        strokeWidth="1"
                      />
                    ))}
                  </g>
                );
              })}

              {/* Tampak Depan Cleat 2L + Web CG di sisi paling kanan */}
              <g transform="translate(360, 0)">
                <text x="80" y="18" textAnchor="middle" className="fill-slate-800 text-[10px] font-mono font-semibold">
                  Tampak Depan (Sisi CG)
                </text>
                {/* Web Stringer di tengah */}
                <rect
                  x="76"
                  y={beamY0}
                  width="8"
                  height={beamH}
                  fill="#475569"
                />
                {/* Siku kiri & kanan */}
                <rect
                  x="30"
                  y={cleatTopY}
                  width="46"
                  height={cleatDrawH}
                  fill="#dbeafe"
                  stroke="#1d4ed8"
                  strokeWidth="1.4"
                />
                <rect
                  x="84"
                  y={cleatTopY}
                  width="46"
                  height={cleatDrawH}
                  fill="#dbeafe"
                  stroke="#1d4ed8"
                  strokeWidth="1.4"
                />
                {Array.from({ length: cleatIn.boltRows }, (_, i) => {
                  const cy =
                    cleatTopY +
                    16 +
                    (cleatIn.boltRows > 1
                      ? (i * (cleatDrawH - 32)) / (cleatIn.boltRows - 1)
                      : (cleatDrawH - 32) / 2);
                  return (
                    <g key={i}>
                      <circle cx="52" cy={cy} r={4.5} fill="#b45309" stroke="#fff" strokeWidth="1" />
                      <circle cx="108" cy={cy} r={4.5} fill="#b45309" stroke="#fff" strokeWidth="1" />
                    </g>
                  );
                })}
                <text x="80" y={cleatTopY + cleatDrawH + 18} textAnchor="middle" className="fill-blue-800 text-[9.5px] font-mono">
                  2L {cleatIn.angleLeg}×{cleatIn.angleLeg}×{cleatIn.angleThickness} (Lc={cleatIn.angleLength} mm)
                </text>
              </g>

              {/* Dimensi Keterangan */}
              <text x="150" y="246" textAnchor="middle" className="fill-amber-800 text-[9.5px] font-mono font-semibold">
                V_u = {fmt(cleat.vuDesign, 1)} kN · p_v = {cleatIn.pitchVertical} mm · e_v/e_h = {cleatIn.edgeDistVertical}/{cleatIn.edgeDistHorizontal} mm
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* BAGIAN B: FLUSH END-PLATE CG - RANGKA UTAMA (2 KONDISI ANALISA)      */}
      {/* ===================================================================== */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 bg-teal-800 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">
              B. Sambungan Flush End-Plate (Cross Girder ke Rangka Utama) — Baut {ep.boltSpec.label}
            </h3>
            <p className="text-xs text-teal-100 mt-0.5">
              Pelat {epIn.plateWidth}×{epIn.plateHeight}×{epIn.plateThickness} mm (fy={epIn.plateFy} MPa) · {epIn.boltColumns} kol × {epIn.boltRowsBetweenFlanges} baris = {ep.totalBolts} baut HANYA di antara flange atas &amp; bawah
            </p>
          </div>
          <span
            className={`text-xs font-mono font-bold px-2.5 py-1 rounded ${
              ep.allPassed ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
            }`}
          >
            {ep.allPassed ? '✓ KEDUA KONDISI MEMENUHI' : '✖ PERLU PENYESUAIAN'}
          </span>
        </div>

        <div className="p-5 space-y-6">
          {/* Pemeriksaan Posisi Baut di Antara Flange Atas & Bawah */}
          <div
            className={`px-4 py-3 border rounded-md flex flex-wrap items-center justify-between gap-3 text-xs ${
              ep.boltsStrictlyBetweenFlangesOk
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-rose-50/70 border-rose-200 text-rose-900'
            }`}
          >
            <div>
              <span className="font-semibold">
                {ep.boltsStrictlyBetweenFlangesOk
                  ? '✓ Posisi Baut Valid (Seluruh Baut Berada di Antara Flange Atas & Bawah Cross Girder)'
                  : '✖ Posisi Baut Melampaui Batas Flange Atas/Bawah Cross Girder'}
              </span>
              <span className="block font-mono text-[11px] mt-0.5 tabular-nums">
                Tinggi bersih web h_clear = {fmt(ep.clearWebHeightCg, 0)} mm · Jarak baris atas p_f,atas = {epIn.topFlangeClearance} mm · Sisa ke flange bawah p_f,bawah = {fmt(ep.bottomClearanceToFlange, 0)} mm (min {ep.boltSpec.diameter + 15} mm)
              </span>
            </div>
            <span className="font-mono font-semibold">
              Pelat Flush: {epIn.plateHeight} mm ≤ h_CG ({cgBeam.h} mm)
            </span>
          </div>

          {/* Perbandingan 2 Kondisi Analisa CG: Shear Only vs Shear + Momen */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {[ep.condition1ShearOnly, ep.condition2ShearMoment].map((cond) => (
              <div
                key={cond.conditionId}
                className="border border-slate-200 rounded-lg overflow-hidden flex flex-col"
              >
                <div
                  className={`px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 ${
                    cond.conditionId === 'shear-only'
                      ? 'bg-sky-50/80'
                      : 'bg-amber-50/80'
                  }`}
                >
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      {cond.title}
                    </h4>
                    <p className="text-xs font-mono text-slate-600 tabular-nums">
                      V_u = {fmt(cond.vuApplied, 1)} kN · M_u = {fmt(cond.muApplied, 1)} kNm
                    </p>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold ${
                      cond.passed ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {cond.passed ? '✓ MEMENUHI' : '✖ TIDAK'} ({fmt(cond.dcrPct, 1)}%)
                  </span>
                </div>

                <div className="p-4 space-y-3 flex-1">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-slate-50 border border-slate-200 rounded p-2">
                      <span className="text-[11px] text-slate-500 block">Geser / Baut</span>
                      <span className="font-mono font-bold tabular-nums text-slate-900">
                        {fmt(cond.shearPerBolt, 1)} kN
                      </span>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2">
                      <span className="text-[11px] text-slate-500 block">Tarik Maks / Baut</span>
                      <span className="font-mono font-bold tabular-nums text-slate-900">
                        {fmt(cond.maxTensionPerBolt, 1)} kN
                      </span>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2">
                      <span className="text-[11px] text-slate-500 block">
                        {cond.conditionId === 'shear-only' ? 'DCR Baut' : 'Interaksi / t_p,req'}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-900">
                        {cond.conditionId === 'shear-only'
                          ? `${fmt(cond.combinedInteractionRatio * 100, 1)}%`
                          : `${cond.combinedInteractionRatio.toFixed(2)} / ${fmt(cond.requiredPlateThickness, 1)}mm`}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 border border-slate-200 rounded">
                    {cond.criteria.map((c) => (
                      <div
                        key={c.id}
                        className="px-3 py-2 flex items-start justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-medium text-slate-900 block">
                            {c.label}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {c.actual} (syarat: {c.requirement})
                          </span>
                        </div>
                        <span
                          className={`font-semibold shrink-0 ${
                            c.passed ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {c.passed ? '✓ Ok' : '✖ Gagal'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Skema Visual Flush End-Plate & Distribusi Gaya Baut Kondisi 2 */}
          <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
              <span className="font-semibold text-slate-800">
                Skema Flush End-Plate (Baut di Antara Flange) &amp; Diagram Tarik Baut Kondisi 2 (M_u = {fmt(epIn.endMomentMu, 0)} kNm)
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                g = {epIn.gaugeHorizontal} mm · p_v = {epIn.boltPitchVertical} mm · t_p = {epIn.plateThickness} mm
              </span>
            </div>
            <svg
              data-export-svg="conn-endplate"
              viewBox={`0 0 ${epW} ${epH}`}
              className="w-full h-auto bg-white border border-slate-200 rounded"
              role="img"
              aria-label="Skema sambungan Flush End-Plate Cross Girder ke Rangka Utama dan distribusi tarik baut kondisi 2"
            >
              {/* Panel 1: Tampak Depan Flush End-Plate */}
              <text x={epCx} y="20" textAnchor="middle" className="fill-slate-800 text-[10px] font-mono font-semibold">
                Tampak Depan Flush End-Plate
              </text>
              {/* Pelat End-Plate */}
              <rect
                x={epCx - epDrawW / 2}
                y={epTopY}
                width={epDrawW}
                height={cgDrawH}
                fill="#f0fdfa"
                stroke="#0f766e"
                strokeWidth="1.6"
              />
              {/* Profil Cross Girder di balik pelat */}
              <rect
                x={epCx - cgDrawBf / 2}
                y={epTopY}
                width={cgDrawBf}
                height={cgDrawTf}
                fill="#334155"
              />
              <rect
                x={epCx - cgDrawTw / 2}
                y={epTopY + cgDrawTf}
                width={cgDrawTw}
                height={cgDrawH - 2 * cgDrawTf}
                fill="#475569"
              />
              <rect
                x={epCx - cgDrawBf / 2}
                y={epBotY - cgDrawTf}
                width={cgDrawBf}
                height={cgDrawTf}
                fill="#334155"
              />

              {/* Garis Batas Sisi Dalam Flange Atas & Bawah */}
              <line
                x1={epCx - epDrawW / 2 - 12}
                y1={epTopY + cgDrawTf}
                x2={epCx + epDrawW / 2 + 18}
                y2={epTopY + cgDrawTf}
                stroke="#0284c7"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              <line
                x1={epCx - epDrawW / 2 - 12}
                y1={epBotY - cgDrawTf}
                x2={epCx + epDrawW / 2 + 18}
                y2={epBotY - cgDrawTf}
                stroke="#0284c7"
                strokeWidth="1"
                strokeDasharray="3 2"
              />

              {/* Baut F10T (Hanya di antara flange atas & bawah) */}
              {ep.rowDemands.map((row) => {
                const ySvg = epBotY - row.zFromBottom * drawScale;
                return (
                  <g key={row.rowIndex}>
                    <circle
                      cx={epCx - gaugeDraw / 2}
                      cy={ySvg}
                      r={4.2}
                      fill="#b45309"
                      stroke="#ffffff"
                      strokeWidth="1"
                    />
                    <circle
                      cx={epCx + gaugeDraw / 2}
                      cy={ySvg}
                      r={4.2}
                      fill="#b45309"
                      stroke="#ffffff"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}

              <text x={epCx} y={epBotY + 22} textAnchor="middle" className="fill-teal-800 text-[9.5px] font-mono font-semibold">
                {epIn.plateWidth}×{epIn.plateHeight}×{epIn.plateThickness} mm ({ep.totalBolts} baut M{ep.boltSpec.diameter})
              </text>

              {/* Panel 2: Tampak Samping & Diagram Gaya Tarik Baut Kondisi 2 */}
              <g transform="translate(275, 0)">
                <text x="160" y="20" textAnchor="middle" className="fill-slate-800 text-[10px] font-mono font-semibold">
                  Tampak Samping &amp; Gaya Tarik Kondisi 2 (M_u)
                </text>
                {/* Gusset / Pelat Rangka Utama */}
                <rect x="35" y={epTopY - 12} width="18" height={cgDrawH + 24} fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
                {/* Pelat End-Plate */}
                <rect x="53" y={epTopY} width="12" height={cgDrawH} fill="#0f766e" />
                {/* Profil CG */}
                <rect x="65" y={epTopY} width="125" height={cgDrawTf} fill="#334155" />
                <rect x="65" y={epTopY + cgDrawTf} width="125" height={cgDrawH - 2 * cgDrawTf} fill="#f1f5f9" stroke="#475569" strokeWidth="1" />
                <rect x="65" y={epBotY - cgDrawTf} width="125" height={cgDrawTf} fill="#334155" />

                {/* Sumbu tekan di flange bawah */}
                <polygon
                  points={`35,${epBotY - cgDrawTf / 2} 22,${epBotY - cgDrawTf / 2 - 5} 22,${epBotY - cgDrawTf / 2 + 5}`}
                  fill="#dc2626"
                />
                <text x="18" y={epBotY + 14} textAnchor="middle" className="fill-rose-700 text-[8.5px] font-mono font-semibold">
                  Tekan C_f
                </text>

                {/* Vektor tarik linear per baris baut */}
                <line
                  x1="215"
                  y1={epTopY + cgDrawTf}
                  x2="215"
                  y2={epBotY - cgDrawTf / 2}
                  stroke="#64748b"
                  strokeWidth="1"
                />
                {ep.rowDemands.map((row) => {
                  const ySvg = epBotY - row.zFromBottom * drawScale;
                  const barLen = (row.tensionPerBolt / maxRowTension) * 90;
                  return (
                    <g key={row.rowIndex}>
                      <rect x="44" y={ySvg - 3} width="26" height="6" rx="1" fill="#b45309" />
                      <line
                        x1="215"
                        y1={ySvg}
                        x2={215 + barLen}
                        y2={ySvg}
                        stroke="#d97706"
                        strokeWidth="4"
                      />
                      <text
                        x={220 + barLen}
                        y={ySvg + 3}
                        className="fill-amber-800 text-[9px] font-mono tabular-nums"
                      >
                        B{row.rowIndex}: {fmt(row.tensionPerBolt, 1)} kN (y={row.leverArmY.toFixed(0)})
                      </text>
                    </g>
                  );
                })}
                <text x="160" y={epBotY + 22} textAnchor="middle" className="fill-slate-600 text-[9.5px] font-mono">
                  Kondisi 1: V_u={fmt(ep.condition1ShearOnly.vuApplied, 0)} kN · Kondisi 2: V_u={fmt(ep.condition2ShearMoment.vuApplied, 0)} kN + M_u={fmt(ep.condition2ShearMoment.muApplied, 0)} kNm
                </text>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
};
