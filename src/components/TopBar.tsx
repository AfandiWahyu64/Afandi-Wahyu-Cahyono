import React from 'react';
import { Printer } from 'lucide-react';

interface TopBarProps {
  onPrint: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onPrint }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#ringkasan"
          className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5B88]"
          aria-label="PT. Bukaka Teknik Utama — Analisa Shear Connector"
        >
          <img
            src="/assets/aistudio/image_63f2eb0c.png"
            alt="PT. Bukaka Teknik Utama"
            className="h-9 sm:h-10 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
        </a>

        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#data-teknis"
            className="hover:text-[#1E5B88] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Data Teknis
          </a>
          <a
            href="#diagram-geser"
            className="hover:text-[#1E5B88] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Diagram Geser
          </a>
          <a
            href="#efisiensi-konektor"
            className="hover:text-[#1E5B88] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Efisiensi Stud
          </a>
          <a
            href="#sambungan-baut"
            className="hover:text-[#1E5B88] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Sambungan Baut
          </a>
          <a
            href="#verifikasi-engineer"
            className="hover:text-[#1E5B88] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Audit &amp; Verifikasi
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E5B88] hover:bg-[#17486D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5B88]"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>
    </header>
  );
};
