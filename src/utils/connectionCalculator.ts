import { JIS_F10T_BOLTS } from '../data/defaults';
import {
  BoltMechanism,
  BridgeInputs,
  CleatConnectionResult,
  ComplianceCriterion,
  ComputedSteelProfile,
  ConnectorEfficiencyResult,
  EndPlateConditionResult,
  EndPlateConnectionResult,
  EndPlateRowDemand,
  JisF10TBoltSpec,
  StandardConsistencyItem,
} from '../types/bridge';

export const F10T_FU = 1000; // MPa (JIS B 1186 F10T)
export const F10T_FY = 900; // MPa

export function getJisF10TSpec(diameter: number): JisF10TBoltSpec {
  return (
    JIS_F10T_BOLTS.find((b) => b.diameter === diameter) ?? JIS_F10T_BOLTS[1]
  );
}

function computeSinglePlaneBoltCapacity(
  spec: JisF10TBoltSpec,
  mechanism: BoltMechanism,
  slipCoeff: number
) {
  // AASHTO LRFD 6.13.2.8 Slip-Critical: Rn = Kh * Ks * Ns * Tb (phi = 1.00)
  const rnSlipPerPlane = 1.0 * slipCoeff * spec.tbPreload; // kN
  // AASHTO LRFD 6.13.2.7 Bearing/Shear (Group B / F10T):
  // phi_s = 0.80, X = 0.48 * Ab * Fu, N = 0.38 * Ab * Fu
  const phiS = 0.80;
  const factor = mechanism === 'bearing-included' ? 0.38 : 0.48;
  const rnShearBearingPerPlane =
    (phiS * factor * spec.ab * F10T_FU) / 1000; // kN

  // Untuk mode Slip-Critical pada jembatan, cek slip kritis maupun batas geser tumpu ultimit
  const governingBoltSinglePlane =
    mechanism === 'slip-critical'
      ? Math.min(rnSlipPerPlane, rnShearBearingPerPlane)
      : rnShearBearingPerPlane;

  // Kapasitas tarik 1 baut: mengikuti SNI 1729:2020 Pasal J3.2 yang lebih konservatif (phi_t = 0.75, Rnt = 0.75 * Ab * Fu)
  const phiT = 0.75;
  const boltTensionCapacity = (phiT * 0.75 * spec.ab * F10T_FU) / 1000; // kN

  return {
    rnSlipPerPlane,
    rnShearBearingPerPlane,
    governingBoltSinglePlane,
    boltTensionCapacity,
  };
}

