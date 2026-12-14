import {
  BridgeAnalysisResult,
  BridgeInputs,
  ComplianceCriterion,
  CompositeSectionResult,
  ComputedSteelProfile,
  ConnectorEfficiencyResult,
  DetailingChecks,
  DiagramPoint,
  DirectShearForces,
  FatigueMode,
  WeldedBeamInput,
} from '../types/bridge';
import {
  auditStandardConsistency,
  evaluateCleatConnection,
  evaluateEndPlateConnection,
} from './connectionCalculator';

const STEEL_DENSITY = 7850; // kg/m3

export function computeWeldedBeamProperties(
  beam: WeldedBeamInput
): ComputedSteelProfile {
  const h = Math.max(50, beam.h);
  const bf = Math.max(40, beam.bf);
  const tw = Math.max(4, beam.tw);
  const tf = Math.max(4, Math.min(beam.tf, h / 2 - 2));

  const hw = h - 2 * tf;
  const area = 2 * bf * tf + hw * tw; // mm2
  const weightPerMeter = (area / 1e6) * STEEL_DENSITY; // kg/m

  // Momen inersia sumbu kuat I_x untuk penampang I simetris (Welded Beam)
  const ix = (bf * Math.pow(h, 3) - (bf - tw) * Math.pow(hw, 3)) / 12; // mm4
  const wx = ix / (h / 2); // mm3

  return {
    ...beam,
    h,
    bf,
    tw,
    tf,
    area,
    weightPerMeter,
    ix,
    wx,
  };
}

function computeCompositeSection(
  profile: ComputedSteelProfile,
  fy: number,
  spanMeters: number,
  tributarySpacingMeters: number,
  slabThicknessMm: number,
  haunchThicknessMm: number,
  fc: number,
  modularRatio: number,
  useFullSpacingAsBeff = false
): CompositeSectionResult {
  const spanMm = spanMeters * 1000;
  const spacingMm = tributarySpacingMeters * 1000;

  // Lebar efektif pelat beton: untuk Cross Girder sama dengan jarak antar cross girder, untuk Stringer min(L/4, S, 12*ts + bf)
  const bEff = useFullSpacingAsBeff
    ? spacingMm
    : Math.min(spanMm / 4, spacingMm, 12 * slabThicknessMm + profile.bf);
  const bTr = bEff / modularRatio;
  const aConcreteTr = bTr * slabThicknessMm;
  const aTotal = profile.area + aConcreteTr;

  // Sumbu netral elastis dari serat bawah baja
  const ySteel = profile.h / 2;
  const yConcrete = profile.h + haunchThicknessMm + slabThicknessMm / 2;
  const yNA = (profile.area * ySteel + aConcreteTr * yConcrete) / aTotal;

  // Momen inersia transformasi I_tr
  const iSteel = profile.ix + profile.area * Math.pow(yNA - ySteel, 2);
  const iConcreteSelf = (bTr * Math.pow(slabThicknessMm, 3)) / 12;
  const iConcrete = iConcreteSelf + aConcreteTr * Math.pow(yConcrete - yNA, 2);
  const iTr = iSteel + iConcrete;

  // Statis momen pelat beton terhadap sumbu netral elastis
  const qSlab = aConcreteTr * Math.max(0, yConcrete - yNA);

  // Gaya geser horizontal plastis penuh (kN)
  const cc = (0.85 * fc * bEff * slabThicknessMm) / 1000;
  const ts = (profile.area * fy) / 1000;
  const vh = Math.min(cc, ts);

  return {
    profile,
    fy,
    span: spanMeters,
    tributarySpacing: tributarySpacingMeters,
    effectiveWidth: bEff,
    modularRatio,
    transformedWidth: bTr,
    transformedConcreteArea: aConcreteTr,
    totalTransformedArea: aTotal,
    neutralAxisFromBottom: yNA,
    momentOfInertiaComposite: iTr,
    firstMomentSlab: qSlab,
    plasticConcreteForce: cc,
    plasticSteelForce: ts,
    governingPlasticShear: vh,
    governingMechanism: cc <= ts ? 'Beton (Cc)' : 'Baja (Ts)',
  };
}

