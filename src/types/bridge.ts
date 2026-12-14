export interface WeldedBeamInput {
  label: string;
  h: number; // Tinggi total profil (mm)
  bf: number; // Lebar sayap (mm)
  tw: number; // Tebal badan (mm)
  tf: number; // Tebal sayap (mm)
}

export interface ComputedSteelProfile extends WeldedBeamInput {
  area: number; // Luas penampang baja As (mm2)
  weightPerMeter: number; // Berat jenis baja 7850 kg/m3 -> kg/m
  ix: number; // Momen inersia sumbu kuat Ix (mm4)
  wx: number; // Modulus penampang elastis Wx (mm3)
}

export interface StudGradeOption {
  id: string;
  name: string;
  standard: string;
  fu: number; // MPa
  fy: number; // MPa
  isCustom?: boolean;
}

export type FatigueMode = 'infinite' | 'finite';

export type BoltMechanism =
  | 'slip-critical'
  | 'bearing-excluded'
  | 'bearing-included';

export interface JisF10TBoltSpec {
  diameter: number; // mm (16, 20, 22, 24, 27, 30)
  label: string;
  ab: number; // Luas bruto Ab (mm2)
  asNet: number; // Luas tarik efektif As (mm2)
  holeDia: number; // Diameter lubang standar (mm)
  tbPreload: number; // Gaya prategang minimum Tb JIS B 1186 F10T (kN)
}

export interface AngleProfilePreset {
  id: string;
  label: string;
  leg: number; // Lebar kaki siku (mm)
  thickness: number; // Tebal siku (mm)
  isCustom?: boolean;
}

export interface CleatConnectionInput {
  angleId: string;
  angleLeg: number; // b (mm)
  angleThickness: number; // t_a (mm)
  angleLength: number; // L_c (mm)
  angleFy: number; // MPa
  angleFu: number; // MPa
  boltDiameter: number; // JIS F10T diameter (mm)
  boltMechanism: BoltMechanism;
  slipCoefficient: number; // mu (0.30 Class A, 0.50 Class B)
  boltRows: number; // jumlah baris baut vertikal
  boltColsStringerWeb: number; // kolom baut di web stringer
  boltColsCgWebPerLeg: number; // kolom baut per kaki di web CG
  pitchVertical: number; // p_v (mm)
  edgeDistVertical: number; // e_v (mm)
  edgeDistHorizontal: number; // e_h (mm)
}

export interface EndPlateConnectionInput {
  plateWidth: number; // b_p (mm)
  plateHeight: number; // h_p (mm) <= h_CG (Flush)
  plateThickness: number; // t_p (mm)
  plateFy: number; // MPa
  plateFu: number; // MPa
  boltDiameter: number; // JIS F10T diameter (mm)
  boltMechanism: BoltMechanism;
  slipCoefficient: number; // mu
  boltColumns: number; // 2 kolom di kiri/kanan web
  boltRowsBetweenFlanges: number; // jumlah baris baut di antara flange atas & bawah
  gaugeHorizontal: number; // g (mm)
  topFlangeClearance: number; // p_f,top dari sisi dalam flange atas (mm)
  boltPitchVertical: number; // p_v (mm)
  weldWebLeg: number; // kaki las sudut web a_w (mm)
  weldFlangeLeg: number; // kaki las sudut flange a_f (mm)
  weldFu: number; // F_EXX elektroda (MPa)
  endMomentMu: number; // Momen ujung CG Kondisi 2 (kNm)
}

export interface EngineerVerification {
  engineerName: string;
  licenseNumber: string; // No. SKK / SKA / IPT
  organization: string;
  verificationDate: string;
  notes: string;
  isVerified: boolean;
}

export interface BridgeInputs {
  projectTitle: string;
  // Geometri Gelagar & Pelat
  stringerSpan: number; // Bentang stringer L_s (m)
  stringerSpacing: number; // Jarak antar stringer S_s (m)
  crossGirderSpan: number; // Bentang cross girder L_cg (m)
  crossGirderSpacing: number; // Jarak antar cross girder / panjang panel (m)
  slabThickness: number; // Tebal pelat beton t_s (mm)
  haunchThickness: number; // Tebal haunch h_h (mm)
  // Material Beton & Baja Profil (Manual)
  fc: number; // Kuat tekan beton f'c (MPa)
  es: number; // Modulus elastisitas baja E_s (MPa)
  stringerFy: number; // Mutu leleh baja stringer fy (MPa)
  crossGirderFy: number; // Mutu leleh baja cross girder fy (MPa)
  // Profil Welded Beam (Manual)
  stringerBeam: WeldedBeamInput;
  crossGirderBeam: WeldedBeamInput;
  // Konfigurasi Studbolt Stringer (Terpisah)
  stringerStudGradeId: string;
  stringerStudFu: number; // MPa
  stringerStudDiameter: number; // d_sc (mm)
  stringerStudHeight: number; // h_sc (mm)
  stringerStudRows: number; // Jumlah baris melintang
  stringerStudSpacing: number; // Jarak memanjang (mm)
  // Konfigurasi Studbolt Cross Girder (Terpisah)
  crossGirderStudGradeId: string;
  crossGirderStudFu: number; // MPa
  crossGirderStudDiameter: number; // d_sc (mm)
  crossGirderStudHeight: number; // h_sc (mm)
  crossGirderStudRows: number; // Jumlah baris melintang
  crossGirderStudSpacing: number; // Jarak memanjang (mm)
  // Parameter Fatik FHWA / AASHTO 6.10.10.2
  fatigueMode: FatigueMode;
  fatigueCycles: number; // Jumlah siklus N untuk Fatigue II (Finite Life)
  // Input Gaya Geser Langsung (kN)
  stringerVuMax: number;
  stringerVuMid: number;
  stringerVFatigue: number;
  crossGirderVuMax: number;
  crossGirderVuMid: number;
  crossGirderVFatigue: number;
  // Input Sambungan Cleat Siku (Stringer - Cross Girder)
  cleat: CleatConnectionInput;
  // Input Sambungan Flush End-Plate (Cross Girder - Rangka Utama)
  endPlate: EndPlateConnectionInput;
  // Verifikasi Wajib Engineer Berwenang
  verification: EngineerVerification;
}

