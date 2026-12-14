import React from 'react';
import { BookOpen, ExternalLink } from 'lucide-react';
import { BridgeAnalysisResult, BridgeInputs } from '../types/bridge';

interface AashtoReferencesProps {
  inputs: BridgeInputs;
  analysis: BridgeAnalysisResult;
}

const fmt = (val: number, decimals = 2) =>
  val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export interface AashtoArticleItem {
  code: string;
  category: 'Kekuatan' | 'Fatik' | 'Detailing' | 'Komposit';
  title: string;
  formula: string;
  requirement: string;
  notes: string;
  liveValue: string;
}

export function buildAashtoArticleList(
  inputs: BridgeInputs,
  analysis: BridgeAnalysisResult
): AashtoArticleItem[] {
  const { stringer, crossGirder } = analysis;
  return [
    {
      code: 'SNI 1729:2020 I8.2a & AASHTO 6.10.10.4.3',
      category: 'Kekuatan',
      title: 'Kuat Rencana 1 Buah Studbolt (Amplop Konservatif SNI + AASHTO)',
      formula: 'Q_r = min(0,85 · 0,5·A_sc·√(f\'_c·E_c) ,  0,75 · A_sc·F_u)',
      requirement: 'E_c = 4700√f\'_c (SNI 2847), R_p = 0,75 (SNI I8.2a), φ_sc = 0,85 (AASHTO)',
      notes: 'Mengadopsi batasan SNI 1729 Pasal I8.2a (Rp = 0,75) yang lebih konservatif pada stud baja sekaligus menjaga faktor beton AASHTO.',
      liveValue: `Stringer: ${fmt(stringer.qrFactored, 2)} kN/bh · CG: ${fmt(crossGirder.qrFactored, 2)} kN/bh`,
    },
    {
      code: 'AASHTO LRFD 6.10.10.4.1 & 6.10.10.4.2',
      category: 'Kekuatan',
      title: 'Gaya Geser Horizontal Plastis Total & Jumlah Stud Minimum',
      formula: 'P = min(0,85 · f\'_c · b_eff · t_s ,  A_s · f_y) ;  n = P / Q_r',
      requirement: 'Σ(φ_sc · Q_n) ≥ P pada setiap setengah bentang (titik momen nol ke maks)',
      notes: 'Mengatur jumlah minimum shear stud yang harus terpasang untuk menjamin aksi komposit penuh.',
      liveValue: `Stringer: ${stringer.nProvHalfSpan}/${stringer.nReqHalfSpan} bh (${fmt(stringer.compositeDegreePct, 1)}%) · CG: ${crossGirder.nProvHalfSpan}/${crossGirder.nReqHalfSpan} bh (${fmt(crossGirder.compositeDegreePct, 1)}%)`,
    },
    {
      code: 'AASHTO LRFD 6.10.10.2',
      category: 'Fatik',
      title: 'Ketahanan Fatik Stud & Batas Aliran Geser Fatik',
      formula: 'Z_r = α · d_sc²  ;  V_sr = (ΔV_f · Q_slab) / I_tr  ;  p ≤ (n_baris · Z_r) / V_sr',
      requirement: 'Fatigue I: α = 38 MPa (5,5 ksi) · Fatigue II: α = max(19; 238 − 29,5·log₁₀N) MPa',
      notes: 'Memastikan konektor tidak mengalami kegagalan fatik akibat rentang gaya geser berulang lalu lintas.',
      liveValue: `α = ${fmt(analysis.fatigueAlpha, 2)} MPa · S: ${fmt(stringer.fatigueRatioPct, 1)}% · CG: ${fmt(crossGirder.fatigueRatioPct, 1)}%`,
    },
    {
      code: 'AASHTO LRFD 6.10.10.1.2',
      category: 'Detailing',
      title: 'Batas Spasi Memanjang (Longitudinal Pitch)',
      formula: '6 · d_sc ≤ p ≤ 600 mm (24 in)',
      requirement: 'Spasi pusat-ke-pusat stud sepanjang gelagar berada dalam rentang 6d hingga 600 mm',
      notes: 'Mencegah konsolidasi beton buruk bila terlalu rapat dan pelengkungan pelat (uplift) bila terlalu jarang.',
      liveValue: `S: ${inputs.stringerStudSpacing} mm (${fmt(stringer.sMin, 0)}–600) · CG: ${inputs.crossGirderStudSpacing} mm (${fmt(crossGirder.sMin, 0)}–600)`,
    },
    {
      code: 'AASHTO LRFD 6.10.10.1.3',
      category: 'Detailing',
      title: 'Spasi Melintang & Jarak Tepi Pelat Sayap (Transverse Spacing)',
      formula: 's_melintang ≥ 4 · d_sc  ;  jarak tepi bersih ≥ 25 mm (1,0 in)',
      requirement: 'bf_profil ≥ 2·(25 + d_sc/2) + (n_baris − 1)·4·d_sc',
      notes: 'Menjamin penjangkaran las stud pada pelat sayap atas baja welded beam tanpa pecah tepi.',
      liveValue: `S: bf=${inputs.stringerBeam.bf} mm (min ${fmt(stringer.detailing.bfMinRequired, 0)}) · CG: bf=${inputs.crossGirderBeam.bf} mm (min ${fmt(crossGirder.detailing.bfMinRequired, 0)})`,
    },
    {
      code: 'AASHTO LRFD 6.10.10.1.1 & 6.10.10.1.4',
      category: 'Detailing',
      title: 'Proporsi Stud, Penetrasi ke Pelat & Selimut Beton Atas',
      formula: 'h_sc / d_sc ≥ 4,0  ;  (h_sc − h_h) ≥ 50 mm  ;  (t_s + h_h − h_sc) ≥ 50 mm',
      requirement: 'Penetrasi masuk pelat ≥ 50 mm (2,0 in) dan selimut beton di atas kepala stud ≥ 50 mm (2,0 in)',
      notes: 'Memastikan kepala stud tertanam efektif di zona tekan beton sekaligus terlindung dari retak permukaan.',
      liveValue: `S: h/d=${fmt(stringer.detailing.hdRatio, 2)}, pen=${stringer.detailing.deckPenetration} mm, selimut=${stringer.detailing.topConcreteCover} mm · CG: h/d=${fmt(crossGirder.detailing.hdRatio, 2)}, pen=${crossGirder.detailing.deckPenetration} mm`,
    },
    {
      code: 'AASHTO LRFD 4.6.2.6.1 & SNI 1729:2020',
      category: 'Komposit',
      title: 'Lebar Efektif Pelat Beton & Properti Transformasi',
      formula: 'b_eff,Stringer = min(L/4, S_s, 12·t_s + b_f)  ;  b_eff,CG = S_cg  ;  n = E_s / E_c',
      requirement: 'Lebar efektif Cross Girder disamakan dengan jarak antar Cross Girder (S_cg)',
      notes: 'Menentukan statis momen pelat transformasi Q_slab dan momen inersia komposit I_tr.',
      liveValue: `S: b_eff = ${fmt(stringer.section.effectiveWidth, 0)} mm · CG: b_eff = ${fmt(crossGirder.section.effectiveWidth, 0)} mm (n = ${fmt(analysis.modularRatio, 2)})`,
    },
    {
      code: 'AASHTO 6.13.2.7–8 & SNI 1729 J3.2',
      category: 'Kekuatan',
      title: 'Kuat Geser, Tarik & Slip-Critical Baut Mutu Tinggi JIS F10T',
      formula: 'R_ns = K_h·μ·T_b ;  φ_s·R_nv = 0,80·0,48·A_b·F_u ;  φ_t·R_nt = 0,75·0,75·A_b·F_u (SNI)',
      requirement: 'Menggunakan nilai terkecil/konservatif antara SNI 1729 (tarik baut φ=0,75) dan AASHTO (geser & slip-critical)',
      notes: 'Berlaku untuk baut JIS B 1186 F10T (Fu = 1000 MPa) pada Cleat Stringer–CG dan Flush End-Plate CG–Rangka Utama.',
      liveValue: `Cleat M${analysis.cleatConnection.boltSpec.diameter}: ${fmt(analysis.cleatConnection.governingBoltSinglePlane, 1)} kN/bidang · EP M${analysis.endPlateConnection.boltSpec.diameter}: ${fmt(analysis.endPlateConnection.condition1ShearOnly.boltShearCapacity, 1)} kN/baut`,
    },
    {
      code: 'SNI 1729:2020 J3.10/J4.3 & AASHTO 6.13.4',
      category: 'Detailing',
      title: 'Tumpu Pelat, Geser Siku 2L & Block Shear (Cleat Stringer–CG)',
      formula: 'φ·R_n = 0,75·min(1,2·l_c·t·F_u , 2,4·d·t·F_u) ;  R_bs = 0,75·(0,58·F_u·A_nv + F_u·A_nt)',
      requirement: 'Spasi baut ≥ 3d, jarak tepi ≥ 1,5d, panjang siku L_c ≤ tinggi bersih web (h − 2·t_f), φ = 0,75 (SNI Konservatif)',
      notes: 'Mengikuti faktor reduksi SNI 1729 φ = 0,75 pada tumpu dan block shear agar pelat siku serta badan profil aman terhadap sobek.',
      liveValue: `DCR Cleat: ${fmt(analysis.cleatConnection.dcrPct, 1)}% (${analysis.cleatConnection.allPassed ? 'MEMENUHI' : 'GAGAL'})`,
    },
    {
      code: 'AASHTO 6.13.2.11 & SNI 1729 J2.4 (Las φ=0,75)',
      category: 'Kekuatan',
      title: 'Flush End-Plate (Baut Antar Flange) — Interaksi Geser-Tarik & Las',
      formula: 'T_i = M_u·y_i / Σ(n·y²) ;  (V_b/R_v)² + (T_b/R_t)² ≤ 1,0 ;  φ_w·R_w = 0,75·0,6·F_EXX·0,707·a',
      requirement: 'Kondisi 1 (Shear Only) & Kondisi 2 (Shear+Momen) memenuhi; t_p ≥ t_p,yield-line & las fillet φ_w=0,75 (SNI Konservatif)',
      notes: 'Seluruh baris baut ditempatkan di antara sisi dalam flange atas dan flange bawah balok Cross Girder.',
      liveValue: `K1 (Shear): ${fmt(analysis.endPlateConnection.condition1ShearOnly.dcrPct, 1)}% · K2 (Shear+Momen): ${fmt(analysis.endPlateConnection.condition2ShearMoment.dcrPct, 1)}%`,
    },
  ];
}