function buildDirectShearDiagram(
  span: number,
  forces: DirectShearForces,
  section: CompositeSectionResult
): DiagramPoint[] {
  const steps = 20;
  const points: DiagramPoint[] = [];
  const vuMax = Math.max(0, forces.vuMax);
  const vuMid = Math.max(0, Math.min(vuMax, forces.vuMid));

  for (let i = 0; i <= steps; i++) {
    const xRatio = i / steps;
    const x = xRatio * span;

    // Envelope geser sepanjang bentang: interpolasi simetris dari tumpuan (Vu_max) ke tengah bentang (Vu_mid)
    const distFromMidRatio = Math.abs(xRatio - 0.5) * 2; // 1 di tumpuan, 0 di tengah
    const vEnvelopeMag = vuMid + (vuMax - vuMid) * distFromMidRatio;

    // Kurva geser bertanda (antisimetris) dari +Vu_max di kiri ke -Vu_max di kanan
    const vSigned = vuMax * (1 - 2 * xRatio);

    // Aliran geser horizontal q = V_u * Q_slab / I_tr (kN/m)
    const shearFlow =
      (vEnvelopeMag * section.firstMomentSlab * 1000) /
      section.momentOfInertiaComposite;

    points.push({
      x,
      xRatio,
      vUpper: vEnvelopeMag,
      vLower: -vEnvelopeMag,
      vSigned,
      shearFlow,
      requiredStudPerMeter: 0,
    });
  }

  return points;
}

export function computeFatigueAlpha(
  mode: FatigueMode,
  cycles: number
): number {
  if (mode === 'infinite') {
    // AASHTO LRFD 6.10.10.2 Fatigue I: 5.5 ksi -> 38 MPa (SI)
    return 38;
  }
  // AASHTO LRFD 6.10.10.2 Fatigue II: alpha = 34.5 - 4.28*log10(N) ksi -> 238 - 29.5*log10(N) MPa
  const safeCycles = Math.max(10000, cycles);
  return Math.max(19, 238 - 29.5 * Math.log10(safeCycles));
}