export interface CompositeSectionResult {
  profile: ComputedSteelProfile;
  fy: number;
  span: number; // m
  tributarySpacing: number; // m
  effectiveWidth: number; // b_eff (mm)
  modularRatio: number; // n = Es / Ec
  transformedWidth: number; // b_tr (mm)
  transformedConcreteArea: number; // mm2
  totalTransformedArea: number; // A_tr (mm2)
  neutralAxisFromBottom: number; // y_na (mm)
  momentOfInertiaComposite: number; // I_tr (mm4)
  firstMomentSlab: number; // Q_slab (mm3)
  plasticConcreteForce: number; // Cc (kN)
  plasticSteelForce: number; // Ts (kN)
  governingPlasticShear: number; // V_h = min(Cc, Ts) (kN)
  governingMechanism: 'Beton (Cc)' | 'Baja (Ts)';
}

export interface DirectShearForces {
  vuMax: number; // kN (Tumpuan)
  vuMid: number; // kN (Tengah bentang)
  vFatigueRange: number; // kN
}

export interface DiagramPoint {
  x: number; // posisi dari tumpuan kiri (m)
  xRatio: number; // x / L
  vUpper: number; // kN
  vLower: number; // kN
  vSigned: number; // kN
  shearFlow: number; // q = |V_u| * Q / I_tr (kN/m)
  requiredStudPerMeter: number;
}

export interface ZoneOptimization {
  zone1Length: number; // m (0 - 0.25L)
  zone2Length: number; // m (0.25L - 0.50L)
  spacingZone1: number; // mm
  spacingZone2: number; // mm
  studsUniformFullSpan: number;
  studsOptimizedFullSpan: number;
  materialSavingsPct: number;
  optimizedUtilizationPct: number;
  fatigueRatioZ1Pct: number;
  fatigueRatioZ2Pct: number;
  zone2FatigueOk: boolean;
}

export interface DetailingChecks {
  hdRatio: number; // h_sc / d_sc >= 4.0
  hdCheckOk: boolean;
  deckPenetration: number; // h_sc - h_h >= 50 mm
  penetrationCheckOk: boolean;
  topConcreteCover: number; // t_s + h_h - h_sc >= 50 mm
  coverCheckOk: boolean;
  bfMinRequired: number; // Lebar sayap minimum untuk n baris (mm)
  transverseSpacingMin: number; // 4 * d_sc (mm)
  transverseSpacingAvail: number; // Spasi melintang tersedia (mm)
  transverseCheckOk: boolean;
}

export interface ComplianceCriterion {
  id: string;
  label: string;
  reference: string;
  requirement: string;
  actual: string;
  passed: boolean;
}

export interface ConnectorEfficiencyResult {
  elementName: 'Stringer' | 'Cross Girder';
  elementLabel: string;
  span: number; // m
  section: CompositeSectionResult;
  forces: DirectShearForces;
  studGradeId: string;
  studFu: number;
  studDiameter: number;
  studHeight: number;
  studArea: number; // A_sc (mm2)
  qnConcrete: number; // kN
  qnSteel: number; // kN
  qnNominal: number; // min (kN)
  qrFactored: number; // phi * Qn (kN)
  vhPlastic: number;
  vhElasticIntegrated: number;
  maxShearFlow: number;
  studRows: number;
  studSpacing: number; // mm
  nReqHalfSpan: number;
  nReqFullSpan: number;
  nProvHalfSpan: number;
  nProvFullSpan: number;
  capacityProvidedHalf: number;
  compositeDegreePct: number;
  utilizationRatioPct: number;
  statusComposite: 'FULL KOMPOSIT' | 'PARSIAL KOMPOSIT' | 'TIDAK MEMENUHI';
  sMin: number;
  sMax: number;
  sStrengthMax: number;
  sFatigueMax: number;
  optimalUniformSpacing: number;
  governingConstraint:
    | 'Kekuatan Plastis (Vh)'
    | 'Tegangan Fatik (Zr)'
    | 'Batas Spasi Maks (s_maks)'
    | 'Batas Spasi Min (s_min)';
  isFatigueBelowSMin: boolean;
  spacingCheckOk: boolean;
  spacingNote: string;
  fatigueAlpha: number;
  zrSingleStud: number;
  fatigueShearFlow: number;
  fatigueCapacityPerMeter: number;
  fatigueRatioPct: number;
  fatigueCheckOk: boolean;
  detailing: DetailingChecks;
  criteria: ComplianceCriterion[];
  allCriteriaPassed: boolean;
  passedCount: number;
  totalCriteriaCount: number;
  optimization: ZoneOptimization;
  diagramPoints: DiagramPoint[];
}