const categoryStyle: Record<
  AashtoArticleItem['category'],
  { accentText: string; surfaceBg: string }
> = {
  Kekuatan: {
    accentText: 'text-[#1E5B88]',
    surfaceBg: 'bg-sky-50/70',
  },
  Fatik: {
    accentText: 'text-amber-800',
    surfaceBg: 'bg-amber-50/70',
  },
  Detailing: {
    accentText: 'text-teal-800',
    surfaceBg: 'bg-teal-50/70',
  },
  Komposit: {
    accentText: 'text-indigo-800',
    surfaceBg: 'bg-indigo-50/70',
  },
};

export const AashtoReferences: React.FC<AashtoReferencesProps> = ({
  inputs,
  analysis,
}) => {
  const articles = buildAashtoArticleList(inputs, analysis);

  return (
    <section id="referensi-aashto" className="space-y-6 scroll-mt-20">
      <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            07. Referensi Perhitungan &amp; Pasal-Pasal AASHTO LRFD
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Rujukan teknis standar AASHTO LRFD Bridge Design Specifications (Art. 6.10.10, 6.13.2–6.13.5 &amp; 4.6.2.6.1), FHWA LRFD Design Step 5.10, dan SNI 1729:2020 untuk shear connector serta sambungan baja.
          </p>
        </div>

        <a
          href="https://www.fhwa.dot.gov/bridge/lrfd/us_ds5.cfm#designstep51_0"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1E5B88] bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>FHWA Design Step 5.10</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 bg-[#1E5B88] text-white flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            Tabel 7. Matriks Pasal Rujukan AASHTO LRFD, Persamaan &amp; Nilai Aktual Proyek
          </h3>
          <span className="text-xs font-mono text-sky-100">
            AASHTO LRFD 9th Ed. · FHWA Step 5.10 · SNI 1729:2020
          </span>
        </div>

        <div className="divide-y divide-slate-200">
          {articles.map((item) => {
            const cat = categoryStyle[item.category];
            return (
              <div
                key={item.code}
                className="p-4 sm:px-5 sm:py-4 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-5 hover:bg-slate-50/70 transition-colors"
              >
                <div className="lg:col-span-4 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className={`font-semibold ${cat.accentText}`}>
                      {item.category}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono font-semibold text-slate-700">
                      {item.code}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.notes}
                  </p>
                </div>

                <div className="lg:col-span-5 space-y-1.5">
                  <div
                    className={`px-3 py-2 rounded-md border border-slate-200 ${cat.surfaceBg} font-mono text-xs text-slate-900 overflow-x-auto`}
                  >
                    {item.formula}
                  </div>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">Ketentuan:</span>{' '}
                    {item.requirement}
                  </p>
                </div>

                <div className="lg:col-span-3 flex flex-col justify-center bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                  <span className="text-[11px] font-medium text-slate-500">
                    Hasil Evaluasi Saat Ini
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-900 mt-0.5 tabular-nums leading-relaxed">
                    {item.liveValue}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
