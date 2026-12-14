import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  BridgeAnalysisResult,
  BridgeInputs,
  EngineerVerification,
} from '../types/bridge';

interface ConsistencySectionProps {
  analysis: BridgeAnalysisResult;
}

export const StandardConsistencySection: React.FC<ConsistencySectionProps> = ({
  analysis,
}) => {
  const { consistencyChecks } = analysis;

  return (
    <section id="uji-konsistensi" className="space-y-4 scroll-mt-20">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-semibold text-slate-900">
          06. Uji Konsistensi Hasil &amp; Komparasi Rumus (SNI vs AASHTO LRFD)
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Audit kesesuaian koefisien, faktor reduksi, dan rumusan antara AASHTO LRFD Bridge Design Specifications (9th Ed.) dengan SNI 1729:2020, SNI 2847:2019, dan RSNI T-03-2005 untuk mendeteksi potensi perbedaan aturan antar standar.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 bg-amber-800 text-white flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            Tabel 8. Matriks Audit Konsistensi Rumus &amp; Parameter SNI vs AASHTO
          </h3>
          <span className="text-xs font-mono text-amber-100">
            {consistencyChecks.filter((c) => c.status === 'KONSISTEN').length} Konsisten ·{' '}
            {consistencyChecks.filter((c) => c.status !== 'KONSISTEN').length} Perbedaan Standar Teridentifikasi
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Topik &amp; Parameter</th>
                <th className="py-2.5 px-4">Aturan &amp; Nilai AASHTO LRFD</th>
                <th className="py-2.5 px-4">Aturan &amp; Nilai SNI</th>
                <th className="py-2.5 px-4 text-center">Status Konsistensi</th>
                <th className="py-2.5 px-4">Catatan Audit Teknis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {consistencyChecks.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900 block">
                      {item.topic}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {item.parameter}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className="block text-slate-700">{item.aashtoRule}</span>
                    <span className="font-mono font-semibold text-[#1E5B88] block mt-0.5 tabular-nums">
                      {item.aashtoValue}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className="block text-slate-700">{item.sniRule}</span>
                    <span className="font-mono font-semibold text-teal-800 block mt-0.5 tabular-nums">
                      {item.sniValue}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    {item.status === 'KONSISTEN' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Konsisten</span>
                      </span>
                    ) : item.status === 'PERBEDAAN MINOR' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Beda Minor ({item.diffPct >= 0 ? '+' : ''}{item.diffPct.toFixed(1)}%)</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Perlu Perhatian</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 leading-relaxed max-w-xs">
                    {item.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

interface EngineerVerificationProps {
  inputs: BridgeInputs;
  onUpdateVerification: (updated: EngineerVerification) => void;
}

export const EngineerVerificationSection: React.FC<
  EngineerVerificationProps
> = ({ inputs, onUpdateVerification }) => {
  const { verification } = inputs;

  const isVerificationComplete =
    verification.isVerified &&
    verification.engineerName.trim().length > 0 &&
    verification.licenseNumber.trim().length > 0;

  const updateVer = <K extends keyof EngineerVerification>(
    key: K,
    value: EngineerVerification[K]
  ) => {
    onUpdateVerification({ ...verification, [key]: value });
  };

  return (
    <section id="verifikasi-engineer" className="space-y-4 scroll-mt-20">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-semibold text-slate-900">
          08. Verifikasi Pembebanan &amp; Pengesahan Engineer Berwenang
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Seluruh input gaya geser, momen ujung, dimensi profil, dan hasil analisa perhitungan wajib diperiksa dan disahkan oleh Tenaga Ahli / Engineer Struktur Berwenang sebelum digunakan pada dokumen pelaksanaan.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
          {/* Banner Status Verifikasi */}
          <div
            className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
              isVerificationComplete
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              {isVerificationComplete ? (
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isVerificationComplete
                  ? `TERVERIFIKASI OLEH ENGINEER BERWENANG: ${verification.engineerName} (${verification.licenseNumber})`
                  : 'STATUS: MENUNGGU VERIFIKASI PEMBEBANAN OLEH ENGINEER BERWENANG'}
              </span>
            </div>
            <span className="font-mono text-xs font-semibold">
              {isVerificationComplete ? `Tgl: ${verification.verificationDate}` : 'Wajib Diisi & Disahkan'}
            </span>
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap Engineer Berwenang *
                  </span>
                  <input
                    type="text"
                    value={verification.engineerName}
                    placeholder="Contoh: Ir. Budi Santoso, S.T., M.T."
                    onChange={(e) => updateVer('engineerName', e.target.value)}
                    className="w-full h-9 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1E5B88]"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    No. Registrasi SKK / SKA / IPT *
                  </span>
                  <input
                    type="text"
                    value={verification.licenseNumber}
                    placeholder="Contoh: SKK-JMB-2026-00142"
                    onChange={(e) => updateVer('licenseNumber', e.target.value)}
                    className="w-full h-9 px-3 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1E5B88]"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    Instansi / Divisi Pemeriksa
                  </span>
                  <input
                    type="text"
                    value={verification.organization}
                    onChange={(e) => updateVer('organization', e.target.value)}
                    className="w-full h-9 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1E5B88]"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal Verifikasi
                  </span>
                  <input
                    type="date"
                    value={verification.verificationDate}
                    onChange={(e) => updateVer('verificationDate', e.target.value)}
                    className="w-full h-9 px-3 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1E5B88]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Pemeriksaan Pembebanan &amp; Rekomendasi Engineer
                </span>
                <textarea
                  rows={2}
                  value={verification.notes}
                  placeholder="Contoh: Gaya geser dan momen ujung telah diperiksa terhadap model analisis struktur global jembatan rangka bentang utama."
                  onChange={(e) => updateVer('notes', e.target.value)}
                  className="w-full p-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1E5B88]"
                />
              </label>

              <label className="flex items-start gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-md cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={verification.isVerified}
                  onChange={(e) => updateVer('isVerified', e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#1E5B88] cursor-pointer"
                />
                <span className="text-xs text-slate-800 leading-relaxed">
                  <strong>Pernyataan Verifikasi Wajib:</strong> Saya selaku Engineer Struktur Berwenang menyatakan bahwa input pembebanan (V_u, ΔV_fatik, M_u), properti material, serta hasil analisa shear connector &amp; sambungan baut JIS F10T pada laporan ini telah diverifikasi kebenarannya.
                </span>
              </label>
            </div>

            {/* Kotak Tanda Tangan & Pengesahan Cetak */}
            <div className="lg:col-span-4 border border-slate-200 rounded-md p-4 flex flex-col justify-between bg-slate-50/50">
              <div>
                <span className="text-xs font-semibold text-slate-700 block">
                  Lembar Pengesahan Teknik
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  {verification.organization || 'PT. Bukaka Teknik Utama'}
                </span>
              </div>

              <div className="my-6 border-b border-dashed border-slate-300 pb-6 text-center">
                <span className="text-[11px] font-mono text-slate-400">
                  {isVerificationComplete
                    ? `[Disahkan Secara Digital · ${verification.verificationDate}]`
                    : '[Tanda Tangan & Stempel Engineer]'}
                </span>
              </div>

              <div className="text-xs space-y-0.5">
                <span className="block font-semibold text-slate-900">
                  {verification.engineerName || '______________________________'}
                </span>
                <span className="block font-mono text-[11px] text-slate-600">
                  SKK/SKA: {verification.licenseNumber || '____________________'}
                </span>
              </div>
            </div>
          </div>
      </div>
    </section>
  );
};
