import ExcelJS from 'exceljs';
import { STUD_GRADES } from '../data/defaults';
import { BridgeAnalysisResult, BridgeInputs } from '../types/bridge';
import { buildAashtoArticleList } from '../components/AashtoReferences';

const BUKAKA_LOGO_URL = '/assets/aistudio/image_63f2eb0c.png';

const fmt = (val: number, decimals = 2) =>
  val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

interface RasterizedImage {
  buffer: ArrayBuffer;
  dataUrl: string;
  width: number;
  height: number;
}

async function fetchBukakaLogo(): Promise<RasterizedImage | null> {
  try {
    const res = await fetch(BUKAKA_LOGO_URL);
    if (!res.ok) return null;
    const blob = await res.blob();
    const buffer = await blob.arrayBuffer();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    const dims = await new Promise<{ width: number; height: number }>((resolve) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth || 440,
          height: img.naturalHeight || 146,
        });
      img.onerror = () => resolve({ width: 440, height: 146 });
      img.src = dataUrl;
    });

    return {
      buffer,
      dataUrl,
      width: dims.width,
      height: dims.height,
    };
  } catch {
    return null;
  }
}

const SVG_INLINE_STYLE = `
  text { font-family: "JetBrains Mono", "Consolas", "Courier New", monospace; }
  .font-sans { font-family: "DM Sans", "Segoe UI", Arial, sans-serif; }
  .font-mono { font-family: "JetBrains Mono", "Consolas", "Courier New", monospace; }
  .font-medium { font-weight: 500; }
  .font-semibold { font-weight: 600; }
  .font-bold { font-weight: 700; }
  .fill-slate-500 { fill: #64748b; }
  .fill-slate-600 { fill: #475569; }
  .fill-slate-700 { fill: #334155; }
  .fill-slate-800 { fill: #1e293b; }
  .fill-slate-900 { fill: #0f172a; }
  .fill-blue-700 { fill: #1d4ed8; }
  .fill-blue-800 { fill: #1e40af; }
  .fill-teal-800 { fill: #115e59; }
  .fill-rose-700 { fill: #be123c; }
  .fill-amber-700 { fill: #b45309; }
  .fill-amber-800 { fill: #92400e; }
  .text-\\[8\\.5px\\] { font-size: 8.5px; }
  .text-\\[9px\\] { font-size: 9px; }
  .text-\\[9\\.5px\\] { font-size: 9.5px; }
  .text-\\[10px\\] { font-size: 10px; }
  .text-\\[10\\.5px\\] { font-size: 10.5px; }
`;

async function rasterizeDomSvg(
  selector: string,
  scale = 2
): Promise<RasterizedImage | null> {
  const el = document.querySelector<SVGSVGElement>(selector);
  if (!el) return null;

  try {
    const clone = el.cloneNode(true) as SVGSVGElement;
    const viewBox = el.getAttribute('viewBox');
    let vbW = 680;
    let vbH = 310;
    if (viewBox) {
      const parts = viewBox.split(/\s+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        vbW = parts[2];
        vbH = parts[3];
      }
    }

    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(vbW));
    clone.setAttribute('height', String(vbH));

    const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styleEl.textContent = SVG_INLINE_STYLE;
    clone.insertBefore(styleEl, clone.firstChild);

    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bgRect.setAttribute('x', '0');
    bgRect.setAttribute('y', '0');
    bgRect.setAttribute('width', String(vbW));
    bgRect.setAttribute('height', String(vbH));
    bgRect.setAttribute('fill', '#ffffff');
    clone.insertBefore(bgRect, styleEl.nextSibling);

    const serialized = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    const pngBlob = await new Promise<Blob | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(vbW * scale);
        canvas.height = Math.round(vbH * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(svgUrl);
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(svgUrl);
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      };
      img.onerror = () => {
        URL.revokeObjectURL(svgUrl);
        resolve(null);
      };
      img.src = svgUrl;
    });

    if (!pngBlob) return null;
    const buffer = await pngBlob.arrayBuffer();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(pngBlob);
    });

    return {
      buffer,
      dataUrl,
      width: vbW,
      height: vbH,
    };
  } catch {
    return null;
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const COLORS = {
  bukakaNavy: '1E5B88',
  bukakaDark: '0F2E47',
  skyHeader: 'E0F2FE',
  skyAccent: '0369A1',
  tealHeader: '0F766E',
  tealSoft: 'CCFBF1',
  amberHeader: 'B45309',
  amberSoft: 'FEF3C7',
  indigoHeader: '3730A3',
  indigoSoft: 'E0E7FF',
  emeraldHeader: '15803D',
  emeraldSoft: 'DCFCE7',
  roseHeader: 'BE123C',
  roseSoft: 'FFE4E6',
  slateHeader: '334155',
  slateSub: 'F1F5F9',
  inputFill: 'FEF9C3',
  inputText: '1D4ED8',
  zebra: 'F8FAFC',
  border: 'CBD5E1',
  white: 'FFFFFF',
  textDark: '0F172A',
  textMuted: '475569',
};

const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: COLORS.border } },
  bottom: { style: 'thin', color: { argb: COLORS.border } },
  left: { style: 'thin', color: { argb: COLORS.border } },
  right: { style: 'thin', color: { argb: COLORS.border } },
};

function styleSectionBanner(
  ws: ExcelJS.Worksheet,
  rowIdx: number,
  colCount: number,
  title: string,
  bgHex: string
) {
  ws.mergeCells(rowIdx, 1, rowIdx, colCount);
  const row = ws.getRow(rowIdx);
  row.height = 24;
  const cell = row.getCell(1);
  cell.value = title;
  cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: COLORS.white } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgHex } };
  cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  for (let c = 1; c <= colCount; c++) {
    row.getCell(c).border = thinBorder;
  }
}

function styleTableHeader(
  ws: ExcelJS.Worksheet,
  rowIdx: number,
  headers: string[],
  bgHex = COLORS.slateSub,
  textHex = COLORS.textDark
) {
  const row = ws.getRow(rowIdx);
  row.height = 22;
  headers.forEach((h, i) => {
    const cell = row.getCell(i + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: textHex } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgHex } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = thinBorder;
  });
}

function setFormulaCell(
  cell: ExcelJS.Cell,
  formula: string,
  result: number | string,
  numFmt?: string,
  bgHex = COLORS.white,
  bold = false
) {
  cell.value = { formula, result };
  if (numFmt) cell.numFmt = numFmt;
  cell.border = thinBorder;
  cell.font = {
    name: 'Calibri',
    size: 10,
    bold,
    color: { argb: COLORS.textDark },
  };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgHex } };
  cell.alignment = {
    vertical: 'middle',
    horizontal: typeof result === 'number' ? 'right' : 'center',
  };
}

function setInputCell(
  cell: ExcelJS.Cell,
  value: number | string,
  numFmt?: string
) {
  cell.value = value;
  if (numFmt) cell.numFmt = numFmt;
  cell.border = thinBorder;
  cell.font = {
    name: 'Calibri',
    size: 10,
    bold: true,
    color: { argb: COLORS.inputText },
  };
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.inputFill },
  };
  cell.alignment = {
    vertical: 'middle',
    horizontal: typeof value === 'number' ? 'right' : 'center',
  };
}

