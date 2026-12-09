import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Activity,
  BookOpen,
  Brain,
  ChevronRight,
  CheckCircle,
  XCircle,
  Info,
  RefreshCw,
  Stethoscope,
  Download,
  Play,
  Pause,
  SplitSquareHorizontal,
  Settings,
  Zap,
  Layers,
  AlertTriangle,
  Heart,
  Sliders,
  RotateCcw,
  Palette,
  Gauge
} from 'lucide-react';

// --- Constants ---
const DEFAULT_CANVAS_WIDTH = 800;
const DEFAULT_CANVAS_HEIGHT = 200;

// --- 12-LEAD AXIS MULTIPLIERS (Legacy Static & Basic Sim) ---
const LEADS = {
  I: 0.7,
  II: 1.0,
  III: 0.5,
  aVR: -0.8,
  aVL: 0.3,
  aVF: 0.8,
  V1: -0.6,
  V2: -0.3,
  V3: 0.4,
  V4: 0.6,
  V5: 1.0,
  V6: 0.8
};
const LEAD_NAMES = Object.keys(LEADS);

// --- TRUE 3D VECTORCARDIOGRAPHY LEAD PROJECTION VECTORS ---
// Axes: +X = Patient Left, +Y = Inferior (Feet), +Z = Anterior (Chest Front)
const LEAD_VECTORS_3D = {
  I:   [ 1.000,  0.000,  0.000],
  II:  [ 0.500,  0.866,  0.000],
  III: [-0.500,  0.866,  0.000],
  aVR: [-0.866, -0.500,  0.000],
  aVL: [ 0.866, -0.500,  0.000],
  aVF: [ 0.000,  1.000,  0.000],
  V1:  [-0.250,  0.050,  0.967],
  V2:  [ 0.000,  0.050,  0.999],
  V3:  [ 0.350,  0.150,  0.925],
  V4:  [ 0.650,  0.220,  0.727],
  V5:  [ 0.880,  0.180,  0.439],
  V6:  [ 0.980,  0.120,  0.159]
};

// --- CLINICAL 4x3 ECG LAYOUT GROUPS ---
const LEAD_GROUPS = [
  ['I', 'II', 'III'],
  ['aVR', 'aVL', 'aVF'],
  ['V1', 'V2', 'V3'],
  ['V4', 'V5', 'V6']
];

// --- DEFAULT CONDUCTION COLOR PALETTE (User Customizable) ---
const DEFAULT_CONDUCTION_COLORS = {
  sinus_normal: '#0f172a',       // Normal sinus P, narrow QRS, concordant T (ECG ink)
  sinus_heart: '#ef4444',        // Normal sinus depolarization highlight on heart
  ectopic_atrial: '#d97706',     // Ectopic atrial (PAC)
  retrograde_atrial: '#ec4899',  // Retrograde VA atrial activation (inverted P')
  kent_preexcitation: '#10b981', // WPW Kent Bundle / Delta wave
  aberrant_bbb: '#2563eb',       // Bundle Branch Block / Aberrancy
  ventricular_ectopic: '#9333ea',// PVC / Ventricular myocardial origin
  discordant_repol: '#ea580c',   // Discordant T-wave (BBB / PVC / WPW)
  vfib_chaos: '#dc2626',         // R-on-T / VFib storm
  afib_chaos: '#f59e0b'          // Atrial Fibrillation f-waves
};

// --- OG RESTING COLORS FOR ANATOMICAL HEART ZONES ---
const ZONE_OG_COLORS = {
  ra_high: '#fecdd3',
  ra_mid: '#fecdd3',
  ra_low: '#fecdd3',
  la: '#fda4af',
  rv_base: '#fda4af',
  rv_wall: '#fda4af',
  septum: '#fb7185',
  lv_wall: '#f43f5e',
  lv_apex: '#f43f5e',
  sa: '#fde047',
  av: '#93c5fd',
  his: '#cbd5e1',
  rbb: '#cbd5e1',
  lbb: '#cbd5e1',
  kent: '#a7f3d0'
};

const REFRACTORY_GRAY = '#64748b';

// --- COLOR INTERPOLATION HELPER ---
function hexToRgb(hex) {
  const clean = (hex || '#64748b').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpHex(hexA, hexB, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

// --- TRANSLATIONS ---
const TRANSLATIONS = {
  en: {
    appTitle: "CardioLearn",
    edition: "MedStudent Edition",
    studyMode: "Study Mode",
    quizMode: "Quiz Mode",
    compareMode: "ECG Comparison",
    simulatorMode: "Live Simulator",
    createBeatMode: "Create Your Beat",
    installApp: "Install App",
    selectCondition: "Select Condition",
    quickTipTitle: "Quick Tip",
    selectRhythmTip: "Select a rhythm to see a quick tip.",
    spotDiagnosis: "Spot Diagnosis",
    identifyRhythm: "Identify the rhythm shown on the monitor strip.",
    score: "Score",
    hr: "HR",
    analyze: "Analyze the rate, regularity, and waveforms carefully.",
    correct: "Correct!",
    incorrect: "Incorrect",
    rhythmWas: "The rhythm was",
    why: "Why?",
    nextCase: "Next Case",
    regularity: "Regularity",
    pWave: "P-Wave",
    qrsComplex: "QRS Complex",
    pathophysiology: "Pathophysiology",
    clinicalManagement: "Clinical Management",
    leadII: "Lead II",
    compareTitle: "Rhythm Comparison Tool",
    compareInstr: "Select two rhythms to compare side-by-side against Normal Sinus Rhythm.",
    rhythmA: "Rhythm A",
    rhythmB: "Rhythm B",
    baseline: "Baseline (NSR)",
    controls: "Rhythm Controls",
    liveView: "LIVE VIEW",
    scroll: "Scroll:",
    pattern: "Pattern",
    grouping: "Grouping",
    mechAction: "Mechanical Action",
    currPhase: "Current Phase",
    beatDropped: "BEAT DROPPED",
    ectopic: "ECTOPIC BEAT",
    sgarbossa: "Sgarbossa Criteria (STEMI in LBBB):",
    prematureControls: "Premature Controls",
    slow: "Slow",
    fast: "Fast",
    p_wave: "Atrial Contraction",
    pr_segment: "AV Delay (Filling)",
    qrs: "Ventricular Contraction",
    st_segment: "Ventricles Emptying",
    t_wave: "Repolarization",
    rest: "Diastole (Relaxation)",
    random: "Random",
    bigeminy: "Bigeminy",
    trigeminy: "Trigeminy",
    quadrigeminy: "Quadrigeminy",
    single: "Single",
    couplet: "Couplet",
    triplet: "Triplet",
    quadruplet: "Quadruplet",
    twelveLead: "12-Lead ECG",
    singleLead: "Single Lead (II)",
    regularVal: "Regular",
    irregularVal: "Irregular",
    presentVal: "Present",
    absentVal: "Absent",
    wideVal: "Wide",
    narrowVal: "Narrow",
    // Create Your Beat / EP Lab
    epLabTitle: "Create Your Beat — EP Lab",
    epLabSubtitle: "Asystolic Heart • Click any anatomical zone to fire a propagating impulse",
    asystole: "ASYSTOLE",
    sweepMode: "ICU Sweep",
    scrollMode: "Scroll Paper",
    timeScale: "Time",
    paperSpeedLabel: "Speed",
    teachingColors: "Teaching Colors",
    clinicalInk: "Clinical Ink",
    customizeColors: "Colors",
    resetColors: "Reset Colors",
    clearReset: "Asystole / Reset",
    defibrillate: "Defibrillate / Adenosine",
    induceAfib: "Induce AFib",
    epDashboard: "Conduction Dashboard",
    saExcitability: "SA Node Excitability",
    avAntegrade: "AV Node Antegrade",
    avRetrograde: "AV Retrograde (VA)",
    avErp: "AV Refractory (ERP)",
    hisConduct: "Bundle of His",
    rbbConduct: "Right Bundle (RBB)",
    lbbConduct: "Left Bundle (LBB)",
    kentBundle: "Kent Bundle (WPW)",
    kentSide: "Kent Insertion",
    kentDir: "Kent Direction",
    physicsToggles: "EP Physics",
    enforceRefractory: "Refractory Periods",
    allowArrhythmia: "R-on-T & Reentry",
    optNormal: "Normal",
    optReduced: "Reduced (Slow)",
    optBlocked: "Blocked",
    optSlow1st: "Slow (1st° Block)",
    optWenckebach: "Wenckebach (Type I)",
    optMobitz2: "Mobitz II",
    optComplete3rd: "Complete (3rd° Block)",
    optIntact: "Intact",
    optDelayed: "Delayed (Incomplete)",
    optLeftA: "Left (Type A)",
    optRightB: "Right (Type B)",
    optBidir: "Bidirectional",
    optAnteOnly: "Antegrade Only",
    optRetroOnly: "Retrograde (Concealed)",
    epLogTitle: "Conduction Event Log",
    clickHint: "Click any region on the heart schematic to pace",
    tissueLegendReady: "Repolarized (OG)",
    tissueLegendDepol: "Depolarizing",
    tissueLegendArp: "Refractory (Gray)",
    tissueLegendRrp: "Repolarizing (Fade)",
    reentryActive: "REENTRY / ARRHYTHMIA ACTIVE",
    afibActive: "ATRIAL FIBRILLATION ACTIVE",
    // Color labels
    col_sinus_normal: "Normal Sinus Trace",
    col_sinus_heart: "Normal Heart Flash",
    col_ectopic_atrial: "Ectopic Atrial (PAC)",
    col_retrograde_atrial: "Retrograde Atrial (Inv P')",
    col_kent_preexcitation: "Kent / Delta Wave",
    col_aberrant_bbb: "Aberrant / BBB",
    col_ventricular_ectopic: "Ventricular Ectopic (PVC)",
    col_discordant_repol: "Discordant T-Wave",
    col_afib_chaos: "Atrial Fibrillation (f-waves)",
    // Zone names
    z_sa: "SA Node",
    z_ra_high: "High Right Atrium",
    z_ra_mid: "Mid Right Atrium",
    z_ra_low: "Low Right Atrium",
    z_la: "Left Atrium",
    z_av: "AV Node (Junction)",
    z_kent: "Kent Bundle (WPW)",
    z_his: "Bundle of His",
    z_rbb: "Right Bundle Branch",
    z_lbb: "Left Bundle Branch",
    z_septum: "Interventricular Septum",
    z_rv_base: "RVOT / RV Base",
    z_rv_wall: "RV Free Wall",
    z_lv_wall: "LV Free Wall",
    z_lv_apex: "LV Apex"
  },
  ka: {
    appTitle: "CardioLearn",
    edition: "სტუდენტური გამოცემა",
    studyMode: "სწავლის რეჟიმი",
    quizMode: "ტესტირების რეჟიმი",
    compareMode: "ECG შედარება",
    simulatorMode: "ლაივ სიმულატორი",
    createBeatMode: "შექმენი შენი რიტმი",
    installApp: "აპლიკაციის დაყენება",
    selectCondition: "აირჩიეთ მდგომარეობა",
    quickTipTitle: "სწრაფი რჩევა",
    selectRhythmTip: "აირჩიეთ რიტმი რჩევის სანახავად.",
    spotDiagnosis: "მყისიერი დიაგნოზი",
    identifyRhythm: "ამოიცანით ეკგ რიტმი მონიტორზე.",
    score: "ქულა",
    hr: "HR",
    analyze: "ყურადღებით გააანალიზეთ სიხშირე, რეგულარობა და კბილები.",
    correct: "სწორია!",
    incorrect: "არასწორია",
    rhythmWas: "ეს რიტმი იყო",
    why: "რატომ?",
    nextCase: "შემდეგი შემთხვევა",
    regularity: "რეგულარობა",
    pWave: "P-კბილი",
    qrsComplex: "QRS კომპლექსი",
    pathophysiology: "პათოფიზიოლოგია",
    clinicalManagement: "კლინიკური მართვა",
    leadII: "განხრა II",
    compareTitle: "რიტმების შედარება",
    compareInstr: "აირჩიეთ ორი რიტმი შესადარებლად ნორმალური სინუსური რიტმის ფონზე.",
    rhythmA: "რიტმი A",
    rhythmB: "რიტმი B",
    baseline: "ნორმა (NSR)",
    controls: "რიტმის კონტროლი",
    liveView: "ლაივ რეჟიმი",
    scroll: "სიჩქარე:",
    pattern: "პატერნი",
    grouping: "დაჯგუფება",
    mechAction: "მექანიკური მოქმედება",
    currPhase: "მიმდინარე ფაზა",
    beatDropped: "დარტყმა გამოტოვებულია",
    ectopic: "ექტოპიური დარტყმა",
    sgarbossa: "სგარბოსას კრიტერიუმები (STEMI LBBB-ში):",
    prematureControls: "ექსტრასისტოლის კონტროლი",
    slow: "ნელა",
    fast: "სწრაფად",
    p_wave: "წინაგულების შეკუმშვა",
    pr_segment: "AV დაყოვნება (შევსება)",
    qrs: "პარკუჭების შეკუმშვა",
    st_segment: "პარკუჭების დაცლა",
    t_wave: "რეპოლარიზაცია",
    rest: "დიასტოლა (მოდუნება)",
    random: "შემთხვევითი",
    bigeminy: "ბიგემინია",
    trigeminy: "ტრიგემინია",
    quadrigeminy: "კვადრიგემინია",
    single: "ერთეული",
    couplet: "წყვილი",
    triplet: "ტრიპლეტი",
    quadruplet: "კვადრიპლეტი",
    twelveLead: "12-განხრიანი ეკგ",
    singleLead: "ერთი განხრა (II)",
    regularVal: "რეგულარული",
    irregularVal: "არარეგულარული",
    presentVal: "არის",
    absentVal: "არ არის",
    wideVal: "ფართო",
    narrowVal: "ვიწრო",
    // Create Your Beat / EP Lab
    epLabTitle: "შექმენი შენი რიტმი — EP ლაბორატორია",
    epLabSubtitle: "ასისტოლიური გული • დააჭირეთ გულის ნებისმიერ უბანს იმპულსის გასაშვებად",
    asystole: "ასისტოლია",
    sweepMode: "მონიტორი (Sweep)",
    scrollMode: "ლენტა (Scroll)",
    timeScale: "დრო",
    paperSpeedLabel: "სიჩქარე",
    teachingColors: "სასწავლო ფერები",
    clinicalInk: "შავი კალამი",
    customizeColors: "ფერები",
    resetColors: "განულება",
    clearReset: "ასისტოლია / განულება",
    defibrillate: "დეფიბრილაცია / ადენოზინი",
    induceAfib: "AFib-ის გამოწვევა",
    epDashboard: "გამტარებლობის პანელი",
    saExcitability: "SA კვანძის აგზნებადობა",
    avAntegrade: "AV კვანძი (ანტეგრადული)",
    avRetrograde: "AV რეტროგრადული (VA)",
    avErp: "AV რეფრაქტერობა (ERP)",
    hisConduct: "ჰისის კონა",
    rbbConduct: "მარჯვენა ფეხი (RBB)",
    lbbConduct: "მარცხენა ფეხი (LBB)",
    kentBundle: "კენტის კონა (WPW)",
    kentSide: "კენტის მხარე",
    kentDir: "კენტის მიმართულება",
    physicsToggles: "ფიზიოლოგიის წესები",
    enforceRefractory: "რეფრაქტერული პერიოდი",
    allowArrhythmia: "R-on-T და Re-entry",
    optNormal: "ნორმალური",
    optReduced: "შენელებული",
    optBlocked: "დაბლოკილი",
    optSlow1st: "შენელებული (I ხარ.)",
    optWenckebach: "ვენკებახი (ტიპი I)",
    optMobitz2: "მობიტც II",
    optComplete3rd: "სრული (III ხარ.)",
    optIntact: "ინტაქტური",
    optDelayed: "დაყოვნებული (არასრ.)",
    optLeftA: "მარცხენა (ტიპი A)",
    optRightB: "მარჯვენა (ტიპი B)",
    optBidir: "ორმხრივი",
    optAnteOnly: "მხოლოდ ანტეგრადული",
    optRetroOnly: "მხოლოდ რეტროგრადული (ფარული)",
    epLogTitle: "გამტარებლობის ჟურნალი",
    clickHint: "დააწკაპუნეთ გულის ნებისმიერ უბანზე იმპულსისთვის",
    tissueLegendReady: "რეპოლარიზებული (OG)",
    tissueLegendDepol: "დეპოლარიზაცია",
    tissueLegendArp: "რეფრაქტერული (ნაცრისფერი)",
    tissueLegendRrp: "აღდგენა (გადასვლა)",
    reentryActive: "აქტიური RE-ENTRY / არითმია",
    afibActive: "აქტიური წინაგულთა ფიბრილაცია (AFib)",
    // Color labels
    col_sinus_normal: "ნორმალური სინუსური",
    col_sinus_heart: "ნორმალური გულის ფერი",
    col_ectopic_atrial: "ექტოპიური წინაგული (PAC)",
    col_retrograde_atrial: "რეტროგრადული P'",
    col_kent_preexcitation: "კენტის კონა / დელტა",
    col_aberrant_bbb: "აბერანტული / ბლოკადა",
    col_ventricular_ectopic: "პარკუჭოვანი (PVC)",
    col_discordant_repol: "დისკორდანტული T-კბილი",
    col_afib_chaos: "წინაგულთა ფიბრილაცია (f-ტალღები)",
    // Zone names
    z_sa: "სინუსის (SA) კვანძი",
    z_ra_high: "მარჯვენა წინაგული (ზედა)",
    z_ra_mid: "მარჯვენა წინაგული (შუა)",
    z_ra_low: "მარჯვენა წინაგული (ქვედა)",
    z_la: "მარცხენა წინაგული",
    z_av: "AV კვანძი (შენაერთი)",
    z_kent: "კენტის კონა (WPW)",
    z_his: "ჰისის კონა",
    z_rbb: "მარჯვენა ფეხი (RBB)",
    z_lbb: "მარცხენა ფეხი (LBB)",
    z_septum: "პარკუჭთაშუა ძგიდე",
    z_rv_base: "მარჯვენა პარკუჭი (RVOT/ფუძე)",
    z_rv_wall: "მარჯვენა პარკუჭის კედელი",
    z_lv_wall: "მარცხენა პარკუჭის კედელი",
    z_lv_apex: "მარცხენა პარკუჭის მწვერვალი"
  }
};

// --- SEGMENTS (Legacy Static Engine) ---
const P_WAVE_NORMAL = [0, 1, 2, 2.5, 3, 2.5, 2, 1, 0];
const P_WAVE_M_SHAPE = [0, 0.5, 1.5, 2.5, 3, 2.2, 2, 2.2, 3, 2.5, 1.5, 0.5, 0];
const P_WAVE_TALL = [0, 2, 4, 6, 7.5, 6, 4, 2, 0];
const P_WAVE_BIPHASIC = [0, 1.5, 2.5, 1, 0, -1, -2.5, -1.5, 0];
const P_WAVE_INVERTED = [0, -1, -2, -2.5, -3, -2.5, -2, -1, 0];
const FLUTTER_WAVE = [0, -2, -4, -6, -8, -5, -2, 0, 1, 2, 1, 0];
const QRS_T_NORMAL = [-2, 35, -8, 0, 0, 0, 0, 0.5, 1, 2, 3, 5, 6, 6.5, 6, 5, 3, 2, 1, 0.5, 0];
const QRS_WIDE_ESCAPE = [-2, 10, 25, 10, -10, -20, -10, 0, 0, 0, 2, 4, 6, 8, 6, 4, 2, 0];
const PVC_A = [0, 0, -5, 10, 45, 15, -15, -30, -10, -5, -8, -10, -8, -5, -2, 0];
const PVC_B = [0, 0, 5, -10, -45, -15, 15, 30, 10, 5, 8, 10, 8, 5, 2, 0];
const PVC_C = [0, 0, -5, 20, 10, 40, 5, -20, -10, -5, -7, -5, -3, -1, 0];
const WPW_COMPLEX = [...P_WAVE_NORMAL, 0, 2, 5, 10, 25, 40, 15, -10, -2, -1, 0, 1, 2, 3, 2, 1, 0];
const NORMAL_COMPLEX = [...P_WAVE_NORMAL, 0, 0, 0, ...QRS_T_NORMAL];
const PAC_MID_COMPLEX = [...P_WAVE_BIPHASIC, 0, 0, 0, ...QRS_T_NORMAL];
const PAC_LOW_COMPLEX = [...P_WAVE_INVERTED, 0, 0, 0, ...QRS_T_NORMAL];
const LBBB_COMPLEX = [...P_WAVE_NORMAL, 0, 0, 0, -2, 15, 32, 25, 38, 20, -5, -3, -4, -6, -8, -9, -8, -6, -4, -2, 0];
const RBBB_COMPLEX = [...P_WAVE_NORMAL, 0, 0, 0, 5, -15, 35, -10, -2, -4, -6, -5, -3, -1, 0];
const LAH_COMPLEX = [...P_WAVE_M_SHAPE, 0, 0, ...QRS_T_NORMAL];
const RAH_COMPLEX = [...P_WAVE_TALL, 0, 0, 0, ...QRS_T_NORMAL];
const AVB1_COMPLEX = [...P_WAVE_NORMAL, ...Array(12).fill(0), ...QRS_T_NORMAL];
const VTACH_COMPLEX = [0, 5, 10, 20, 35, 20, 0, -15, -25, -15, -5];
const AFIB_COMPLEX = [0, 0, -2, 35, -8, 0, 0, 0.5, 1, 3, 5, 6, 5, 3, 1, 0];

// --- RHYTHM DEFINITIONS ---
const RHYTHMS = {
  NSR: { id: 'NSR', name_en: "Normal Sinus Rhythm", name_ka: "ნორმალური სინუსური რიტმი", bpm: 70, desc_en: "Normal electrical activity.", desc_ka: "ნორმალური ელექტრული აქტივობა.", mgmt_en: "None.", mgmt_ka: "არ მოითხოვს ჩარევას.", regular: true, hasP: true, qrsWidth: 1, beatShape: NORMAL_COMPLEX, interval: 40, randomness: 2, noise: 0 },
  SB: { id: 'SB', name_en: "Sinus Bradycardia", name_ka: "სინუსური ბრადიკარდია", bpm: 45, desc_en: "Normal rhythm < 60 bpm.", desc_ka: "ნორმალური რიტმი < 60.", mgmt_en: "Monitor.", mgmt_ka: "მონიტორინგი.", regular: true, hasP: true, qrsWidth: 1, beatShape: NORMAL_COMPLEX, interval: 90, randomness: 2, noise: 0 },
  ST: { id: 'ST', name_en: "Sinus Tachycardia", name_ka: "სინუსური ტაქიკარდია", bpm: 120, desc_en: "Normal rhythm > 100 bpm.", desc_ka: "ნორმალური რიტმი > 100.", mgmt_en: "Treat cause.", mgmt_ka: "მიზეზის მკურნალობა.", regular: true, hasP: true, qrsWidth: 1, beatShape: NORMAL_COMPLEX, interval: 15, randomness: 1, noise: 0 },
  VFIB: { id: 'VFIB', name_en: "Ventricular Fibrillation", name_ka: "პარკუჭოვანი ფიბრილაცია", bpm: 300, desc_en: "Chaotic.", desc_ka: "ქაოტური.", mgmt_en: "Defibrillation.", mgmt_ka: "დეფიბრილაცია.", type: 'chaos', beatShape: null, interval: 0, randomness: 0, noise: 0 },
  AFLUT: { id: 'AFLUT', name_en: "Atrial Flutter", name_ka: "წინაგულთა თრთოლვა", bpm: 150, desc_en: "Saw-tooth waves.", desc_ka: "ხერხისებრი ტალღები.", mgmt_en: "Rate control.", mgmt_ka: "სიხშირის კონტროლი.", regular: true, flutter: true, qrsWidth: 1, beatShape: null, interval: 25, randomness: 0, noise: 0 },
  AFIB: { id: 'AFIB', name_en: "Atrial Fibrillation", name_ka: "წინაგულთა ფიბრილაცია", bpm: 130, desc_en: "Irregularly irregular.", desc_ka: "არარეგულარულად არარეგულარული.", mgmt_en: "Rate control/Anticoag.", mgmt_ka: "სიხშირის კონტროლი/ანტიკოაგ.", regular: false, hasP: false, qrsWidth: 1, beatShape: AFIB_COMPLEX, interval: 35, randomness: 40, noise: 1.5 },
  VT: { id: 'VT', name_en: "Ventricular Tachycardia", name_ka: "პარკუჭოვანი ტაქიკარდია", bpm: 160, desc_en: "Wide complex tachy.", desc_ka: "განიერკომპლექსიანი ტაქი.", mgmt_en: "Cardiovert/Defib.", mgmt_ka: "კარდიოვერსია/დეფიბ.", regular: true, hasP: false, qrsWidth: 2.5, beatShape: VTACH_COMPLEX, interval: 10, randomness: 2, noise: 0.5 },
  WPW: { id: 'WPW', name_en: "Wolff-Parkinson-White", name_ka: "ვოლფ-პარკინსონ-უაიტი", bpm: 70, desc_en: "Delta wave.", desc_ka: "დელტა ტალღა.", mgmt_en: "Ablation.", mgmt_ka: "აბლაცია.", regular: true, hasP: true, deltaWave: true, kent: true, qrsWidth: 1.5, beatShape: WPW_COMPLEX, interval: 40, randomness: 2, noise: 0 },
  PVC_MONO: { id: 'PVC_MONO', name_en: "PVC (Monomorphic)", name_ka: "PVC (მონომორფული)", bpm: 70, desc_en: "Wide ectopic beat.", desc_ka: "განიერი ექტოპიური დარტყმა.", mgmt_en: "Monitor.", mgmt_ka: "მონიტორინგი.", ectopic: 'ventricle', hasP: true, premature: true, qrsWidth: 1, beatShape: NORMAL_COMPLEX, interval: 40, randomness: 1, noise: 0 },
  PVC_POLY: { id: 'PVC_POLY', name_en: "PVC (Polymorphic)", name_ka: "PVC (პოლიმორფული)", bpm: 70, desc_en: "Multifocal PVCs.", desc_ka: "მულტიფოკალური PVC.", mgmt_en: "Check lytes.", mgmt_ka: "ელექტროლიტები.", ectopic: 'ventricle_poly', hasP: true, premature: true, qrsWidth: 1, beatShape: NORMAL_COMPLEX, interval: 40, randomness: 1, noise: 0 },
  PAC_HIGH: { id: 'PAC_HIGH', name_en: "PAC (High Atrium)", name_ka: "PAC (მაღალი წინაგული)", bpm: 70, desc_en: "Early upright P.", desc_ka: "ადრეული დადებითი P.", mgmt_en: "Benign.", mgmt_ka: "კეთილთვისებიანი.", ectopic: 'high_atrium', hasP: true, premature: true, qrsWidth: 1, beatShape: NORMAL_COMPLEX, interval: 40, randomness: 1, noise: 0 },
  PAC_MID: { id: 'PAC_MID', name_en: "PAC (Mid Atrium)", name_ka: "PAC (შუა წინაგული)", bpm: 70, desc_en: "Biphasic P.", desc_ka: "ბიფაზური P.", mgmt_en: "Benign.", mgmt_ka: "კეთილთვისებიანი.", ectopic: 'mid_atrium', hasP: true, premature: true, qrsWidth: 1, beatShape: PAC_MID_COMPLEX, interval: 40, randomness: 1, noise: 0 },
  PAC_LOW: { id: 'PAC_LOW', name_en: "PAC (Low Atrium)", name_ka: "PAC (დაბალი წინაგული)", bpm: 70, desc_en: "Inverted P.", desc_ka: "ინვერსიული P.", mgmt_en: "Benign.", mgmt_ka: "კეთილთვისებიანი.", ectopic: 'low_atrium', hasP: true, premature: true, qrsWidth: 1, beatShape: PAC_LOW_COMPLEX, interval: 40, randomness: 1, noise: 0 },
  LBBB: { id: 'LBBB', name_en: "Left Bundle Branch Block", name_ka: "LBBB", bpm: 70, desc_en: "Wide notched R.", desc_ka: "განიერი დეფორმირებული R.", mgmt_en: "Check for STEMI.", mgmt_ka: "STEMI-ს გამორიცხვა.", regular: true, hasP: true, qrsWidth: 2.5, morphology: 'notched', delay: 'left', beatShape: LBBB_COMPLEX, interval: 40, randomness: 2, noise: 0 },
  RBBB: { id: 'RBBB', name_en: "Right Bundle Branch Block", name_ka: "RBBB", bpm: 70, desc_en: "Rabbit ears.", desc_ka: "კურდღლის ყურები.", mgmt_en: "Benign/Strain.", mgmt_ka: "კეთილთვისებიანი/გადაძაბვა.", regular: true, hasP: true, qrsWidth: 2.5, morphology: 'rsr', delay: 'right', beatShape: RBBB_COMPLEX, interval: 40, randomness: 2, noise: 0 },
  AV1: { id: 'AV1', name_en: "1st Degree AV Block", name_ka: "AV ბლოკადა I", bpm: 70, desc_en: "Long PR.", desc_ka: "გრძელი PR.", mgmt_en: "Monitor.", mgmt_ka: "მონიტორინგი.", regular: true, hasP: true, prLong: true, qrsWidth: 1, beatShape: AVB1_COMPLEX, interval: 40, randomness: 1, noise: 0 },
  AV2_1: { id: 'AV2_1', name_en: "2nd Degree AV Block (Type I)", name_ka: "AV ბლოკადა II (ტიპი 1)", bpm: 70, desc_en: "Wenckebach.", desc_ka: "ვენკებახი.", mgmt_en: "Benign.", mgmt_ka: "კეთილთვისებიანი.", type: 'wenckebach', hasP: true, qrsWidth: 1, beatShape: null, interval: 35, randomness: 1, noise: 0 },
  AV2_2: { id: 'AV2_2', name_en: "2nd Degree AV Block (Type II)", name_ka: "AV ბლოკადა II (ტიპი 2)", bpm: 60, desc_en: "Mobitz II.", desc_ka: "მობიტც II.", mgmt_en: "Pacemaker.", mgmt_ka: "პეისმეიკერი.", type: 'mobitz2', hasP: true, qrsWidth: 1, beatShape: null, interval: 35, randomness: 0.5, noise: 0 },
  AV3: { id: 'AV3', name_en: "3rd Degree AV Block", name_ka: "AV ბლოკადა III", bpm: 40, desc_en: "AV Dissociation.", desc_ka: "AV დისოციაცია.", mgmt_en: "Pacemaker.", mgmt_ka: "პეისმეიკერი.", type: 'complete_block', qrsWidth: 2.5, beatShape: null, interval: 0, randomness: 0, noise: 0 },
  FREDERICK: { id: 'FREDERICK', name_en: "Frederick's Syndrome", name_ka: "ფრედერიკის სინდრომი", bpm: 42, desc_en: "Atrial Fibrillation (or Flutter) combined with Complete (3rd-degree) AV Block. Fibrillatory f-waves replace P-waves while a regular slow escape pacemaker drives the ventricles.", desc_ka: "წინაგულთა ფიბრილაციისა (ან თრთოლვის) და სრული (III ხარისხის) AV ბლოკადის კომბინაცია. P კბილები ჩანაცვლებულია ფიბრილაციური f-ტალღებით, პარკუჭები კი იკუმშება ნელი, რეგულარული რიტმით.", mgmt_en: "Permanent pacemaker + Anticoagulation.", mgmt_ka: "მუდმივი პეისმეიკერი + ანტიკოაგულაცია.", type: 'frederick', regular: true, hasP: false, qrsWidth: 2.5, beatShape: null, interval: 0, randomness: 0, noise: 1.5 },
  SSS: { id: 'SSS', name_en: "Sick Sinus Syndrome", name_ka: "სინუსის სისუსტის სინდრომი", bpm: 60, desc_en: "Tachy-Brady.", desc_ka: "ტაქი-ბრადი.", mgmt_en: "Pacemaker.", mgmt_ka: "პეისმეიკერი.", type: 'sss', hasP: true, qrsWidth: 1, beatShape: NORMAL_COMPLEX, interval: 40, randomness: 2, noise: 0 },
  LAH: { id: 'LAH', name_en: "Left Atrial Hypertrophy", name_ka: "მარცხენა წინაგულის ჰიპერტროფია", bpm: 70, desc_en: "P-Mitrale.", desc_ka: "P-მიტრალე.", mgmt_en: "Treat cause.", mgmt_ka: "მიზეზის მკურნალობა.", regular: true, hasP: true, pMorph: 'bifid', qrsWidth: 1, delay: 'left_atrium', beatShape: LAH_COMPLEX, interval: 40, randomness: 2, noise: 0 },
  RAH: { id: 'RAH', name_en: "Right Atrial Hypertrophy", name_ka: "მარჯვენა წინაგულის ჰიპერტროფია", bpm: 70, desc_en: "P-Pulmonale.", desc_ka: "P-პულმონალე.", mgmt_en: "Treat cause.", mgmt_ka: "მიზეზის მკურნალობა.", regular: true, hasP: true, pMorph: 'peaked', qrsWidth: 1, force: 'right_atrium', beatShape: RAH_COMPLEX, interval: 40, randomness: 2, noise: 0 }
};

// --- SHARED ECG PINK PAPER GRID HELPER ---
function drawEcgGrid(ctx, w, h, smallStep = 5, largeStep = 25, xOffset = 0) {
  ctx.fillStyle = '#fff5f7';
  ctx.fillRect(0, 0, w, h);

  const offsetSmall = ((xOffset % smallStep) + smallStep) % smallStep;
  const offsetLarge = ((xOffset % largeStep) + largeStep) % largeStep;

  ctx.lineWidth = 0.5;
  ctx.strokeStyle = '#ffd6de';
  ctx.beginPath();
  for (let x = -offsetSmall; x < w; x += smallStep) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0; y < h; y += smallStep) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  ctx.lineWidth = 1;
  ctx.strokeStyle = '#fda4af';
  ctx.beginPath();
  for (let x = -offsetLarge; x < w; x += largeStep) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0; y < h; y += largeStep) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
}

