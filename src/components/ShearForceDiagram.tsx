import React, { useState } from 'react';
import {
  BridgeAnalysisResult,
  ConnectorEfficiencyResult,
} from '../types/bridge';

interface ShearForceDiagramProps {
  analysis: BridgeAnalysisResult;
}

type ElementFilter = 'stringer' | 'crossGirder' | 'both';

const fmt = (val: number, decimals = 1) =>
  val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

interface SingleDiagramProps {
  data: ConnectorEfficiencyResult;
  showEnvelope: boolean;
  showSigned: boolean;
  showShearFlow: boolean;
}

const SingleShearChart: React.FC<SingleDiagramProps> = ({
  data,
  showEnvelope,
  showSigned,
  showShearFlow,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const height = 310;
  const padL = 62;
  const padR = 62;
  const padT = 28;
  const padB = 42;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const points = data.diagramPoints;
  const maxShear = Math.max(
    10,
    ...points.map((p) => Math.max(Math.abs(p.vUpper), Math.abs(p.vSigned)))
  );
  const yMax = Math.ceil((maxShear * 1.15) / 50) * 50;
  const yMin = -yMax;
  const maxFlow = Math.max(10, Math.ceil((data.maxShearFlow * 1.15) / 50) * 50);

  const xScale = (xRatio: number) => padL + xRatio * plotW;
  const yScaleShear = (v: number) =>
    padT + ((yMax - v) / (yMax - yMin)) * plotH;
  const yScaleFlow = (q: number) =>
    padT + plotH / 2 - (q / maxFlow) * (plotH / 2);

  const buildPath = (coords: { x: number; y: number }[]) =>
    coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

  const signedPath = buildPath(
    points.map((p) => ({ x: xScale(p.xRatio), y: yScaleShear(p.vSigned) }))
  );

  const envUpperPath = buildPath(
    points.map((p) => ({ x: xScale(p.xRatio), y: yScaleShear(p.vUpper) }))
  );

  const envLowerPath = buildPath(
    points.map((p) => ({ x: xScale(p.xRatio), y: yScaleShear(p.vLower) }))
  );

  const envAreaPath = `${envUpperPath} L ${xScale(1).toFixed(1)} ${yScaleShear(0).toFixed(1)} L ${xScale(0).toFixed(1)} ${yScaleShear(0).toFixed(1)} Z`;

  const flowPath = buildPath(
    points.map((p) => ({ x: xScale(p.xRatio), y: yScaleFlow(p.shearFlow) }))
  );

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[0];

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * width;
    const ratio = Math.min(1, Math.max(0, (svgX - padL) / plotW));
    const idx = Math.round(ratio * (points.length - 1));
    setHoverIdx(idx);
  };

  const yTicks = [yMax, yMax / 2, 0, -yMax / 2, -yMax];
  const xTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {data.elementLabel}
          </h3>
          <p className="text-xs text-slate-500 font-mono">
            Bentang {fmt(data.span, 2)} m · {data.section.profile.label} · V_u,maks = {fmt(data.forces.vuMax, 1)} kN
          </p>
        </div>
        <div className="text-xs font-mono text-slate-600 tabular-nums">
          q_maks = <span className="font-semibold text-amber-700">{fmt(data.maxShearFlow, 1)} kN/m</span>
        </div>
      </div>

      <div className="p-3 sm:p-4">
        <svg
          data-export-svg={
            data.elementName === 'Stringer' ? 'sfd-stringer' : 'sfd-crossGirder'
          }
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          role="img"
          aria-label={`Diagram Gaya Geser ${data.elementName}`}
        >
          {yTicks.map((tick) => {
            const y = yScaleShear(tick);
            const isZero = tick === 0;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke={isZero ? '#64748b' : '#e2e8f0'}
                  strokeWidth={isZero ? 1.25 : 1}
                  strokeDasharray={isZero ? undefined : '3 3'}
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {tick > 0 ? `+${tick.toFixed(0)}` : tick.toFixed(0)}
                </text>
              </g>
            );
          })}

          {xTicks.map((r) => {
            const x = xScale(r);
            return (
              <g key={r}>
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={height - padB}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <text
                  x={x}
                  y={height - padB + 16}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {(r * data.span).toFixed(2)} m
                </text>
              </g>
            );
          })}

          <text
            x={14}
            y={padT + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${padT + plotH / 2})`}
            className="fill-slate-600 text-[10px] font-medium"
          >
            Gaya Geser V (kN)
          </text>

          {showShearFlow && (
            <>
              <text
                x={width - 14}
                y={padT + plotH / 2}
                textAnchor="middle"
                transform={`rotate(90 ${width - 14} ${padT + plotH / 2})`}
                className="fill-amber-700 text-[10px] font-medium"
              >
                Aliran Geser q (kN/m)
              </text>
              <text
                x={width - padR + 8}
                y={padT + 4}
                textAnchor="start"
                className="fill-amber-700 text-[10px] font-mono tabular-nums"
              >
                {maxFlow}
              </text>
              <text
                x={width - padR + 8}
                y={padT + plotH / 4 + 4}
                textAnchor="start"
                className="fill-amber-700 text-[10px] font-mono tabular-nums"
              >
                {(maxFlow / 2).toFixed(0)}
              </text>
            </>
          )}

          {showEnvelope && (
            <>
              <path d={envAreaPath} fill="#1d4ed8" fillOpacity={0.08} />
              <path d={envUpperPath} fill="none" stroke="#1d4ed8" strokeWidth={2.2} />
              <path
                d={envLowerPath}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth={1.3}
                strokeDasharray="4 3"
                strokeOpacity={0.6}
              />
            </>
          )}

          {showSigned && (
            <path
              d={signedPath}
              fill="none"
              stroke="#0f766e"
              strokeWidth={1.6}
              strokeDasharray="5 3"
            />
          )}

          {showShearFlow && (
            <path d={flowPath} fill="none" stroke="#d97706" strokeWidth={2} />
          )}

          {activePoint && (
            <g>
              <line
                x1={xScale(activePoint.xRatio)}
                y1={padT}
                x2={xScale(activePoint.xRatio)}
                y2={height - padB}
                stroke="#0f172a"
                strokeWidth={1}
                strokeDasharray="2 2"
              />
              {showEnvelope && (
                <circle
                  cx={xScale(activePoint.xRatio)}
                  cy={yScaleShear(activePoint.vUpper)}
                  r={4}
                  fill="#1d4ed8"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              )}
              {showShearFlow && (
                <circle
                  cx={xScale(activePoint.xRatio)}
                  cy={yScaleFlow(activePoint.shearFlow)}
                  r={4}
                  fill="#d97706"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              )}
              {showSigned && (
                <circle
                  cx={xScale(activePoint.xRatio)}
                  cy={yScaleShear(activePoint.vSigned)}
                  r={3.2}
                  fill="#0f766e"
                  stroke="#ffffff"
                  strokeWidth={1.2}
                />
              )}
            </g>
          )}

          <rect
            x={padL}
            y={padT}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={1}
          />
        </svg>

        <div className="mt-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-md grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono tabular-nums">
          <div>
            <span className="text-slate-500 block text-[11px]">Posisi x</span>
            <span className="font-semibold text-slate-900">
              {fmt(activePoint.x, 2)} m ({(activePoint.xRatio * 100).toFixed(0)}%)
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[11px]">V_u Envelope</span>
            <span className="font-semibold text-blue-700">
              {fmt(activePoint.vUpper, 1)} kN
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[11px]">V_u Linear</span>
            <span className="font-semibold text-teal-700">
              {activePoint.vSigned >= 0 ? '+' : ''}
              {fmt(activePoint.vSigned, 1)} kN
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[11px]">Aliran Geser q</span>
            <span className="font-semibold text-amber-700">
              {fmt(activePoint.shearFlow, 1)} kN/m
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[11px]">Kebutuhan Elastis</span>
            <span className="font-semibold text-slate-900">
              {fmt(activePoint.requiredStudPerMeter, 1)} bh/m
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ShearForceDiagram: React.FC<ShearForceDiagramProps> = ({
  analysis,
}) => {
  const [viewMode, setViewMode] = useState<ElementFilter>('both');
  const [showEnvelope, setShowEnvelope] = useState(true);
  const [showSigned, setShowSigned] = useState(true);
  const [showShearFlow, setShowShearFlow] = useState(true);

  return (
    <section id="diagram-geser" className="space-y-6 scroll-mt-20">
      <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            02. Diagram Gaya Geser (SFD) & Aliran Geser Horizontal
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Arahkan kursor pada grafik untuk membaca gaya geser envelope dari tumpuan ke tengah bentang serta aliran geser antarmuka pelat-baja q(x) = V_u·Q/I_tr.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg self-start sm:self-auto no-print">
          <button
            type="button"
            onClick={() => setViewMode('both')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'both'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Keduanya
          </button>
          <button
            type="button"
            onClick={() => setViewMode('stringer')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'stringer'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Stringer
          </button>
          <button
            type="button"
            onClick={() => setViewMode('crossGirder')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'crossGirder'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cross Girder
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-xs">
        <span className="font-semibold text-slate-700 mr-1">Lapis Kurva:</span>
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showEnvelope}
            onChange={(e) => setShowEnvelope(e.target.checked)}
            className="accent-blue-700"
          />
          <span className="inline-block w-4 h-0.5 bg-blue-700" />
          <span className="text-slate-800">Envelope Geser (V_u,maks → V_u,tengah)</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showSigned}
            onChange={(e) => setShowSigned(e.target.checked)}
            className="accent-teal-700"
          />
          <span className="inline-block w-4 h-0.5 border-t-2 border-dashed border-teal-700" />
          <span className="text-slate-800">Bidang Geser Antisimetris (±V_u)</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showShearFlow}
            onChange={(e) => setShowShearFlow(e.target.checked)}
            className="accent-amber-600"
          />
          <span className="inline-block w-4 h-0.5 bg-amber-600" />
          <span className="text-slate-800">Aliran Geser q(x) (kN/m)</span>
        </label>
      </div>

      <div
        className={`grid gap-6 ${
          viewMode === 'both' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {(viewMode === 'both' || viewMode === 'stringer') && (
          <SingleShearChart
            data={analysis.stringer}
            showEnvelope={showEnvelope}
            showSigned={showSigned}
            showShearFlow={showShearFlow}
          />
        )}
        {(viewMode === 'both' || viewMode === 'crossGirder') && (
          <SingleShearChart
            data={analysis.crossGirder}
            showEnvelope={showEnvelope}
            showSigned={showSigned}
            showShearFlow={showShearFlow}
          />
        )}
      </div>
    </section>
  );
};