export async function exportFormattedExcelReport(
  inputs: BridgeInputs,
  analysis: BridgeAnalysisResult
): Promise<void> {
  const [
    logoImg,
    sfdStringer,
    sfdCG,
    csStringer,
    lgStringer,
    csCG,
    lgCG,
    connCleat,
    connEndPlate,
  ] = await Promise.all([
    fetchBukakaLogo(),
    rasterizeDomSvg('svg[data-export-svg="sfd-stringer"]'),
    rasterizeDomSvg('svg[data-export-svg="sfd-crossGirder"]'),
    rasterizeDomSvg('svg[data-export-svg="cs-stringer"]'),
    rasterizeDomSvg('svg[data-export-svg="lg-stringer"]'),
    rasterizeDomSvg('svg[data-export-svg="cs-crossGirder"]'),
    rasterizeDomSvg('svg[data-export-svg="lg-crossGirder"]'),
    rasterizeDomSvg('svg[data-export-svg="conn-cleat"]'),
    rasterizeDomSvg('svg[data-export-svg="conn-endplate"]'),
  ]);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'PT. Bukaka Teknik Utama — Bridge Engineering';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const {
    stringer,
    crossGirder,
    cleatConnection: cleat,
    endPlateConnection: ep,
  } = analysis;

  const logoImageId = logoImg
    ? wb.addImage({ buffer: logoImg.buffer, extension: 'png' })
    : null;

  // Buat Sheet 1 lebih dulu agar urutan tab Excel selalu Ringkasan -> Teknis -> Sambungan -> Konsistensi -> Visual -> Referensi
  const ws1 = wb.addWorksheet('Ringkasan & Verifikasi', {
    views: [{ showGridLines: true }],
  });

  // ============================================================================
  // SHEET 2: DATA TEKNIS & SHEAR CONNECTOR (SUMBER INPUT & RUMUS DINAMIS)
  // ============================================================================
  const ws2 = wb.addWorksheet('Data Teknis & Efisiensi');
  ws2.columns = [
    { width: 44 },
    { width: 16 },
    { width: 22 },
    { width: 22 },
    { width: 14 },
  ];

  styleSectionBanner(
    ws2,
    1,
    5,
    'TABEL 1. PARAMETER INPUT (SEL KUNING DAPAT DIEDIT — RUMUS AKAN MENGHITUNG ULANG OTOMATIS)',
    COLORS.bukakaNavy
  );
  styleTableHeader(ws2, 2, [
    'Parameter Input Struktur & Material',
    'Notasi',
    'Stringer',
    'Cross Girder',
    'Satuan',
  ]);

  const inputRows: Array<{
    r: number;
    label: string;
    sym: string;
    sVal: number;
    cgVal: number;
    unit: string;
    numFmt: string;
  }> = [
    { r: 3, label: 'Bentang Gelagar', sym: 'L', sVal: inputs.stringerSpan, cgVal: inputs.crossGirderSpan, unit: 'm', numFmt: '0.00' },
    { r: 4, label: 'Jarak Antar Gelagar', sym: 'S', sVal: inputs.stringerSpacing, cgVal: inputs.crossGirderSpacing, unit: 'm', numFmt: '0.00' },
    { r: 5, label: 'Tebal Pelat Lantai Beton', sym: 't_s', sVal: inputs.slabThickness, cgVal: inputs.slabThickness, unit: 'mm', numFmt: '0' },
    { r: 6, label: 'Tebal Haunch Beton', sym: 'h_h', sVal: inputs.haunchThickness, cgVal: inputs.haunchThickness, unit: 'mm', numFmt: '0' },
    { r: 7, label: 'Kuat Tekan Beton', sym: "f'_c", sVal: inputs.fc, cgVal: inputs.fc, unit: 'MPa', numFmt: '0.0' },
    { r: 8, label: 'Modulus Elastisitas Baja', sym: 'E_s', sVal: inputs.es, cgVal: inputs.es, unit: 'MPa', numFmt: '#,##0' },
    { r: 9, label: 'Mutu Leleh Baja Welded Beam', sym: 'f_y', sVal: inputs.stringerFy, cgVal: inputs.crossGirderFy, unit: 'MPa', numFmt: '0' },
    { r: 10, label: 'Tinggi Profil Welded Beam', sym: 'h', sVal: inputs.stringerBeam.h, cgVal: inputs.crossGirderBeam.h, unit: 'mm', numFmt: '0' },
    { r: 11, label: 'Lebar Sayap Profil', sym: 'b_f', sVal: inputs.stringerBeam.bf, cgVal: inputs.crossGirderBeam.bf, unit: 'mm', numFmt: '0' },
    { r: 12, label: 'Tebal Badan Profil', sym: 't_w', sVal: inputs.stringerBeam.tw, cgVal: inputs.crossGirderBeam.tw, unit: 'mm', numFmt: '0' },
    { r: 13, label: 'Tebal Sayap Profil', sym: 't_f', sVal: inputs.stringerBeam.tf, cgVal: inputs.crossGirderBeam.tf, unit: 'mm', numFmt: '0' },
    { r: 14, label: 'Kuat Tarik Putus Studbolt', sym: 'f_u', sVal: inputs.stringerStudFu, cgVal: inputs.crossGirderStudFu, unit: 'MPa', numFmt: '0' },
    { r: 15, label: 'Diameter Studbolt', sym: 'd_sc', sVal: inputs.stringerStudDiameter, cgVal: inputs.crossGirderStudDiameter, unit: 'mm', numFmt: '0' },
    { r: 16, label: 'Tinggi Studbolt', sym: 'h_sc', sVal: inputs.stringerStudHeight, cgVal: inputs.crossGirderStudHeight, unit: 'mm', numFmt: '0' },
    { r: 17, label: 'Jumlah Baris Stud Melintang', sym: 'n_baris', sVal: inputs.stringerStudRows, cgVal: inputs.crossGirderStudRows, unit: 'bh', numFmt: '0' },
    { r: 18, label: 'Spasi Stud Memanjang', sym: 's', sVal: inputs.stringerStudSpacing, cgVal: inputs.crossGirderStudSpacing, unit: 'mm', numFmt: '0' },
    { r: 19, label: 'Koefisien Fatik Stud (AASHTO 6.10.10.2)', sym: 'α', sVal: analysis.fatigueAlpha, cgVal: analysis.fatigueAlpha, unit: 'MPa', numFmt: '0.00' },
    { r: 20, label: 'Gaya Geser Ultimit Tumpuan', sym: 'V_u,maks', sVal: inputs.stringerVuMax, cgVal: inputs.crossGirderVuMax, unit: 'kN', numFmt: '#,##0.00' },
    { r: 21, label: 'Gaya Geser Tengah Bentang', sym: 'V_u,tengah', sVal: inputs.stringerVuMid, cgVal: inputs.crossGirderVuMid, unit: 'kN', numFmt: '#,##0.00' },
    { r: 22, label: 'Rentang Gaya Geser Fatik', sym: 'ΔV_fatik', sVal: inputs.stringerVFatigue, cgVal: inputs.crossGirderVFatigue, unit: 'kN', numFmt: '#,##0.00' },
  ];

  inputRows.forEach((ir, idx) => {
    const row = ws2.getRow(ir.r);
    row.height = 20;
    row.getCell(1).value = ir.label;
    row.getCell(2).value = ir.sym;
    row.getCell(5).value = ir.unit;
    [1, 2, 5].forEach((cIdx) => {
      const cell = row.getCell(cIdx);
      cell.border = thinBorder;
      cell.font = { name: 'Calibri', size: 10, color: { argb: COLORS.textDark } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 1 ? COLORS.zebra : COLORS.white },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: cIdx === 1 ? 'left' : 'center',
      };
    });
    setInputCell(row.getCell(3), ir.sVal, ir.numFmt);
    setInputCell(row.getCell(4), ir.cgVal, ir.numFmt);
  });

  styleSectionBanner(
    ws2,
    24,
    5,
    'TABEL 2. PERHITUNGAN PENAMPANG KOMPOSIT, KAPASITAS STUDBOLT & KELAYAKAN (RUMUS EXCEL AKTIF)',
    COLORS.tealHeader
  );
  styleTableHeader(
    ws2,
    25,
    ['Item Analisa & Rumus', 'Notasi', 'Stringer (Formula)', 'Cross Girder (Formula)', 'Satuan'],
    COLORS.tealSoft,
    COLORS.tealHeader
  );

  const formulaRows: Array<{
    r: number;
    label: string;
    sym: string;
    sFormula: string;
    sResult: number | string;
    cgFormula: string;
    cgResult: number | string;
    unit: string;
    numFmt?: string;
    highlight?: string;
    bold?: boolean;
  }> = [
    {
      r: 26,
      label: 'Modulus Elastisitas Beton (4700√f\'_c)',
      sym: 'E_c',
      sFormula: '4700*SQRT(C7)',
      sResult: analysis.ecConcrete,
      cgFormula: '4700*SQRT(D7)',
      cgResult: analysis.ecConcrete,
      unit: 'MPa',
      numFmt: '#,##0',
    },
    {
      r: 27,
      label: 'Rasio Modular (E_s / E_c)',
      sym: 'n',
      sFormula: 'C8/C26',
      sResult: analysis.modularRatio,
      cgFormula: 'D8/D26',
      cgResult: analysis.modularRatio,
      unit: '-',
      numFmt: '0.00',
    },
    {
      r: 28,
      label: 'Luas Penampang Baja Welded Beam',
      sym: 'A_s',
      sFormula: '2*C11*C13+(C10-2*C13)*C12',
      sResult: stringer.section.profile.area,
      cgFormula: '2*D11*D13+(D10-2*D13)*D12',
      cgResult: crossGirder.section.profile.area,
      unit: 'mm²',
      numFmt: '#,##0',
    },
    {
      r: 29,
      label: 'Momen Inersia Profil Baja',
      sym: 'I_x',
      sFormula: '(C11*C10^3-(C11-C12)*(C10-2*C13)^3)/12',
      sResult: stringer.section.profile.ix,
      cgFormula: '(D11*D10^3-(D11-D12)*(D10-2*D13)^3)/12',
      cgResult: crossGirder.section.profile.ix,
      unit: 'mm⁴',
      numFmt: '#,##0',
    },
    {
      r: 30,
      label: 'Lebar Efektif Pelat Beton (CG = S_cg)',
      sym: 'b_eff',
      sFormula: 'MIN(C3*1000/4,C4*1000,12*C5+C11)',
      sResult: stringer.section.effectiveWidth,
      cgFormula: 'D4*1000',
      cgResult: crossGirder.section.effectiveWidth,
      unit: 'mm',
      numFmt: '#,##0',
    },
    {
      r: 31,
      label: 'Luas Pelat Beton Transformasi',
      sym: 'A_c,tr',
      sFormula: '(C30/C27)*C5',
      sResult: stringer.section.transformedConcreteArea,
      cgFormula: '(D30/D27)*D5',
      cgResult: crossGirder.section.transformedConcreteArea,
      unit: 'mm²',
      numFmt: '#,##0',
    },
    {
      r: 32,
      label: 'Sumbu Netral Komposit (dari serat bawah)',
      sym: 'y_na',
      sFormula: '(C28*(C10/2)+C31*(C10+C6+C5/2))/(C28+C31)',
      sResult: stringer.section.neutralAxisFromBottom,
      cgFormula: '(D28*(D10/2)+D31*(D10+D6+D5/2))/(D28+D31)',
      cgResult: crossGirder.section.neutralAxisFromBottom,
      unit: 'mm',
      numFmt: '#,##0.0',
    },
    {
      r: 33,
      label: 'Momen Inersia Penampang Komposit',
      sym: 'I_tr',
      sFormula: '(C29+C28*(C32-C10/2)^2)+(((C30/C27)*C5^3)/12+C31*(C10+C6+C5/2-C32)^2)',
      sResult: stringer.section.momentOfInertiaComposite,
      cgFormula: '(D29+D28*(D32-D10/2)^2)+(((D30/D27)*D5^3)/12+D31*(D10+D6+D5/2-D32)^2)',
      cgResult: crossGirder.section.momentOfInertiaComposite,
      unit: 'mm⁴',
      numFmt: '#,##0',
    },
    {
      r: 34,
      label: 'Statis Momen Pelat Beton Transformasi',
      sym: 'Q_slab',
      sFormula: 'C31*MAX(0,(C10+C6+C5/2-C32))',
      sResult: stringer.section.firstMomentSlab,
      cgFormula: 'D31*MAX(0,(D10+D6+D5/2-D32))',
      cgResult: crossGirder.section.firstMomentSlab,
      unit: 'mm³',
      numFmt: '#,##0',
    },
    {
      r: 35,
      label: 'Gaya Tekan Plastis Beton (0,85·f\'_c·b_eff·t_s)',
      sym: 'C_c',
      sFormula: '0.85*C7*C30*C5/1000',
      sResult: stringer.section.plasticConcreteForce,
      cgFormula: '0.85*D7*D30*D5/1000',
      cgResult: crossGirder.section.plasticConcreteForce,
      unit: 'kN',
      numFmt: '#,##0.0',
    },
    {
      r: 36,
      label: 'Gaya Tarik Plastis Baja (A_s·f_y)',
      sym: 'T_s',
      sFormula: 'C28*C9/1000',
      sResult: stringer.section.plasticSteelForce,
      cgFormula: 'D28*D9/1000',
      cgResult: crossGirder.section.plasticSteelForce,
      unit: 'kN',
      numFmt: '#,##0.0',
    },
    {
      r: 37,
      label: 'Gaya Geser Horizontal Plastis Penuh',
      sym: 'V_h',
      sFormula: 'MIN(C35,C36)',
      sResult: stringer.vhPlastic,
      cgFormula: 'MIN(D35,D36)',
      cgResult: crossGirder.vhPlastic,
      unit: 'kN',
      numFmt: '#,##0.0',
      bold: true,
    },
    {
      r: 38,
      label: 'Aliran Geser Horizontal Maksimum (V_u·Q_slab/I_tr)',
      sym: 'q_maks',
      sFormula: 'C20*C34*1000/C33',
      sResult: stringer.maxShearFlow,
      cgFormula: 'D20*D34*1000/D33',
      cgResult: crossGirder.maxShearFlow,
      unit: 'kN/m',
      numFmt: '#,##0.00',
      highlight: COLORS.amberSoft,
      bold: true,
    },
    {
      r: 39,
      label: 'Luas Penampang 1 Studbolt',
      sym: 'A_sc',
      sFormula: 'PI()*C15^2/4',
      sResult: stringer.studArea,
      cgFormula: 'PI()*D15^2/4',
      cgResult: crossGirder.studArea,
      unit: 'mm²',
      numFmt: '0.0',
    },
    {
      r: 40,
      label: 'Kuat Geser Nominal Beton 1 Stud',
      sym: 'Q_n,beton',
      sFormula: '0.5*C39*SQRT(C7*C26)/1000',
      sResult: stringer.qnConcrete,
      cgFormula: '0.5*D39*SQRT(D7*D26)/1000',
      cgResult: crossGirder.qnConcrete,
      unit: 'kN',
      numFmt: '0.00',
    },
    {
      r: 41,
      label: 'Kuat Geser Nominal Baja 1 Stud',
      sym: 'Q_n,baja',
      sFormula: 'C39*C14/1000',
      sResult: stringer.qnSteel,
      cgFormula: 'D39*D14/1000',
      cgResult: crossGirder.qnSteel,
      unit: 'kN',
      numFmt: '0.00',
    },
    {
      r: 42,
      label: 'Kapasitas Rencana 1 Stud (SNI R_p=0,75 & φ=0,85)',
      sym: 'Q_r',
      sFormula: 'MIN(0.85*C40,0.75*C41)',
      sResult: stringer.qrFactored,
      cgFormula: 'MIN(0.85*D40,0.75*D41)',
      cgResult: crossGirder.qrFactored,
      unit: 'kN/bh',
      numFmt: '0.00',
      highlight: COLORS.skyHeader,
      bold: true,
    },
    {
      r: 43,
      label: 'Kebutuhan Minimum Stud per ½ Bentang',
      sym: 'N_req,½',
      sFormula: 'ROUNDUP(C37/C42,0)',
      sResult: stringer.nReqHalfSpan,
      cgFormula: 'ROUNDUP(D37/D42,0)',
      cgResult: crossGirder.nReqHalfSpan,
      unit: 'buah',
      numFmt: '#,##0',
    },
    {
      r: 44,
      label: 'Kebutuhan Minimum Stud Total Bentang',
      sym: 'N_req',
      sFormula: 'C43*2',
      sResult: stringer.nReqFullSpan,
      cgFormula: 'D43*2',
      cgResult: crossGirder.nReqFullSpan,
      unit: 'buah',
      numFmt: '#,##0',
    },
    {
      r: 45,
      label: 'Jumlah Stud Terpasang per ½ Bentang',
      sym: 'N_prov,½',
      sFormula: '(INT(MAX(0,C3*1000/2-100)/C18)+1)*C17',
      sResult: stringer.nProvHalfSpan,
      cgFormula: '(INT(MAX(0,D3*1000/2-100)/D18)+1)*D17',
      cgResult: crossGirder.nProvHalfSpan,
      unit: 'buah',
      numFmt: '#,##0',
    },
    {
      r: 46,
      label: 'Jumlah Stud Terpasang Total Bentang',
      sym: 'N_prov',
      sFormula: 'C45*2',
      sResult: stringer.nProvFullSpan,
      cgFormula: 'D45*2',
      cgResult: crossGirder.nProvFullSpan,
      unit: 'buah',
      numFmt: '#,##0',
    },
    {
      r: 47,
      label: 'Kapasitas Terpasang per ½ Bentang',
      sym: 'Σ(φ·Q_n)',
      sFormula: 'C45*C42',
      sResult: stringer.capacityProvidedHalf,
      cgFormula: 'D45*D42',
      cgResult: crossGirder.capacityProvidedHalf,
      unit: 'kN',
      numFmt: '#,##0.0',
    },
    {
      r: 48,
      label: 'Derajat Aksi Komposit (Target ≥ 100%)',
      sym: 'η_komposit',
      sFormula: '(C47/C37)*100',
      sResult: stringer.compositeDegreePct,
      cgFormula: '(D47/D37)*100',
      cgResult: crossGirder.compositeDegreePct,
      unit: '%',
      numFmt: '0.0',
      bold: true,
    },
    {
      r: 49,
      label: 'Efisiensi Pemanfaatan Material Konektor',
      sym: 'η_pakai',
      sFormula: '(C37/C47)*100',
      sResult: stringer.utilizationRatioPct,
      cgFormula: '(D37/D47)*100',
      cgResult: crossGirder.utilizationRatioPct,
      unit: '%',
      numFmt: '0.0',
    },
    {
      r: 50,
      label: 'Ketahanan Fatik 1 Studbolt (α·d_sc²)',
      sym: 'Z_r',
      sFormula: 'C19*C15^2/1000',
      sResult: stringer.zrSingleStud,
      cgFormula: 'D19*D15^2/1000',
      cgResult: crossGirder.zrSingleStud,
      unit: 'kN/bh',
      numFmt: '0.00',
    },
    {
      r: 51,
      label: 'Aliran Geser Fatik Antarmuka (V_sr)',
      sym: 'V_sr',
      sFormula: 'C22*C34*1000/C33',
      sResult: stringer.fatigueShearFlow,
      cgFormula: 'D22*D34*1000/D33',
      cgResult: crossGirder.fatigueShearFlow,
      unit: 'kN/m',
      numFmt: '#,##0.00',
    },
    {
      r: 52,
      label: 'Batas Spasi Maksimum akibat Fatik',
      sym: 's_fatik,maks',
      sFormula: 'IF(C51>0,C17*C50*1000/C51,600)',
      sResult: stringer.sFatigueMax,
      cgFormula: 'IF(D51>0,D17*D50*1000/D51,600)',
      cgResult: crossGirder.sFatigueMax,
      unit: 'mm',
      numFmt: '0',
    },
    {
      r: 53,
      label: 'Rasio Tegangan Fatik (Target ≤ 100%)',
      sym: 'Rasio Fatik',
      sFormula: '(C51/(C17*C50/(C18/1000)))*100',
      sResult: stringer.fatigueRatioPct,
      cgFormula: '(D51/(D17*D50/(D18/1000)))*100',
      cgResult: crossGirder.fatigueRatioPct,
      unit: '%',
      numFmt: '0.0',
      bold: true,
    },
    {
      r: 54,
      label: 'Rasio Tinggi / Diameter Stud (≥ 4,0)',
      sym: 'h_sc/d_sc',
      sFormula: 'C16/C15',
      sResult: stringer.detailing.hdRatio,
      cgFormula: 'D16/D15',
      cgResult: crossGirder.detailing.hdRatio,
      unit: '-',
      numFmt: '0.00',
    },
    {
      r: 55,
      label: 'Penetrasi Stud ke Pelat Beton (≥ 50 mm)',
      sym: 'h_sc − h_h',
      sFormula: 'C16-C6',
      sResult: stringer.detailing.deckPenetration,
      cgFormula: 'D16-D6',
      cgResult: crossGirder.detailing.deckPenetration,
      unit: 'mm',
      numFmt: '0',
    },
    {
      r: 56,
      label: 'Selimut Beton di Atas Kepala Stud (≥ 50 mm)',
      sym: 't_s+h_h−h_sc',
      sFormula: 'C5+C6-C16',
      sResult: stringer.detailing.topConcreteCover,
      cgFormula: 'D5+D6-D16',
      cgResult: crossGirder.detailing.topConcreteCover,
      unit: 'mm',
      numFmt: '0',
    },
    {
      r: 57,
      label: 'Lebar Sayap Minimum Baja untuk Baris Stud',
      sym: 'b_f,min',
      sFormula: 'IF(C17<=1,2*(25+C15/2),2*(25+C15/2)+(C17-1)*4*C15)',
      sResult: stringer.detailing.bfMinRequired,
      cgFormula: 'IF(D17<=1,2*(25+D15/2),2*(25+D15/2)+(D17-1)*4*D15)',
      cgResult: crossGirder.detailing.bfMinRequired,
      unit: 'mm',
      numFmt: '0',
    },
    {
      r: 58,
      label: 'Evaluasi Otomatis 7 Syarat FHWA / AASHTO 6.10.10',
      sym: 'Status',
      sFormula: 'IF(AND(C48>=100,C53<=100,C18>=6*C15,C18<=600,C54>=4,C55>=50,C56>=50,C11>=C57),"MEMENUHI (7/7)","PERLU PENYESUAIAN")',
      sResult: stringer.allCriteriaPassed ? 'MEMENUHI (7/7)' : 'PERLU PENYESUAIAN',
      cgFormula: 'IF(AND(D48>=100,D53<=100,D18>=6*D15,D18<=600,D54>=4,D55>=50,D56>=50,D11>=D57),"MEMENUHI (7/7)","PERLU PENYESUAIAN")',
      cgResult: crossGirder.allCriteriaPassed ? 'MEMENUHI (7/7)' : 'PERLU PENYESUAIAN',
      unit: '-',
      highlight: COLORS.emeraldSoft,
      bold: true,
    },
  ];

  formulaRows.forEach((fr, idx) => {
    const row = ws2.getRow(fr.r);
    row.height = 20;
    const bg = fr.highlight ?? (idx % 2 === 1 ? COLORS.zebra : COLORS.white);
    row.getCell(1).value = fr.label;
    row.getCell(2).value = fr.sym;
    row.getCell(5).value = fr.unit;
    [1, 2, 5].forEach((cIdx) => {
      const cell = row.getCell(cIdx);
      cell.border = thinBorder;
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: Boolean(fr.bold && cIdx === 1),
        color: { argb: COLORS.textDark },
      };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: cIdx === 1 ? 'left' : 'center',
      };
    });
    setFormulaCell(row.getCell(3), fr.sFormula, fr.sResult, fr.numFmt, bg, Boolean(fr.bold));
    setFormulaCell(row.getCell(4), fr.cgFormula, fr.cgResult, fr.numFmt, bg, Boolean(fr.bold));
  });

  // ============================================================================
  // SHEET 3: SAMBUNGAN CLEAT (STRINGER-CG) & FLUSH END-PLATE (CG-RANGKA) + RUMUS
  // ============================================================================
  const ws3 = wb.addWorksheet('Sambungan Cleat & EndPlate');
  ws3.columns = [
    { width: 42 },
    { width: 16 },
    { width: 22 },
    { width: 16 },
    { width: 20 },
    { width: 20 },
    { width: 22 },
  ];

  styleSectionBanner(
    ws3,
    1,
    5,
    'A. SAMBUNGAN CLEAT SIKU GANDA (STRINGER–CG) — BAUT JIS B 1186 F10T (SEL KUNING INPUT, PUTIH RUMUS)',
    COLORS.indigoHeader
  );
  styleTableHeader(
    ws3,
    2,
    ['Parameter & Analisa Cleat 2L', 'Notasi', 'Nilai / Rumus', 'Satuan', 'Keterangan'],
    COLORS.indigoSoft,
    COLORS.indigoHeader
  );

  const cleatMechCode =
    inputs.cleat.boltMechanism === 'slip-critical'
      ? 1
      : inputs.cleat.boltMechanism === 'bearing-excluded'
        ? 2
        : 3;

  const cleatInputRows: Array<[number, string, string, number, string, string, string]> = [
    [3, 'Lebar Kaki Siku', 'b', inputs.cleat.angleLeg, 'mm', '0', 'Profil 2L'],
    [4, 'Tebal Pelat Siku', 't_a', inputs.cleat.angleThickness, 'mm', '0', 'Per kaki siku'],
    [5, 'Panjang / Tinggi Pelat Siku', 'L_c', inputs.cleat.angleLength, 'mm', '0', '≤ h − 2·tf Stringer'],
    [6, 'Mutu Leleh Siku (fy)', 'f_y,siku', inputs.cleat.angleFy, 'MPa', '0', 'BJ37 / SS400'],
    [7, 'Mutu Tarik Siku (fu)', 'f_u,siku', inputs.cleat.angleFu, 'MPa', '0', 'Kuat putus pelat siku'],
    [8, 'Diameter Baut JIS F10T', 'd_b', cleat.boltSpec.diameter, 'mm', '0', 'Fu baut = 1000 MPa'],
    [9, 'Luas Bruto 1 Baut F10T', 'A_b', cleat.boltSpec.ab, 'mm²', '0.00', 'π·d_b²/4'],
    [10, 'Gaya Prategang Minimum Baut', 'T_b', cleat.boltSpec.tbPreload, 'kN', '0.0', 'JIS B 1186 F10T'],
    [11, 'Koefisien Gesek (μ)', 'μ', inputs.cleat.slipCoefficient, '-', '0.00', '0.30 Class A / 0.50 Class B'],
    [12, 'Kode Mekanisme (1=HSFG, 2=Tumpu-X, 3=Tumpu-N)', 'Mode', cleatMechCode, '-', '0', '1, 2, atau 3'],
    [13, 'Jumlah Baris Baut Vertikal', 'n_baris', inputs.cleat.boltRows, 'bh', '0', 'Per kaki siku'],
    [14, 'Kolom Baut Sisi Web Stringer', 'n_kol,S', inputs.cleat.boltColsStringerWeb, 'bh', '0', 'Geser ganda (2 bidang)'],
    [15, 'Kolom Baut Sisi Web CG (per Kaki)', 'n_kol,CG', inputs.cleat.boltColsCgWebPerLeg, 'bh', '0', '2 kaki × kolom (1 bidang)'],
    [16, 'Jarak Vertikal Antar Baut', 'p_v', inputs.cleat.pitchVertical, 'mm', '0', 'Syarat ≥ 3·d_b'],
    [17, 'Jarak Tepi Ujung Siku', 'e_v', inputs.cleat.edgeDistVertical, 'mm', '0', 'Syarat ≥ 1,5·d_b'],
  ];

  cleatInputRows.forEach(([r, lbl, sym, val, unit, nf, note], idx) => {
    const row = ws3.getRow(r);
    row.height = 19;
    row.getCell(1).value = lbl;
    row.getCell(2).value = sym;
    row.getCell(4).value = unit;
    row.getCell(5).value = note;
    [1, 2, 4, 5].forEach((cIdx) => {
      const c = row.getCell(cIdx);
      c.border = thinBorder;
      c.font = { name: 'Calibri', size: 9.5, color: { argb: COLORS.textDark } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 1 ? COLORS.zebra : COLORS.white } };
      c.alignment = { vertical: 'middle', horizontal: cIdx === 1 || cIdx === 5 ? 'left' : 'center' };
    });
    setInputCell(row.getCell(3), val, nf);
  });

  const cleatFormulas: Array<[number, string, string, string, number | string, string, string | undefined, string?, boolean?]> = [
    [18, 'Gaya Geser Rencana Ujung Stringer', 'V_u', "'Data Teknis & Efisiensi'!C20", cleat.vuDesign, 'kN', '#,##0.0', COLORS.amberSoft, true],
    [19, 'Kuat Slip-Critical 1 Baut / 1 Bidang', 'R_ns', 'C11*C10', cleat.rnSlipPerPlane, 'kN', '0.00', COLORS.white, false],
    [20, 'Kuat Geser Tumpu 1 Baut / 1 Bidang', 'φ·R_nv', '0.8*IF(C12=3,0.38,0.48)*C9*1000/1000', cleat.rnShearBearingPerPlane, 'kN', '0.00', COLORS.white, false],
    [21, 'Kapasitas Menentukan 1 Baut / 1 Bidang', 'R_b,1', 'IF(C12=1,MIN(C19,C20),C20)', cleat.governingBoltSinglePlane, 'kN', '0.00', COLORS.skyHeader, true],
    [22, 'Jumlah Baut Sisi Web Stringer (2 Bidang)', 'N_b,S', 'C13*C14', cleat.nBoltsStringerSide, 'bh', '0', COLORS.white, false],
    [23, 'Kapasitas Baut Sisi Stringer (Geser Ganda)', 'ΣR_b,S', 'C22*2*C21', cleat.capBoltsStringerSide, 'kN', '#,##0.0', COLORS.white, false],
    [24, 'Jumlah Baut Sisi Web CG (2 Kaki, 1 Bidang)', 'N_b,CG', '2*C13*C15', cleat.nBoltsCgSide, 'bh', '0', COLORS.white, false],
    [25, 'Kapasitas Baut Sisi CG (Geser Tunggal)', 'ΣR_b,CG', 'C24*C21', cleat.capBoltsCgSide, 'kN', '#,##0.0', COLORS.white, false],
    [26, 'Kuat Geser Bruto Pelat Siku 2L', 'φ·V_g,2L', '0.58*C6*2*C5*C4/1000', cleat.capAngleGrossShear, 'kN', '#,##0.0', COLORS.white, false],
    [27, 'Rasio Kapasitas Cleat (DCR)', 'DCR', '(C18/MIN(C23,C25,C26))*100', (cleat.vuDesign / Math.min(cleat.capBoltsStringerSide, cleat.capBoltsCgSide, cleat.capAngleGrossShear)) * 100, '%', '0.0', COLORS.white, true],
    [28, 'Status Kelayakan Sambungan Cleat 2L', 'Status', 'IF(AND(C23>=C18,C25>=C18,C26>=C18,C5<=\'Data Teknis & Efisiensi\'!C10-2*\'Data Teknis & Efisiensi\'!C13),"MEMENUHI","PERLU PENYESUAIAN")', cleat.allPassed ? 'MEMENUHI' : 'PERLU PENYESUAIAN', '-', undefined, COLORS.emeraldSoft, true],
  ];

  cleatFormulas.forEach(([r, lbl, sym, f, res, unit, nf, bg, bold]) => {
    const row = ws3.getRow(r);
    row.height = 19;
    row.getCell(1).value = lbl;
    row.getCell(2).value = sym;
    row.getCell(4).value = unit;
    row.getCell(5).value = 'Rumus aktif otomatis';
    [1, 2, 4, 5].forEach((cIdx) => {
      const c = row.getCell(cIdx);
      c.border = thinBorder;
      c.font = { name: 'Calibri', size: 9.5, bold: Boolean(bold && cIdx === 1), color: { argb: COLORS.textDark } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg ?? COLORS.white } };
      c.alignment = { vertical: 'middle', horizontal: cIdx === 1 || cIdx === 5 ? 'left' : 'center' };
    });
    setFormulaCell(row.getCell(3), f, res, nf, bg ?? COLORS.white, Boolean(bold));
  });

  // Bagian B: Flush End-Plate CG-Rangka Utama (2 Kondisi Analisa)
  const epStart = 30;
  styleSectionBanner(
    ws3,
    epStart,
    7,
    'B. SAMBUNGAN FLUSH END-PLATE (CROSS GIRDER–RANGKA UTAMA, BAUT ANTAR FLANGE — KONDISI 1 SHEAR & KONDISI 2 SHEAR+MOMEN)',
    COLORS.tealHeader
  );
  styleTableHeader(
    ws3,
    epStart + 1,
    ['Parameter & Analisa Flush End-Plate', 'Notasi', 'Nilai / Rumus', 'Satuan', 'Baris Baut', 'Lengan y_i (mm)', 'Tarik T_b,i (kN)'],
    COLORS.tealSoft,
    COLORS.tealHeader
  );

  const epMechCode =
    inputs.endPlate.boltMechanism === 'slip-critical'
      ? 1
      : inputs.endPlate.boltMechanism === 'bearing-excluded'
        ? 2
        : 3;

  const epInputs: Array<[number, string, string, number, string, string]> = [
    [32, 'Lebar Pelat End-Plate', 'b_p', inputs.endPlate.plateWidth, 'mm', '0'],
    [33, 'Tinggi Pelat Flush End-Plate (≤ h_CG)', 'h_p', inputs.endPlate.plateHeight, 'mm', '0'],
    [34, 'Tebal Pelat End-Plate', 't_p', inputs.endPlate.plateThickness, 'mm', '0'],
    [35, 'Mutu Leleh Pelat End-Plate', 'f_y,p', inputs.endPlate.plateFy, 'MPa', '0'],
    [36, 'Diameter Baut JIS F10T', 'd_b', ep.boltSpec.diameter, 'mm', '0'],
    [37, 'Luas Bruto 1 Baut F10T', 'A_b', ep.boltSpec.ab, 'mm²', '0.00'],
    [38, 'Gaya Prategang Minimum Baut', 'T_b', ep.boltSpec.tbPreload, 'kN', '0.0'],
    [39, 'Koefisien Gesek (μ)', 'μ', inputs.endPlate.slipCoefficient, '-', '0.00'],
    [40, 'Kode Mekanisme (1=HSFG, 2=Tumpu-X, 3=Tumpu-N)', 'Mode', epMechCode, '-', '0'],
    [41, 'Jumlah Kolom Baut Melintang', 'n_kol', inputs.endPlate.boltColumns, 'bh', '0'],
    [42, 'Jumlah Baris Baut (Antar Flange)', 'n_baris', inputs.endPlate.boltRowsBetweenFlanges, 'bh', '0'],
    [43, 'Gauge Horizontal Baut', 'g', inputs.endPlate.gaugeHorizontal, 'mm', '0'],
    [44, 'Jarak Baris Atas ke Flange Atas', 'p_f,atas', inputs.endPlate.topFlangeClearance, 'mm', '0'],
    [45, 'Pitch Vertikal Antar Baris Baut', 'p_v', inputs.endPlate.boltPitchVertical, 'mm', '0'],
    [46, 'Kaki Las Sudut Web ke End-Plate', 'a_w', inputs.endPlate.weldWebLeg, 'mm', '0'],
    [47, 'Kaki Las Sudut Flange ke End-Plate', 'a_f', inputs.endPlate.weldFlangeLeg, 'mm', '0'],
    [48, 'Kuat Tarik Elektroda Las (E70XX)', 'F_EXX', inputs.endPlate.weldFu, 'MPa', '0'],
    [49, 'Momen Ujung CG Kondisi 2 (Shear + Momen)', 'M_u', inputs.endPlate.endMomentMu, 'kNm', '#,##0.0'],
  ];

  epInputs.forEach(([r, lbl, sym, val, unit, nf], idx) => {
    const row = ws3.getRow(r);
    row.height = 19;
    row.getCell(1).value = lbl;
    row.getCell(2).value = sym;
    row.getCell(4).value = unit;
    [1, 2, 4].forEach((cIdx) => {
      const c = row.getCell(cIdx);
      c.border = thinBorder;
      c.font = { name: 'Calibri', size: 9.5, color: { argb: COLORS.textDark } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 1 ? COLORS.zebra : COLORS.white } };
      c.alignment = { vertical: 'middle', horizontal: cIdx === 1 ? 'left' : 'center' };
    });
    setInputCell(row.getCell(3), val, nf);
  });

  // Tabel Distribusi Lengan & Gaya Tarik Baut per Baris di Kolom E-G (Baris 32..47, maks 16 baris baut)
  const maxEpRows = 16;
  for (let i = 0; i < maxEpRows; i++) {
    const r = 32 + i;
    const row = ws3.getRow(r);
    const active = i < inputs.endPlate.boltRowsBetweenFlanges;
    const leverArmFormula = `IF(${i + 1}<=$C$42, MAX(0, 'Data Teknis & Efisiensi'!$D$10 - 1.5*'Data Teknis & Efisiensi'!$D$13 - $C$44 - ${i}*$C$45), 0)`;
    const leverVal = active ? (ep.rowDemands[i]?.leverArmY ?? 0) : 0;
    const tensionFormula = `IF(${i + 1}<=$C$42, ($C$49*1000000*F${r})/MAX(1, $C$41*SUMPRODUCT($F$32:$F$47,$F$32:$F$47))/1000, 0)`;
    const tensionVal = active ? (ep.rowDemands[i]?.tensionPerBolt ?? 0) : 0;

    row.getCell(5).value = `Baris ${i + 1}`;
    row.getCell(5).border = thinBorder;
    row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(5).font = { name: 'Calibri', size: 9, color: { argb: active ? COLORS.textDark : COLORS.textMuted } };
    setFormulaCell(row.getCell(6), leverArmFormula, leverVal, '0.0', active ? COLORS.white : COLORS.zebra);
    setFormulaCell(row.getCell(7), tensionFormula, tensionVal, '0.00', active ? COLORS.amberSoft : COLORS.zebra);
  }

  const epFormulas: Array<[number, string, string, string, number | string, string, string?, string?, boolean?]> = [
    [50, 'Gaya Geser Ujung CG (Kondisi 1 & 2)', 'V_u,CG', "'Data Teknis & Efisiensi'!D20", inputs.crossGirderVuMax, 'kN', '#,##0.0', COLORS.amberSoft, true],
    [51, 'Total Baut End-Plate Antar Flange', 'N_total', 'C41*C42', ep.totalBolts, 'bh', '0', COLORS.white, false],
    [52, 'Sisa Jarak Baris Bawah ke Flange Bawah', 'p_f,bawah', "('Data Teknis & Efisiensi'!D10-2*'Data Teknis & Efisiensi'!D13)-(C44+(C42-1)*C45)", ep.bottomClearanceToFlange, 'mm', '0.0', COLORS.white, false],
    [53, 'Validasi Baut di Antara Flange Atas & Bawah', 'Cek Posisi', 'IF(AND(C44>=C36+15,C52>=C36+15,C33<=\'Data Teknis & Efisiensi\'!D10),"VALID ANTAR FLANGE","MELEBIHI FLANGE")', ep.boltsStrictlyBetweenFlangesOk ? 'VALID ANTAR FLANGE' : 'MELEBIHI FLANGE', '-', undefined, COLORS.emeraldSoft, true],
    [54, 'Kuat Slip-Critical 1 Baut (HSFG)', 'R_ns', 'C39*C38', ep.condition1ShearOnly.effectiveSlipPerBolt, 'kN', '0.00', COLORS.white, false],
    [55, 'Kuat Geser Tumpu 1 Baut F10T', 'φ_s·R_nv', '0.8*IF(C40=3,0.38,0.48)*C37*1000/1000', ep.condition1ShearOnly.boltShearCapacity, 'kN', '0.00', COLORS.white, false],
    [56, 'Kuat Tarik 1 Baut F10T (SNI φ=0,75)', 'φ_t·R_nt', '0.75*0.75*C37*1000/1000', ep.condition1ShearOnly.boltTensionCapacity, 'kN', '0.00', COLORS.white, false],
    [57, 'KONDISI 1 (Shear Only) — Geser per Baut', 'V_b,K1', 'C50/C51', ep.condition1ShearOnly.shearPerBolt, 'kN', '0.00', COLORS.skyHeader, false],
    [58, 'KONDISI 1 (Shear Only) — DCR Baut', 'DCR_K1', '(C57/IF(C40=1,MIN(C54,C55),C55))*100', ep.condition1ShearOnly.combinedInteractionRatio * 100, '%', '0.0', COLORS.skyHeader, true],
    [59, 'KONDISI 1 (Shear Only) — Status', 'Status K1', 'IF(C58<=100,"MEMENUHI","TIDAK MEMENUHI")', ep.condition1ShearOnly.passed ? 'MEMENUHI' : 'TIDAK MEMENUHI', '-', undefined, COLORS.emeraldSoft, true],
    [60, 'KONDISI 2 (Shear+Momen) — Tarik Maks Baris Atas', 'T_b,maks', 'MAX(G32:G47)', ep.condition2ShearMoment.maxTensionPerBolt, 'kN', '0.00', COLORS.amberSoft, false],
    [61, 'KONDISI 2 (Shear+Momen) — Rasio Interaksi / Slip', 'IR_K2', 'MAX(SQRT((C57/C55)^2+(C60/C56)^2),IF(C40=1,C57/MAX(0.1,C54*MAX(0,1-C60/(1.13*C38))),0))', ep.condition2ShearMoment.combinedInteractionRatio, '-', '0.00', COLORS.amberSoft, true],
    [62, 'KONDISI 2 — Tebal Minimum Pelat (Yield-Line)', 't_p,req', "SQRT((4*((C41/2)*C60*1000)*MAX(12,(C43-'Data Teknis & Efisiensi'!D12)/2-0.8*C46))/MAX(1,MIN(C45,PI()*MAX(12,(C43-'Data Teknis & Efisiensi'!D12)/2-0.8*C46)+2*C44)*0.9*C35))", ep.condition2ShearMoment.requiredPlateThickness, 'mm', '0.0', COLORS.amberSoft, false],
    [63, 'KONDISI 2 — Kuat Las Web-ke-EndPlate (SNI φ=0,75)', 'φ·R_w,web', "0.75*0.6*C48*0.707*C46*2*('Data Teknis & Efisiensi'!D10-2*'Data Teknis & Efisiensi'!D13)/1000", ep.capWebWeldShear, 'kN', '#,##0.0', COLORS.white, false],
    [64, 'KONDISI 2 — Kuat Las Flange-ke-EndPlate (SNI φ=0,75)', 'φ·R_w,flg', "0.75*0.6*C48*0.707*C47*(2*'Data Teknis & Efisiensi'!D11-'Data Teknis & Efisiensi'!D12)/1000", ep.capFlangeWeldTension, 'kN', '#,##0.0', COLORS.white, false],
    [65, 'KONDISI 2 (Shear+Momen) — Status Akhir', 'Status K2', 'IF(AND(C61<=1,C34>=C62,C63>=C50,C64>=(C49*1000)/MAX(100,\'Data Teknis & Efisiensi\'!D10-\'Data Teknis & Efisiensi\'!D13)),"MEMENUHI","TIDAK MEMENUHI")', ep.condition2ShearMoment.passed ? 'MEMENUHI' : 'TIDAK MEMENUHI', '-', undefined, COLORS.emeraldSoft, true],
  ];

  epFormulas.forEach(([r, lbl, sym, f, res, unit, nf, bg, bold]) => {
    const row = ws3.getRow(r);
    row.height = 19;
    row.getCell(1).value = lbl;
    row.getCell(2).value = sym;
    row.getCell(4).value = unit;
    [1, 2, 4].forEach((cIdx) => {
      const c = row.getCell(cIdx);
      c.border = thinBorder;
      c.font = { name: 'Calibri', size: 9.5, bold: Boolean(bold && cIdx === 1), color: { argb: COLORS.textDark } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg ?? COLORS.white } };
      c.alignment = { vertical: 'middle', horizontal: cIdx === 1 ? 'left' : 'center' };
    });
    setFormulaCell(row.getCell(3), f, res, nf, bg ?? COLORS.white, Boolean(bold));
  });

  // ============================================================================
  // SHEET 1: POPULASI RINGKASAN EKSEKUTIF & VERIFIKASI ENGINEER (TERTAUT RUMUS)
  // ============================================================================
  ws1.columns = [
    { width: 38 },
    { width: 22 },
    { width: 22 },
    { width: 14 },
    { width: 28 },
    { width: 22 },
  ];

  for (let r = 1; r <= 4; r++) {
    ws1.getRow(r).height = 22;
    for (let c = 1; c <= 6; c++) {
      ws1.getRow(r).getCell(c).border = thinBorder;
    }
  }
  ws1.mergeCells('A1:B4');
  if (logoImageId !== null && logoImg) {
    const targetH = 70;
    const targetW = Math.round((logoImg.width / logoImg.height) * targetH);
    ws1.addImage(logoImageId, {
      tl: { col: 0.15, row: 0.25 },
      ext: { width: targetW, height: targetH },
    });
  }

  ws1.mergeCells('C1:F2');
  const titleCell = ws1.getCell('C1');
  titleCell.value = 'LAPORAN ANALISA SHEAR CONNECTOR & SAMBUNGAN BAJA JEMBATAN RANGKA';
  titleCell.font = { name: 'Calibri', size: 12.5, bold: true, color: { argb: COLORS.white } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.bukakaNavy } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws1.mergeCells('C3:F3');
  const subTitleCell = ws1.getCell('C3');
  subTitleCell.value = 'PT. Bukaka Teknik Utama · Rumus Sel Aktif · Acuan AASHTO LRFD (FHWA Step 5.10) & SNI 1729:2020';
  subTitleCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.bukakaDark } };
  subTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.skyHeader } };
  subTitleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws1.mergeCells('C4:F4');
  const metaCell = ws1.getCell('C4');
  metaCell.value = `Tanggal: ${todayStr}  |  Edit sel kuning pada sheet "Data Teknis & Efisiensi" dan "Sambungan Cleat & EndPlate" untuk hitung ulang otomatis.`;
  metaCell.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: COLORS.textMuted } };
  metaCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.zebra } };
  metaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws1.getRow(5).height = 8;
  ws1.mergeCells('A6:F7');
  ws1.getRow(6).height = 22;
  ws1.getRow(7).height = 22;
  const verdictCell = ws1.getCell('A6');
  const overallFormula = `IF(AND('Data Teknis & Efisiensi'!C58="MEMENUHI (7/7)",'Data Teknis & Efisiensi'!D58="MEMENUHI (7/7)",'Sambungan Cleat & EndPlate'!C28="MEMENUHI",'Sambungan Cleat & EndPlate'!C53="VALID ANTAR FLANGE",'Sambungan Cleat & EndPlate'!C59="MEMENUHI",'Sambungan Cleat & EndPlate'!C65="MEMENUHI"),"KESIMPULAN: SELURUH SYARAT SHEAR CONNECTOR & SAMBUNGAN TERPENUHI","KESIMPULAN: BELUM SELURUH SYARAT TERPENUHI — PERIKSA SHEET TEKNIS")`;
  verdictCell.value = {
    formula: overallFormula,
    result: analysis.overallPassed
      ? 'KESIMPULAN: SELURUH SYARAT SHEAR CONNECTOR & SAMBUNGAN TERPENUHI'
      : 'KESIMPULAN: BELUM SELURUH SYARAT TERPENUHI — PERIKSA SHEET TEKNIS',
  };
  verdictCell.font = { name: 'Calibri', size: 11.5, bold: true, color: { argb: COLORS.white } };
  verdictCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: analysis.overallPassed ? COLORS.emeraldHeader : COLORS.roseHeader },
  };
  verdictCell.alignment = { vertical: 'middle', horizontal: 'center' };
  for (let r = 6; r <= 7; r++) {
    for (let c = 1; c <= 6; c++) ws1.getRow(r).getCell(c).border = thinBorder;
  }

  ws1.getRow(8).height = 8;
  styleSectionBanner(ws1, 9, 6, '1. RINGKASAN KINERJA UTAMA (TERTAUT LANGSUNG KE RUMUS EXCEL)', COLORS.bukakaNavy);
  styleTableHeader(ws1, 10, ['Item Analisa', 'Stringer', 'Cross Girder', 'Satuan', 'Keterangan', 'Status Otomatis']);

  const summaryLinks: Array<{
    r: number;
    label: string;
    sFormula: string;
    sRes: number | string;
    cgFormula: string;
    cgRes: number | string;
    unit: string;
    note: string;
    stFormula: string;
    stRes: string;
    nf?: string;
    bg?: string;
  }> = [
    {
      r: 11,
      label: 'Gaya Geser Rencana Tumpuan (V_u,maks)',
      sFormula: "'Data Teknis & Efisiensi'!C20",
      sRes: inputs.stringerVuMax,
      cgFormula: "'Data Teknis & Efisiensi'!D20",
      cgRes: inputs.crossGirderVuMax,
      unit: 'kN',
      note: 'Input langsung gaya geser ultimit',
      stFormula: '"TERINPUT"',
      stRes: 'TERINPUT',
      nf: '#,##0.0',
    },
    {
      r: 12,
      label: 'Aliran Geser Maksimum (q_maks)',
      sFormula: "'Data Teknis & Efisiensi'!C38",
      sRes: stringer.maxShearFlow,
      cgFormula: "'Data Teknis & Efisiensi'!D38",
      cgRes: crossGirder.maxShearFlow,
      unit: 'kN/m',
      note: 'q = V_u · Q_slab / I_tr',
      stFormula: '"TERHITUNG"',
      stRes: 'TERHITUNG',
      nf: '#,##0.00',
      bg: COLORS.amberSoft,
    },
    {
      r: 13,
      label: 'Kapasitas Rencana 1 Studbolt (Q_r)',
      sFormula: "'Data Teknis & Efisiensi'!C42",
      sRes: stringer.qrFactored,
      cgFormula: "'Data Teknis & Efisiensi'!D42",
      cgRes: crossGirder.qrFactored,
      unit: 'kN/bh',
      note: 'SNI 1729 I8.2a (Rp=0,75) & AASHTO 6.10.10.4.3',
      stFormula: '"OK"',
      stRes: 'OK',
      nf: '0.00',
    },
    {
      r: 14,
      label: 'Derajat Aksi Komposit (η_komposit)',
      sFormula: "'Data Teknis & Efisiensi'!C48",
      sRes: stringer.compositeDegreePct,
      cgFormula: "'Data Teknis & Efisiensi'!D48",
      cgRes: crossGirder.compositeDegreePct,
      unit: '%',
      note: 'Syarat Full Komposit ≥ 100%',
      stFormula: `IF(AND('Data Teknis & Efisiensi'!C48>=100,'Data Teknis & Efisiensi'!D48>=100),"FULL KOMPOSIT","KURANG / PARSIAL")`,
      stRes: stringer.compositeDegreePct >= 100 && crossGirder.compositeDegreePct >= 100 ? 'FULL KOMPOSIT' : 'KURANG / PARSIAL',
      nf: '0.0',
    },
    {
      r: 15,
      label: 'Rasio Tegangan Fatik Studbolt',
      sFormula: "'Data Teknis & Efisiensi'!C53",
      sRes: stringer.fatigueRatioPct,
      cgFormula: "'Data Teknis & Efisiensi'!D53",
      cgRes: crossGirder.fatigueRatioPct,
      unit: '%',
      note: 'Syarat AASHTO 6.10.10.2 ≤ 100%',
      stFormula: `IF(AND('Data Teknis & Efisiensi'!C53<=100,'Data Teknis & Efisiensi'!D53<=100),"AMAN FATIK","MELEBIHI FATIK")`,
      stRes: stringer.fatigueRatioPct <= 100 && crossGirder.fatigueRatioPct <= 100 ? 'AMAN FATIK' : 'MELEBIHI FATIK',
      nf: '0.0',
    },
    {
      r: 16,
      label: 'Cleat 2L Stringer–CG (DCR Baut F10T)',
      sFormula: "'Sambungan Cleat & EndPlate'!C27",
      sRes: cleat.dcrPct,
      cgFormula: '"—"',
      cgRes: '—',
      unit: '%',
      note: 'Sisi Stringer 2 bidang & CG 1 bidang',
      stFormula: "'Sambungan Cleat & EndPlate'!C28",
      stRes: cleat.allPassed ? 'MEMENUHI' : 'PERLU PENYESUAIAN',
      nf: '0.0',
      bg: COLORS.indigoSoft,
    },
    {
      r: 17,
      label: 'Flush End-Plate CG — Kondisi 1 (Shear Only)',
      sFormula: '"—"',
      sRes: '—',
      cgFormula: "'Sambungan Cleat & EndPlate'!C58",
      cgRes: ep.condition1ShearOnly.combinedInteractionRatio * 100,
      unit: '%',
      note: 'Baut hanya di antara flange atas & bawah',
      stFormula: "'Sambungan Cleat & EndPlate'!C59",
      stRes: ep.condition1ShearOnly.passed ? 'MEMENUHI' : 'TIDAK MEMENUHI',
      nf: '0.0',
      bg: COLORS.skyHeader,
    },
    {
      r: 18,
      label: 'Flush End-Plate CG — Kondisi 2 (Shear+Momen)',
      sFormula: '"—"',
      sRes: '—',
      cgFormula: "'Sambungan Cleat & EndPlate'!C61*100",
      cgRes: ep.condition2ShearMoment.combinedInteractionRatio * 100,
      unit: '%',
      note: 'Interaksi V+T, Yield-line t_p & Las',
      stFormula: "'Sambungan Cleat & EndPlate'!C65",
      stRes: ep.condition2ShearMoment.passed ? 'MEMENUHI' : 'TIDAK MEMENUHI',
      nf: '0.0',
      bg: COLORS.tealSoft,
    },
  ];

  summaryLinks.forEach((sl, idx) => {
    const row = ws1.getRow(sl.r);
    row.height = 20;
    const bg = sl.bg ?? (idx % 2 === 1 ? COLORS.zebra : COLORS.white);
    row.getCell(1).value = sl.label;
    row.getCell(4).value = sl.unit;
    row.getCell(5).value = sl.note;
    [1, 4, 5].forEach((cIdx) => {
      const c = row.getCell(cIdx);
      c.border = thinBorder;
      c.font = { name: 'Calibri', size: 10, bold: cIdx === 1, color: { argb: COLORS.textDark } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      c.alignment = { vertical: 'middle', horizontal: cIdx === 4 ? 'center' : 'left' };
    });
    setFormulaCell(row.getCell(2), sl.sFormula, sl.sRes, typeof sl.sRes === 'number' ? sl.nf : undefined, bg, true);
    setFormulaCell(row.getCell(3), sl.cgFormula, sl.cgRes, typeof sl.cgRes === 'number' ? sl.nf : undefined, bg, true);
    setFormulaCell(row.getCell(6), sl.stFormula, sl.stRes, undefined, COLORS.emeraldSoft, true);
  });

  // Blok Verifikasi Wajib Engineer Berwenang di Sheet 1
  const verStart = 20;
  const isVerOk =
    inputs.verification.isVerified &&
    inputs.verification.engineerName.trim().length > 0 &&
    inputs.verification.licenseNumber.trim().length > 0;
  styleSectionBanner(
    ws1,
    verStart,
    6,
    '2. LEMBAR VERIFIKASI PEMBEBANAN & PENGESAHAN ENGINEER BERWENANG',
    isVerOk ? COLORS.emeraldHeader : COLORS.amberHeader
  );

  const verRows: Array<[string, string, string, string]> = [
    ['Status Verifikasi Pembebanan', isVerOk ? 'TERVERIFIKASI ENGINEER BERWENANG' : 'MENUNGGU VERIFIKASI ENGINEER BERWENANG', 'Tanggal Verifikasi', inputs.verification.verificationDate || todayStr],
    ['Nama Engineer Berwenang', inputs.verification.engineerName || '(Belum diisi — Wajib diverifikasi)', 'No. Registrasi SKK / SKA', inputs.verification.licenseNumber || '(Belum diisi)'],
    ['Instansi / Divisi Pemeriksa', inputs.verification.organization || 'PT. Bukaka Teknik Utama', 'Catatan Pemeriksaan', inputs.verification.notes || '-'],
  ];

  verRows.forEach(([l1, v1, l2, v2], i) => {
    const r = verStart + 1 + i;
    const row = ws1.getRow(r);
    row.height = 22;
    row.getCell(1).value = l1;
    ws1.mergeCells(r, 2, r, 3);
    row.getCell(2).value = v1;
    row.getCell(4).value = l2;
    ws1.mergeCells(r, 5, r, 6);
    row.getCell(5).value = v2;
    for (let c = 1; c <= 6; c++) {
      const cell = row.getCell(c);
      cell.border = thinBorder;
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: c === 2 || c === 1 || c === 4,
        color: { argb: i === 0 && c === 2 ? (isVerOk ? COLORS.emeraldHeader : COLORS.roseHeader) : COLORS.textDark },
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: i === 0 && c === 2 ? (isVerOk ? COLORS.emeraldSoft : COLORS.roseSoft) : COLORS.white },
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    }
  });

  // ============================================================================
  // SHEET 4: UJI KONSISTENSI SNI VS AASHTO (DENGAN RUMUS SEL AKTIF)
  // ============================================================================
  const ws4 = wb.addWorksheet('Uji Konsistensi SNI-AASHTO');
  ws4.columns = [
    { width: 32 },
    { width: 28 },
    { width: 26 },
    { width: 20 },
    { width: 20 },
    { width: 16 },
    { width: 34 },
  ];

  styleSectionBanner(
    ws4,
    1,
    7,
    'UJI KONSISTENSI RUMUS & PARAMETER: AASHTO LRFD VS SNI 1729:2020 / SNI 2847:2019',
    COLORS.amberHeader
  );
  styleTableHeader(
    ws4,
    2,
    ['Topik Audit', 'Aturan AASHTO LRFD', 'Aturan SNI', 'Nilai AASHTO', 'Nilai SNI', 'Selisih (%)', 'Catatan Teknis'],
    COLORS.amberSoft,
    COLORS.amberHeader
  );

  const consFormulas: Array<[number, string, string, string, string, number, string, number, string, number, string]> = [
    [
      3,
      'Modulus Elastisitas Beton (Ec, MPa)',
      'AASHTO 5.4.2.4 (wc=2400)',
      'SNI 2847: 4700√f\'_c (dipakai)',
      "0.043*(2400^1.5)*SQRT('Data Teknis & Efisiensi'!C7)",
      0.043 * Math.pow(2400, 1.5) * Math.sqrt(inputs.fc),
      "'Data Teknis & Efisiensi'!C26",
      analysis.ecConcrete,
      '((D3-E3)/E3)*100',
      ((0.043 * Math.pow(2400, 1.5) * Math.sqrt(inputs.fc) - analysis.ecConcrete) / analysis.ecConcrete) * 100,
      'SNI 4700√f\'_c sedikit lebih konservatif (~7%) dibanding AASHTO.',
    ],
    [
      4,
      'Kuat Rencana 1 Studbolt Stringer (kN) — Dipakai SNI Rp=0,75',
      'AASHTO 6.10.10.4.3 (0,85·min)',
      'SNI 1729 I8.2a (Rp=0,75 — AKTIF)',
      "0.85*MIN('Data Teknis & Efisiensi'!C40,'Data Teknis & Efisiensi'!C41)",
      0.85 * Math.min(stringer.qnConcrete, stringer.qnSteel),
      "'Data Teknis & Efisiensi'!C42",
      stringer.qrFactored,
      '((E4-D4)/D4)*100',
      ((stringer.qrFactored - 0.85 * Math.min(stringer.qnConcrete, stringer.qnSteel)) / (0.85 * Math.min(stringer.qnConcrete, stringer.qnSteel))) * 100,
      'Aplikasi langsung mengikuti batasan SNI I8.2a (Rp=0,75) yang lebih konservatif dari AASHTO.',
    ],
    [
      5,
      'Lebar Efektif Stringer b_eff (mm)',
      'AASHTO 4.6.2.6.1 (S_s)',
      'SNI 1729 I3.1a: min(L/4, S)',
      "'Data Teknis & Efisiensi'!C4*1000",
      inputs.stringerSpacing * 1000,
      "'Data Teknis & Efisiensi'!C30",
      stringer.section.effectiveWidth,
      '((D5-E5)/E5)*100',
      ((inputs.stringerSpacing * 1000 - stringer.section.effectiveWidth) / stringer.section.effectiveWidth) * 100,
      'Nilai terpakai mengambil batas minimum SNI sehingga aman terhadap kedua standar.',
    ],
    [
      6,
      'Kuat Geser Tumpu Baut F10T (kN/bidang)',
      'AASHTO 6.13.2.7 (0,80×0,48·Fu — AKTIF)',
      'SNI 1729 J3.2 (0,75×0,563·Fu)',
      "0.80*0.48*'Sambungan Cleat & EndPlate'!C9*1000/1000",
      (0.80 * 0.48 * cleat.boltSpec.ab * 1000) / 1000,
      "0.75*0.563*'Sambungan Cleat & EndPlate'!C9*1000/1000",
      (0.75 * 0.563 * cleat.boltSpec.ab * 1000) / 1000,
      '((E6-D6)/D6)*100',
      ((0.75 * 0.563 - 0.80 * 0.48) / (0.80 * 0.48)) * 100,
      'Geser baut tetap memakai AASHTO (0,384·Fu) yang lebih konservatif; tarik baut & las memakai SNI φ=0,75.',
    ],
    [
      7,
      'Kuat Tarik 1 Baut F10T (kN) — Dipakai SNI φ=0,75',
      'AASHTO 6.13.2.10 (0,80×0,76·Fu)',
      'SNI 1729 J3.2 (0,75×0,75·Fu — AKTIF)',
      "0.80*0.76*'Sambungan Cleat & EndPlate'!C37*1000/1000",
      (0.80 * 0.76 * ep.boltSpec.ab * 1000) / 1000,
      "'Sambungan Cleat & EndPlate'!C56",
      ep.condition1ShearOnly.boltTensionCapacity,
      '((E7-D7)/D7)*100',
      ((0.75 * 0.75 - 0.80 * 0.76) / (0.80 * 0.76)) * 100,
      'Tarik baut & las sudut memakai SNI φ=0,75 yang ~7,5% lebih konservatif dibanding AASHTO φ=0,80.',
    ],
    [
      8,
      'Kuat Slip-Critical Baut F10T (kN/bidang)',
      'AASHTO 6.13.2.8 (μ·Tb — AKTIF)',
      'SNI 1729 J3.8 (μ·1,13·Tb)',
      "'Sambungan Cleat & EndPlate'!C19",
      cleat.rnSlipPerPlane,
      "'Sambungan Cleat & EndPlate'!C19*1.13",
      cleat.rnSlipPerPlane * 1.13,
      '((E8-D8)/D8)*100',
      13.0,
      'AASHTO tanpa faktor D_u=1,13 sehingga lebih konservatif (+13% lebih aman di SNI).',
    ],
  ];

  consFormulas.forEach(([r, top, ar, sr, fA, rA, fS, rS, fD, rD, note], idx) => {
    const row = ws4.getRow(r);
    row.height = 30;
    row.getCell(1).value = top;
    row.getCell(2).value = ar;
    row.getCell(3).value = sr;
    row.getCell(7).value = note;
    [1, 2, 3, 7].forEach((cIdx) => {
      const c = row.getCell(cIdx);
      c.border = thinBorder;
      c.font = { name: 'Calibri', size: 9.5, bold: cIdx === 1, color: { argb: COLORS.textDark } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 1 ? COLORS.zebra : COLORS.white } };
      c.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    });
    setFormulaCell(row.getCell(4), fA, rA, '#,##0.0', COLORS.white);
    setFormulaCell(row.getCell(5), fS, rS, '#,##0.0', COLORS.white);
    setFormulaCell(row.getCell(6), fD, rD, '+0.0;-0.0;0.0', COLORS.amberSoft, true);
  });

  // ============================================================================
  // SHEET 5: DIAGRAM & SKEMA VISUAL (GAMBAR EMBEDDED)
  // ============================================================================
  const ws5 = wb.addWorksheet('Diagram & Skema Visual', {
    views: [{ showGridLines: false }],
  });
  ws5.columns = [
    { width: 20 },
    { width: 20 },
    { width: 20 },
    { width: 20 },
    { width: 20 },
    { width: 20 },
  ];

  ws5.getRow(1).height = 24;
  ws5.getRow(2).height = 24;
  ws5.getRow(3).height = 24;
  if (logoImageId !== null && logoImg) {
    const targetH = 56;
    const targetW = Math.round((logoImg.width / logoImg.height) * targetH);
    ws5.addImage(logoImageId, {
      tl: { col: 0.1, row: 0.15 },
      ext: { width: targetW, height: targetH },
    });
  }
  ws5.mergeCells('C1:F3');
  const vTitle = ws5.getCell('C1');
  vTitle.value =
    'DOKUMENTASI VISUAL: DIAGRAM GAYA GESER, PENAMPANG KOMPOSIT & SAMBUNGAN BAUT F10T\nPT. BUKAKA TEKNIK UTAMA';
  vTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: COLORS.white } };
  vTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.bukakaNavy } };
  vTitle.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

  let imgRow = 5;
  const placeVisualBlock = (
    title: string,
    bannerColor: string,
    img: RasterizedImage | null,
    targetW: number
  ) => {
    styleSectionBanner(ws5, imgRow, 6, title, bannerColor);
    imgRow += 1;
    if (img) {
      const imgId = wb.addImage({ buffer: img.buffer, extension: 'png' });
      const aspect = img.height / img.width;
      const targetH = Math.round(targetW * aspect);
      const rowSpan = Math.ceil(targetH / 20) + 1;
      for (let k = 0; k < rowSpan; k++) {
        ws5.getRow(imgRow + k).height = 20;
      }
      ws5.addImage(imgId, {
        tl: { col: 0.15, row: imgRow - 0.85 },
        ext: { width: targetW, height: targetH },
      });
      imgRow += rowSpan + 1;
    } else {
      ws5.mergeCells(imgRow, 1, imgRow, 6);
      ws5.getCell(imgRow, 1).value =
        'Visual grafik tidak terpasang di viewport saat ekspor (aktifkan mode "Keduanya" di Diagram Geser untuk menyertakan semua grafik).';
      ws5.getCell(imgRow, 1).font = {
        name: 'Calibri',
        size: 10,
        italic: true,
        color: { argb: COLORS.textMuted },
      };
      imgRow += 2;
    }
  };

  placeVisualBlock(`A. DIAGRAM GAYA GESER & ALIRAN GESER — STRINGER (${stringer.section.profile.label})`, COLORS.skyAccent, sfdStringer, 660);
  placeVisualBlock(`B. DIAGRAM GAYA GESER & ALIRAN GESER — CROSS GIRDER (${crossGirder.section.profile.label})`, COLORS.tealHeader, sfdCG, 660);
  placeVisualBlock(`C. POTONGAN MELINTANG KOMPOSIT — STRINGER (b_eff = ${fmt(stringer.section.effectiveWidth, 0)} mm)`, COLORS.indigoHeader, csStringer, 460);
  placeVisualBlock(`D. POTONGAN MEMANJANG KOMPOSIT — STRINGER (L = ${fmt(stringer.span, 2)} m)`, COLORS.indigoHeader, lgStringer, 680);
  placeVisualBlock(`E. POTONGAN MELINTANG KOMPOSIT — CROSS GIRDER (b_eff = ${fmt(crossGirder.section.effectiveWidth, 0)} mm)`, COLORS.amberHeader, csCG, 460);
  placeVisualBlock(`F. POTONGAN MEMANJANG KOMPOSIT — CROSS GIRDER (L = ${fmt(crossGirder.span, 2)} m)`, COLORS.amberHeader, lgCG, 680);
  placeVisualBlock(`G. SKEMA SAMBUNGAN CLEAT SIKU 2L STRINGER–CG (BAUT M${cleat.boltSpec.diameter} F10T)`, COLORS.bukakaNavy, connCleat, 560);
  placeVisualBlock(`H. SKEMA FLUSH END-PLATE CG–RANGKA UTAMA (KONDISI 1 & 2, BAUT ANTAR FLANGE)`, COLORS.tealHeader, connEndPlate, 640);

  // ============================================================================
  // SHEET 6: REFERENSI PASAL AASHTO LRFD
  // ============================================================================
  const ws6 = wb.addWorksheet('Referensi Pasal AASHTO');
  ws6.columns = [
    { width: 28 },
    { width: 14 },
    { width: 32 },
    { width: 42 },
    { width: 34 },
    { width: 36 },
  ];

  styleSectionBanner(
    ws6,
    1,
    6,
    'REFERENSI PERHITUNGAN & PASAL-PASAL AASHTO LRFD / FHWA STEP 5.10 / SNI 1729:2020',
    COLORS.bukakaNavy
  );
  styleTableHeader(
    ws6,
    2,
    ['Pasal Rujukan', 'Kategori', 'Topik Perhitungan', 'Rumus / Persamaan Utama', 'Ketentuan Standar', 'Hasil Evaluasi Proyek'],
    COLORS.skyHeader,
    COLORS.bukakaDark
  );

  const aashtoItems = buildAashtoArticleList(inputs, analysis);
  aashtoItems.forEach((item, idx) => {
    const row = ws6.getRow(3 + idx);
    row.height = 38;
    const vals = [
      item.code,
      item.category,
      item.title,
      item.formula,
      item.requirement,
      item.liveValue,
    ];
    vals.forEach((v, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = v;
      cell.border = thinBorder;
      cell.font = {
        name: cIdx === 3 ? 'Consolas' : 'Calibri',
        size: 9.5,
        bold: cIdx === 0 || cIdx === 1,
        color: { argb: COLORS.textDark },
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 1 ? COLORS.zebra : COLORS.white },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: cIdx === 1 ? 'center' : 'left',
        wrapText: true,
      };
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  downloadBlob(blob, 'Report-Shear-Connector-Bukaka.xlsx');
}

export async function exportFormattedHtmlReport(
  inputs: BridgeInputs,
  analysis: BridgeAnalysisResult
): Promise<void> {
  const [
    logoImg,
    sfdStringer,
    sfdCG,
    csStringer,
    lgStringer,
    csCG,
    lgCG,
    connCleat,
    connEndPlate,
  ] = await Promise.all([
    fetchBukakaLogo(),
    rasterizeDomSvg('svg[data-export-svg="sfd-stringer"]'),
    rasterizeDomSvg('svg[data-export-svg="sfd-crossGirder"]'),
    rasterizeDomSvg('svg[data-export-svg="cs-stringer"]'),
    rasterizeDomSvg('svg[data-export-svg="lg-stringer"]'),
    rasterizeDomSvg('svg[data-export-svg="cs-crossGirder"]'),
    rasterizeDomSvg('svg[data-export-svg="lg-crossGirder"]'),
    rasterizeDomSvg('svg[data-export-svg="conn-cleat"]'),
    rasterizeDomSvg('svg[data-export-svg="conn-endplate"]'),
  ]);

  const {
    stringer,
    crossGirder,
    cleatConnection: cleat,
    endPlateConnection: ep,
    consistencyChecks,
  } = analysis;
  const aashtoItems = buildAashtoArticleList(inputs, analysis);
  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const isVerOk =
    inputs.verification.isVerified &&
    inputs.verification.engineerName.trim().length > 0 &&
    inputs.verification.licenseNumber.trim().length > 0;

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const logoHtml = logoImg
    ? `<img src="${logoImg.dataUrl}" alt="PT. Bukaka Teknik Utama" style="height:54px;width:auto;object-fit:contain;" />`
    : `<strong style="font-size:18px;color:#1E5B88;">PT. BUKAKA TEKNIK UTAMA</strong>`;

  const imgCard = (title: string, img: RasterizedImage | null, color: string) =>
    img
      ? `<div class="img-box">
           <div class="img-title" style="background:${color};">${escapeHtml(title)}</div>
           <div class="img-body"><img src="${img.dataUrl}" alt="${escapeHtml(title)}" /></div>
         </div>`
      : '';

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Laporan Analisa Shear Connector &amp; Sambungan — PT. Bukaka Teknik Utama</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 28px; line-height: 1.5; }
    .report { max-width: 1120px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 20px 28px; border-bottom: 3px solid #1E5B88; background: #ffffff; }
    .header-meta { text-align: right; font-size: 12px; color: #475569; }
    .hero-band { background: linear-gradient(90deg, #1E5B88 0%, #0F766E 100%); color: #ffffff; padding: 18px 28px; }
    .hero-band h1 { margin: 0; font-size: 20px; font-weight: 700; }
    .hero-band p { margin: 4px 0 0; font-size: 12.5px; color: #e0f2fe; }
    .section { padding: 22px 28px; border-bottom: 1px solid #e2e8f0; }
    .verdict { padding: 14px 18px; border-radius: 8px; font-size: 13px; border: 1px solid; margin-bottom: 14px; }
    .verdict.ok { background: #ecfdf5; border-color: #a7f3d0; color: #065f46; }
    .verdict.fail { background: #fff1f2; border-color: #fecdd3; color: #9f1239; }
    .verdict.warn { background: #fffbeb; border-color: #fde68a; color: #92400e; }
    h2 { font-size: 15px; margin: 0 0 12px; padding: 8px 12px; border-radius: 6px; color: #ffffff; }
    h2.navy { background: #1E5B88; }
    h2.teal { background: #0F766E; }
    h2.amber { background: #B45309; }
    h2.indigo { background: #3730A3; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 10px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 10px; }
    th { background: #f1f5f9; color: #1e293b; font-weight: 600; text-align: left; }
    tr:nth-child(even) td { background: #f8fafc; }
    .num { text-align: right; font-family: Consolas, monospace; }
    .ctr { text-align: center; }
    .ok-txt { color: #15803d; font-weight: 700; background: #dcfce7 !important; }
    .fail-txt { color: #be123c; font-weight: 700; background: #ffe4e6 !important; }
    .img-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .img-box { border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; background: #fff; break-inside: avoid; }
    .img-title { color: #fff; font-size: 11.5px; font-weight: 600; padding: 7px 12px; }
    .img-body { padding: 10px; text-align: center; }
    .img-body img { max-width: 100%; height: auto; }
    .footer { padding: 14px 28px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; background: #f8fafc; }
    @media print { body { background: #fff; padding: 0; } .report { border: none; } }
  </style>
</head>
<body>
  <div class="report">
    <div class="header">
      <div>${logoHtml}</div>
      <div class="header-meta">
        <div><strong>DIVISI REKAYASA JEMBATAN RANGKA</strong></div>
        <div>Tanggal Cetak: ${escapeHtml(todayStr)}</div>
        <div>Standar: AASHTO LRFD · FHWA Step 5.10 · SNI 1729:2020</div>
      </div>
    </div>

    <div class="hero-band">
      <h1>Laporan Analisa Shear Connector, Sambungan Cleat &amp; Flush End-Plate</h1>
      <p>Stringer ${escapeHtml(inputs.stringerBeam.label)} (L = ${fmt(inputs.stringerSpan, 1)} m) · Cross Girder ${escapeHtml(inputs.crossGirderBeam.label)} (L = ${fmt(inputs.crossGirderSpan, 1)} m)</p>
    </div>

    <div class="section">
      <div class="verdict ${analysis.overallPassed ? 'ok' : 'fail'}">
        <strong>${
          analysis.overallPassed
            ? 'KESIMPULAN TEKNIS: SELURUH SYARAT SHEAR CONNECTOR, CLEAT SIKU & FLUSH END-PLATE TERPENUHI'
            : 'KESIMPULAN TEKNIS: BELUM SELURUH SYARAT TERPENUHI — PERIKSA RINCIAN EVALUASI'
        }</strong>
      </div>
      <div class="verdict ${isVerOk ? 'ok' : 'warn'}">
        <strong>${
          isVerOk
            ? `TERVERIFIKASI ENGINEER BERWENANG: ${escapeHtml(inputs.verification.engineerName)} (${escapeHtml(inputs.verification.licenseNumber)}) — ${escapeHtml(inputs.verification.verificationDate)}`
            : 'STATUS VERIFIKASI: MENUNGGU PENGESAHAN ENGINEER BERWENANG'
        }</strong>
      </div>
    </div>

    <div class="section">
      <h2 class="navy">1. Shear Connector Stringer &amp; Cross Girder</h2>
      <table>
        <thead><tr><th>Parameter</th><th class="num">Stringer</th><th class="num">Cross Girder</th><th>Satuan</th></tr></thead>
        <tbody>
          <tr><td>Gaya Geser Tumpuan (V_u,maks)</td><td class="num">${fmt(stringer.forces.vuMax, 1)}</td><td class="num">${fmt(crossGirder.forces.vuMax, 1)}</td><td class="ctr">kN</td></tr>
          <tr><td>Kapasitas 1 Studbolt (φ·Q_n)</td><td class="num">${fmt(stringer.qrFactored, 2)}</td><td class="num">${fmt(crossGirder.qrFactored, 2)}</td><td class="ctr">kN/bh</td></tr>
          <tr><td>Stud Terpasang / Minimum</td><td class="num">${stringer.nProvFullSpan} / ${stringer.nReqFullSpan}</td><td class="num">${crossGirder.nProvFullSpan} / ${crossGirder.nReqFullSpan}</td><td class="ctr">buah</td></tr>
          <tr><td>Derajat Komposit &amp; Fatik</td><td class="num">${fmt(stringer.compositeDegreePct, 1)}% / Fatik ${fmt(stringer.fatigueRatioPct, 1)}%</td><td class="num">${fmt(crossGirder.compositeDegreePct, 1)}% / Fatik ${fmt(crossGirder.fatigueRatioPct, 1)}%</td><td class="ctr">%</td></tr>
        </tbody>
      </table>
    </div>

    <div class="section">
      <h2 class="indigo">2. Sambungan Cleat Siku 2L (Stringer–CG) &amp; Flush End-Plate 2 Kondisi (CG–Rangka Utama)</h2>
      <table>
        <thead><tr><th>Sambungan &amp; Kondisi</th><th>Konfigurasi Baut JIS F10T</th><th>Aktual vs Syarat</th><th class="ctr">Status</th></tr></thead>
        <tbody>
          <tr>
            <td><strong>Cleat 2L Stringer–CG</strong> (2L ${inputs.cleat.angleLeg}×${inputs.cleat.angleLeg}×${inputs.cleat.angleThickness})</td>
            <td>M${cleat.boltSpec.diameter} · Sisi Stringer ${cleat.nBoltsStringerSide} bh, CG ${cleat.nBoltsCgSide} bh</td>
            <td class="num">DCR ${fmt(cleat.dcrPct, 1)}% (V_u = ${fmt(cleat.vuDesign, 1)} kN)</td>
            <td class="ctr ${cleat.allPassed ? 'ok-txt' : 'fail-txt'}">${cleat.allPassed ? '✓ MEMENUHI' : '✖ TIDAK'}</td>
          </tr>
          <tr>
            <td><strong>Flush End-Plate CG — Kondisi 1 (Shear Only)</strong></td>
            <td>M${ep.boltSpec.diameter} · ${ep.totalBolts} baut antar flange</td>
            <td class="num">V_b=${fmt(ep.condition1ShearOnly.shearPerBolt, 1)} kN (DCR ${fmt(ep.condition1ShearOnly.dcrPct, 1)}%)</td>
            <td class="ctr ${ep.condition1ShearOnly.passed ? 'ok-txt' : 'fail-txt'}">${ep.condition1ShearOnly.passed ? '✓ MEMENUHI' : '✖ TIDAK'}</td>
          </tr>
          <tr>
            <td><strong>Flush End-Plate CG — Kondisi 2 (Shear + Momen)</strong></td>
            <td>M_u = ${fmt(ep.condition2ShearMoment.muApplied, 0)} kNm · t_p = ${inputs.endPlate.plateThickness} mm</td>
            <td class="num">IR=${ep.condition2ShearMoment.combinedInteractionRatio.toFixed(2)}, t_req=${fmt(ep.condition2ShearMoment.requiredPlateThickness, 1)} mm</td>
            <td class="ctr ${ep.condition2ShearMoment.passed ? 'ok-txt' : 'fail-txt'}">${ep.condition2ShearMoment.passed ? '✓ MEMENUHI' : '✖ TIDAK'}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="section">
      <h2 class="amber">3. Uji Konsistensi Standar SNI vs AASHTO LRFD</h2>
      <table>
        <thead><tr><th>Topik</th><th>AASHTO LRFD</th><th>SNI</th><th class="ctr">Status</th></tr></thead>
        <tbody>
          ${consistencyChecks
            .map(
              (c) => `<tr><td><strong>${escapeHtml(c.topic)}</strong></td><td>${escapeHtml(c.aashtoValue)}</td><td>${escapeHtml(c.sniValue)}</td><td class="ctr">${escapeHtml(c.status)}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <div class="section">
      <h2 class="teal">4. Diagram Gaya Geser, Skema Komposit &amp; Skema Sambungan</h2>
      <div class="img-grid">
        ${imgCard('Diagram Gaya Geser — Stringer', sfdStringer, '#1E5B88')}
        ${imgCard('Diagram Gaya Geser — Cross Girder', sfdCG, '#0F766E')}
        ${imgCard('Potongan Melintang — Stringer', csStringer, '#3730A3')}
        ${imgCard('Potongan Melintang — Cross Girder', csCG, '#B45309')}
        ${imgCard('Tampak Memanjang — Stringer', lgStringer, '#3730A3')}
        ${imgCard('Tampak Memanjang — Cross Girder', lgCG, '#B45309')}
        ${imgCard('Skema Cleat 2L Stringer–CG (JIS F10T)', connCleat, '#1E5B88')}
        ${imgCard('Skema Flush End-Plate CG–Rangka (Kondisi 1 & 2)', connEndPlate, '#0F766E')}
      </div>
    </div>

    <div class="section">
      <h2 class="navy">5. Referensi Pasal AASHTO LRFD &amp; Pengesahan Engineer</h2>
      <table>
        <thead><tr><th>Pasal</th><th>Topik</th><th>Rumus Utama</th></tr></thead>
        <tbody>
          ${aashtoItems
            .map(
              (a) => `<tr><td><strong>${escapeHtml(a.code)}</strong></td><td>${escapeHtml(a.title)}</td><td style="font-family:Consolas,monospace">${escapeHtml(a.formula)}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
      <p style="font-size:12px;margin-top:12px;">
        <strong>Engineer Berwenang:</strong> ${escapeHtml(inputs.verification.engineerName || '________________')} ·
        <strong>SKK/SKA:</strong> ${escapeHtml(inputs.verification.licenseNumber || '____________')} ·
        <strong>Catatan:</strong> ${escapeHtml(inputs.verification.notes || '-')}
      </p>
    </div>

    <div class="footer">
      <span>PT. Bukaka Teknik Utama — Analisa Shear Connector &amp; Sambungan Baja Jembatan Rangka</span>
      <span>AASHTO LRFD (Art. 6.10.10 &amp; 6.13) · SNI 1729:2020</span>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  downloadBlob(blob, 'Report-Shear-Connector-Bukaka.html');
}
