import React, { useState } from 'react';
import { ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';
import { ANGLE_PROFILES, JIS_F10T_BOLTS, STUD_GRADES } from '../data/defaults';
import {
  BoltMechanism,
  BridgeInputs,
  CleatConnectionInput,
  EndPlateConnectionInput,
  FatigueMode,
  WeldedBeamInput,
} from '../types/bridge';
import { computeFatigueAlpha } from '../utils/shearCalculator';

interface ParameterDrawerProps {
  inputs: BridgeInputs;
  onChange: (updated: BridgeInputs) => void;
  onReset: () => void;
}

interface SectionGroupProps {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const SectionGroup: React.FC<SectionGroupProps> = ({
  title,
  defaultOpen = true,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-200 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-3 px-4 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <span>{title}</span>
        {open ? (
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
        )}
      </button>
      {open && <div className="px-4 pb-4 space-y-3">{children}</div>}
    </div>
  );
};

interface NumberFieldProps {
  label: string;
  unit: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange: (val: number) => void;
}

const NumberField: React.FC<NumberFieldProps> = ({
  label,
  unit,
  value,
  min,
  max,
  step = 1,
  disabled = false,
  onChange,
}) => (
  <label className="block">
    <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
      <span className="truncate pr-1">{label}</span>
      <span className="font-mono text-[11px] text-slate-400 shrink-0">{unit}</span>
    </div>
    <input
      type="number"
      value={Number.isFinite(value) ? value : 0}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onChange={(e) => {
        const parsed = parseFloat(e.target.value);
        if (!Number.isNaN(parsed)) {
          onChange(parsed);
        }
      }}
      className="w-full h-9 px-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-600"
    />
  </label>
);

export const ParameterDrawer: React.FC<ParameterDrawerProps> = ({
  inputs,
  onChange,
  onReset,
}) => {
  const updateField = <K extends keyof BridgeInputs>(
    key: K,
    value: BridgeInputs[K]
  ) => {
    onChange({ ...inputs, [key]: value });
  };

  const updateBeam = (
    target: 'stringerBeam' | 'crossGirderBeam',
    field: keyof WeldedBeamInput,
    value: string | number
  ) => {
    const nextBeam = {
      ...inputs[target],
      [field]: value,
    };
    if (field === 'h' || field === 'bf' || field === 'tw' || field === 'tf') {
      nextBeam.label = `WB ${nextBeam.h} × ${nextBeam.bf} × ${nextBeam.tw} × ${nextBeam.tf}`;
    }
    onChange({
      ...inputs,
      [target]: nextBeam,
    });
  };

  const handleGradeChange = (
    target: 'stringer' | 'crossGirder',
    gradeId: string
  ) => {
    const grade = STUD_GRADES.find((g) => g.id === gradeId);
    if (!grade) return;
    if (target === 'stringer') {
      onChange({
        ...inputs,
        stringerStudGradeId: grade.id,
        stringerStudFu: grade.isCustom ? inputs.stringerStudFu : grade.fu,
      });
    } else {
      onChange({
        ...inputs,
        crossGirderStudGradeId: grade.id,
        crossGirderStudFu: grade.isCustom ? inputs.crossGirderStudFu : grade.fu,
      });
    }
  };

  const updateCleat = <K extends keyof CleatConnectionInput>(
    key: K,
    value: CleatConnectionInput[K]
  ) => {
    onChange({ ...inputs, cleat: { ...inputs.cleat, [key]: value } });
  };

  const handleAngleChange = (angleId: string) => {
    const preset = ANGLE_PROFILES.find((a) => a.id === angleId);
    if (!preset) return;
    onChange({
      ...inputs,
      cleat: {
        ...inputs.cleat,
        angleId: preset.id,
        angleLeg: preset.isCustom ? inputs.cleat.angleLeg : preset.leg,
        angleThickness: preset.isCustom
          ? inputs.cleat.angleThickness
          : preset.thickness,
      },
    });
  };

  const updateEndPlate = <K extends keyof EndPlateConnectionInput>(
    key: K,
    value: EndPlateConnectionInput[K]
  ) => {
    onChange({ ...inputs, endPlate: { ...inputs.endPlate, [key]: value } });
  };

  const stringerGrade = STUD_GRADES.find(
    (g) => g.id === inputs.stringerStudGradeId
  );
  const crossGirderGrade = STUD_GRADES.find(
    (g) => g.id === inputs.crossGirderStudGradeId
  );
  const selectedAngle = ANGLE_PROFILES.find((a) => a.id === inputs.cleat.angleId);

  return (
    <aside className="w-full lg:w-[350px] shrink-0 bg-white border border-slate-200 rounded-lg overflow-hidden self-start no-print">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Input Parameter Struktur
          </h2>
          <p className="text-xs text-slate-500">
            Welded Beam · Input Gaya Langsung
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <SectionGroup title="1. Geometri Gelagar & Pelat Lantai" defaultOpen={true}>
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            label="Bentang Stringer (Ls)"
            unit="m"
            value={inputs.stringerSpan}
            min={1.5}
            max={25}
            step={0.5}
            onChange={(v) => updateField('stringerSpan', v)}
          />
          <NumberField
            label="Jarak Stringer (Ss)"
            unit="m"
            value={inputs.stringerSpacing}
            min={0.8}
            max={4.0}
            step={0.05}
            onChange={(v) => updateField('stringerSpacing', v)}
          />
          <NumberField
            label="Bentang Cross Girder"
            unit="m"
            value={inputs.crossGirderSpan}
            min={3}
            max={20}
            step={0.5}
            onChange={(v) => updateField('crossGirderSpan', v)}
          />
          <NumberField
            label="Jarak Cross Girder"
            unit="m"
            value={inputs.crossGirderSpacing}
            min={1.5}
            max={12}
            step={0.5}
            onChange={(v) => updateField('crossGirderSpacing', v)}
          />
          <NumberField
            label="Tebal Pelat (ts)"
            unit="mm"
            value={inputs.slabThickness}
            min={120}
            max={400}
            step={10}
            onChange={(v) => updateField('slabThickness', v)}
          />
          <NumberField
            label="Tebal Haunch (hh)"
            unit="mm"
            value={inputs.haunchThickness}
            min={0}
            max={120}
            step={5}
            onChange={(v) => updateField('haunchThickness', v)}
          />
        </div>
      </SectionGroup>

      <SectionGroup title="2. Welded Beam & Material (Manual)" defaultOpen={true}>
        {/* Gambar Contoh Notasi Dimensi h, bf, tw, tf */}
        <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
          <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
            Referensi Dimensi Welded Beam (h, bf, tw, tf)
          </div>
          <svg
            viewBox="0 0 280 152"
            className="w-full h-auto"
            role="img"
            aria-label="Diagram contoh dimensi profil Welded Beam: h, bf, tw, dan tf"
          >
            {/* Profil Baja I-Section */}
            {/* Sayap Atas */}
            <rect x="64" y="28" width="110" height="14" fill="#334155" />
            {/* Badan */}
            <rect x="113" y="42" width="12" height="68" fill="#475569" />
            {/* Sayap Bawah */}
            <rect x="64" y="110" width="110" height="14" fill="#334155" />

            {/* Dimensi bf (Lebar Sayap) di atas */}
            <line x1="64" y1="16" x2="174" y2="16" stroke="#1d4ed8" strokeWidth="1.2" />
            <line x1="64" y1="12" x2="64" y2="23" stroke="#1d4ed8" strokeWidth="1.2" />
            <line x1="174" y1="12" x2="174" y2="23" stroke="#1d4ed8" strokeWidth="1.2" />
            <text
              x="119"
              y="12"
              textAnchor="middle"
              className="fill-blue-700 text-[11px] font-mono font-bold"
            >
              bf
            </text>

            {/* Dimensi h (Tinggi Total) di kiri */}
            <line x1="42" y1="28" x2="42" y2="124" stroke="#1d4ed8" strokeWidth="1.2" />
            <line x1="38" y1="28" x2="58" y2="28" stroke="#1d4ed8" strokeWidth="1" strokeDasharray="2 2" />
            <line x1="38" y1="124" x2="58" y2="124" stroke="#1d4ed8" strokeWidth="1" strokeDasharray="2 2" />
            <line x1="38" y1="28" x2="46" y2="28" stroke="#1d4ed8" strokeWidth="1.2" />
            <line x1="38" y1="124" x2="46" y2="124" stroke="#1d4ed8" strokeWidth="1.2" />
            <text
              x="32"
              y="80"
              textAnchor="middle"
              className="fill-blue-700 text-[11px] font-mono font-bold"
            >
              h
            </text>

            {/* Dimensi tf (Tebal Sayap) di kanan atas */}
            <line x1="184" y1="28" x2="184" y2="42" stroke="#b45309" strokeWidth="1.3" />
            <line x1="177" y1="28" x2="188" y2="28" stroke="#b45309" strokeWidth="1" />
            <line x1="177" y1="42" x2="188" y2="42" stroke="#b45309" strokeWidth="1" />
            <text
              x="193"
              y="38"
              className="fill-amber-700 text-[11px] font-mono font-bold"
            >
              tf
            </text>

            {/* Dimensi tw (Tebal Badan) di tengah */}
            <line x1="94" y1="76" x2="112" y2="76" stroke="#0f766e" strokeWidth="1.2" />
            <polygon points="113,76 108,73 108,79" fill="#0f766e" />
            <line x1="144" y1="76" x2="126" y2="76" stroke="#0f766e" strokeWidth="1.2" />
            <polygon points="125,76 130,73 130,79" fill="#0f766e" />
            <text
              x="148"
              y="79"
              className="fill-teal-700 text-[11px] font-mono font-bold"
            >
              tw
            </text>

            {/* Keterangan Singkat di Sisi Kanan */}
            <text x="193" y="66" className="fill-slate-600 text-[9.5px] font-sans">
              h = Tinggi total
            </text>
            <text x="193" y="81" className="fill-slate-600 text-[9.5px] font-sans">
              bf = Lebar sayap
            </text>
            <text x="193" y="96" className="fill-slate-600 text-[9.5px] font-sans">
              tw = Tebal badan
            </text>
            <text x="193" y="111" className="fill-slate-600 text-[9.5px] font-sans">
              tf = Tebal sayap
            </text>

            {/* Footer Label */}
            <text
              x="119"
              y="142"
              textAnchor="middle"
              className="fill-slate-500 text-[9.5px] font-mono"
            >
              Format otomatis: WB h × bf × tw × tf
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            label="Mutu Beton (f'c)"
            unit="MPa"
            value={inputs.fc}
            min={15}
            max={65}
            step={5}
            onChange={(v) => updateField('fc', v)}
          />
          <NumberField
            label="Modulus Baja (Es)"
            unit="MPa"
            value={inputs.es}
            min={190000}
            max={210000}
            step={1000}
            onChange={(v) => updateField('es', v)}
          />
        </div>

        {/* Stringer Welded Beam */}
        <div className="pt-2.5 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              Welded Beam Stringer
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-2 block">
              <span className="block text-[11px] text-slate-500 mb-1">
                Label Profil (Otomatis)
              </span>
              <input
                type="text"
                readOnly
                value={inputs.stringerBeam.label}
                className="w-full h-9 px-2 text-xs font-mono font-medium text-slate-700 bg-slate-100 border border-slate-300 rounded-md focus:outline-none"
              />
            </label>
            <NumberField
              label="Mutu fy"
              unit="MPa"
              value={inputs.stringerFy}
              min={200}
              max={500}
              step={5}
              onChange={(v) => updateField('stringerFy', v)}
            />
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <NumberField
              label="h"
              unit="mm"
              value={inputs.stringerBeam.h}
              min={150}
              max={1500}
              step={10}
              onChange={(v) => updateBeam('stringerBeam', 'h', v)}
            />
            <NumberField
              label="bf"
              unit="mm"
              value={inputs.stringerBeam.bf}
              min={100}
              max={600}
              step={10}
              onChange={(v) => updateBeam('stringerBeam', 'bf', v)}
            />
            <NumberField
              label="tw"
              unit="mm"
              value={inputs.stringerBeam.tw}
              min={6}
              max={40}
              step={1}
              onChange={(v) => updateBeam('stringerBeam', 'tw', v)}
            />
            <NumberField
              label="tf"
              unit="mm"
              value={inputs.stringerBeam.tf}
              min={8}
              max={60}
              step={1}
              onChange={(v) => updateBeam('stringerBeam', 'tf', v)}
            />
          </div>
        </div>

        {/* Cross Girder Welded Beam */}
        <div className="pt-2.5 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              Welded Beam Cross Girder
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-2 block">
              <span className="block text-[11px] text-slate-500 mb-1">
                Label Profil (Otomatis)
              </span>
              <input
                type="text"
                readOnly
                value={inputs.crossGirderBeam.label}
                className="w-full h-9 px-2 text-xs font-mono font-medium text-slate-700 bg-slate-100 border border-slate-300 rounded-md focus:outline-none"
              />
            </label>
            <NumberField
              label="Mutu fy"
              unit="MPa"
              value={inputs.crossGirderFy}
              min={200}
              max={500}
              step={5}
              onChange={(v) => updateField('crossGirderFy', v)}
            />
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <NumberField
              label="h"
              unit="mm"
              value={inputs.crossGirderBeam.h}
              min={250}
              max={2000}
              step={10}
              onChange={(v) => updateBeam('crossGirderBeam', 'h', v)}
            />
            <NumberField
              label="bf"
              unit="mm"
              value={inputs.crossGirderBeam.bf}
              min={120}
              max={700}
              step={10}
              onChange={(v) => updateBeam('crossGirderBeam', 'bf', v)}
            />
            <NumberField
              label="tw"
              unit="mm"
              value={inputs.crossGirderBeam.tw}
              min={6}
              max={50}
              step={1}
              onChange={(v) => updateBeam('crossGirderBeam', 'tw', v)}
            />
            <NumberField
              label="tf"
              unit="mm"
              value={inputs.crossGirderBeam.tf}
              min={8}
              max={70}
              step={1}
              onChange={(v) => updateBeam('crossGirderBeam', 'tf', v)}
            />
          </div>
        </div>
      </SectionGroup>

      <SectionGroup title="3. Konfigurasi & Grade Studbolt (Terpisah)" defaultOpen={true}>
        {/* Studbolt Stringer */}
        <div className="space-y-2.5">
          <span className="block text-xs font-semibold text-slate-800">
            Studbolt Stringer (Memanjang)
          </span>
          <label className="block">
            <span className="block text-[11px] text-slate-500 mb-1">
              Grade Material Studbolt
            </span>
            <select
              value={inputs.stringerStudGradeId}
              onChange={(e) => handleGradeChange('stringer', e.target.value)}
              className="w-full h-9 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            >
              {STUD_GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.fu} MPa)
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <NumberField
              label="Kuat fu"
              unit="MPa"
              value={inputs.stringerStudFu}
              min={350}
              max={650}
              step={10}
              disabled={!stringerGrade?.isCustom}
              onChange={(v) => updateField('stringerStudFu', v)}
            />
            <label className="block">
              <span className="block text-xs text-slate-600 mb-1">
                Diameter
              </span>
              <select
                value={inputs.stringerStudDiameter}
                onChange={(e) =>
                  updateField('stringerStudDiameter', Number(e.target.value))
                }
                className="w-full h-9 px-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              >
                <option value={16}>16 mm</option>
                <option value={19}>19 mm</option>
                <option value={22}>22 mm</option>
                <option value={25}>25 mm</option>
              </select>
            </label>
            <NumberField
              label="Tinggi h_sc"
              unit="mm"
              value={inputs.stringerStudHeight}
              min={75}
              max={250}
              step={5}
              onChange={(v) => updateField('stringerStudHeight', v)}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <NumberField
              label="Baris Melintang"
              unit="bh"
              value={inputs.stringerStudRows}
              min={1}
              max={6}
              step={1}
              onChange={(v) =>
                updateField('stringerStudRows', Math.max(1, Math.round(v)))
              }
            />
            <NumberField
              label="Spasi Memanjang"
              unit="mm"
              value={inputs.stringerStudSpacing}
              min={75}
              max={600}
              step={25}
              onChange={(v) => updateField('stringerStudSpacing', v)}
            />
          </div>
        </div>

        {/* Studbolt Cross Girder */}
        <div className="pt-3 border-t border-slate-200 space-y-2.5">
          <span className="block text-xs font-semibold text-slate-800">
            Studbolt Cross Girder (Melintang)
          </span>
          <label className="block">
            <span className="block text-[11px] text-slate-500 mb-1">
              Grade Material Studbolt
            </span>
            <select
              value={inputs.crossGirderStudGradeId}
              onChange={(e) => handleGradeChange('crossGirder', e.target.value)}
              className="w-full h-9 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            >
              {STUD_GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.fu} MPa)
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <NumberField
              label="Kuat fu"
              unit="MPa"
              value={inputs.crossGirderStudFu}
              min={350}
              max={650}
              step={10}
              disabled={!crossGirderGrade?.isCustom}
              onChange={(v) => updateField('crossGirderStudFu', v)}
            />
            <label className="block">
              <span className="block text-xs text-slate-600 mb-1">
                Diameter
              </span>
              <select
                value={inputs.crossGirderStudDiameter}
                onChange={(e) =>
                  updateField('crossGirderStudDiameter', Number(e.target.value))
                }
                className="w-full h-9 px-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              >
                <option value={16}>16 mm</option>
                <option value={19}>19 mm</option>
                <option value={22}>22 mm</option>
                <option value={25}>25 mm</option>
              </select>
            </label>
            <NumberField
              label="Tinggi h_sc"
              unit="mm"
              value={inputs.crossGirderStudHeight}
              min={75}
              max={250}
              step={5}
              onChange={(v) => updateField('crossGirderStudHeight', v)}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <NumberField
              label="Baris Melintang"
              unit="bh"
              value={inputs.crossGirderStudRows}
              min={1}
              max={6}
              step={1}
              onChange={(v) =>
                updateField('crossGirderStudRows', Math.max(1, Math.round(v)))
              }
            />
            <NumberField
              label="Spasi Memanjang"
              unit="mm"
              value={inputs.crossGirderStudSpacing}
              min={75}
              max={600}
              step={25}
              onChange={(v) => updateField('crossGirderStudSpacing', v)}
            />
          </div>
        </div>
      </SectionGroup>

      <SectionGroup title="4. Gaya Geser & Mode Fatik (FHWA)" defaultOpen={true}>
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-800">
            Gaya Geser Stringer
          </span>
          <div className="grid grid-cols-3 gap-2">
            <NumberField
              label="Vu Tumpuan"
              unit="kN"
              value={inputs.stringerVuMax}
              min={0}
              max={5000}
              step={10}
              onChange={(v) => updateField('stringerVuMax', v)}
            />
            <NumberField
              label="Vu Tengah"
              unit="kN"
              value={inputs.stringerVuMid}
              min={0}
              max={5000}
              step={5}
              onChange={(v) => updateField('stringerVuMid', v)}
            />
            <NumberField
              label="ΔV Fatik"
              unit="kN"
              value={inputs.stringerVFatigue}
              min={0}
              max={5000}
              step={5}
              onChange={(v) => updateField('stringerVFatigue', v)}
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-2">
          <span className="block text-xs font-semibold text-slate-800">
            Gaya Geser Cross Girder
          </span>
          <div className="grid grid-cols-3 gap-2">
            <NumberField
              label="Vu Tumpuan"
              unit="kN"
              value={inputs.crossGirderVuMax}
              min={0}
              max={10000}
              step={10}
              onChange={(v) => updateField('crossGirderVuMax', v)}
            />
            <NumberField
              label="Vu Tengah"
              unit="kN"
              value={inputs.crossGirderVuMid}
              min={0}
              max={10000}
              step={10}
              onChange={(v) => updateField('crossGirderVuMid', v)}
            />
            <NumberField
              label="ΔV Fatik"
              unit="kN"
              value={inputs.crossGirderVFatigue}
              min={0}
              max={10000}
              step={10}
              onChange={(v) => updateField('crossGirderVFatigue', v)}
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <span className="block text-xs font-semibold text-slate-800">
            Kriteria Fatik Stud (AASHTO 6.10.10.2)
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'infinite', title: 'Fatigue I', sub: 'Infinite Life' },
                { id: 'finite', title: 'Fatigue II', sub: 'Finite Life (N)' },
              ] as { id: FatigueMode; title: string; sub: string }[]
            ).map((opt) => {
              const active = inputs.fatigueMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('fatigueMode', opt.id)}
                  className={`px-2.5 py-2 text-left border rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50 border-blue-600 text-blue-900'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="block text-xs font-semibold">{opt.title}</span>
                  <span className="block text-[11px] text-slate-500">{opt.sub}</span>
                </button>
              );
            })}
          </div>

          {inputs.fatigueMode === 'finite' && (
            <NumberField
              label="Jumlah Siklus Fatik (N)"
              unit="siklus"
              value={inputs.fatigueCycles}
              min={10000}
              max={100000000}
              step={100000}
              onChange={(v) => updateField('fatigueCycles', Math.max(10000, v))}
            />
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 text-[11px] font-mono tabular-nums text-slate-700 flex items-center justify-between">
            <span>Koefisien α =</span>
            <span className="font-semibold text-slate-900">
              {computeFatigueAlpha(inputs.fatigueMode, inputs.fatigueCycles).toFixed(2)} MPa
            </span>
          </div>
        </div>
      </SectionGroup>

      <SectionGroup title="5. Cleat Siku Stringer–CG (Baut JIS F10T)" defaultOpen={false}>
        <label className="block">
          <span className="block text-[11px] text-slate-500 mb-1">
            Profil Siku Ganda (2L)
          </span>
          <select
            value={inputs.cleat.angleId}
            onChange={(e) => handleAngleChange(e.target.value)}
            className="w-full h-9 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
          >
            {ANGLE_PROFILES.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-3 gap-2">
          <NumberField
            label="Kaki Siku (b)"
            unit="mm"
            value={inputs.cleat.angleLeg}
            min={50}
            max={200}
            step={5}
            disabled={!selectedAngle?.isCustom}
            onChange={(v) => updateCleat('angleLeg', v)}
          />
          <NumberField
            label="Tebal (t_a)"
            unit="mm"
            value={inputs.cleat.angleThickness}
            min={5}
            max={25}
            step={1}
            disabled={!selectedAngle?.isCustom}
            onChange={(v) => updateCleat('angleThickness', v)}
          />
          <NumberField
            label="Panjang (L_c)"
            unit="mm"
            value={inputs.cleat.angleLength}
            min={120}
            max={900}
            step={10}
            onChange={(v) => updateCleat('angleLength', v)}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="fy Siku"
            unit="MPa"
            value={inputs.cleat.angleFy}
            min={200}
            max={450}
            step={5}
            onChange={(v) => updateCleat('angleFy', v)}
          />
          <NumberField
            label="fu Siku"
            unit="MPa"
            value={inputs.cleat.angleFu}
            min={350}
            max={600}
            step={10}
            onChange={(v) => updateCleat('angleFu', v)}
          />
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-2">
          <span className="block text-xs font-semibold text-slate-800">
            Baut JIS B 1186 F10T (Fu = 1000 MPa)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block text-[11px] text-slate-500 mb-1">
                Diameter Baut
              </span>
              <select
                value={inputs.cleat.boltDiameter}
                onChange={(e) =>
                  updateCleat('boltDiameter', Number(e.target.value))
                }
                className="w-full h-9 px-2 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              >
                {JIS_F10T_BOLTS.map((b) => (
                  <option key={b.diameter} value={b.diameter}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-[11px] text-slate-500 mb-1">
                Mekanisme Kerja
              </span>
              <select
                value={inputs.cleat.boltMechanism}
                onChange={(e) =>
                  updateCleat('boltMechanism', e.target.value as BoltMechanism)
                }
                className="w-full h-9 px-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              >
                <option value="slip-critical">Slip-Critical (HSFG)</option>
                <option value="bearing-excluded">Tumpu (Ulir Luar)</option>
                <option value="bearing-included">Tumpu (Ulir Dalam)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <NumberField
              label="Baris Baut"
              unit="bh"
              value={inputs.cleat.boltRows}
              min={2}
              max={12}
              step={1}
              onChange={(v) =>
                updateCleat('boltRows', Math.max(2, Math.round(v)))
              }
            />
            <NumberField
              label="Kol. Stringer"
              unit="bh"
              value={inputs.cleat.boltColsStringerWeb}
              min={1}
              max={3}
              step={1}
              onChange={(v) =>
                updateCleat('boltColsStringerWeb', Math.max(1, Math.round(v)))
              }
            />
            <NumberField
              label="Kol. CG/Kaki"
              unit="bh"
              value={inputs.cleat.boltColsCgWebPerLeg}
              min={1}
              max={2}
              step={1}
              onChange={(v) =>
                updateCleat('boltColsCgWebPerLeg', Math.max(1, Math.round(v)))
              }
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <NumberField
              label="Jarak p_v"
              unit="mm"
              value={inputs.cleat.pitchVertical}
              min={45}
              max={150}
              step={5}
              onChange={(v) => updateCleat('pitchVertical', v)}
            />
            <NumberField
              label="Tepi e_v"
              unit="mm"
              value={inputs.cleat.edgeDistVertical}
              min={25}
              max={100}
              step={5}
              onChange={(v) => updateCleat('edgeDistVertical', v)}
            />
            <NumberField
              label="Koef. μ"
              unit="-"
              value={inputs.cleat.slipCoefficient}
              min={0.2}
              max={0.6}
              step={0.05}
              onChange={(v) => updateCleat('slipCoefficient', v)}
            />
          </div>
        </div>
      </SectionGroup>

      <SectionGroup title="6. Flush End-Plate CG–Rangka (2 Kondisi)" defaultOpen={false}>
        <div className="grid grid-cols-3 gap-2">
          <NumberField
            label="Lebar (b_p)"
            unit="mm"
            value={inputs.endPlate.plateWidth}
            min={150}
            max={750}
            step={10}
            onChange={(v) => updateEndPlate('plateWidth', v)}
          />
          <NumberField
            label="Tinggi (h_p)"
            unit="mm"
            value={inputs.endPlate.plateHeight}
            min={250}
            max={2000}
            step={10}
            onChange={(v) => updateEndPlate('plateHeight', v)}
          />
          <NumberField
            label="Tebal (t_p)"
            unit="mm"
            value={inputs.endPlate.plateThickness}
            min={10}
            max={60}
            step={2}
            onChange={(v) => updateEndPlate('plateThickness', v)}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="fy Pelat"
            unit="MPa"
            value={inputs.endPlate.plateFy}
            min={200}
            max={450}
            step={5}
            onChange={(v) => updateEndPlate('plateFy', v)}
          />
          <NumberField
            label="Momen Ujung M_u (K2)"
            unit="kNm"
            value={inputs.endPlate.endMomentMu}
            min={0}
            max={3000}
            step={10}
            onChange={(v) => updateEndPlate('endMomentMu', v)}
          />
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-2">
          <span className="block text-xs font-semibold text-slate-800">
            Baut JIS F10T (Antara Flange Atas &amp; Bawah)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block text-[11px] text-slate-500 mb-1">
                Diameter Baut
              </span>
              <select
                value={inputs.endPlate.boltDiameter}
                onChange={(e) =>
                  updateEndPlate('boltDiameter', Number(e.target.value))
                }
                className="w-full h-9 px-2 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              >
                {JIS_F10T_BOLTS.map((b) => (
                  <option key={b.diameter} value={b.diameter}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-[11px] text-slate-500 mb-1">
                Mekanisme Kerja
              </span>
              <select
                value={inputs.endPlate.boltMechanism}
                onChange={(e) =>
                  updateEndPlate('boltMechanism', e.target.value as BoltMechanism)
                }
                className="w-full h-9 px-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              >
                <option value="slip-critical">Slip-Critical (HSFG)</option>
                <option value="bearing-excluded">Tumpu (Ulir Luar)</option>
                <option value="bearing-included">Tumpu (Ulir Dalam)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <NumberField
              label="Baris Baut"
              unit="bh"
              value={inputs.endPlate.boltRowsBetweenFlanges}
              min={2}
              max={16}
              step={1}
              onChange={(v) =>
                updateEndPlate(
                  'boltRowsBetweenFlanges',
                  Math.max(2, Math.round(v))
                )
              }
            />
            <NumberField
              label="Jarak p_f,atas"
              unit="mm"
              value={inputs.endPlate.topFlangeClearance}
              min={30}
              max={150}
              step={5}
              onChange={(v) => updateEndPlate('topFlangeClearance', v)}
            />
            <NumberField
              label="Pitch p_v"
              unit="mm"
              value={inputs.endPlate.boltPitchVertical}
              min={50}
              max={180}
              step={5}
              onChange={(v) => updateEndPlate('boltPitchVertical', v)}
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <NumberField
              label="Gauge (g)"
              unit="mm"
              value={inputs.endPlate.gaugeHorizontal}
              min={70}
              max={300}
              step={10}
              onChange={(v) => updateEndPlate('gaugeHorizontal', v)}
            />
            <NumberField
              label="Las Web a_w"
              unit="mm"
              value={inputs.endPlate.weldWebLeg}
              min={4}
              max={20}
              step={1}
              onChange={(v) => updateEndPlate('weldWebLeg', v)}
            />
            <NumberField
              label="Las Flange a_f"
              unit="mm"
              value={inputs.endPlate.weldFlangeLeg}
              min={4}
              max={24}
              step={1}
              onChange={(v) => updateEndPlate('weldFlangeLeg', v)}
            />
          </div>
        </div>
      </SectionGroup>
    </aside>
  );
};