function evaluateConnectorEfficiency(
  elementName: 'Stringer' | 'Cross Girder',
  elementLabel: string,
  span: number,
  section: CompositeSectionResult,
  forces: DirectShearForces,
  rawPoints: DiagramPoint[],
  studGradeId: string,
  studDiameter: number,
  studHeight: number,
  fuStud: number,
  fc: number,
  ec: number,
  studRows: number,
  studSpacing: number,
  slabThickness: number,
  haunchThickness: number,
  fatigueAlpha: number
): ConnectorEfficiencyResult {
  const phiSC = 0.85;
  const studArea = (Math.PI * Math.pow(studDiameter, 2)) / 4; // mm2
  const qnConcrete = (0.5 * studArea * Math.sqrt(fc * ec)) / 1000; // kN
  const qnSteel = (studArea * fuStud) / 1000; // kN
  // Mengikuti SNI 1729:2020 Pasal I8.2a yang lebih konservatif (Rp = 0,75 untuk pelat solid) sekaligus menjaga batas AASHTO φ_sc = 0,85
  const qnNominal = Math.min(qnConcrete, 0.75 * qnSteel);
  const qrFactored = Math.min(phiSC * qnConcrete, 0.75 * qnSteel);

  const diagramPoints = rawPoints.map((pt) => ({
    ...pt,
    requiredStudPerMeter: pt.shearFlow / qrFactored,
  }));

  // Integrasi aliran geser elastis sepanjang 0..L/2
  const halfSteps = Math.floor(diagramPoints.length / 2);
  let vhElasticIntegrated = 0;
  for (let i = 0; i < halfSteps; i++) {
    const p1 = diagramPoints[i];
    const p2 = diagramPoints[i + 1];
    vhElasticIntegrated += ((p1.shearFlow + p2.shearFlow) / 2) * (p2.x - p1.x);
  }
  const maxShearFlow = Math.max(...diagramPoints.map((p) => p.shearFlow));

  const vhPlastic = section.governingPlasticShear;
  const nReqHalfSpan = Math.ceil(vhPlastic / qrFactored);
  const nReqFullSpan = nReqHalfSpan * 2;

  const halfSpanMm = (span * 1000) / 2;
  const effectiveDistributionLength = Math.max(0, halfSpanMm - 100);
  const numRowsHalf = Math.floor(effectiveDistributionLength / studSpacing) + 1;
  const nProvHalfSpan = numRowsHalf * studRows;
  const nProvFullSpan = nProvHalfSpan * 2;

  const capacityProvidedHalf = nProvHalfSpan * qrFactored;

  const compositeDegreePct = (capacityProvidedHalf / vhPlastic) * 100;
  const utilizationRatioPct = (vhPlastic / capacityProvidedHalf) * 100;

  let statusComposite: ConnectorEfficiencyResult['statusComposite'] =
    'FULL KOMPOSIT';
  if (compositeDegreePct < 40) {
    statusComposite = 'TIDAK MEMENUHI';
  } else if (compositeDegreePct < 100) {
    statusComposite = 'PARSIAL KOMPOSIT';
  }

  // Batas spasi memanjang sesuai FHWA Step 5.10 / AASHTO LRFD 6.10.10.1.2: 6d <= s <= 600 mm (24 in)
  const sMin = 6 * studDiameter;
  const sMax = 600;
  const spacingCheckOk = studSpacing >= sMin && studSpacing <= sMax;
  let spacingNote = 'Spasi memenuhi syarat minimum & maksimum';
  if (studSpacing < sMin) {
    spacingNote = `Spasi terlalu rapat (< ${sMin.toFixed(0)} mm)`;
  } else if (studSpacing > sMax) {
    spacingNote = `Spasi melebihi batas maks (> ${sMax.toFixed(0)} mm)`;
  }

  // Kontrol Fatik sesuai FHWA Step 5.10 / AASHTO LRFD 6.10.10.2
  const zrSingleStud = (fatigueAlpha * Math.pow(studDiameter, 2)) / 1000; // kN
  const fatigueShearFlow =
    (forces.vFatigueRange * section.firstMomentSlab * 1000) /
    section.momentOfInertiaComposite; // kN/m
  const fatigueCapacityPerMeter = (studRows * zrSingleStud) / (studSpacing / 1000); // kN/m
  const fatigueRatioPct = (fatigueShearFlow / fatigueCapacityPerMeter) * 100;
  const fatigueCheckOk = fatigueRatioPct <= 100;

  // Batas Spasi akibat Kekuatan Plastis dan Tegangan Fatik
  const minRowsNeeded = Math.ceil(nReqHalfSpan / studRows);
  const sStrengthMax =
    minRowsNeeded > 1 ? effectiveDistributionLength / (minRowsNeeded - 1) : sMax;
  const sFatigueMax =
    fatigueShearFlow > 0
      ? (studRows * zrSingleStud * 1000) / fatigueShearFlow
      : sMax;

  const upperSpacingBound = Math.min(sMax, sStrengthMax, sFatigueMax);
  const sMinStepped = Math.ceil(sMin / 25) * 25;
  const optimalStepped = Math.floor(upperSpacingBound / 25) * 25;
  const isFatigueBelowSMin = sFatigueMax < sMin;
  const optimalUniformSpacing = Math.max(sMinStepped, Math.min(sMax, optimalStepped));

  let governingConstraint: ConnectorEfficiencyResult['governingConstraint'] =
    'Kekuatan Plastis (Vh)';
  if (isFatigueBelowSMin || sStrengthMax < sMin) {
    governingConstraint = 'Batas Spasi Min (s_min)';
  } else if (sFatigueMax <= sStrengthMax && sFatigueMax <= sMax) {
    governingConstraint = 'Tegangan Fatik (Zr)';
  } else if (sMax < sStrengthMax && sMax < sFatigueMax) {
    governingConstraint = 'Batas Spasi Maks (s_maks)';
  }

  // Kontrol Detailing Geometri FHWA / AASHTO LRFD 6.10.10.1.1, 6.10.10.1.3, 6.10.10.1.4
  const hdRatio = studHeight / studDiameter;
  const hdCheckOk = hdRatio >= 4.0;

  const deckPenetration = studHeight - haunchThickness;
  const penetrationCheckOk = deckPenetration >= 50;

  const topConcreteCover = slabThickness + haunchThickness - studHeight;
  const coverCheckOk = topConcreteCover >= 50;

  const edgeClearanceMin = 25; // mm (1.0 in dari tepi pelat sayap ke tepi stud)
  const outerStudCenterOffset = edgeClearanceMin + studDiameter / 2;
  const transverseSpacingMin = 4 * studDiameter;
  const bfMinRequired =
    studRows <= 1
      ? 2 * outerStudCenterOffset
      : 2 * outerStudCenterOffset + (studRows - 1) * transverseSpacingMin;
  const transverseSpacingAvail =
    studRows > 1
      ? (section.profile.bf - 2 * outerStudCenterOffset) / (studRows - 1)
      : section.profile.bf;
  const transverseCheckOk = section.profile.bf >= bfMinRequired;

  const detailing: DetailingChecks = {
    hdRatio,
    hdCheckOk,
    deckPenetration,
    penetrationCheckOk,
    topConcreteCover,
    coverCheckOk,
    bfMinRequired,
    transverseSpacingMin,
    transverseSpacingAvail,
    transverseCheckOk,
  };

  // Daftar Kriteria Kelayakan FHWA / AASHTO LRFD 6.10.10
  const criteria: ComplianceCriterion[] = [
    {
      id: 'strength',
      label: 'Kapasitas Komposit Penuh (Strength)',
      reference: 'AASHTO 6.10.10.4',
      requirement: `Σ(φ·Q_n) ≥ ${vhPlastic.toFixed(1)} kN (η ≥ 100%)`,
      actual: `${capacityProvidedHalf.toFixed(1)} kN (${compositeDegreePct.toFixed(1)}%)`,
      passed: compositeDegreePct >= 100,
    },
    {
      id: 'fatigue',
      label: 'Ketahanan Fatik Studbolt',
      reference: 'AASHTO 6.10.10.2',
      requirement: `s ≤ ${sFatigueMax.toFixed(0)} mm (Rasio ≤ 100%)`,
      actual: `s = ${studSpacing} mm (${fatigueRatioPct.toFixed(1)}%)`,
      passed: fatigueCheckOk,
    },
    {
      id: 'pitch',
      label: 'Batas Spasi Memanjang (Pitch)',
      reference: 'AASHTO 6.10.10.1.2',
      requirement: `${sMin.toFixed(0)} mm (6d) ≤ s ≤ 600 mm`,
      actual: `${studSpacing} mm`,
      passed: spacingCheckOk,
    },
    {
      id: 'hd-ratio',
      label: 'Proporsi Tinggi / Diameter Stud',
      reference: 'AASHTO 6.10.10.1.1',
      requirement: 'h_sc / d_sc ≥ 4,00',
      actual: `${hdRatio.toFixed(2)} (${studHeight}/${studDiameter} mm)`,
      passed: hdCheckOk,
    },
    {
      id: 'penetration',
      label: 'Penetrasi Stud ke Pelat Beton',
      reference: 'AASHTO 6.10.10.1.4',
      requirement: 'h_sc − h_h ≥ 50 mm (2,0 in)',
      actual: `${deckPenetration.toFixed(0)} mm`,
      passed: penetrationCheckOk,
    },
    {
      id: 'cover',
      label: 'Selimut Beton di Atas Kepala Stud',
      reference: 'AASHTO 6.10.10.1.4',
      requirement: 't_s + h_h − h_sc ≥ 50 mm (2,0 in)',
      actual: `${topConcreteCover.toFixed(0)} mm`,
      passed: coverCheckOk,
    },
    {
      id: 'transverse',
      label: 'Lebar Sayap & Spasi Melintang',
      reference: 'AASHTO 6.10.10.1.3',
      requirement:
        studRows > 1
          ? `bf ≥ ${bfMinRequired.toFixed(0)} mm (spasi ≥ ${transverseSpacingMin.toFixed(0)} mm, tepi ≥ 25 mm)`
          : `bf ≥ ${bfMinRequired.toFixed(0)} mm (tepi ≥ 25 mm)`,
      actual:
        studRows > 1
          ? `bf = ${section.profile.bf} mm (spasi ${transverseSpacingAvail.toFixed(0)} mm)`
          : `bf = ${section.profile.bf} mm`,
      passed: transverseCheckOk,
    },
  ];

  const passedCount = criteria.filter((c) => c.passed).length;
  const totalCriteriaCount = criteria.length;
  const allCriteriaPassed = passedCount === totalCriteriaCount;

  // Optimasi 2-Zona dengan mempertimbangkan kekuatan & stress fatik di Zona 1 (0..0.25L) dan Zona 2 (0.25L..0.5L)
  const zone1Length = span * 0.25;
  const zone2Length = span * 0.25;
  const maxFatigueSteppedZ1 = Math.max(sMinStepped, Math.floor(sFatigueMax / 25) * 25);
  const spacingZone1 = Math.min(studSpacing, maxFatigueSteppedZ1);

  const vuQuarterRatio =
    forces.vuMax > 0
      ? Math.min(
          1,
          (forces.vuMid + 0.5 * Math.max(0, forces.vuMax - forces.vuMid)) /
            forces.vuMax
        )
      : 0.5;
  const fatigueShearFlowZ2 = fatigueShearFlow * vuQuarterRatio;
  const sFatigueZ2Max =
    fatigueShearFlowZ2 > 0
      ? (studRows * zrSingleStud * 1000) / fatigueShearFlowZ2
      : sMax;

  const candidateS2 = Math.min(
    Math.round((spacingZone1 * 1.5) / 25) * 25,
    sMax,
    Math.floor(sFatigueZ2Max / 25) * 25
  );
  let spacingZone2 = Math.max(spacingZone1, candidateS2);

  const calcOptStudsHalf = (s1: number, s2: number) => {
    const r1 = Math.floor(Math.max(0, zone1Length * 1000 - 50) / s1) + 1;
    const r2 = Math.floor(Math.max(0, zone2Length * 1000 - 50) / s2) + 1;
    return (r1 + r2) * studRows;
  };

  while (
    spacingZone2 > spacingZone1 &&
    calcOptStudsHalf(spacingZone1, spacingZone2) < nReqHalfSpan
  ) {
    spacingZone2 -= 25;
  }

  const studsOptHalf = calcOptStudsHalf(spacingZone1, spacingZone2);
  const studsOptimizedFullSpan = studsOptHalf * 2;
  const materialSavingsPct =
    nProvFullSpan > 0
      ? Math.max(0, ((nProvFullSpan - studsOptimizedFullSpan) / nProvFullSpan) * 100)
      : 0;
  const optCapHalf = studsOptHalf * qrFactored;
  const optimizedUtilizationPct = (vhPlastic / optCapHalf) * 100;

  const fatCapZ1 = (studRows * zrSingleStud) / (spacingZone1 / 1000);
  const fatCapZ2 = (studRows * zrSingleStud) / (spacingZone2 / 1000);
  const fatigueRatioZ1Pct = (fatigueShearFlow / fatCapZ1) * 100;
  const fatigueRatioZ2Pct = (fatigueShearFlowZ2 / fatCapZ2) * 100;
  const zone2FatigueOk = fatigueRatioZ1Pct <= 100 && fatigueRatioZ2Pct <= 100;

  return {
    elementName,
    elementLabel,
    span,
    section,
    forces,
    studGradeId,
    studFu: fuStud,
    studDiameter,
    studHeight,
    studArea,
    qnConcrete,
    qnSteel,
    qnNominal,
    qrFactored,
    vhPlastic,
    vhElasticIntegrated,
    maxShearFlow,
    studRows,
    studSpacing,
    nReqHalfSpan,
    nReqFullSpan,
    nProvHalfSpan,
    nProvFullSpan,
    capacityProvidedHalf,
    compositeDegreePct,
    utilizationRatioPct,
    statusComposite,
    sMin,
    sMax,
    sStrengthMax,
    sFatigueMax,
    optimalUniformSpacing,
    governingConstraint,
    isFatigueBelowSMin,
    spacingCheckOk,
    spacingNote,
    fatigueAlpha,
    zrSingleStud,
    fatigueShearFlow,
    fatigueCapacityPerMeter,
    fatigueRatioPct,
    fatigueCheckOk,
    detailing,
    criteria,
    allCriteriaPassed,
    passedCount,
    totalCriteriaCount,
    optimization: {
      zone1Length,
      zone2Length,
      spacingZone1,
      spacingZone2,
      studsUniformFullSpan: nProvFullSpan,
      studsOptimizedFullSpan,
      materialSavingsPct,
      optimizedUtilizationPct,
      fatigueRatioZ1Pct,
      fatigueRatioZ2Pct,
      zone2FatigueOk,
    },
    diagramPoints,
  };
}

