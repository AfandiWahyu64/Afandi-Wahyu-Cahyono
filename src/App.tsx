import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { DEFAULT_BRIDGE_INPUTS } from './data/defaults';
import { BridgeInputs, EngineerVerification } from './types/bridge';
import { calculateBridgeShearAnalysis } from './utils/shearCalculator';
import {
  exportFormattedExcelReport,
  exportFormattedHtmlReport,
} from './utils/reportExporter';
import { TopBar } from './components/TopBar';
import { ParameterDrawer } from './components/ParameterDrawer';
import { TechnicalTables } from './components/TechnicalTables';
import { ShearForceDiagram } from './components/ShearForceDiagram';
import { EfficiencyAnalysis } from './components/EfficiencyAnalysis';
import { CompositeSchematics } from './components/CompositeSchematics';
import { ConnectionAnalysis } from './components/ConnectionAnalysis';
import {
  EngineerVerificationSection,
  StandardConsistencySection,
} from './components/ConsistencyAndVerification';
import { AashtoReferences } from './components/AashtoReferences';

const fmt = (val: number, decimals = 1) =>
  val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export default function App() {
  const [inputs, setInputs] = useState<BridgeInputs>(DEFAULT_BRIDGE_INPUTS);
  const [mobileParamsOpen, setMobileParamsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState<'excel' | 'html' | null>(null);

  const analysis = useMemo(() => calculateBridgeShearAnalysis(inputs), [inputs]);

  const handleReset = () => {
    setInputs(DEFAULT_BRIDGE_INPUTS);
  };

  const handleOptimizeSpacing = () => {
    setInputs((prev) => ({
      ...prev,
      stringerStudSpacing: analysis.stringer.optimalUniformSpacing,
      crossGirderStudSpacing: analysis.crossGirder.optimalUniformSpacing,
    }));
  };

  const handleUpdateVerification = (verification: EngineerVerification) => {
    setInputs((prev) => ({
      ...prev,
      verification,
    }));
  };

  const isEngineerVerified =
    inputs.verification.isVerified &&
    inputs.verification.engineerName.trim().length > 0 &&
    inputs.verification.licenseNumber.trim().length > 0;

  const handleExportExcel = async () => {
    setIsExporting('excel');
    try {
      await exportFormattedExcelReport(inputs, analysis);
    } finally {
      setIsExporting(null);
    }
  };

  const handleExportHtml = async () => {
    setIsExporting('html');
    try {
      await exportFormattedHtmlReport(inputs, analysis);
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar onPrint={() => window.print()} />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 print-full">
        {/* Header Ringkasan & Toolbar */}
        <section id="ringkasan" className="mb-8 scroll-mt-20">
          {/* Kop Cetak Khusus Print */}
          <div className="hidden print:flex items-center justify-between border-b-2 border-[#1E5B88] pb-3 mb-4">
            <img
              src="/assets/aistudio/image_63f2eb0c.png"
              alt="PT. Bukaka Teknik Utama"
              className="h-12 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
            <div className="text-right text-xs text-slate-600">
              <p className="font-semibold text-slate-900">
                DIVISI REKAYASA JEMBATAN RANGKA
              </p>
              <p>AASHTO LRFD (Art. 6.10.10) · FHWA Design Step 5.10 · SNI 1729:2020</p>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-[#1E5B88]">
                PT. Bukaka Teknik Utama · Struktur Komposit Baja-Beton · Welded Beam · AASHTO LRFD 6.10.10
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance max-w-3xl">
                Analisa Perhitungan Shear Connector Stringer &amp; Cross Girder
              </h1>
              <p className="text-sm text-slate-600 mt-1.5">
                Stringer {inputs.stringerBeam.label} (L = {fmt(inputs.stringerSpan, 1)} m) · Cross Girder {inputs.crossGirderBeam.label} (L = {fmt(inputs.crossGirderSpan, 1)} m)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
              <button
                type="button"
                onClick={() => setMobileParamsOpen(!mobileParamsOpen)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{mobileParamsOpen ? 'Tutup Parameter' : 'Ubah Parameter'}</span>
              </button>
              <button
                type="button"
                onClick={handleOptimizeSpacing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E5B88] bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Optimalkan Spasi Stud</span>
              </button>
              <button
                type="button"
                disabled={isExporting !== null}
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isExporting === 'excel' ? 'Menyiapkan Excel...' : 'Report Excel (.xlsx)'}
                </span>
              </button>
              <button
                type="button"
                disabled={isExporting !== null}
                onClick={handleExportHtml}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isExporting === 'html' ? 'Menyiapkan Report...' : 'Report HTML'}
                </span>
              </button>
            </div>
          </div>

          {/* 4-Column KPI Summary Strip dengan aksen warna beragam & terstruktur */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-6">
            <div className="bg-sky-50/55 border border-sky-200 rounded-lg p-4">
              <span className="text-xs font-medium text-sky-900 block">
                Geser Rencana Stringer (V_u,maks)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                  {fmt(analysis.stringer.forces.vuMax, 1)}
                </span>
                <span className="text-xs font-mono text-sky-800">kN</span>
              </div>
              <span className="text-xs font-mono text-slate-600 block mt-1 tabular-nums">
                q_maks = {fmt(analysis.stringer.maxShearFlow, 1)} kN/m
              </span>
            </div>

            <div className="bg-teal-50/55 border border-teal-200 rounded-lg p-4">
              <span className="text-xs font-medium text-teal-900 block">
                Geser Rencana Cross Girder (V_u,maks)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                  {fmt(analysis.crossGirder.forces.vuMax, 1)}
                </span>
                <span className="text-xs font-mono text-teal-800">kN</span>
              </div>
              <span className="text-xs font-mono text-slate-600 block mt-1 tabular-nums">
                q_maks = {fmt(analysis.crossGirder.maxShearFlow, 1)} kN/m
              </span>
            </div>

            <div className="bg-indigo-50/55 border border-indigo-200 rounded-lg p-4">
              <span className="text-xs font-medium text-indigo-900 block">
                Efisiensi Konektor Stringer
              </span>
              <div className="flex items-baseline justify-between gap-2 mt-1">
                <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                  {fmt(analysis.stringer.compositeDegreePct, 1)}%
                </span>
                <span
                  className={`text-xs font-semibold ${
                    analysis.stringer.statusComposite === 'FULL KOMPOSIT'
                      ? 'text-emerald-700'
                      : analysis.stringer.statusComposite === 'PARSIAL KOMPOSIT'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                  }`}
                >
                  {analysis.stringer.statusComposite === 'FULL KOMPOSIT'
                    ? '✓ Full Komposit'
                    : analysis.stringer.statusComposite === 'PARSIAL KOMPOSIT'
                      ? '▲ Parsial'
                      : '✖ Kurang'}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-600 block mt-1 tabular-nums">
                Terpasang {analysis.stringer.nProvFullSpan} bh / Perlu {analysis.stringer.nReqFullSpan} bh
              </span>
            </div>

            <div className="bg-amber-50/60 border border-amber-200 rounded-lg p-4">
              <span className="text-xs font-medium text-amber-900 block">
                Efisiensi Konektor Cross Girder
              </span>
              <div className="flex items-baseline justify-between gap-2 mt-1">
                <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                  {fmt(analysis.crossGirder.compositeDegreePct, 1)}%
                </span>
                <span
                  className={`text-xs font-semibold ${
                    analysis.crossGirder.statusComposite === 'FULL KOMPOSIT'
                      ? 'text-emerald-700'
                      : analysis.crossGirder.statusComposite === 'PARSIAL KOMPOSIT'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                  }`}
                >
                  {analysis.crossGirder.statusComposite === 'FULL KOMPOSIT'
                    ? '✓ Full Komposit'
                    : analysis.crossGirder.statusComposite === 'PARSIAL KOMPOSIT'
                      ? '▲ Parsial'
                      : '✖ Kurang'}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-600 block mt-1 tabular-nums">
                Terpasang {analysis.crossGirder.nProvFullSpan} bh / Perlu {analysis.crossGirder.nReqFullSpan} bh
              </span>
            </div>
          </div>

          {/* Ringkasan Kesimpulan Kelayakan Teknis & Status Verifikasi Engineer */}
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div
              className={`lg:col-span-7 px-4 py-3 border rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                analysis.overallPassed
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50/70 border-rose-200 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
                {analysis.overallPassed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {analysis.overallPassed
                    ? `Seluruh syarat terpenuhi — Stud (${analysis.stringer.passedCount}/${analysis.stringer.totalCriteriaCount} & ${analysis.crossGirder.passedCount}/${analysis.crossGirder.totalCriteriaCount}), Cleat 2L (DCR ${fmt(analysis.cleatConnection.dcrPct, 0)}%), Flush End-Plate 2 Kondisi.`
                    : `Perlu penyesuaian — Cek status Stud Connector atau Sambungan Baut F10T.`}
                </span>
              </div>
              <a
                href="#sambungan-baut"
                className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 hover:opacity-80"
              >
                Rincian →
              </a>
            </div>

            <div
              className={`lg:col-span-5 px-4 py-3 border rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                isEngineerVerified
                  ? 'bg-sky-50/80 border-sky-200 text-sky-950'
                  : 'bg-amber-50/80 border-amber-200 text-amber-950'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-medium">
                {isEngineerVerified ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isEngineerVerified
                    ? `Terverifikasi: ${inputs.verification.engineerName} (${inputs.verification.licenseNumber})`
                    : 'Pembebanan wajib diverifikasi Engineer berwenang'}
                </span>
              </div>
              <a
                href="#verifikasi-engineer"
                className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 hover:opacity-80"
              >
                {isEngineerVerified ? 'Lihat Pengesahan →' : 'Isi Verifikasi →'}
              </a>
            </div>
          </div>
        </section>

        {/* Main Workspace Split: Left Parameter Rail + Right Calculation Report */}
        <div className="flex flex-col lg:flex-row items-start gap-8">
          <div className={`${mobileParamsOpen ? 'block' : 'hidden'} lg:block w-full lg:w-auto`}>
            <ParameterDrawer
              inputs={inputs}
              onChange={setInputs}
              onReset={handleReset}
            />
          </div>

          <div className="flex-1 min-w-0 space-y-12 w-full">
            <TechnicalTables inputs={inputs} analysis={analysis} />
            <ShearForceDiagram analysis={analysis} />
            <EfficiencyAnalysis inputs={inputs} analysis={analysis} />
            <CompositeSchematics inputs={inputs} analysis={analysis} />
            <ConnectionAnalysis inputs={inputs} analysis={analysis} />
            <StandardConsistencySection analysis={analysis} />
            <AashtoReferences inputs={inputs} analysis={analysis} />
            <EngineerVerificationSection
              inputs={inputs}
              onUpdateVerification={handleUpdateVerification}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-14 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/image_63f2eb0c.png"
              alt="PT. Bukaka Teknik Utama"
              className="h-6 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
            <span>
              Perhitungan Shear Connector Jembatan Rangka Komposit · Stringer &amp; Cross Girder
            </span>
          </div>
          <span>AASHTO LRFD (Art. 6.10.10) · FHWA Step 5.10 · SNI 1729:2020</span>
        </div>
      </footer>
    </div>
  );
}