// --- LEGACY STATIC ENGINE (For Study / Quiz / Compare Modes) ---
const ECGGraphStatic = ({ rhythmId, isRunning = true, lead = 'II', width = null, height = 200 }) => {
  const canvasRef = useRef(null);
  const dataPoints = useRef([]);
  const xOffset = useRef(0);
  const GRID_SIZE = 20;
  const SPEED = 1.5;

  const generatePoints = useCallback(() => {
    const rhythm = RHYTHMS[rhythmId] || RHYTHMS.NSR;
    let points = [];
    let x = 0;
    const X_STEP = 2;
    const TOTAL_STEPS = 10000;

    if (rhythmId === 'VFIB') {
      for (let i = 0; i < TOTAL_STEPS; i++) {
        const y = Math.sin(i * 0.1) * 10 + Math.sin(i * 0.25 + Math.random()) * 8 + Math.sin(i * 0.5 + Math.random()) * 5 + (Math.random() * 4 - 2);
        points.push({ x: i * X_STEP, y: -y });
      }
      return points;
    }
    if (rhythmId === 'AFLUT') {
      const yBuffer = new Array(TOTAL_STEPS).fill(0);
      const F_WAVE_INTERVAL = 12;
      for (let i = 0; i < TOTAL_STEPS; i += F_WAVE_INTERVAL) {
        FLUTTER_WAVE.forEach((val, idx) => { if (i + idx < TOTAL_STEPS) yBuffer[i + idx] = val; });
      }
      let fWaveCount = 0;
      for (let i = 0; i < TOTAL_STEPS; i += F_WAVE_INTERVAL) {
        if (fWaveCount % 3 === 0) {
          const qrsOffset = i + 5;
          QRS_T_NORMAL.forEach((val, idx) => { if (qrsOffset + idx < TOTAL_STEPS) yBuffer[qrsOffset + idx] = val + (yBuffer[qrsOffset + idx] * 0.5); });
        }
        fWaveCount++;
      }
      for (let i = 0; i < TOTAL_STEPS; i++) { points.push({ x: i * X_STEP, y: -yBuffer[i] }); }
      return points;
    }

    if (rhythmId === 'AV3') {
      const yBuffer = new Array(TOTAL_STEPS).fill(0);
      const P_INTERVAL = 60;
      for (let i = 0; i < TOTAL_STEPS; i += P_INTERVAL) {
        P_WAVE_NORMAL.forEach((val, idx) => { if (i + idx < TOTAL_STEPS) yBuffer[i + idx] += val; });
      }
      const QRS_INTERVAL = 140;
      const OFFSET = 30;
      for (let i = OFFSET; i < TOTAL_STEPS; i += QRS_INTERVAL) {
        QRS_WIDE_ESCAPE.forEach((val, idx) => { if (i + idx < TOTAL_STEPS) yBuffer[i + idx] += val; });
      }
      for (let i = 0; i < TOTAL_STEPS; i++) { points.push({ x: i * X_STEP, y: -yBuffer[i] }); }
      return points;
    }

    if (rhythmId === 'FREDERICK') {
      const yBuffer = new Array(TOTAL_STEPS).fill(0);
      for (let i = 0; i < TOTAL_STEPS; i++) {
        yBuffer[i] = Math.sin(i * 0.35) * 1.4 + Math.sin(i * 0.72 + 1.1) * 1.1 + (Math.random() * 1.6 - 0.8);
      }
      const QRS_INTERVAL = 135;
      const OFFSET = 25;
      for (let i = OFFSET; i < TOTAL_STEPS; i += QRS_INTERVAL) {
        QRS_WIDE_ESCAPE.forEach((val, idx) => { if (i + idx < TOTAL_STEPS) yBuffer[i + idx] += val; });
      }
      for (let i = 0; i < TOTAL_STEPS; i++) { points.push({ x: i * X_STEP, y: -yBuffer[i] }); }
      return points;
    }

    let sssBeatCounter = 0;
    let wenckebachCycle = 0;
    let mobitz2Cycle = 0;
    let pacCycle = 0;
    let pvcCycle = 0;

    for (let i = 0; i < 200; i++) {
      let currentInterval = rhythm.interval + (Math.random() * rhythm.randomness);
      let currentBeatShape = rhythm.beatShape;

      if (rhythmId === 'PVC_MONO') {
        if (pvcCycle < 3) { currentBeatShape = NORMAL_COMPLEX; currentInterval = 40; }
        else if (pvcCycle === 3) { currentBeatShape = PVC_A; currentInterval = 18; }
        else { currentBeatShape = NORMAL_COMPLEX; currentInterval = 70; }
        pvcCycle = (pvcCycle + 1) % 5;
      } else if (rhythmId === 'PVC_POLY') {
        if (pvcCycle < 3) { currentBeatShape = NORMAL_COMPLEX; currentInterval = 40; }
        else if (pvcCycle === 3) {
          const rand = Math.random();
          if (rand < 0.33) currentBeatShape = PVC_A;
          else if (rand < 0.66) currentBeatShape = PVC_B;
          else currentBeatShape = PVC_C;
          currentInterval = 18;
        } else { currentBeatShape = NORMAL_COMPLEX; currentInterval = 70; }
        pvcCycle = (pvcCycle + 1) % 5;
      } else if (rhythmId === 'PAC_HIGH') {
        if (pacCycle < 2) currentInterval = 40;
        else if (pacCycle === 2) currentInterval = 18;
        else currentInterval = 65;
        pacCycle = (pacCycle + 1) % 4;
      } else if (rhythmId === 'PAC_MID') {
        if (pacCycle < 2) { currentBeatShape = NORMAL_COMPLEX; currentInterval = 40; }
        else if (pacCycle === 2) { currentBeatShape = PAC_MID_COMPLEX; currentInterval = 18; }
        else { currentBeatShape = NORMAL_COMPLEX; currentInterval = 65; }
        pacCycle = (pacCycle + 1) % 4;
      } else if (rhythmId === 'PAC_LOW') {
        if (pacCycle < 2) { currentBeatShape = NORMAL_COMPLEX; currentInterval = 40; }
        else if (pacCycle === 2) { currentBeatShape = PAC_LOW_COMPLEX; currentInterval = 18; }
        else { currentBeatShape = NORMAL_COMPLEX; currentInterval = 65; }
        pacCycle = (pacCycle + 1) % 4;
      } else if (rhythmId === 'AV2_2') {
        if (mobitz2Cycle < 2) { currentBeatShape = NORMAL_COMPLEX; currentInterval = 40; }
        else { currentBeatShape = [...P_WAVE_NORMAL]; currentInterval = 40 + 24; }
        mobitz2Cycle = (mobitz2Cycle + 1) % 3;
      } else if (rhythmId === 'AV2_1') {
        if (wenckebachCycle < 3) {
          const pr = 3 + (wenckebachCycle * 5);
          currentBeatShape = [...P_WAVE_NORMAL, ...Array(pr).fill(0), ...QRS_T_NORMAL];
          currentInterval = 35;
        } else {
          currentBeatShape = [...P_WAVE_NORMAL];
          currentInterval = 60;
        }
        wenckebachCycle = (wenckebachCycle + 1) % 4;
      } else if (rhythmId === 'SSS') {
        if (sssBeatCounter < 6) currentInterval = 18;
        else currentInterval = 200;
        sssBeatCounter = (sssBeatCounter + 1) % 7;
      }

      for (let j = 0; j < currentInterval; j++) {
        const noiseY = rhythm.noise > 0 ? (Math.random() * rhythm.noise * 2 - rhythm.noise) : 0;
        points.push({ x: x, y: noiseY });
        x += X_STEP;
      }
      if (currentBeatShape) {
        currentBeatShape.forEach(val => {
          points.push({ x: x, y: -val });
          x += X_STEP;
        });
      }
    }
    return points;
  }, [rhythmId]);

  useEffect(() => { dataPoints.current = generatePoints(); xOffset.current = 0; }, [rhythmId, generatePoints]);

  const draw = useCallback((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff0f5';
    ctx.fillRect(0, 0, w, h);

    ctx.lineWidth = 0.5;
    ctx.strokeStyle = '#ffc0cb';
    ctx.beginPath();
    for (let x = 0; x < w; x += GRID_SIZE) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 0; y < h; y += GRID_SIZE) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();

    ctx.lineWidth = 1;
    ctx.strokeStyle = '#ff99a8';
    ctx.beginPath();
    for (let x = 0; x < w; x += GRID_SIZE * 5) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 0; y < h; y += GRID_SIZE * 5) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();

    const centerY = h / 2;
    ctx.beginPath();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#000000';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const points = dataPoints.current;
    let started = false;
    const drawAll = width !== null;
    const multiplier = LEADS[lead] || 1;
    const amplitudeScale = height < 200 ? 0.55 : 1.0;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!p) continue;
      const px = p.x - (drawAll ? 0 : xOffset.current);
      const py = centerY + (p.y * multiplier * amplitudeScale);
      if (drawAll || (px >= -20 && px <= w + 20)) {
        if (!started) { ctx.moveTo(px, py); started = true; }
        else { ctx.lineTo(px, py); }
      }
    }
    ctx.stroke();
    if (isRunning && !drawAll) {
      xOffset.current += SPEED;
      if (points.length > 0 && xOffset.current > (points[points.length - 1].x - w)) xOffset.current = 0;
    }
  }, [isRunning, width, lead, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    const render = () => {
      if (canvas && canvas.parentElement) {
        canvas.width = width || canvas.parentElement.offsetWidth;
        canvas.height = height;
        draw(ctx, canvas.width, canvas.height);
      }
      animationFrameId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [draw, width, height]);

  return (
    <div className={`relative group ${width ? 'overflow-visible' : 'w-full h-full'}`}>
      <canvas ref={canvasRef} className="block cursor-crosshair w-full h-full" style={{ width: width ? `${width}px` : '100%', height: `${height}px` }} />
    </div>
  );
};