export function calculateBridgeShearAnalysis(
  inputs: BridgeInputs
): BridgeAnalysisResult {
  const ecConcrete = 4700 * Math.sqrt(Math.max(10, inputs.fc)); // MPa
  const modularRatio = inputs.es / ecConcrete;
  const fatigueAlpha = computeFatigueAlpha(
    inputs.fatigueMode,
    inputs.fatigueCycles
  );

  const stringerProfile = computeWeldedBeamProperties(inputs.stringerBeam);
  const crossGirderProfile = computeWeldedBeamProperties(inputs.crossGirderBeam);

  // 1. Stringer
  const stringerSection = computeCompositeSection(
    stringerProfile,
    inputs.stringerFy,
    inputs.stringerSpan,
    inputs.stringerSpacing,
    inputs.slabThickness,
    inputs.haunchThickness,
    inputs.fc,
    modularRatio
  );

  const stringerForces: DirectShearForces = {
    vuMax: inputs.stringerVuMax,
    vuMid: inputs.stringerVuMid,
    vFatigueRange: inputs.stringerVFatigue,
  };

  const stringerPoints = buildDirectShearDiagram(
    inputs.stringerSpan,
    stringerForces,
    stringerSection
  );

  const stringerResult = evaluateConnectorEfficiency(
    'Stringer',
    'Stringer (Gelagar Memanjang)',
    inputs.stringerSpan,
    stringerSection,
    stringerForces,
    stringerPoints,
    inputs.stringerStudGradeId,
    inputs.stringerStudDiameter,
    inputs.stringerStudHeight,
    inputs.stringerStudFu,
    inputs.fc,
    ecConcrete,
    inputs.stringerStudRows,
    inputs.stringerStudSpacing,
    inputs.slabThickness,
    inputs.haunchThickness,
    fatigueAlpha
  );

  // 2. Cross Girder (b_eff = jarak antar cross girder)
  const crossGirderSection = computeCompositeSection(
    crossGirderProfile,
    inputs.crossGirderFy,
    inputs.crossGirderSpan,
    inputs.crossGirderSpacing,
    inputs.slabThickness,
    inputs.haunchThickness,
    inputs.fc,
    modularRatio,
    true
  );

  const crossGirderForces: DirectShearForces = {
    vuMax: inputs.crossGirderVuMax,
    vuMid: inputs.crossGirderVuMid,
    vFatigueRange: inputs.crossGirderVFatigue,
  };

  const crossGirderPoints = buildDirectShearDiagram(
    inputs.crossGirderSpan,
    crossGirderForces,
    crossGirderSection
  );

  const crossGirderResult = evaluateConnectorEfficiency(
    'Cross Girder',
    'Cross Girder (Gelagar Melintang)',
    inputs.crossGirderSpan,
    crossGirderSection,
    crossGirderForces,
    crossGirderPoints,
    inputs.crossGirderStudGradeId,
    inputs.crossGirderStudDiameter,
    inputs.crossGirderStudHeight,
    inputs.crossGirderStudFu,
    inputs.fc,
    ecConcrete,
    inputs.crossGirderStudRows,
    inputs.crossGirderStudSpacing,
    inputs.slabThickness,
    inputs.haunchThickness,
    fatigueAlpha
  );

  const cleatConnection = evaluateCleatConnection(
    inputs,
    stringerProfile,
    crossGirderProfile
  );
  const endPlateConnection = evaluateEndPlateConnection(
    inputs,
    crossGirderProfile
  );
  const consistencyChecks = auditStandardConsistency(
    inputs,
    ecConcrete,
    stringerResult,
    crossGirderResult,
    cleatConnection,
    endPlateConnection
  );

  return {
    ecConcrete,
    modularRatio,
    fatigueAlpha,
    stringer: stringerResult,
    crossGirder: crossGirderResult,
    cleatConnection,
    endPlateConnection,
    consistencyChecks,
    overallPassed:
      stringerResult.allCriteriaPassed &&
      crossGirderResult.allCriteriaPassed &&
      cleatConnection.allPassed &&
      endPlateConnection.allPassed,
  };
}
