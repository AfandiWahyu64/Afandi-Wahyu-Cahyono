import React from 'react';
import { Check, AlertTriangle, XCircle } from 'lucide-react';
import {
  BridgeAnalysisResult,
  BridgeInputs,
  ConnectorEfficiencyResult,
} from '../types/bridge';

interface EfficiencyAnalysisProps {
  inputs: BridgeInputs;
  analysis: BridgeAnalysisResult;
}

const fmt = (val: number, decimals = 2) =>
  val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

const StatusIndicator: React.FC<{
  status: ConnectorEfficiencyResult['statusComposite'];
}> = ({ status }) => {
  if (status === 'FULL KOMPOSIT') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
        <Check className="w-3.5 h-3.5" aria-hidden="true" />
        <span>FULL KOMPOSIT</span>
      </span>
    );
  }
  if (status === 'PARSIAL KOMPOSIT') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>PARSIAL KOMPOSIT</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
      <span>TIDAK MEMENUHI</span>
    </span>
  );
};

const EfficiencyCard: React.FC<{
  data: ConnectorEfficiencyResult;
  inputs: BridgeInputs;
}> = ({ data, inputs }) => {
  const barWidth = Math.min(100, Math.max(0, data.compositeDegreePct));
  const barColor =
    data.statusComposite === 'FULL KOMPOSIT'
      ? 'bg-emerald-600'
      : data.statusComposite === 'PARSIAL KOMPOSIT'
        ? 'bg-amber-500'
        : 'bg-rose-600';

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
      <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {data.elementLabel}
          </h3>
          <p className="text-xs text-slate-500 font-mono">
            {data.studRows} baris Ø{data.studDiameter}×{data.studHeight} mm @ {data.studSpacing} mm (fu = {data.studFu} MPa)
          </p>
        </div>
        <StatusIndicator status={data.statusComposite} />
      </div>

      <div className="p-5 space-y-5">
        {/* Progress Bar Derajat Komposit */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-xs font-medium text-slate-600">
              Derajat Aksi Komposit (η_komposit = ΣφQ_n / V_h)
            </span>
            <span className="text-lg font-mono font-bold tabular-nums text-slate-900">
              {fmt(data.compositeDegreePct, 1)}%
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden border border-slate-200">
            <div
              className={`h-full transition-all duration-200 ${barColor}`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mt-1.5 tabular-nums">
            <span>
              Kapasitas terpasang: {fmt(data.capacityProvidedHalf, 1)} kN
            </span>
            <span>Kebutuhan V_h: {fmt(data.vhPlastic, 1)} kN</span>
          </div>
        </div>

        {/* Matriks Metrik Efisiensi */}
        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
          <div>
            <span className="block text-xs text-slate-500">
              Kebutuhan Minimum (N_req)
            </span>
            <span className="text-base font-mono font-semibold tabular-nums text-slate-900">
              {data.nReqHalfSpan} bh{' '}
              <span className="text-xs font-normal text-slate-500">
                / ½ bentang
              </span>
            </span>
            <span className="block text-[11px] font-mono text-slate-500 tabular-nums">
              Total: {data.nReqFullSpan} bh per bentang
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">
              Terpasang Rencana (N_prov)
            </span>
            <span className="text-base font-mono font-semibold tabular-nums text-blue-700">
              {data.nProvHalfSpan} bh{' '}
              <span className="text-xs font-normal text-slate-500">
                / ½ bentang
              </span>
            </span>
            <span className="block text-[11px] font-mono text-slate-500 tabular-nums">
              Total: {data.nProvFullSpan} bh per bentang
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">
              Efisiensi Pemanfaatan (η_pakai)
            </span>
            <span className="text-base font-mono font-semibold tabular-nums text-slate-900">
              {fmt(data.utilizationRatioPct, 1)}%
            </span>
            <span className="block text-[11px] text-slate-500">
              Rasio DCR (V_h / Kapasitas)
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">
              Kontrol Fatik Stud (Z_r)
            </span>
            <span
              className={`text-base font-mono font-semibold tabular-nums ${
                data.fatigueCheckOk ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {fmt(data.fatigueRatioPct, 1)}%
            </span>
            <span className="block text-[11px] font-mono text-slate-500">
              {data.fatigueCheckOk ? '✓ Aman terhadap fatik' : '✖ Melebihi batas fatik'}
            </span>
          </div>
        </div>

        {/* Kontrol Spasi & Batas Spasi Fatik */}
        <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-600">
              Kontrol Spasi ({fmt(data.sMin, 0)} ≤ s ≤ {fmt(data.sMax, 0)} mm)
            </span>
            <span
              className={`font-mono font-semibold ${
                data.spacingCheckOk ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {data.spacingCheckOk ? '✓ MEMENUHI' : `✖ ${data.spacingNote}`}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-500">
              Batas Spasi Fatik (s_fatik,maks = {fmt(data.sFatigueMax, 0)} mm) · Spasi Optimal ={' '}
              <span className="font-mono font-semibold text-blue-700">
                {data.optimalUniformSpacing} mm
              </span>
            </span>
            <span className="font-mono text-slate-600">
              Penentu: {data.governingConstraint}
            </span>
          </div>
          {data.isFatigueBelowSMin && (
            <div className="text-[11px] font-medium text-rose-700">
              ▲ Perhatian: Batas fatik ({fmt(data.sFatigueMax, 0)} mm) &lt; s_min ({fmt(data.sMin, 0)} mm). Tambahkan baris stud atau perbesar diameter studbolt.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const EfficiencyAnalysis: React.FC<EfficiencyAnalysisProps> = ({
  inputs,
  analysis,
}) => {
  const { stringer, crossGirder } = analysis;

  return (
    <section id="efisiensi-konektor" className="space-y-8 scroll-mt-20">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-semibold text-slate-900">
          03. Analisa Kapasitas & Perhitungan Efisiensi Shear Connector
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Evaluasi kekuatan nominal konektor tunggal (Q_n), perbandingan metode plastis penuh vs integrasi aliran geser elastis, pemeriksaan spasi dan fatik, serta efisiensi pola distribusi stud.
        </p>
      </div>

      {/* Rumus & Kapasitas 1 Buah Shear Connector (Terpisah per Elemen) */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 print-break-inside-avoid">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          A. Kapasitas Geser Rencana 1 Buah Studbolt (SNI 1729:2020 / AASHTO LRFD 6.10.10.4.3)
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 border-t border-slate-100 pt-4">
          {[stringer, crossGirder].map((item) => (
            <div key={item.elementName} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  {item.elementLabel}
                </span>
                <span className="text-xs font-mono text-slate-500">
                  Ø{item.studDiameter}×{item.studHeight} mm · fu = {item.studFu} MPa
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    Luas A_sc
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(item.studArea, 1)} mm²
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    Q_n Beton
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(item.qnConcrete, 1)} kN
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    Q_n Baja
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(item.qnSteel, 1)} kN
                  </span>
                </div>
                <div className="bg-blue-50/70 border border-blue-200 rounded-md px-2.5 py-1.5">
                  <span className="text-[11px] text-blue-800 block font-medium">
                    Q_r (SNI R_p=0,75 &amp; φ=0,85)
                  </span>
                  <span className="text-base font-mono font-bold tabular-nums text-blue-900">
                    {fmt(item.qrFactored, 2)} kN
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ringkasan Efisiensi Stringer & Cross Girder Berdampingan */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <EfficiencyCard data={stringer} inputs={inputs} />
        <EfficiencyCard data={crossGirder} inputs={inputs} />
      </div>

      {/* Tabel Rekapitulasi Perbandingan Perhitungan & Efisiensi */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Tabel 4. Rekapitulasi Perhitungan & Efisiensi Shear Connector (Stringer vs Cross Girder)
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            Basis ½ Bentang & Bentang Penuh
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Item Analisa & Rumus</th>
                <th className="py-2.5 px-4 text-right">Stringer</th>
                <th className="py-2.5 px-4 text-right">Cross Girder</th>
                <th className="py-2.5 px-4">Satuan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Gaya Geser Horizontal Plastis Penuh — V_h = min(C_c, T_s)
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(stringer.vhPlastic, 1)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(crossGirder.vhPlastic, 1)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Aliran Geser Horizontal Maksimum — q_maks = V_u·Q_slab / I_tr
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.maxShearFlow, 1)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.maxShearFlow, 1)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN/m</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Geser Horizontal Elastis Terintegrasi — ∫₀^(L/2) q(x) dx
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.vhElasticIntegrated, 1)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.vhElasticIntegrated, 1)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Jumlah Stud Minimum Diperlukan (½ Bentang / Total Bentang)
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {stringer.nReqHalfSpan} / {stringer.nReqFullSpan}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {crossGirder.nReqHalfSpan} / {crossGirder.nReqFullSpan}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">buah</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Jumlah Stud Terpasang (½ Bentang / Total Bentang)
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-700">
                  {stringer.nProvHalfSpan} / {stringer.nProvFullSpan}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-700">
                  {crossGirder.nProvHalfSpan} / {crossGirder.nProvFullSpan}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">buah</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Kapasitas Geser Terpasang — Σ(φ_sc · Q_n) per ½ Bentang
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.capacityProvidedHalf, 1)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.capacityProvidedHalf, 1)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN</td>
              </tr>
              <tr className="bg-slate-50/70 font-semibold">
                <td className="py-2.5 px-4 text-slate-900">
                  Derajat Aksi Komposit — η_komposit = (ΣφQ_n / V_h) × 100%
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.compositeDegreePct, 1)}%
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.compositeDegreePct, 1)}%
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">%</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Efisiensi Pemanfaatan Material Konektor — η_pakai = (V_h / ΣφQ_n) × 100%
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.utilizationRatioPct, 1)}%
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.utilizationRatioPct, 1)}%
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">%</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Kapasitas Rencana 1 Studbolt — Q_r = min(0,85·Q_n,c ; 0,75·Q_n,s) SNI Konservatif
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(stringer.qrFactored, 2)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(crossGirder.qrFactored, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN/bh</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Ketahanan Fatik 1 Studbolt — Z_r ({fmt(stringer.fatigueAlpha, 2)} · d_sc²)
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.zrSingleStud, 2)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.zrSingleStud, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN/bh</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Rasio Tegangan Fatik vs Ketahanan Fatik (Δq_f / (n·Z_r/s))
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.fatigueRatioPct, 1)}%
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.fatigueRatioPct, 1)}%
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">%</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Batas Spasi Maksimum akibat Fatik — s_fatik,maks = (n·Z_r / Δq_f)
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.sFatigueMax, 0)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.sFatigueMax, 0)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">mm</td>
              </tr>
              <tr className="bg-blue-50/40 font-semibold">
                <td className="py-2.5 px-4 text-slate-900">
                  Spasi Optimal Rekomendasi (Kekuatan + Fatik + Batas Spasi)
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-blue-800">
                  {stringer.optimalUniformSpacing} ({stringer.governingConstraint})
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-blue-800">
                  {crossGirder.optimalUniformSpacing} ({crossGirder.governingConstraint})
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-blue-700">mm</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabel 5: Optimasi Pola Spasi 2-Zona */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Tabel 5. Optimasi Distribusi Shear Connector 2-Zona (Kekuatan & Stress Fatik)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Spasi Zona 1 (0–0,25L) dan Zona 2 (0,25L–0,5L) dibatasi oleh kurva aliran geser plastis serta batas tegangan fatik (Δq_f ≤ n·Z_r/s) pada masing-masing zona.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Elemen Gelagar</th>
                <th className="py-2.5 px-4 text-right">Spasi Z1 (0–0,25L)</th>
                <th className="py-2.5 px-4 text-right">Spasi Z2 (0,25–0,5L)</th>
                <th className="py-2.5 px-4 text-right">Pola Seragam</th>
                <th className="py-2.5 px-4 text-right">Pola 2-Zona</th>
                <th className="py-2.5 px-4 text-right">Hemat Stud</th>
                <th className="py-2.5 px-4 text-right">Efisiensi (η_pakai)</th>
                <th className="py-2.5 px-4 text-right">Cek Fatik Z1 / Z2</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 font-medium text-slate-900">
                  Stringer (L = {fmt(stringer.span, 2)} m)
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {stringer.optimization.spacingZone1} mm
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {stringer.optimization.spacingZone2} mm
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                  {stringer.optimization.studsUniformFullSpan} bh
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-700">
                  {stringer.optimization.studsOptimizedFullSpan} bh
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                  -{fmt(stringer.optimization.materialSavingsPct, 1)}%
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.optimization.optimizedUtilizationPct, 1)}%
                </td>
                <td
                  className={`py-2.5 px-4 text-right font-mono tabular-nums text-xs font-semibold ${
                    stringer.optimization.zone2FatigueOk ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {fmt(stringer.optimization.fatigueRatioZ1Pct, 0)}% / {fmt(stringer.optimization.fatigueRatioZ2Pct, 0)}%{' '}
                  {stringer.optimization.zone2FatigueOk ? '✓' : '✖'}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 font-medium text-slate-900">
                  Cross Girder (L = {fmt(crossGirder.span, 2)} m)
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {crossGirder.optimization.spacingZone1} mm
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {crossGirder.optimization.spacingZone2} mm
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                  {crossGirder.optimization.studsUniformFullSpan} bh
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-700">
                  {crossGirder.optimization.studsOptimizedFullSpan} bh
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                  -{fmt(crossGirder.optimization.materialSavingsPct, 1)}%
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.optimization.optimizedUtilizationPct, 1)}%
                </td>
                <td
                  className={`py-2.5 px-4 text-right font-mono tabular-nums text-xs font-semibold ${
                    crossGirder.optimization.zone2FatigueOk ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {fmt(crossGirder.optimization.fatigueRatioZ1Pct, 0)}% / {fmt(crossGirder.optimization.fatigueRatioZ2Pct, 0)}%{' '}
                  {crossGirder.optimization.zone2FatigueOk ? '✓' : '✖'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabel 6 & Kesimpulan Kelayakan FHWA / AASHTO LRFD 6.10.10 */}
      <div
        id="kesimpulan-kelayakan"
        className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20 print-break-inside-avoid"
      >
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Tabel 6. Evaluasi Syarat FHWA / AASHTO LRFD 6.10.10 & Kesimpulan Kelayakan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pemeriksaan 7 persyaratan kekuatan plastis, ketahanan fatik ({inputs.fatigueMode === 'infinite' ? 'Fatigue I' : `Fatigue II, N = ${inputs.fatigueCycles.toLocaleString('id-ID')}`}), batas spasi memanjang, serta detailing geometri pelat dan sayap.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-700 shrink-0 tabular-nums">
            {stringer.passedCount + crossGirder.passedCount} /{' '}
            {stringer.totalCriteriaCount + crossGirder.totalCriteriaCount} Terpenuhi
          </span>
        </div>

        {/* Banner Kesimpulan Akhir */}
        <div
          className={`px-5 py-4 border-b ${
            analysis.overallPassed
              ? 'bg-emerald-50/70 border-emerald-200'
              : 'bg-rose-50/70 border-rose-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {analysis.overallPassed ? (
              <Check className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1 text-sm">
              <p
                className={`font-semibold ${
                  analysis.overallPassed ? 'text-emerald-900' : 'text-rose-900'
                }`}
              >
                {analysis.overallPassed
                  ? 'KESIMPULAN: SELURUH SYARAT FHWA / AASHTO LRFD 6.10.10 TERPENUHI'
                  : 'KESIMPULAN: SYARAT FHWA / AASHTO LRFD 6.10.10 BELUM TERPENUHI SEPENUHNYA'}
              </p>
              {analysis.overallPassed ? (
                <p className="text-xs text-emerald-800">
                  Konfigurasi shear connector pada Stringer ({stringer.passedCount}/{stringer.totalCriteriaCount} syarat) dan Cross Girder ({crossGirder.passedCount}/{crossGirder.totalCriteriaCount} syarat) telah memenuhi seluruh kriteria kekuatan komposit penuh, ketahanan fatik, batas spasi 6d–600 mm, dan detailing geometri.
                </p>
              ) : (
                <div className="text-xs text-rose-800 space-y-1">
                  <p>
                    Status saat ini: Stringer memenuhi{' '}
                    <span className="font-mono font-semibold">
                      {stringer.passedCount}/{stringer.totalCriteriaCount}
                    </span>{' '}
                    syarat, sedangkan Cross Girder memenuhi{' '}
                    <span className="font-mono font-semibold">
                      {crossGirder.passedCount}/{crossGirder.totalCriteriaCount}
                    </span>{' '}
                    syarat. Parameter yang belum memenuhi:
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 font-medium">
                    {[stringer, crossGirder].flatMap((el) =>
                      el.criteria
                        .filter((c) => !c.passed)
                        .map((c) => (
                          <li key={`${el.elementName}-${c.id}`}>
                            {el.elementName} — {c.label} ({c.reference}): aktual{' '}
                            <span className="font-mono">{c.actual}</span>, syarat{' '}
                            <span className="font-mono">{c.requirement}</span>
                          </li>
                        ))
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tabel 7 Kriteria Stringer & Cross Girder */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Kriteria & Pasal Rujukan</th>
                <th className="py-2.5 px-4">Stringer (Syarat vs Aktual)</th>
                <th className="py-2.5 px-4 text-center">Status Stringer</th>
                <th className="py-2.5 px-4">Cross Girder (Syarat vs Aktual)</th>
                <th className="py-2.5 px-4 text-center">Status Cross Girder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {stringer.criteria.map((sCrit, idx) => {
                const cgCrit = crossGirder.criteria[idx];
                return (
                  <tr key={sCrit.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4">
                      <span className="block font-medium text-slate-900">
                        {sCrit.label}
                      </span>
                      <span className="block font-mono text-[11px] text-slate-500">
                        {sCrit.reference}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs">
                      <span className="block text-slate-900 font-semibold">
                        {sCrit.actual}
                      </span>
                      <span className="block text-slate-500">
                        Syarat: {sCrit.requirement}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                      {sCrit.passed ? (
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
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs">
                      <span className="block text-slate-900 font-semibold">
                        {cgCrit.actual}
                      </span>
                      <span className="block text-slate-500">
                        Syarat: {cgCrit.requirement}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                      {cgCrit.passed ? (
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
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
