import React from 'react';
import { STUD_GRADES } from '../data/defaults';
import { BridgeAnalysisResult, BridgeInputs } from '../types/bridge';

interface TechnicalTablesProps {
  inputs: BridgeInputs;
  analysis: BridgeAnalysisResult;
}

const fmt = (val: number, decimals = 2) =>
  val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export const TechnicalTables: React.FC<TechnicalTablesProps> = ({
  inputs,
  analysis,
}) => {
  const { stringer, crossGirder } = analysis;
  const stringerStudGrade = STUD_GRADES.find(
    (g) => g.id === inputs.stringerStudGradeId
  );
  const crossGirderStudGrade = STUD_GRADES.find(
    (g) => g.id === inputs.crossGirderStudGradeId
  );

  return (
    <section id="data-teknis" className="space-y-8 scroll-mt-20">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-semibold text-slate-900">
          01. Tabel Data Teknis & Gaya Geser Input
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Rekapitulasi dimensi profil welded beam hasil input manual, spesifikasi material beton-baja-stud, properti penampang komposit transformasi, dan gaya geser rencana pada Stringer serta Cross Girder.
        </p>
      </div>

      {/* Tabel 1: Parameter Geometri & Material */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Tabel 1. Data Teknis Geometri Struktur & Spesifikasi Material
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            Welded Beam · Komposit
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Parameter Struktur & Material</th>
                <th className="py-2.5 px-4">Notasi</th>
                <th className="py-2.5 px-4 text-right">Nilai</th>
                <th className="py-2.5 px-4">Satuan</th>
                <th className="py-2.5 px-4">Keterangan Teknis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Bentang & Jarak Antar Stringer</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">L_s / S_s</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(inputs.stringerSpan, 2)} / {fmt(inputs.stringerSpacing, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">m</td>
                <td className="py-2.5 px-4 text-xs text-slate-600">
                  Gelagar memanjang bertumpu pada Cross Girder
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Bentang & Jarak Antar Cross Girder</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">L_cg / S_cg</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(inputs.crossGirderSpan, 2)} / {fmt(inputs.crossGirderSpacing, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">m</td>
                <td className="py-2.5 px-4 text-xs text-slate-600">
                  Gelagar melintang penghubung rangka utama
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Tebal Pelat Lantai Beton & Haunch</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">t_s / h_h</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {inputs.slabThickness} / {inputs.haunchThickness}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">mm</td>
                <td className="py-2.5 px-4 text-xs text-slate-600">
                  Selimut atas stud: Stringer {Math.max(0, inputs.slabThickness + inputs.haunchThickness - inputs.stringerStudHeight)} mm · CG {Math.max(0, inputs.slabThickness + inputs.haunchThickness - inputs.crossGirderStudHeight)} mm
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Kuat Tekan & Modulus Elastisitas Beton</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">f&apos;_c / E_c</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(inputs.fc, 1)} / {fmt(analysis.ecConcrete, 0)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">MPa</td>
                <td className="py-2.5 px-4 text-xs text-slate-600">
                  E_c = 4700√f&apos;_c · Rasio modular n = {fmt(analysis.modularRatio, 2)}
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Mutu Leleh Baja Welded Beam (Stringer / CG)</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">f_y</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(inputs.stringerFy, 0)} / {fmt(inputs.crossGirderFy, 0)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">MPa</td>
                <td className="py-2.5 px-4 text-xs text-slate-600">
                  E_s = {fmt(inputs.es, 0)} MPa
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Studbolt Stringer (Grade & Dimensi)</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">f_u / d_sc × h_sc</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(inputs.stringerStudFu, 0)} MPa · Ø{inputs.stringerStudDiameter}×{inputs.stringerStudHeight}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">mm</td>
                <td className="py-2.5 px-4 text-xs text-slate-600">
                  {stringerStudGrade?.name ?? 'Kustom'} ({inputs.stringerStudRows} baris @ {inputs.stringerStudSpacing} mm)
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Studbolt Cross Girder (Grade & Dimensi)</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">f_u / d_sc × h_sc</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(inputs.crossGirderStudFu, 0)} MPa · Ø{inputs.crossGirderStudDiameter}×{inputs.crossGirderStudHeight}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">mm</td>
                <td className="py-2.5 px-4 text-xs text-slate-600">
                  {crossGirderStudGrade?.name ?? 'Kustom'} ({inputs.crossGirderStudRows} baris @ {inputs.crossGirderStudSpacing} mm)
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Kriteria Fatik Stud (AASHTO 6.10.10.2)</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">Mode / α</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {inputs.fatigueMode === 'infinite' ? 'Fatigue I' : 'Fatigue II'} · {fmt(analysis.fatigueAlpha, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">MPa</td>
                <td className="py-2.5 px-4 text-xs text-slate-600">
                  {inputs.fatigueMode === 'infinite'
                    ? 'Infinite Life (Z_r = 38,0·d_sc²)'
                    : `Finite Life (${inputs.fatigueCycles.toLocaleString('id-ID')} siklus, Z_r = α·d_sc²)`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabel 2: Properti Welded Beam & Penampang Komposit */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Tabel 2. Properti Welded Beam & Penampang Komposit Transformasi
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            Perhitungan Geometri Otomatis
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Properti Penampang</th>
                <th className="py-2.5 px-4">Simbol</th>
                <th className="py-2.5 px-4 text-right">Stringer</th>
                <th className="py-2.5 px-4 text-right">Cross Girder</th>
                <th className="py-2.5 px-4">Satuan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Label Welded Beam</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">Profil</td>
                <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-slate-900">
                  {stringer.section.profile.label}
                </td>
                <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-slate-900">
                  {crossGirder.section.profile.label}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">—</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Dimensi Pelat (h × bf × tw × tf)</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">Dimensi</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-900">
                  {stringer.section.profile.h}×{stringer.section.profile.bf}×{stringer.section.profile.tw}×{stringer.section.profile.tf}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-900">
                  {crossGirder.section.profile.h}×{crossGirder.section.profile.bf}×{crossGirder.section.profile.tw}×{crossGirder.section.profile.tf}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">mm</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Luas Penampang Baja & Berat Satuan</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">A_s / w</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.section.profile.area, 0)} ({fmt(stringer.section.profile.weightPerMeter, 1)} kg/m)
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.section.profile.area, 0)} ({fmt(crossGirder.section.profile.weightPerMeter, 1)} kg/m)
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">mm²</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Momen Inersia Profil Baja</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">I_x</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.section.profile.ix / 1e6, 2)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.section.profile.ix / 1e6, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">×10⁶ mm⁴</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">
                  Lebar Efektif Pelat Beton <span className="text-xs text-slate-500">(CG = S_cg)</span>
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">b_eff</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.section.effectiveWidth, 0)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.section.effectiveWidth, 0)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">mm</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Tinggi Sumbu Netral Komposit (dari bawah)</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">y_na</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.section.neutralAxisFromBottom, 1)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.section.neutralAxisFromBottom, 1)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">mm</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Momen Inersia Penampang Komposit</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">I_tr</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(stringer.section.momentOfInertiaComposite / 1e6, 2)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(crossGirder.section.momentOfInertiaComposite / 1e6, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">×10⁶ mm⁴</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Statis Momen Pelat Beton Transformasi</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">Q_slab</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(stringer.section.firstMomentSlab / 1e6, 2)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                  {fmt(crossGirder.section.firstMomentSlab / 1e6, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">×10⁶ mm³</td>
              </tr>
              <tr className="hover:bg-slate-50/70 bg-slate-50/50">
                <td className="py-2.5 px-4 font-medium text-slate-900">
                  Gaya Tekan Plastis Beton (0,85·f&apos;_c·b_eff·t_s)
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">C_c</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.section.plasticConcreteForce, 1)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.section.plasticConcreteForce, 1)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN</td>
              </tr>
              <tr className="hover:bg-slate-50/70 bg-slate-50/50">
                <td className="py-2.5 px-4 font-medium text-slate-900">
                  Gaya Tarik Plastis Baja (A_s·f_y)
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">T_s</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.section.plasticSteelForce, 1)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.section.plasticSteelForce, 1)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabel 3: Rekapitulasi Input Gaya Geser */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Tabel 3. Rekapitulasi Input Gaya Geser Rencana & Aliran Geser Antarmuka
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            Input Gaya Langsung
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Parameter Gaya Geser</th>
                <th className="py-2.5 px-4">Notasi</th>
                <th className="py-2.5 px-4 text-right">Stringer</th>
                <th className="py-2.5 px-4 text-right">Cross Girder</th>
                <th className="py-2.5 px-4">Satuan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Gaya Geser Ultimit Maksimum di Tumpuan</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">V_u,maks</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-800">
                  {fmt(stringer.forces.vuMax, 2)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-800">
                  {fmt(crossGirder.forces.vuMax, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Gaya Geser Ultimit di Tengah Bentang</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">V_u,tengah</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.forces.vuMid, 2)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.forces.vuMid, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4 text-slate-800">Rentang Gaya Geser Fatik (Service / Fatigue)</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">ΔV_fatik</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(stringer.forces.vFatigueRange, 2)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {fmt(crossGirder.forces.vFatigueRange, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-500">kN</td>
              </tr>
              <tr className="bg-amber-50/40 font-semibold">
                <td className="py-2.5 px-4 text-slate-900">
                  Aliran Geser Horizontal Maksimum (q_maks = V_u,maks·Q_slab / I_tr)
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-amber-800">q_maks</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-800">
                  {fmt(stringer.maxShearFlow, 2)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-800">
                  {fmt(crossGirder.maxShearFlow, 2)}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs text-amber-800">kN/m</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