export interface CleatConnectionResult {
  vuDesign: number; // kN (= Stringer VuMax)
  boltSpec: JisF10TBoltSpec;
  // Kapasitas 1 baut per bidang geser (kN)
  rnSlipPerPlane: number;
  rnShearBearingPerPlane: number;
  governingBoltSinglePlane: number;
  // Kapasitas total baut di sisi web Stringer (geser ganda, 2 bidang)
  nBoltsStringerSide: number;
  nReqStringerSide: number;
  capBoltsStringerSide: number;
  capBearingStringerWeb: number;
  capBearingCleatStringer: number;
  // Kapasitas total baut di sisi web Cross Girder (2 kaki siku, geser tunggal per baut)
  nBoltsCgSide: number;
  nReqCgSide: number;
  capBoltsCgSide: number;
  capBearingCgWeb: number;
  capBearingCleatCg: number;
  // Kapasitas pelat siku 2L (gross shear yield, net shear rupture, block shear)
  capAngleGrossShear: number;
  capAngleNetShear: number;
  capAngleBlockShear: number;
  // Geometrik fit & detailing jarak baut (3d, 1.5d)
  clearWebHeightStringer: number;
  angleFitsWebOk: boolean;
  spacingMinOk: boolean;
  edgeMinOk: boolean;
  // Rasio DCR & status keseluruhan
  governingCapacity: number;
  dcrPct: number;
  allPassed: boolean;
  criteria: ComplianceCriterion[];
}

export interface EndPlateRowDemand {
  rowIndex: number; // 1 = baris teratas
  zFromBottom: number; // mm
  leverArmY: number; // mm terhadap pusat flange bawah
  tensionPerBolt: number; // kN
}

export interface EndPlateConditionResult {
  conditionId: 'shear-only' | 'shear-moment';
  title: string;
  vuApplied: number; // kN
  muApplied: number; // kNm
  shearPerBolt: number; // kN
  maxTensionPerBolt: number; // kN
  effectiveSlipPerBolt: number; // kN (tereduksi k_sc jika ada tarik)
  boltShearCapacity: number; // kN
  boltTensionCapacity: number; // kN
  combinedInteractionRatio: number; // (V/Rv)^2 + (T/Rt)^2 <= 1.0 atau V/R_slip
  requiredPlateThickness: number; // mm (Yield line)
  plateBendingOk: boolean;
  flangeCompressionForce: number; // kN
  flangeCompressionCapacity: number; // kN
  weldDemandRatioPct: number; // %
  weldOk: boolean;
  dcrPct: number;
  passed: boolean;
  criteria: ComplianceCriterion[];
}

export interface EndPlateConnectionResult {
  boltSpec: JisF10TBoltSpec;
  totalBolts: number;
  clearWebHeightCg: number; // h_CG - 2*tf_CG (mm)
  bottomClearanceToFlange: number; // mm sisa ke flange bawah
  boltsStrictlyBetweenFlangesOk: boolean;
  boltLayoutOk: boolean;
  bearingPerBoltEndPlate: number; // kN
  capEndPlateGrossShear: number; // kN
  capWebWeldShear: number; // kN
  capFlangeWeldTension: number; // kN
  rowDemands: EndPlateRowDemand[];
  condition1ShearOnly: EndPlateConditionResult;
  condition2ShearMoment: EndPlateConditionResult;
  allPassed: boolean;
}

export interface StandardConsistencyItem {
  id: string;
  topic: string;
  parameter: string;
  aashtoRule: string;
  sniRule: string;
  aashtoValue: string;
  sniValue: string;
  diffPct: number;
  status: 'KONSISTEN' | 'PERBEDAAN MINOR' | 'PERLU PERHATIAN';
  note: string;
}

export interface BridgeAnalysisResult {
  ecConcrete: number; // MPa
  modularRatio: number; // n
  fatigueAlpha: number; // MPa
  stringer: ConnectorEfficiencyResult;
  crossGirder: ConnectorEfficiencyResult;
  cleatConnection: CleatConnectionResult;
  endPlateConnection: EndPlateConnectionResult;
  consistencyChecks: StandardConsistencyItem[];
  overallPassed: boolean;
}