export function evaluateCleatConnection(
  inputs: BridgeInputs,
  stringerProfile: ComputedSteelProfile,
  cgProfile: ComputedSteelProfile
): CleatConnectionResult {
  const { cleat } = inputs;
  const vuDesign = inputs.stringerVuMax;
  const spec = getJisF10TSpec(cleat.boltDiameter);

  const {
    rnSlipPerPlane,
    rnShearBearingPerPlane,
    governingBoltSinglePlane,
  } = computeSinglePlaneBoltCapacity(
    spec,
    cleat.boltMechanism,
    cleat.slipCoefficient
  );

  // Sisi Web Stringer: Double-angle menjepit badan stringer -> geser ganda (2 bidang)
  const nBoltsStringerSide = Math.max(
    1,
    cleat.boltRows * cleat.boltColsStringerWeb
  );
  const capBoltsStringerSide = nBoltsStringerSide * 2 * governingBoltSinglePlane;
  const nReqStringerSide = Math.ceil(
    vuDesign / Math.max(0.1, 2 * governingBoltSinglePlane)
  );

  // Tumpu pada badan stringer & pelat siku (2L)
  // Estimasi kuat tarik pelat profil baja fy=345 -> Fu = 450 MPa (ASTM A572 Gr.50 / SM490)
  const stringerWebFu = inputs.stringerFy >= 340 ? 450 : 400;
  const cgWebFu = inputs.crossGirderFy >= 340 ? 450 : 400;
  const phiBb = 0.75; // SNI 1729:2020 J3.10 (lebih konservatif dari AASHTO 0.80)
  const lcEnd = Math.max(10, cleat.edgeDistVertical - spec.holeDia / 2);
  const lcInt = Math.max(10, cleat.pitchVertical - spec.holeDia);

  const bearingUnit = (t: number, fu: number, lc: number) =>
    (phiBb * Math.min(1.2 * lc * t * fu, 2.4 * spec.diameter * t * fu)) / 1000;

  // 1 baris atas pakai lcEnd, baris lainnya pakai lcInt
  const bearingStringerPerCol =
    bearingUnit(stringerProfile.tw, stringerWebFu, lcEnd) +
    Math.max(0, cleat.boltRows - 1) *
      bearingUnit(stringerProfile.tw, stringerWebFu, lcInt);
  const capBearingStringerWeb =
    bearingStringerPerCol * cleat.boltColsStringerWeb;

  const capBearingCleatStringer =
    (bearingUnit(2 * cleat.angleThickness, cleat.angleFu, lcEnd) +
      Math.max(0, cleat.boltRows - 1) *
        bearingUnit(2 * cleat.angleThickness, cleat.angleFu, lcInt)) *
    cleat.boltColsStringerWeb;

  // Sisi Web Cross Girder: 2 kaki siku -> geser tunggal (1 bidang per baut)
  const nBoltsCgSide = Math.max(
    2,
    2 * cleat.boltRows * cleat.boltColsCgWebPerLeg
  );
  const capBoltsCgSide = nBoltsCgSide * 1 * governingBoltSinglePlane;
  const nReqCgSide = Math.ceil(
    vuDesign / Math.max(0.1, governingBoltSinglePlane)
  );

  const capBearingCgWeb =
    (bearingUnit(cgProfile.tw, cgWebFu, lcEnd) +
      Math.max(0, cleat.boltRows - 1) *
        bearingUnit(cgProfile.tw, cgWebFu, lcInt)) *
    (2 * cleat.boltColsCgWebPerLeg);

  const capBearingCleatCg =
    (bearingUnit(cleat.angleThickness, cleat.angleFu, lcEnd) +
      Math.max(0, cleat.boltRows - 1) *
        bearingUnit(cleat.angleThickness, cleat.angleFu, lcInt)) *
    (2 * cleat.boltColsCgWebPerLeg);

  // Kapasitas Pelat Siku 2L (AASHTO 6.13.5.3 / SNI 1729 J4.2 & J4.3)
  const agv = 2 * cleat.angleLength * cleat.angleThickness; // mm2 (2 kaki)
  const holeEff = spec.holeDia + 2;
  const anv =
    2 *
    Math.max(0, cleat.angleLength - cleat.boltRows * holeEff) *
    cleat.angleThickness;
  const capAngleGrossShear = (1.0 * 0.58 * cleat.angleFy * agv) / 1000; // kN
  const capAngleNetShear = (0.75 * 0.60 * cleat.angleFu * anv) / 1000; // kN

  // Block shear pada 2 kaki siku (sisi web stringer)
  const lgvBlock = Math.max(
    0,
    cleat.angleLength - cleat.edgeDistVertical
  );
  const lnvBlock = Math.max(
    0,
    lgvBlock - (cleat.boltRows - 0.5) * holeEff
  );
  const lntBlock = Math.max(
    0,
    cleat.edgeDistHorizontal - 0.5 * holeEff
  );
  const agvBs = 2 * lgvBlock * cleat.angleThickness;
  const anvBs = 2 * lnvBlock * cleat.angleThickness;
  const antBs = 2 * lntBlock * cleat.angleThickness;
  const rnBs = Math.min(
    0.58 * cleat.angleFu * anvBs + 1.0 * cleat.angleFu * antBs,
    0.58 * cleat.angleFy * agvBs + 1.0 * cleat.angleFu * antBs
  );
  const capAngleBlockShear = (0.75 * rnBs) / 1000; // kN (phi_bs = 0.75 SNI 1729 J4.3)

  // Cek geometri & detailing spasi baut
  const clearWebHeightStringer = stringerProfile.h - 2 * stringerProfile.tf;
  const neededAngleLength =
    2 * cleat.edgeDistVertical +
    Math.max(0, cleat.boltRows - 1) * cleat.pitchVertical;
  const angleFitsWebOk =
    cleat.angleLength <= clearWebHeightStringer &&
    cleat.angleLength >= neededAngleLength;
  const spacingMinOk = cleat.pitchVertical >= 3 * spec.diameter;
  const edgeMinOk =
    cleat.edgeDistVertical >= 1.5 * spec.diameter &&
    cleat.edgeDistHorizontal >= 1.5 * spec.diameter;

  const governingCapacity = Math.min(
    capBoltsStringerSide,
    capBearingStringerWeb,
    capBearingCleatStringer,
    capBoltsCgSide,
    capBearingCgWeb,
    capBearingCleatCg,
    capAngleGrossShear,
    capAngleNetShear,
    capAngleBlockShear
  );
  const dcrPct = (vuDesign / Math.max(0.1, governingCapacity)) * 100;

  const criteria: ComplianceCriterion[] = [
    {
      id: 'cleat-bolt-stringer',
      label: 'Kapasitas Baut F10T Sisi Web Stringer (Geser Ganda)',
      reference: 'AASHTO 6.13.2.7 / 6.13.2.8',
      requirement: `ΣR_b ≥ ${vuDesign.toFixed(1)} kN (min ${nReqStringerSide} baut)`,
      actual: `${capBoltsStringerSide.toFixed(1)} kN (${nBoltsStringerSide} baut)`,
      passed: capBoltsStringerSide >= vuDesign,
    },
    {
      id: 'cleat-bolt-cg',
      label: 'Kapasitas Baut F10T Sisi Web Cross Girder (2 Kaki Siku)',
      reference: 'AASHTO 6.13.2.7 / 6.13.2.8',
      requirement: `ΣR_b ≥ ${vuDesign.toFixed(1)} kN (min ${nReqCgSide} baut)`,
      actual: `${capBoltsCgSide.toFixed(1)} kN (${nBoltsCgSide} baut)`,
      passed: capBoltsCgSide >= vuDesign,
    },
    {
      id: 'cleat-bearing',
      label: 'Kuat Tumpu Pelat Badan & Siku 2L',
      reference: 'AASHTO 6.13.2.9',
      requirement: `min(Tumpu) ≥ ${vuDesign.toFixed(1)} kN`,
      actual: `${Math.min(
        capBearingStringerWeb,
        capBearingCleatStringer,
        capBearingCgWeb,
        capBearingCleatCg
      ).toFixed(1)} kN`,
      passed:
        Math.min(
          capBearingStringerWeb,
          capBearingCleatStringer,
          capBearingCgWeb,
          capBearingCleatCg
        ) >= vuDesign,
    },
    {
      id: 'cleat-angle-shear',
      label: 'Kuat Geser & Block Shear Pelat Siku 2L',
      reference: 'AASHTO 6.13.4 / 6.13.5.3',
      requirement: `min(V_r, R_bs) ≥ ${vuDesign.toFixed(1)} kN`,
      actual: `${Math.min(
        capAngleGrossShear,
        capAngleNetShear,
        capAngleBlockShear
      ).toFixed(1)} kN`,
      passed:
        Math.min(capAngleGrossShear, capAngleNetShear, capAngleBlockShear) >=
        vuDesign,
    },
    {
      id: 'cleat-geometry',
      label: 'Kecukupan Tinggi Web & Jarak Baut (≥ 3d, tepi ≥ 1,5d)',
      reference: 'AASHTO 6.13.2.6',
      requirement: `${neededAngleLength.toFixed(0)} ≤ L_c ≤ ${clearWebHeightStringer.toFixed(0)} mm`,
      actual: `L_c=${cleat.angleLength} mm, p=${cleat.pitchVertical} mm, e=${cleat.edgeDistVertical}/${cleat.edgeDistHorizontal} mm`,
      passed: angleFitsWebOk && spacingMinOk && edgeMinOk,
    },
  ];

  return {
    vuDesign,
    boltSpec: spec,
    rnSlipPerPlane,
    rnShearBearingPerPlane,
    governingBoltSinglePlane,
    nBoltsStringerSide,
    nReqStringerSide,
    capBoltsStringerSide,
    capBearingStringerWeb,
    capBearingCleatStringer,
    nBoltsCgSide,
    nReqCgSide,
    capBoltsCgSide,
    capBearingCgWeb,
    capBearingCleatCg,
    capAngleGrossShear,
    capAngleNetShear,
    capAngleBlockShear,
    clearWebHeightStringer,
    angleFitsWebOk,
    spacingMinOk,
    edgeMinOk,
    governingCapacity,
    dcrPct,
    allPassed: criteria.every((c) => c.passed),
    criteria,
  };
}

