import React, { useState } from 'react';
import {
  BridgeAnalysisResult,
  BridgeInputs,
  ConnectorEfficiencyResult,
} from '../types/bridge';

interface CompositeSchematicsProps {
  inputs: BridgeInputs;
  analysis: BridgeAnalysisResult;
}

const fmt = (val: number, decimals = 1) =>
  val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

interface ElementSchematicPairProps {
  inputs: BridgeInputs;
  data: ConnectorEfficiencyResult;
  useOptimizedPattern: boolean;
}

const ElementSchematicPair: React.FC<ElementSchematicPairProps> = ({
  inputs,
  data,
  useOptimizedPattern,
}) => {
  const { profile, neutralAxisFromBottom, effectiveWidth } = data.section;

  // --- 1. Dimensi SVG Arah Melintang (Cross-Section) ---
  const csW = 400;
  const csH = 310;
  const totalRealH = profile.h + inputs.haunchThickness + inputs.slabThickness;
  const csScale = 165 / Math.max(totalRealH, 550);
  const cx = csW / 2;
  const csBottomY = 250;

  const slabDrawW = Math.min(310, Math.max(170, effectiveWidth * csScale * 0.52));
  const slabDrawH = Math.max(22, inputs.slabThickness * csScale);
  const haunchDrawH = Math.max(5, inputs.haunchThickness * csScale);
  const steelDrawH = Math.max(55, profile.h * csScale);
  const flangeDrawW = Math.max(54, Math.min(180, profile.bf * csScale * 1.15));
  const flangeDrawT = Math.max(4, profile.tf * csScale * 1.45);
  const webDrawT = Math.max(3, profile.tw * csScale * 1.6);

  const steelTopY = csBottomY - steelDrawH;
  const haunchTopY = steelTopY - haunchDrawH;
  const slabTopY = haunchTopY - slabDrawH;
  const naY = csBottomY - neutralAxisFromBottom * csScale;
  const studDrawH = Math.min(
    slabDrawH + haunchDrawH - 7,
    Math.max(16, data.studHeight * csScale * 1.1)
  );

  const rows = data.studRows;
  const studOffsets = Array.from({ length: rows }, (_, idx) => {
    if (rows === 1) return 0;
    const spanW = flangeDrawW * 0.62;
    return -spanW / 2 + (spanW / (rows - 1)) * idx;
  });

  // --- 2. Dimensi SVG Arah Memanjang (Longitudinal) ---
  const lgW = 680;
  const lgH = 310;
  const lgPadL = 46;
  const lgPadR = 46;
  const lgBeamW = lgW - lgPadL - lgPadR;
  const lgBottomY = 232;

  const lgSlabH = 42;
  const lgHaunchH = 8;
  const lgSteelH = 92;
  const lgFlangeT = 7;

  const lgSteelTopY = lgBottomY - lgSteelH;
  const lgHaunchTopY = lgSteelTopY - lgHaunchH;
  const lgSlabTopY = lgHaunchTopY - lgSlabH;
  const lgStudH = Math.min(lgSlabH + lgHaunchH - 10, 34);

  // Hitung posisi X stud sepanjang bentang penuh (dari 0 ke L)
  const spanMm = data.span * 1000;
  const edgeClearance = 100; // mm
  const studPositionsRatio: number[] = [];

  if (!useOptimizedPattern) {
    const s = Math.max(50, data.studSpacing);
    const halfRows = Math.floor(Math.max(0, spanMm / 2 - edgeClearance) / s) + 1;
    for (let i = 0; i < halfRows; i++) {
      const posMm = edgeClearance + i * s;
      if (posMm <= spanMm / 2) {
        studPositionsRatio.push(posMm / spanMm);
        if (posMm < spanMm / 2 - 20) {
          studPositionsRatio.push((spanMm - posMm) / spanMm);
        }
      }
    }
  } else {
    const s1 = Math.max(50, data.optimization.spacingZone1);
    const s2 = Math.max(50, data.optimization.spacingZone2);
    const qtrMm = spanMm * 0.25;
    // Zona 1: [edgeClearance .. qtrMm]
    let cur = edgeClearance;
    while (cur <= qtrMm) {
      studPositionsRatio.push(cur / spanMm);
      studPositionsRatio.push((spanMm - cur) / spanMm);
      cur += s1;
    }
    // Zona 2: (qtrMm .. spanMm/2]
    cur = Math.max(cur, qtrMm + s2 * 0.5);
    while (cur <= spanMm / 2) {
      studPositionsRatio.push(cur / spanMm);
      if (cur < spanMm / 2 - 20) {
        studPositionsRatio.push((spanMm - cur) / spanMm);
      }
      cur += s2;
    }
  }

  studPositionsRatio.sort((a, b) => a - b);

  // Jika terlalu padat untuk digambar ratusan titik, batasi tampilan visual agar tidak blur
  const maxVisualStuds = 56;
  const stepSkip =
    studPositionsRatio.length > maxVisualStuds
      ? Math.ceil(studPositionsRatio.length / maxVisualStuds)
      : 1;
  const visualStudRatios = studPositionsRatio.filter(
    (_, idx) => idx % stepSkip === 0
  );

  const displayedTotalStuds = useOptimizedPattern
    ? data.optimization.studsOptimizedFullSpan
    : data.nProvFullSpan;

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
      <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {data.elementLabel} — {profile.label}
          </h3>
          <p className="text-xs text-slate-500 font-mono">
            Bentang L = {fmt(data.span, 2)} m · Welded Beam {profile.h}×{profile.bf}×{profile.tw}×{profile.tf} mm · {rows} baris Ø{data.studDiameter}×{data.studHeight} mm
          </p>
        </div>
        <span className="text-xs font-mono font-semibold text-blue-800">
          Total Terpasang: {displayedTotalStuds} buah
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-slate-200">
        {/* Kiri: Skema Arah Melintang (Cross Section) */}
        <div className="xl:col-span-5 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-800">
              A. Potongan Melintang (Cross-Section)
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              b_eff = {fmt(effectiveWidth, 0)} mm
            </span>
          </div>

          <svg
            data-export-svg={
              data.elementName === 'Stringer' ? 'cs-stringer' : 'cs-crossGirder'
            }
            viewBox={`0 0 ${csW} ${csH}`}
            className="w-full h-auto"
            role="img"
            aria-label={`Skema penampang melintang komposit ${data.elementName}`}
          >
            <defs>
              <pattern
                id={`concrete-hatch-${data.elementName}`}
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="8"
                  stroke="#94a3b8"
                  strokeWidth="0.6"
                  strokeOpacity="0.45"
                />
              </pattern>
            </defs>

            {/* Pelat Beton */}
            <rect
              x={cx - slabDrawW / 2}
              y={slabTopY}
              width={slabDrawW}
              height={slabDrawH}
              fill="#f1f5f9"
              stroke="#475569"
              strokeWidth={1.3}
            />
            <rect
              x={cx - slabDrawW / 2}
              y={slabTopY}
              width={slabDrawW}
              height={slabDrawH}
              fill={`url(#concrete-hatch-${data.elementName})`}
            />

            {/* Haunch */}
            <polygon
              points={`${cx - flangeDrawW / 2 - 8},${haunchTopY} ${cx + flangeDrawW / 2 + 8},${haunchTopY} ${cx + flangeDrawW / 2 + 2},${steelTopY} ${cx - flangeDrawW / 2 - 2},${steelTopY}`}
              fill="#e2e8f0"
              stroke="#475569"
              strokeWidth={1.1}
            />

            {/* Welded Beam I-Section */}
            <rect
              x={cx - flangeDrawW / 2}
              y={steelTopY}
              width={flangeDrawW}
              height={flangeDrawT}
              fill="#334155"
            />
            <rect
              x={cx - webDrawT / 2}
              y={steelTopY + flangeDrawT}
              width={webDrawT}
              height={steelDrawH - 2 * flangeDrawT}
              fill="#475569"
            />
            <rect
              x={cx - flangeDrawW / 2}
              y={csBottomY - flangeDrawT}
              width={flangeDrawW}
              height={flangeDrawT}
              fill="#334155"
            />

            {/* Shear Connector Studs */}
            {studOffsets.map((dx, i) => (
              <g key={i}>
                <line
                  x1={cx + dx}
                  y1={steelTopY}
                  x2={cx + dx}
                  y2={steelTopY - studDrawH}
                  stroke="#b45309"
                  strokeWidth={3.2}
                />
                <line
                  x1={cx + dx - 4.5}
                  y1={steelTopY - studDrawH}
                  x2={cx + dx + 4.5}
                  y2={steelTopY - studDrawH}
                  stroke="#b45309"
                  strokeWidth={2.5}
                />
              </g>
            ))}

            {/* Garis Sumbu Netral Elastis */}
            <line
              x1={cx - slabDrawW / 2 - 14}
              y1={naY}
              x2={cx + slabDrawW / 2 + 14}
              y2={naY}
              stroke="#1d4ed8"
              strokeWidth={1.2}
              strokeDasharray="5 3"
            />
            <text
              x={cx + slabDrawW / 2 + 17}
              y={naY + 3.5}
              className="fill-blue-700 text-[10px] font-mono font-semibold"
            >
              NA ({fmt(neutralAxisFromBottom, 0)})
            </text>

            {/* Garis Dimensi Lebar Efektif */}
            <line
              x1={cx - slabDrawW / 2}
              y1={slabTopY - 12}
              x2={cx + slabDrawW / 2}
              y2={slabTopY - 12}
              stroke="#64748b"
              strokeWidth={1}
            />
            <line
              x1={cx - slabDrawW / 2}
              y1={slabTopY - 16}
              x2={cx - slabDrawW / 2}
              y2={slabTopY - 8}
              stroke="#64748b"
              strokeWidth={1}
            />
            <line
              x1={cx + slabDrawW / 2}
              y1={slabTopY - 16}
              x2={cx + slabDrawW / 2}
              y2={slabTopY - 8}
              stroke="#64748b"
              strokeWidth={1}
            />
            <text
              x={cx}
              y={slabTopY - 18}
              textAnchor="middle"
              className="fill-slate-700 text-[10px] font-mono"
            >
              b_eff = {fmt(effectiveWidth, 0)} mm
            </text>

            {/* Dimensi Tinggi Sisi Kiri */}
            <line
              x1={cx - slabDrawW / 2 - 14}
              y1={slabTopY}
              x2={cx - slabDrawW / 2 - 14}
              y2={csBottomY}
              stroke="#64748b"
              strokeWidth={1}
            />
            <line
              x1={cx - slabDrawW / 2 - 18}
              y1={slabTopY}
              x2={cx - slabDrawW / 2 - 10}
              y2={slabTopY}
              stroke="#64748b"
              strokeWidth={1}
            />
            <line
              x1={cx - slabDrawW / 2 - 18}
              y1={csBottomY}
              x2={cx - slabDrawW / 2 - 10}
              y2={csBottomY}
              stroke="#64748b"
              strokeWidth={1}
            />
            <text
              x={cx - slabDrawW / 2 - 20}
              y={(slabTopY + csBottomY) / 2}
              textAnchor="middle"
              transform={`rotate(-90 ${cx - slabDrawW / 2 - 20} ${(slabTopY + csBottomY) / 2})`}
              className="fill-slate-700 text-[10px] font-mono"
            >
              H_tot = {totalRealH} mm
            </text>

            {/* Label Bawah */}
            <text
              x={cx}
              y={csBottomY + 18}
              textAnchor="middle"
              className="fill-slate-800 text-[10px] font-mono"
            >
              bf={profile.bf} · h={profile.h} · tw={profile.tw} · tf={profile.tf} mm
            </text>
            <text
              x={cx}
              y={csBottomY + 34}
              textAnchor="middle"
              className="fill-amber-700 text-[10px] font-mono"
            >
              {rows} baris Stud Ø{data.studDiameter}×{data.studHeight} mm (ts={inputs.slabThickness}, hh={inputs.haunchThickness} mm)
            </text>
          </svg>
        </div>

        {/* Kanan: Skema Arah Memanjang (Longitudinal View) */}
        <div className="xl:col-span-7 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-800">
              B. Potongan Memanjang (Longitudinal View)
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              {useOptimizedPattern
                ? `Zona 1: s₁=${data.optimization.spacingZone1} mm · Zona 2: s₂=${data.optimization.spacingZone2} mm`
                : `Spasi Seragam: s=${data.studSpacing} mm`}
            </span>
          </div>

          <svg
            data-export-svg={
              data.elementName === 'Stringer' ? 'lg-stringer' : 'lg-crossGirder'
            }
            viewBox={`0 0 ${lgW} ${lgH}`}
            className="w-full h-auto"
            role="img"
            aria-label={`Skema penampang memanjang komposit ${data.elementName}`}
          >
            {/* Pelat Beton Memanjang */}
            <rect
              x={lgPadL}
              y={lgSlabTopY}
              width={lgBeamW}
              height={lgSlabH}
              fill="#f1f5f9"
              stroke="#475569"
              strokeWidth={1.3}
            />

            {/* Haunch Memanjang */}
            <rect
              x={lgPadL}
              y={lgHaunchTopY}
              width={lgBeamW}
              height={lgHaunchH}
              fill="#e2e8f0"
              stroke="#475569"
              strokeWidth={1}
            />

            {/* Badan Welded Beam */}
            <rect
              x={lgPadL}
              y={lgSteelTopY}
              width={lgBeamW}
              height={lgSteelH}
              fill="#f8fafc"
              stroke="#334155"
              strokeWidth={1.3}
            />
            {/* Sayap Atas */}
            <rect
              x={lgPadL}
              y={lgSteelTopY}
              width={lgBeamW}
              height={lgFlangeT}
              fill="#334155"
            />
            {/* Sayap Bawah */}
            <rect
              x={lgPadL}
              y={lgBottomY - lgFlangeT}
              width={lgBeamW}
              height={lgFlangeT}
              fill="#334155"
            />

            {/* Garis Zona 0.25L, 0.50L, 0.75L */}
            {[0.25, 0.5, 0.75].map((r) => {
              const gx = lgPadL + r * lgBeamW;
              return (
                <g key={r}>
                  <line
                    x1={gx}
                    y1={lgSlabTopY - 12}
                    x2={gx}
                    y2={lgBottomY + 12}
                    stroke={r === 0.5 ? '#1d4ed8' : '#cbd5e1'}
                    strokeWidth={r === 0.5 ? 1.2 : 1}
                    strokeDasharray="4 3"
                  />
                  <text
                    x={gx}
                    y={lgSlabTopY - 16}
                    textAnchor="middle"
                    className={`text-[9.5px] font-mono ${
                      r === 0.5 ? 'fill-blue-700 font-semibold' : 'fill-slate-500'
                    }`}
                  >
                    {r}L ({fmt(r * data.span, 2)} m)
                  </text>
                </g>
              );
            })}

            {/* Arsir Zona 1 (Jika Mode Optimasi) */}
            {useOptimizedPattern && (
              <>
                <rect
                  x={lgPadL}
                  y={lgSlabTopY}
                  width={0.25 * lgBeamW}
                  height={lgSlabH}
                  fill="#dbeafe"
                  fillOpacity={0.35}
                />
                <rect
                  x={lgPadL + 0.75 * lgBeamW}
                  y={lgSlabTopY}
                  width={0.25 * lgBeamW}
                  height={lgSlabH}
                  fill="#dbeafe"
                  fillOpacity={0.35}
                />
              </>
            )}

            {/* Deretan Shear Connectors sepanjang bentang */}
            {visualStudRatios.map((r, i) => {
              const sx = lgPadL + r * lgBeamW;
              return (
                <g key={i}>
                  <line
                    x1={sx}
                    y1={lgSteelTopY}
                    x2={sx}
                    y2={lgSteelTopY - lgStudH}
                    stroke="#b45309"
                    strokeWidth={2}
                  />
                  <line
                    x1={sx - 3}
                    y1={lgSteelTopY - lgStudH}
                    x2={sx + 3}
                    y2={lgSteelTopY - lgStudH}
                    stroke="#b45309"
                    strokeWidth={1.8}
                  />
                </g>
              );
            })}

            {/* Tumpuan Kiri (Sendi) & Kanan (Rol) */}
            <polygon
              points={`${lgPadL},${lgBottomY} ${lgPadL - 10},${lgBottomY + 16} ${lgPadL + 10},${lgBottomY + 16}`}
              fill="#64748b"
            />
            <polygon
              points={`${lgPadL + lgBeamW},${lgBottomY} ${lgPadL + lgBeamW - 10},${lgBottomY + 14} ${lgPadL + lgBeamW + 10},${lgBottomY + 14}`}
              fill="#64748b"
            />
            <line
              x1={lgPadL + lgBeamW - 12}
              y1={lgBottomY + 17}
              x2={lgPadL + lgBeamW + 12}
              y2={lgBottomY + 17}
              stroke="#64748b"
              strokeWidth={1.8}
            />

            {/* Dimensi Bentang L */}
            <line
              x1={lgPadL}
              y1={lgBottomY + 34}
              x2={lgPadL + lgBeamW}
              y2={lgBottomY + 34}
              stroke="#475569"
              strokeWidth={1.1}
            />
            <line
              x1={lgPadL}
              y1={lgBottomY + 28}
              x2={lgPadL}
              y2={lgBottomY + 40}
              stroke="#475569"
              strokeWidth={1.1}
            />
            <line
              x1={lgPadL + lgBeamW}
              y1={lgBottomY + 28}
              x2={lgPadL + lgBeamW}
              y2={lgBottomY + 40}
              stroke="#475569"
              strokeWidth={1.1}
            />
            <text
              x={lgW / 2}
              y={lgBottomY + 50}
              textAnchor="middle"
              className="fill-slate-800 text-[10.5px] font-mono font-semibold"
            >
              Bentang L = {fmt(data.span, 2)} m · {rows} stud/baris ·{' '}
              {useOptimizedPattern
                ? `Zona Tumpuan s₁=${data.optimization.spacingZone1} mm, Tengah s₂=${data.optimization.spacingZone2} mm`
                : `Spasi seragam s = ${data.studSpacing} mm`}
            </text>

            {/* Dimensi Tebal Slab & Tinggi Baja di sisi kiri */}
            <text
              x={lgPadL - 8}
              y={lgSlabTopY + lgSlabH / 2 + 3}
              textAnchor="end"
              className="fill-slate-600 text-[9px] font-mono"
            >
              ts={inputs.slabThickness}
            </text>
            <text
              x={lgPadL - 8}
              y={lgSteelTopY + lgSteelH / 2 + 3}
              textAnchor="end"
              className="fill-slate-700 text-[9px] font-mono"
            >
              h={profile.h}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
};

export const CompositeSchematics: React.FC<CompositeSchematicsProps> = ({
  inputs,
  analysis,
}) => {
  const [useOptimizedPattern, setUseOptimizedPattern] = useState(false);

  return (
    <section id="skema-penampang" className="space-y-6 scroll-mt-20">
      <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            04. Skema Penampang Komposit Arah Memanjang & Melintang
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Visualisasi teknis potongan melintang (lebar efektif, posisi sumbu netral, baris stud) dan tampak memanjang (distribusi konektor sepanjang bentang Stringer & Cross Girder).
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg self-start sm:self-auto no-print">
          <button
            type="button"
            onClick={() => setUseOptimizedPattern(false)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !useOptimizedPattern
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pola Spasi Seragam
          </button>
          <button
            type="button"
            onClick={() => setUseOptimizedPattern(true)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              useOptimizedPattern
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pola Optimasi 2-Zona
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <ElementSchematicPair
          inputs={inputs}
          data={analysis.stringer}
          useOptimizedPattern={useOptimizedPattern}
        />
        <ElementSchematicPair
          inputs={inputs}
          data={analysis.crossGirder}
          useOptimizedPattern={useOptimizedPattern}
        />
      </div>
    </section>
  );
};