// --- MULTI-LEAD GRID WRAPPER (4x3 Columns w/ Vertical Dividers) ---
const ECGGrid = ({ rhythmId, isRunning, is12Lead, height }) => {
  const h = is12Lead ? 140 : (height || 250);

  if (!is12Lead) {
    return (
      <div className="block">
        <div className="relative bg-white border border-slate-200 rounded overflow-hidden shadow-sm">
          <ECGGraphStatic rhythmId={rhythmId} isRunning={isRunning} lead="II" height={h} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-100 p-4 relative">
      {LEAD_GROUPS.map((group, colIdx) => (
        <div key={colIdx} className="flex flex-col gap-2 relative">
          {colIdx > 0 && <div className="hidden md:block absolute -left-2 top-0 bottom-0 w-px bg-slate-300" />}
          {group.map(leadKey => (
            <div key={leadKey} className="relative bg-white border border-slate-200 rounded overflow-hidden shadow-sm">
              <div className="absolute top-1 left-2 text-xs font-bold text-slate-800 bg-white/90 px-1 rounded shadow-sm z-10">{leadKey}</div>
              <ECGGraphStatic rhythmId={rhythmId} isRunning={isRunning} lead={leadKey} height={h} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

const CompareCard = ({ rhythmId, t, lang, is12Lead }) => {
  const [isPaused, setIsPaused] = useState(false);
  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden flex flex-col h-full">
      <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
        <span className="font-bold text-slate-700">{RHYTHMS[rhythmId]?.[`name_${lang}`] || rhythmId}</span>
        <button onClick={() => setIsPaused(!isPaused)} className="p-1 rounded hover:bg-slate-200 transition-colors text-slate-700">
          {isPaused ? <Play size={20} fill="currentColor" /> : <Pause size={20} fill="currentColor" />}
        </button>
      </div>
      <div className="w-full flex-1 min-h-[160px]">
        <ECGGrid rhythmId={rhythmId} isRunning={!isPaused} is12Lead={is12Lead} height={160} />
      </div>
      <div className="p-4 flex items-center gap-4 shrink-0 bg-white">
        <p className="text-xs text-slate-500 flex-1">{RHYTHMS[rhythmId][`desc_${lang}`]}</p>
      </div>
    </div>
  );
};

// --- ANATOMICAL HEART & ELECTRODES COMPONENT (For Live Simulator Mode) ---
const HeartAnimation = ({ phase, rhythmKey, meta, is12Lead }) => {
  const rhythm = RHYTHMS[rhythmKey];
  if (!rhythm) return null;

  const cBase = "#cbd5e1";
  const cActive = "#ef4444";
  const cElec = "#94a3b8";
  const cElecActive = "#fbbf24";
  const cElecKent = "#10b981";
  const cEctopic = "#f43f5e";

  const isP = phase === 'p_wave';
  const isPR = phase === 'pr_segment';
  const isQRS = phase === 'qrs';
  const isST = phase === 'st_segment';

  const isAtrialFib = rhythm.name_en.includes("Fibrillation") || rhythm.type === 'frederick';
  let saActive = isP;
  if (rhythm.type === 'sss' && meta?.pause) saActive = false;
  if (isAtrialFib) saActive = Math.random() > 0.5;

  let raActive = isAtrialFib ? Math.random() > 0.45 : isP;
  let laActive = isAtrialFib ? Math.random() > 0.45 : isP;

  const raColor = (rhythm.force === 'right_atrium' && raActive) ? "#b91c1c" : (raActive ? cActive : cBase);
  const laDelay = (rhythm.delay === 'left_atrium' || rhythm.delay === 'left');
  if (laDelay && isP && meta?.pProgress < 0.5) laActive = false;

  const isPremature = meta?.isPremature;
  const isHighPac = rhythm.ectopic === 'high_atrium' && isPremature;
  const isMidPac = rhythm.ectopic === 'mid_atrium' && isPremature;
  const isLowPac = rhythm.ectopic === 'low_atrium' && isPremature;
  const isPVC = (rhythm.ectopic === 'ventricle' || rhythm.ectopic === 'ventricle_poly') && isPremature;

  if (isHighPac || isMidPac || isLowPac) { saActive = false; }

  let avColor = cElec;
  let showX = false;
  let showPermX = false;

  if (rhythm.type === 'complete_block' || rhythm.type === 'frederick') {
    showPermX = true;
    avColor = "#94a3b8";
  } else if (rhythm.type === 'wenckebach') {
    if (meta?.wenckCount === 0) avColor = "#fbbf24";
    if (meta?.wenckCount === 1) avColor = "#f97316";
    if (meta?.wenckCount === 2) avColor = "#ef4444";
    if (meta?.dropped) showX = true;
    if (!isPR) avColor = cElec;
  } else if (rhythm.type === 'mobitz2' && meta?.dropped) {
    showX = true;
  } else if (isPR) {
    avColor = cElecActive;
  }

  let vActive = isQRS || isST;
  let vColor = vActive ? cActive : cBase;
  if (rhythm.name_en.includes("Fibrillation")) vColor = Math.random() > 0.5 ? cActive : cBase;

  let bundleColor = (isQRS) ? cElecActive : cElec;
  if (rhythm.type === 'complete_block' || rhythm.type === 'frederick') bundleColor = (isQRS) ? cEctopic : cElec;
  const kentActive = rhythm.kent && (isPR || isQRS);

  return (
    <div className="relative w-64 h-64 mx-auto transition-all duration-100">
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <defs>
          <filter id="heartShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.15" />
          </filter>
        </defs>

        <g filter="url(#heartShadow)">
          <path d="M 100 105 L 145 110 C 165 80, 150 40, 100 65 Z" fill={laActive ? (laDelay ? "#ef4444" : cActive) : cBase} stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" className="transition-colors duration-100" />
          <path d="M 100 105 L 55 110 C 35 80, 50 40, 100 65 Z" fill={raColor} stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" className="transition-colors duration-100" />
          <path d="M 55 110 C 55 150, 80 180, 125 190 C 145 170, 145 130, 145 110 L 100 105 Z" fill={vColor} stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" className="transition-colors duration-100" />
        </g>

        <circle cx="70" cy="65" r="5" fill={saActive ? cElecActive : cElec} stroke="#1e293b" strokeWidth="1.5" />
        {isHighPac && <circle cx="65" cy="50" r="4" fill={cEctopic} className="animate-pulse" />}
        {isMidPac && <circle cx="80" cy="80" r="4" fill={cEctopic} className="animate-pulse" />}
        {isLowPac && <circle cx="95" cy="90" r="4" fill={cEctopic} className="animate-pulse" />}
        {isPVC && <circle cx="90" cy="150" r="5" fill={cEctopic} className="animate-pulse" />}

        <path d="M 70 65 Q 80 85 95 105" fill="none" stroke={saActive || raActive ? cElecActive : cElec} strokeWidth="2" strokeDasharray="3,3" />
        {rhythm.kent && <path d="M 140 90 Q 155 115 140 135" fill="none" stroke={kentActive ? cElecKent : "#cbd5e1"} strokeWidth="4" strokeLinecap="round" />}

        <circle cx="95" cy="105" r="6" fill={avColor} stroke="#1e293b" strokeWidth="1.5" />
        {showX && <text x="91" y="109" fill="black" fontSize="10" fontWeight="bold">X</text>}
        {showPermX && <text x="89" y="110" fill="red" fontSize="12" fontWeight="bold">XX</text>}

        <path d="M 95 105 L 105 125" fill="none" stroke={bundleColor} strokeWidth="3" />
        <path d="M 105 125 C 110 145, 120 165, 125 175" fill="none" stroke={bundleColor} strokeWidth={rhythm.delay === 'left' ? 1 : 3} strokeDasharray={rhythm.delay === 'left' ? "2,2" : "0"} />
        <path d="M 105 125 C 90 145, 85 165, 90 175" fill="none" stroke={bundleColor} strokeWidth={rhythm.delay === 'right' ? 1 : 3} strokeDasharray={rhythm.delay === 'right' ? "2,2" : "0"} />

        {is12Lead && (
          <g className="electrodes transition-opacity duration-500 opacity-90">
            <circle cx="80" cy="115" r="5" fill="white" stroke="#ef4444" strokeWidth="2.5" />
            <text x="80" y="104" fontSize="9" fill="#1e293b" textAnchor="middle" fontWeight="bold">V1</text>
            <circle cx="105" cy="115" r="5" fill="white" stroke="#eab308" strokeWidth="2.5" />
            <text x="105" y="104" fontSize="9" fill="#1e293b" textAnchor="middle" fontWeight="bold">V2</text>
            <circle cx="118" cy="128" r="5" fill="white" stroke="#22c55e" strokeWidth="2.5" />
            <text x="130" y="131" fontSize="9" fill="#1e293b" textAnchor="middle" fontWeight="bold">V3</text>
            <circle cx="130" cy="145" r="5" fill="white" stroke="#3b82f6" strokeWidth="2.5" />
            <text x="142" y="148" fontSize="9" fill="#1e293b" textAnchor="middle" fontWeight="bold">V4</text>
            <circle cx="145" cy="150" r="5" fill="white" stroke="#f97316" strokeWidth="2.5" />
            <text x="157" y="153" fontSize="9" fill="#1e293b" textAnchor="middle" fontWeight="bold">V5</text>
            <circle cx="160" cy="145" r="5" fill="white" stroke="#a855f7" strokeWidth="2.5" />
            <text x="172" y="148" fontSize="9" fill="#1e293b" textAnchor="middle" fontWeight="bold">V6</text>

            <circle cx="20" cy="30" r="4" fill="white" stroke="#ef4444" strokeWidth="2" />
            <text x="20" y="20" fontSize="10" fill="#64748b" textAnchor="middle" fontWeight="bold">RA</text>
            <circle cx="180" cy="30" r="4" fill="white" stroke="#eab308" strokeWidth="2" />
            <text x="180" y="20" fontSize="10" fill="#64748b" textAnchor="middle" fontWeight="bold">LA</text>
            <circle cx="180" cy="180" r="4" fill="white" stroke="#22c55e" strokeWidth="2" />
            <text x="180" y="195" fontSize="10" fill="#64748b" textAnchor="middle" fontWeight="bold">LL</text>
            <circle cx="20" cy="180" r="4" fill="white" stroke="#0f172a" strokeWidth="2" />
            <text x="20" y="195" fontSize="10" fill="#64748b" textAnchor="middle" fontWeight="bold">RL</text>
          </g>
        )}
      </svg>
      {rhythm.kent && <div className="absolute top-16 right-2 text-[10px] font-bold text-emerald-600 bg-white/90 px-1.5 py-0.5 rounded shadow-sm">Kent Bundle</div>}
      {(rhythm.type === 'complete_block' || rhythm.type === 'frederick') && <div className="absolute top-20 left-[35%] text-[10px] font-bold text-red-600 bg-white/90 px-1.5 py-0.5 rounded shadow-sm">AV DISSOCIATION</div>}
    </div>
  );
};

// --- DYNAMIC LIVE SIMULATOR COMPONENT (Preserved + True 3D 12-Lead Projection & Pink Grid) ---
const SimulatorView = ({ rhythmId, t, lang, is12Lead }) => {
  const canvasRefs = useRef({});
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentPhase, setCurrentPhase] = useState('rest');
  const [metaState, setMetaState] = useState({});

  const [paperSpeed, setPaperSpeed] = useState('100');
  const [scrollSpeed, setScrollSpeed] = useState(1);
  const [prematurePattern, setPrematurePattern] = useState('random');
  const [prematureGroup, setPrematureGroup] = useState('single');

  const timeRef = useRef(0);
  const frameCountRef = useRef(0);
  const lastPointsRef = useRef({});
  const phaseBufferRef = useRef([]);
  const cycleRef = useRef({
    start: 0, duration: 60, pTimer: 0, wenckebachCount: 0, beatCount: 0,
    beatsToSkipInPattern: 0, isPrematureBeat: false, droppedBeat: false, pvcMorph: 0.5
  });

  const gaussian = (tVal, peak, center, width) => peak * Math.exp(-0.5 * Math.pow((tVal - center) / width, 2));

  useEffect(() => {
    LEAD_NAMES.forEach(lead => { lastPointsRef.current[lead] = []; });
  }, []);

  // Returns 3D cardiac dipole vector [vx, vy, vz] so all 12 leads project realistically!
  const getVoltage3D = useCallback((time, rhythmKey) => {
    const rhythm = RHYTHMS[rhythmKey];
    if (!rhythm) return { vec: [0, 0, 0], phase: 'rest', meta: {} };
    const state = cycleRef.current;

    if (rhythmKey === 'VFIB') {
      const vx = Math.sin(time * 0.21) * 18 + Math.sin(time * 0.53) * 10 + (Math.random() - 0.5) * 14;
      const vy = Math.sin(time * 0.19 + 1.1) * 20 + Math.sin(time * 0.47) * 10 + (Math.random() - 0.5) * 14;
      const vz = Math.cos(time * 0.23) * 16 + (Math.random() - 0.5) * 12;
      return { vec: [vx, vy, vz], phase: 'rest', meta: {} };
    }

    const currentBPM = rhythm.bpm;
    if (time - state.start > state.duration) {
      state.start = time;
      state.droppedBeat = false;
      state.beatCount++;

      if (rhythm.premature) {
        let trigger = false;
        if (state.beatsToSkipInPattern > 0) {
          trigger = true;
          state.beatsToSkipInPattern--;
        } else {
          let match = false;
          if (prematurePattern === 'random') match = Math.random() > 0.8;
          else if (prematurePattern === 'bigeminy') match = (state.beatCount % 2 === 1);
          else if (prematurePattern === 'trigeminy') match = (state.beatCount % 3 === 2);
          else if (prematurePattern === 'quadrigeminy') match = (state.beatCount % 4 === 3);

          if (match) {
            trigger = true;
            if (prematureGroup === 'couplet') state.beatsToSkipInPattern = 1;
            if (prematureGroup === 'triplet') state.beatsToSkipInPattern = 2;
            if (prematureGroup === 'quadruplet') state.beatsToSkipInPattern = 3;
          }
        }
        if (trigger) {
          state.isPrematureBeat = true;
          state.pvcMorph = Math.random();
          state.duration = (60 / 140) * 60;
        } else {
          state.isPrematureBeat = false;
          state.duration = (60 / currentBPM) * 60;
        }
      } else {
        const irreg = rhythm.name_en.includes("Fibrillation") || rhythm.name_en.includes("AFIB");
        state.duration = (60 / (currentBPM + (irreg ? (Math.random() * 40 - 20) : 0))) * 60;
      }
      if (rhythm.type === 'wenckebach') {
        state.wenckebachCount = (state.wenckebachCount + 1) % 4;
        if (state.wenckebachCount === 3) state.droppedBeat = true;
      }
      if (rhythm.type === 'mobitz2') {
        if (Math.random() > 0.7) state.droppedBeat = true;
      }
    }
    if (rhythm.type === 'sss' && Math.random() > 0.995 && !state.isPrematureBeat) state.duration += 100;

    const progress = (time - state.start) / state.duration;
    let vx = 0, vy = 0, vz = 0;
    let phase = 'rest';

    const addVec = (amp, dir) => {
      vx += amp * dir[0];
      vy += amp * dir[1];
      vz += amp * dir[2];
    };

    const isPVCBeat = state.isPrematureBeat && rhythmKey.includes('PVC');

    // P-wave vector
    if (rhythm.type === 'complete_block') {
      state.pTimer += 0.125;
      const pCycle = 60;
      const pProg = (state.pTimer % pCycle) / pCycle;
      if (pProg > 0.1 && pProg < 0.25) {
        addVec(gaussian(pProg, 16, 0.18, 0.02), [0.52, 0.84, 0.14]);
      }
    } else if (rhythm.hasP && !isPVCBeat && !rhythm.flutter) {
      if (state.isPrematureBeat && rhythmKey.includes('PAC')) {
        if (progress > 0.05 && progress < 0.2) {
          if (rhythmKey === 'PAC_HIGH') addVec(gaussian(progress, 15, 0.12, 0.02), [0.50, 0.85, 0.15]);
          if (rhythmKey === 'PAC_MID') {
            addVec(gaussian(progress, 10, 0.10, 0.015), [0.40, 0.65, 0.20]);
            addVec(gaussian(progress, 10, 0.14, 0.015), [0.35, -0.75, -0.10]);
          }
          if (rhythmKey === 'PAC_LOW') addVec(gaussian(progress, 16, 0.12, 0.02), [0.15, -0.92, 0.10]);
          phase = 'p_wave';
        } else if (progress >= 0.2 && progress < 0.25) {
          phase = 'pr_segment';
        }
      } else if (progress > 0.1 && progress < 0.25) {
        if (rhythm.pMorph === 'bifid') {
          addVec(gaussian(progress, 12, 0.16, 0.015), [0.35, 0.78, 0.35]);
          addVec(gaussian(progress, 14, 0.20, 0.015), [0.72, 0.58, -0.40]);
        } else if (rhythm.pMorph === 'peaked') {
          addVec(gaussian(progress, 26, 0.18, 0.015), [0.40, 0.88, 0.30]);
        } else {
          addVec(gaussian(progress, 10, 0.165, 0.016), [0.32, 0.78, 0.42]);
          addVec(gaussian(progress, 10, 0.195, 0.016), [0.65, 0.55, -0.35]);
        }
        phase = progress <= 0.22 ? 'p_wave' : 'pr_segment';
      }
    }
    if (rhythm.flutter) {
      addVec(-Math.sin(time * 0.25) * 12, [0.15, 0.96, -0.15]);
    }

    let qrsOffset = 0;
    if (rhythm.prLong) qrsOffset = 0.05;
    if (rhythm.type === 'wenckebach') qrsOffset = state.wenckebachCount * 0.04;
    if (rhythmKey === 'WPW') qrsOffset = -0.05;
    const qrsCenter = 0.35 + qrsOffset;

    if (!state.droppedBeat) {
      const width = 0.014 * rhythm.qrsWidth;
      if (progress > qrsCenter - 0.12 && progress < qrsCenter + 0.14) {
        if (isPVCBeat || rhythmKey === 'VT' || rhythmKey === 'AV3' || rhythmKey === 'FREDERICK') {
          let dirVec = [0.78, 0.32, -0.58]; // RV origin (LBBB-like)
          let amp = 82;
          if (rhythmKey === 'PVC_POLY' && state.isPrematureBeat) {
            dirVec = state.pvcMorph > 0.5 ? [-0.72, 0.35, 0.72] : [0.78, -0.52, -0.45];
            amp = 65 + state.pvcMorph * 35;
          }
          addVec(gaussian(progress, amp, qrsCenter, Math.max(width, 0.028)), dirVec);
          phase = 'qrs';
        } else if (rhythm.morphology === 'notched') {
          // True 3D LBBB: deep QS in V1, broad notched R in I/V5/V6
          addVec(gaussian(progress, 62, qrsCenter - 0.01, 0.018), [0.72, 0.35, -0.58]);
          addVec(gaussian(progress, 80, qrsCenter + 0.025, 0.022), [0.82, 0.28, -0.52]);
          phase = 'qrs';
        } else if (rhythm.morphology === 'rsr') {
          // True 3D RBBB: rSR' in V1, slurred terminal S in I/V6
          addVec(gaussian(progress, 24, qrsCenter - 0.022, 0.008), [-0.52, -0.12, 0.84]);
          addVec(gaussian(progress, 95, qrsCenter, 0.012), [0.68, 0.62, -0.45]);
          addVec(gaussian(progress, 72, qrsCenter + 0.032, 0.018), [-0.78, 0.12, 0.72]);
          phase = 'qrs';
        } else {
          // Normal 3-vector QRS + optional WPW Delta wave
          if (rhythm.deltaWave && progress < qrsCenter + 0.01) {
            addVec(gaussian(progress, 32, qrsCenter - 0.038, 0.024), [0.55, 0.62, 0.45]);
          }
          addVec(gaussian(progress, 22, qrsCenter - 0.02, 0.006), [-0.55, -0.15, 0.82]);
          addVec(gaussian(progress, 108, qrsCenter, 0.012), [0.68, 0.62, -0.45]);
          addVec(gaussian(progress, 26, qrsCenter + 0.02, 0.007), [-0.35, -0.75, -0.45]);
          phase = 'qrs';
        }
      }

      if (progress >= qrsCenter + 0.1 && progress < 0.55 + qrsOffset) phase = 'st_segment';
      if (progress > 0.48 + qrsOffset && progress < 0.76 + qrsOffset) {
        const isDiscordant = (rhythm.qrsWidth > 1.5) || isPVCBeat;
        if (isDiscordant) {
          if (rhythm.morphology === 'rsr') {
            addVec(gaussian(progress, 22, 0.6 + qrsOffset, 0.04), [0.55, 0.25, -0.68]);
          } else if (rhythm.morphology === 'notched') {
            addVec(gaussian(progress, 26, 0.6 + qrsOffset, 0.04), [-0.72, -0.28, 0.55]);
          } else {
            const sign = (rhythmKey === 'PVC_POLY' && state.isPrematureBeat && state.pvcMorph > 0.5) ? 1 : -1;
            addVec(gaussian(progress, 24 * sign, 0.6 + qrsOffset, 0.04), [0.65, 0.45, -0.45]);
          }
        } else {
          addVec(gaussian(progress, 26, 0.6 + qrsOffset, 0.04), [0.55, 0.60, 0.35]);
        }
        if (progress > 0.55 + qrsOffset && progress < 0.65 + qrsOffset) phase = 't_wave';
      }
    }

    const isAfibBaseline = rhythm.name_en.includes("Fibrillation") || rhythmKey === 'FREDERICK';
    const noiseBase = isAfibBaseline ? (Math.sin(time * 0.55) * 2.4 + Math.sin(time * 1.15 + 0.8) * 1.4) : 0;
    vx += (Math.random() - 0.5) * 1.6 + noiseBase * 0.4;
    vy += (Math.random() - 0.5) * 1.6 + noiseBase;
    vz += (Math.random() - 0.5) * 1.2 + noiseBase * 0.3;

    return {
      vec: [vx, vy, vz],
      phase,
      meta: {
        isPremature: state.isPrematureBeat,
        wenckCount: state.wenckebachCount,
        dropped: state.droppedBeat,
        pProgress: (progress - 0.1) / 0.15,
        pause: (time - state.start > state.duration + 50)
      }
    };
  }, [prematurePattern, prematureGroup]);

  useEffect(() => {
    const width = DEFAULT_CANVAS_WIDTH;
    const height = is12Lead ? 140 : 250;

    LEAD_NAMES.forEach(lead => {
      const ctx = canvasRefs.current[lead]?.getContext('2d');
      if (ctx) {
        drawEcgGrid(ctx, width, height, 5, 25, 0);
      }
      lastPointsRef.current[lead] = [];
    });

    let animId;
    let colCounter = 0;

    const render = () => {
      if (!isPlaying) return;
      frameCountRef.current++;
      if (frameCountRef.current % scrollSpeed !== 0) {
        animId = requestAnimationFrame(render);
        return;
      }

      let timeStep = 0.125;
      if (paperSpeed === '50') timeStep = 0.25;
      if (paperSpeed === '25') timeStep = 0.5;
      timeRef.current += timeStep;
      colCounter++;

      const { vec, phase, meta } = getVoltage3D(timeRef.current, rhythmId);

      phaseBufferRef.current.push({ phase, meta });
      if (phaseBufferRef.current.length > width + 50) phaseBufferRef.current.shift();
      const delayedData = phaseBufferRef.current[phaseBufferRef.current.length - 1 - Math.floor(width / 2)];
      if (delayedData) {
        setCurrentPhase(delayedData.phase);
        setMetaState(delayedData.meta);
      }

      const activeLeads = is12Lead ? LEAD_NAMES : ['II'];
      const scaleFactor = is12Lead ? 0.55 : 0.95;

      activeLeads.forEach(leadKey => {
        const canvas = canvasRefs.current[leadKey];
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        const lv = LEAD_VECTORS_3D[leadKey] || LEAD_VECTORS_3D.II;
        const val = vec[0] * lv[0] + vec[1] * lv[1] + vec[2] * lv[2];
        const y = (height / 2) - (val * scaleFactor);

        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(canvas, -1, 0);
        ctx.globalCompositeOperation = 'source-over';

        // Draw scrolling pink ECG grid in the newly exposed 1px column
        ctx.fillStyle = '#fff5f7';
        ctx.fillRect(width - 1, 0, 1, height);
        if (colCounter % 25 === 0) {
          ctx.fillStyle = '#fda4af';
          ctx.fillRect(width - 1, 0, 1, height);
        } else if (colCounter % 5 === 0) {
          ctx.fillStyle = '#ffd6de';
          ctx.fillRect(width - 1, 0, 1, height);
        }
        for (let gy = 0; gy < height; gy += 5) {
          ctx.fillStyle = (gy % 25 === 0) ? '#fda4af' : '#ffd6de';
          ctx.fillRect(width - 1, gy, 1, 1);
        }

        const leadPoints = lastPointsRef.current[leadKey];
        const lastY = leadPoints && leadPoints.length > 0 ? leadPoints[leadPoints.length - 1] : (height / 2);

        ctx.beginPath();
        ctx.moveTo(width - 2, lastY);
        ctx.lineTo(width - 1, y);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (leadPoints) {
          leadPoints.push(y);
          if (leadPoints.length > 10) leadPoints.shift();
        }
      });

      animId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, rhythmId, getVoltage3D, paperSpeed, scrollSpeed, is12Lead]);

  useEffect(() => {
    cycleRef.current = {
      start: timeRef.current, duration: 60, pTimer: 0, wenckebachCount: 0, beatCount: 0,
      beatsToSkipInPattern: 0, isPrematureBeat: false, droppedBeat: false, pvcMorph: 0.5
    };
    phaseBufferRef.current = [];
    setMetaState({});
    setCurrentPhase('rest');
  }, [rhythmId]);

  const renderPhase = (key) => {
    if (!key || typeof t[key] !== 'string') return '';
    return t[key];
  };

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white shadow-sm border-b border-slate-200 p-4 flex flex-wrap justify-between items-center gap-3">
        <div className="flex flex-wrap gap-3 items-center">
          <h2 className="text-xl font-bold text-slate-800">{RHYTHMS[rhythmId][`name_${lang}`]}</h2>
          <div className="flex gap-1 bg-slate-100 p-1 rounded">
            {['25', '50', '100'].map(s => (
              <button key={s} onClick={() => setPaperSpeed(s)} className={`px-2 py-1 text-xs rounded ${paperSpeed === s ? 'bg-white shadow text-blue-600 font-bold' : ''}`}>
                {s}mm
              </button>
            ))}
          </div>
          <div className="flex gap-1 bg-slate-100 p-1 rounded">
            {[3, 1].map(s => (
              <button key={s} onClick={() => setScrollSpeed(s)} className={`px-2 py-1 text-xs rounded ${scrollSpeed === s ? 'bg-white shadow text-blue-600 font-bold' : ''}`}>
                {s === 3 ? t.slow : t.fast}
              </button>
            ))}
          </div>
          <button onClick={() => setIsPlaying(!isPlaying)} className="p-2 rounded-full bg-blue-600 text-white hover:bg-blue-700">
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
          </button>
        </div>
        {RHYTHMS[rhythmId].premature && (
          <div className="flex flex-wrap gap-3 items-center text-xs">
            <div className="flex items-center gap-1.5">
              <Zap size={14} className="text-amber-500" />
              <span className="font-bold text-amber-700">{t.prematureControls}</span>
            </div>
            <select value={prematurePattern} onChange={(e) => setPrematurePattern(e.target.value)} className="border rounded px-2 py-1 bg-white">
              {['random', 'bigeminy', 'trigeminy', 'quadrigeminy'].map(p => <option key={p} value={p}>{t[p]}</option>)}
            </select>
            <select value={prematureGroup} onChange={(e) => setPrematureGroup(e.target.value)} className="border rounded px-2 py-1 bg-white">
              {['single', 'couplet', 'triplet', 'quadruplet'].map(g => <option key={g} value={g}>{t[g]}</option>)}
            </select>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 p-6">
        <div className="w-full grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden relative">
              <div className="bg-slate-900 text-green-400 px-4 py-2 flex justify-between font-mono text-sm">
                <span>{is12Lead ? t.twelveLead : t.leadII}</span>
                <span>{RHYTHMS[rhythmId].bpm} BPM</span>
                <span>{paperSpeed}mm/s</span>
              </div>

              <div className={`grid ${is12Lead ? 'grid-cols-2 md:grid-cols-4 gap-4 bg-slate-100 p-4' : 'grid-cols-1'} bg-white relative`}>
                {is12Lead ? (
                  LEAD_GROUPS.map((group, colIdx) => (
                    <div key={colIdx} className="flex flex-col gap-2 relative">
                      {colIdx > 0 && <div className="hidden md:block absolute -left-2 top-0 bottom-0 w-px bg-slate-300" />}
                      {group.map(leadKey => (
                        <div key={leadKey} className="relative bg-white border border-slate-200 rounded h-[140px] overflow-hidden shadow-sm">
                          <div className="absolute top-1 left-2 text-xs font-bold text-slate-800 bg-white/90 px-1 rounded shadow-sm z-10">{leadKey}</div>
                          <canvas ref={el => { canvasRefs.current[leadKey] = el; }} width={DEFAULT_CANVAS_WIDTH} height={140} className="w-full h-full cursor-crosshair" />
                        </div>
                      ))}
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 h-full w-12 bg-yellow-400/20 border-x-2 border-yellow-500 pointer-events-none flex flex-col items-center justify-start pt-2 z-20">
                        {colIdx === 0 && <span className="text-[10px] font-bold text-yellow-700 bg-yellow-100 px-1 rounded whitespace-nowrap shadow-sm">{t.liveView}</span>}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="relative bg-white border border-slate-200 rounded h-[250px] overflow-hidden">
                    <canvas ref={el => { canvasRefs.current['II'] = el; }} width={DEFAULT_CANVAS_WIDTH} height={250} className="w-full h-full cursor-crosshair" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 h-full w-12 bg-yellow-400/20 border-x-2 border-yellow-500 pointer-events-none flex flex-col items-center justify-start pt-2 z-20">
                      <span className="text-[10px] font-bold text-yellow-700 bg-yellow-100 px-1 rounded whitespace-nowrap">{t.liveView}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h3 className="text-lg font-bold text-blue-900 mb-4">{t.pathophysiology}</h3>
              <p className="text-slate-700 mb-4">{RHYTHMS[rhythmId][`desc_${lang}`]}</p>
              <div className="bg-red-50 border-l-4 border-red-500 p-4">
                <h4 className="text-red-800 font-bold mb-1">{t.clinicalManagement}</h4>
                <p className="text-red-700 text-sm">{RHYTHMS[rhythmId][`mgmt_${lang}`]}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 sticky top-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 border-b pb-2">
                <Heart className="text-red-500" /> Anatomical Sync
              </h3>
              <HeartAnimation phase={currentPhase} rhythmKey={rhythmId} meta={metaState} is12Lead={is12Lead} />

              <div className="mt-6 space-y-3">
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-slate-500">{t.currPhase}</span>
                  <span className="font-mono font-bold text-blue-600">{currentPhase.toUpperCase()}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-slate-500">{t.mechAction}</span>
                  <span className="font-medium text-right text-slate-700 text-xs">{renderPhase(currentPhase)}</span>
                </div>
                {metaState.dropped && <div className="bg-red-100 text-red-700 px-3 py-2 rounded text-xs font-bold flex items-center gap-2"><AlertTriangle size={14} /> {t.beatDropped}</div>}
                {metaState.isPremature && <div className="bg-amber-100 text-amber-700 px-3 py-2 rounded text-xs font-bold flex items-center gap-2"><Zap size={14} /> {t.ectopic}</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// NEW MODULE: CREATE YOUR BEAT (INTERACTIVE EP LAB & 3D 12-LEAD PACING ENGINE)
// ============================================================================

const InteractiveEPHeart = ({
  zoneColors,
  blockedZones,
  config,
  is12Lead,
  hoveredZone,
  setHoveredZone,
  onZoneClick,
  arrhythmiaActive,
  t
}) => {
  const isBlocked = (id) => Boolean(blockedZones[id]);
  const getFill = (id) => zoneColors[id] || ZONE_OG_COLORS[id] || '#fda4af';

  const zoneClass = (id) =>
    `cursor-pointer transition-opacity duration-75 ${hoveredZone === id ? 'opacity-90' : 'opacity-100'}`;

  const strokeFor = (id, defaultStroke = '#1e293b') => {
    if (isBlocked(id)) return '#dc2626';
    if (hoveredZone === id) return '#0f172a';
    return defaultStroke;
  };

  return (
    <div className="relative w-full max-w-[300px] mx-auto select-none">
      <svg viewBox="0 0 240 245" className="w-full h-auto drop-shadow-md">
        <defs>
          <filter id="epGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.18" />
          </filter>
        </defs>

        <g filter="url(#epGlow)">
          {/* --- RIGHT ATRIUM (3 Clickable Zones: High / Mid / Low) --- */}
          {/* High Right Atrium */}
          <path
            d="M 118 72 C 95 45, 58 45, 48 75 L 92 84 Z"
            fill={getFill('ra_high')}
            stroke={strokeFor('ra_high')}
            strokeWidth={hoveredZone === 'ra_high' ? 3 : 1.8}
            className={zoneClass('ra_high')}
            onMouseEnter={() => setHoveredZone('ra_high')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('ra_high')}
          />
          {/* Mid Right Atrium */}
          <path
            d="M 48 75 C 40 94, 44 108, 52 118 L 96 105 L 92 84 Z"
            fill={getFill('ra_mid')}
            stroke={strokeFor('ra_mid')}
            strokeWidth={hoveredZone === 'ra_mid' ? 3 : 1.8}
            className={zoneClass('ra_mid')}
            onMouseEnter={() => setHoveredZone('ra_mid')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('ra_mid')}
          />
          {/* Low Right Atrium */}
          <path
            d="M 52 118 L 116 118 L 118 72 L 92 84 L 96 105 Z"
            fill={getFill('ra_low')}
            stroke={strokeFor('ra_low')}
            strokeWidth={hoveredZone === 'ra_low' ? 3 : 1.8}
            className={zoneClass('ra_low')}
            onMouseEnter={() => setHoveredZone('ra_low')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('ra_low')}
          />

          {/* --- LEFT ATRIUM --- */}
          <path
            d="M 118 72 C 148 42, 192 52, 186 96 C 184 109, 178 117, 170 122 L 116 118 Z"
            fill={getFill('la')}
            stroke={strokeFor('la')}
            strokeWidth={hoveredZone === 'la' ? 3 : 1.8}
            className={zoneClass('la')}
            onMouseEnter={() => setHoveredZone('la')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('la')}
          />

          {/* --- RIGHT VENTRICLE (RVOT / Base + RV Free Wall) --- */}
          {/* RV Base / RVOT */}
          <path
            d="M 52 118 L 112 118 L 114 156 L 56 154 C 50 142, 50 128, 52 118 Z"
            fill={getFill('rv_base')}
            stroke={strokeFor('rv_base')}
            strokeWidth={hoveredZone === 'rv_base' ? 3 : 1.8}
            className={zoneClass('rv_base')}
            onMouseEnter={() => setHoveredZone('rv_base')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('rv_base')}
          />
          {/* RV Free Wall */}
          <path
            d="M 56 154 L 114 156 L 122 204 C 92 198, 68 180, 56 154 Z"
            fill={getFill('rv_wall')}
            stroke={strokeFor('rv_wall')}
            strokeWidth={hoveredZone === 'rv_wall' ? 3 : 1.8}
            className={zoneClass('rv_wall')}
            onMouseEnter={() => setHoveredZone('rv_wall')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('rv_wall')}
          />

          {/* --- INTERVENTRICULAR SEPTUM --- */}
          <path
            d="M 112 118 L 128 119 L 138 208 L 122 204 Z"
            fill={getFill('septum')}
            stroke={strokeFor('septum')}
            strokeWidth={hoveredZone === 'septum' ? 3 : 1.8}
            className={zoneClass('septum')}
            onMouseEnter={() => setHoveredZone('septum')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('septum')}
          />

          {/* --- LEFT VENTRICLE (LV Free Wall + LV Apex) --- */}
          {/* LV Free Wall */}
          <path
            d="M 128 119 L 170 122 C 180 144, 178 168, 170 184 L 135 178 Z"
            fill={getFill('lv_wall')}
            stroke={strokeFor('lv_wall')}
            strokeWidth={hoveredZone === 'lv_wall' ? 3 : 1.8}
            className={zoneClass('lv_wall')}
            onMouseEnter={() => setHoveredZone('lv_wall')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('lv_wall')}
          />
          {/* LV Apex */}
          <path
            d="M 135 178 L 170 184 C 162 204, 150 215, 138 208 Z"
            fill={getFill('lv_apex')}
            stroke={strokeFor('lv_apex')}
            strokeWidth={hoveredZone === 'lv_apex' ? 3 : 1.8}
            className={zoneClass('lv_apex')}
            onMouseEnter={() => setHoveredZone('lv_apex')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('lv_apex')}
          />
        </g>

        {/* --- INTERNODAL TRACTS (Visual Guide) --- */}
        <path d="M 74 68 Q 92 90 112 114" fill="none" stroke="#475569" strokeWidth="1.8" strokeDasharray="3,3" className="pointer-events-none opacity-60" />

        {/* --- KENT BUNDLE (ACCESSORY PATHWAY - CLICKABLE WHEN ENABLED) --- */}
        {config.kentEnabled && (
          <g
            className="cursor-pointer"
            onMouseEnter={() => setHoveredZone('kent')}
            onMouseLeave={() => setHoveredZone(null)}
            onClick={() => onZoneClick('kent')}
          >
            {config.kentSide === 'left' ? (
              <>
                <path d="M 174 102 Q 196 124 176 146" fill="none" stroke="transparent" strokeWidth="14" />
                <path
                  d="M 174 102 Q 196 124 176 146"
                  fill="none"
                  stroke={getFill('kent')}
                  strokeWidth={hoveredZone === 'kent' ? 7 : 5.5}
                  strokeLinecap="round"
                />
                <text x="199" y="127" fontSize="9" fontWeight="bold" fill="#047857">Kent</text>
              </>
            ) : (
              <>
                <path d="M 48 102 Q 26 124 48 146" fill="none" stroke="transparent" strokeWidth="14" />
                <path
                  d="M 48 102 Q 26 124 48 146"
                  fill="none"
                  stroke={getFill('kent')}
                  strokeWidth={hoveredZone === 'kent' ? 7 : 5.5}
                  strokeLinecap="round"
                />
                <text x="8" y="127" fontSize="9" fontWeight="bold" fill="#047857">Kent</text>
              </>
            )}
          </g>
        )}

        {/* --- BUNDLE OF HIS (Clickable) --- */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredZone('his')}
          onMouseLeave={() => setHoveredZone(null)}
          onClick={() => onZoneClick('his')}
        >
          <path d="M 114 118 L 120 142" fill="none" stroke="transparent" strokeWidth="12" />
          <path
            d="M 114 118 L 120 142"
            fill="none"
            stroke={config.hisConduct === 'blocked' ? '#ef4444' : getFill('his')}
            strokeWidth={hoveredZone === 'his' ? 6 : 4.5}
            strokeDasharray={config.hisConduct === 'blocked' ? '3,3' : 'none'}
            strokeLinecap="round"
          />
          {config.hisConduct === 'blocked' && (
            <text x="123" y="135" fill="#dc2626" fontSize="11" fontWeight="bold">X</text>
          )}
        </g>

        {/* --- RIGHT BUNDLE BRANCH (Clickable) --- */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredZone('rbb')}
          onMouseLeave={() => setHoveredZone(null)}
          onClick={() => onZoneClick('rbb')}
        >
          <path d="M 120 142 C 102 158, 92 178, 86 190" fill="none" stroke="transparent" strokeWidth="12" />
          <path
            d="M 120 142 C 102 158, 92 178, 86 190"
            fill="none"
            stroke={config.rbbConduct === 'blocked' ? '#ef4444' : getFill('rbb')}
            strokeWidth={hoveredZone === 'rbb' ? 5.5 : 3.8}
            strokeDasharray={config.rbbConduct === 'blocked' ? '3,3' : config.rbbConduct === 'delayed' ? '6,3' : 'none'}
            strokeLinecap="round"
          />
          {config.rbbConduct === 'blocked' && (
            <text x="90" y="168" fill="#dc2626" fontSize="11" fontWeight="bold">X</text>
          )}
        </g>

        {/* --- LEFT BUNDLE BRANCH (Clickable) --- */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredZone('lbb')}
          onMouseLeave={() => setHoveredZone(null)}
          onClick={() => onZoneClick('lbb')}
        >
          <path d="M 120 142 C 138 158, 152 176, 156 194" fill="none" stroke="transparent" strokeWidth="12" />
          <path
            d="M 120 142 C 138 158, 152 176, 156 194"
            fill="none"
            stroke={config.lbbConduct === 'blocked' ? '#ef4444' : getFill('lbb')}
            strokeWidth={hoveredZone === 'lbb' ? 5.5 : 3.8}
            strokeDasharray={config.lbbConduct === 'blocked' ? '3,3' : config.lbbConduct === 'delayed' ? '6,3' : 'none'}
            strokeLinecap="round"
          />
          {config.lbbConduct === 'blocked' && (
            <text x="142" y="168" fill="#dc2626" fontSize="11" fontWeight="bold">X</text>
          )}
        </g>

        {/* --- SA NODE (Clickable) --- */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredZone('sa')}
          onMouseLeave={() => setHoveredZone(null)}
          onClick={() => onZoneClick('sa')}
        >
          <circle
            cx="74"
            cy="68"
            r={hoveredZone === 'sa' ? 11 : 9}
            fill={config.saExcitability === 'blocked' ? '#94a3b8' : getFill('sa')}
            stroke={strokeFor('sa', '#854d0e')}
            strokeWidth="2.2"
          />
          <text x="74" y="71" fontSize="7.5" fontWeight="bold" fill="#1e293b" textAnchor="middle" className="pointer-events-none">SA</text>
          {config.saExcitability === 'blocked' && (
            <text x="74" y="72" fontSize="12" fontWeight="bold" fill="#dc2626" textAnchor="middle" className="pointer-events-none">X</text>
          )}
        </g>

        {/* --- AV NODE (Clickable) --- */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredZone('av')}
          onMouseLeave={() => setHoveredZone(null)}
          onClick={() => onZoneClick('av')}
        >
          <circle
            cx="112"
            cy="115"
            r={hoveredZone === 'av' ? 11.5 : 9.5}
            fill={config.avAntegrade === 'complete' ? '#94a3b8' : getFill('av')}
            stroke={strokeFor('av', '#1e3a8a')}
            strokeWidth="2.2"
          />
          <text x="112" y="118" fontSize="7.5" fontWeight="bold" fill="#0f172a" textAnchor="middle" className="pointer-events-none">AV</text>
          {(config.avAntegrade === 'complete' || isBlocked('av')) && (
            <text x="112" y="119" fontSize="12" fontWeight="bold" fill="#dc2626" textAnchor="middle" className="pointer-events-none">
              {config.avAntegrade === 'complete' ? 'XX' : 'X'}
            </text>
          )}
        </g>

        {/* --- SUBTLE CHAMBER LABELS --- */}
        <text x="64" y="96" fontSize="8" fontWeight="bold" fill="#475569" className="pointer-events-none opacity-75">RA</text>
        <text x="150" y="90" fontSize="8" fontWeight="bold" fill="#475569" className="pointer-events-none opacity-75">LA</text>
        <text x="70" y="142" fontSize="8" fontWeight="bold" fill="#475569" className="pointer-events-none opacity-75">RVOT</text>
        <text x="78" y="176" fontSize="8" fontWeight="bold" fill="#475569" className="pointer-events-none opacity-75">RV</text>
        <text x="152" y="156" fontSize="8" fontWeight="bold" fill="#1e293b" className="pointer-events-none opacity-75">LV</text>
        <text x="143" y="200" fontSize="7" fontWeight="bold" fill="#1e293b" className="pointer-events-none opacity-75">Apex</text>

        {/* --- OPTIONAL 12-LEAD ELECTRODE OVERLAY --- */}
        {is12Lead && (
          <g className="pointer-events-none opacity-85">
            {[
              { l: 'V1', x: 96, y: 126, c: '#ef4444' },
              { l: 'V2', x: 120, y: 128, c: '#eab308' },
              { l: 'V3', x: 136, y: 142, c: '#22c55e' },
              { l: 'V4', x: 152, y: 162, c: '#3b82f6' },
              { l: 'V5', x: 170, y: 168, c: '#f97316' },
              { l: 'V6', x: 188, y: 162, c: '#a855f7' }
            ].map(el => (
              <g key={el.l}>
                <circle cx={el.x} cy={el.y} r="4.5" fill="white" stroke={el.c} strokeWidth="2" />
                <text x={el.x} y={el.y - 7} fontSize="8" fontWeight="bold" fill="#0f172a" textAnchor="middle">{el.l}</text>
              </g>
            ))}
          </g>
        )}
      </svg>

      {arrhythmiaActive === 'afib' && config.avAntegrade === 'complete' && (
        <div className="mt-1.5 text-center">
          <span className="text-[10px] font-extrabold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
            FREDERICK&apos;S SYNDROME (AFib + 3rd° AVB)
          </span>
        </div>
      )}

      {/* Hover Tooltip Bar */}
      <div className="mt-2 min-h-[28px] flex items-center justify-center">
        {hoveredZone ? (
          <span className="text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full">
            {t[`z_${hoveredZone}`] || hoveredZone}
          </span>
        ) : (
          <span className="text-[11px] text-slate-400">{t.clickHint}</span>
        )}
      </div>
    </div>
  );
};

const CreateYourBeatView = ({ t, lang, is12Lead }) => {
  const canvasRefs = useRef({});

  // UI & Display Controls
  const [displayMode, setDisplayMode] = useState('sweep'); // 'sweep' | 'scroll'
  const [paperSpeed, setPaperSpeed] = useState(25);        // 25 | 50 | 100 mm/s
  const [timeScale, setTimeScale] = useState(1.0);         // 1.0 | 0.5 | 0.25 | 0.1
  const [isPlaying, setIsPlaying] = useState(true);
  const [useTeachingColors, setUseTeachingColors] = useState(true);
  const [showColorEditor, setShowColorEditor] = useState(false);
  const [colors, setColors] = useState(DEFAULT_CONDUCTION_COLORS);

  // EP Lab Conduction Dashboard State
  const [epConfig, setEpConfig] = useState({
    saExcitability: 'normal',       // 'normal' | 'reduced' | 'blocked'
    avAntegrade: 'normal',          // 'normal' | 'slow' | 'wenckebach' | 'mobitz2' | 'complete'
    avRetrograde: 'blocked',        // 'blocked' | 'normal' | 'slow'
    avErp: 240,                     // 150 - 450 ms
    hisConduct: 'normal',           // 'normal' | 'slow' | 'blocked'
    rbbConduct: 'intact',           // 'intact' | 'delayed' | 'blocked'
    lbbConduct: 'intact',           // 'intact' | 'delayed' | 'blocked'
    kentEnabled: false,
    kentSide: 'left',               // 'left' (Type A) | 'right' (Type B)
    kentDir: 'bidirectional',       // 'bidirectional' | 'antegrade' | 'retrograde'
    enforceRefractory: true,
    allowArrhythmia: true
  });

  // Live UI Readouts
  const [hoveredZone, setHoveredZone] = useState(null);
  const [zoneColors, setZoneColors] = useState({});
  const [blockedZones, setBlockedZones] = useState({});
  const [liveBpm, setLiveBpm] = useState(0);
  const [eventLog, setEventLog] = useState([]);
  const [arrhythmiaActive, setArrhythmiaActive] = useState(false); // 'vfib' | 'avrt' | 'afib' | false

  // Mutable Simulation Refs (zero-latency 60 FPS loop)
  const simTimeRef = useRef(0);
  const lastRealTimeRef = useRef(null);
  const activeWavesRef = useRef([]);    // [{ centerMs, sigmaMs, peak, vec:[x,y,z], colorKey, priority }]
  const eventQueueRef = useRef([]);     // [{ fireAtMs, type, payload }]
  const tissueRef = useRef({});         // zoneId -> { depolStart, depolEnd, arpEnd, rrpEnd, activeColor, blockedUntil, lastBeatId }
  const beatCounterRef = useRef(0);
  const avStateRef = useRef({ wenckStep: 0, mobitzStep: 0, lastConductedMs: -9999 });
  const ventBeatTimesRef = useRef([]);  // timestamps of ventricular depolarizations for BPM calc
  const arrhythmiaRef = useRef(false);  // false | 'vfib' | 'avrt' | 'afib'
  const afibNextAtrialWaveMsRef = useRef(0);

  // ECG Rendering Buffers
  const scrollSamplesRef = useRef([]);  // [{ tMs, vec:[x,y,z], color }]
  const sweepStateRef = useRef({
    lastPixel: -1,
    slots: new Array(DEFAULT_CANVAS_WIDTH).fill(null) // [{ vec, color }]
  });
  const sampleAccumMsRef = useRef(0);

  // Sync Refs for inside rAF loop
  const configRef = useRef(epConfig);
  const colorsRef = useRef(colors);
  const teachingColorsRef = useRef(useTeachingColors);
  const displayModeRef = useRef(displayMode);
  const paperSpeedRef = useRef(paperSpeed);
  const timeScaleRef = useRef(timeScale);
  const isPlayingRef = useRef(isPlaying);
  const is12LeadRef = useRef(is12Lead);

  useEffect(() => { configRef.current = epConfig; }, [epConfig]);
  useEffect(() => { colorsRef.current = colors; }, [colors]);
  useEffect(() => { teachingColorsRef.current = useTeachingColors; }, [useTeachingColors]);
  useEffect(() => { displayModeRef.current = displayMode; }, [displayMode]);
  useEffect(() => { paperSpeedRef.current = paperSpeed; }, [paperSpeed]);
  useEffect(() => { timeScaleRef.current = timeScale; }, [timeScale]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { is12LeadRef.current = is12Lead; }, [is12Lead]);

  const pushLog = useCallback((msg, tone = 'info') => {
    setEventLog(prev => [{ id: `${Date.now()}-${Math.random()}`, msg, tone }, ...prev].slice(0, 6));
  }, []);

  // --- HELPER: Schedule a 3D Gaussian Wave ---
  const addGaussianWave = useCallback((centerMs, sigmaMs, peak, vec, colorKey, priority = 1) => {
    activeWavesRef.current.push({ centerMs, sigmaMs, peak, vec, colorKey, priority });
  }, []);

  // --- HELPER: Mark Zone Lifecycle (Depol -> Gray ARP -> Fading RRP -> OG) ---
  const exciteZone = useCallback((zoneId, nowMs, depolDur, arpDur, rrpDur, colorKey, beatId) => {
    const pal = colorsRef.current;
    const activeColor = colorKey === 'sinus_normal' ? pal.sinus_heart : (pal[colorKey] || pal.sinus_heart);
    tissueRef.current[zoneId] = {
      depolStart: nowMs,
      depolEnd: nowMs + depolDur,
      arpEnd: nowMs + depolDur + arpDur,
      rrpEnd: nowMs + depolDur + arpDur + rrpDur,
      activeColor,
      blockedUntil: 0,
      lastBeatId: beatId
    };
  }, []);

  const flashBlocked = useCallback((zoneId, nowMs) => {
    const existing = tissueRef.current[zoneId] || {};
    tissueRef.current[zoneId] = { ...existing, blockedUntil: nowMs + 280 };
  }, []);

  // Returns 'ready' | 'rrp' | 'arp'
  const getZoneRefractoryStatus = useCallback((zoneId, nowMs, beatId) => {
    const st = tissueRef.current[zoneId];
    if (!st) return 'ready';
    if (st.lastBeatId === beatId) return 'arp'; // Prevent same-beat self-reexcitation
    if (!configRef.current.enforceRefractory) return 'ready';
    if (nowMs < st.arpEnd) return 'arp';
    if (nowMs < st.rrpEnd) return 'rrp';
    return 'ready';
  }, []);

  const scheduleEvent = useCallback((fireAtMs, type, payload) => {
    eventQueueRef.current.push({ fireAtMs, type, payload });
  }, []);

  // --- RECORD VENTRICULAR BEAT FOR LIVE BPM ---
  const recordVentBeat = useCallback((nowMs) => {
    const arr = ventBeatTimesRef.current;
    arr.push(nowMs);
    if (arr.length > 5) arr.shift();
    if (arr.length >= 2) {
      const rr = arr[arr.length - 1] - arr[arr.length - 2];
      if (rr > 120 && rr < 4000) {
        setLiveBpm(Math.round(60000 / rr));
      }
    }
  }, []);

  // --- INDUCE ATRIAL FIBRILLATION (AFib) ---
  const triggerAfib = useCallback(() => {
    if (arrhythmiaRef.current === 'vfib') {
      pushLog(lang === 'ka' ? 'გული ფიბრილაციაშია — გამოიყენეთ დეფიბრილაცია!' : 'Heart in VFib — click Defibrillate first!', 'error');
      return;
    }
    arrhythmiaRef.current = 'afib';
    setArrhythmiaActive('afib');
    afibNextAtrialWaveMsRef.current = simTimeRef.current + 60;
    pushLog(
      lang === 'ka'
        ? 'წინაგულთა ფიბრილაცია (AFib) გამოწვეულია! დააკვირდით AV კვანძის გატარებას'
        : 'Atrial Fibrillation (AFib) induced! Chaotic atrial impulses bombarding AV node',
      'error'
    );
  }, [lang, pushLog]);

  // --- CORE PROPAGATION HANDLERS ---
  const fireAtrialWave = useCallback((originZone, nowMs, colorKey, beatId, conductDown = true) => {
    const cfg = configRef.current;
    const isRetro = colorKey === 'retrograde_atrial';

    // Check if atrial myocardium can be excited
    const raStatus = getZoneRefractoryStatus('ra_mid', nowMs, beatId);
    const laStatus = getZoneRefractoryStatus('la', nowMs, beatId);
    if (raStatus === 'arp' && laStatus === 'arp') {
      flashBlocked(originZone, nowMs);
      pushLog(lang === 'ka' ? 'წინაგულები რეფრაქტერულია — იმპულსი დაიბლოკა' : 'Atria refractory — impulse blocked', 'warn');
      return;
    }

    if ((raStatus === 'rrp' || laStatus === 'rrp') && cfg.allowArrhythmia && arrhythmiaRef.current !== 'afib') {
      triggerAfib();
      return;
    }

    // Detect P-on-T overlap (ventricles currently repolarizing!)
    const lvSt = tissueRef.current.lv_wall;
    if (lvSt && nowMs > lvSt.depolEnd + 80 && nowMs < lvSt.rrpEnd) {
      pushLog(lang === 'ka' ? 'P-on-T გადაფარვა! გაზარდეთ სიჩქარე (50/100 მმ/წმ) გასარჩევად' : 'P-on-T overlap! Increase paper speed (50/100 mm/s) to separate', 'info');
    }

    // Excite atrial zones (short atrial refractory: ARP 110ms, RRP 70ms)
    const atrialZones = ['ra_high', 'ra_mid', 'ra_low', 'la'];
    atrialZones.forEach(z => {
      const delay = z === originZone ? 0 : 18;
      exciteZone(z, nowMs + delay, 75, 110, 70, colorKey, beatId);
    });
    if (originZone === 'sa') {
      exciteZone('sa', nowMs, 65, 120, 60, colorKey, beatId);
    }

    // Schedule 3D Gaussian P-wave based on exact atrial origin
    if (originZone === 'sa') {
      addGaussianWave(nowMs + 34, 15, 11, [0.32, 0.78, 0.42], 'sinus_normal', 1);
      addGaussianWave(nowMs + 56, 15, 11, [0.65, 0.55, -0.35], 'sinus_normal', 1);
    } else if (originZone === 'ra_high') {
      addGaussianWave(nowMs + 42, 17, 17, [0.46, 0.84, 0.22], 'ectopic_atrial', 2);
    } else if (originZone === 'ra_mid') {
      addGaussianWave(nowMs + 30, 13, 12, [0.35, 0.55, 0.25], 'ectopic_atrial', 2);
      addGaussianWave(nowMs + 56, 13, 12, [0.38, -0.68, -0.15], 'ectopic_atrial', 2);
    } else if (originZone === 'ra_low' || isRetro) {
      addGaussianWave(nowMs + 42, 17, 18, [0.15, -0.92, 0.12], isRetro ? 'retrograde_atrial' : 'ectopic_atrial', 3);
    } else if (originZone === 'la') {
      addGaussianWave(nowMs + 42, 18, 17, [-0.82, 0.42, 0.55], 'ectopic_atrial', 2);
    }

    if (!conductDown) return;

    // Travel time from atrial zone to AV node
    const avTravel =
      originZone === 'ra_low' ? 35 :
      originZone === 'ra_mid' ? 50 :
      originZone === 'la' ? 55 : 65;

    scheduleEvent(nowMs + avTravel, 'ARRIVE_AV_ANTE', { originZone, beatId, colorKey });

    // Parallel Kent Bundle pre-excitation path
    if (cfg.kentEnabled && (cfg.kentDir === 'bidirectional' || cfg.kentDir === 'antegrade')) {
      const kentTravel = (cfg.kentSide === 'left' && originZone === 'la') ? 25 : 42;
      scheduleEvent(nowMs + kentTravel, 'ARRIVE_KENT_ANTE', { originZone, beatId });
    }
  }, [addGaussianWave, exciteZone, flashBlocked, getZoneRefractoryStatus, lang, pushLog, scheduleEvent, triggerAfib]);

  const fireVentricularFromHis = useCallback((nowMs, beatId, sourceTag, isPreExcited = false) => {
    const cfg = configRef.current;

    // Check His conduction
    if (cfg.hisConduct === 'blocked') {
      flashBlocked('his', nowMs);
      pushLog(lang === 'ka' ? 'ჰისის კონის ბლოკადა — QRS ამოვარდა' : 'Infra-Hisian block — dropped QRS', 'warn');
      return;
    }

    const hisDelay = cfg.hisConduct === 'slow' ? 45 : 15;
    exciteZone('his', nowMs, 45, 160, 80, sourceTag === 'sinus' ? 'sinus_normal' : 'ectopic_atrial', beatId);

    // Check RBB & LBB refractory status (Ashman phenomenon if clicked in RRP!)
    const rbbStatus = getZoneRefractoryStatus('rbb', nowMs + hisDelay, beatId);
    const lbbStatus = getZoneRefractoryStatus('lbb', nowMs + hisDelay, beatId);

    const rbbBlocked = cfg.rbbConduct === 'blocked' || rbbStatus === 'arp';
    const lbbBlocked = cfg.lbbConduct === 'blocked' || lbbStatus === 'arp';
    const rbbDelayed = cfg.rbbConduct === 'delayed' || rbbStatus === 'rrp';
    const lbbDelayed = cfg.lbbConduct === 'delayed' || lbbStatus === 'rrp';

    // Check Ventricular Myocardium refractoriness
    const lvStatus = getZoneRefractoryStatus('lv_wall', nowMs + hisDelay + 20, beatId);
    const rvStatus = getZoneRefractoryStatus('rv_wall', nowMs + hisDelay + 20, beatId);
    if (lvStatus === 'arp' && rvStatus === 'arp') {
      flashBlocked('septum', nowMs + hisDelay);
      pushLog(lang === 'ka' ? 'პარკუჭები რეფრაქტერულია' : 'Ventricles refractory', 'warn');
      return;
    }

    if (rbbBlocked && lbbBlocked) {
      flashBlocked('rbb', nowMs + hisDelay);
      flashBlocked('lbb', nowMs + hisDelay);
      pushLog(lang === 'ka' ? 'ორმხრივი ფეხების ბლოკადა — QRS არ გატარდა' : 'Bilateral bundle block — complete infranodal block', 'warn');
      return;
    }

    const qStart = nowMs + hisDelay + 12;
    recordVentBeat(qStart);

    // Excite Bundle Branches & Ventricular Zones (ARP ~185ms, RRP ~145ms -> total ~330ms repol)
    const isAberrant = rbbBlocked || lbbBlocked || rbbDelayed || lbbDelayed;
    const qrsColor = isPreExcited ? 'kent_preexcitation' : isAberrant ? 'aberrant_bbb' : 'sinus_normal';

    if (!rbbBlocked) exciteZone('rbb', nowMs + hisDelay, 50, 195, 125, rbbDelayed ? 'aberrant_bbb' : 'sinus_normal', beatId);
    else flashBlocked('rbb', nowMs + hisDelay);

    if (!lbbBlocked) exciteZone('lbb', nowMs + hisDelay, 50, 175, 110, lbbDelayed ? 'aberrant_bbb' : 'sinus_normal', beatId);
    else flashBlocked('lbb', nowMs + hisDelay);

    exciteZone('septum', qStart, 75, 185, 145, qrsColor, beatId);
    exciteZone('rv_base', qStart + (rbbBlocked ? 55 : rbbDelayed ? 28 : 8), 80, 185, 145, rbbBlocked || rbbDelayed ? 'aberrant_bbb' : qrsColor, beatId);
    exciteZone('rv_wall', qStart + (rbbBlocked ? 62 : rbbDelayed ? 30 : 12), 85, 185, 145, rbbBlocked || rbbDelayed ? 'aberrant_bbb' : qrsColor, beatId);
    exciteZone('lv_wall', qStart + (lbbBlocked ? 55 : lbbDelayed ? 28 : 10), 85, 185, 145, lbbBlocked || lbbDelayed ? 'aberrant_bbb' : qrsColor, beatId);
    exciteZone('lv_apex', qStart + (lbbBlocked ? 65 : lbbDelayed ? 34 : 18), 85, 185, 145, lbbBlocked || lbbDelayed ? 'aberrant_bbb' : qrsColor, beatId);

    // Generate 3D Gaussian QRS + T Wave
    if (lbbBlocked) {
      // Complete LBBB: deep QS in V1, broad notched R in I/V5/V6, discordant T
      addGaussianWave(qStart + 20, 18, 66, [0.72, 0.35, -0.58], 'aberrant_bbb', 3);
      addGaussianWave(qStart + 64, 23, 86, [0.84, 0.26, -0.50], 'aberrant_bbb', 3);
      addGaussianWave(qStart + 245, 44, 28, [-0.74, -0.26, 0.56], 'discordant_repol', 2);
      pushLog(lang === 'ka' ? 'LBBB მორფოლოგია (V1 QS, V6 M-ტალღა)' : 'LBBB conduction (QS in V1, notched R in V6)', 'info');
    } else if (rbbBlocked) {
      // Complete RBBB: rSR' in V1, slurred S in I/V6, discordant V1 T
      addGaussianWave(qStart + 8, 7, 22, [-0.54, -0.14, 0.83], 'sinus_normal', 2);
      addGaussianWave(qStart + 28, 11, 102, [0.68, 0.62, -0.45], 'sinus_normal', 2);
      addGaussianWave(qStart + 68, 19, 76, [-0.78, 0.12, 0.72], 'aberrant_bbb', 3);
      addGaussianWave(qStart + 245, 42, 24, [0.55, 0.25, -0.68], 'discordant_repol', 2);
      pushLog(
        rbbStatus === 'arp'
          ? (lang === 'ka' ? 'აშმანის ფენომენი! ფუნქციური RBBB' : 'Ashman Phenomenon! Functional RBBB aberrancy')
          : (lang === 'ka' ? 'RBBB მორფოლოგია (rSR\' V1-ში)' : 'RBBB conduction (rSR\' rabbit ears in V1)'),
        'info'
      );
    } else if (lbbDelayed) {
      addGaussianWave(qStart + 18, 14, 58, [0.70, 0.38, -0.55], 'aberrant_bbb', 2);
      addGaussianWave(qStart + 48, 17, 75, [0.80, 0.32, -0.48], 'aberrant_bbb', 2);
      addGaussianWave(qStart + 230, 40, 22, [-0.55, -0.15, 0.45], 'discordant_repol', 2);
    } else if (rbbDelayed) {
      addGaussianWave(qStart + 8, 7, 22, [-0.54, -0.14, 0.83], 'sinus_normal', 2);
      addGaussianWave(qStart + 28, 11, 102, [0.68, 0.62, -0.45], 'sinus_normal', 2);
      addGaussianWave(qStart + 52, 14, 48, [-0.72, 0.12, 0.66], 'aberrant_bbb', 3);
      addGaussianWave(qStart + 230, 38, 25, [0.52, 0.55, 0.10], 'sinus_normal', 1);
    } else {
      // Crisp Normal 3-Vector QRS + Concordant T
      const ampScale = isPreExcited ? 0.82 : 1.0;
      addGaussianWave(qStart + 8, 6.5, 22 * ampScale, [-0.55, -0.15, 0.82], 'sinus_normal', 2);
      addGaussianWave(qStart + 28, 10.5, 110 * ampScale, [0.68, 0.62, -0.45], 'sinus_normal', 2);
      addGaussianWave(qStart + 48, 7.5, 28 * ampScale, [-0.35, -0.75, -0.45], 'sinus_normal', 2);
      addGaussianWave(qStart + 225, 40, 28, [0.55, 0.60, 0.35], isPreExcited ? 'discordant_repol' : 'sinus_normal', 1);
    }

    // Check for Concealed/Bidirectional Kent Retrograde Reentry (Orthodromic AVRT!)
    if (
      cfg.kentEnabled &&
      (cfg.kentDir === 'bidirectional' || cfg.kentDir === 'retrograde') &&
      cfg.allowArrhythmia &&
      !isPreExcited
    ) {
      scheduleEvent(qStart + 65, 'ARRIVE_KENT_RETRO', { beatId: beatId + 0.5 });
    }
  }, [addGaussianWave, exciteZone, flashBlocked, getZoneRefractoryStatus, lang, pushLog, recordVentBeat, scheduleEvent]);

  // --- DIRECT VENTRICULAR MYOCARDIAL CLICK (PVC) ---
  const fireVentricularEctopic = useCallback((zoneId, nowMs, beatId) => {
    const cfg = configRef.current;
    const status = getZoneRefractoryStatus(zoneId, nowMs, beatId);

    if (status === 'arp') {
      flashBlocked(zoneId, nowMs);
      pushLog(lang === 'ka' ? 'პარკუჭი აბსოლუტურ რეფრაქტერობაშია' : 'Ventricle in Absolute Refractory Period', 'warn');
      return;
    }

    // R-on-T Phenomenon if clicked during Relative Refractory (fading gray!)
    if (status === 'rrp' && cfg.allowArrhythmia) {
      arrhythmiaRef.current = 'vfib';
      setArrhythmiaActive('vfib');
      pushLog(lang === 'ka' ? 'R-on-T ფენომენი! განვითარდა პარკუჭთა ფიბრილაცია (VFib)!' : 'R-on-T Phenomenon! Ventricular Fibrillation ignited!', 'error');
      return;
    }

    recordVentBeat(nowMs + 25);

    // Choose realistic 3D vector pointing AWAY from the exact ventricular click site
    let mainVec = [0.78, 0.30, -0.58];
    let lateVec = [0.84, 0.22, -0.48];
    let width = 26;
    if (zoneId === 'rv_wall') {
      mainVec = [0.80, 0.28, -0.58]; // Right-to-Left -> LBBB morphology
      lateVec = [0.86, 0.20, -0.46];
    } else if (zoneId === 'rv_base') {
      mainVec = [0.38, 0.90, -0.28]; // RVOT -> LBBB + Inferior axis (tall II/III/aVF)
      lateVec = [0.55, 0.80, -0.30];
    } else if (zoneId === 'lv_wall') {
      mainVec = [-0.76, 0.28, 0.72]; // Left-to-Right -> RBBB morphology (pos V1, neg I/V6)
      lateVec = [-0.82, 0.18, 0.65];
    } else if (zoneId === 'lv_apex') {
      mainVec = [-0.36, -0.88, 0.38]; // Apex-to-Base -> Superior / Left axis (neg II/III/aVF)
      lateVec = [-0.48, -0.82, 0.30];
    } else if (zoneId === 'septum') {
      mainVec = [0.35, 0.72, 0.55];
      lateVec = [0.52, 0.50, -0.35];
      width = 20;
    }

    const slugFactor = status === 'rrp' ? 1.3 : 1.0;

    // Excite ventricular zones spreading outward from click site
    ['rv_base', 'rv_wall', 'septum', 'lv_wall', 'lv_apex'].forEach(z => {
      const delay = z === zoneId ? 0 : 42;
      exciteZone(z, nowMs + delay, 105, 190, 150, 'ventricular_ectopic', beatId);
    });

    // Wide bizarre PVC Gaussians + Discordant T-wave
    addGaussianWave(nowMs + 34, width * slugFactor, 86, mainVec, 'ventricular_ectopic', 4);
    addGaussianWave(nowMs + 76, (width + 4) * slugFactor, 58, lateVec, 'ventricular_ectopic', 4);
    addGaussianWave(
      nowMs + 265,
      48,
      34,
      [-mainVec[0], -mainVec[1], -mainVec[2]],
      'discordant_repol',
      2
    );

    // Attempt Retrograde Conduction up His -> AV -> Atria (and/or Kent!)
    if (cfg.hisConduct !== 'blocked') {
      scheduleEvent(nowMs + 75, 'ARRIVE_AV_RETRO', { beatId, origin: zoneId });
    }
    if (cfg.kentEnabled && (cfg.kentDir === 'bidirectional' || cfg.kentDir === 'retrograde')) {
      scheduleEvent(nowMs + 65, 'ARRIVE_KENT_RETRO', { beatId, origin: zoneId });
    }
  }, [addGaussianWave, exciteZone, flashBlocked, getZoneRefractoryStatus, lang, pushLog, recordVentBeat, scheduleEvent]);

  // --- PROCESS SCHEDULED CONDUCTION EVENTS ---
  const processEvent = useCallback((ev, nowMs) => {
    const cfg = configRef.current;

    if (ev.type === 'ARRIVE_AV_ANTE') {
      const { beatId, originZone, colorKey } = ev.payload;

      if (cfg.avAntegrade === 'complete') {
        flashBlocked('av', nowMs);
        pushLog(lang === 'ka' ? 'III ხარ. AV ბლოკადა — P-კბილი არ გატარდა' : '3rd° AV Block — P-wave blocked at AV node', 'warn');
        return;
      }

      const avStatus = getZoneRefractoryStatus('av', nowMs, beatId);
      if (avStatus === 'arp') {
        flashBlocked('av', nowMs);
        pushLog(lang === 'ka' ? 'AV კვანძი რეფრაქტერულია — QRS ამოვარდა!' : 'AV Node refractory — dropped QRS!', 'warn');
        return;
      }

      // Mobitz II intermittent block (drops every 3rd beat)
      if (cfg.avAntegrade === 'mobitz2') {
        avStateRef.current.mobitzStep = (avStateRef.current.mobitzStep + 1) % 3;
        if (avStateRef.current.mobitzStep === 0) {
          flashBlocked('av', nowMs);
          pushLog(lang === 'ka' ? 'მობიტც II — QRS უეცრად ამოვარდა' : 'Mobitz II — sudden dropped QRS', 'warn');
          return;
        }
      }

      // Wenckebach decremental conduction
      let extraPr = 0;
      if (cfg.avAntegrade === 'wenckebach') {
        if (nowMs - avStateRef.current.lastConductedMs > 1800) {
          avStateRef.current.wenckStep = 0;
        }
        const step = avStateRef.current.wenckStep;
        if (step >= 3) {
          avStateRef.current.wenckStep = 0;
          flashBlocked('av', nowMs);
          pushLog(lang === 'ka' ? 'ვენკებახი (4:3) — პროგრესული PR შემდეგ ამოვარდნა!' : 'Wenckebach drop — AV node fatigued!', 'warn');
          return;
        }
        extraPr = step * 55;
        avStateRef.current.wenckStep = step + 1;
      } else if (cfg.avAntegrade === 'slow') {
        extraPr = 105; // 1st-degree AV block (PR > 200ms)
      }

      // Relative refractory slowing inside AV node
      if (avStatus === 'rrp') {
        extraPr += 75;
      }

      const avDelay = 95 + extraPr;
      avStateRef.current.lastConductedMs = nowMs;

      // Excite AV node with configurable ERP
      const erp = cfg.avErp;
      exciteZone('av', nowMs, avDelay, Math.max(80, erp - avDelay), 90, colorKey === 'sinus_normal' ? 'sinus_normal' : 'ectopic_atrial', beatId);

      // Check if Kent already pre-excited ventricles for this beat
      const kentPreExcited = cfg.kentEnabled && (cfg.kentDir === 'bidirectional' || cfg.kentDir === 'antegrade');
      scheduleEvent(nowMs + avDelay, 'FIRE_HIS', { beatId, sourceTag: originZone === 'sa' ? 'sinus' : 'ectopic', isPreExcited: kentPreExcited });
    }

    else if (ev.type === 'ARRIVE_KENT_ANTE') {
      const { beatId } = ev.payload;
      const kentStatus = getZoneRefractoryStatus('kent', nowMs, beatId);
      if (kentStatus === 'arp') {
        flashBlocked('kent', nowMs);
        return;
      }
      exciteZone('kent', nowMs, 60, 170, 70, 'kent_preexcitation', beatId);

      // Delta wave vector depends on Left (Type A) vs Right (Type B) Kent insertion!
      const deltaVec = cfg.kentSide === 'left'
        ? [-0.30, 0.58, 0.80]  // Type A: Positive Delta in V1 & II
        : [0.82, 0.35, -0.55]; // Type B: Negative Delta in V1, Positive in I & V6

      addGaussianWave(nowMs + 38, 22, 42, deltaVec, 'kent_preexcitation', 4);
      exciteZone(cfg.kentSide === 'left' ? 'lv_wall' : 'rv_wall', nowMs + 15, 75, 175, 130, 'kent_preexcitation', beatId);

      // If AV node is completely blocked, Kent alone conducts a maximally pre-excited wide beat!
      if (cfg.avAntegrade === 'complete') {
        recordVentBeat(nowMs + 45);
        addGaussianWave(nowMs + 72, 26, 75, deltaVec, 'kent_preexcitation', 4);
        addGaussianWave(nowMs + 250, 44, 28, [-deltaVec[0], -deltaVec[1], -deltaVec[2]], 'discordant_repol', 2);
        pushLog(lang === 'ka' ? 'სრული პრეექსიტაცია კენტის კონით' : 'Full pre-excitation via Kent Bundle', 'info');
      } else {
        pushLog(
          cfg.kentSide === 'left'
            ? (lang === 'ka' ? 'WPW ტიპი A — დადებითი დელტა V1-ში' : 'WPW Type A — Positive Delta wave in V1')
            : (lang === 'ka' ? 'WPW ტიპი B — უარყოფითი დელტა V1-ში' : 'WPW Type B — Negative Delta wave in V1'),
          'info'
        );
      }
    }

    else if (ev.type === 'FIRE_HIS') {
      const { beatId, sourceTag, isPreExcited } = ev.payload;
      fireVentricularFromHis(nowMs, beatId, sourceTag, isPreExcited);
    }

    else if (ev.type === 'ARRIVE_AV_RETRO') {
      const { beatId } = ev.payload;
      if (cfg.avRetrograde === 'blocked') {
        flashBlocked('av', nowMs);
        return;
      }
      const avStatus = getZoneRefractoryStatus('av', nowMs, beatId);
      if (avStatus === 'arp') {
        flashBlocked('av', nowMs);
        return;
      }
      const retroDelay = cfg.avRetrograde === 'slow' ? 115 : 40;
      exciteZone('av', nowMs, retroDelay, 160, 80, 'retrograde_atrial', beatId);
      scheduleEvent(nowMs + retroDelay, 'FIRE_RETRO_ATRIA', { beatId, via: 'AV' });
    }

    else if (ev.type === 'ARRIVE_KENT_RETRO') {
      const { beatId } = ev.payload;
      const kentStatus = getZoneRefractoryStatus('kent', nowMs, beatId);
      if (kentStatus === 'arp') return;

      const raStatus = getZoneRefractoryStatus('ra_mid', nowMs + 35, beatId);
      if (raStatus === 'arp') return;

      exciteZone('kent', nowMs, 55, 180, 70, 'retrograde_atrial', beatId);
      scheduleEvent(nowMs + 40, 'FIRE_RETRO_ATRIA', { beatId, via: 'Kent' });
    }

    else if (ev.type === 'FIRE_RETRO_ATRIA') {
      const { beatId, via } = ev.payload;
      const shouldLoopReentry = via === 'Kent' && cfg.allowArrhythmia && cfg.avAntegrade !== 'complete';
      if (shouldLoopReentry) {
        arrhythmiaRef.current = 'avrt';
        setArrhythmiaActive('avrt');
        pushLog(lang === 'ka' ? 'ორთოდრომული AVRT Re-entry ჩაირთო!' : 'Orthodromic AVRT Reentry loop ignited!', 'error');
      } else {
        pushLog(
          via === 'Kent'
            ? (lang === 'ka' ? 'რეტროგრადული P\' კენტის კონით' : 'Retrograde P\' conducted via Kent Bundle')
            : (lang === 'ka' ? 'რეტროგრადული ინვერსიული P\' (VA გატარება)' : 'Retrograde inverted P\' via AV node'),
          'info'
        );
      }
      // If AVRT reentry is looping, conduct back down AV node!
      fireAtrialWave('ra_low', nowMs, 'retrograde_atrial', beatId + 0.25, shouldLoopReentry);
    }
  }, [addGaussianWave, exciteZone, fireAtrialWave, fireVentricularFromHis, flashBlocked, getZoneRefractoryStatus, lang, pushLog, recordVentBeat, scheduleEvent]);

  // --- USER CLICK ON ANY PIECE OF THE HEART ---
  const handleHeartZoneClick = useCallback((zoneId) => {
    if (arrhythmiaRef.current === 'vfib') {
      pushLog(lang === 'ka' ? 'გული ფიბრილაციაშია — გამოიყენეთ დეფიბრილაცია!' : 'Heart in VFib — click Defibrillate first!', 'error');
      return;
    }

    const nowMs = simTimeRef.current;
    const cfg = configRef.current;
    beatCounterRef.current += 1;
    const beatId = beatCounterRef.current;

    // 1. SA Node
    if (zoneId === 'sa') {
      if (cfg.saExcitability === 'blocked') {
        flashBlocked('sa', nowMs);
        pushLog(lang === 'ka' ? 'SA კვანძი დაბლოკილია (არ აიგზნო)' : 'SA Node inexcitable (blocked)', 'warn');
        return;
      }
      const saDelay = cfg.saExcitability === 'reduced' ? 65 : 0;
      if (saDelay > 0) {
        exciteZone('sa', nowMs, 65, 110, 60, 'ectopic_atrial', beatId);
        scheduleEvent(nowMs + saDelay, 'MANUAL_ATRIA', { zoneId: 'sa', beatId });
      } else {
        fireAtrialWave('sa', nowMs, 'sinus_normal', beatId, true);
      }
      return;
    }

    // 2. Atrial Zones (High/Mid/Low RA, Left Atrium)
    if (['ra_high', 'ra_mid', 'ra_low', 'la'].includes(zoneId)) {
      fireAtrialWave(zoneId, nowMs, 'ectopic_atrial', beatId, true);
      return;
    }

    // 3. AV Node (Junctional Beat: Fires Down to His + Optional Retrograde Up to Atria)
    if (zoneId === 'av') {
      const avStatus = getZoneRefractoryStatus('av', nowMs, beatId);
      if (avStatus === 'arp') {
        flashBlocked('av', nowMs);
        pushLog(lang === 'ka' ? 'AV კვანძი რეფრაქტერულია' : 'AV Node refractory', 'warn');
        return;
      }
      exciteZone('av', nowMs, 70, cfg.avErp, 80, 'ectopic_atrial', beatId);
      if (cfg.avAntegrade !== 'complete') {
        scheduleEvent(nowMs + 35, 'FIRE_HIS', { beatId, sourceTag: 'junctional', isPreExcited: false });
      } else {
        flashBlocked('av', nowMs);
        pushLog(lang === 'ka' ? 'AV ანტეგრადული ბლოკადა' : 'AV antegrade blocked', 'warn');
      }
      if (cfg.avRetrograde !== 'blocked') {
        const retroDelay = cfg.avRetrograde === 'slow' ? 115 : 25;
        scheduleEvent(nowMs + retroDelay, 'FIRE_RETRO_ATRIA', { beatId, via: 'AV' });
      }
      return;
    }

    // 4. Kent Bundle Direct Click
    if (zoneId === 'kent' && cfg.kentEnabled) {
      exciteZone('kent', nowMs, 65, 175, 70, 'kent_preexcitation', beatId);
      const deltaVec = cfg.kentSide === 'left' ? [-0.35, 0.55, 0.80] : [0.82, 0.35, -0.55];
      if (cfg.kentDir === 'bidirectional' || cfg.kentDir === 'antegrade') {
        recordVentBeat(nowMs + 35);
        ['rv_base', 'rv_wall', 'septum', 'lv_wall', 'lv_apex'].forEach(z => exciteZone(z, nowMs + 25, 95, 185, 145, 'kent_preexcitation', beatId));
        addGaussianWave(nowMs + 48, 26, 82, deltaVec, 'kent_preexcitation', 4);
        addGaussianWave(nowMs + 245, 45, 30, [-deltaVec[0], -deltaVec[1], -deltaVec[2]], 'discordant_repol', 2);
      }
      if (cfg.kentDir === 'bidirectional' || cfg.kentDir === 'retrograde') {
        scheduleEvent(nowMs + 35, 'FIRE_RETRO_ATRIA', { beatId, via: 'Kent' });
      }
      return;
    }

    // 5. Bundle of His Direct Click
    if (zoneId === 'his') {
      fireVentricularFromHis(nowMs, beatId, 'junctional', false);
      if (cfg.avRetrograde !== 'blocked') {
        scheduleEvent(nowMs + 55, 'ARRIVE_AV_RETRO', { beatId, origin: 'his' });
      }
      return;
    }

    // 6. RBB or LBB Direct Pacing (activates that ventricle first -> opposite BBB pattern!)
    if (zoneId === 'rbb' || zoneId === 'lbb') {
      if ((zoneId === 'rbb' && cfg.rbbConduct === 'blocked') || (zoneId === 'lbb' && cfg.lbbConduct === 'blocked')) {
        flashBlocked(zoneId, nowMs);
        pushLog(lang === 'ka' ? 'ფეხი დაბლოკილია' : 'Bundle branch blocked', 'warn');
        return;
      }
      exciteZone(zoneId, nowMs, 60, 185, 120, 'aberrant_bbb', beatId);
      // Pacing RBB depolarizes RV early -> LBBB-like; pacing LBB depolarizes LV early -> RBBB-like
      fireVentricularEctopic(zoneId === 'rbb' ? 'rv_wall' : 'lv_wall', nowMs + 15, beatId);
      return;
    }

    // 7. Ventricular Myocardium Zones (RV Base, RV Wall, Septum, LV Wall, LV Apex)
    if (['rv_base', 'rv_wall', 'septum', 'lv_wall', 'lv_apex'].includes(zoneId)) {
      fireVentricularEctopic(zoneId, nowMs, beatId);
    }
  }, [addGaussianWave, exciteZone, fireAtrialWave, fireVentricularEctopic, fireVentricularFromHis, flashBlocked, getZoneRefractoryStatus, lang, pushLog, recordVentBeat, scheduleEvent]);

  // --- CLEAR / DEFIBRILLATE / RESET TO ASYSTOLE ---
  const handleResetAsystole = useCallback(() => {
    activeWavesRef.current = [];
    eventQueueRef.current = [];
    tissueRef.current = {};
    ventBeatTimesRef.current = [];
    arrhythmiaRef.current = false;
    afibNextAtrialWaveMsRef.current = 0;
    setArrhythmiaActive(false);
    setLiveBpm(0);
    setZoneColors({});
    setBlockedZones({});
    avStateRef.current = { wenckStep: 0, mobitzStep: 0, lastConductedMs: -9999 };
    scrollSamplesRef.current = [];
    sweepStateRef.current = { lastPixel: -1, slots: new Array(DEFAULT_CANVAS_WIDTH).fill(null) };
    pushLog(lang === 'ka' ? 'გული გადავიდა ასისტოლიაში (გასუფთავებულია)' : 'Reset to Asystole — all impulses cleared', 'info');
  }, [lang, pushLog]);

  // Clear sweep buffer whenever switching display mode or 12-lead layout
  useEffect(() => {
    sweepStateRef.current = { lastPixel: -1, slots: new Array(DEFAULT_CANVAS_WIDTH).fill(null) };
  }, [displayMode, is12Lead, paperSpeed]);

  // --- MASTER 60 FPS EP SIMULATION & DUAL-MODE RENDER LOOP ---
  useEffect(() => {
    let animId;
    let uiSyncCounter = 0;

    const evalAtTime = (tMs) => {
      const pal = colorsRef.current;
      const teaching = teachingColorsRef.current;

      if (arrhythmiaRef.current === 'vfib') {
        const vx = Math.sin(tMs * 0.028) * 26 + Math.sin(tMs * 0.067) * 16 + (Math.random() - 0.5) * 14;
        const vy = Math.sin(tMs * 0.025 + 1.2) * 32 + Math.sin(tMs * 0.059) * 18 + (Math.random() - 0.5) * 14;
        const vz = Math.cos(tMs * 0.031) * 22 + (Math.random() - 0.5) * 12;
        return {
          vec: [vx, vy, vz],
          color: teaching ? pal.vfib_chaos : '#0f172a'
        };
      }

      let vx = 0, vy = 0, vz = 0;
      let dominantScore = 0;
      let dominantColorKey = 'sinus_normal';

      const waves = activeWavesRef.current;
      for (let i = 0; i < waves.length; i++) {
        const w = waves[i];
        const dt = tMs - w.centerMs;
        if (Math.abs(dt) > w.sigmaMs * 4.2) continue;
        const g = w.peak * Math.exp(-0.5 * (dt / w.sigmaMs) * (dt / w.sigmaMs));
        vx += g * w.vec[0];
        vy += g * w.vec[1];
        vz += g * w.vec[2];

        const score = Math.abs(g) * (w.priority || 1);
        if (score > dominantScore && Math.abs(g) > 1.8) {
          dominantScore = score;
          dominantColorKey = w.colorKey;
        }
      }

      // Atrial Fibrillation continuous f-waves
      if (arrhythmiaRef.current === 'afib') {
        const fWaveX = Math.sin(tMs * 0.042) * 2.2 + Math.sin(tMs * 0.089 + 0.7) * 1.4;
        const fWaveY = Math.sin(tMs * 0.039 + 1.1) * 3.4 + Math.sin(tMs * 0.083) * 2.0 + (Math.random() - 0.5) * 1.8;
        const fWaveZ = Math.cos(tMs * 0.045) * 2.4 + (Math.random() - 0.5) * 1.2;
        vx += fWaveX;
        vy += fWaveY;
        vz += fWaveZ;
        if (dominantScore < 6) {
          dominantColorKey = 'afib_chaos';
        }
      } else {
        // Subtle physiological baseline micro-noise
        vx += (Math.random() - 0.5) * 0.5;
        vy += (Math.random() - 0.5) * 0.5;
      }

      return {
        vec: [vx, vy, vz],
        color: teaching ? (pal[dominantColorKey] || '#0f172a') : '#0f172a'
      };
    };

    const tick = (realNow) => {
      if (lastRealTimeRef.current === null) lastRealTimeRef.current = realNow;
      const realDt = Math.min(45, realNow - lastRealTimeRef.current);
      lastRealTimeRef.current = realNow;

      if (isPlayingRef.current) {
        const dtSim = realDt * timeScaleRef.current;
        simTimeRef.current += dtSim;
        const nowMs = simTimeRef.current;

        // 0. If Atrial Fibrillation is active, bombard AV node & Kent with chaotic atrial impulses
        if (arrhythmiaRef.current === 'afib' && nowMs >= afibNextAtrialWaveMsRef.current) {
          afibNextAtrialWaveMsRef.current = nowMs + 135 + Math.random() * 110;
          beatCounterRef.current += 0.13;
          const bId = beatCounterRef.current;
          scheduleEvent(nowMs + 25, 'ARRIVE_AV_ANTE', { originZone: 'la', beatId: bId, colorKey: 'afib_chaos' });
          if (configRef.current.kentEnabled && (configRef.current.kentDir === 'bidirectional' || configRef.current.kentDir === 'antegrade')) {
            scheduleEvent(nowMs + 20, 'ARRIVE_KENT_ANTE', { originZone: 'la', beatId: bId });
          }
        }

        // 1. Fire any due propagation events in simulation time
        if (eventQueueRef.current.length > 0) {
          const due = [];
          const pending = [];
          for (let i = 0; i < eventQueueRef.current.length; i++) {
            const ev = eventQueueRef.current[i];
            if (ev.fireAtMs <= nowMs) due.push(ev);
            else pending.push(ev);
          }
          eventQueueRef.current = pending;
          due.forEach(ev => {
            if (ev.type === 'MANUAL_ATRIA') {
              fireAtrialWave(ev.payload.zoneId, nowMs, 'ectopic_atrial', ev.payload.beatId, true);
            } else {
              processEvent(ev, nowMs);
            }
          });
        }

        // 2. Garbage-collect expired Gaussians
        if (activeWavesRef.current.length > 0) {
          activeWavesRef.current = activeWavesRef.current.filter(
            w => nowMs - w.centerMs < w.sigmaMs * 4.8
          );
        }

        // 3. Sample waveform at ~250 Hz (every 4ms sim time) for crisp Scroll buffer
        sampleAccumMsRef.current += dtSim;
        const stepMs = 4;
        while (sampleAccumMsRef.current >= stepMs) {
          sampleAccumMsRef.current -= stepMs;
          const sampleT = nowMs - sampleAccumMsRef.current;
          const res = evalAtTime(sampleT);
          scrollSamplesRef.current.push({ tMs: sampleT, vec: res.vec, color: res.color });
        }
        // Keep last 12 seconds of sim time
        const minKeepT = nowMs - 12000;
        while (scrollSamplesRef.current.length > 0 && scrollSamplesRef.current[0].tMs < minKeepT) {
          scrollSamplesRef.current.shift();
        }

        // 4. Update ICU Sweep pixel slots
        const pxPerMs = (paperSpeedRef.current * 4) / 1000; // 25mm/s -> 0.1 px/ms (200ms large box = 20px)
        const sweepXFloat = (nowMs * pxPerMs) % DEFAULT_CANVAS_WIDTH;
        const curPixel = Math.floor(sweepXFloat);
        const sw = sweepStateRef.current;

        if (sw.lastPixel === -1) {
          sw.lastPixel = curPixel;
        } else {
          let p = sw.lastPixel;
          let guard = 0;
          while (p !== curPixel && guard < 120) {
            p = (p + 1) % DEFAULT_CANVAS_WIDTH;
            const res = evalAtTime(nowMs);
            sw.slots[p] = res;
            // Erase 18px gap ahead of sweep cursor
            for (let g = 1; g <= 18; g++) {
              sw.slots[(p + g) % DEFAULT_CANVAS_WIDTH] = null;
            }
            guard++;
          }
          sw.lastPixel = curPixel;
        }

        // 5. Reset BPM to 0 if asystolic > 3.5s
        const vTimes = ventBeatTimesRef.current;
        if (vTimes.length > 0 && nowMs - vTimes[vTimes.length - 1] > 3500 && !arrhythmiaRef.current) {
          ventBeatTimesRef.current = [];
          setLiveBpm(0);
        }
      }

      // 6. Render Active Canvases (Scroll OR Sweep)
      const nowMs = simTimeRef.current;
      const width = DEFAULT_CANVAS_WIDTH;
      const height = is12LeadRef.current ? 140 : 240;
      const activeLeads = is12LeadRef.current ? LEAD_NAMES : ['II'];
      const pxPerMs = (paperSpeedRef.current * 4) / 1000;
      const ampScale = is12LeadRef.current ? 0.50 : 0.88;
      const mode = displayModeRef.current;

      activeLeads.forEach(leadKey => {
        const canvas = canvasRefs.current[leadKey];
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const lv = LEAD_VECTORS_3D[leadKey] || LEAD_VECTORS_3D.II;
        const midY = height / 2;

        if (mode === 'scroll') {
          drawEcgGrid(ctx, width, height, 4, 20, nowMs * pxPerMs);
          const samples = scrollSamplesRef.current;
          if (samples.length > 1) {
            const visibleMs = width / pxPerMs;
            const startT = nowMs - visibleMs;
            ctx.lineWidth = is12LeadRef.current ? 1.8 : 2.2;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            let strokeColor = null;
            let hasPath = false;
            let prevX = null;
            let prevY = null;

            for (let i = 0; i < samples.length; i++) {
              const s = samples[i];
              if (s.tMs < startT - 20) continue;
              const x = width - (nowMs - s.tMs) * pxPerMs;
              const val = s.vec[0] * lv[0] + s.vec[1] * lv[1] + s.vec[2] * lv[2];
              const y = midY - val * ampScale;

              if (s.color !== strokeColor) {
                if (hasPath) ctx.stroke();
                ctx.beginPath();
                ctx.strokeStyle = s.color;
                strokeColor = s.color;
                if (prevX !== null) {
                  ctx.moveTo(prevX, prevY);
                  ctx.lineTo(x, y);
                } else {
                  ctx.moveTo(x, y);
                }
                hasPath = true;
              } else {
                ctx.lineTo(x, y);
              }
              prevX = x;
              prevY = y;
            }
            if (hasPath) ctx.stroke();

            // Glowing live pen dot at right edge
            if (prevX !== null) {
              ctx.fillStyle = strokeColor || '#0f172a';
              ctx.beginPath();
              ctx.arc(width - 2, prevY, 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else {
          // ICU Sweep Mode
          drawEcgGrid(ctx, width, height, 4, 20, 0);
          const sw = sweepStateRef.current;
          const slots = sw.slots;
          ctx.lineWidth = is12LeadRef.current ? 1.8 : 2.2;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';

          let strokeColor = null;
          let hasPath = false;
          let prevValid = false;
          let prevX = 0;
          let prevY = midY;

          for (let x = 0; x < width; x++) {
            const slot = slots[x];
            if (!slot) {
              if (hasPath) { ctx.stroke(); hasPath = false; }
              prevValid = false;
              strokeColor = null;
              continue;
            }
            const val = slot.vec[0] * lv[0] + slot.vec[1] * lv[1] + slot.vec[2] * lv[2];
            const y = midY - val * ampScale;

            if (!prevValid) {
              ctx.beginPath();
              ctx.strokeStyle = slot.color;
              strokeColor = slot.color;
              ctx.moveTo(x, y);
              hasPath = true;
            } else if (slot.color !== strokeColor) {
              ctx.lineTo(x, y);
              ctx.stroke();
              ctx.beginPath();
              ctx.strokeStyle = slot.color;
              strokeColor = slot.color;
              ctx.moveTo(prevX, prevY);
              ctx.lineTo(x, y);
              hasPath = true;
            } else {
              ctx.lineTo(x, y);
            }
            prevValid = true;
            prevX = x;
            prevY = y;
          }
          if (hasPath) ctx.stroke();

          // Glowing ICU Sweep Cursor Line & Pen Tip
          if (sw.lastPixel >= 0) {
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(sw.lastPixel, 0);
            ctx.lineTo(sw.lastPixel, height);
            ctx.stroke();

            const tipSlot = slots[sw.lastPixel];
            if (tipSlot) {
              const tipVal = tipSlot.vec[0] * lv[0] + tipSlot.vec[1] * lv[1] + tipSlot.vec[2] * lv[2];
              const tipY = midY - tipVal * ampScale;
              ctx.fillStyle = tipSlot.color;
              ctx.beginPath();
              ctx.arc(sw.lastPixel, tipY, 3.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      });

      // 7. Sync Heart Tissue Lifecycle Colors to React (~20 Hz — super smooth even at 0.1x!)
      uiSyncCounter++;
      if (uiSyncCounter % 3 === 0) {
        const nextZoneColors = {};
        const nextBlocked = {};
        const isVfib = arrhythmiaRef.current === 'vfib';
        const isAfib = arrhythmiaRef.current === 'afib';

        Object.keys(ZONE_OG_COLORS).forEach(zId => {
          const og = ZONE_OG_COLORS[zId];
          if (isVfib && ['rv_base', 'rv_wall', 'septum', 'lv_wall', 'lv_apex'].includes(zId)) {
            nextZoneColors[zId] = Math.random() > 0.5 ? colorsRef.current.vfib_chaos : REFRACTORY_GRAY;
            return;
          }
          if (isAfib && ['sa', 'ra_high', 'ra_mid', 'ra_low', 'la'].includes(zId)) {
            nextZoneColors[zId] = Math.random() > 0.45 ? colorsRef.current.afib_chaos : REFRACTORY_GRAY;
            return;
          }
          const st = tissueRef.current[zId];
          if (!st) {
            nextZoneColors[zId] = og;
            return;
          }
          if (st.blockedUntil && nowMs < st.blockedUntil) {
            nextBlocked[zId] = true;
          }
          if (nowMs >= st.depolStart && nowMs < st.depolEnd) {
            nextZoneColors[zId] = st.activeColor;
          } else if (nowMs >= st.depolEnd && nowMs < st.arpEnd) {
            nextZoneColors[zId] = REFRACTORY_GRAY;
          } else if (nowMs >= st.arpEnd && nowMs < st.rrpEnd) {
            const fadeT = (nowMs - st.arpEnd) / Math.max(1, st.rrpEnd - st.arpEnd);
            nextZoneColors[zId] = lerpHex(REFRACTORY_GRAY, og, fadeT);
          } else {
            nextZoneColors[zId] = og;
          }
        });

        setZoneColors(nextZoneColors);
        setBlockedZones(nextBlocked);
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [fireAtrialWave, processEvent, scheduleEvent]);

  const updateConfig = (key, val) => {
    setEpConfig(prev => ({ ...prev, [key]: val }));
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-hidden">
      {/* TOP EP LAB CONTROL BAR */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Zap size={18} className="text-emerald-600" />
            {t.epLabTitle}
          </h2>
          <p className="text-xs text-slate-500">{t.epLabSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sweep vs Scroll Toggle */}
          <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
            <button
              onClick={() => setDisplayMode('sweep')}
              className={`px-2.5 py-1 rounded-md font-bold transition ${displayMode === 'sweep' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {t.sweepMode}
            </button>
            <button
              onClick={() => setDisplayMode('scroll')}
              className={`px-2.5 py-1 rounded-md font-bold transition ${displayMode === 'scroll' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {t.scrollMode}
            </button>
          </div>

          {/* Paper Speed (25 / 50 / 100 mm/s) */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
            <span className="px-1.5 text-[10px] font-bold text-slate-500 uppercase">{t.paperSpeedLabel}:</span>
            {[25, 50, 100].map(sp => (
              <button
                key={sp}
                onClick={() => setPaperSpeed(sp)}
                className={`px-2 py-1 rounded-md font-bold transition ${paperSpeed === sp ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}
              >
                {sp}mm
              </button>
            ))}
          </div>

          {/* Slow-Motion Time Scale */}
          <div className="flex items-center gap-1 bg-amber-50 p-0.5 rounded-lg border border-amber-200 text-xs">
            <Gauge size={13} className="ml-1.5 text-amber-700" />
            <span className="text-[10px] font-bold text-amber-800 uppercase">{t.timeScale}:</span>
            {[1.0, 0.5, 0.25, 0.1].map(sc => (
              <button
                key={sc}
                onClick={() => setTimeScale(sc)}
                className={`px-2 py-1 rounded-md font-bold transition ${timeScale === sc ? 'bg-amber-500 text-white shadow-sm' : 'text-amber-900 hover:bg-amber-100'}`}
              >
                {sc}×
              </button>
            ))}
          </div>

          {/* Teaching Colors vs Clinical Ink Toggle */}
          <button
            onClick={() => setUseTeachingColors(v => !v)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${useTeachingColors ? 'bg-purple-50 text-purple-800 border-purple-300' : 'bg-slate-800 text-white border-slate-800'}`}
          >
            {useTeachingColors ? t.teachingColors : t.clinicalInk}
          </button>

          {/* Color Customizer Toggle */}
          <button
            onClick={() => setShowColorEditor(v => !v)}
            className={`p-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition ${showColorEditor ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}`}
            title={t.customizeColors}
          >
            <Palette size={15} />
          </button>

          {/* Play / Pause */}
          <button
            onClick={() => setIsPlaying(p => !p)}
            className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>

          {/* Induce Atrial Fibrillation */}
          <button
            onClick={triggerAfib}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition ${
              arrhythmiaActive === 'afib'
                ? 'bg-amber-600 text-white ring-2 ring-amber-300'
                : 'bg-amber-500 hover:bg-amber-600 text-white'
            }`}
          >
            <Zap size={14} />
            {t.induceAfib}
          </button>

          {/* Defibrillate / Clear to Asystole */}
          <button
            onClick={handleResetAsystole}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition ${
              arrhythmiaActive
                ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                : 'bg-slate-800 hover:bg-slate-900 text-white'
            }`}
          >
            <RotateCcw size={14} />
            {arrhythmiaActive ? t.defibrillate : t.clearReset}
          </button>
        </div>
      </div>

      {/* EXPANDABLE COLOR PALETTE CUSTOMIZER */}
      {showColorEditor && (
        <div className="bg-slate-900 text-white px-4 py-3 border-b border-slate-700 flex flex-wrap items-center gap-3 text-xs shrink-0">
          {[
            'sinus_normal', 'sinus_heart', 'ectopic_atrial', 'retrograde_atrial',
            'kent_preexcitation', 'aberrant_bbb', 'ventricular_ectopic', 'discordant_repol', 'afib_chaos'
          ].map(key => (
            <label key={key} className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700 cursor-pointer">
              <input
                type="color"
                value={colors[key]}
                onChange={(e) => setColors(prev => ({ ...prev, [key]: e.target.value }))}
                className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
              />
              <span className="font-medium text-slate-200">{t[`col_${key}`]}</span>
            </label>
          ))}
          <button
            onClick={() => setColors(DEFAULT_CONDUCTION_COLORS)}
            className="ml-auto px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold"
          >
            {t.resetColors}
          </button>
        </div>
      )}

      {/* MAIN WORKSPACE BODY */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-5">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">

          {/* LEFT / TOP: ECG MONITOR + EVENT LOG (8 cols) */}
          <div className="xl:col-span-8 space-y-4">
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
              <div className="bg-slate-900 text-green-400 px-4 py-2 flex flex-wrap justify-between items-center font-mono text-xs sm:text-sm gap-2">
                <span className="font-bold flex items-center gap-2">
                  {is12Lead ? t.twelveLead : t.leadII}
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {displayMode === 'sweep' ? t.sweepMode : t.scrollMode}
                  </span>
                </span>
                <span className={`font-bold ${arrhythmiaActive === 'afib' ? 'text-amber-400 animate-pulse' : arrhythmiaActive ? 'text-red-400 animate-pulse' : liveBpm === 0 ? 'text-amber-400' : 'text-green-400'}`}>
                  {arrhythmiaActive === 'afib' ? t.afibActive : arrhythmiaActive ? t.reentryActive : liveBpm === 0 ? `0 BPM (${t.asystole})` : `${liveBpm} BPM`}
                </span>
                <span>{paperSpeed}mm/s • {timeScale}×</span>
              </div>

              <div className={`grid ${is12Lead ? 'grid-cols-2 md:grid-cols-4 gap-3 bg-slate-100 p-3' : 'grid-cols-1'} bg-white`}>
                {is12Lead ? (
                  LEAD_GROUPS.map((group, colIdx) => (
                    <div key={colIdx} className="flex flex-col gap-2 relative">
                      {colIdx > 0 && <div className="hidden md:block absolute -left-1.5 top-0 bottom-0 w-px bg-slate-300" />}
                      {group.map(leadKey => (
                        <div key={leadKey} className="relative bg-white border border-slate-200 rounded h-[140px] overflow-hidden shadow-sm">
                          <div className="absolute top-1 left-2 text-xs font-bold text-slate-800 bg-white/90 px-1 rounded shadow-sm z-10">{leadKey}</div>
                          <canvas ref={el => { canvasRefs.current[leadKey] = el; }} width={DEFAULT_CANVAS_WIDTH} height={140} className="w-full h-full block" />
                        </div>
                      ))}
                    </div>
                  ))
                ) : (
                  <div className="relative bg-white h-[240px] overflow-hidden">
                    <canvas ref={el => { canvasRefs.current['II'] = el; }} width={DEFAULT_CANVAS_WIDTH} height={240} className="w-full h-full block" />
                  </div>
                )}
              </div>
            </div>

            {/* CONDUCTION DASHBOARD */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-4">
                <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                  <Sliders size={16} className="text-indigo-600" />
                  {t.epDashboard}
                </h3>
                <div className="flex flex-wrap gap-3 text-xs">
                  <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={epConfig.enforceRefractory}
                      onChange={(e) => updateConfig('enforceRefractory', e.target.checked)}
                      className="accent-indigo-600"
                    />
                    {t.enforceRefractory}
                  </label>
                  <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={epConfig.allowArrhythmia}
                      onChange={(e) => updateConfig('allowArrhythmia', e.target.checked)}
                      className="accent-rose-600"
                    />
                    {t.allowArrhythmia}
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {/* SA Node */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <label className="block font-bold text-slate-600 mb-1">{t.saExcitability}</label>
                  <select value={epConfig.saExcitability} onChange={e => updateConfig('saExcitability', e.target.value)} className="w-full p-1.5 rounded border border-slate-300 bg-white font-semibold">
                    <option value="normal">{t.optNormal}</option>
                    <option value="reduced">{t.optReduced}</option>
                    <option value="blocked">{t.optBlocked}</option>
                  </select>
                </div>

                {/* AV Node Antegrade */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <label className="block font-bold text-slate-600 mb-1">{t.avAntegrade}</label>
                  <select value={epConfig.avAntegrade} onChange={e => updateConfig('avAntegrade', e.target.value)} className="w-full p-1.5 rounded border border-slate-300 bg-white font-semibold">
                    <option value="normal">{t.optNormal}</option>
                    <option value="slow">{t.optSlow1st}</option>
                    <option value="wenckebach">{t.optWenckebach}</option>
                    <option value="mobitz2">{t.optMobitz2}</option>
                    <option value="complete">{t.optComplete3rd}</option>
                  </select>
                </div>

                {/* AV Retrograde */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <label className="block font-bold text-slate-600 mb-1">{t.avRetrograde}</label>
                  <select value={epConfig.avRetrograde} onChange={e => updateConfig('avRetrograde', e.target.value)} className="w-full p-1.5 rounded border border-slate-300 bg-white font-semibold">
                    <option value="blocked">{t.optBlocked}</option>
                    <option value="normal">{t.optNormal}</option>
                    <option value="slow">{t.optReduced}</option>
                  </select>
                </div>

                {/* Bundle of His */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <label className="block font-bold text-slate-600 mb-1">{t.hisConduct}</label>
                  <select value={epConfig.hisConduct} onChange={e => updateConfig('hisConduct', e.target.value)} className="w-full p-1.5 rounded border border-slate-300 bg-white font-semibold">
                    <option value="normal">{t.optNormal}</option>
                    <option value="slow">{t.optReduced}</option>
                    <option value="blocked">{t.optBlocked}</option>
                  </select>
                </div>

                {/* Right Bundle Branch */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <label className="block font-bold text-slate-600 mb-1">{t.rbbConduct}</label>
                  <select value={epConfig.rbbConduct} onChange={e => updateConfig('rbbConduct', e.target.value)} className="w-full p-1.5 rounded border border-slate-300 bg-white font-semibold">
                    <option value="intact">{t.optIntact}</option>
                    <option value="delayed">{t.optDelayed}</option>
                    <option value="blocked">{t.optBlocked}</option>
                  </select>
                </div>

                {/* Left Bundle Branch */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <label className="block font-bold text-slate-600 mb-1">{t.lbbConduct}</label>
                  <select value={epConfig.lbbConduct} onChange={e => updateConfig('lbbConduct', e.target.value)} className="w-full p-1.5 rounded border border-slate-300 bg-white font-semibold">
                    <option value="intact">{t.optIntact}</option>
                    <option value="delayed">{t.optDelayed}</option>
                    <option value="blocked">{t.optBlocked}</option>
                  </select>
                </div>

                {/* AV ERP Slider */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex justify-between font-bold text-slate-600 mb-1">
                    <span>{t.avErp}</span>
                    <span className="font-mono text-indigo-700">{epConfig.avErp} ms</span>
                  </div>
                  <input
                    type="range"
                    min={140}
                    max={450}
                    step={10}
                    value={epConfig.avErp}
                    onChange={e => updateConfig('avErp', Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                {/* Kent Bundle (WPW) Toggle + Sub-options */}
                <div className="sm:col-span-2 p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 font-extrabold text-emerald-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={epConfig.kentEnabled}
                      onChange={e => updateConfig('kentEnabled', e.target.checked)}
                      className="w-4 h-4 accent-emerald-600"
                    />
                    {t.kentBundle}
                  </label>
                  {epConfig.kentEnabled && (
                    <>
                      <select value={epConfig.kentSide} onChange={e => updateConfig('kentSide', e.target.value)} className="p-1.5 rounded border border-emerald-300 bg-white font-semibold text-emerald-900">
                        <option value="left">{t.optLeftA}</option>
                        <option value="right">{t.optRightB}</option>
                      </select>
                      <select value={epConfig.kentDir} onChange={e => updateConfig('kentDir', e.target.value)} className="p-1.5 rounded border border-emerald-300 bg-white font-semibold text-emerald-900">
                        <option value="bidirectional">{t.optBidir}</option>
                        <option value="antegrade">{t.optAnteOnly}</option>
                        <option value="retrograde">{t.optRetroOnly}</option>
                      </select>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: CLICKABLE HEART SCHEMATIC + LEGEND + LIVE LOG (4 cols) */}
          <div className="xl:col-span-4 space-y-4">
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
                  <Heart size={16} className="text-red-500" />
                  {t.createBeatMode}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  15 Zones
                </span>
              </div>

              <InteractiveEPHeart
                zoneColors={zoneColors}
                blockedZones={blockedZones}
                config={epConfig}
                is12Lead={is12Lead}
                hoveredZone={hoveredZone}
                setHoveredZone={setHoveredZone}
                onZoneClick={handleHeartZoneClick}
                arrhythmiaActive={arrhythmiaActive}
                t={t}
              />

              {/* Tissue State Legend */}
              <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-1.5 text-[11px] font-semibold text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#fda4af] border border-slate-400 inline-block" />
                  {t.tissueLegendReady}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: colors.sinus_heart }} />
                  {t.tissueLegendDepol}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#64748b] inline-block" />
                  {t.tissueLegendArp}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-gradient-to-r from-[#64748b] to-[#fda4af] inline-block" />
                  {t.tissueLegendRrp}
                </div>
              </div>
            </div>

            {/* Live Event Log */}
            <div className="bg-slate-900 text-slate-200 rounded-xl shadow-md border border-slate-800 p-4 font-mono">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 border-b border-slate-800 pb-1.5">
                {t.epLogTitle}
              </div>
              {eventLog.length === 0 ? (
                <div className="text-xs text-slate-500 py-2">{t.clickHint}</div>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {eventLog.map(item => (
                    <li
                      key={item.id}
                      className={`px-2 py-1 rounded border-l-2 ${
                        item.tone === 'error'
                          ? 'bg-red-950/60 border-red-500 text-red-300'
                          : item.tone === 'warn'
                          ? 'bg-amber-950/50 border-amber-500 text-amber-300'
                          : 'bg-slate-800/80 border-emerald-500 text-emerald-300'
                      }`}
                    >
                      {item.msg}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

// --- MAIN APP LAYOUT ---
export default function CardioLearn() {
  const [view, setView] = useState('learn');
  const [activeRhythm, setActiveRhythm] = useState('NSR');
  const [compareRhythmA, setCompareRhythmA] = useState('NSR');
  const [compareRhythmB, setCompareRhythmB] = useState('VFIB');
  const [quizState, setQuizState] = useState({ currentAnswer: null, score: 0, total: 0, targetRhythm: null, showResult: false, choices: [] });
  const [lang, setLang] = useState('en');
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [is12Lead, setIs12Lead] = useState(false);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const handler = (e) => { e.preventDefault(); setDeferredPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setDeferredPrompt(null);
  };

  const startQuizRound = () => {
    const keys = Object.keys(RHYTHMS);
    const randomKey = keys[Math.floor(Math.random() * keys.length)];
    const otherKeys = keys.filter(k => k !== randomKey);
    const shuffled = otherKeys.sort(() => 0.5 - Math.random());
    const distractors = shuffled.slice(0, 3);
    const choices = [randomKey, ...distractors].sort(() => 0.5 - Math.random());
    setQuizState(prev => ({ ...prev, currentAnswer: null, targetRhythm: randomKey, choices: choices, showResult: false }));
    setIsPaused(false);
  };

  const handleAnswer = (rhythmId) => {
    const isCorrect = rhythmId === quizState.targetRhythm;
    setQuizState(prev => ({ ...prev, currentAnswer: rhythmId, score: isCorrect ? prev.score + 1 : prev.score, total: prev.total + 1, showResult: true }));
  };

  useEffect(() => { if (view === 'quiz' && !quizState.targetRhythm) startQuizRound(); }, [view]);

  return (
    <div className="min-h-[100dvh] bg-slate-50 font-sans text-slate-900 flex flex-col md:flex-row pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-6 flex items-center gap-3 border-b border-slate-700">
          <Activity className="text-red-500 w-8 h-8" />
          <div>
            <h1 className="font-bold text-xl tracking-tight">{t.appTitle}</h1>
            <p className="text-xs text-slate-400">{t.edition}</p>
          </div>
        </div>

        {/* Universal 12-Lead Toggle */}
        <div className="px-4 py-4 border-b border-slate-700">
          <button
            onClick={() => setIs12Lead(!is12Lead)}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-bold transition-all shadow-sm ${is12Lead ? 'bg-indigo-600 text-white shadow-indigo-900/50' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            <div className="flex items-center gap-2">
              <Layers size={18} />
              <span>{is12Lead ? t.twelveLead : t.singleLead}</span>
            </div>
            <div className={`w-10 h-5 rounded-full p-0.5 transition-colors ${is12Lead ? 'bg-indigo-400' : 'bg-slate-600'}`}>
              <div className={`w-4 h-4 bg-white rounded-full transition-transform ${is12Lead ? 'translate-x-5' : 'translate-x-0'}`} />
            </div>
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button onClick={() => setView('learn')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${view === 'learn' ? 'bg-red-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}>
            <BookOpen size={20} /> <span>{t.studyMode}</span>
          </button>
          <button onClick={() => setView('simulator')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${view === 'simulator' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}>
            <Activity size={20} /> <span>{t.simulatorMode}</span>
          </button>
          <button onClick={() => setView('create')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${view === 'create' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800'}`}>
            <Zap size={20} /> <span>{t.createBeatMode}</span>
          </button>
          <button onClick={() => setView('quiz')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${view === 'quiz' ? 'bg-red-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}>
            <Brain size={20} /> <span>{t.quizMode}</span>
          </button>
          <button onClick={() => setView('compare')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${view === 'compare' ? 'bg-red-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}>
            <SplitSquareHorizontal size={20} /> <span>{t.compareMode}</span>
          </button>
          {deferredPrompt && (
            <button onClick={handleInstallClick} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors">
              <Download size={20} /> <span>{t.installApp || "Install App"}</span>
            </button>
          )}
        </nav>
        <div className="px-4 pb-4">
          <button onClick={() => setLang(l => l === 'en' ? 'ka' : 'en')} className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors text-sm">
            {lang === 'en' ? '🇺🇸 English' : '🇬🇪 ქართული'}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col h-[100dvh] overflow-hidden">

        {/* 1. STUDY MODE */}
        {view === 'learn' && (
          <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
            <div className="w-full md:w-64 bg-white border-r border-slate-200 overflow-y-auto shrink-0">
              <div className="p-4 bg-slate-100 border-b border-slate-200 font-semibold text-slate-600">{t.selectCondition}</div>
              {Object.values(RHYTHMS).map((r) => (
                <button key={r.id} onClick={() => setActiveRhythm(r.id)} className={`w-full text-left p-4 border-b border-slate-100 hover:bg-slate-50 transition-colors flex items-center justify-between ${activeRhythm === r.id ? 'bg-red-50 border-l-4 border-l-red-500' : ''}`}>
                  <span className="font-medium">{r[`name_${lang}`]}</span>
                  {activeRhythm === r.id && <ChevronRight size={16} className="text-red-500" />}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto bg-white pb-20 md:pb-0">
              <div className="sticky top-0 z-10 bg-white shadow-sm border-b border-slate-200">
                <div className="px-6 py-4 flex justify-between items-end">
                  <div className="flex items-center gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">{RHYTHMS[activeRhythm][`name_${lang}`]}</h2>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">{t.hr}: {RHYTHMS[activeRhythm].bpm} bpm</span>
                    </div>
                    <button onClick={() => setIsPaused(!isPaused)} className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 transition-colors text-slate-700">
                      {isPaused ? <Play size={24} fill="currentColor" /> : <Pause size={24} fill="currentColor" />}
                    </button>
                  </div>
                  <div className="text-xs text-slate-400 font-mono font-bold">{is12Lead ? t.twelveLead : t.leadII}</div>
                </div>
                <ECGGrid rhythmId={activeRhythm} isRunning={!isPaused} is12Lead={is12Lead} />
              </div>
              <div className="p-6 max-w-4xl mx-auto space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-500 uppercase mb-1">{t.regularity}</h3>
                    <p className="font-medium text-slate-900">{RHYTHMS[activeRhythm].regular ? t.regularVal : t.irregularVal}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-500 uppercase mb-1">{t.pWave}</h3>
                    <p className="font-medium text-slate-900">{RHYTHMS[activeRhythm].hasP ? t.presentVal : t.absentVal}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-500 uppercase mb-1">{t.qrsComplex}</h3>
                    <p className="font-medium text-slate-900">{RHYTHMS[activeRhythm].qrsWidth > 1.5 ? t.wideVal : t.narrowVal}</p>
                  </div>
                </div>
                <div className="space-y-6">
                  <section>
                    <h3 className="flex items-center gap-2 text-lg font-bold text-slate-800 mb-2"><Info size={20} className="text-blue-500" /> {t.pathophysiology}</h3>
                    <p className="text-slate-600 leading-relaxed">{RHYTHMS[activeRhythm][`desc_${lang}`]}</p>
                  </section>
                  <section className="bg-red-50 border border-red-100 rounded-xl p-6">
                    <h3 className="flex items-center gap-2 text-lg font-bold text-red-800 mb-2"><Stethoscope size={20} /> {t.clinicalManagement}</h3>
                    <p className="text-red-900 leading-relaxed">{RHYTHMS[activeRhythm][`mgmt_${lang}`]}</p>
                  </section>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. DYNAMIC SIMULATOR MODE */}
        {view === 'simulator' && (
          <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
            <div className="w-full md:w-64 bg-white border-r border-slate-200 overflow-y-auto shrink-0">
              <div className="p-4 bg-slate-100 border-b border-slate-200 font-semibold text-slate-600">{t.selectCondition}</div>
              {Object.values(RHYTHMS).map((r) => (
                <button key={r.id} onClick={() => setActiveRhythm(r.id)} className={`w-full text-left p-4 border-b border-slate-100 hover:bg-slate-50 transition-colors flex items-center justify-between ${activeRhythm === r.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''}`}>
                  <span className="font-medium">{r[`name_${lang}`]}</span>
                  {activeRhythm === r.id && <ChevronRight size={16} className="text-blue-500" />}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-hidden">
              <SimulatorView rhythmId={activeRhythm} t={t} lang={lang} is12Lead={is12Lead} />
            </div>
          </div>
        )}

        {/* 3. CREATE YOUR BEAT (EP LAB) */}
        {view === 'create' && (
          <div className="flex-1 overflow-hidden">
            <CreateYourBeatView t={t} lang={lang} is12Lead={is12Lead} />
          </div>
        )}

        {/* 4. QUIZ MODE */}
        {view === 'quiz' && (
          <div className="flex-1 bg-slate-50 flex flex-col items-center justify-start pt-8 overflow-y-auto pb-20 md:pb-0">
            <div className="w-full px-4 md:px-8 xl:px-12">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-3xl font-bold text-slate-800">{t.spotDiagnosis}</h2>
                  <p className="text-slate-500">{t.identifyRhythm}</p>
                </div>
                <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-slate-200">
                  <span className="text-sm font-medium text-slate-500 uppercase mr-2">{t.score}</span>
                  <span className="text-2xl font-bold text-red-600">{quizState.score}</span>
                  <span className="text-slate-400 text-xl">/{quizState.total}</span>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200 mb-8">
                <div className="bg-slate-900 text-green-400 px-4 py-2 flex justify-between items-center font-mono text-xs">
                  <div className="flex items-center gap-4">
                    <span className="font-bold">{is12Lead ? t.twelveLead : t.leadII}</span>
                    <span>{t.hr}: {quizState.targetRhythm ? RHYTHMS[quizState.targetRhythm].bpm : '---'}</span>
                    <button onClick={() => setIsPaused(!isPaused)} className="p-1 rounded hover:bg-slate-800 transition-colors text-green-400">
                      {isPaused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
                    </button>
                  </div>
                  <span>25mm/s</span>
                </div>
                {quizState.targetRhythm && <ECGGrid rhythmId={quizState.targetRhythm} isRunning={!quizState.showResult && !isPaused} is12Lead={is12Lead} />}
                <div className="bg-slate-100 px-4 py-2 text-xs text-center text-slate-500">{t.analyze}</div>
              </div>
              {!quizState.showResult ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {quizState.choices.map((rKey) => (
                    <button key={rKey} onClick={() => handleAnswer(rKey)} className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm hover:border-red-400 hover:shadow-md transition-all text-left font-medium text-slate-700">
                      {RHYTHMS[rKey][`name_${lang}`]}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 animate-fade-in">
                  <div className="flex items-center gap-4 mb-4">
                    {quizState.currentAnswer === quizState.targetRhythm
                      ? <div className="bg-green-100 p-3 rounded-full"><CheckCircle className="text-green-600 w-8 h-8" /></div>
                      : <div className="bg-red-100 p-3 rounded-full"><XCircle className="text-red-600 w-8 h-8" /></div>}
                    <div>
                      <h3 className={`text-xl font-bold ${quizState.currentAnswer === quizState.targetRhythm ? 'text-green-700' : 'text-red-700'}`}>
                        {quizState.currentAnswer === quizState.targetRhythm ? t.correct : t.incorrect}
                      </h3>
                      <p className="text-slate-600">{t.rhythmWas} <span className="font-bold">{RHYTHMS[quizState.targetRhythm][`name_${lang}`]}</span>.</p>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-lg mb-6 text-sm text-slate-700 border-l-4 border-slate-300">
                    <strong>{t.why}</strong> {RHYTHMS[quizState.targetRhythm][`desc_${lang}`]}
                  </div>
                  <button onClick={startQuizRound} className="w-full bg-slate-900 text-white py-3 rounded-lg font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-2">
                    <RefreshCw size={18} /> {t.nextCase}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. COMPARE MODE */}
        {view === 'compare' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50">
            <div className="p-6 w-full flex-1 overflow-y-auto pb-20">
              <div className="mb-6">
                <h2 className="text-3xl font-bold text-slate-800">{t.compareTitle}</h2>
                <p className="text-slate-500">{t.compareInstr}</p>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center px-1">
                    <span className="font-bold text-slate-700">{t.rhythmA}</span>
                    <select value={compareRhythmA} onChange={(e) => setCompareRhythmA(e.target.value)} className="px-3 py-1 rounded border border-slate-300 text-sm">
                      {Object.values(RHYTHMS).map(r => (<option key={r.id} value={r.id}>{r[`name_${lang}`]}</option>))}
                    </select>
                  </div>
                  <CompareCard rhythmId={compareRhythmA} t={t} lang={lang} is12Lead={is12Lead} />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center px-1">
                    <span className="font-bold text-slate-700">{t.rhythmB}</span>
                    <select value={compareRhythmB} onChange={(e) => setCompareRhythmB(e.target.value)} className="px-3 py-1 rounded border border-slate-300 text-sm">
                      {Object.values(RHYTHMS).map(r => (<option key={r.id} value={r.id}>{r[`name_${lang}`]}</option>))}
                    </select>
                  </div>
                  <CompareCard rhythmId={compareRhythmB} t={t} lang={lang} is12Lead={is12Lead} />
                </div>
                <div className="xl:col-span-2 mt-4">
                  <div className="flex justify-between items-center px-1 mb-2">
                    <span className="font-bold text-slate-500 uppercase tracking-wide text-sm">{t.baseline}</span>
                  </div>
                  <CompareCard rhythmId="NSR" t={t} lang={lang} is12Lead={is12Lead} />
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