export function evaluateEndPlateConnection(
  inputs: BridgeInputs,
  cgProfile: ComputedSteelProfile
): EndPlateConnectionResult {
  const { endPlate } = inputs;
  const spec = getJisF10TSpec(endPlate.boltDiameter);
  const {
    rnSlipPerPlane,
    rnShearBearingPerPlane,
    governingBoltSinglePlane,
    boltTensionCapacity,
  } = computeSinglePlaneBoltCapacity(
    spec,
    endPlate.boltMechanism,
    endPlate.slipCoefficient
  );

  const cols = Math.max(2, endPlate.boltColumns);
  const rows = Math.max(2, endPlate.boltRowsBetweenFlanges);
  const totalBolts = cols * rows;

  // Batas ketat: posisi baut HANYA di antara flange atas & flange bawah Cross Girder
  const clearWebHeightCg = cgProfile.h - 2 * cgProfile.tf;
  const zCompCenter = cgProfile.tf / 2;
  const zTopInner = cgProfile.h - cgProfile.tf;

  const rowDemandsRaw: Omit<EndPlateRowDemand, 'tensionPerBolt'>[] = [];
  for (let i = 0; i < rows; i++) {
    const zRow = zTopInner - endPlate.topFlangeClearance - i * endPlate.boltPitchVertical;
    const leverArmY = Math.max(0, zRow - zCompCenter);
    rowDemandsRaw.push({
      rowIndex: i + 1,
      zFromBottom: zRow,
      leverArmY,
    });
  }

  const lastRowZ = rowDemandsRaw[rowDemandsRaw.length - 1]?.zFromBottom ?? 0;
  const bottomClearanceToFlange = lastRowZ - cgProfile.tf;
  const minFlangeClearance = spec.diameter + 15; // clearance kunci momen baut
  const boltsStrictlyBetweenFlangesOk =
    endPlate.topFlangeClearance >= minFlangeClearance &&
    bottomClearanceToFlange >= minFlangeClearance &&
    endPlate.plateHeight <= cgProfile.h;

  const boltLayoutOk =
    endPlate.boltPitchVertical >= 3 * spec.diameter &&
    endPlate.gaugeHorizontal >= cgProfile.tw + 2 * spec.diameter + 20 &&
    endPlate.plateWidth >= endPlate.gaugeHorizontal + 3 * spec.diameter &&
    endPlate.plateWidth >= cgProfile.bf;

  // Kuat tumpu per baut pada end-plate (SNI 1729 J3.10 phi = 0.75)
  const bearingPerBoltEndPlate =
    (0.75 * 2.4 * spec.diameter * endPlate.plateThickness * endPlate.plateFu) /
    1000;

  // Kuat geser pelat end-plate (2 sisi sepanjang tinggi efektif web)
  const capEndPlateGrossShear =
    (1.0 * 0.58 * endPlate.plateFy * endPlate.plateHeight * endPlate.plateThickness) /
    1000;

  // Kuat las sudut web-ke-endplate (SNI 1729 J2.4: phi_w = 0.75, Fnw = 0.60 * F_exx)
  const capWebWeldShear =
    (0.75 *
      0.60 *
      endPlate.weldFu *
      0.707 *
      endPlate.weldWebLeg *
      2 *
      clearWebHeightCg) /
    1000;

  // Kuat las sayap atas tarik ke endplate (keliling flange atas ~ 2*bf - tw, phi_w = 0.75)
  const flangeWeldLen = 2 * cgProfile.bf - cgProfile.tw;
  const capFlangeWeldTension =
    (0.75 *
      0.60 *
      endPlate.weldFu *
      0.707 *
      endPlate.weldFlangeLeg *
      flangeWeldLen) /
    1000;

  const vu = inputs.crossGirderVuMax;
  const mu = Math.max(0, endPlate.endMomentMu);

  // --- KONDISI 1: SHEAR ONLY (Tumpuan Sendi, Mu = 0) ---
  const shearPerBoltC1 = vu / totalBolts;
  const boltCapC1 = Math.min(governingBoltSinglePlane, bearingPerBoltEndPlate);
  const ratioBoltC1 = shearPerBoltC1 / Math.max(0.1, boltCapC1);
  const weldRatioC1Pct = (vu / Math.max(0.1, capWebWeldShear)) * 100;
  const criteriaC1: ComplianceCriterion[] = [
    {
      id: 'ep-c1-bolts',
      label: 'Kapasitas Geser Baut F10T (Kondisi Geser Murni)',
      reference: 'AASHTO 6.13.2.7 / 6.13.2.8',
      requirement: `V_b ≤ ${boltCapC1.toFixed(1)} kN/baut`,
      actual: `${shearPerBoltC1.toFixed(1)} kN/baut (${totalBolts} baut)`,
      passed: shearPerBoltC1 <= boltCapC1,
    },
    {
      id: 'ep-c1-weld',
      label: 'Las Web-ke-EndPlate Menahan Geser V_u',
      reference: 'AASHTO 6.13.3.2',
      requirement: `φR_w ≥ ${vu.toFixed(1)} kN`,
      actual: `${capWebWeldShear.toFixed(1)} kN (${weldRatioC1Pct.toFixed(1)}%)`,
      passed: capWebWeldShear >= vu,
    },
    {
      id: 'ep-c1-geom',
      label: 'Posisi Baut di Antara Flange Atas & Bawah',
      reference: 'Flush End-Plate Rule',
      requirement: `p_f,atas & p_f,bawah ≥ ${minFlangeClearance} mm`,
      actual: `Atas=${endPlate.topFlangeClearance} mm, Bawah=${bottomClearanceToFlange.toFixed(0)} mm`,
      passed: boltsStrictlyBetweenFlangesOk && boltLayoutOk,
    },
  ];

  const condition1ShearOnly: EndPlateConditionResult = {
    conditionId: 'shear-only',
    title: 'Kondisi 1 — Analisa Geser Murni (Shear Only)',
    vuApplied: vu,
    muApplied: 0,
    shearPerBolt: shearPerBoltC1,
    maxTensionPerBolt: 0,
    effectiveSlipPerBolt: rnSlipPerPlane,
    boltShearCapacity: boltCapC1,
    boltTensionCapacity,
    combinedInteractionRatio: ratioBoltC1,
    requiredPlateThickness: endPlate.plateThickness,
    plateBendingOk: capEndPlateGrossShear >= vu,
    flangeCompressionForce: 0,
    flangeCompressionCapacity:
      (0.90 * inputs.crossGirderFy * cgProfile.bf * cgProfile.tf) / 1000,
    weldDemandRatioPct: weldRatioC1Pct,
    weldOk: capWebWeldShear >= vu,
    dcrPct: Math.max(ratioBoltC1 * 100, weldRatioC1Pct),
    passed: criteriaC1.every((c) => c.passed) && capEndPlateGrossShear >= vu,
    criteria: criteriaC1,
  };

  // --- KONDISI 2: SHEAR + MOMENT (Vu + Mu pada Flush End-Plate) ---
  const sumY2 = rowDemandsRaw.reduce(
    (acc, r) => acc + cols * Math.pow(r.leverArmY, 2),
    0
  );
  const rowDemands: EndPlateRowDemand[] = rowDemandsRaw.map((r) => ({
    ...r,
    tensionPerBolt:
      sumY2 > 0 ? (mu * 1e6 * r.leverArmY) / sumY2 / 1000 : 0, // kN per baut
  }));

  const maxTensionPerBolt = rowDemands[0]?.tensionPerBolt ?? 0;
  const shearPerBoltC2 = vu / totalBolts;

  // Slip-critical dengan tarik bersamaan (AASHTO 6.13.2.8 / SNI J3.9):
  // k_sc = max(0, 1 - T_b / (1.13 * Tb_preload))
  const kSc = Math.max(
    0,
    1 - maxTensionPerBolt / (1.13 * Math.max(1, spec.tbPreload))
  );
  const effectiveSlipPerBolt = rnSlipPerPlane * kSc;

  // Interaksi Geser + Tarik (AASHTO 6.13.2.11 / SNI J3.7):
  const bearingInterRatio = Math.sqrt(
    Math.pow(
      shearPerBoltC2 / Math.max(0.1, Math.min(rnShearBearingPerPlane, bearingPerBoltEndPlate)),
      2
    ) + Math.pow(maxTensionPerBolt / Math.max(0.1, boltTensionCapacity), 2)
  );
  const slipRatioC2 =
    endPlate.boltMechanism === 'slip-critical'
      ? shearPerBoltC2 / Math.max(0.1, effectiveSlipPerBolt)
      : 0;
  const combinedInteractionRatio = Math.max(bearingInterRatio, slipRatioC2);

  // Cek tebal minimum Flush End-Plate akibat lentur tarik baris baut teratas (Yield-line T-stub)
  const mDist = Math.max(
    12,
    (endPlate.gaugeHorizontal - cgProfile.tw) / 2 - 0.8 * endPlate.weldWebLeg
  );
  const bEffYield = Math.min(
    endPlate.boltPitchVertical,
    Math.PI * mDist + 2 * endPlate.topFlangeClearance
  );
  const topRowTensionPerSideN = (cols / 2) * maxTensionPerBolt * 1000;
  const requiredPlateThickness = Math.sqrt(
    (4 * topRowTensionPerSideN * mDist) /
      Math.max(1, bEffYield * 0.90 * endPlate.plateFy)
  );
  const plateBendingOk = endPlate.plateThickness >= requiredPlateThickness;

  // Gaya tekan pada flange bawah & tarik pada las flange atas akibat Mu
  const flangeLeverMm = Math.max(100, cgProfile.h - cgProfile.tf);
  const flangeCompressionForce = (mu * 1000) / flangeLeverMm; // kN
  const flangeCompressionCapacity =
    (0.90 * inputs.crossGirderFy * cgProfile.bf * cgProfile.tf) / 1000; // kN

  // Rasio las gabungan: las web tahan Vu, las flange atas tahan gaya tarik kopel flange
  const weldWebRatio = vu / Math.max(0.1, capWebWeldShear);
  const weldFlangeRatio =
    flangeCompressionForce / Math.max(0.1, capFlangeWeldTension);
  const weldDemandRatioPct = Math.max(weldWebRatio, weldFlangeRatio) * 100;
  const weldOk = weldWebRatio <= 1.0 && weldFlangeRatio <= 1.0;

  const criteriaC2: ComplianceCriterion[] = [
    {
      id: 'ep-c2-interaction',
      label:
        endPlate.boltMechanism === 'slip-critical'
          ? 'Baut F10T Interaksi Geser-Tarik & Slip Tereduksi'
          : 'Baut F10T Interaksi Geser-Tarik (Elliptical)',
      reference: 'AASHTO 6.13.2.11 / 6.13.2.8',
      requirement: 'Rasio Interaksi / Slip ≤ 1,00 (100%)',
      actual: `${combinedInteractionRatio.toFixed(2)} (V=${shearPerBoltC2.toFixed(1)}, T=${maxTensionPerBolt.toFixed(1)} kN)`,
      passed: combinedInteractionRatio <= 1.0,
    },
    {
      id: 'ep-c2-plate',
      label: 'Tebal Pelat End-Plate Terhadap Lentur Tarik (Yield Line)',
      reference: 'AISC DG4 / Flush End-Plate',
      requirement: `t_p ≥ ${requiredPlateThickness.toFixed(1)} mm`,
      actual: `t_p = ${endPlate.plateThickness} mm`,
      passed: plateBendingOk,
    },
    {
      id: 'ep-c2-weld-flange',
      label: 'Las Flange & Tekan Sayap Bawah akibat M_u',
      reference: 'AASHTO 6.13.3.2 / 6.10.8',
      requirement: `C_f ≤ ${flangeCompressionCapacity.toFixed(0)} kN, Las ≤ 100%`,
      actual: `C_f=${flangeCompressionForce.toFixed(1)} kN, Las=${weldDemandRatioPct.toFixed(1)}%`,
      passed: weldOk && flangeCompressionForce <= flangeCompressionCapacity,
    },
  ];

  const condition2ShearMoment: EndPlateConditionResult = {
    conditionId: 'shear-moment',
    title: 'Kondisi 2 — Analisa Kombinasi Geser + Momen (Shear + Moment)',
    vuApplied: vu,
    muApplied: mu,
    shearPerBolt: shearPerBoltC2,
    maxTensionPerBolt,
    effectiveSlipPerBolt,
    boltShearCapacity: Math.min(rnShearBearingPerPlane, bearingPerBoltEndPlate),
    boltTensionCapacity,
    combinedInteractionRatio,
    requiredPlateThickness,
    plateBendingOk,
    flangeCompressionForce,
    flangeCompressionCapacity,
    weldDemandRatioPct,
    weldOk,
    dcrPct: Math.max(
      combinedInteractionRatio * 100,
      (requiredPlateThickness / Math.max(1, endPlate.plateThickness)) * 100,
      weldDemandRatioPct
    ),
    passed: criteriaC2.every((c) => c.passed),
    criteria: criteriaC2,
  };

  return {
    boltSpec: spec,
    totalBolts,
    clearWebHeightCg,
    bottomClearanceToFlange,
    boltsStrictlyBetweenFlangesOk,
    boltLayoutOk,
    bearingPerBoltEndPlate,
    capEndPlateGrossShear,
    capWebWeldShear,
    capFlangeWeldTension,
    rowDemands,
    condition1ShearOnly,
    condition2ShearMoment,
    allPassed:
      boltsStrictlyBetweenFlangesOk &&
      boltLayoutOk &&
      condition1ShearOnly.passed &&
      condition2ShearMoment.passed,
  };
}

export function auditStandardConsistency(
  inputs: BridgeInputs,
  ecCurrent: number,
  stringer: ConnectorEfficiencyResult,
  crossGirder: ConnectorEfficiencyResult,
  cleat: CleatConnectionResult,
  endPlate: EndPlateConnectionResult
): StandardConsistencyItem[] {
  // 1. Modulus Elastisitas Beton Ec (Mengikuti SNI 2847: 4700√f'c yang lebih konservatif)
  const ecAashto = 0.043 * Math.pow(2400, 1.5) * Math.sqrt(inputs.fc);
  const ecDiffPct = ((ecAashto - ecCurrent) / ecCurrent) * 100;

  // 2. Kuat Rencana 1 Studbolt Qr (Mengikuti amplop konservatif SNI 1729 I8.2a Rp=0.75 & AASHTO phi_sc=0.85)
  const sStudArea = stringer.studArea;
  const qnSniSteelCap = (1.0 * 0.75 * sStudArea * inputs.stringerStudFu) / 1000;
  const qnSni = Math.min(stringer.qnConcrete, qnSniSteelCap);
  const qrAashtoPure = 0.85 * Math.min(stringer.qnConcrete, stringer.qnSteel);
  const qnDiffPct = ((stringer.qrFactored - qrAashtoPure) / qrAashtoPure) * 100;

  // 3. Lebar Efektif Stringer (beff)
  const beffSni = Math.min(
    (inputs.stringerSpan * 1000) / 4,
    inputs.stringerSpacing * 1000
  );
  const beffAashtoModern = inputs.stringerSpacing * 1000;
  const beffDiffPct =
    ((beffAashtoModern - stringer.section.effectiveWidth) /
      stringer.section.effectiveWidth) *
    100;

  // 4. Kapasitas Geser Baut Tumpu F10T (AASHTO 0.384 Fu lebih konservatif dari SNI 0.422 Fu)
  const f10tSpec = cleat.boltSpec;
  const rnAashtoBearX = (0.80 * 0.48 * f10tSpec.ab * F10T_FU) / 1000;
  const rnSniBearX = (0.75 * 0.563 * f10tSpec.ab * F10T_FU) / 1000;
  const boltBearDiffPct = ((rnSniBearX - rnAashtoBearX) / rnAashtoBearX) * 100;

  // 5. Kapasitas Tarik, Tumpu & Las Baut F10T (Mengikuti SNI 1729 phi=0.75 yang lebih konservatif dari AASHTO phi=0.80)
  const epSpec = endPlate.boltSpec;
  const rtSni = (0.75 * 0.75 * epSpec.ab * F10T_FU) / 1000;
  const rtAashto = (0.80 * 0.76 * epSpec.ab * F10T_FU) / 1000;
  const tensionDiffPct = ((rtSni - rtAashto) / rtAashto) * 100;

  // 6. Kapasitas Slip-Critical (HSFG): AASHTO 6.13.2.8 (tanpa Du=1.13 lebih konservatif)
  const rnSlipAashto = cleat.rnSlipPerPlane;
  const rnSlipSni = cleat.rnSlipPerPlane * 1.13;
  const slipDiffPct = 13.0;

  // 7. Uji Konsistensi Internal Gaya Geser Input (Stringer vs Cross Girder)
  const expectedPanelShearNote =
    crossGirder.forces.vuMax >= stringer.forces.vuMax
      ? 'Konsisten: V_u Cross Girder ≥ V_u Stringer'
      : 'Periksa input: V_u Cross Girder lebih kecil dari V_u Stringer';

  return [
    {
      id: 'cons-ec',
      topic: 'Modulus Elastisitas Beton (E_c) — Dipakai SNI',
      parameter: `f'_c = ${inputs.fc} MPa`,
      aashtoRule: 'AASHTO 5.4.2.4: 0,043·K₁·w_c¹·⁵·√f\'_c',
      sniRule: 'SNI 2847:2019: 4700·√f\'_c (AKTIF DIPAKAI)',
      aashtoValue: `${ecAashto.toFixed(0)} MPa`,
      sniValue: `${ecCurrent.toFixed(0)} MPa`,
      diffPct: ecDiffPct,
      status: 'KONSISTEN',
      note: 'Aplikasi mengadopsi rumus SNI 2847 (4700√f\'_c) yang ~7,5% lebih konservatif daripada AASHTO 5.4.2.4.',
    },
    {
      id: 'cons-qn',
      topic: 'Kapasitas 1 Studbolt (Q_r) — Dipakai SNI Rp=0,75',
      parameter: `Stringer Ø${inputs.stringerStudDiameter} (fu=${inputs.stringerStudFu} MPa)`,
      aashtoRule: 'AASHTO 6.10.10.4.3: 0,85·min(Q_n,c, Q_n,s)',
      sniRule: 'SNI 1729 I8.2a: min(0,85·Q_n,c ; 0,75·Q_n,s) (AKTIF DIPAKAI)',
      aashtoValue: `${qrAashtoPure.toFixed(1)} kN (AASHTO murni)`,
      sniValue: `${stringer.qrFactored.toFixed(1)} kN (SNI I8.2a ≤ ${qnSni.toFixed(1)})`,
      diffPct: qnDiffPct,
      status: 'KONSISTEN',
      note: 'Mengikuti batasan SNI 1729 Pasal I8.2a (Rp=0,75) yang lebih konservatif dari AASHTO sehingga memenuhi kedua standar.',
    },
    {
      id: 'cons-beff',
      topic: 'Lebar Efektif Pelat Beton (b_eff)',
      parameter: 'Stringer & Cross Girder',
      aashtoRule: 'AASHTO 4.6.2.6.1 (9th Ed.): b_eff = S',
      sniRule: 'SNI 1729 I3.1a: Stringer min(L/4, S, 12t_s+bf)',
      aashtoValue: `S: ${beffAashtoModern.toFixed(0)} mm · CG: ${crossGirder.section.effectiveWidth.toFixed(0)} mm`,
      sniValue: `S: ${beffSni.toFixed(0)} mm (dipakai ${stringer.section.effectiveWidth.toFixed(0)} mm)`,
      diffPct: beffDiffPct,
      status: 'KONSISTEN',
      note: 'Stringer memakai nilai terkecil SNI 1729 (konservatif); Cross Girder memakai b_eff = S_cg sesuai spesifikasi proyek & AASHTO.',
    },
    {
      id: 'cons-fatigue',
      topic: 'Kontrol Fatik Shear Connector',
      parameter: `Mode ${inputs.fatigueMode === 'infinite' ? 'Fatigue I' : 'Fatigue II'}`,
      aashtoRule: 'AASHTO 6.10.10.2: Z_r = α·d_sc² (AKTIF DIPAKAI)',
      sniRule: 'SNI 1729 tidak mengatur fatik → Ikut AASHTO / RSNI T-03',
      aashtoValue: `S: ${stringer.fatigueRatioPct.toFixed(1)}% · CG: ${crossGirder.fatigueRatioPct.toFixed(1)}%`,
      sniValue: 'Mengacu RSNI T-03-2005 / AASHTO',
      diffPct: 0,
      status: 'KONSISTEN',
      note: 'Pemeriksaan fatik tetap dijalankan sesuai AASHTO / RSNI T-03-2005 agar stud jembatan aman terhadap beban siklik.',
    },
    {
      id: 'cons-bolt-bear',
      topic: 'Kuat Geser Baut F10T (Tumpu)',
      parameter: `Cleat M${f10tSpec.diameter} F10T (Fu = 1000 MPa)`,
      aashtoRule: 'AASHTO 6.13.2.7: 0,80·0,48·Ab·Fu (AKTIF DIPAKAI)',
      sniRule: 'SNI 1729 J3.2: 0,75·0,563·Ab·Fu',
      aashtoValue: `${rnAashtoBearX.toFixed(1)} kN/bidang`,
      sniValue: `${rnSniBearX.toFixed(1)} kN/bidang`,
      diffPct: boltBearDiffPct,
      status: 'KONSISTEN',
      note: 'Dipakai AASHTO (0,384·Fu·Ab) yang ~9% lebih konservatif dibanding SNI (0,422·Fu·Ab), sedangkan tumpu pelat & block shear memakai φ=0,75 (SNI).',
    },
    {
      id: 'cons-bolt-tension-weld',
      topic: 'Tarik Baut F10T, Tumpu & Las (Dipakai SNI φ=0,75)',
      parameter: `End-Plate M${epSpec.diameter} · Las E70XX`,
      aashtoRule: 'AASHTO 6.13.2.10 / 6.13.3: φ=0,80 (0,608·Fu tarik)',
      sniRule: 'SNI 1729 J3.2/J3.10/J2.4: φ=0,75 (0,5625·Fu tarik — AKTIF)',
      aashtoValue: `R_t=${rtAashto.toFixed(1)} kN (φ=0,80)`,
      sniValue: `R_t=${rtSni.toFixed(1)} kN (φ=0,75)`,
      diffPct: tensionDiffPct,
      status: 'KONSISTEN',
      note: 'Aplikasi langsung mengadopsi SNI 1729 φ=0,75 untuk tarik baut, tumpu pelat, block shear, dan las sudut karena lebih konservatif dari AASHTO φ=0,80.',
    },
    {
      id: 'cons-bolt-slip',
      topic: 'Kuat Slip-Critical Baut F10T (HSFG)',
      parameter: `M${f10tSpec.diameter} (Tb=${f10tSpec.tbPreload} kN, μ=${inputs.cleat.slipCoefficient})`,
      aashtoRule: 'AASHTO 6.13.2.8: μ·T_b (tanpa D_u=1,13 — AKTIF)',
      sniRule: 'SNI 1729 J3.8: μ·1,13·T_b',
      aashtoValue: `${rnSlipAashto.toFixed(1)} kN/bidang`,
      sniValue: `${rnSlipSni.toFixed(1)} kN/bidang`,
      diffPct: slipDiffPct,
      status: 'KONSISTEN',
      note: 'Memakai AASHTO (tanpa pengali D_u=1,13) yang lebih konservatif dari SNI J3.8 sehingga otomatis aman di kedua standar.',
    },
    {
      id: 'cons-shear-input',
      topic: 'Konsistensi Internal Gaya & Dimensi',
      parameter: `V_u Stringer (${stringer.forces.vuMax} kN) vs CG (${crossGirder.forces.vuMax} kN)`,
      aashtoRule: 'Cross Girder menumpu reaksi beberapa Stringer',
      sniRule: `Tinggi Flush End-Plate (${inputs.endPlate.plateHeight} mm) ≤ h_CG (${inputs.crossGirderBeam.h} mm)`,
      aashtoValue: `Baut CG antar-flange: ${endPlate.boltsStrictlyBetweenFlangesOk ? 'Valid' : 'Melebihi'}`,
      sniValue: expectedPanelShearNote,
      diffPct: 0,
      status:
        crossGirder.forces.vuMax >= stringer.forces.vuMax &&
        endPlate.boltsStrictlyBetweenFlangesOk
          ? 'KONSISTEN'
          : 'PERLU PERHATIAN',
      note: 'Memastikan reaksi Cross Girder seimbang terhadap Stringer dan seluruh baut end-plate berada di antara flange atas & bawah.',
    },
  ];
}
