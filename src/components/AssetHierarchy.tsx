import React, { useState, useMemo, FormEvent, useEffect, useRef, useCallback } from 'react';
import { Unit, Substation, Panel, Feeder, FeederType, Relay, FeederDrawing, FeederProtection, StageProtection, FeederFuse, UserAccount, EngineeringNote, MarshallingBoxItem, AutoChangeoverCheckItem, IRTestRecord, FieldResistanceRecord, DAVRTestRecord, CO2PanelTestRecord, AcoCheckRecord, PendingJobRecord } from '../types';
import { addStoredNotification } from '../utils/storage';
import QRCode from 'qrcode';
import { IndianOilLogo } from './IndianOilLogo';
import {
  Factory,
  Zap,
  Cpu,
  Bookmark,
  Plus,
  Edit3,
  Trash2,
  ChevronRight,
  FolderOpen,
  Search,
  Sliders,
  Sparkles,
  RefreshCw,
  Gauge,
  HelpCircle,
  ArrowLeft,
  Home,
  FileSpreadsheet,
  Info,
  Wrench,
  FileText,
  FileImage,
  UploadCloud,
  Layers,
  Save,
  Check,
  Download,
  ChevronDown,
  ChevronUp,
  QrCode,
  Maximize,
  Share2,
  ShieldCheck,
  Settings,
  Repeat,
  CheckSquare,
  Calendar,
  XCircle,
  Activity,
  Globe,
  ExternalLink,
  Eye,
  Image,
  Tag
} from 'lucide-react';

import { generateFeederPDF } from '../utils/pdfGenerator';

const MARSHALLING_BOX_PROTECTION_OPTIONS = [
  'OTI Alarm',
  'HV WTI Alarm',
  'LV WTI Alarm',
  'Buchholz alarm',
  'MOG alarm',
  'MOG OLTC Alarm',
  'OTI Trip',
  'HV WTI Trip',
  'LV WTI Trip',
  'Buchholz trip',
  'OSR Trip',
  'PRV Trip',
  'REF CT',
  'SEF CT'
];

const DEFAULT_ACO_CHECK_ITEMS: { id: string; description: string }[] = [
  { id: 'fast_changeover', description: 'Fast changeover' },
  { id: 'slow_changeover', description: 'Slow changeover' },
  { id: 'blocking_master_op', description: 'Blocking of ACO on operation of master' },
  { id: 'blocking_uv_pt_mcb', description: 'Blocking of tripping of incomer on UV during tripping of PT MCB/fuse failure' },
  { id: 'blocking_reset_delay', description: 'Blocking of ACO after reset of master after a certain time delay' },
  { id: 'blocking_uv_other_bus_dead', description: 'blocking of tripping of incomer on UV during other bus dead condition' }
];

const getFeederTypeBadgeClass = (type: FeederType) => {
  switch (type) {
    case 'Incomer':
      return 'bg-orange-500/10 border-orange-500/20 text-orange-400';
    case 'Buscoupler':
      return 'bg-purple-500/10 border-purple-500/20 text-purple-400';
    case 'Outgoing Transformer Feeder':
      return 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400';
    case 'Motor Feeder':
      return 'bg-rose-500/10 border-rose-500/20 text-rose-450';
    case 'Outgoing Feeder':
      return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
    case 'Bus PT':
    case 'Line PT':
      return 'bg-amber-500/10 border-amber-500/20 text-amber-400';
    case 'Battery charger':
    case 'Heater Panel':
      return 'bg-red-500/10 border-red-500/20 text-red-500';
    case 'UPS':
      return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';
    case 'VFD Panel':
      return 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400';
    case 'Generator':
      return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';
    case 'Excitation Panel':
      return 'bg-teal-500/10 border-teal-500/20 text-teal-400';
    case 'ACDB':
      return 'bg-sky-500/10 border-sky-500/20 text-sky-400';
    case 'DCDB':
      return 'bg-fuchsia-500/10 border-fuchsia-500/20 text-fuchsia-400';
    default:
      return 'bg-slate-500/10 border-slate-500/20 text-slate-400';
  }
};

interface FeederQRCodeProps {
  text: string;
  size?: number;
  onCanvasGenerated?: (canvas: HTMLCanvasElement) => void;
}

function FeederQRCode({ text, size = 130, onCanvasGenerated }: FeederQRCodeProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    let isMounted = true;
    if (!canvasRef.current || !text) return;

    const render = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Safely resolve qrcode library instance for CJS/ESM interop
      const qrLib = (QRCode as any)?.toCanvas
        ? QRCode
        : (QRCode as any)?.default?.toCanvas
        ? (QRCode as any).default
        : QRCode;

      try {
        if (qrLib && typeof qrLib.toCanvas === 'function') {
          qrLib.toCanvas(
            canvas,
            text,
            {
              width: size,
              margin: 1,
              color: {
                dark: '#030712', // slate-950
                light: '#ffffff', // pure white
              },
            },
            (err: any) => {
              if (err) {
                console.error('QRCode.toCanvas error:', err);
              } else if (canvas && onCanvasGenerated && isMounted) {
                onCanvasGenerated(canvas);
              }
            }
          );
        } else if (qrLib && typeof qrLib.toDataURL === 'function') {
          const url = await qrLib.toDataURL(text, { width: size, margin: 1 });
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const img = new Image();
            img.onload = () => {
              if (!isMounted) return;
              ctx.clearRect(0, 0, size, size);
              ctx.drawImage(img, 0, 0, size, size);
              if (onCanvasGenerated) onCanvasGenerated(canvas);
            };
            img.src = url;
          }
        }
      } catch (e) {
        console.error('Error generating QR code:', e);
      }
    };

    render();

    return () => {
      isMounted = false;
    };
  }, [text, size, onCanvasGenerated]);

  return (
    <div className="bg-white p-2.5 rounded-2xl shadow-md border border-white/10 flex items-center justify-center shrink-0">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="rounded-lg pointer-events-none"
        style={{ width: size, height: size }}
      />
    </div>
  );
}

export const findFeederHierarchy = (units: Unit[], feederParam: string) => {
  if (!units || !feederParam) return null;
  // First seek by exact ID matching
  for (const unit of units) {
    for (const sub of unit.substations) {
      for (const panel of sub.panels) {
        const feeder = panel.feeders.find(f => f.id === feederParam);
        if (feeder) {
          return {
            unit,
            substation: sub,
            panel,
            feeder,
            unitId: unit.id,
            subId: sub.id,
            panelId: panel.id,
            feederId: feeder.id,
          };
        }
      }
    }
  }
  // Secondary seek by case-insensitive feederNo or matching name
  const cleanParam = feederParam.trim().toLowerCase();
  for (const unit of units) {
    for (const sub of unit.substations) {
      for (const panel of sub.panels) {
        const feeder = panel.feeders.find(
          f => f.feederNo.toLowerCase() === cleanParam || f.id.toLowerCase() === cleanParam
        );
        if (feeder) {
          return {
            unit,
            substation: sub,
            panel,
            feeder,
            unitId: unit.id,
            subId: sub.id,
            panelId: panel.id,
            feederId: feeder.id,
          };
        }
      }
    }
  }
  return null;
};

interface AssetHierarchyProps {
  units: Unit[];
  isEditor: boolean;
  onSaveUnits: (updatedUnits: Unit[]) => void;
  currentUser: UserAccount | null;
}

type PageView =
  | { type: 'home' }
  | { type: 'substations'; unitId: string }
  | { type: 'panels'; unitId: string; subId: string }
  | { type: 'feeders'; unitId: string; subId: string; panelId: string }
  | { type: 'feeder_detail'; unitId: string; subId: string; panelId: string; feederId: string };

const initialRelayProtectionState: FeederProtection = {
  ctRatio: '',
  phaseCtRatio: '',
  earthCtRatio: '',
  ptRatio: '',
  cbctAvailable: false,
  cbctCtRatio: '',
  cbctSetting: '',
  cbctTimeDelay: '',
  overcurrentStage1: { pickupCurrentAmps: '', curveType: 'DT', tms: '', timeDelay: '' },
  overcurrentStage2: { pickupCurrentAmps: '', curveType: 'DT', tms: '', timeDelay: '' },
  earthFaultStage1: { pickupCurrentAmps: '', curveType: 'DT', tms: '', timeDelay: '' },
  earthFaultStage2: { pickupCurrentAmps: '', curveType: 'DT', tms: '', timeDelay: '' },
  undervoltagePickup: '',
  undervoltageTimeDelay: '',
  undervoltagePtMcbBlocking: '' as 'Yes' | 'No' | '',
  intertripType: '',
  intertripTbDetail: '',
  intertripRelayName: '',
  processTripAvailable: '' as 'Yes' | 'No' | '',
  processTripType: '' as 'hard' | 'soft' | '',
  processTripTbDetail: '',
  processTripRelayName: '',
  digitalInputs: [],
  digitalOutputs: [],
  ledDetails: [],
  thermalPickup: '',
  thermalTimeConstant: '',
  thermalTimeDelay: '',
  negativeSequencePickup: '',
  negativeSequenceTimeDelay: '',
  stallPickup: '',
  stallTimeDelay: '',
  lockedRotorPickup: '',
  lockedRotorTimeDelay: '',
  stabilizingResistanceAvailable: false,
  stabilizingResistanceUsedFor: '',
  stabilizingResistanceRating: ''
};

export default function AssetHierarchy({ units, isEditor, onSaveUnits, currentUser }: AssetHierarchyProps) {
  // Navigation drill-down state
  const [view, setView] = useState<PageView>({ type: 'home' });

  // Feeder Details Tab state & rich content states
  const [activeFeederTab, setActiveFeederTab] = useState<'info' | 'auto_changeover' | 'marshalling_box' | 'relay' | 'notes' | 'pending' | 'drawing'>('info');
  const [notesState, setNotesState] = useState('');
  const [mbForm, setMbForm] = useState<{ protectionCtDetail: string; tbNo: string }>({
    protectionCtDetail: '',
    tbNo: ''
  });
  const [isCustomMbDetail, setIsCustomMbDetail] = useState(false);
  const [editingMbId, setEditingMbId] = useState<string | null>(null);
  const [noteForm, setNoteForm] = useState<{ id?: string; title: string; category: string; text: string; date: string; author: string }>({
    title: '',
    category: 'General',
    text: '',
    date: '',
    author: ''
  });
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [pendingJobState, setPendingJobState] = useState('');
  const [pendingJobForm, setPendingJobForm] = useState<{
    id?: string;
    jobTitle: string;
    targetDate: string;
    description: string;
    priority: 'Low' | 'Medium' | 'High' | 'Critical';
    status: 'Pending' | 'In Progress' | 'Completed';
    assignedTo: string;
  }>({
    jobTitle: '',
    targetDate: new Date().toISOString().split('T')[0],
    description: '',
    priority: 'Medium',
    status: 'Pending',
    assignedTo: ''
  });
  const [isAddingPendingJob, setIsAddingPendingJob] = useState(false);
  const [editingPendingJobId, setEditingPendingJobId] = useState<string | null>(null);
  const [pendingJobStatusFilter, setPendingJobStatusFilter] = useState<'All' | 'Pending' | 'In Progress' | 'Completed'>('All');
  const [sourceForm, setSourceForm] = useState({
    ups1Source: '',
    ups2Source: '',
    bypassSupplySource: '',
    bypassSupplyUps1Source: '',
    bypassSupplyUps2Source: '',
    chargerSourceType: '',
    charger1Source: '',
    charger2Source: '',
    charger1Source1: '',
    charger1Source2: '',
    charger2Source1: '',
    charger2Source2: '',
    batteryBankType: '',
    bypassSupplyType: '',
    batteryBank1CellCount: '',
    batteryBank1AhRating: '',
    batteryBank2CellCount: '',
    batteryBank2AhRating: '',
    lastCapacitorReplacementDate: '',
    lastFanReplacementDate: '',
    outputType: ''
  });
  const [relayForm, setRelayForm] = useState({ name: '', model: '', manufacturer: '', makeModel: '', settings: '' });
  const [isAddingRelay, setIsAddingRelay] = useState(false);
  const [editingRelayId, setEditingRelayId] = useState<string | null>(null);
  const [previewDrawing, setPreviewDrawing] = useState<FeederDrawing | null>(null);
  const [relayConfigTab, setRelayConfigTab] = useState<'protections' | 'ctpt' | 'cbct' | 'intertrip' | 'io' | 'wiring' | 'digital_inputs' | 'digital_outputs' | 'led_details'>('io');
  const [qrZoomUrl, setQrZoomUrl] = useState<string | null>(null);
  const [qrMode, setQrMode] = useState<'url' | 'text'>('url');
  const [publicBaseUrl, setPublicBaseUrl] = useState<string>(() => {
    return localStorage.getItem('substation_public_url') || '';
  });

  const isSandboxOrigin = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const host = window.location.hostname;
    return host.includes('run.app') || host.includes('ais-dev') || host.includes('ais-pre') || host.includes('localhost') || host === '127.0.0.1';
  }, []);
  const [isEditingMccProtection, setIsEditingMccProtection] = useState(false);
  const [mccForm, setMccForm] = useState({
    phaseCtRatio: '',
    earthCtRatio: '',
    ptRatio: '',
    sfuRating: '',
    fuseRating: '',
    controlSupplySource: '' as 'SFU' | 'Control transformer' | '',
    elrAvailable: '' as 'Yes' | 'No' | '',
    olrAvailable: '' as 'Yes' | 'No' | '',
    olrManufacturer: '',
    olrSetting: '',
    lcsStartTb: '',
    lcsStopTb: '',
    dcsStartTb: '',
    dcsStopTb: '',
    runFeedbackAvailable: '' as 'Yes' | 'No' | '',
    runFeedbackTb: ''
  });

  const [copiedLink, setCopiedLink] = useState(false);
  const printQrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Print compliance configuration data
  const [printTargetFeeder, setPrintTargetFeeder] = useState<{
    feeder: Feeder;
    unit: Unit;
    substation: Substation;
    panel: Panel;
  } | null>(null);

  // Advanced protection settings specifically per-relay
  const [relayProtectionForm, setRelayProtectionForm] = useState<FeederProtection>({ ...initialRelayProtectionState });
  const [expandedRelayIds, setExpandedRelayIds] = useState<Record<string, boolean>>({});

  // Advanced Protection form state for backwards-compatibility or default feeder protection
  const [protectionForm, setProtectionForm] = useState<FeederProtection>({
    ctRatio: '',
    phaseCtRatio: '',
    earthCtRatio: '',
    ptRatio: '',
    cbctAvailable: false,
    cbctCtRatio: '',
    cbctSetting: '',
    cbctTimeDelay: '',
    overcurrentStage1: { pickupCurrentAmps: '', curveType: 'DT', tms: '', timeDelay: '' },
    overcurrentStage2: { pickupCurrentAmps: '', curveType: 'DT', tms: '', timeDelay: '' },
    earthFaultStage1: { pickupCurrentAmps: '', curveType: 'DT', tms: '', timeDelay: '' },
    earthFaultStage2: { pickupCurrentAmps: '', curveType: 'DT', tms: '', timeDelay: '' },
    undervoltagePickup: '',
    undervoltageTimeDelay: '',
    undervoltagePtMcbBlocking: '',
    intertripType: '',
    intertripTbDetail: '',
    intertripRelayName: '',
    processTripAvailable: '',
    processTripType: '',
    processTripTbDetail: '',
    processTripRelayName: '',
    digitalInputs: [],
    digitalOutputs: [],
    ledDetails: [],
    thermalPickup: '',
    thermalTimeConstant: '',
    thermalTimeDelay: '',
    negativeSequencePickup: '',
    negativeSequenceTimeDelay: '',
    stallPickup: '',
    stallTimeDelay: '',
    lockedRotorPickup: '',
    lockedRotorTimeDelay: '',
    stabilizingResistanceAvailable: false,
    stabilizingResistanceUsedFor: '',
    stabilizingResistanceRating: ''
  });

  // Form states for Digital Inputs, Digital Outputs, and LED Details in Relay Workspace
  const [newDiChannel, setNewDiChannel] = useState('DI-1');
  const [newDiLabel, setNewDiLabel] = useState('');
  const [newDiTbNo, setNewDiTbNo] = useState('');

  const [newDoChannel, setNewDoChannel] = useState('DO-1');
  const [newDoLabel, setNewDoLabel] = useState('');
  const [newDoRelayType, setNewDoRelayType] = useState('Normally Open (NO)');
  const [newDoTbNo, setNewDoTbNo] = useState('');

  const [newLedNo, setNewLedNo] = useState('LED-1');
  const [newLedLabel, setNewLedLabel] = useState('');
  const [newLedColor, setNewLedColor] = useState('Red');
  const [newLedResetType, setNewLedResetType] = useState('Hand-Reset (Latching)');

  // Form states for Fuse Details
  const [newFuseDetail, setNewFuseDetail] = useState('');
  const [newFuseRating, setNewFuseRating] = useState('6A');
  const [newFuseUse, setNewFuseUse] = useState('');
  const [newFuseSfuMccbMcbRating, setNewFuseSfuMccbMcbRating] = useState('');
  const [newFuseFeedingSource, setNewFuseFeedingSource] = useState('');

  // Search & Filters (Global Home Search & Local Feeder Page Search)
  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const [feederSearchQuery, setFeederSearchQuery] = useState('');
  const [selectedFeederTypeFilter, setSelectedFeederTypeFilter] = useState<string>('All');

  // Form Modals / Slide-overs state
  const [modalType, setModalType] = useState<'create_unit' | 'edit_unit' | 'create_sub' | 'edit_sub' | 'create_panel' | 'edit_panel' | 'create_feeder' | 'edit_feeder' | null>(null);
  
  // Custom Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  
  // Storage for standard editing targets
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editingPanelId, setEditingPanelId] = useState<string | null>(null);
  const [editingFeederId, setEditingFeederId] = useState<string | null>(null);

  // Form variables
  const [unitForm, setUnitForm] = useState({ name: '', description: '' });
  const [subForm, setSubForm] = useState({ name: '', location: '' });
  const [panelForm, setPanelForm] = useState({
    name: '',
    description: '',
    controlSupplyType: '' as 'DC' | 'AC' | '',
    dualSourceProvided: false,
    diodeORingProvided: false,
    changeoverAvailable: false
  });
  const [feederForm, setFeederForm] = useState({
    feederNo: '',
    name: '',
    type: 'Incomer' as FeederType,
    voltageLevel: '11 kV',
    flc: '',
    kwRating: '',
    currentRating: '',
    ptMcbRating: '',
    remoteStart: '',
    remoteStop: '',
    remoteCloseStopTb: '',
    lcsStartStopTb: '',
    dcsStartStopTb: '',
    lcsStartTb: '',
    lcsStopTb: '',
    dcsStartTb: '',
    dcsStopTb: '',
    runFeedbackDcsTb: '',
    tripFeedbackDcsTb: '',
    fieldAmmeterTb: '',
    sfuMccbMcbRating: '',
    fuseRating: '',
    feedingUps: '',
    feedingBatteryCharger: '',
    kvaRating: '',
    manufacturerDetail: '',
    installedYear: '',
    outputType: '' as 'Common output' | 'Single output' | 'Double output' | '',
    batteryBankType: '' as 'Single battery bank' | 'Dual battery bank' | 'Double battery bank' | '',
    bypassSupplyType: '' as 'Single Bypass supply' | 'Dual Bypass supply' | '',
    ups1Source: '',
    ups2Source: '',
    bypassSupplySource: '',
    bypassSupplyUps1Source: '',
    bypassSupplyUps2Source: '',
    batteryBank1CellCount: '',
    batteryBank1AhRating: '',
    batteryBank2CellCount: '',
    batteryBank2AhRating: '',
    lastCapacitorReplacementDate: '',
    lastFanReplacementDate: '',
    chargerSourceType: '' as 'Single Source' | 'Double Source' | '',
    charger1Source: '',
    charger2Source: '',
    charger1Source1: '',
    charger1Source2: '',
    charger2Source1: '',
    charger2Source2: '',
    sfuRating: '',
    olrAvailable: '' as 'Yes' | 'No' | '',
    olrManufacturer: '',
    olrSetting: '',
    elrAvailable: '' as 'Yes' | 'No' | '',
    controlSupplySource: '' as 'SFU' | 'Control transformer' | '',
    runFeedbackAvailable: '' as 'Yes' | 'No' | '',
    runFeedbackTb: '',
    vfdMake: '',
    vfdInstrumentReferenceTb: '',
    vfdBypassAvailable: '' as 'Yes' | 'No' | '',
    vfdBypassType: '' as 'DOL' | 'Breaker' | '',
    linePtAvailable: '' as 'Yes' | 'No' | '',
    ptPrimaryType: '' as 'MCB' | 'Fuse' | '',
    ptPrimaryMcbRating: '',
    ptSecondaryType: '' as 'MCB' | 'Fuse' | '',
    ptSecondaryMcbRating: '',
    ptMcbBlockingAvailable: '' as 'Yes' | 'No' | '',
    ptFuseFailureRelayAvailable: '' as 'Yes' | 'No' | '',
    acoHealthyIndication: '' as 'Yes' | 'No' | '',
    busCouplerSwitchAvailable: '' as 'Yes' | 'No' | '',
    // Heater Panel fields
    heaterInstrumentTb: '',
    heaterDcsStartTb: '',
    heaterDcsStopTb: '',
    heaterRunFeedbackTb: '',
    heaterManufacturer: '',
    heaterKwRating: '',
    // Excitation Panel fields
    excitationManufacturer: '',
    excitationInputPhase: '' as '3 phase supply' | 'single phase supply' | '',
    excitationInputSource: '' as 'PMG' | 'MCC feeder' | 'UPS feeder' | '',
    excitationMccChangeover: '' as 'Yes' | 'No' | '',
    excitationMccSource1: '',
    excitationMccSource2: '',
    excitationUpsDetail: '',
    excitationAcdbFeederDetail: '',
    excitationInputTb: '',
    excitationOutputTb: '',
    excitationDiodeFailureRelay: '' as 'Yes' | 'No' | '',
    marshallingBoxAvailable: '' as 'Yes' | 'No' | '',
    additionalSettings: '',
    // Generator fields
    generatorMwRating: '',
    generatorVoltageRating: '',
    generatorRpm: '',
    generatorMake: ''
  });

  // Helper to save feeder directly to state and database
  const saveFeederDirectly = (updatedFeeder: Feeder, actionMessage?: string) => {
    if (!activeUnitId || !activeSubId || !activePanelId) return;
    const updated = units.map(u => {
      if (u.id !== activeUnitId) return u;
      return {
        ...u,
        substations: u.substations.map(s => {
          if (s.id !== activeSubId) return s;
          return {
            ...s,
            panels: s.panels.map(p => {
              if (p.id !== activePanelId) return p;
              return {
                ...p,
                feeders: p.feeders.map(f => f.id === updatedFeeder.id ? updatedFeeder : f)
              };
            })
          };
        })
      };
    });
    onSaveUnits(updated);
    if (actionMessage) {
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'edit',
        actionMessage
      );
    }
  };

  // Quick Test Record Entry states
  const [irTestForm, setIrTestForm] = useState<{
    testType: 'Stator IR' | 'Exciter IR' | 'Rotor IR' | 'General IR';
    value: string;
    testDate: string;
    testedBy: string;
    remarks: string;
  }>({
    testType: 'Stator IR',
    value: '',
    testDate: new Date().toISOString().split('T')[0],
    testedBy: '',
    remarks: ''
  });

  const [fieldResForm, setFieldResForm] = useState<{
    value: string;
    temperature: string;
    testDate: string;
    testedBy: string;
    remarks: string;
  }>({
    value: '',
    temperature: '',
    testDate: new Date().toISOString().split('T')[0],
    testedBy: '',
    remarks: ''
  });

  const [davrTestForm, setDavrTestForm] = useState<{
    testType: 'DAVR Step Test' | 'DAVR PM & Testing' | 'Routine Test';
    testDate: string;
    testedBy: string;
    status: string;
    remarks: string;
  }>({
    testType: 'DAVR Step Test',
    testDate: new Date().toISOString().split('T')[0],
    testedBy: '',
    status: 'Satisfactory',
    remarks: ''
  });

  const [co2TestForm, setCo2TestForm] = useState<{
    testDate: string;
    testedBy: string;
    status: string;
    pressureCheck: string;
    remarks: string;
  }>({
    testDate: new Date().toISOString().split('T')[0],
    testedBy: '',
    status: 'Healthy',
    pressureCheck: '',
    remarks: ''
  });

  const [acoCheckForm, setAcoCheckForm] = useState<{
    checkDate: string;
    testedBy: string;
    result: 'Pass' | 'Fail' | 'Satisfactory' | 'Requires Maintenance';
    observations: string;
  }>({
    checkDate: new Date().toISOString().split('T')[0],
    testedBy: '',
    result: 'Pass',
    observations: ''
  });

  const handleAddIrTestRecord = (feeder: Feeder) => {
    if (!irTestForm.value?.trim()) return;
    const newRecord: IRTestRecord = {
      id: `ir-${Date.now()}`,
      testType: irTestForm.testType || 'Stator IR',
      value: irTestForm.value.trim(),
      testDate: irTestForm.testDate || new Date().toISOString().split('T')[0],
      testedBy: irTestForm.testedBy?.trim() || currentUser?.username || 'Engineer',
      remarks: irTestForm.remarks?.trim()
    };
    const updatedFeeder: Feeder = {
      ...feeder,
      irTestRecords: [newRecord, ...(feeder.irTestRecords || [])],
      ...(newRecord.testType === 'Stator IR' ? { lastStatorIrValue: newRecord.value, lastStatorIrDate: newRecord.testDate } : {}),
      ...(newRecord.testType === 'Exciter IR' ? { lastExciterIrValue: newRecord.value, lastExciterIrDate: newRecord.testDate } : {})
    };
    saveFeederDirectly(updatedFeeder, `Added ${newRecord.testType} test record (${newRecord.value})`);
    setIrTestForm({
      testType: irTestForm.testType,
      value: '',
      testDate: new Date().toISOString().split('T')[0],
      testedBy: '',
      remarks: ''
    });
  };

  const handleDeleteIrTestRecord = (feeder: Feeder, recordId: string) => {
    const updatedFeeder: Feeder = {
      ...feeder,
      irTestRecords: (feeder.irTestRecords || []).filter(r => r.id !== recordId)
    };
    saveFeederDirectly(updatedFeeder, `Deleted IR test record`);
  };

  const handleAddFieldResRecord = (feeder: Feeder) => {
    if (!fieldResForm.value?.trim()) return;
    const newRecord: FieldResistanceRecord = {
      id: `fr-${Date.now()}`,
      value: fieldResForm.value.trim(),
      temperature: fieldResForm.temperature?.trim(),
      testDate: fieldResForm.testDate || new Date().toISOString().split('T')[0],
      testedBy: fieldResForm.testedBy?.trim() || currentUser?.username || 'Engineer',
      remarks: fieldResForm.remarks?.trim()
    };
    const updatedFeeder: Feeder = {
      ...feeder,
      fieldResistanceRecords: [newRecord, ...(feeder.fieldResistanceRecords || [])],
      lastFieldResistanceValue: newRecord.value,
      lastFieldResistanceDate: newRecord.testDate
    };
    saveFeederDirectly(updatedFeeder, `Added Field Resistance test record (${newRecord.value})`);
    setFieldResForm({
      value: '',
      temperature: '',
      testDate: new Date().toISOString().split('T')[0],
      testedBy: '',
      remarks: ''
    });
  };

  const handleDeleteFieldResRecord = (feeder: Feeder, recordId: string) => {
    const updatedFeeder: Feeder = {
      ...feeder,
      fieldResistanceRecords: (feeder.fieldResistanceRecords || []).filter(r => r.id !== recordId)
    };
    saveFeederDirectly(updatedFeeder, `Deleted Field Resistance record`);
  };

  const handleAddDavrTestRecord = (feeder: Feeder) => {
    if (!davrTestForm.testDate) return;
    const newRecord: DAVRTestRecord = {
      id: `davr-${Date.now()}`,
      testType: davrTestForm.testType || 'DAVR Step Test',
      testDate: davrTestForm.testDate,
      testedBy: davrTestForm.testedBy?.trim() || currentUser?.username || 'Engineer',
      status: davrTestForm.status || 'Satisfactory',
      remarks: davrTestForm.remarks?.trim()
    };
    const updatedFeeder: Feeder = {
      ...feeder,
      davrTestRecords: [newRecord, ...(feeder.davrTestRecords || [])],
      ...(newRecord.testType === 'DAVR Step Test' ? { lastDavrStepTestDate: newRecord.testDate } : { lastDavrPmTestingDate: newRecord.testDate })
    };
    saveFeederDirectly(updatedFeeder, `Added ${newRecord.testType} record for ${newRecord.testDate}`);
    setDavrTestForm({
      testType: davrTestForm.testType,
      testDate: new Date().toISOString().split('T')[0],
      testedBy: '',
      status: 'Satisfactory',
      remarks: ''
    });
  };

  const handleDeleteDavrTestRecord = (feeder: Feeder, recordId: string) => {
    const updatedFeeder: Feeder = {
      ...feeder,
      davrTestRecords: (feeder.davrTestRecords || []).filter(r => r.id !== recordId)
    };
    saveFeederDirectly(updatedFeeder, `Deleted DAVR test record`);
  };

  const handleAddCo2TestRecord = (feeder: Feeder) => {
    if (!co2TestForm.testDate) return;
    const newRecord: CO2PanelTestRecord = {
      id: `co2-${Date.now()}`,
      testDate: co2TestForm.testDate,
      testedBy: co2TestForm.testedBy?.trim() || currentUser?.username || 'Engineer',
      status: co2TestForm.status || 'Healthy',
      pressureCheck: co2TestForm.pressureCheck?.trim(),
      remarks: co2TestForm.remarks?.trim()
    };
    const updatedFeeder: Feeder = {
      ...feeder,
      co2PanelTestRecords: [newRecord, ...(feeder.co2PanelTestRecords || [])],
      lastCo2PanelPmTestingDate: newRecord.testDate
    };
    saveFeederDirectly(updatedFeeder, `Added CO2 Panel PM record for ${newRecord.testDate}`);
    setCo2TestForm({
      testDate: new Date().toISOString().split('T')[0],
      testedBy: '',
      status: 'Healthy',
      pressureCheck: '',
      remarks: ''
    });
  };

  const handleDeleteCo2TestRecord = (feeder: Feeder, recordId: string) => {
    const updatedFeeder: Feeder = {
      ...feeder,
      co2PanelTestRecords: (feeder.co2PanelTestRecords || []).filter(r => r.id !== recordId)
    };
    saveFeederDirectly(updatedFeeder, `Deleted CO2 Panel test record`);
  };

  const handleAddAcoCheckRecord = (feeder: Feeder) => {
    if (!acoCheckForm.checkDate) return;
    const newRecord: AcoCheckRecord = {
      id: `aco-${Date.now()}`,
      checkDate: acoCheckForm.checkDate,
      testedBy: acoCheckForm.testedBy?.trim() || currentUser?.username || 'Engineer',
      result: acoCheckForm.result || 'Pass',
      observations: acoCheckForm.observations?.trim()
    };
    const updatedFeeder: Feeder = {
      ...feeder,
      acoCheckRecords: [newRecord, ...(feeder.acoCheckRecords || [])],
      lastAcoCheckDate: newRecord.checkDate
    };
    saveFeederDirectly(updatedFeeder, `Added ACO Check record for ${newRecord.checkDate}`);
    setAcoCheckForm({
      checkDate: new Date().toISOString().split('T')[0],
      testedBy: '',
      result: 'Pass',
      observations: ''
    });
  };

  const handleDeleteAcoCheckRecord = (feeder: Feeder, recordId: string) => {
    const updatedFeeder: Feeder = {
      ...feeder,
      acoCheckRecords: (feeder.acoCheckRecords || []).filter(r => r.id !== recordId)
    };
    saveFeederDirectly(updatedFeeder, `Deleted ACO check record`);
  };

  const handleDownloadQR = () => {
    if (!printQrCanvasRef.current || !activeFeeder) return;
    const dataUrl = printQrCanvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `QR_${activeFeeder.feederNo}.png`;
    link.click();
  };

  const handlePrintQR = () => {
    if (!activeFeeder || !activeUnit || !activeSubstation || !activePanel) return;
    setPrintTargetFeeder({
      feeder: activeFeeder,
      unit: activeUnit,
      substation: activeSubstation,
      panel: activePanel,
    });
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(feederUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Handle QR scanning deep-linking route activation (managed in App.tsx)
  useEffect(() => {
    // Handled at top-level App.tsx for direct PDF Specification download portal
  }, [units]);

  // Keep view aligned and safe in case objects are deleted or updated
  useEffect(() => {
    if (!units || units.length === 0) return;
    
    if (view.type === 'substations') {
      const exists = units.some(u => u.id === view.unitId);
      if (!exists) setView({ type: 'home' });
    } else if (view.type === 'panels') {
      const unit = units.find(u => u.id === view.unitId);
      const subExists = unit?.substations?.some(s => s.id === view.subId);
      if (!subExists) setView({ type: 'home' });
    } else if (view.type === 'feeders') {
      const unit = units.find(u => u.id === view.unitId);
      const sub = unit?.substations?.find(s => s.id === view.subId);
      const panelExists = sub?.panels?.some(p => p.id === view.panelId);
      if (!panelExists) setView({ type: 'home' });
    } else if (view.type === 'feeder_detail') {
      const unit = units.find(u => u.id === view.unitId);
      const sub = unit?.substations?.find(s => s.id === view.subId);
      const panel = sub?.panels?.find(p => p.id === view.panelId);
      const feederExists = panel?.feeders?.some(f => f.id === view.feederId);
      if (!feederExists) setView({ type: 'home' });
    }
  }, [units, view]);

  // Derived Active Items based on view
  const activeUnitId = view.type !== 'home' ? view.unitId : null;
  const activeSubId = (view.type === 'panels' || view.type === 'feeders' || view.type === 'feeder_detail') ? view.subId : null;
  const activePanelId = (view.type === 'feeders' || view.type === 'feeder_detail') ? view.panelId : null;
  const activeFeederId = view.type === 'feeder_detail' ? view.feederId : null;

  const activeUnit = useMemo(() => units.find(u => u.id === activeUnitId) || null, [units, activeUnitId]);
  const activeSubstation = useMemo(() => activeUnit?.substations.find(s => s.id === activeSubId) || null, [activeUnit, activeSubId]);
  const activePanel = useMemo(() => activeSubstation?.panels.find(p => p.id === activePanelId) || null, [activeSubstation, activePanelId]);
  const activeFeeder = useMemo(() => activePanel?.feeders.find(f => f.id === activeFeederId) || null, [activePanel, activeFeederId]);

  const getPublicBaseOrigin = useCallback(() => {
    let base = publicBaseUrl.trim();
    if (!base && typeof window !== 'undefined') {
      base = window.location.origin;
    }
    return base.replace(/\/+$/, '');
  }, [publicBaseUrl]);

  const feederUrl = useMemo(() => {
    if (!activeFeeder) return '';
    const base = getPublicBaseOrigin();
    return base + "/?feeder=" + encodeURIComponent(activeFeeder.id);
  }, [activeFeeder, getPublicBaseOrigin]);

  const feederTextContent = useMemo(() => {
    if (!activeFeeder) return '';
    return [
      `IOCL SUBSTATION ASSET TAG: ${activeFeeder.feederNo}`,
      `Feeder: ${activeFeeder.name}`,
      `Unit: ${activeUnit?.name || ''}`,
      `Substation: ${activeSubstation?.name || ''}`,
      `Panel: ${activePanel?.name || ''}`,
      `Voltage: ${activeFeeder.voltageLevel || ''}`,
      `Type: ${activeFeeder.type || ''}`,
      `Relay: ${activeFeeder.protectionRelay?.make || ''} ${activeFeeder.protectionRelay?.model || ''}`
    ].filter(Boolean).join('\n');
  }, [activeFeeder, activeUnit, activeSubstation, activePanel]);

  const feederType = activeFeeder?.type;
  const isMotor = feederType === 'Motor Feeder';
  const isIncomer = feederType === 'Incomer';
  const isOutgoingOrBuscoupler = feederType === 'Buscoupler' || feederType === 'Outgoing Feeder' || feederType === 'Outgoing Transformer Feeder';

  // Sync textbox states when active feeder changes
  useEffect(() => {
    if (activeFeeder) {
      setNotesState(activeFeeder.notes || '');
      setNoteForm({
        title: '',
        category: 'General',
        text: '',
        date: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
        author: currentUser?.username || 'Field Engineer'
      });
      setIsAddingNote(false);
      setEditingNoteId(null);
      setPendingJobState(activeFeeder.pendingJob || '');
      setPendingJobForm({
        jobTitle: '',
        targetDate: new Date().toISOString().split('T')[0],
        description: '',
        priority: 'Medium',
        status: 'Pending',
        assignedTo: currentUser?.username || 'Maintenance Engineer'
      });
      setIsAddingPendingJob(false);
      setEditingPendingJobId(null);
      setPendingJobStatusFilter('All');
      
      const ps = activeFeeder.protectionSettings || {};
      setProtectionForm({
        ctRatio: ps.ctRatio || '',
        phaseCtRatio: ps.phaseCtRatio || '',
        earthCtRatio: ps.earthCtRatio || '',
        ptRatio: ps.ptRatio || '',
        cbctAvailable: !!ps.cbctAvailable,
        cbctCtRatio: ps.cbctCtRatio || '',
        cbctSetting: ps.cbctSetting || '',
        cbctTimeDelay: ps.cbctTimeDelay || '',
        overcurrentStage1: {
          pickupCurrentAmps: ps.overcurrentStage1?.pickupCurrentAmps || '',
          curveType: ps.overcurrentStage1?.curveType || 'DT',
          tms: ps.overcurrentStage1?.tms || '',
          timeDelay: ps.overcurrentStage1?.timeDelay || ''
        },
        overcurrentStage2: {
          pickupCurrentAmps: ps.overcurrentStage2?.pickupCurrentAmps || '',
          curveType: ps.overcurrentStage2?.curveType || 'DT',
          tms: ps.overcurrentStage2?.tms || '',
          timeDelay: ps.overcurrentStage2?.timeDelay || ''
        },
        earthFaultStage1: {
          pickupCurrentAmps: ps.earthFaultStage1?.pickupCurrentAmps || '',
          curveType: ps.earthFaultStage1?.curveType || 'DT',
          tms: ps.earthFaultStage1?.tms || '',
          timeDelay: ps.earthFaultStage1?.timeDelay || ''
        },
        earthFaultStage2: {
          pickupCurrentAmps: ps.earthFaultStage2?.pickupCurrentAmps || '',
          curveType: ps.earthFaultStage2?.curveType || 'DT',
          tms: ps.earthFaultStage2?.tms || '',
          timeDelay: ps.earthFaultStage2?.timeDelay || ''
        },
        undervoltagePickup: ps.undervoltagePickup || '',
        undervoltageTimeDelay: ps.undervoltageTimeDelay || '',
        undervoltagePtMcbBlocking: ps.undervoltagePtMcbBlocking || '',
        thermalPickup: ps.thermalPickup || '',
        thermalTimeConstant: ps.thermalTimeConstant || '',
        thermalTimeDelay: ps.thermalTimeDelay || '',
        negativeSequencePickup: ps.negativeSequencePickup || '',
        negativeSequenceTimeDelay: ps.negativeSequenceTimeDelay || '',
        stallPickup: ps.stallPickup || '',
        stallTimeDelay: ps.stallTimeDelay || '',
        lockedRotorPickup: ps.lockedRotorPickup || '',
        lockedRotorTimeDelay: ps.lockedRotorTimeDelay || ''
      });

      setSourceForm({
        ups1Source: activeFeeder.ups1Source || '',
        ups2Source: activeFeeder.ups2Source || '',
        bypassSupplySource: activeFeeder.bypassSupplySource || '',
        bypassSupplyUps1Source: activeFeeder.bypassSupplyUps1Source || '',
        bypassSupplyUps2Source: activeFeeder.bypassSupplyUps2Source || '',
        chargerSourceType: activeFeeder.chargerSourceType || '',
        charger1Source: activeFeeder.charger1Source || '',
        charger2Source: activeFeeder.charger2Source || '',
        charger1Source1: activeFeeder.charger1Source1 || '',
        charger1Source2: activeFeeder.charger1Source2 || '',
        charger2Source1: activeFeeder.charger2Source1 || '',
        charger2Source2: activeFeeder.charger2Source2 || '',
        batteryBankType: activeFeeder.batteryBankType || '',
        bypassSupplyType: activeFeeder.bypassSupplyType || '',
        batteryBank1CellCount: activeFeeder.batteryBank1CellCount || '',
        batteryBank1AhRating: activeFeeder.batteryBank1AhRating || '',
        batteryBank2CellCount: activeFeeder.batteryBank2CellCount || '',
        batteryBank2AhRating: activeFeeder.batteryBank2AhRating || '',
        lastCapacitorReplacementDate: activeFeeder.lastCapacitorReplacementDate || '',
        lastFanReplacementDate: activeFeeder.lastFanReplacementDate || '',
        outputType: activeFeeder.outputType || ''
      });

      setMccForm({
        phaseCtRatio: ps.phaseCtRatio || '',
        earthCtRatio: ps.earthCtRatio || '',
        ptRatio: ps.ptRatio || '',
        sfuRating: activeFeeder.sfuRating || '',
        fuseRating: activeFeeder.fuseRating || '',
        controlSupplySource: activeFeeder.controlSupplySource || '',
        elrAvailable: activeFeeder.elrAvailable || '',
        olrAvailable: activeFeeder.olrAvailable || '',
        olrManufacturer: activeFeeder.olrManufacturer || '',
        olrSetting: activeFeeder.olrSetting || '',
        lcsStartTb: activeFeeder.lcsStartTb || '',
        lcsStopTb: activeFeeder.lcsStopTb || '',
        dcsStartTb: activeFeeder.dcsStartTb || '',
        dcsStopTb: activeFeeder.dcsStopTb || '',
        runFeedbackAvailable: activeFeeder.runFeedbackAvailable || '',
        runFeedbackTb: activeFeeder.runFeedbackTb || ''
      });
      setIsEditingMccProtection(false);
    }
  }, [activeFeederId, activeFeeder]);

  // Open creation forms
  const openCreateUnit = () => {
    if (!isEditor) return;
    setUnitForm({ name: '', description: '' });
    setModalType('create_unit');
  };

  const openEditUnit = (unit: Unit) => {
    if (!isEditor) return;
    setEditingUnitId(unit.id);
    setUnitForm({ name: unit.name || '', description: unit.description || '' });
    setModalType('edit_unit');
  };

  const openCreateSub = () => {
    if (!isEditor || !activeUnitId) return;
    setSubForm({ name: '', location: '' });
    setModalType('create_sub');
  };

  const openEditSub = (sub: Substation) => {
    if (!isEditor) return;
    setEditingSubId(sub.id);
    setSubForm({ name: sub.name || '', location: sub.location || '' });
    setModalType('edit_sub');
  };

  const openCreatePanel = () => {
    if (!isEditor || !activeSubId) return;
    setPanelForm({
      name: '',
      description: '',
      controlSupplyType: '',
      dualSourceProvided: false,
      diodeORingProvided: false,
      changeoverAvailable: false
    });
    setModalType('create_panel');
  };

  const openEditPanel = (panel: Panel) => {
    if (!isEditor) return;
    setEditingPanelId(panel.id);
    setPanelForm({
      name: panel.name || '',
      description: panel.description || '',
      controlSupplyType: panel.controlSupplyType || '',
      dualSourceProvided: !!panel.dualSourceProvided,
      diodeORingProvided: !!panel.diodeORingProvided,
      changeoverAvailable: !!panel.changeoverAvailable
    });
    setModalType('edit_panel');
  };

  const openCreateFeeder = () => {
    if (!isEditor || !activePanelId) return;
    setFeederForm({
      feederNo: '',
      name: '',
      type: 'Incomer',
      voltageLevel: '11 kV',
      flc: '',
      kwRating: '',
      currentRating: '',
      ptMcbRating: '',
      remoteStart: '',
      remoteStop: '',
      remoteCloseStopTb: '',
      lcsStartStopTb: '',
      dcsStartStopTb: '',
      lcsStartTb: '',
      lcsStopTb: '',
      dcsStartTb: '',
      dcsStopTb: '',
      runFeedbackDcsTb: '',
      tripFeedbackDcsTb: '',
      fieldAmmeterTb: '',
      sfuMccbMcbRating: '',
      fuseRating: '',
      feedingUps: '',
      feedingBatteryCharger: '',
      kvaRating: '',
      manufacturerDetail: '',
      installedYear: '',
      outputType: '',
      batteryBankType: '',
      bypassSupplyType: '',
      ups1Source: '',
      ups2Source: '',
      bypassSupplySource: '',
      bypassSupplyUps1Source: '',
      bypassSupplyUps2Source: '',
      batteryBank1CellCount: '',
      batteryBank1AhRating: '',
      batteryBank2CellCount: '',
      batteryBank2AhRating: '',
      lastCapacitorReplacementDate: '',
      lastFanReplacementDate: '',
      chargerSourceType: '',
      charger1Source: '',
      charger2Source: '',
      charger1Source1: '',
      charger1Source2: '',
      charger2Source1: '',
      charger2Source2: '',
      sfuRating: '',
      olrAvailable: '',
      olrManufacturer: '',
      olrSetting: '',
      elrAvailable: '',
      controlSupplySource: '',
      runFeedbackAvailable: '',
      runFeedbackTb: '',
      vfdMake: '',
      vfdInstrumentReferenceTb: '',
      vfdBypassAvailable: '',
      vfdBypassType: '',
      processTripAvailable: '',
      processTripTbDetail: '',
      linePtAvailable: '',
      ptPrimaryType: '',
      ptPrimaryMcbRating: '',
      ptSecondaryType: '',
      ptSecondaryMcbRating: '',
      ptMcbBlockingAvailable: '',
      ptFuseFailureRelayAvailable: '',
      acoHealthyIndication: '',
      busCouplerSwitchAvailable: '',
      // Heater Panel fields
      heaterInstrumentTb: '',
      heaterDcsStartTb: '',
      heaterDcsStopTb: '',
      heaterRunFeedbackTb: '',
      heaterManufacturer: '',
      heaterKwRating: '',
      // Excitation Panel fields
      excitationManufacturer: '',
      excitationInputPhase: '',
      excitationInputSource: '',
      excitationMccChangeover: '',
      excitationMccSource1: '',
      excitationMccSource2: '',
      excitationUpsDetail: '',
      excitationAcdbFeederDetail: '',
      excitationInputTb: '',
      excitationOutputTb: '',
      excitationDiodeFailureRelay: '',
      additionalSettings: ''
    });
    setModalType('create_feeder');
  };

  const openEditFeeder = (feeder: Feeder) => {
    if (!isEditor) return;
    setEditingFeederId(feeder.id);
    setFeederForm({
      feederNo: feeder.feederNo,
      name: feeder.name,
      type: feeder.type,
      voltageLevel: feeder.voltageLevel,
      flc: feeder.flc || '',
      kwRating: feeder.kwRating || '',
      currentRating: feeder.currentRating || '',
      ptMcbRating: feeder.ptMcbRating || '',
      remoteStart: feeder.remoteStart || '',
      remoteStop: feeder.remoteStop || '',
      remoteCloseStopTb: feeder.remoteCloseStopTb || '',
      lcsStartStopTb: feeder.lcsStartStopTb || '',
      dcsStartStopTb: feeder.dcsStartStopTb || '',
      lcsStartTb: feeder.lcsStartTb || (feeder.lcsStartStopTb ? (feeder.lcsStartStopTb.includes(' / ') ? feeder.lcsStartStopTb.split(' / ')[0] : feeder.lcsStartStopTb) : ''),
      lcsStopTb: feeder.lcsStopTb || (feeder.lcsStartStopTb && feeder.lcsStartStopTb.includes(' / ') ? feeder.lcsStartStopTb.split(' / ')[1] : ''),
      dcsStartTb: feeder.dcsStartTb || (feeder.dcsStartStopTb ? (feeder.dcsStartStopTb.includes(' / ') ? feeder.dcsStartStopTb.split(' / ')[0] : feeder.dcsStartStopTb) : ''),
      dcsStopTb: feeder.dcsStopTb || (feeder.dcsStartStopTb && feeder.dcsStartStopTb.includes(' / ') ? feeder.dcsStartStopTb.split(' / ')[1] : ''),
      runFeedbackDcsTb: feeder.runFeedbackDcsTb || '',
      tripFeedbackDcsTb: feeder.tripFeedbackDcsTb || '',
      fieldAmmeterTb: feeder.fieldAmmeterTb || '',
      sfuMccbMcbRating: feeder.sfuMccbMcbRating || '',
      fuseRating: feeder.fuseRating || '',
      feedingUps: feeder.feedingUps || '',
      feedingBatteryCharger: feeder.feedingBatteryCharger || '',
      kvaRating: feeder.kvaRating || '',
      manufacturerDetail: feeder.manufacturerDetail || '',
      installedYear: feeder.installedYear || '',
      outputType: feeder.outputType || '',
      batteryBankType: feeder.batteryBankType || '',
      bypassSupplyType: feeder.bypassSupplyType || '',
      ups1Source: feeder.ups1Source || '',
      ups2Source: feeder.ups2Source || '',
      bypassSupplySource: feeder.bypassSupplySource || '',
      bypassSupplyUps1Source: feeder.bypassSupplyUps1Source || '',
      bypassSupplyUps2Source: feeder.bypassSupplyUps2Source || '',
      batteryBank1CellCount: feeder.batteryBank1CellCount || '',
      batteryBank1AhRating: feeder.batteryBank1AhRating || '',
      batteryBank2CellCount: feeder.batteryBank2CellCount || '',
      batteryBank2AhRating: feeder.batteryBank2AhRating || '',
      lastCapacitorReplacementDate: feeder.lastCapacitorReplacementDate || '',
      lastFanReplacementDate: feeder.lastFanReplacementDate || '',
      chargerSourceType: feeder.chargerSourceType || '',
      charger1Source: feeder.charger1Source || '',
      charger2Source: feeder.charger2Source || '',
      charger1Source1: feeder.charger1Source1 || '',
      charger1Source2: feeder.charger1Source2 || '',
      charger2Source1: feeder.charger2Source1 || '',
      charger2Source2: feeder.charger2Source2 || '',
      sfuRating: feeder.sfuRating || '',
      olrAvailable: feeder.olrAvailable || '',
      olrManufacturer: feeder.olrManufacturer || '',
      olrSetting: feeder.olrSetting || '',
      elrAvailable: feeder.elrAvailable || '',
      controlSupplySource: feeder.controlSupplySource || '',
      runFeedbackAvailable: feeder.runFeedbackAvailable || '',
      runFeedbackTb: feeder.runFeedbackTb || '',
      vfdMake: feeder.vfdMake || '',
      vfdInstrumentReferenceTb: feeder.vfdInstrumentReferenceTb || '',
      vfdBypassAvailable: feeder.vfdBypassAvailable || '',
      vfdBypassType: feeder.vfdBypassType || '',
      processTripAvailable: feeder.processTripAvailable || feeder.protectionSettings?.processTripAvailable || (feeder.protectionSettings?.intertripTbDetail || feeder.protectionSettings?.intertripType ? 'Yes' : ''),
      processTripTbDetail: feeder.processTripTbDetail || feeder.protectionSettings?.processTripTbDetail || feeder.protectionSettings?.intertripTbDetail || '',
      linePtAvailable: feeder.linePtAvailable || '',
      ptPrimaryType: feeder.ptPrimaryType || '',
      ptPrimaryMcbRating: feeder.ptPrimaryMcbRating || '',
      ptSecondaryType: feeder.ptSecondaryType || '',
      ptSecondaryMcbRating: feeder.ptSecondaryMcbRating || '',
      ptMcbBlockingAvailable: feeder.ptMcbBlockingAvailable || '',
      ptFuseFailureRelayAvailable: feeder.ptFuseFailureRelayAvailable || '',
      acoHealthyIndication: feeder.acoHealthyIndication || '',
      busCouplerSwitchAvailable: feeder.busCouplerSwitchAvailable || '',
      // Heater Panel fields
      heaterInstrumentTb: feeder.heaterInstrumentTb || '',
      heaterDcsStartTb: feeder.heaterDcsStartTb || '',
      heaterDcsStopTb: feeder.heaterDcsStopTb || '',
      heaterRunFeedbackTb: feeder.heaterRunFeedbackTb || '',
      heaterManufacturer: feeder.heaterManufacturer || '',
      heaterKwRating: feeder.heaterKwRating || '',
      // Excitation Panel fields
      excitationManufacturer: feeder.excitationManufacturer || '',
      excitationInputPhase: feeder.excitationInputPhase || '',
      excitationInputSource: feeder.excitationInputSource || '',
      excitationMccChangeover: feeder.excitationMccChangeover || '',
      excitationMccSource1: feeder.excitationMccSource1 || '',
      excitationMccSource2: feeder.excitationMccSource2 || '',
      excitationUpsDetail: feeder.excitationUpsDetail || '',
      excitationAcdbFeederDetail: feeder.excitationAcdbFeederDetail || '',
      excitationInputTb: feeder.excitationInputTb || '',
      excitationOutputTb: feeder.excitationOutputTb || '',
      excitationDiodeFailureRelay: feeder.excitationDiodeFailureRelay || '',
      marshallingBoxAvailable: feeder.marshallingBoxAvailable || '',
      additionalSettings: feeder.additionalSettings || '',
      // Generator fields
      generatorMwRating: feeder.generatorMwRating || '',
      generatorVoltageRating: feeder.generatorVoltageRating || '',
      generatorRpm: feeder.generatorRpm || '',
      generatorMake: feeder.generatorMake || ''
    });
    setModalType('edit_feeder');
  };

  // Submit Operations
  const handleUnitSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!unitForm.name.trim()) return;

    if (modalType === 'create_unit') {
      const newUnit: Unit = {
        id: 'unit_' + Date.now(),
        name: unitForm.name.trim(),
        description: unitForm.description.trim(),
        substations: [],
        updatedAt: new Date().toISOString()
      };
      const updated = [...units, newUnit];
      onSaveUnits(updated);
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'add',
        `Created a new production unit: "${newUnit.name}"`
      );
    } else if (modalType === 'edit_unit' && editingUnitId) {
      const oldUnit = units.find(u => u.id === editingUnitId);
      const updated = units.map(u => {
        if (u.id === editingUnitId) {
          return {
            ...u,
            name: unitForm.name.trim(),
            description: unitForm.description.trim(),
            updatedAt: new Date().toISOString()
          };
        }
        return u;
      });
      onSaveUnits(updated);
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'edit',
        `Updated details for production unit "${oldUnit?.name || unitForm.name.trim()}"`
      );
    }
    setModalType(null);
  };

  const handleSubSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subForm.name.trim() || !activeUnitId) return;

    const activeUnit = units.find(u => u.id === activeUnitId);

    if (modalType === 'create_sub') {
      const newSub: Substation = {
        id: 'sub_' + Date.now(),
        name: subForm.name.trim(),
        location: subForm.location.trim(),
        panels: [],
        updatedAt: new Date().toISOString()
      };
      const updated = units.map(u => {
        if (u.id === activeUnitId) {
          return { ...u, substations: [...u.substations, newSub], updatedAt: new Date().toISOString() };
        }
        return u;
      });
      onSaveUnits(updated);
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'add',
        `Added substation block "${newSub.name}" to unit "${activeUnit?.name || 'Unknown'}"`
      );
    } else if (modalType === 'edit_sub' && editingSubId) {
      const oldSub = activeUnit?.substations.find(s => s.id === editingSubId);
      const updated = units.map(u => {
        if (u.id === activeUnitId) {
          return {
            ...u,
            substations: u.substations.map(s => s.id === editingSubId ? { ...s, name: subForm.name.trim(), location: subForm.location.trim(), updatedAt: new Date().toISOString() } : s),
            updatedAt: new Date().toISOString()
          };
        }
        return u;
      });
      onSaveUnits(updated);
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'edit',
        `Updated substation block "${oldSub?.name || subForm.name.trim()}" inside unit "${activeUnit?.name || 'Unknown'}"`
      );
    }
    setModalType(null);
  };

  const handlePanelSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!panelForm.name.trim() || !activeUnitId || !activeSubId) return;

    const activeUnit = units.find(u => u.id === activeUnitId);
    const activeSub = activeUnit?.substations.find(s => s.id === activeSubId);

    if (modalType === 'create_panel') {
      const newPanel: Panel = {
        id: 'panel_' + Date.now(),
        name: panelForm.name.trim(),
        description: panelForm.description.trim(),
        feeders: [],
        controlSupplyType: panelForm.controlSupplyType || undefined,
        dualSourceProvided: panelForm.dualSourceProvided || undefined,
        diodeORingProvided: panelForm.controlSupplyType === 'DC' ? panelForm.diodeORingProvided : undefined,
        changeoverAvailable: panelForm.changeoverAvailable || undefined,
        updatedAt: new Date().toISOString()
      };
      const updated = units.map(u => {
        if (u.id === activeUnitId) {
          return {
            ...u,
            substations: u.substations.map(s => {
              if (s.id === activeSubId) {
                return { ...s, panels: [...s.panels, newPanel], updatedAt: new Date().toISOString() };
              }
              return s;
            }),
            updatedAt: new Date().toISOString()
          };
        }
        return u;
      });
      onSaveUnits(updated);
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'add',
        `Created cubicle switchgear panel "${newPanel.name}" inside substation "${activeSub?.name || 'Unknown'}"`
      );
    } else if (modalType === 'edit_panel' && editingPanelId) {
      const oldPanel = activeSub?.panels.find(p => p.id === editingPanelId);
      const updated = units.map(u => {
        if (u.id === activeUnitId) {
          return {
            ...u,
            substations: u.substations.map(s => {
              if (s.id === activeSubId) {
                return {
                  ...s,
                  panels: s.panels.map(p => p.id === editingPanelId ? {
                    ...p,
                    name: panelForm.name.trim(),
                    description: panelForm.description.trim(),
                    controlSupplyType: panelForm.controlSupplyType || undefined,
                    dualSourceProvided: panelForm.dualSourceProvided || undefined,
                    diodeORingProvided: panelForm.controlSupplyType === 'DC' ? panelForm.diodeORingProvided : undefined,
                    changeoverAvailable: panelForm.changeoverAvailable || undefined,
                    updatedAt: new Date().toISOString()
                  } : p),
                  updatedAt: new Date().toISOString()
                };
              }
              return s;
            }),
            updatedAt: new Date().toISOString()
          };
        }
        return u;
      });
      onSaveUnits(updated);
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'edit',
        `Updated cubicle panel details for "${oldPanel?.name || panelForm.name.trim()}" inside substation "${activeSub?.name || 'Unknown'}"`
      );
    }
    setModalType(null);
  };

  const handleFeederSubmit = (e: FormEvent) => {
    e.preventDefault();
    const isNoFeederNo = feederForm.type === 'ACDB' || feederForm.type === 'DCDB' || feederForm.type === 'UPS' || feederForm.type === 'Battery charger';
    const rawFeederNo = feederForm.feederNo.trim();
    const rawName = feederForm.name.trim();
    const finalFeederNo = isNoFeederNo ? feederForm.type : (rawFeederNo || `FEEDER-${Date.now().toString().slice(-4)}`);
    const finalName = rawName || `${feederForm.type || 'Feeder'}`;
    if (!activeUnitId || !activeSubId || !activePanelId) return;

    const activeUnit = units.find(u => u.id === activeUnitId);
    const activeSub = activeUnit?.substations.find(s => s.id === activeSubId);
    const activePanel = activeSub?.panels.find(p => p.id === activePanelId);

    const lcsStart = feederForm.lcsStartTb.trim();
    const lcsStop = feederForm.lcsStopTb.trim();
    const dcsStart = feederForm.dcsStartTb.trim();
    const dcsStop = feederForm.dcsStopTb.trim();

    const formattedFeeder: Partial<Feeder> = {
      feederNo: finalFeederNo,
      name: finalName,
      type: feederForm.type,
      voltageLevel: feederForm.voltageLevel,
      remoteStart: feederForm.remoteStart.trim(),
      remoteStop: feederForm.remoteStop.trim(),
      remoteCloseStopTb: feederForm.remoteCloseStopTb.trim(),
      lcsStartStopTb: (lcsStart && lcsStop) ? `${lcsStart} / ${lcsStop}` : (lcsStart || lcsStop || feederForm.lcsStartStopTb.trim()),
      dcsStartStopTb: (dcsStart && dcsStop) ? `${dcsStart} / ${dcsStop}` : (dcsStart || dcsStop || feederForm.dcsStartStopTb.trim()),
      lcsStartTb: lcsStart,
      lcsStopTb: lcsStop,
      dcsStartTb: dcsStart,
      dcsStopTb: dcsStop,
      runFeedbackDcsTb: feederForm.runFeedbackDcsTb.trim(),
      tripFeedbackDcsTb: feederForm.tripFeedbackDcsTb.trim(),
      fieldAmmeterTb: feederForm.fieldAmmeterTb.trim(),
      sfuMccbMcbRating: feederForm.sfuMccbMcbRating.trim(),
      fuseRating: feederForm.fuseRating.trim(),
      feedingUps: feederForm.feedingUps.trim(),
      feedingBatteryCharger: feederForm.feedingBatteryCharger.trim(),
      kvaRating: feederForm.type === 'UPS' ? feederForm.kvaRating.trim() : undefined,
      manufacturerDetail: (feederForm.type === 'UPS' || feederForm.type === 'Battery charger') ? feederForm.manufacturerDetail.trim() : undefined,
      installedYear: (feederForm.type === 'UPS' || feederForm.type === 'Battery charger') ? feederForm.installedYear.trim() : undefined,
      outputType: (feederForm.type === 'UPS' || feederForm.type === 'Battery charger') ? feederForm.outputType : undefined,
      batteryBankType: (feederForm.type === 'UPS' || feederForm.type === 'Battery charger') ? feederForm.batteryBankType : undefined,
      bypassSupplyType: feederForm.type === 'UPS' ? feederForm.bypassSupplyType : undefined,
      ups1Source: feederForm.type === 'UPS' ? feederForm.ups1Source.trim() : undefined,
      ups2Source: feederForm.type === 'UPS' ? feederForm.ups2Source.trim() : undefined,
      bypassSupplySource: feederForm.type === 'UPS' ? feederForm.bypassSupplySource.trim() : undefined,
      bypassSupplyUps1Source: feederForm.type === 'UPS' ? feederForm.bypassSupplyUps1Source.trim() : undefined,
      bypassSupplyUps2Source: feederForm.type === 'UPS' ? feederForm.bypassSupplyUps2Source.trim() : undefined,
      batteryBank1CellCount: (feederForm.type === 'UPS' || feederForm.type === 'Battery charger') ? feederForm.batteryBank1CellCount.trim() : undefined,
      batteryBank1AhRating: (feederForm.type === 'UPS' || feederForm.type === 'Battery charger') ? feederForm.batteryBank1AhRating.trim() : undefined,
      batteryBank2CellCount: (feederForm.type === 'UPS' || feederForm.type === 'Battery charger') ? feederForm.batteryBank2CellCount.trim() : undefined,
      batteryBank2AhRating: (feederForm.type === 'UPS' || feederForm.type === 'Battery charger') ? feederForm.batteryBank2AhRating.trim() : undefined,
      lastCapacitorReplacementDate: feederForm.type === 'UPS' ? feederForm.lastCapacitorReplacementDate.trim() : undefined,
      lastFanReplacementDate: feederForm.type === 'UPS' ? feederForm.lastFanReplacementDate.trim() : undefined,
      chargerSourceType: feederForm.type === 'Battery charger' ? feederForm.chargerSourceType : undefined,
      charger1Source: feederForm.type === 'Battery charger' ? feederForm.charger1Source.trim() : undefined,
      charger2Source: feederForm.type === 'Battery charger' ? feederForm.charger2Source.trim() : undefined,
      charger1Source1: feederForm.type === 'Battery charger' ? feederForm.charger1Source1.trim() : undefined,
      charger1Source2: feederForm.type === 'Battery charger' ? feederForm.charger1Source2.trim() : undefined,
      charger2Source1: feederForm.type === 'Battery charger' ? feederForm.charger2Source1.trim() : undefined,
      charger2Source2: feederForm.type === 'Battery charger' ? feederForm.charger2Source2.trim() : undefined,
      marshallingBoxAvailable: (feederForm.type === 'Outgoing Transformer Feeder' || feederForm.type === 'Incomer') ? feederForm.marshallingBoxAvailable : undefined,
      additionalSettings: feederForm.additionalSettings.trim(),
      updatedAt: new Date().toISOString()
    };

    if (feederForm.type === 'Motor Feeder') {
      formattedFeeder.flc = feederForm.flc.trim();
      formattedFeeder.kwRating = feederForm.kwRating.trim();
      formattedFeeder.processTripAvailable = feederForm.processTripAvailable;
      formattedFeeder.processTripTbDetail = feederForm.processTripAvailable === 'Yes' ? feederForm.processTripTbDetail.trim() : '';
      formattedFeeder.currentRating = undefined;
      formattedFeeder.ptMcbRating = undefined;
    } else if (feederForm.type === 'VFD Panel') {
      formattedFeeder.flc = feederForm.flc.trim();
      formattedFeeder.kwRating = feederForm.kwRating.trim();
      formattedFeeder.currentRating = undefined;
      formattedFeeder.ptMcbRating = undefined;
      formattedFeeder.vfdMake = feederForm.vfdMake.trim();
      formattedFeeder.vfdInstrumentReferenceTb = feederForm.vfdInstrumentReferenceTb.trim();
      formattedFeeder.vfdBypassAvailable = feederForm.vfdBypassAvailable;
      formattedFeeder.vfdBypassType = feederForm.vfdBypassAvailable === 'Yes' ? feederForm.vfdBypassType : '';
    } else if (feederForm.type === 'Bus PT' || feederForm.type === 'Line PT') {
      formattedFeeder.ptMcbRating = feederForm.ptMcbRating.trim();
      formattedFeeder.ptPrimaryType = feederForm.ptPrimaryType;
      formattedFeeder.ptPrimaryMcbRating = feederForm.ptPrimaryType === 'MCB' ? feederForm.ptPrimaryMcbRating.trim() : '';
      formattedFeeder.ptSecondaryType = feederForm.ptSecondaryType;
      formattedFeeder.ptSecondaryMcbRating = feederForm.ptSecondaryType === 'MCB' ? feederForm.ptSecondaryMcbRating.trim() : '';
      formattedFeeder.ptMcbBlockingAvailable = feederForm.ptMcbBlockingAvailable;
      formattedFeeder.ptFuseFailureRelayAvailable = feederForm.ptFuseFailureRelayAvailable;
      formattedFeeder.remoteCloseStopTb = '';
      formattedFeeder.lcsStartTb = '';
      formattedFeeder.lcsStopTb = '';
      formattedFeeder.dcsStartTb = '';
      formattedFeeder.dcsStopTb = '';
      formattedFeeder.lcsStartStopTb = '';
      formattedFeeder.dcsStartStopTb = '';
      formattedFeeder.remoteStart = '';
      formattedFeeder.remoteStop = '';
      formattedFeeder.currentRating = undefined;
      formattedFeeder.flc = undefined;
      formattedFeeder.kwRating = undefined;
    } else if (feederForm.type === 'Buscoupler') {
      formattedFeeder.currentRating = feederForm.currentRating.trim();
      formattedFeeder.acoHealthyIndication = feederForm.acoHealthyIndication;
      formattedFeeder.busCouplerSwitchAvailable = feederForm.busCouplerSwitchAvailable;
      formattedFeeder.flc = undefined;
      formattedFeeder.kwRating = undefined;
      formattedFeeder.ptMcbRating = undefined;
    } else if (feederForm.type === 'UPS') {
      formattedFeeder.currentRating = undefined;
      formattedFeeder.flc = undefined;
      formattedFeeder.kwRating = undefined;
      formattedFeeder.ptMcbRating = undefined;
    } else if (feederForm.type === 'MCC SFU Incomer' || feederForm.type === 'MCC Motor feeder' || feederForm.type === 'MCC Outgoing feeder') {
      formattedFeeder.currentRating = undefined;
      formattedFeeder.flc = undefined;
      formattedFeeder.kwRating = undefined;
      formattedFeeder.ptMcbRating = undefined;
      formattedFeeder.sfuRating = feederForm.sfuRating.trim();
      formattedFeeder.fuseRating = feederForm.fuseRating.trim();
      formattedFeeder.olrAvailable = feederForm.olrAvailable;
      formattedFeeder.olrManufacturer = feederForm.olrAvailable === 'Yes' ? feederForm.olrManufacturer.trim() : '';
      formattedFeeder.olrSetting = feederForm.olrAvailable === 'Yes' ? feederForm.olrSetting.trim() : '';
      formattedFeeder.elrAvailable = feederForm.elrAvailable;
      formattedFeeder.controlSupplySource = feederForm.controlSupplySource;
      if (feederForm.type === 'MCC Motor feeder') {
        formattedFeeder.runFeedbackAvailable = feederForm.runFeedbackAvailable;
        formattedFeeder.runFeedbackTb = feederForm.runFeedbackAvailable === 'Yes' ? feederForm.runFeedbackTb.trim() : '';
      } else {
        formattedFeeder.runFeedbackAvailable = '';
        formattedFeeder.runFeedbackTb = '';
      }
    } else if (feederForm.type === 'Heater Panel') {
      formattedFeeder.heaterInstrumentTb = feederForm.heaterInstrumentTb.trim();
      formattedFeeder.heaterDcsStartTb = feederForm.heaterDcsStartTb.trim();
      formattedFeeder.heaterDcsStopTb = feederForm.heaterDcsStopTb.trim();
      formattedFeeder.heaterRunFeedbackTb = feederForm.heaterRunFeedbackTb.trim();
      formattedFeeder.heaterManufacturer = feederForm.heaterManufacturer.trim();
      formattedFeeder.heaterKwRating = feederForm.heaterKwRating.trim();
      formattedFeeder.currentRating = undefined;
      formattedFeeder.flc = undefined;
      formattedFeeder.kwRating = undefined;
      formattedFeeder.ptMcbRating = undefined;
    } else if (feederForm.type === 'Excitation Panel') {
      formattedFeeder.excitationManufacturer = feederForm.excitationManufacturer.trim();
      formattedFeeder.excitationInputPhase = feederForm.excitationInputPhase;
      formattedFeeder.excitationInputSource = feederForm.excitationInputSource;
      formattedFeeder.excitationMccChangeover = feederForm.excitationInputSource === 'MCC feeder' ? feederForm.excitationMccChangeover : '';
      formattedFeeder.excitationMccSource1 = (feederForm.excitationInputSource === 'MCC feeder' && feederForm.excitationMccChangeover === 'Yes') ? feederForm.excitationMccSource1.trim() : '';
      formattedFeeder.excitationMccSource2 = (feederForm.excitationInputSource === 'MCC feeder' && feederForm.excitationMccChangeover === 'Yes') ? feederForm.excitationMccSource2.trim() : '';
      formattedFeeder.excitationUpsDetail = feederForm.excitationInputSource === 'UPS feeder' ? feederForm.excitationUpsDetail.trim() : '';
      formattedFeeder.excitationAcdbFeederDetail = feederForm.excitationInputSource === 'UPS feeder' ? feederForm.excitationAcdbFeederDetail.trim() : '';
      formattedFeeder.excitationInputTb = feederForm.excitationInputTb.trim();
      formattedFeeder.excitationOutputTb = feederForm.excitationOutputTb.trim();
      formattedFeeder.excitationDiodeFailureRelay = feederForm.excitationDiodeFailureRelay;
      formattedFeeder.currentRating = undefined;
      formattedFeeder.flc = undefined;
      formattedFeeder.kwRating = undefined;
      formattedFeeder.ptMcbRating = undefined;
    } else if (feederForm.type === 'Generator') {
      formattedFeeder.generatorMwRating = feederForm.generatorMwRating.trim();
      formattedFeeder.generatorVoltageRating = feederForm.generatorVoltageRating.trim();
      formattedFeeder.generatorRpm = feederForm.generatorRpm.trim();
      formattedFeeder.generatorMake = feederForm.generatorMake.trim();
      formattedFeeder.currentRating = feederForm.currentRating.trim();
      formattedFeeder.remoteCloseStopTb = '';
      formattedFeeder.lcsStartTb = '';
      formattedFeeder.lcsStopTb = '';
      formattedFeeder.dcsStartTb = '';
      formattedFeeder.dcsStopTb = '';
      formattedFeeder.lcsStartStopTb = '';
      formattedFeeder.dcsStartStopTb = '';
      formattedFeeder.remoteStart = '';
      formattedFeeder.remoteStop = '';
      formattedFeeder.flc = undefined;
      formattedFeeder.kwRating = undefined;
      formattedFeeder.ptMcbRating = undefined;
    } else if (feederForm.type === 'Incomer') {
      formattedFeeder.currentRating = feederForm.currentRating.trim();
      formattedFeeder.flc = undefined;
      formattedFeeder.kwRating = undefined;
      formattedFeeder.linePtAvailable = feederForm.linePtAvailable;
      if (feederForm.linePtAvailable === 'Yes') {
        formattedFeeder.ptPrimaryType = feederForm.ptPrimaryType;
        formattedFeeder.ptPrimaryMcbRating = feederForm.ptPrimaryType === 'MCB' ? feederForm.ptPrimaryMcbRating.trim() : '';
        formattedFeeder.ptSecondaryType = feederForm.ptSecondaryType;
        formattedFeeder.ptSecondaryMcbRating = feederForm.ptSecondaryType === 'MCB' ? feederForm.ptSecondaryMcbRating.trim() : '';
        formattedFeeder.ptMcbBlockingAvailable = feederForm.ptMcbBlockingAvailable;
        formattedFeeder.ptFuseFailureRelayAvailable = feederForm.ptFuseFailureRelayAvailable;
        formattedFeeder.ptMcbRating = feederForm.ptMcbRating.trim();
      } else {
        formattedFeeder.ptPrimaryType = undefined;
        formattedFeeder.ptPrimaryMcbRating = undefined;
        formattedFeeder.ptSecondaryType = undefined;
        formattedFeeder.ptSecondaryMcbRating = undefined;
        formattedFeeder.ptMcbBlockingAvailable = undefined;
        formattedFeeder.ptFuseFailureRelayAvailable = undefined;
        formattedFeeder.ptMcbRating = undefined;
      }
    } else {
      formattedFeeder.currentRating = feederForm.currentRating.trim();
      formattedFeeder.flc = undefined;
      formattedFeeder.kwRating = undefined;
      formattedFeeder.ptMcbRating = undefined;
    }

    if (modalType === 'create_feeder') {
      const newFeeder: Feeder = {
        id: 'feeder_' + Date.now(),
        ...(formattedFeeder as Omit<Feeder, 'id'>)
      };

      const updated = units.map(u => {
        if (u.id === activeUnitId) {
          return {
            ...u,
            substations: u.substations.map(s => {
              if (s.id === activeSubId) {
                return {
                  ...s,
                  panels: s.panels.map(p => {
                    if (p.id === activePanelId) {
                      return { ...p, feeders: [...p.feeders, newFeeder], updatedAt: new Date().toISOString() };
                    }
                    return p;
                  }),
                  updatedAt: new Date().toISOString()
                };
              }
              return s;
            }),
            updatedAt: new Date().toISOString()
          };
        }
        return u;
      });
      onSaveUnits(updated);
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'add',
        `Added new ${feederForm.type} [${newFeeder.feederNo}] "${newFeeder.name}" to panel "${activePanel?.name || 'Unknown'}"`,
        newFeeder.feederNo,
        newFeeder.name
      );
    } else if (modalType === 'edit_feeder' && editingFeederId) {
      const oldFeeder = activePanel?.feeders.find(f => f.id === editingFeederId);
      const updated = units.map(u => {
        if (u.id === activeUnitId) {
          return {
            ...u,
            substations: u.substations.map(s => {
              if (s.id === activeSubId) {
                return {
                  ...s,
                  panels: s.panels.map(p => {
                    if (p.id === activePanelId) {
                      return {
                        ...p,
                        feeders: p.feeders.map(f => f.id === editingFeederId ? { ...f, ...formattedFeeder } : f),
                        updatedAt: new Date().toISOString()
                      };
                    }
                    return p;
                  }),
                  updatedAt: new Date().toISOString()
                };
              }
              return s;
            }),
            updatedAt: new Date().toISOString()
          };
        }
        return u;
      });
      onSaveUnits(updated);
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'edit',
        `Updated ${feederForm.type} [${formattedFeeder.feederNo}] "${formattedFeeder.name}" configuration details`,
        formattedFeeder.feederNo,
        formattedFeeder.name
      );
    }
    setModalType(null);
  };

  // Delete Handlers
  const handleDeleteUnit = (unitId: string, unitName: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'DESTRUCTIVE OPERATION',
      message: `Are you sure you want to permanently delete Unit "${unitName}"? This will recursively delete all of its substations, panels, and feeders! This action cannot be undone.`,
      onConfirm: () => {
        const updated = units.filter(u => u.id !== unitId);
        onSaveUnits(updated);
        addStoredNotification(
          currentUser?.username || 'Viewer/Editor',
          'delete',
          `Permanently deleted production unit: "${unitName}" (including all of its substation branches)`
        );
        setConfirmModal(null);
      }
    });
  };

  const handleDeleteSub = (subId: string, subName: string) => {
    if (!activeUnitId) return;
    const activeUnit = units.find(u => u.id === activeUnitId);

    setConfirmModal({
      isOpen: true,
      title: 'DESTRUCTIVE OPERATION',
      message: `Are you sure you want to delete Substation "${subName}"? This will delete all control panels and feeders inside it.`,
      onConfirm: () => {
        const updated = units.map(u => {
          if (u.id === activeUnitId) {
            return {
              ...u,
              substations: u.substations.filter(s => s.id !== subId),
              updatedAt: new Date().toISOString()
            };
          }
          return u;
        });
        onSaveUnits(updated);
        addStoredNotification(
          currentUser?.username || 'Viewer/Editor',
          'delete',
          `Deleted substation block "${subName}" from unit "${activeUnit?.name || 'Unknown'}"`
        );
        setConfirmModal(null);
      }
    });
  };

  const handleDeletePanel = (panelId: string, panelName: string) => {
    if (!activeUnitId || !activeSubId) return;
    const activeUnit = units.find(u => u.id === activeUnitId);
    const activeSub = activeUnit?.substations.find(s => s.id === activeSubId);

    setConfirmModal({
      isOpen: true,
      title: 'DESTRUCTIVE OPERATION',
      message: `Are you sure you want to delete Panel "${panelName}"? This will remove all feeder configuration settings inside it.`,
      onConfirm: () => {
        const updated = units.map(u => {
          if (u.id === activeUnitId) {
            return {
              ...u,
              substations: u.substations.map(s => {
                if (s.id === activeSubId) {
                  return {
                    ...s,
                    panels: s.panels.filter(p => p.id !== panelId),
                    updatedAt: new Date().toISOString()
                  };
                }
                return s;
              }),
              updatedAt: new Date().toISOString()
            };
          }
          return u;
        });
        onSaveUnits(updated);
        addStoredNotification(
          currentUser?.username || 'Viewer/Editor',
          'delete',
          `Permanently deleted switchgear panel "${panelName}" from substation "${activeSub?.name || 'Unknown'}"`
        );
        setConfirmModal(null);
      }
    });
  };

  const handleDeleteFeeder = (feederId: string, feederNo: string) => {
    if (!activeUnitId || !activeSubId || !activePanelId) return;
    const activeUnit = units.find(u => u.id === activeUnitId);
    const activeSub = activeUnit?.substations.find(s => s.id === activeSubId);
    const activePanel = activeSub?.panels.find(p => p.id === activePanelId);
    const targetFeeder = activePanel?.feeders.find(f => f.id === feederId);

    setConfirmModal({
      isOpen: true,
      title: 'DESTRUCTIVE OPERATION',
      message: `Are you sure you want to delete Feeder No. "${feederNo}" containing protection and relay configuration settings?`,
      onConfirm: () => {
        const updated = units.map(u => {
          if (u.id === activeUnitId) {
            return {
              ...u,
              substations: u.substations.map(s => {
                if (s.id === activeSubId) {
                  return {
                    ...s,
                    panels: s.panels.map(p => {
                      if (p.id === activePanelId) {
                        return {
                          ...p,
                          feeders: p.feeders.filter(f => f.id !== feederId),
                          updatedAt: new Date().toISOString()
                        };
                      }
                      return p;
                    }),
                    updatedAt: new Date().toISOString()
                  };
                }
                return s;
              }),
              updatedAt: new Date().toISOString()
            };
          }
          return u;
        });
        onSaveUnits(updated);
        addStoredNotification(
          currentUser?.username || 'Viewer/Editor',
          'delete',
          `Deleted feeder [${feederNo}] "${targetFeeder?.name || 'Unknown'}" from panel "${activePanel?.name || 'Unknown'}"`,
          feederNo,
          targetFeeder?.name
        );
        setConfirmModal(null);
      }
    });
  };

  // Common modular updater for deep active feeder properties (Relays, Notes, Jobs, Drawings)
  const updateActiveFeeder = (properties: Partial<Feeder>) => {
    if (!activeUnitId || !activeSubId || !activePanelId || !activeFeederId) return;

    const activeUnit = units.find(u => u.id === activeUnitId);
    const activeSub = activeUnit?.substations.find(s => s.id === activeSubId);
    const activePanel = activeSub?.panels.find(p => p.id === activePanelId);
    const activeFeeder = activePanel?.feeders.find(f => f.id === activeFeederId);

    const updated = units.map(u => {
      if (u.id === activeUnitId) {
        return {
          ...u,
          substations: u.substations.map(s => {
            if (s.id === activeSubId) {
              return {
                ...s,
                panels: s.panels.map(p => {
                  if (p.id === activePanelId) {
                    return {
                      ...p,
                      feeders: p.feeders.map(f => {
                        if (f.id === activeFeederId) {
                          return {
                            ...f,
                            ...properties,
                            updatedAt: new Date().toISOString()
                          };
                        }
                        return f;
                      }),
                      updatedAt: new Date().toISOString()
                    };
                  }
                  return p;
                }),
                updatedAt: new Date().toISOString()
              };
            }
            return s;
          }),
          updatedAt: new Date().toISOString()
        };
      }
      return u;
    });
    onSaveUnits(updated);

    if (activeFeeder) {
      let msg = `Updated details for feeder [${activeFeeder.feederNo}] "${activeFeeder.name}"`;
      if (properties.relays !== undefined) {
        msg = `Updated Numerical Protection Relays configuration on feeder [${activeFeeder.feederNo}] "${activeFeeder.name}"`;
      } else if (properties.notes !== undefined) {
        msg = `Updated Field Engineering Notes / comments on feeder [${activeFeeder.feederNo}] "${activeFeeder.name}"`;
      } else if (properties.pendingJob !== undefined) {
        msg = `Updated pending compliance jobs on feeder [${activeFeeder.feederNo}] "${activeFeeder.name}"`;
      } else if (properties.fuses !== undefined) {
        msg = `Updated Auxiliary Control Fuse registers on feeder [${activeFeeder.feederNo}] "${activeFeeder.name}"`;
      } else if (properties.protectionSettings !== undefined) {
        msg = `Updated active protection settings on feeder [${activeFeeder.feederNo}] "${activeFeeder.name}"`;
      } else if (properties.drawings !== undefined) {
        msg = `Updated single line schematic drawings on feeder [${activeFeeder.feederNo}] "${activeFeeder.name}"`;
      }
      
      addStoredNotification(
        currentUser?.username || 'Viewer/Editor',
        'edit',
        msg,
        activeFeeder.feederNo,
        activeFeeder.name
      );
    }
  };

  const handleMccProtectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFeeder) return;

    const updatedSettings = {
      ...(activeFeeder.protectionSettings || {}),
      phaseCtRatio: '',
      earthCtRatio: '',
      ptRatio: ''
    };

    updateActiveFeeder({
      protectionSettings: updatedSettings,
      sfuRating: mccForm.sfuRating.trim(),
      fuseRating: mccForm.fuseRating.trim(),
      controlSupplySource: mccForm.controlSupplySource,
      elrAvailable: mccForm.elrAvailable,
      olrAvailable: mccForm.olrAvailable,
      olrManufacturer: mccForm.olrAvailable === 'Yes' ? mccForm.olrManufacturer.trim() : '',
      olrSetting: mccForm.olrAvailable === 'Yes' ? mccForm.olrSetting.trim() : '',
      lcsStartTb: mccForm.lcsStartTb.trim(),
      lcsStopTb: mccForm.lcsStopTb.trim(),
      dcsStartTb: mccForm.dcsStartTb.trim(),
      dcsStopTb: mccForm.dcsStopTb.trim(),
      runFeedbackAvailable: mccForm.runFeedbackAvailable,
      runFeedbackTb: mccForm.runFeedbackAvailable === 'Yes' ? mccForm.runFeedbackTb.trim() : '',
    });

    setIsEditingMccProtection(false);
  };

  // Local/Internal feeders filters on detail view page
  const filteredLocalFeeders = useMemo(() => {
    if (!activePanel) return [];
    return activePanel.feeders.filter(f => {
      const matchesSearch =
        f.feederNo.toLowerCase().includes(feederSearchQuery.toLowerCase()) ||
        f.name.toLowerCase().includes(feederSearchQuery.toLowerCase()) ||
        f.voltageLevel.toLowerCase().includes(feederSearchQuery.toLowerCase()) ||
        (f.additionalSettings?.toLowerCase() || '').includes(feederSearchQuery.toLowerCase());

      const matchesType =
        selectedFeederTypeFilter === 'All' || f.type === selectedFeederTypeFilter;

      return matchesSearch && matchesType;
    });
  }, [activePanel, feederSearchQuery, selectedFeederTypeFilter]);

  // Global Home Search Logic: Matches keyword from Home Page across units, substations, panels, feeders, or any word.
  const globalSearchResults = useMemo(() => {
    if (!homeSearchQuery.trim()) return null;
    const q = homeSearchQuery.toLowerCase().trim();

    const result = {
      units: [] as Array<{ unit: Unit }>,
      substations: [] as Array<{ unit: Unit; substation: Substation }>,
      panels: [] as Array<{ unit: Unit; substation: Substation; panel: Panel }>,
      feeders: [] as Array<{ unit: Unit; substation: Substation; panel: Panel; feeder: Feeder }>
    };

    units.forEach(unit => {
      if (unit.name.toLowerCase().includes(q) || (unit.description || '').toLowerCase().includes(q)) {
        result.units.push({ unit });
      }

      unit.substations.forEach(sub => {
        if (sub.name.toLowerCase().includes(q) || (sub.location || '').toLowerCase().includes(q)) {
          result.substations.push({ unit, substation: sub });
        }

        sub.panels.forEach(p => {
          if (p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)) {
            result.panels.push({ unit, substation: sub, panel: p });
          }

          p.feeders.forEach(f => {
            if (
              f.feederNo.toLowerCase().includes(q) ||
              f.name.toLowerCase().includes(q) ||
              f.type.toLowerCase().includes(q) ||
              f.voltageLevel.toLowerCase().includes(q) ||
              (f.additionalSettings || '').toLowerCase().includes(q)
            ) {
              result.feeders.push({ unit, substation: sub, panel: p, feeder: f });
            }
          });
        });
      });
    });

    return result;
  }, [units, homeSearchQuery]);

  // Global aggregate stats
  const stats = useMemo(() => {
    let subCount = 0;
    let panelCount = 0;
    let feederCount = 0;
    units.forEach(u => {
      subCount += u.substations.length;
      u.substations.forEach(s => {
        panelCount += s.panels.length;
        s.panels.forEach(p => {
          feederCount += p.feeders.length;
        });
      });
    });
    return { unitCount: units.length, subCount, panelCount, feederCount };
  }, [units]);

  // Handler functions for Feeder drawings & images uploads & Relay CRUD persistence actions
  const handleDrawingUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const filesArray = Array.from(files) as File[];
    let loadedDrawings: FeederDrawing[] = [];
    let filesProcessed = 0;

    filesArray.forEach((file: File, index: number) => {
      if (file.size > 10 * 1024 * 1024) {
        alert(`File "${file.name}" exceeds the 10MB limit (10MB maximum allowed per file). This file will be skipped.`);
        filesProcessed++;
        if (filesProcessed === filesArray.length && loadedDrawings.length > 0) {
          const existing = activeFeeder?.drawings || [];
          updateActiveFeeder({ drawings: [...existing, ...loadedDrawings] });
        }
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        loadedDrawings.push({
          id: 'draw_' + Date.now() + '_' + index + '_' + Math.random().toString(36).substr(2, 4),
          name: file.name,
          fileType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
          dataUrl,
          uploadedAt: new Date().toISOString()
        });
        filesProcessed++;

        if (filesProcessed === filesArray.length) {
          const existing = activeFeeder?.drawings || [];
          updateActiveFeeder({ drawings: [...existing, ...loadedDrawings] });
        }
      };
      reader.onerror = () => {
        filesProcessed++;
        if (filesProcessed === filesArray.length && loadedDrawings.length > 0) {
          const existing = activeFeeder?.drawings || [];
          updateActiveFeeder({ drawings: [...existing, ...loadedDrawings] });
        }
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const handleDeleteDrawing = (drawingId: string) => {
    if (!activeFeeder) return;
    const existing = activeFeeder.drawings || [];
    const filtered = existing.filter(d => d.id !== drawingId);
    updateActiveFeeder({ drawings: filtered });
  };

  const handleAddFuse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFeeder || !newFuseDetail.trim()) return;

    const newFuse: FeederFuse = {
      id: 'fuse_' + Date.now(),
      detail: newFuseDetail.trim(),
      rating: newFuseRating.trim(),
      useOfFuse: newFuseUse.trim(),
      sfuMccbMcbRating: (activeFeeder.type === 'ACDB' || activeFeeder.type === 'DCDB') ? newFuseSfuMccbMcbRating.trim() : undefined,
      feedingSource: (activeFeeder.type === 'ACDB' || activeFeeder.type === 'DCDB') ? newFuseFeedingSource.trim() : undefined
    };

    const existing = activeFeeder.fuses || [];
    updateActiveFeeder({ fuses: [...existing, newFuse] });

    setNewFuseDetail('');
    setNewFuseRating('6A');
    setNewFuseUse('');
    setNewFuseSfuMccbMcbRating('');
    setNewFuseFeedingSource('');
  };

  const handleDeleteFuse = (fuseId: string) => {
    if (!activeFeeder) return;
    const existing = activeFeeder.fuses || [];
    const filtered = existing.filter(f => f.id !== fuseId);
    updateActiveFeeder({ fuses: filtered });
  };



  const handleDownloadPDF = () => {
    if (!activeFeeder || !activePanel || !activeSubstation || !activeUnit) return;
    generateFeederPDF(activeFeeder, activePanel, activeSubstation, activeUnit);
  };

  const handleAddOrEditRelay = (e: FormEvent) => {
    e.preventDefault();
    if (!activeFeeder) return;

    const existingRelays = activeFeeder.relays || [];
    const modelStr = relayForm.model.trim();
    const manufacturerStr = relayForm.manufacturer.trim();
    const nameStr = relayForm.name.trim() || modelStr || manufacturerStr || 'Protection Relay';
    const combinedMakeModel = [manufacturerStr, modelStr].filter(Boolean).join(' ') || 'N/A';
    
    // Copy the current relayProtectionForm state to store inside the relay
    const protectionSettingsData = { ...relayProtectionForm };

    if (editingRelayId) {
      // Editing existing
      const revised = existingRelays.map(r => r.id === editingRelayId ? {
        ...r,
        name: nameStr,
        model: modelStr,
        manufacturer: manufacturerStr,
        makeModel: combinedMakeModel,
        settings: relayForm.settings.trim() || r.settings || 'Advanced protections configured',
        protectionSettings: protectionSettingsData
      } : r);
      updateActiveFeeder({ relays: revised });
      setEditingRelayId(null);
    } else {
      // Adding new
      const newRelay: Relay = {
        id: 'relay_' + Date.now(),
        name: nameStr,
        model: modelStr,
        manufacturer: manufacturerStr,
        makeModel: combinedMakeModel,
        settings: relayForm.settings.trim() || 'Advanced protections configured',
        protectionSettings: protectionSettingsData
      };
      updateActiveFeeder({ relays: [...existingRelays, newRelay] });
    }

    setRelayForm({ name: '', model: '', manufacturer: '', makeModel: '', settings: '' });
    setRelayProtectionForm({ ...initialRelayProtectionState });
    setIsAddingRelay(false);
  };

  const handleSaveMbDetail = (e?: React.FormEvent, addAnother: boolean = false) => {
    if (e) e.preventDefault();
    if (!activeFeeder || !mbForm.protectionCtDetail.trim() || !mbForm.tbNo.trim()) return;

    const existingDetails = activeFeeder.marshallingBoxDetails || [];
    const newItem: MarshallingBoxItem = {
      id: editingMbId || ('mb_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6)),
      protectionCtDetail: mbForm.protectionCtDetail.trim(),
      tbNo: mbForm.tbNo.trim()
    };

    let updatedDetails: MarshallingBoxItem[];
    if (editingMbId) {
      updatedDetails = existingDetails.map(item => item.id === editingMbId ? newItem : item);
    } else {
      updatedDetails = [...existingDetails, newItem];
    }

    updateActiveFeeder({ marshallingBoxDetails: updatedDetails, marshallingBoxAvailable: 'Yes' });

    setMbForm({ protectionCtDetail: '', tbNo: '' });
    setIsCustomMbDetail(false);
    setEditingMbId(null);
  };

  const handleEditMbDetail = (item: MarshallingBoxItem) => {
    setMbForm({
      protectionCtDetail: item.protectionCtDetail,
      tbNo: item.tbNo
    });
    setIsCustomMbDetail(!MARSHALLING_BOX_PROTECTION_OPTIONS.includes(item.protectionCtDetail));
    setEditingMbId(item.id);
  };

  const handleDeleteMbDetail = (id: string) => {
    if (!activeFeeder) return;
    const existing = activeFeeder.marshallingBoxDetails || [];
    const filtered = existing.filter(item => item.id !== id);
    updateActiveFeeder({ marshallingBoxDetails: filtered });
  };

  // Auto Changeover (ACO) Handlers
  const getFeederAcoItems = (feeder: Feeder): AutoChangeoverCheckItem[] => {
    if (feeder.acoCheckItems && feeder.acoCheckItems.length > 0) {
      const existingMap = new Map(feeder.acoCheckItems.map(item => [item.id, item]));
      return DEFAULT_ACO_CHECK_ITEMS.map(defItem => {
        const existing = existingMap.get(defItem.id);
        if (existing) {
          return { ...existing, description: defItem.description };
        }
        return {
          id: defItem.id,
          description: defItem.description,
          checked: false,
          foundOkay: false
        };
      });
    }
    return DEFAULT_ACO_CHECK_ITEMS.map(item => ({
      id: item.id,
      description: item.description,
      checked: false,
      foundOkay: false
    }));
  };

  const handleToggleAcoCheckItem = (itemId: string, field: 'checked' | 'foundOkay') => {
    if (!activeFeeder) return;
    const currentItems = getFeederAcoItems(activeFeeder);
    const updated = currentItems.map(item => {
      if (item.id === itemId) {
        const nextVal = !item[field];
        if (field === 'foundOkay' && nextVal && !item.checked) {
          return { ...item, checked: true, foundOkay: true };
        }
        if (field === 'checked' && !nextVal && item.foundOkay) {
          return { ...item, checked: false, foundOkay: false };
        }
        return { ...item, [field]: nextVal };
      }
      return item;
    });
    updateActiveFeeder({ acoCheckItems: updated, acoChecked: 'Yes' });
  };

  const handleSetAcoChecked = (val: 'Yes' | 'No' | '') => {
    if (!activeFeeder) return;
    if (val === 'Yes' && (!activeFeeder.acoCheckItems || activeFeeder.acoCheckItems.length === 0)) {
      const defaultItems = DEFAULT_ACO_CHECK_ITEMS.map(item => ({
        id: item.id,
        description: item.description,
        checked: false,
        foundOkay: false
      }));
      const todayStr = new Date().toISOString().split('T')[0];
      updateActiveFeeder({
        acoChecked: 'Yes',
        acoCheckDate: activeFeeder.acoCheckDate || todayStr,
        acoCheckItems: defaultItems
      });
    } else {
      updateActiveFeeder({ acoChecked: val });
    }
  };

  const handleSetAcoCheckDate = (dateVal: string) => {
    if (!activeFeeder) return;
    updateActiveFeeder({ acoCheckDate: dateVal });
  };

  const handleBulkAcoAction = (action: 'checkAll' | 'okayAll' | 'resetAll') => {
    if (!activeFeeder) return;
    const currentItems = getFeederAcoItems(activeFeeder);
    const updated = currentItems.map(item => {
      if (action === 'checkAll') return { ...item, checked: true };
      if (action === 'okayAll') return { ...item, checked: true, foundOkay: true };
      return { ...item, checked: false, foundOkay: false };
    });
    updateActiveFeeder({ acoCheckItems: updated, acoChecked: 'Yes' });
  };



  const handleStartEditRelay = (relay: Relay) => {
    setEditingRelayId(relay.id);
    setRelayForm({
      name: relay.name || '',
      model: relay.model || '',
      manufacturer: relay.manufacturer || '',
      makeModel: relay.makeModel || '',
      settings: relay.settings || ''
    });

    const rp = relay.protectionSettings || {};
    setRelayProtectionForm({
      ctRatio: rp.ctRatio || '',
      phaseCtRatio: rp.phaseCtRatio || '',
      earthCtRatio: rp.earthCtRatio || '',
      ptRatio: rp.ptRatio || '',
      cbctAvailable: !!rp.cbctAvailable,
      cbctCtRatio: rp.cbctCtRatio || '',
      cbctSetting: rp.cbctSetting || '',
      cbctTimeDelay: rp.cbctTimeDelay || '',
      overcurrentStage1: {
        pickupCurrentAmps: rp.overcurrentStage1?.pickupCurrentAmps || '',
        curveType: rp.overcurrentStage1?.curveType || 'DT',
        tms: rp.overcurrentStage1?.tms || '',
        timeDelay: rp.overcurrentStage1?.timeDelay || ''
      },
      overcurrentStage2: {
        pickupCurrentAmps: rp.overcurrentStage2?.pickupCurrentAmps || '',
        curveType: rp.overcurrentStage2?.curveType || 'DT',
        tms: rp.overcurrentStage2?.tms || '',
        timeDelay: rp.overcurrentStage2?.timeDelay || ''
      },
      earthFaultStage1: {
        pickupCurrentAmps: rp.earthFaultStage1?.pickupCurrentAmps || '',
        curveType: rp.earthFaultStage1?.curveType || 'DT',
        tms: rp.earthFaultStage1?.tms || '',
        timeDelay: rp.earthFaultStage1?.timeDelay || ''
      },
      earthFaultStage2: {
        pickupCurrentAmps: rp.earthFaultStage2?.pickupCurrentAmps || '',
        curveType: rp.earthFaultStage2?.curveType || 'DT',
        tms: rp.earthFaultStage2?.tms || '',
        timeDelay: rp.earthFaultStage2?.timeDelay || ''
      },
      undervoltagePickup: rp.undervoltagePickup || '',
      undervoltageTimeDelay: rp.undervoltageTimeDelay || '',
      undervoltagePtMcbBlocking: rp.undervoltagePtMcbBlocking || '',
      intertripType: rp.intertripType || '',
      intertripTbDetail: rp.intertripTbDetail || '',
      intertripRelayName: rp.intertripRelayName || '',
      processTripAvailable: rp.processTripAvailable || '',
      processTripType: rp.processTripType || '',
      processTripTbDetail: rp.processTripTbDetail || '',
      processTripRelayName: rp.processTripRelayName || '',
      digitalInputs: rp.digitalInputs || [],
      digitalOutputs: rp.digitalOutputs || [],
      ledDetails: rp.ledDetails || [],
      thermalPickup: rp.thermalPickup || '',
      thermalTimeConstant: rp.thermalTimeConstant || '',
      thermalTimeDelay: rp.thermalTimeDelay || '',
      negativeSequencePickup: rp.negativeSequencePickup || '',
      negativeSequenceTimeDelay: rp.negativeSequenceTimeDelay || '',
      stallPickup: rp.stallPickup || '',
      stallTimeDelay: rp.stallTimeDelay || '',
      lockedRotorPickup: rp.lockedRotorPickup || '',
      lockedRotorTimeDelay: rp.lockedRotorTimeDelay || '',
      stabilizingResistanceAvailable: !!rp.stabilizingResistanceAvailable,
      stabilizingResistanceUsedFor: rp.stabilizingResistanceUsedFor || '',
      stabilizingResistanceRating: rp.stabilizingResistanceRating || ''
    });

    setIsAddingRelay(true);
  };

  const handleDeleteRelay = (relayId: string) => {
    if (!activeFeeder) return;
    const existing = activeFeeder.relays || [];
    updateActiveFeeder({ relays: existing.filter(r => r.id !== relayId) });
  };

  const handleSaveProtectionSettings = (e: FormEvent) => {
    e.preventDefault();
    if (!activeFeeder) return;
    updateActiveFeeder({
      protectionSettings: protectionForm
    });
    alert("Instrument Transformers and Feeder Protection settings successfully saved.");
  };

  return (
    <div className="space-y-6">
      
      {/* -------------------- 1. HOMEPAGE VIEW -------------------- */}
      {view.type === 'home' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
          
          {/* Welcome Banner + Global Search */}
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-6 sm:p-8 md:p-10 shadow-2xl">
            {/* Background glowing effects */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-[80px] pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-orange-600/10 rounded-full blur-[80px] pointer-events-none"></div>

            <div className="relative z-10 max-w-4xl space-y-6">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-4 flex-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-[10px] font-bold text-blue-400 font-mono tracking-widest uppercase">
                    ⚡ IOCL Mathura Refinery Asset Registry
                  </span>
                  <h1 className="text-2xl sm:text-3.5xl font-extrabold text-white tracking-tight leading-tight">
                    IOCL Mathura Substation Asset Manager <br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300">Relay, SCADA & Feeder Configuration Database</span>
                  </h1>
                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-2xl font-sans">
                    Search, audit, and organize protection relays, breaker panels, outgoing transformers, and feeder configurations across all refining units offline or synced to cloud registries.
                  </p>
                </div>
                <div className="flex-shrink-0 bg-white p-3 sm:p-4 rounded-2xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300 self-center md:self-auto">
                  <IndianOilLogo className="w-16 h-20 sm:w-20 sm:h-24" />
                </div>
              </div>

              {/* Master Search Bar (Searches of any unit, substation, panel, feeder, word) */}
              <div className="relative pt-2 max-w-xl">
                <Search className="absolute left-4 top-5.5 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Ask or search by Unit, Substation name, panel name, feeder tag, or rating details..."
                  value={homeSearchQuery}
                  onChange={(e) => setHomeSearchQuery(e.target.value)}
                  className="w-full bg-slate-950/90 border border-white/15 hover:border-blue-500/35 focus:border-blue-500/80 rounded-2xl pl-12 pr-4 py-3.5 text-xs sm:text-sm text-white focus:outline-none shadow-xl transition-all font-sans placeholder-slate-500"
                />
                {homeSearchQuery && (
                  <button
                    onClick={() => setHomeSearchQuery('')}
                    className="absolute right-4 top-5.5 text-slate-400 hover:text-white font-mono text-[11px] font-bold"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quick Aggregate stats strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="backdrop-blur-md bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center gap-3.5 shadow-lg">
              <div className="p-3 bg-white/10 rounded-xl text-blue-400">
                <Factory className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <span className="block text-slate-500 text-[10px] uppercase font-mono tracking-wider">Refinery Units</span>
                <span className="text-white font-extrabold text-lg sm:text-2xl tracking-tight">{stats.unitCount}</span>
              </div>
            </div>

            <div className="backdrop-blur-md bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center gap-3.5 shadow-lg">
              <div className="p-3 bg-white/10 rounded-xl text-blue-400">
                <Zap className="w-5 h-5 animate-pulse" />
              </div>
              <div className="space-y-0.5">
                <span className="block text-slate-500 text-[10px] uppercase font-mono tracking-wider">Substations</span>
                <span className="text-white font-extrabold text-lg sm:text-2xl tracking-tight">{stats.subCount}</span>
              </div>
            </div>

            <div className="backdrop-blur-md bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center gap-3.5 shadow-lg">
              <div className="p-3 bg-white/10 rounded-xl text-blue-400">
                <Cpu className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <span className="block text-slate-500 text-[10px] uppercase font-mono tracking-wider">Control Panels</span>
                <span className="text-white font-extrabold text-lg sm:text-2xl tracking-tight">{stats.panelCount}</span>
              </div>
            </div>

            <div className="backdrop-blur-md bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center gap-3.5 shadow-lg">
              <div className="p-3 bg-white/10 rounded-xl text-blue-400">
                <Sliders className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <span className="block text-slate-500 text-[10px] uppercase font-mono tracking-wider">Feeders / Relays</span>
                <span className="text-white font-extrabold text-lg sm:text-2xl tracking-tight">{stats.feederCount}</span>
              </div>
            </div>
          </div>

          {/* If Search is ACTIVE, list Global Search Results */}
          {homeSearchQuery.trim() && globalSearchResults && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-widest font-mono text-slate-300">
                  Global Search Matches ({
                    globalSearchResults.units.length +
                    globalSearchResults.substations.length +
                    globalSearchResults.panels.length +
                    globalSearchResults.feeders.length
                  })
                </h2>
                <span className="text-[10px] text-blue-400 font-mono italic">Click on any match to navigate inside its details page</span>
              </div>

              {(globalSearchResults.units.length === 0 &&
                globalSearchResults.substations.length === 0 &&
                globalSearchResults.panels.length === 0 &&
                globalSearchResults.feeders.length === 0) ? (
                <div className="p-12 text-center rounded-2xl border border-dashed border-white/10 text-slate-500 text-sm">
                  No registrar records match "{homeSearchQuery}". Try spelling other identifiers like "Panel", "FLC", or "11kV".
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  
                  {/* Unit Matches */}
                  {globalSearchResults.units.map((match) => (
                    <div
                      key={match.unit.id}
                      onClick={() => setView({ type: 'substations', unitId: match.unit.id })}
                      className="p-4 bg-slate-900/40 hover:bg-slate-900/80 border border-white/10 hover:border-orange-500/30 cursor-pointer rounded-2xl transition-all relative overflow-hidden group flex items-start gap-3.5"
                    >
                      <div className="p-2.5 bg-orange-500/10 border border-orange-500/20 text-orange-400 rounded-xl">
                        <Factory className="w-4 h-4" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] font-mono uppercase bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded">Plant Unit</span>
                        <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-orange-300 transition-colors">{match.unit.name}</h3>
                        <p className="text-slate-450 text-[11px] font-sans truncate pr-4">{match.unit.description || 'Power refinery plant division'}</p>
                      </div>
                    </div>
                  ))}

                  {/* Substation Matches */}
                  {globalSearchResults.substations.map(({ unit, substation }) => (
                    <div
                      key={substation.id}
                      onClick={() => setView({ type: 'panels', unitId: unit.id, subId: substation.id })}
                      className="p-4 bg-slate-900/40 hover:bg-slate-900/80 border border-white/10 hover:border-blue-500/30 cursor-pointer rounded-2xl transition-all relative overflow-hidden group flex items-start gap-3.5"
                    >
                      <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
                        <Zap className="w-4 h-4 animate-pulse" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap gap-1 items-center">
                          <span className="text-[9px] font-mono uppercase bg-blue-500/10 text-blue-450 px-1.5 py-0.5 rounded">Substation</span>
                          <span className="text-[8px] font-mono text-slate-500 font-bold tracking-tight">inside {unit.name}</span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-blue-300 transition-colors">{substation.name}</h3>
                        <p className="text-slate-450 text-[11px] font-sans truncate">Yard Area: {substation.location || 'Local Grid Block'}</p>
                      </div>
                    </div>
                  ))}

                  {/* Panel Matches */}
                  {globalSearchResults.panels.map(({ unit, substation, panel }) => (
                    <div
                      key={panel.id}
                      onClick={() => setView({ type: 'feeders', unitId: unit.id, subId: substation.id, panelId: panel.id })}
                      className="p-4 bg-slate-900/40 hover:bg-slate-900/80 border border-white/10 hover:border-emerald-500/30 cursor-pointer rounded-2xl transition-all relative overflow-hidden group flex items-start gap-3.5"
                    >
                      <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                        <Cpu className="w-4 h-4" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap gap-1 items-center">
                          <span className="text-[9px] font-mono uppercase bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded">Control Panel</span>
                          <span className="text-[8px] font-mono text-slate-500 pl-1">Path: {unit.name} &gt; {substation.name}</span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">{panel.name}</h3>
                        <p className="text-slate-450 text-[11px] font-sans truncate">{panel.description || 'Control protection breaker switch configuration'}</p>
                      </div>
                    </div>
                  ))}

                  {/* Feeder Matches */}
                  {globalSearchResults.feeders.map(({ unit, substation, panel, feeder }) => (
                    <div
                      key={feeder.id}
                      onClick={() => {
                        setView({ type: 'feeder_detail', unitId: unit.id, subId: substation.id, panelId: panel.id, feederId: feeder.id });
                      }}
                      className="p-4 bg-slate-900/40 hover:bg-slate-900/80 border border-white/10 hover:border-red-500/30 cursor-pointer rounded-2xl transition-all relative overflow-hidden group flex items-start gap-3.5"
                    >
                      <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl">
                        <Sliders className="w-4 h-4" />
                      </div>
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap gap-1 items-center justify-between">
                          <div className="flex gap-1 items-center">
                            <span className="text-[9px] font-mono uppercase bg-red-500/10 text-red-400 px-1.5 py-0.5 rounded">Protection Feeder</span>
                            <span className="text-slate-500 text-[8px] font-mono font-bold">{feeder.voltageLevel}</span>
                          </div>
                          <span className="text-slate-600 font-mono text-[8px]">{feeder.type}</span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-red-300 transition-colors">
                          [{feeder.feederNo}] {feeder.name}
                        </h3>
                        <span className="text-[9.5px] font-mono text-slate-400 block truncate">
                          At: {unit.name} &gt; {substation.name} &gt; {panel.name}
                        </span>
                      </div>
                    </div>
                  ))}

                </div>
              )}
            </div>
          )}

          {/* Primary View: List of Added Refinery Units */}
          {!homeSearchQuery.trim() && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Factory className="w-4 h-4 text-orange-400" />
                  <h2 className="text-xs font-bold uppercase tracking-widest font-mono text-white">
                    IOCL Mathura Plant Units ({units.length})
                  </h2>
                </div>

                {isEditor && (
                  <button
                    onClick={openCreateUnit}
                    className="px-4 py-2 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-mono text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-lg shadow-orange-950/40 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-white" />
                    <span>Add Unit</span>
                  </button>
                )}
              </div>

              {units.length === 0 ? (
                <div className="py-16 text-center rounded-2xl border border-dashed border-white/10 bg-slate-900/20 text-slate-500 text-sm">
                  Welcome to IndianOil Substation registry! Please enter editor mode to catalog your first Plant Unit.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {units.map((unit) => {
                    const substationsCount = unit.substations.length;
                    const panelsCount = unit.substations.reduce((acc, s) => acc + s.panels.length, 0);
                    const feedersCount = unit.substations.reduce(
                      (acc, s) => acc + s.panels.reduce((panelAcc, p) => panelAcc + p.feeders.length, 0),
                      0
                    );

                    return (
                      <div
                        key={unit.id}
                        onClick={() => setView({ type: 'substations', unitId: unit.id })}
                        className="backdrop-blur-md bg-white/5 border border-white/10 hover:border-blue-500/30 hover:bg-white/10 rounded-2xl p-5 shadow-xl transition-all hover:-translate-y-1 relative group cursor-pointer overflow-hidden flex flex-col justify-between"
                      >
                        {/* Upper Header details */}
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div className="p-2 bg-orange-600/10 border border-orange-500/20 text-orange-400 rounded-xl">
                              <Factory className="w-4 h-4" />
                            </div>
                            
                            {isEditor && (
                              <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditUnit(unit);
                                  }}
                                  title="Edit Unit Name"
                                  className="p-1.5 hover:bg-white/15 text-slate-300 hover:text-white rounded-lg transition-colors border border-transparent hover:border-white/5"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteUnit(unit.id, unit.name);
                                  }}
                                  title="Delete Unit"
                                  className="p-1.5 hover:bg-white/15 text-slate-300 hover:text-red-400 rounded-lg transition-colors border border-transparent hover:border-white/5"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="space-y-1">
                            <h3 className="text-sm font-bold text-white tracking-tight group-hover:text-blue-300 transition-colors uppercase">
                              {unit.name}
                            </h3>
                            <p className="text-slate-400 text-xs line-clamp-3 leading-relaxed font-sans min-h-[48px]">
                              {unit.description || 'Industrial processing unit division, cataloguing electric grids and panel breakers.'}
                            </p>
                          </div>
                        </div>

                        {/* Lower Statistics strip */}
                        <div className="mt-5 pt-4 border-t border-white/5 grid grid-cols-3 gap-1.5 font-mono text-center text-[10px]">
                          <div className="bg-black/30 rounded-xl p-2 border border-white/5">
                            <span className="block text-slate-500 text-[8px] uppercase tracking-wider font-bold">Substations</span>
                            <span className="text-white font-extrabold text-xs">{substationsCount}</span>
                          </div>
                          <div className="bg-black/30 rounded-xl p-2 border border-white/5">
                            <span className="block text-slate-500 text-[8px] uppercase tracking-wider font-bold">Breakers</span>
                            <span className="text-white font-extrabold text-xs">{panelsCount}</span>
                          </div>
                          <div className="bg-black/30 rounded-xl p-2 border border-white/5">
                            <span className="block text-slate-500 text-[8px] uppercase tracking-wider font-bold">Feeders</span>
                            <span className="text-white font-extrabold text-xs">{feedersCount}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>
      )}

      {/* -------------------- 2. SUBSTATIONS LIST VIEW -------------------- */}
      {view.type === 'substations' && activeUnit && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Breadcrumb row */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-500">
              <button
                onClick={() => setView({ type: 'home' })}
                className="hover:text-blue-400 flex items-center gap-1"
              >
                <Home className="w-3 h-3" /> IOCL-MRSS Home
              </button>
              <span>/</span>
              <span className="text-slate-300">{activeUnit.name}</span>
            </div>

            <button
              onClick={() => setView({ type: 'home' })}
              className="px-3 py-1.5 text-xs bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-slate-300 flex items-center gap-1 font-mono transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </button>
          </div>

          {/* Plant Unit Details details block */}
          <div className="backdrop-blur-md bg-orange-600/[0.03] border border-orange-500/20 p-6 rounded-2xl relative overflow-hidden">
            <div className="absolute right-0 top-0 h-40 w-40 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <span className="text-[10px] font-mono tracking-widest font-extrabold text-orange-400 uppercase bg-orange-500/10 px-2 py-0.5 rounded">
                  Plant Unit Explorer
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight uppercase">{activeUnit.name}</h1>
                <p className="text-slate-300 text-xs leading-relaxed font-sans">
                  {activeUnit.description || 'This plant unit controls refinery processing columns. Check active substations, outdoor switchyards, and motor control panels below.'}
                </p>
              </div>

              {isEditor && (
                <button
                  onClick={openCreateSub}
                  className="xl:self-center px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 text-white font-mono text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-lg shadow-blue-900/30 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer h-fit"
                >
                  <Plus className="w-4 h-4" /> Add Substation
                </button>
              )}
            </div>
          </div>

          {/* Substations Cards matching clicked Unit */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest font-mono text-slate-400">
              Registered Grid Substations ({activeUnit.substations.length})
            </h3>

            {activeUnit.substations.length === 0 ? (
              <div className="py-20 text-center rounded-2xl border border-dashed border-white/10 bg-slate-900/10 text-slate-550 text-xs">
                No active grid substations are registered inside this unit. Click "Add Substation" above in editor mode.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeUnit.substations.map((sub) => {
                  const panelsCount = sub.panels.length;
                  const feedersCount = sub.panels.reduce((acc, p) => acc + p.feeders.length, 0);

                  return (
                    <div
                      key={sub.id}
                      onClick={() => setView({ type: 'panels', unitId: activeUnit.id, subId: sub.id })}
                      className="backdrop-blur-md bg-white/5 border border-white/10 hover:border-blue-500/30 hover:bg-white/10 rounded-2xl p-5 shadow-xl transition-all relative group cursor-pointer"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl group-hover:scale-110 transition-transform">
                            <Zap className="w-4 h-4 animate-pulse" />
                          </div>
                          <div>
                            <span className="text-[9px] font-mono uppercase bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded font-bold tracking-wider">
                              Grid Substation
                            </span>
                            <h3 className="text-sm font-bold text-white mt-1 uppercase group-hover:text-blue-300 transition-colors">
                              {sub.name}
                            </h3>
                          </div>
                        </div>

                        {isEditor && (
                          <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditSub(sub);
                              }}
                              className="p-1 px-2 hover:bg-white/10 text-slate-300 hover:text-white rounded transition-colors"
                            >
                              <Edit3 className="w-3 h-3 text-blue-400" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSub(sub.id, sub.name);
                              }}
                              className="p-1 px-2 hover:bg-white/10 text-slate-300 hover:text-red-400 rounded transition-colors"
                            >
                              <Trash2 className="w-3 h-3 text-red-500" />
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="mt-3.5 text-slate-400 text-xs font-sans">
                        Yard Location: <span className="text-white font-medium">{sub.location || 'Local Refining Block'}</span>
                      </p>

                      <div className="mt-5 pt-4 border-t border-white/5 grid grid-cols-2 gap-3 text-center text-[10px] font-mono">
                        <div className="bg-black/30 p-2 border border-white/5 rounded-xl">
                          <span className="block text-slate-550 text-[8px] uppercase tracking-wider font-bold">Relay Panels</span>
                          <span className="text-white font-extrabold text-xs">{panelsCount}</span>
                        </div>
                        <div className="bg-black/30 p-2 border border-white/5 rounded-xl">
                          <span className="block text-slate-550 text-[8px] uppercase tracking-wider font-bold">Feeders Listed</span>
                          <span className="text-white font-extrabold text-xs">{feedersCount}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}

      {/* -------------------- 3. CONTROL PANELS LIST VIEW -------------------- */}
      {view.type === 'panels' && activeUnit && activeSubstation && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Breadcrumb Navigator */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
              <button
                onClick={() => setView({ type: 'home' })}
                className="hover:text-blue-400 flex items-center gap-1"
              >
                <Home className="w-3 h-3" /> IOCL-MRSS Home
              </button>
              <span>/</span>
              <button
                onClick={() => setView({ type: 'substations', unitId: activeUnit.id })}
                className="hover:text-blue-400"
              >
                {activeUnit.name}
              </button>
              <span>/</span>
              <span className="text-slate-300">{activeSubstation.name}</span>
            </div>

            <button
              onClick={() => setView({ type: 'substations', unitId: activeUnit.id })}
              className="px-3 py-1.5 text-xs bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-slate-300 flex items-center gap-1 font-mono transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Substations
            </button>
          </div>

          {/* Substation profile head */}
          <div className="backdrop-blur-md bg-blue-600/[0.03] border border-blue-500/20 p-6 rounded-2xl relative overflow-hidden">
            <div className="absolute right-0 top-0 h-40 w-40 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <span className="text-[10px] font-mono tracking-widest font-extrabold text-blue-400 uppercase bg-blue-500/10 px-2 py-0.5 rounded">
                  Substation Terminal Overview
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight uppercase">{activeSubstation.name}</h1>
                <p className="text-slate-300 text-xs font-sans mb-1">
                  Plant Grid Unit: <b className="text-slate-100">{activeUnit.name}</b> &nbsp;|&nbsp; Location Area: <b className="text-slate-100">{activeSubstation.location || 'Local Block'}</b>
                </p>
              </div>

              {isEditor && (
                <button
                  onClick={openCreatePanel}
                  className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-mono text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-lg shadow-emerald-900/30 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer h-fit"
                >
                  <Plus className="w-4 h-4" /> Add Air/Gas Breakers Panel
                </button>
              )}
            </div>
          </div>

          {/* Grid of Control Panels Inside this Substation */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest font-mono text-slate-400">
              Active Control & Feeder Breaker Panels ({activeSubstation.panels.length})
            </h3>

            {activeSubstation.panels.length === 0 ? (
              <div className="py-20 text-center rounded-2xl border border-dashed border-white/10 bg-slate-900/10 text-slate-550 text-xs">
                No active control breaker panels registered. Create a panel using the button above.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeSubstation.panels.map((panel) => {
                  return (
                    <div
                      key={panel.id}
                      onClick={() => setView({
                        type: 'feeders',
                        unitId: activeUnit.id,
                        subId: activeSubstation.id,
                        panelId: panel.id
                      })}
                      className="backdrop-blur-md bg-white/5 border border-white/10 hover:border-emerald-500/30 hover:bg-white/10 rounded-2xl p-5 shadow-xl transition-all relative group cursor-pointer flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl group-hover:rotate-6 transition-transform">
                            <Cpu className="w-4 h-4" />
                          </div>

                          {isEditor && (
                            <div className="flex items-center gap-1 opacity-65 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditPanel(panel);
                                }}
                                className="p-1 hover:bg-white/10 text-slate-300 hover:text-white rounded"
                              >
                                <Edit3 className="w-3 h-3 text-blue-400" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeletePanel(panel.id, panel.name);
                                }}
                                className="p-1 hover:bg-white/10 text-slate-300 hover:text-red-400 rounded"
                              >
                                <Trash2 className="w-3 h-3 text-red-550" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-white uppercase group-hover:text-emerald-300 transition-colors">
                            {panel.name}
                          </h3>
                          <p className="text-slate-400 text-xs line-clamp-3 leading-relaxed min-h-[48px]">
                            {panel.description || 'Controls relays, differential breaker settings, and secondary switchgears.'}
                          </p>

                          {(panel.controlSupplyType || panel.dualSourceProvided || panel.changeoverAvailable) && (
                            <div className="flex flex-wrap gap-1.5 pt-2">
                              {panel.controlSupplyType && (
                                <span className="text-[8.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 uppercase">
                                  Ctrl: {panel.controlSupplyType}
                                </span>
                              )}
                              {panel.dualSourceProvided && (
                                <span className="text-[8.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 uppercase">
                                  Dual Source
                                </span>
                              )}
                              {panel.controlSupplyType === 'DC' && panel.diodeORingProvided && (
                                <span className="text-[8.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500/10 border border-purple-500/20 text-purple-400 uppercase">
                                  Diode O-Ring
                                </span>
                              )}
                              {panel.changeoverAvailable && (
                                <span className="text-[8.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-teal-500/10 border border-teal-500/20 text-teal-400 uppercase">
                                  Changeover
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 pt-4.5 border-t border-white/5 flex items-center justify-between font-mono text-[10px]">
                        <span className="text-slate-500">Protection Feeders :</span>
                        <span className="bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded font-extrabold text-emerald-400 text-xs">
                          {panel.feeders.length} Active
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}

      {/* -------------------- 4. PROTECTION FEEDERS DETAIL VIEW -------------------- */}
      {view.type === 'feeders' && activeUnit && activeSubstation && activePanel && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Breadcrumbs */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
              <button
                onClick={() => setView({ type: 'home' })}
                className="hover:text-blue-400 flex items-center gap-1"
              >
                <Home className="w-3 h-3" /> IOCL-MRSS Home
              </button>
              <span>/</span>
              <button
                onClick={() => setView({ type: 'substations', unitId: activeUnit.id })}
                className="hover:text-blue-400"
              >
                {activeUnit.name}
              </button>
              <span>/</span>
              <button
                onClick={() => setView({ type: 'panels', unitId: activeUnit.id, subId: activeSubstation.id })}
                className="hover:text-blue-400"
              >
                {activeSubstation.name}
              </button>
              <span>/</span>
              <span className="text-slate-300">{activePanel.name}</span>
            </div>

            <button
              onClick={() => setView({ type: 'panels', unitId: activeUnit.id, subId: activeSubstation.id })}
              className="px-3 py-1.5 text-xs bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-slate-300 flex items-center gap-1 font-mono transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Panels
            </button>
          </div>

          {/* active Breaker panel info */}
          <div className="backdrop-blur-md bg-emerald-600/[0.03] border border-emerald-500/20 p-5 sm:p-6 rounded-2xl relative overflow-hidden">
            <div className="absolute right-0 top-0 h-40 w-40 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono tracking-widest font-extrabold text-emerald-400 uppercase bg-emerald-500/10 px-2 py-0.5 rounded">
                    ⚡ Breaker Control Panel Settings
                  </span>
                  <span className="text-slate-500 font-mono text-[9px]">ID: {activePanel.id}</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight uppercase">{activePanel.name}</h1>
                <p className="text-slate-300 text-xs font-sans">
                  {activePanel.description || 'Breaker control panel listing primary incoming, outgoing, buscouplers, and motoring protection values.'}
                </p>
                <div className="text-[10.5px] font-mono text-slate-450 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                  <span>Unit: <b className="text-slate-200">{activeUnit.name}</b></span>
                  <span>|</span>
                  <span>Substation: <b className="text-slate-200">{activeSubstation.name}</b></span>
                  {activePanel.controlSupplyType && (
                    <>
                      <span>|</span>
                      <span>Control Supply: <b className="text-blue-400">{activePanel.controlSupplyType}</b></span>
                    </>
                  )}
                  {activePanel.dualSourceProvided !== undefined && (
                    <>
                      <span>|</span>
                      <span>Dual Source: <b className="text-blue-400">{activePanel.dualSourceProvided ? 'Yes' : 'No'}</b></span>
                    </>
                  )}
                  {activePanel.controlSupplyType === 'DC' && activePanel.diodeORingProvided !== undefined && (
                    <>
                      <span>|</span>
                      <span>Diode O-Ring: <b className="text-blue-400">{activePanel.diodeORingProvided ? 'Yes' : 'No'}</b></span>
                    </>
                  )}
                  {activePanel.changeoverAvailable !== undefined && (
                    <>
                      <span>|</span>
                      <span>Changeover: <b className="text-blue-400">{activePanel.changeoverAvailable ? 'Yes' : 'No'}</b></span>
                    </>
                  )}
                </div>
              </div>

              {isEditor && (
                <button
                  onClick={openCreateFeeder}
                  className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Feeder
                </button>
              )}
            </div>
          </div>

          {/* Internal Feeder Query Toolbar */}
          <div className="backdrop-blur-md bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4 shadow-lg justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                type="text"
                placeholder="Query feeder no, tags, ratings..."
                value={feederSearchQuery}
                onChange={(e) => setFeederSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500/50"
              />
            </div>


          </div>

          {/* Feeders Cards and Detail logs */}
          {filteredLocalFeeders.length === 0 ? (
            <div className="py-20 text-center rounded-2xl border border-dashed border-white/10 bg-slate-900/10 text-slate-500 text-xs">
              No protection feeders match your search query or filters inside this breaker panel.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6">
              {filteredLocalFeeders.map((feeder) => {
                const isMotor = feeder.type === 'Motor Feeder';
                return (
                  <div
                    key={feeder.id}
                    onClick={() => setView({ type: 'feeder_detail', unitId: activeUnit.id, subId: activeSubstation.id, panelId: activePanel.id, feederId: feeder.id })}
                    className="backdrop-blur-md bg-slate-950/45 border border-white/10 hover:border-blue-500/40 p-5 rounded-2xl shadow-xl flex flex-col justify-between group transition-all duration-200 cursor-pointer hover:bg-white/[0.01] hover:-translate-y-0.5"
                  >
                    <div>
                      {/* Feeder Identifier / badge */}
                      <div className="flex items-start justify-between border-b border-white/10 pb-3 mb-3.5">
                        <div className="space-y-0.5">
                          <span className="text-[9px] font-mono text-slate-500 font-bold uppercase tracking-wide">Circuit Tag</span>
                          <h3 className="text-sm font-bold text-white font-mono tracking-wide">{feeder.feederNo}</h3>
                        </div>

                        <span className={`px-2.5 py-0.5 rounded text-[9px] font-mono font-bold border ${getFeederTypeBadgeClass(feeder.type)}`}>
                          {feeder.type}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h4 className="text-xs font-bold text-slate-200 uppercase tracking-tight">{feeder.name}</h4>
                        
                        <div className="mt-2 text-[10.5px] font-mono text-slate-400 flex items-center gap-1.5">
                          <Gauge className="w-3.5 h-3.5 text-blue-400" />
                          <span>Voltage Level: </span>
                          <span className="text-white font-extrabold">{feeder.voltageLevel}</span>
                        </div>

                        {/* Amps / kw ratings */}
                        <div className="mt-4 bg-black/45 border border-white/5 p-3 rounded-xl grid grid-cols-2 gap-4 text-center">
                          {isMotor ? (
                            <>
                              <div>
                                <span className="block text-[8px] uppercase font-mono text-slate-500 font-bold">FLC rating</span>
                                <span className="text-red-400 font-extrabold text-xs">{feeder.flc || 'N/A'}</span>
                              </div>
                              <div className="border-l border-white/10">
                                <span className="block text-[8px] uppercase font-mono text-slate-550 font-bold">KW Rating</span>
                                <span className="text-white font-extrabold text-xs">{feeder.kwRating ? `${feeder.kwRating} kW` : 'N/A'}</span>
                              </div>
                            </>
                          ) : (feeder.type === 'Bus PT' || feeder.type === 'Line PT') ? (
                            <div className="col-span-2 text-left font-mono text-[10px] space-y-1.5">
                              <div>
                                <span className="text-slate-500 font-bold uppercase text-[8px] block">PT Protection Details</span>
                                <div className="grid grid-cols-2 gap-1 mt-0.5">
                                  <div>Primary: <span className="text-blue-400 font-bold">{feeder.ptPrimaryType || 'N/A'}{feeder.ptPrimaryType === 'MCB' && feeder.ptPrimaryMcbRating ? ` (${feeder.ptPrimaryMcbRating})` : ''}</span></div>
                                  <div>Secondary: <span className="text-blue-400 font-bold">{feeder.ptSecondaryType || 'N/A'}{feeder.ptSecondaryType === 'MCB' && feeder.ptSecondaryMcbRating ? ` (${feeder.ptSecondaryMcbRating})` : ''}</span></div>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-1 pt-1 border-t border-white/5 text-[9px] text-slate-400">
                                <div>Blocking: <span className="text-emerald-400 font-bold">{feeder.ptMcbBlockingAvailable || 'N/A'}</span></div>
                                <div>Fuse Failure: <span className="text-teal-400 font-bold">{feeder.ptFuseFailureRelayAvailable || 'N/A'}</span></div>
                              </div>
                            </div>
                          ) : feeder.type === 'UPS' ? (
                            <>
                              <div>
                                <span className="block text-[8px] uppercase font-mono text-slate-500 font-bold">KVA Rating</span>
                                <span className="text-blue-400 font-extrabold text-xs">{feeder.kvaRating || 'N/A'}</span>
                              </div>
                              <div className="border-l border-white/10">
                                <span className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Manufacturer</span>
                                <span className="text-emerald-400 font-extrabold text-xs truncate max-w-full block" title={feeder.manufacturerDetail}>{feeder.manufacturerDetail || 'N/A'}</span>
                              </div>
                            </>
                          ) : (
                            <div className="col-span-2 text-left space-y-1.5">
                              <div>
                                <span className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Continuous Current Rating</span>
                                <span className="text-emerald-400 font-extrabold text-xs font-mono">{feeder.currentRating || 'N/A'}</span>
                              </div>
                              {feeder.linePtAvailable === 'Yes' && (
                                <div className="col-span-2 pt-1.5 border-t border-white/5 font-mono text-[9px] text-slate-400 text-left space-y-0.5">
                                  <div className="text-sky-400 font-bold">⚡ Line PT: Available</div>
                                  <div>
                                    Pri: <span className="text-blue-300 font-bold">{feeder.ptPrimaryType || 'N/A'}{feeder.ptPrimaryType === 'MCB' && feeder.ptPrimaryMcbRating ? ` (${feeder.ptPrimaryMcbRating})` : ''}</span> | Sec: <span className="text-blue-300 font-bold">{feeder.ptSecondaryType || 'N/A'}{feeder.ptSecondaryType === 'MCB' && feeder.ptSecondaryMcbRating ? ` (${feeder.ptSecondaryMcbRating})` : ''}</span>
                                  </div>
                                </div>
                              )}
                              {feeder.type === 'Buscoupler' && (feeder.acoHealthyIndication || feeder.busCouplerSwitchAvailable) && (
                                <div className="grid grid-cols-2 gap-1 pt-1 border-t border-white/5 font-mono text-[9px] text-slate-400">
                                  <div>ACO Ind: <span className="text-white font-bold">{feeder.acoHealthyIndication || 'N/A'}</span></div>
                                  <div>Auto Sw: <span className="text-white font-bold">{feeder.busCouplerSwitchAvailable || 'N/A'}</span></div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {feeder.additionalSettings && (
                          <div className="mt-4 text-slate-350 text-[11px] bg-black/40 border border-white/5 p-3 rounded-xl leading-relaxed font-mono">
                            <span className="text-blue-400 font-extrabold block mb-1">Protection settings & Relay notes:</span>
                            {feeder.additionalSettings}
                          </div>
                        )}

                        {/* Summary Pill Indicators */}
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-mono tracking-tight font-semibold border ${
                            feeder.relays && feeder.relays.length > 0 
                              ? 'bg-blue-550/20 border-blue-500/40 text-blue-300' 
                              : 'bg-white/5 border-white/5 text-slate-500'
                          }`}>
                            Relays: {feeder.relays?.length || 0}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[8px] font-mono tracking-tight font-semibold border ${
                            feeder.drawings && feeder.drawings.length > 0 
                              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' 
                              : 'bg-white/5 border-white/5 text-slate-500'
                          }`}>
                            Drawings: {feeder.drawings?.length || 0}
                          </span>
                          {feeder.notes && (
                            <span className="px-2 py-0.5 rounded text-[8px] font-mono tracking-tight font-semibold border bg-emerald-500/20 border-emerald-500/40 text-emerald-300">
                              Notes
                            </span>
                          )}
                          {((feeder.pendingJobRecords && feeder.pendingJobRecords.length > 0) || feeder.pendingJob) && (
                            <span className="px-2 py-0.5 rounded text-[8px] font-mono tracking-tight font-semibold border bg-purple-500/20 border-purple-500/40 text-purple-300">
                              Jobs Pending ({feeder.pendingJobRecords?.length || (feeder.pendingJob ? 1 : 0)})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between text-[10px] font-mono">
                      <div className="flex flex-col">
                        <span className="text-slate-500 font-bold">Audit Date: {new Date(feeder.updatedAt).toLocaleDateString()}</span>
                        <span className="text-blue-400 font-bold hover:underline mt-0.5 flex items-center gap-0.5">
                          Open Dashboard <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                      
                      {isEditor && (
                        <div className="flex gap-1.5 opacity-65 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditFeeder(feeder);
                            }}
                            className="p-1 px-1.5 hover:bg-white/10 border border-white/5 text-slate-350 hover:text-white rounded-lg transition-all"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteFeeder(feeder.id, feeder.feederNo);
                            }}
                            className="p-1 px-1.5 hover:bg-white/10 border border-white/5 text-slate-350 hover:text-red-450 rounded-lg transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

      {/* -------------------- 5. INDIVIDUAL PROTECTION FEEDER DETAIL WORKSPACE -------------------- */}
      {view.type === 'feeder_detail' && activeUnit && activeSubstation && activePanel && activeFeeder && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Breadcrumbs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
              <button
                onClick={() => setView({ type: 'home' })}
                className="hover:text-blue-400 flex items-center gap-1 cursor-pointer"
              >
                <Home className="w-3 h-3" /> IOCL-MRSS Home
              </button>
              <span>/</span>
              <button
                onClick={() => setView({ type: 'substations', unitId: activeUnit.id })}
                className="hover:text-blue-400 cursor-pointer"
              >
                {activeUnit.name}
              </button>
              <span>/</span>
              <button
                onClick={() => setView({ type: 'panels', unitId: activeUnit.id, subId: activeSubstation.id })}
                className="hover:text-blue-400 cursor-pointer"
              >
                {activeSubstation.name}
              </button>
              <span>/</span>
              <button
                onClick={() => setView({ type: 'feeders', unitId: activeUnit.id, subId: activeSubstation.id, panelId: activePanel.id })}
                className="hover:text-blue-400 cursor-pointer"
              >
                {activePanel.name}
              </button>
              <span>/</span>
              <span className="text-white font-bold">{activeFeeder.feederNo}</span>
            </div>

            <button
              onClick={() => setView({ type: 'feeders', unitId: activeUnit.id, subId: activeSubstation.id, panelId: activePanel.id })}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-[10px] font-mono rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Panel Feeders
            </button>
          </div>

          {/* Feeder Dashboard Header */}
          <div className="backdrop-blur-md bg-slate-900/40 border border-white/10 rounded-3xl p-6 relative overflow-hidden shadow-xl">
            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-600/5 rounded-full blur-[60px] pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-600/5 rounded-full blur-[60px] pointer-events-none"></div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
              <div className="space-y-1.5 text-left">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[9px] font-mono font-bold text-blue-400 uppercase tracking-widest">
                    ACTIVE FEEDER WORKSPACE
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight font-mono">
                  [{activeFeeder.feederNo}] {activeFeeder.name}
                </h1>
                <p className="text-xs text-slate-400 font-mono">
                  Installed at {activeUnit.name} &gt; {activeSubstation.name} &gt; {activePanel.name}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-slate-300 font-mono">
                  {activeFeeder.voltageLevel}
                </span>
                <span className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border ${getFeederTypeBadgeClass(activeFeeder.type)}`}>
                  {activeFeeder.type}
                </span>
                <button
                  type="button"
                  onClick={handleDownloadPDF}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold font-mono rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-rose-600/10 active:scale-95"
                  title="Download and export entire asset record as detailed PDF dossier"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF Datasheet
                </button>
                <button
                  type="button"
                  onClick={() => setQrZoomUrl(feederUrl)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-white/10 text-white text-xs font-bold font-mono rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-lg active:scale-95 text-slate-200"
                  title="Generate, export and print compliance QR code label tag for physical cubicle"
                >
                  <QrCode className="w-3.5 h-3.5 text-orange-400" /> Equipment QR Tag
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFeederTab('drawing')}
                  className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold font-mono rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-blue-600/20 active:scale-95"
                  title="Upload, view or download schematic drawings, single line diagrams, or images"
                >
                  <FileImage className="w-3.5 h-3.5" /> Drawings & Images ({activeFeeder.drawings?.length || 0})
                </button>
              </div>
            </div>
          </div>

          {/* Quick Tab Select Navigation */}
          <div className="flex overflow-x-auto pb-1 gap-1 border-b border-white/15">
            {[
              { id: 'info', label: 'Technical Info', icon: Info, count: null },
              { 
                id: 'auto_changeover', 
                label: 'Auto changeover', 
                icon: Repeat, 
                count: activeFeeder.type === 'Buscoupler' && activeFeeder.acoChecked === 'Yes' 
                  ? (getFeederAcoItems(activeFeeder).filter(i => i.checked).length) 
                  : null 
              },
              { 
                id: 'marshalling_box', 
                label: 'Marshalling Box Detail', 
                icon: Cpu, 
                count: activeFeeder.marshallingBoxDetails?.length || 0 
              },
              { 
                id: 'relay', 
                label: (activeFeeder.type === 'MCC SFU Incomer' || activeFeeder.type === 'MCC Motor feeder' || activeFeeder.type === 'MCC Outgoing feeder') 
                  ? 'Protection & CT Settings' 
                  : 'Relays & Protection', 
                icon: Layers, 
                count: (activeFeeder.type === 'MCC SFU Incomer' || activeFeeder.type === 'MCC Motor feeder' || activeFeeder.type === 'MCC Outgoing feeder')
                  ? null
                  : activeFeeder.relays?.length || 0 
              },
              { 
                id: 'notes', 
                label: 'Engineering Notes', 
                icon: FileText, 
                count: (activeFeeder.engineeringNotes && activeFeeder.engineeringNotes.length > 0) 
                  ? activeFeeder.engineeringNotes.length 
                  : (activeFeeder.notes?.trim() ? 1 : 0) 
              },
              { 
                id: 'pending', 
                label: 'Pending Jobs', 
                icon: Wrench, 
                count: (activeFeeder.pendingJobRecords && activeFeeder.pendingJobRecords.length > 0)
                  ? activeFeeder.pendingJobRecords.length 
                  : (activeFeeder.pendingJob?.trim() ? 1 : 0) 
              },
              { id: 'drawing', label: 'Drawings, Images & PDFs', icon: FileImage, count: activeFeeder.drawings?.length || 0 }
            ].filter(tab => {
              if (tab.id === 'auto_changeover') {
                return activeFeeder.type === 'Buscoupler';
              }
              if (tab.id === 'marshalling_box') {
                const isTargetFeederType = activeFeeder.type === 'Outgoing Transformer Feeder' || activeFeeder.type === 'Incomer';
                return isTargetFeederType && activeFeeder.marshallingBoxAvailable === 'Yes';
              }
              if (tab.id === 'relay' && (
                activeFeeder.type === 'ACDB' || 
                activeFeeder.type === 'DCDB' || 
                activeFeeder.type === 'UPS' || 
                activeFeeder.type === 'Battery charger'
              )) {
                return false;
              }
              return true;
            }).map((tab) => {
              const Icon = tab.icon;
              const effectiveFeederTab = (activeFeederTab === 'relay' && (
                activeFeeder.type === 'ACDB' || 
                activeFeeder.type === 'DCDB' || 
                activeFeeder.type === 'UPS' || 
                activeFeeder.type === 'Battery charger'
              )) ? 'info' : activeFeederTab;
              const isActive = effectiveFeederTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveFeederTab(tab.id as any)}
                  className={`px-4 py-3 rounded-t-xl text-xs font-semibold flex items-center gap-2 border border-b-0 transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-slate-900/60 border-t-2 border-t-blue-500 border-x-white/10 text-white font-extrabold'
                      : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-white/[0.02]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.count !== null && tab.count > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-blue-500/20 text-blue-400 font-bold">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Workspace Tab Panels */}
          <div className="backdrop-blur-md bg-slate-900/25 border border-white/10 rounded-2xl p-6 min-h-[300px]">
            
            {/* TAB 1: INFO */}
            {((activeFeederTab === 'relay' && (
              activeFeeder.type === 'ACDB' || 
              activeFeeder.type === 'DCDB' || 
              activeFeeder.type === 'UPS' || 
              activeFeeder.type === 'Battery charger'
            )) ? 'info' : activeFeederTab) === 'info' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="flex justify-between items-center pb-2 border-b border-white/5">
                  <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                    <Info className="w-4 h-4 text-blue-400" /> Technical Data & Rating Settings
                  </h3>
                  {isEditor && (
                    <button
                      onClick={() => openEditFeeder(activeFeeder)}
                      className="px-3 py-1.5 bg-blue-600/10 border border-blue-500/20 hover:bg-blue-600/20 text-blue-400 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Basic Info
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                  {activeFeeder.type !== 'ACDB' && activeFeeder.type !== 'DCDB' && activeFeeder.type !== 'UPS' && (
                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                      <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Feeder Number / Identifier</span>
                      <span className="text-sm font-bold text-white font-mono">{activeFeeder.feederNo}</span>
                    </div>
                  )}

                  <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                    <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Equipment Description / Name</span>
                    <span className="text-sm font-bold text-white">{activeFeeder.name}</span>
                  </div>

                  <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                    <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Voltage Level</span>
                    <span className="text-sm font-bold text-slate-200 font-mono">{activeFeeder.voltageLevel}</span>
                  </div>

                  <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                    <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Feeder Bay Type</span>
                    <span className="text-sm font-bold text-slate-200">{activeFeeder.type}</span>
                  </div>

                  {(activeFeeder.type === 'Outgoing Transformer Feeder' || activeFeeder.type === 'Incomer') && (
                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                      <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Marshalling Box Configuration</span>
                      <span className="text-sm font-bold text-slate-200 block pt-0.5">
                        {activeFeeder.marshallingBoxAvailable === 'Yes' ? 'Available' : activeFeeder.marshallingBoxAvailable === 'No' ? 'Not Available' : 'Not Specified'}
                      </span>
                    </div>
                  )}

                  {(activeFeeder.type === 'ACDB' || activeFeeder.type === 'DCDB') ? (
                    <>
                      {activeFeeder.type === 'ACDB' ? (
                        <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1 md:col-span-2">
                          <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Feeding UPS Source</span>
                          <span className="text-sm font-bold text-blue-400">{activeFeeder.feedingUps || 'N/A'}</span>
                        </div>
                      ) : (
                        <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1 md:col-span-2">
                          <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Feeding Battery Charger Source</span>
                          <span className="text-sm font-bold text-yellow-400">{activeFeeder.feedingBatteryCharger || 'N/A'}</span>
                        </div>
                      )}
                    </>
                  ) : activeFeeder.type === 'Motor Feeder' ? (
                    <>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Full Load Current (FLC)</span>
                        <span className="text-sm font-bold text-red-400 font-mono">{activeFeeder.flc || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1 font-sans">
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block font-mono">KW Power Rating</span>
                        <span className="text-sm font-bold text-amber-500 font-mono">{activeFeeder.kwRating ? `${activeFeeder.kwRating} kW` : 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1 font-sans">
                        <span className="text-[9px] uppercase font-mono text-amber-400 font-bold block font-mono">Process Trip Interlock</span>
                        <div className="text-sm font-bold font-mono">
                          {activeFeeder.processTripAvailable === 'Yes' || activeFeeder.protectionSettings?.processTripAvailable === 'Yes' || activeFeeder.protectionSettings?.intertripType ? (
                            <div>
                              <span className="text-emerald-400">Available (Yes)</span>
                              {(activeFeeder.processTripTbDetail || activeFeeder.protectionSettings?.processTripTbDetail || activeFeeder.protectionSettings?.intertripTbDetail) && (
                                <span className="block text-xs text-amber-300 font-normal mt-0.5">
                                  TB No: {activeFeeder.processTripTbDetail || activeFeeder.protectionSettings?.processTripTbDetail || activeFeeder.protectionSettings?.intertripTbDetail}
                                </span>
                              )}
                            </div>
                          ) : activeFeeder.processTripAvailable === 'No' || activeFeeder.protectionSettings?.processTripAvailable === 'No' ? (
                            <span className="text-slate-400">Not Available (No)</span>
                          ) : (
                            <span className="text-slate-500 italic font-normal">Not Specified</span>
                          )}
                        </div>
                      </div>
                    </>
                  ) : activeFeeder.type === 'VFD Panel' ? (
                    <>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-indigo-400 font-bold block">VFD Make</span>
                        <span className="text-sm font-bold text-white font-mono">{activeFeeder.vfdMake || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-indigo-400 font-bold block">KW Power Rating</span>
                        <span className="text-sm font-bold text-amber-500 font-mono">{activeFeeder.kwRating ? `${activeFeeder.kwRating} kW` : 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-indigo-400 font-bold block">Full Load Current (FLC)</span>
                        <span className="text-sm font-bold text-red-400 font-mono">{activeFeeder.flc || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1 sm:col-span-1">
                        <span className="text-[9px] uppercase font-mono text-indigo-400 font-bold block">Bypass Available?</span>
                        <span className={`text-sm font-bold font-mono ${activeFeeder.vfdBypassAvailable === 'Yes' ? 'text-emerald-400' : 'text-slate-400'}`}>{activeFeeder.vfdBypassAvailable || 'N/A'}</span>
                      </div>
                      {activeFeeder.vfdBypassAvailable === 'Yes' && (
                        <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1 sm:col-span-2">
                          <span className="text-[9px] uppercase font-mono text-indigo-400 font-bold block">Bypass Type</span>
                          <span className="text-sm font-bold text-emerald-400 font-mono">{activeFeeder.vfdBypassType || 'N/A'}</span>
                        </div>
                      )}
                    </>
                  ) : (activeFeeder.type === 'Bus PT' || activeFeeder.type === 'Line PT') ? (
                    <>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-blue-400 font-bold block">Primary Side Protection</span>
                        <span className="text-sm font-bold text-white font-mono">
                          {activeFeeder.ptPrimaryType || 'N/A'}
                          {activeFeeder.ptPrimaryType === 'MCB' && activeFeeder.ptPrimaryMcbRating ? ` (${activeFeeder.ptPrimaryMcbRating})` : ''}
                        </span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-blue-400 font-bold block">Secondary Side Protection</span>
                        <span className="text-sm font-bold text-white font-mono">
                          {activeFeeder.ptSecondaryType || 'N/A'}
                          {activeFeeder.ptSecondaryType === 'MCB' && activeFeeder.ptSecondaryMcbRating ? ` (${activeFeeder.ptSecondaryMcbRating})` : ''}
                        </span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-emerald-400 font-bold block">PT MCB Blocking Available?</span>
                        <span className="text-sm font-bold text-white font-mono">{activeFeeder.ptMcbBlockingAvailable || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-teal-400 font-bold block">PT Fuse Failure Relay Available?</span>
                        <span className="text-sm font-bold text-white font-mono">{activeFeeder.ptFuseFailureRelayAvailable || 'N/A'}</span>
                      </div>
                      {activeFeeder.ptMcbRating && (
                        <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1 sm:col-span-2">
                          <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Overall PT MCB Rating</span>
                          <span className="text-sm font-bold text-blue-400 font-mono">{activeFeeder.ptMcbRating}</span>
                        </div>
                      )}
                    </>
                  ) : activeFeeder.type === 'Heater Panel' ? (
                    <>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-pink-400 font-bold block">Manufacturer</span>
                        <span className="text-sm font-bold text-white">{activeFeeder.heaterManufacturer || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-pink-400 font-bold block">KW Rating</span>
                        <span className="text-sm font-bold text-amber-500 font-mono">{activeFeeder.heaterKwRating ? `${activeFeeder.heaterKwRating} kW` : 'N/A'}</span>
                      </div>
                    </>
                  ) : activeFeeder.type === 'Excitation Panel' ? (
                    <>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-amber-400 font-bold block">Manufacturer</span>
                        <span className="text-sm font-bold text-white">{activeFeeder.excitationManufacturer || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-amber-400 font-bold block">Input Supply Configuration</span>
                        <span className="text-sm font-bold text-white font-mono">{activeFeeder.excitationInputPhase || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-amber-400 font-bold block">Supply Source</span>
                        <span className="text-sm font-bold text-teal-400 font-mono">{activeFeeder.excitationInputSource || 'N/A'}</span>
                      </div>
                      {activeFeeder.excitationInputSource === 'MCC feeder' && (
                        <>
                          <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                            <span className="text-[9px] uppercase font-mono text-blue-400 font-bold block">Changeover Available?</span>
                            <span className="text-sm font-bold text-white font-mono">{activeFeeder.excitationMccChangeover || 'N/A'}</span>
                          </div>
                          {activeFeeder.excitationMccChangeover === 'Yes' && (
                            <>
                              <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                                <span className="text-[9px] uppercase font-mono text-blue-400 font-bold block">MCC Source-1 Feeder Detail</span>
                                <span className="text-sm font-bold text-white font-mono">{activeFeeder.excitationMccSource1 || 'N/A'}</span>
                              </div>
                              <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                                <span className="text-[9px] uppercase font-mono text-blue-400 font-bold block">MCC Source-2 Feeder Detail</span>
                                <span className="text-sm font-bold text-white font-mono">{activeFeeder.excitationMccSource2 || 'N/A'}</span>
                              </div>
                            </>
                          )}
                        </>
                      )}
                      {activeFeeder.excitationInputSource === 'UPS feeder' && (
                        <>
                          <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                            <span className="text-[9px] uppercase font-mono text-indigo-400 font-bold block">UPS Details</span>
                            <span className="text-sm font-bold text-white">{activeFeeder.excitationUpsDetail || 'N/A'}</span>
                          </div>
                          <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                            <span className="text-[9px] uppercase font-mono text-indigo-400 font-bold block">ACDB Feeder details</span>
                            <span className="text-sm font-bold text-white">{activeFeeder.excitationAcdbFeederDetail || 'N/A'}</span>
                          </div>
                        </>
                      )}
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1 sm:col-span-2">
                        <span className="text-[9px] uppercase font-mono text-rose-400 font-bold block">Diode Rectifier Failure Relay?</span>
                        <span className="text-sm font-bold text-white font-mono">{activeFeeder.excitationDiodeFailureRelay || 'N/A'}</span>
                      </div>
                    </>
                  ) : activeFeeder.type === 'Generator' ? (
                    <>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-emerald-400 font-bold block">Generator Make / OEM</span>
                        <span className="text-sm font-bold text-white font-mono">{activeFeeder.generatorMake || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-emerald-400 font-bold block">MW Rating</span>
                        <span className="text-sm font-bold text-amber-400 font-mono">{activeFeeder.generatorMwRating ? `${activeFeeder.generatorMwRating} MW` : 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-emerald-400 font-bold block">Voltage Rating</span>
                        <span className="text-sm font-bold text-blue-400 font-mono">{activeFeeder.generatorVoltageRating || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-emerald-400 font-bold block">RPM Rating</span>
                        <span className="text-sm font-bold text-white font-mono">{activeFeeder.generatorRpm ? `${activeFeeder.generatorRpm} RPM` : 'N/A'}</span>
                      </div>
                    </>
                  ) : activeFeeder.type === 'UPS' ? (
                    <>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">KVA Rating</span>
                        <span className="text-sm font-bold text-blue-400 font-mono">{activeFeeder.kvaRating || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Manufacturer</span>
                        <span className="text-sm font-bold text-slate-200">{activeFeeder.manufacturerDetail || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Installed Year</span>
                        <span className="text-sm font-bold text-slate-200 font-mono">{activeFeeder.installedYear || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Output Configuration</span>
                        <span className="text-sm font-bold text-emerald-400">{activeFeeder.outputType || 'N/A'}</span>
                      </div>
                    </>
                  ) : activeFeeder.type === 'Battery charger' ? (
                    <>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Current Rating</span>
                        <span className="text-sm font-bold text-blue-400 font-mono">{activeFeeder.currentRating || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Manufacturer</span>
                        <span className="text-sm font-bold text-slate-200">{activeFeeder.manufacturerDetail || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Installed Year</span>
                        <span className="text-sm font-bold text-slate-200 font-mono">{activeFeeder.installedYear || 'N/A'}</span>
                      </div>
                    </>
                  ) : (activeFeeder.type === 'MCC SFU Incomer' || activeFeeder.type === 'MCC Motor feeder' || activeFeeder.type === 'MCC Outgoing feeder') ? null : (
                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-2 md:col-span-2 text-left">
                      <div>
                        <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Continuous Current Rating</span>
                        <span className="text-sm font-bold text-emerald-400 font-mono">{activeFeeder.currentRating || 'N/A'}</span>
                      </div>
                      {activeFeeder.type === 'Buscoupler' && (activeFeeder.acoHealthyIndication || activeFeeder.busCouplerSwitchAvailable) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/5 mt-2">
                          <div className="space-y-0.5">
                            <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">ACO Healthy Indication?</span>
                            <span className="text-xs font-bold text-white font-mono">{activeFeeder.acoHealthyIndication || 'N/A'}</span>
                          </div>
                          <div className="space-y-0.5">
                            <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Auto/Manual Switch Available?</span>
                            <span className="text-xs font-bold text-white font-mono">{activeFeeder.busCouplerSwitchAvailable || 'N/A'}</span>
                          </div>
                        </div>
                      )}
                      {activeFeeder.linePtAvailable === 'Yes' && (
                        <div className="pt-3 border-t border-white/5 mt-2 space-y-3">
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400 block">
                            ⚡ Line PT Specifications (Available in Feeder)
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5 space-y-0.5">
                              <span className="text-[9px] uppercase font-mono text-slate-400 font-bold block">Primary Protection</span>
                              <span className="text-xs font-bold text-white font-mono">
                                {activeFeeder.ptPrimaryType || 'N/A'}
                                {activeFeeder.ptPrimaryType === 'MCB' && activeFeeder.ptPrimaryMcbRating ? ` (${activeFeeder.ptPrimaryMcbRating})` : ''}
                              </span>
                            </div>
                            <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5 space-y-0.5">
                              <span className="text-[9px] uppercase font-mono text-slate-400 font-bold block">Secondary Protection</span>
                              <span className="text-xs font-bold text-white font-mono">
                                {activeFeeder.ptSecondaryType || 'N/A'}
                                {activeFeeder.ptSecondaryType === 'MCB' && activeFeeder.ptSecondaryMcbRating ? ` (${activeFeeder.ptSecondaryMcbRating})` : ''}
                              </span>
                            </div>
                            <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5 space-y-0.5">
                              <span className="text-[9px] uppercase font-mono text-emerald-400 font-bold block">PT MCB Blocking</span>
                              <span className="text-xs font-bold text-white font-mono">{activeFeeder.ptMcbBlockingAvailable || 'N/A'}</span>
                            </div>
                            <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5 space-y-0.5">
                              <span className="text-[9px] uppercase font-mono text-teal-400 font-bold block">Fuse Failure Relay</span>
                              <span className="text-xs font-bold text-white font-mono">{activeFeeder.ptFuseFailureRelayAvailable || 'N/A'}</span>
                            </div>
                            {activeFeeder.ptMcbRating && (
                              <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5 space-y-0.5 sm:col-span-2">
                                <span className="text-[9px] uppercase font-mono text-slate-400 font-bold block">Overall PT MCB Rating</span>
                                <span className="text-xs font-bold text-blue-400 font-mono">{activeFeeder.ptMcbRating}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Control Station & Command Terminal Blocks */}
                {activeFeeder.type !== 'ACDB' && 
                 activeFeeder.type !== 'DCDB' && 
                 activeFeeder.type !== 'UPS' && 
                 activeFeeder.type !== 'Battery charger' && 
                 activeFeeder.type !== 'MCC SFU Incomer' && 
                 activeFeeder.type !== 'MCC Motor feeder' && 
                 activeFeeder.type !== 'MCC Outgoing feeder' && 
                 activeFeeder.type !== 'Generator' && 
                 activeFeeder.type !== 'Bus PT' && 
                 activeFeeder.type !== 'Line PT' && (
                  (activeFeeder.remoteCloseStopTb || activeFeeder.lcsStartStopTb || activeFeeder.dcsStartStopTb || activeFeeder.lcsStartTb || activeFeeder.lcsStopTb || activeFeeder.dcsStartTb || activeFeeder.dcsStopTb || activeFeeder.runFeedbackDcsTb || activeFeeder.tripFeedbackDcsTb || activeFeeder.fieldAmmeterTb || activeFeeder.vfdInstrumentReferenceTb || activeFeeder.heaterInstrumentTb || activeFeeder.heaterDcsStartTb || activeFeeder.heaterDcsStopTb || activeFeeder.heaterRunFeedbackTb || activeFeeder.excitationInputTb || activeFeeder.excitationOutputTb) ? (
                    <div className="mt-8 border-t border-white/5 pt-6 text-left">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-2 mb-4">
                        <Zap className="w-4 h-4 text-amber-400 animate-pulse" /> Control Circuit Terminal Block (TB) Connections
                      </h4>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {activeFeeder.type === 'VFD Panel' ? (
                          <>
                            {/* Run Feedback */}
                            <div className="bg-slate-950/50 border border-indigo-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  Run Feedback TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.runFeedbackDcsTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>
                          </>
                        ) : activeFeeder.type === 'Heater Panel' ? (
                          <>
                            {/* Instrument 4-20mA reference TB */}
                            <div className="bg-slate-950/50 border border-indigo-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  Instrument 4-20mA Ref TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.heaterInstrumentTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                            {/* DCS Start */}
                            <div className="bg-slate-950/50 border border-amber-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  DCS Start TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.heaterDcsStartTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                            {/* DCS Stop */}
                            <div className="bg-slate-950/50 border border-amber-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  DCS Stop TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.heaterDcsStopTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                            {/* Run Feedback */}
                            <div className="bg-slate-950/50 border border-emerald-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  Run Feedback TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.heaterRunFeedbackTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>
                          </>
                        ) : activeFeeder.type === 'Excitation Panel' ? (
                          <>
                            {/* Input TB Detail */}
                            <div className="bg-slate-950/50 border border-indigo-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  Input TB Detail
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.excitationInputTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                            {/* Output TB Detail */}
                            <div className="bg-slate-950/50 border border-emerald-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  Output TB Detail
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.excitationOutputTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>
                          </>
                        ) : activeFeeder.type === 'VFD Panel' ? (
                          <>
                            {/* Run Feedback */}
                            <div className="bg-slate-950/50 border border-indigo-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  Run Feedback TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.runFeedbackDcsTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                            {/* Instrument 4-20 mA */}
                            <div className="bg-slate-950/50 border border-indigo-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  Instrument 4-20 mA Ref TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.vfdInstrumentReferenceTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                            {/* LCS Start */}
                            <div className="bg-slate-950/50 border border-blue-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  LCS Start TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.lcsStartTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                            {/* LCS Stop */}
                            <div className="bg-slate-950/50 border border-blue-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  LCS Stop TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.lcsStopTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                            {/* DCS Start */}
                            <div className="bg-slate-950/50 border border-amber-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  DCS Start TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.dcsStartTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                            {/* DCS Stop */}
                            <div className="bg-slate-950/50 border border-amber-500/15 p-4 rounded-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-150">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  DCS Stop TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.dcsStopTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>
                          </>
                        ) : activeFeeder.type === 'Motor Feeder' ? (
                          <>
                            {/* 1. LCS Start */}
                            <div className="bg-slate-950/50 border border-blue-500/15 p-4 rounded-xl flex flex-col justify-between">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  1. LCS Start TB No.
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Connection terminal
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.lcsStartTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>

                          {/* 2. LCS Stop */}
                          <div className="bg-slate-950/50 border border-blue-500/15 p-4 rounded-xl flex flex-col justify-between">
                            <div>
                              <span className="text-[8px] font-mono font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                2. LCS Stop TB No.
                              </span>
                              <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                Connection terminal
                              </h5>
                            </div>
                            <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                              {activeFeeder.lcsStopTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                            </div>
                          </div>

                          {/* 3. DCS Start */}
                          <div className="bg-slate-950/50 border border-amber-500/15 p-4 rounded-xl flex flex-col justify-between">
                            <div>
                              <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                3. DCS Start TB No.
                              </span>
                              <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                Connection terminal
                              </h5>
                            </div>
                            <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                              {activeFeeder.dcsStartTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                            </div>
                          </div>

                          {/* 4. DCS Stop */}
                          <div className="bg-slate-950/50 border border-amber-500/15 p-4 rounded-xl flex flex-col justify-between">
                            <div>
                              <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                4. DCS Stop TB No.
                              </span>
                              <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                Connection terminal
                              </h5>
                            </div>
                            <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                              {activeFeeder.dcsStopTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                            </div>
                          </div>

                          {/* 5. Run feedback to DCS */}
                          <div className="bg-slate-950/50 border border-emerald-500/15 p-4 rounded-xl flex flex-col justify-between">
                            <div>
                              <span className="text-[8px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                5. Run Feedback to DCS TB No.
                              </span>
                              <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                Connection terminal
                              </h5>
                            </div>
                            <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                              {activeFeeder.runFeedbackDcsTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                            </div>
                          </div>

                          {/* 6. Trip feedback to DCS */}
                          <div className="bg-slate-950/50 border border-rose-500/15 p-4 rounded-xl flex flex-col justify-between">
                            <div>
                              <span className="text-[8px] font-mono font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                6. Trip Feedback to DCS TB No.
                              </span>
                              <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                Connection terminal
                              </h5>
                            </div>
                            <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                              {activeFeeder.tripFeedbackDcsTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                            </div>
                          </div>

                          {/* 7. Field Ammeter */}
                          <div className="bg-slate-950/50 border border-purple-500/15 p-4 rounded-xl flex flex-col justify-between">
                            <div>
                              <span className="text-[8px] font-mono font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                7. Field Ammeter TB No.
                              </span>
                              <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                Connection terminal
                              </h5>
                            </div>
                            <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                              {activeFeeder.fieldAmmeterTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          {/* 1. Incomer / Buscoupler / Outgoing Feeder */}
                          {(activeFeeder.type === 'Incomer' || activeFeeder.type === 'Buscoupler' || activeFeeder.type === 'Outgoing Feeder' || activeFeeder.type === 'Outgoing Transformer Feeder' || activeFeeder.remoteCloseStopTb) && (
                            <div className="bg-slate-950/50 border border-emerald-500/10 p-4 rounded-xl flex flex-col justify-between">
                              <div>
                                <span className="text-[8px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                  Remote Close / Stop
                                </span>
                                <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                  Terminal block (TB) Number
                                </h5>
                              </div>
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                {activeFeeder.remoteCloseStopTb || <span className="text-slate-600 italic text-xs">Not Configured</span>}
                              </div>
                            </div>
                          )}

                          {/* 2. LCS (Local Control Station) */}
                          {(activeFeeder.lcsStartTb || activeFeeder.lcsStopTb || activeFeeder.lcsStartStopTb) && (
                            <>
                              <div className="bg-slate-950/50 border border-blue-500/15 p-4 rounded-xl flex flex-col justify-between">
                                <div>
                                  <span className="text-[8px] font-mono font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    LCS Start TB No.
                                  </span>
                                  <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                    Connection terminal
                                  </h5>
                                </div>
                                <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                  {activeFeeder.lcsStartTb || (activeFeeder.lcsStartStopTb ? (activeFeeder.lcsStartStopTb.includes(' / ') ? activeFeeder.lcsStartStopTb.split(' / ')[0] : activeFeeder.lcsStartStopTb) : <span className="text-slate-600 italic text-xs">Not Configured</span>)}
                                </div>
                              </div>

                              <div className="bg-slate-950/50 border border-blue-500/15 p-4 rounded-xl flex flex-col justify-between">
                                <div>
                                  <span className="text-[8px] font-mono font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    LCS Stop TB No.
                                  </span>
                                  <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                    Connection terminal
                                  </h5>
                                </div>
                                <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                  {activeFeeder.lcsStopTb || (activeFeeder.lcsStartStopTb && activeFeeder.lcsStartStopTb.includes(' / ') ? activeFeeder.lcsStartStopTb.split(' / ')[1] : <span className="text-slate-600 italic text-xs">Not Configured</span>)}
                                </div>
                              </div>
                            </>
                          )}

                          {/* 3. DCS (Distributed Control System) */}
                          {(activeFeeder.dcsStartTb || activeFeeder.dcsStopTb || activeFeeder.dcsStartStopTb) && (
                            <>
                              <div className="bg-slate-950/50 border border-amber-500/15 p-4 rounded-xl flex flex-col justify-between">
                                <div>
                                  <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    DCS Start TB No.
                                  </span>
                                  <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                    Connection terminal
                                  </h5>
                                </div>
                                <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                  {activeFeeder.dcsStartTb || (activeFeeder.dcsStartStopTb ? (activeFeeder.dcsStartStopTb.includes(' / ') ? activeFeeder.dcsStartStopTb.split(' / ')[0] : activeFeeder.dcsStartStopTb) : <span className="text-slate-600 italic text-xs">Not Configured</span>)}
                                </div>
                              </div>

                              <div className="bg-slate-950/50 border border-amber-500/15 p-4 rounded-xl flex flex-col justify-between">
                                <div>
                                  <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    DCS Stop TB No.
                                  </span>
                                  <h5 className="text-[10px] text-slate-400 font-mono font-semibold mt-2.5">
                                    Connection terminal
                                  </h5>
                                </div>
                                <div className="text-sm font-bold text-slate-100 font-mono mt-1">
                                  {activeFeeder.dcsStopTb || (activeFeeder.dcsStartStopTb && activeFeeder.dcsStartStopTb.includes(' / ') ? activeFeeder.dcsStartStopTb.split(' / ')[1] : <span className="text-slate-600 italic text-xs">Not Configured</span>)}
                                </div>
                              </div>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  isEditor && (
                    <div className="mt-8 border-t border-white/5 pt-6 text-left flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">Control Terminal Blocks (TB)</p>
                        <p className="text-[9.5px] text-slate-500">Configure Remote Close/Stop, LCS Start & Stop, and DCS Start & Stop terminal block connections for this feeder type.</p>
                      </div>
                      <button
                        onClick={() => openEditFeeder(activeFeeder)}
                        className="text-[9.5px] font-mono text-blue-400 hover:text-blue-300 border border-blue-500/20 bg-blue-500/5 px-2.5 py-1 rounded transition-colors whitespace-nowrap cursor-pointer hover:bg-blue-500/10"
                      >
                        ⚡ Configure control TBs
                      </button>
                    </div>
                  )
                ))}

                {/* Source Details & Power Feed Configuration Section for UPS & Battery Charger */}
                {(activeFeeder.type === 'UPS' || activeFeeder.type === 'Battery charger') && (
                  <div className="mt-8 border-t border-white/5 pt-6 text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-2">
                          <Layers className="w-4 h-4 text-emerald-400" /> Source & Power Feed Configuration
                        </h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Configure power grid feeds, upstream transformers, battery banks, bypass options, and alternative supply sources.
                        </p>
                      </div>
                    </div>

                    {isEditor ? (
                      // Interactive Inline Editor
                      <div className="bg-slate-900/40 border border-white/5 p-5 rounded-xl space-y-4">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                          <h5 className="text-[10px] uppercase font-mono tracking-wider text-slate-300 font-bold">
                            Edit Feeding Sources & Power Configurations
                          </h5>
                          <span className="text-[8px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase font-bold">
                            Live Update Mode
                          </span>
                        </div>

                        {activeFeeder.type === 'UPS' ? (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">UPS-1 Source</label>
                                <input
                                  type="text"
                                  value={sourceForm.ups1Source}
                                  onChange={(e) => setSourceForm({ ...sourceForm, ups1Source: e.target.value })}
                                  placeholder="e.g. PMCC-1, Incomer-A"
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">UPS-2 Source</label>
                                <input
                                  type="text"
                                  value={sourceForm.ups2Source}
                                  onChange={(e) => setSourceForm({ ...sourceForm, ups2Source: e.target.value })}
                                  placeholder="e.g. PMCC-2, Incomer-B"
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-white/5 pt-4">
                              <div>
                                <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Battery Bank Configuration</label>
                                <select
                                  value={sourceForm.batteryBankType}
                                  onChange={(e) => setSourceForm({ ...sourceForm, batteryBankType: e.target.value as any })}
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                                >
                                  <option value="">Select Option</option>
                                  <option value="Single battery bank">Single battery bank</option>
                                  <option value="Dual battery bank">Dual battery bank</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Bypass Supply Configuration</label>
                                <select
                                  value={sourceForm.bypassSupplyType}
                                  onChange={(e) => setSourceForm({ ...sourceForm, bypassSupplyType: e.target.value as any })}
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                                >
                                  <option value="">Select Option</option>
                                  <option value="Single Bypass supply">Single Bypass supply</option>
                                  <option value="Dual Bypass supply">Dual Bypass supply</option>
                                </select>
                              </div>
                            </div>

                            {sourceForm.bypassSupplyType === 'Single Bypass supply' && (
                              <div className="space-y-1 bg-slate-950/20 p-3.5 border border-white/5 rounded-xl">
                                <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">Bypass Supply Source</label>
                                <input
                                  type="text"
                                  value={sourceForm.bypassSupplySource}
                                  onChange={(e) => setSourceForm({ ...sourceForm, bypassSupplySource: e.target.value })}
                                  placeholder="e.g. Utility Grid Bypass line"
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                />
                              </div>
                            )}

                            {sourceForm.bypassSupplyType === 'Dual Bypass supply' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950/20 p-3.5 border border-white/5 rounded-xl">
                                <div>
                                  <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">Bypass Supply UPS-1 Source</label>
                                  <input
                                    type="text"
                                    value={sourceForm.bypassSupplyUps1Source}
                                    onChange={(e) => setSourceForm({ ...sourceForm, bypassSupplyUps1Source: e.target.value })}
                                    placeholder="e.g. UPS-1 Bypass Input"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">Bypass Supply UPS-2 Source</label>
                                  <input
                                    type="text"
                                    value={sourceForm.bypassSupplyUps2Source}
                                    onChange={(e) => setSourceForm({ ...sourceForm, bypassSupplyUps2Source: e.target.value })}
                                    placeholder="e.g. UPS-2 Bypass Input"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                              </div>
                            )}

                            {sourceForm.batteryBankType === 'Single battery bank' && (
                              <div className="bg-slate-950/20 p-3.5 border border-white/5 rounded-xl space-y-3 animate-in fade-in duration-150">
                                <p className="text-[9px] font-mono text-amber-300 font-bold uppercase tracking-wider">Battery Bank Specifications</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">No. Of Cells</label>
                                    <input
                                      type="text"
                                      value={sourceForm.batteryBank1CellCount}
                                      onChange={(e) => setSourceForm({ ...sourceForm, batteryBank1CellCount: e.target.value })}
                                      placeholder="e.g. 55 cells"
                                      className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">AH Rating of Battery</label>
                                    <input
                                      type="text"
                                      value={sourceForm.batteryBank1AhRating}
                                      onChange={(e) => setSourceForm({ ...sourceForm, batteryBank1AhRating: e.target.value })}
                                      placeholder="e.g. 200 AH"
                                      className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}

                            {sourceForm.batteryBankType === 'Dual battery bank' && (
                              <div className="space-y-4 animate-in fade-in duration-150">
                                <div className="bg-slate-950/20 p-3.5 border border-white/5 rounded-xl space-y-3">
                                  <p className="text-[9px] font-mono text-amber-300 font-bold uppercase tracking-wider">Battery Bank 1 Details</p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">No. Of Cells (Bank 1)</label>
                                      <input
                                        type="text"
                                        value={sourceForm.batteryBank1CellCount}
                                        onChange={(e) => setSourceForm({ ...sourceForm, batteryBank1CellCount: e.target.value })}
                                        placeholder="e.g. 55 cells"
                                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">AH Rating (Bank 1)</label>
                                      <input
                                        type="text"
                                        value={sourceForm.batteryBank1AhRating}
                                        onChange={(e) => setSourceForm({ ...sourceForm, batteryBank1AhRating: e.target.value })}
                                        placeholder="e.g. 200 AH"
                                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                      />
                                    </div>
                                  </div>
                                </div>

                                <div className="bg-slate-950/20 p-3.5 border border-white/5 rounded-xl space-y-3">
                                  <p className="text-[9px] font-mono text-amber-300 font-bold uppercase tracking-wider">Battery Bank 2 Details</p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">No. Of Cells (Bank 2)</label>
                                      <input
                                        type="text"
                                        value={sourceForm.batteryBank2CellCount}
                                        onChange={(e) => setSourceForm({ ...sourceForm, batteryBank2CellCount: e.target.value })}
                                        placeholder="e.g. 55 cells"
                                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">AH Rating (Bank 2)</label>
                                      <input
                                        type="text"
                                        value={sourceForm.batteryBank2AhRating}
                                        onChange={(e) => setSourceForm({ ...sourceForm, batteryBank2AhRating: e.target.value })}
                                        placeholder="e.g. 200 AH"
                                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-white/5 pt-4">
                              <div>
                                <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Capacitor Replacement</label>
                                <input
                                  type="text"
                                  value={sourceForm.lastCapacitorReplacementDate}
                                  onChange={(e) => setSourceForm({ ...sourceForm, lastCapacitorReplacementDate: e.target.value })}
                                  placeholder="e.g. 5 Years or Year 2024"
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Fan Replacement</label>
                                <input
                                  type="text"
                                  value={sourceForm.lastFanReplacementDate}
                                  onChange={(e) => setSourceForm({ ...sourceForm, lastFanReplacementDate: e.target.value })}
                                  placeholder="e.g. 3 Years or Year 2025"
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          // Battery Charger Sources & Battery Bank Configurations
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Output Configuration</label>
                                <select
                                  value={sourceForm.outputType}
                                  onChange={(e) => setSourceForm({ ...sourceForm, outputType: e.target.value as any })}
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                                >
                                  <option value="">Select Output Type</option>
                                  <option value="Common output">Common output</option>
                                  <option value="Double output">Double output</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Source Configuration</label>
                                <select
                                  value={sourceForm.chargerSourceType}
                                  onChange={(e) => setSourceForm({ ...sourceForm, chargerSourceType: e.target.value as any })}
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                                >
                                  <option value="">Select Option</option>
                                  <option value="Single Source">Single Source</option>
                                  <option value="Double Source">Double Source</option>
                                </select>
                              </div>
                            </div>

                            {sourceForm.chargerSourceType === 'Single Source' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950/20 p-3.5 border border-white/5 rounded-xl">
                                <div>
                                  <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">Charger-1 Source</label>
                                  <input
                                    type="text"
                                    value={sourceForm.charger1Source}
                                    onChange={(e) => setSourceForm({ ...sourceForm, charger1Source: e.target.value })}
                                    placeholder="e.g. AC Source A"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">Charger-2 Source</label>
                                  <input
                                    type="text"
                                    value={sourceForm.charger2Source}
                                    onChange={(e) => setSourceForm({ ...sourceForm, charger2Source: e.target.value })}
                                    placeholder="e.g. AC Source B"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                              </div>
                            )}

                            {sourceForm.chargerSourceType === 'Double Source' && (
                              <div className="space-y-4 bg-slate-950/20 p-3.5 border border-white/5 rounded-xl">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">Charger-1 Source-1</label>
                                    <input
                                      type="text"
                                      value={sourceForm.charger1Source1}
                                      onChange={(e) => setSourceForm({ ...sourceForm, charger1Source1: e.target.value })}
                                      placeholder="e.g. AC Source A1"
                                      className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">Charger-1 Source-2</label>
                                    <input
                                      type="text"
                                      value={sourceForm.charger1Source2}
                                      onChange={(e) => setSourceForm({ ...sourceForm, charger1Source2: e.target.value })}
                                      placeholder="e.g. AC Source A2"
                                      className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">Charger-2 Source-1</label>
                                    <input
                                      type="text"
                                      value={sourceForm.charger2Source1}
                                      onChange={(e) => setSourceForm({ ...sourceForm, charger2Source1: e.target.value })}
                                      placeholder="e.g. AC Source B1"
                                      className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase font-mono text-slate-400 font-bold mb-1">Charger-2 Source-2</label>
                                    <input
                                      type="text"
                                      value={sourceForm.charger2Source2}
                                      onChange={(e) => setSourceForm({ ...sourceForm, charger2Source2: e.target.value })}
                                      placeholder="e.g. AC Source B2"
                                      className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="border-t border-white/5 pt-4">
                              <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Battery bank type</label>
                              <select
                                value={sourceForm.batteryBankType}
                                onChange={(e) => setSourceForm({ ...sourceForm, batteryBankType: e.target.value as any })}
                                className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                              >
                                <option value="">Select Option</option>
                                <option value="Single battery bank">Single battery bank</option>
                                <option value="Double battery bank">Double battery bank</option>
                              </select>
                            </div>

                            {sourceForm.batteryBankType === 'Single battery bank' && (
                              <div className="bg-slate-950/20 p-3.5 border border-white/5 rounded-xl space-y-3 animate-in fade-in duration-150">
                                <p className="text-[9px] font-mono text-amber-300 font-bold uppercase tracking-wider">Battery Bank Specifications</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Battery bank cell no.</label>
                                    <input
                                      type="text"
                                      value={sourceForm.batteryBank1CellCount}
                                      onChange={(e) => setSourceForm({ ...sourceForm, batteryBank1CellCount: e.target.value })}
                                      placeholder="e.g. 55 cells"
                                      className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Battery bank Ah. rating</label>
                                    <input
                                      type="text"
                                      value={sourceForm.batteryBank1AhRating}
                                      onChange={(e) => setSourceForm({ ...sourceForm, batteryBank1AhRating: e.target.value })}
                                      placeholder="e.g. 200 AH"
                                      className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}

                            {sourceForm.batteryBankType === 'Double battery bank' && (
                              <div className="space-y-4 animate-in fade-in duration-150">
                                <div className="bg-slate-950/20 p-3.5 border border-white/5 rounded-xl space-y-3">
                                  <p className="text-[9px] font-mono text-amber-300 font-bold uppercase tracking-wider">Battery Bank 1 Details</p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Battery bank 1 cell no.</label>
                                      <input
                                        type="text"
                                        value={sourceForm.batteryBank1CellCount}
                                        onChange={(e) => setSourceForm({ ...sourceForm, batteryBank1CellCount: e.target.value })}
                                        placeholder="e.g. 55 cells"
                                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Battery bank 1 Ah. rating</label>
                                      <input
                                        type="text"
                                        value={sourceForm.batteryBank1AhRating}
                                        onChange={(e) => setSourceForm({ ...sourceForm, batteryBank1AhRating: e.target.value })}
                                        placeholder="e.g. 200 AH"
                                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                      />
                                    </div>
                                  </div>
                                </div>

                                <div className="bg-slate-950/20 p-3.5 border border-white/5 rounded-xl space-y-3">
                                  <p className="text-[9px] font-mono text-amber-300 font-bold uppercase tracking-wider">Battery Bank 2 Details</p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Battery bank 2 cell no.</label>
                                      <input
                                        type="text"
                                        value={sourceForm.batteryBank2CellCount}
                                        onChange={(e) => setSourceForm({ ...sourceForm, batteryBank2CellCount: e.target.value })}
                                        placeholder="e.g. 55 cells"
                                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Battery bank 2 Ah. rating</label>
                                      <input
                                        type="text"
                                        value={sourceForm.batteryBank2AhRating}
                                        onChange={(e) => setSourceForm({ ...sourceForm, batteryBank2AhRating: e.target.value })}
                                        placeholder="e.g. 200 AH"
                                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            updateActiveFeeder({
                              ups1Source: sourceForm.ups1Source,
                              ups2Source: sourceForm.ups2Source,
                              bypassSupplySource: sourceForm.bypassSupplySource,
                              bypassSupplyUps1Source: sourceForm.bypassSupplyUps1Source,
                              bypassSupplyUps2Source: sourceForm.bypassSupplyUps2Source,
                              chargerSourceType: sourceForm.chargerSourceType,
                              charger1Source: sourceForm.charger1Source,
                              charger2Source: sourceForm.charger2Source,
                              charger1Source1: sourceForm.charger1Source1,
                              charger1Source2: sourceForm.charger1Source2,
                              charger2Source1: sourceForm.charger2Source1,
                              charger2Source2: sourceForm.charger2Source2,
                              batteryBankType: sourceForm.batteryBankType,
                              bypassSupplyType: sourceForm.bypassSupplyType,
                              batteryBank1CellCount: sourceForm.batteryBank1CellCount,
                              batteryBank1AhRating: sourceForm.batteryBank1AhRating,
                              batteryBank2CellCount: sourceForm.batteryBank2CellCount,
                              batteryBank2AhRating: sourceForm.batteryBank2AhRating,
                              lastCapacitorReplacementDate: sourceForm.lastCapacitorReplacementDate,
                              lastFanReplacementDate: sourceForm.lastFanReplacementDate,
                              outputType: sourceForm.outputType
                            });
                          }}
                          className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          💾 Save Source Configuration
                        </button>
                      </div>
                    ) : (
                      // Read-only presentation card
                      <div className="bg-slate-900/20 border border-white/5 p-5 rounded-xl">
                        {activeFeeder.type === 'UPS' ? (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">UPS-1 Source</div>
                                <div className="text-xs font-bold text-white font-mono">{activeFeeder.ups1Source || 'Not Configured'}</div>
                              </div>
                              <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">UPS-2 Source</div>
                                <div className="text-xs font-bold text-white font-mono">{activeFeeder.ups2Source || 'Not Configured'}</div>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">Battery Bank Configuration</div>
                                <div className="text-xs font-bold text-amber-400">{activeFeeder.batteryBankType || 'Not Configured'}</div>
                              </div>
                              <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">Bypass Supply Configuration</div>
                                <div className="text-xs font-bold text-purple-400">{activeFeeder.bypassSupplyType || 'Not Configured'}</div>
                              </div>
                            </div>

                            {activeFeeder.bypassSupplyType === 'Single Bypass supply' && (
                              <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">Bypass Supply Source</div>
                                <div className="text-xs font-bold text-white font-mono">{activeFeeder.bypassSupplySource || 'Not Configured'}</div>
                              </div>
                            )}

                            {activeFeeder.bypassSupplyType === 'Dual Bypass supply' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                  <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">Bypass Supply UPS-1 Source</div>
                                  <div className="text-xs font-bold text-white font-mono">{activeFeeder.bypassSupplyUps1Source || 'Not Configured'}</div>
                                </div>
                                <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                  <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">Bypass Supply UPS-2 Source</div>
                                  <div className="text-xs font-bold text-white font-mono">{activeFeeder.bypassSupplyUps2Source || 'Not Configured'}</div>
                                </div>
                              </div>
                            )}

                            {activeFeeder.batteryBankType === 'Single battery bank' && (
                              <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-2">
                                <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Battery Bank Specifications</span>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <span className="text-[8px] uppercase font-mono text-slate-500 block">No. of Cells</span>
                                    <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank1CellCount || 'Not Configured'}</span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] uppercase font-mono text-slate-500 block">AH Rating</span>
                                    <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank1AhRating || 'Not Configured'}</span>
                                  </div>
                                </div>
                              </div>
                            )}

                            {activeFeeder.batteryBankType === 'Dual battery bank' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-2">
                                  <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Battery Bank 1 Details</span>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <span className="text-[8px] uppercase font-mono text-slate-400 block">Cells</span>
                                      <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank1CellCount || 'Not Configured'}</span>
                                    </div>
                                    <div>
                                      <span className="text-[8px] uppercase font-mono text-slate-400 block">AH Rating</span>
                                      <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank1AhRating || 'Not Configured'}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-2">
                                  <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Battery Bank 2 Details</span>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <span className="text-[8px] uppercase font-mono text-slate-400 block">Cells</span>
                                      <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank2CellCount || 'Not Configured'}</span>
                                    </div>
                                    <div>
                                      <span className="text-[8px] uppercase font-mono text-slate-400 block">AH Rating</span>
                                      <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank2AhRating || 'Not Configured'}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                                <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Capacitor Replacement</span>
                                <span className="text-xs font-bold text-indigo-400 font-mono">{activeFeeder.lastCapacitorReplacementDate || 'Not Configured'}</span>
                              </div>
                              <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-1">
                                <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Fan Replacement</span>
                                <span className="text-xs font-bold text-indigo-400 font-mono">{activeFeeder.lastFanReplacementDate || 'Not Configured'}</span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          // Read-only Battery Charger sources
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">Output Configuration</div>
                                <div className="text-xs font-bold text-emerald-400 font-mono">{activeFeeder.outputType || 'Not Configured'}</div>
                              </div>
                              <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">Source Configuration</div>
                                <span className="text-xs font-bold text-amber-400 font-mono bg-amber-500/5 px-2 py-0.5 rounded border border-amber-500/10">
                                  {activeFeeder.chargerSourceType || 'Not Configured'}
                                </span>
                              </div>
                            </div>

                            {activeFeeder.chargerSourceType === 'Single Source' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                  <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">Charger-1 Source</div>
                                  <div className="text-xs font-bold text-white font-mono">{activeFeeder.charger1Source || 'Not Configured'}</div>
                                </div>
                                <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                  <div className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">Charger-2 Source</div>
                                  <div className="text-xs font-bold text-white font-mono">{activeFeeder.charger2Source || 'Not Configured'}</div>
                                </div>
                              </div>
                            )}

                            {activeFeeder.chargerSourceType === 'Double Source' && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                    <div className="text-[8px] font-mono text-slate-550 uppercase font-bold mb-1">Charger-1 Source-1</div>
                                    <div className="text-xs font-bold text-white font-mono">{activeFeeder.charger1Source1 || 'Not Configured'}</div>
                                  </div>
                                  <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                    <div className="text-[8px] font-mono text-slate-550 uppercase font-bold mb-1">Charger-1 Source-2</div>
                                    <div className="text-xs font-bold text-white font-mono">{activeFeeder.charger1Source2 || 'Not Configured'}</div>
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                    <div className="text-[8px] font-mono text-slate-550 uppercase font-bold mb-1">Charger-2 Source-1</div>
                                    <div className="text-xs font-bold text-white font-mono">{activeFeeder.charger2Source1 || 'Not Configured'}</div>
                                  </div>
                                  <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                                    <div className="text-[8px] font-mono text-slate-550 uppercase font-bold mb-1">Charger-2 Source-2</div>
                                    <div className="text-xs font-bold text-white font-mono">{activeFeeder.charger2Source2 || 'Not Configured'}</div>
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
                              <div className="text-[8px] font-mono text-slate-550 uppercase font-bold mb-1">Battery bank type</div>
                              <div className="text-xs font-bold text-white font-mono">{activeFeeder.batteryBankType || 'Not Configured'}</div>
                            </div>

                            {activeFeeder.batteryBankType === 'Single battery bank' && (
                              <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-2">
                                <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Battery Bank Specifications</span>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">Battery bank cell no.</span>
                                    <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank1CellCount || 'Not Configured'}</span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">Battery bank Ah. rating</span>
                                    <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank1AhRating || 'Not Configured'}</span>
                                  </div>
                                </div>
                              </div>
                            )}

                            {activeFeeder.batteryBankType === 'Double battery bank' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-2">
                                  <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Battery Bank 1 Details</span>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <span className="text-[8px] uppercase font-mono text-slate-400 block font-bold">Battery bank 1 cell no.</span>
                                      <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank1CellCount || 'Not Configured'}</span>
                                    </div>
                                    <div>
                                      <span className="text-[8px] uppercase font-mono text-slate-400 block font-bold">Battery bank 1 Ah. rating</span>
                                      <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank1AhRating || 'Not Configured'}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4 space-y-2">
                                  <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">Battery Bank 2 Details</span>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <span className="text-[8px] uppercase font-mono text-slate-400 block font-bold">Battery bank 2 cell no.</span>
                                      <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank2CellCount || 'Not Configured'}</span>
                                    </div>
                                    <div>
                                      <span className="text-[8px] uppercase font-mono text-slate-400 block font-bold">Battery bank 2 Ah. rating</span>
                                      <span className="text-xs font-bold text-amber-400 font-mono">{activeFeeder.batteryBank2AhRating || 'Not Configured'}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Fuses & Control Protection Section */}
                {activeFeeder.type !== 'ACDB' && 
                 activeFeeder.type !== 'DCDB' && 
                 activeFeeder.type !== 'UPS' && 
                 activeFeeder.type !== 'Battery charger' && 
                 activeFeeder.type !== 'MCC SFU Incomer' && 
                 activeFeeder.type !== 'MCC Motor feeder' && 
                 activeFeeder.type !== 'MCC Outgoing feeder' && (
                  <div className="mt-8 border-t border-white/5 pt-6 text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" /> Auxiliary Control Circuit Fuses
                        </h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">Define control auxiliary fuses, rating, locations, and system safety assignments.</p>
                      </div>
                    </div>
                    
                    <div className="space-y-6">
                      {/* Add Fuse Form (Only for Editor) */}
                      {isEditor && (
                        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl space-y-3">
                          <h5 className="text-[10px] uppercase font-mono tracking-wider text-slate-300 font-bold flex items-center gap-1.5">
                            <Plus className="w-3.5 h-3.5 text-blue-400" /> Record New Fuse Detail
                          </h5>
                          <form onSubmit={handleAddFuse} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                            <div>
                              <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Fuse Detail / Designation</label>
                              <input
                                type="text"
                                required
                                value={newFuseDetail}
                                onChange={(e) => setNewFuseDetail(e.target.value)}
                                placeholder="e.g. 220V DC Control Supply (F1)"
                                className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                              />
                            </div>
                            
                            <div>
                              <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Fuse Rating</label>
                              <div className="flex gap-1.5">
                                <select
                                  value={newFuseRating}
                                  onChange={(e) => setNewFuseRating(e.target.value)}
                                  className="w-1/2 bg-slate-950 border border-white/10 rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                >
                                  <option value="2A">2A</option>
                                  <option value="2A HRC">2A HRC</option>
                                  <option value="4A">4A</option>
                                  <option value="6A">6A</option>
                                  <option value="10A">10A</option>
                                  <option value="10A HRC">10A HRC</option>
                                  <option value="16A">16A</option>
                                  <option value="16A HRC">16A HRC</option>
                                  <option value="20A">20A</option>
                                  <option value="32A">32A</option>
                                </select>
                                <input
                                  type="text"
                                  placeholder="Or Custom"
                                  value={newFuseRating}
                                  onChange={(e) => setNewFuseRating(e.target.value)}
                                  className="w-1/2 bg-slate-950 border border-white/10 rounded px-2 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Use / Purpose of Fuse</label>
                              <input
                                type="text"
                                value={newFuseUse}
                                onChange={(e) => setNewFuseUse(e.target.value)}
                                placeholder="e.g. Protection circuit & main trip relay coil"
                                className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-sans"
                              />
                            </div>

                            <div>
                              <button
                                type="submit"
                                className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer h-[32px]"
                              >
                                <Plus className="w-3.5 h-3.5" /> Save Fuse Record
                              </button>
                            </div>
                          </form>
                        </div>
                      )}

                      {/* Fuse Records Horizontal Table */}
                      <div className="w-full space-y-2">
                        {(!activeFeeder.fuses || activeFeeder.fuses.length === 0) ? (
                          <div className="h-full min-h-[140px] flex flex-col items-center justify-center border border-dashed border-white/10 bg-white/[0.01] rounded-xl p-6 text-center">
                            <ShieldCheck className="w-8 h-8 text-slate-600 stroke-[1] mb-2 animate-pulse" />
                            <p className="text-[10px] font-mono text-slate-450 font-bold uppercase tracking-wider">No Fuse Details Entered</p>
                            <p className="text-[9.5px] text-slate-500 max-w-sm mt-1 leading-relaxed">Specify ratings, detail specifications & uses of fuses on this feeder.</p>
                          </div>
                        ) : (
                          <div className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950/45">
                            <table className="w-full text-left font-mono text-xs text-slate-300 border-collapse min-w-[600px]">
                              <thead className="bg-slate-950 text-[10px] text-amber-400 uppercase tracking-wider border-b border-white/10 font-bold">
                                <tr>
                                  <th className="p-3 w-12 text-center text-slate-500">#</th>
                                  <th className="p-3">Fuse Detail / Designation</th>
                                  <th className="p-3">Fuse Rating</th>
                                  <th className="p-3">Use / Purpose of Fuse</th>
                                  {isEditor && <th className="p-3 text-right w-20">Action</th>}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5 bg-slate-900/30">
                                {activeFeeder.fuses.map((fuse, idx) => (
                                  <tr key={fuse.id} className="hover:bg-white/5 transition-colors">
                                    <td className="p-3 text-center text-slate-500 text-[11px]">{idx + 1}</td>
                                    <td className="p-3 font-bold text-white text-xs">{fuse.detail}</td>
                                    <td className="p-3">
                                      <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                                        {fuse.rating || 'N/A'}
                                      </span>
                                    </td>
                                    <td className="p-3 text-slate-300 text-[11px] font-sans italic">{fuse.useOfFuse || '-'}</td>
                                    {isEditor && (
                                      <td className="p-3 text-right">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteFuse(fuse.id)}
                                          className="text-slate-500 hover:text-red-400 p-1.5 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                                          title="Delete fuse record"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ACDB / DCDB Outgoing Feeders Section */}
                {(activeFeeder.type === 'ACDB' || activeFeeder.type === 'DCDB') && (
                  <div className="mt-8 border-t border-white/5 pt-6 text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-2">
                          <Layers className="w-4 h-4 text-sky-400 animate-pulse" /> Outgoing Feeders / Load Circuits List
                        </h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          List and configure all the auxiliary load feeders distributed by this {activeFeeder.type} distribution board.
                        </p>
                      </div>
                    </div>
                    
                    <div className="space-y-6">
                      {/* Add Sub-Feeder Form (Horizontal Layout) */}
                      {isEditor && (
                        <div className="bg-slate-900/40 border border-blue-500/10 p-4 rounded-xl space-y-3">
                          <h5 className="text-[10px] uppercase font-mono tracking-wider text-slate-200 font-bold flex items-center gap-1.5">
                            <Plus className="w-3.5 h-3.5 text-blue-400" /> Add Outgoing Feeder / Load Circuit
                          </h5>
                          <form onSubmit={handleAddFuse} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                            <div>
                              <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Feeder Name / Designation</label>
                              <input
                                type="text"
                                required
                                value={newFuseDetail}
                                onChange={(e) => setNewFuseDetail(e.target.value)}
                                placeholder="e.g. Battery Charger 1 Input"
                                className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                              />
                            </div>
                            
                            <div>
                              <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">SFU / MCCB / MCB</label>
                              <input
                                type="text"
                                required
                                value={newFuseSfuMccbMcbRating}
                                onChange={(e) => setNewFuseSfuMccbMcbRating(e.target.value)}
                                placeholder="e.g. 32A SFU, 16A MCB"
                                className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                              />
                            </div>
                            
                            <div>
                              <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Fuse Rating</label>
                              <input
                                type="text"
                                required
                                value={newFuseRating}
                                onChange={(e) => setNewFuseRating(e.target.value)}
                                placeholder="e.g. 2A HRC, N/A"
                                className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                              />
                            </div>

                            <div>
                              <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Use / Connected Load</label>
                              <input
                                type="text"
                                value={newFuseUse}
                                onChange={(e) => setNewFuseUse(e.target.value)}
                                placeholder="e.g. Relays control supply, space heater"
                                className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-sans"
                              />
                            </div>

                            <div>
                              <button
                                type="submit"
                                className="w-full py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer h-[32px]"
                              >
                                <Plus className="w-3.5 h-3.5" /> Save Feeder
                              </button>
                            </div>
                          </form>
                        </div>
                      )}

                      {/* Sub-Feeder Records List (Horizontal Table) */}
                      <div className="w-full space-y-2">
                        {(!activeFeeder.fuses || activeFeeder.fuses.length === 0) ? (
                          <div className="h-full min-h-[140px] flex flex-col items-center justify-center border border-dashed border-sky-500/10 bg-sky-500/[0.01] rounded-xl p-6 text-center">
                            <Layers className="w-8 h-8 text-slate-600 stroke-[1] mb-2 animate-pulse" />
                            <p className="text-[10px] font-mono text-slate-450 font-bold uppercase tracking-wider">No Feeders Entered</p>
                            <p className="text-[9.5px] text-slate-500 max-w-sm mt-1 leading-relaxed">
                              Add the auxiliary feeders or circuit allocations of this {activeFeeder.type} panel to document their protection and rating profiles.
                            </p>
                          </div>
                        ) : (
                          <div className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950/45">
                            <table className="w-full text-left font-mono text-xs text-slate-300 border-collapse min-w-[700px]">
                              <thead className="bg-slate-950 text-[10px] text-sky-400 uppercase tracking-wider border-b border-white/10 font-bold">
                                <tr>
                                  <th className="p-3 w-12 text-center text-slate-500">#</th>
                                  <th className="p-3">Feeder Name / Designation</th>
                                  <th className="p-3">SFU / MCCB / MCB</th>
                                  <th className="p-3">Fuse Rating</th>
                                  <th className="p-3">Use / Connected Load</th>
                                  {isEditor && <th className="p-3 text-right w-20">Action</th>}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5 bg-slate-900/30">
                                {activeFeeder.fuses.map((fuse, idx) => (
                                  <tr key={fuse.id} className="hover:bg-white/5 transition-colors">
                                    <td className="p-3 text-center text-slate-500 text-[11px]">{idx + 1}</td>
                                    <td className="p-3 font-bold text-white text-xs">{fuse.detail}</td>
                                    <td className="p-3">
                                      <span className="text-[10px] font-mono font-bold text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded">
                                        {fuse.sfuMccbMcbRating || 'N/A'}
                                      </span>
                                    </td>
                                    <td className="p-3">
                                      <span className="text-[10px] font-mono font-bold text-fuchsia-400 bg-fuchsia-500/10 border border-fuchsia-500/20 px-2 py-0.5 rounded">
                                        {fuse.rating || 'N/A'}
                                      </span>
                                    </td>
                                    <td className="p-3 text-slate-300 text-[11px] font-sans italic">{fuse.useOfFuse || '-'}</td>
                                    {isEditor && (
                                      <td className="p-3 text-right">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteFuse(fuse.id)}
                                          className="text-slate-500 hover:text-red-400 p-1.5 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                                          title="Delete feeder"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 📊 TESTING, INSULATION & MAINTENANCE RECORDS SECTION (Generator & DAVR/Exciter Panels Only) */}
                {(activeFeeder.type === 'Generator' || activeFeeder.type === 'Excitation Panel' || activeFeeder.type.toLowerCase().includes('davr') || activeFeeder.type.toLowerCase().includes('exciter') || activeFeeder.name.toLowerCase().includes('davr') || activeFeeder.name.toLowerCase().includes('exciter') || activeFeeder.name.toLowerCase().includes('generator')) && (
                  <div className="mt-8 border-t border-white/10 pt-6 text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                      <div>
                        <h4 className="text-sm font-bold uppercase tracking-wider text-emerald-400 font-mono flex items-center gap-2">
                          <Activity className="w-4.5 h-4.5 text-emerald-400" />
                          {(activeFeeder.type === 'Generator' || activeFeeder.type === 'Excitation Panel' || activeFeeder.type.toLowerCase().includes('davr') || activeFeeder.type.toLowerCase().includes('exciter'))
                            ? 'Insulation Resistance, Field Resistance & Testing History'
                            : 'Insulation Resistance & Testing History'}
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-1 font-sans">
                          {activeFeeder.type === 'Generator'
                            ? 'Record and track multiple testing history dates, Stator & Exciter IR values, Field Resistance, DAVR Step tests, and CO2 Panel PM over time. Enter single values to save instantly.'
                            : (activeFeeder.type === 'Excitation Panel' || activeFeeder.type.toLowerCase().includes('davr') || activeFeeder.type.toLowerCase().includes('exciter'))
                            ? 'Record and track multiple testing history dates, Stator & Exciter IR values, Field Resistance, and DAVR Step tests over time. Enter single values to save instantly.'
                            : 'Record and track testing history dates and Insulation Resistance (IR) values over time. Enter single values to save instantly.'}
                        </p>
                      </div>
                    </div>

                  <div className="space-y-6">
                    {/* 1. INSULATION RESISTANCE (IR) VALUE RECORDS - Generator & Excitation Panel Only */}
                    {(activeFeeder.type === 'Generator' || activeFeeder.type === 'Excitation Panel') && (
                      <div className="bg-slate-900/50 border border-white/10 rounded-2xl p-5 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                          <div className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-emerald-400" />
                            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-200 font-mono">
                              Insulation Resistance (IR) Value Records ({activeFeeder.irTestRecords?.length || 0})
                            </h5>
                          </div>
                          <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded font-bold uppercase">
                            Stator, Exciter & Rotor IR
                          </span>
                        </div>

                        {/* Add IR Record Form */}
                        {isEditor && (
                          <div className="bg-slate-950/60 p-3.5 rounded-xl border border-white/5 space-y-3">
                            <p className="text-[10px] font-mono font-bold text-slate-300 uppercase tracking-wider">
                              + Log New IR Test Entry (Instant Save)
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">IR Type</label>
                                <select
                                  value={irTestForm.testType}
                                  onChange={(e) => setIrTestForm({ ...irTestForm, testType: e.target.value as any })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                                >
                                  <option value="Stator IR">Stator IR</option>
                                  <option value="Exciter IR">Exciter IR</option>
                                  <option value="Rotor IR">Rotor IR</option>
                                  <option value="General IR">General IR</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">IR Value (MΩ / GΩ)</label>
                                <input
                                  type="text"
                                  placeholder="e.g. 500 MΩ, 2.5 GΩ"
                                  value={irTestForm.value}
                                  onChange={(e) => setIrTestForm({ ...irTestForm, value: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Test Date</label>
                                <input
                                  type="date"
                                  value={irTestForm.testDate}
                                  onChange={(e) => setIrTestForm({ ...irTestForm, testDate: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Tested By / Remarks</label>
                                <input
                                  type="text"
                                  placeholder="Tester name or notes"
                                  value={irTestForm.remarks}
                                  onChange={(e) => setIrTestForm({ ...irTestForm, remarks: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                                />
                              </div>
                              <div className="flex items-end">
                                <button
                                  type="button"
                                  onClick={() => handleAddIrTestRecord(activeFeeder)}
                                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold py-1.5 px-3 rounded-lg transition-all shadow-md shadow-emerald-600/20 cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <Plus className="w-3.5 h-3.5" /> Save IR Value
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* IR History Table */}
                        {activeFeeder.irTestRecords && activeFeeder.irTestRecords.length > 0 ? (
                          <div className="overflow-x-auto rounded-xl border border-white/5">
                            <table className="w-full text-left font-mono text-xs text-slate-300">
                              <thead className="bg-slate-950 text-[10px] text-slate-400 uppercase tracking-wider border-b border-white/5">
                                <tr>
                                  <th className="p-3">Test Type</th>
                                  <th className="p-3">IR Value</th>
                                  <th className="p-3">Test Date</th>
                                  <th className="p-3">Tested By</th>
                                  <th className="p-3">Remarks</th>
                                  {isEditor && <th className="p-3 text-right">Action</th>}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5 bg-slate-900/30">
                                {activeFeeder.irTestRecords.map((record) => (
                                  <tr key={record.id} className="hover:bg-white/5 transition-colors">
                                    <td className="p-3">
                                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                                        record.testType === 'Stator IR' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                                        record.testType === 'Exciter IR' ? 'bg-teal-500/10 border-teal-500/30 text-teal-400' :
                                        'bg-blue-500/10 border-blue-500/30 text-blue-400'
                                      }`}>
                                        {record.testType}
                                      </span>
                                    </td>
                                    <td className="p-3 text-white font-bold text-sm">{record.value}</td>
                                    <td className="p-3 text-amber-300">{record.testDate}</td>
                                    <td className="p-3 text-slate-400">{record.testedBy || 'N/A'}</td>
                                    <td className="p-3 text-slate-400 italic text-[11px] font-sans">{record.remarks || '-'}</td>
                                    {isEditor && (
                                      <td className="p-3 text-right">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteIrTestRecord(activeFeeder, record.id)}
                                          className="text-slate-500 hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                                          title="Delete entry"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 italic font-mono py-1">No IR test records saved yet. Use the form above to add IR test entries.</p>
                        )}
                      </div>
                    )}

                    {/* 2. FIELD RESISTANCE VALUE RECORDS - Generator & Excitation/DAVR Panel Only */}
                    {(activeFeeder.type === 'Generator' || activeFeeder.type === 'Excitation Panel' || activeFeeder.type.toLowerCase().includes('davr') || activeFeeder.type.toLowerCase().includes('exciter')) && (
                      <div className="bg-slate-900/50 border border-white/10 rounded-2xl p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-white/5 pb-3">
                        <div className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-amber-400" />
                          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-200 font-mono">
                            Field Resistance Value Records ({activeFeeder.fieldResistanceRecords?.length || 0})
                          </h5>
                        </div>
                        <span className="text-[9px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded font-bold uppercase">
                          Exciter & Rotor Field Resistance
                        </span>
                      </div>

                      {/* Add Field Resistance Form */}
                      {isEditor && (
                        <div className="bg-slate-950/60 p-3.5 rounded-xl border border-white/5 space-y-3">
                          <p className="text-[10px] font-mono font-bold text-slate-300 uppercase tracking-wider">
                            + Log Field Resistance Reading (Instant Save)
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                            <div>
                              <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Resistance Value (Ω)</label>
                              <input
                                type="text"
                                placeholder="e.g. 0.45 Ω, 1.2 Ω"
                                value={fieldResForm.value}
                                onChange={(e) => setFieldResForm({ ...fieldResForm, value: e.target.value })}
                                className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Temperature (°C)</label>
                              <input
                                type="text"
                                placeholder="e.g. 25 °C"
                                value={fieldResForm.temperature}
                                onChange={(e) => setFieldResForm({ ...fieldResForm, temperature: e.target.value })}
                                className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Test Date</label>
                              <input
                                type="date"
                                value={fieldResForm.testDate}
                                onChange={(e) => setFieldResForm({ ...fieldResForm, testDate: e.target.value })}
                                className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Remarks / Tested By</label>
                              <input
                                type="text"
                                placeholder="Remarks or notes"
                                value={fieldResForm.remarks}
                                onChange={(e) => setFieldResForm({ ...fieldResForm, remarks: e.target.value })}
                                className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                              />
                            </div>
                            <div className="flex items-end">
                              <button
                                type="button"
                                onClick={() => handleAddFieldResRecord(activeFeeder)}
                                className="w-full bg-amber-600 hover:bg-amber-500 text-white font-mono text-xs font-bold py-1.5 px-3 rounded-lg transition-all shadow-md shadow-amber-600/20 cursor-pointer flex items-center justify-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" /> Save Resistance
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Field Resistance History Table */}
                      {activeFeeder.fieldResistanceRecords && activeFeeder.fieldResistanceRecords.length > 0 ? (
                        <div className="overflow-x-auto rounded-xl border border-white/5">
                          <table className="w-full text-left font-mono text-xs text-slate-300">
                            <thead className="bg-slate-950 text-[10px] text-slate-400 uppercase tracking-wider border-b border-white/5">
                              <tr>
                                <th className="p-3">Field Resistance</th>
                                <th className="p-3">Temp (°C)</th>
                                <th className="p-3">Test Date</th>
                                <th className="p-3">Tested By</th>
                                <th className="p-3">Remarks</th>
                                {isEditor && <th className="p-3 text-right">Action</th>}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 bg-slate-900/30">
                              {activeFeeder.fieldResistanceRecords.map((record) => (
                                <tr key={record.id} className="hover:bg-white/5 transition-colors">
                                  <td className="p-3 text-amber-400 font-bold text-sm">{record.value}</td>
                                  <td className="p-3 text-slate-300">{record.temperature || 'N/A'}</td>
                                  <td className="p-3 text-emerald-400">{record.testDate}</td>
                                  <td className="p-3 text-slate-400">{record.testedBy || 'N/A'}</td>
                                  <td className="p-3 text-slate-400 italic text-[11px] font-sans">{record.remarks || '-'}</td>
                                  {isEditor && (
                                    <td className="p-3 text-right">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteFieldResRecord(activeFeeder, record.id)}
                                        className="text-slate-500 hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                                        title="Delete entry"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic font-mono py-1">No Field Resistance records saved yet.</p>
                      )}
                    </div>
                    )}

                    {/* 3. DAVR STEP TEST & DAVR PM TESTING RECORDS */}
                    {(activeFeeder.type === 'Generator' || activeFeeder.type === 'Excitation Panel') && (
                      <div className="bg-slate-900/50 border border-white/10 rounded-2xl p-5 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-blue-400" />
                            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-200 font-mono">
                              DAVR Step Test & DAVR PM Testing Records ({activeFeeder.davrTestRecords?.length || 0})
                            </h5>
                          </div>
                          <span className="text-[9px] font-mono text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded font-bold uppercase">
                            DAVR Maintenance & Step Tests
                          </span>
                        </div>

                        {/* Add DAVR Test Form */}
                        {isEditor && (
                          <div className="bg-slate-950/60 p-3.5 rounded-xl border border-white/5 space-y-3">
                            <p className="text-[10px] font-mono font-bold text-slate-300 uppercase tracking-wider">
                              + Log DAVR Test / PM Entry
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">DAVR Test Type</label>
                                <select
                                  value={davrTestForm.testType}
                                  onChange={(e) => setDavrTestForm({ ...davrTestForm, testType: e.target.value as any })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                >
                                  <option value="DAVR Step Test">Last DAVR Step Test</option>
                                  <option value="DAVR PM & Testing">Last DAVR PM & Testing</option>
                                  <option value="Routine Test">Routine Test</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Test Date</label>
                                <input
                                  type="date"
                                  value={davrTestForm.testDate}
                                  onChange={(e) => setDavrTestForm({ ...davrTestForm, testDate: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Status / Result</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Satisfactory, 5% step OK"
                                  value={davrTestForm.status}
                                  onChange={(e) => setDavrTestForm({ ...davrTestForm, status: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Remarks / Tested By</label>
                                <input
                                  type="text"
                                  placeholder="Remarks"
                                  value={davrTestForm.remarks}
                                  onChange={(e) => setDavrTestForm({ ...davrTestForm, remarks: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50"
                                />
                              </div>
                              <div className="flex items-end">
                                <button
                                  type="button"
                                  onClick={() => handleAddDavrTestRecord(activeFeeder)}
                                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold py-1.5 px-3 rounded-lg transition-all shadow-md shadow-blue-600/20 cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <Plus className="w-3.5 h-3.5" /> Save DAVR Test
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* DAVR History Table */}
                        {activeFeeder.davrTestRecords && activeFeeder.davrTestRecords.length > 0 ? (
                          <div className="overflow-x-auto rounded-xl border border-white/5">
                            <table className="w-full text-left font-mono text-xs text-slate-300">
                              <thead className="bg-slate-950 text-[10px] text-slate-400 uppercase tracking-wider border-b border-white/5">
                                <tr>
                                  <th className="p-3">Test Type</th>
                                  <th className="p-3">Test Date</th>
                                  <th className="p-3">Status</th>
                                  <th className="p-3">Tested By</th>
                                  <th className="p-3">Remarks</th>
                                  {isEditor && <th className="p-3 text-right">Action</th>}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5 bg-slate-900/30">
                                {activeFeeder.davrTestRecords.map((record) => (
                                  <tr key={record.id} className="hover:bg-white/5 transition-colors">
                                    <td className="p-3">
                                      <span className="px-2 py-0.5 text-[10px] font-bold rounded border bg-blue-500/10 border-blue-500/30 text-blue-400">
                                        {record.testType}
                                      </span>
                                    </td>
                                    <td className="p-3 text-amber-300 font-bold">{record.testDate}</td>
                                    <td className="p-3 text-emerald-400 font-bold">{record.status || 'OK'}</td>
                                    <td className="p-3 text-slate-400">{record.testedBy || 'N/A'}</td>
                                    <td className="p-3 text-slate-400 italic text-[11px] font-sans">{record.remarks || '-'}</td>
                                    {isEditor && (
                                      <td className="p-3 text-right">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteDavrTestRecord(activeFeeder, record.id)}
                                          className="text-slate-500 hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                                          title="Delete entry"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 italic font-mono py-1">No DAVR test records saved yet.</p>
                        )}
                      </div>
                    )}

                    {/* 4. CO2 PANEL PM & TESTING RECORDS */}
                    {activeFeeder.type === 'Generator' && (
                      <div className="bg-slate-900/50 border border-white/10 rounded-2xl p-5 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-red-400" />
                            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-200 font-mono">
                              CO2 Panel PM & Testing Records ({activeFeeder.co2PanelTestRecords?.length || 0})
                            </h5>
                          </div>
                          <span className="text-[9px] font-mono text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded font-bold uppercase">
                            Fire Protection CO2 System
                          </span>
                        </div>

                        {/* Add CO2 Test Form */}
                        {isEditor && (
                          <div className="bg-slate-950/60 p-3.5 rounded-xl border border-white/5 space-y-3">
                            <p className="text-[10px] font-mono font-bold text-slate-300 uppercase tracking-wider">
                              + Log CO2 Panel PM & Testing Entry
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">PM / Test Date</label>
                                <input
                                  type="date"
                                  value={co2TestForm.testDate}
                                  onChange={(e) => setCo2TestForm({ ...co2TestForm, testDate: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-red-500/50 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Status / Pressure</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Pressure 50 bar OK"
                                  value={co2TestForm.pressureCheck}
                                  onChange={(e) => setCo2TestForm({ ...co2TestForm, pressureCheck: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500/50 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">System Condition</label>
                                <select
                                  value={co2TestForm.status}
                                  onChange={(e) => setCo2TestForm({ ...co2TestForm, status: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500/50 font-mono"
                                >
                                  <option value="Healthy">Healthy / Operational</option>
                                  <option value="Serviced">Serviced & Tested</option>
                                  <option value="Refill Required">Refill Required</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Tested By / Remarks</label>
                                <input
                                  type="text"
                                  placeholder="Technician & notes"
                                  value={co2TestForm.remarks}
                                  onChange={(e) => setCo2TestForm({ ...co2TestForm, remarks: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500/50"
                                />
                              </div>
                              <div className="flex items-end">
                                <button
                                  type="button"
                                  onClick={() => handleAddCo2TestRecord(activeFeeder)}
                                  className="w-full bg-red-600 hover:bg-red-500 text-white font-mono text-xs font-bold py-1.5 px-3 rounded-lg transition-all shadow-md shadow-red-600/20 cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <Plus className="w-3.5 h-3.5" /> Save CO2 Test
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* CO2 History Table */}
                        {activeFeeder.co2PanelTestRecords && activeFeeder.co2PanelTestRecords.length > 0 ? (
                          <div className="overflow-x-auto rounded-xl border border-white/5">
                            <table className="w-full text-left font-mono text-xs text-slate-300">
                              <thead className="bg-slate-950 text-[10px] text-slate-400 uppercase tracking-wider border-b border-white/5">
                                <tr>
                                  <th className="p-3">PM Date</th>
                                  <th className="p-3">Pressure / Status</th>
                                  <th className="p-3">Condition</th>
                                  <th className="p-3">Tested By</th>
                                  <th className="p-3">Remarks</th>
                                  {isEditor && <th className="p-3 text-right">Action</th>}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5 bg-slate-900/30">
                                {activeFeeder.co2PanelTestRecords.map((record) => (
                                  <tr key={record.id} className="hover:bg-white/5 transition-colors">
                                    <td className="p-3 text-amber-300 font-bold">{record.testDate}</td>
                                    <td className="p-3 text-white">{record.pressureCheck || 'Checked'}</td>
                                    <td className="p-3 text-emerald-400 font-bold">{record.status || 'Healthy'}</td>
                                    <td className="p-3 text-slate-400">{record.testedBy || 'N/A'}</td>
                                    <td className="p-3 text-slate-400 italic text-[11px] font-sans">{record.remarks || '-'}</td>
                                    {isEditor && (
                                      <td className="p-3 text-right">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteCo2TestRecord(activeFeeder, record.id)}
                                          className="text-slate-500 hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                                          title="Delete entry"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 italic font-mono py-1">No CO2 Panel PM records saved yet.</p>
                        )}
                      </div>
                    )}

                    {/* 5. AUTO CHANGEOVER (ACO) CHECK RECORDS (Hidden) */}
                    {false && (
                      <div className="bg-slate-900/50 border border-white/10 rounded-2xl p-5 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                          <div className="flex items-center gap-2">
                            <Repeat className="w-4 h-4 text-purple-400" />
                            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-200 font-mono">
                              Auto Changeover (ACO) Check Log ({activeFeeder.acoCheckRecords?.length || 0})
                            </h5>
                          </div>
                          <span className="text-[9px] font-mono text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded font-bold uppercase">
                            ACO Scheme Functional Testing
                          </span>
                        </div>

                        {/* Add ACO Check Form */}
                        {isEditor && (
                          <div className="bg-slate-950/60 p-3.5 rounded-xl border border-white/5 space-y-3">
                            <p className="text-[10px] font-mono font-bold text-slate-300 uppercase tracking-wider">
                              + Log Auto Changeover (ACO) Check Entry
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Check Date</label>
                                <input
                                  type="date"
                                  value={acoCheckForm.checkDate}
                                  onChange={(e) => setAcoCheckForm({ ...acoCheckForm, checkDate: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500/50 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Result</label>
                                <select
                                  value={acoCheckForm.result}
                                  onChange={(e) => setAcoCheckForm({ ...acoCheckForm, result: e.target.value as any })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500/50 font-mono"
                                >
                                  <option value="Pass">Pass / Satisfactory</option>
                                  <option value="Satisfactory">Satisfactory</option>
                                  <option value="Fail">Fail</option>
                                  <option value="Requires Maintenance">Requires Maintenance</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Tested By</label>
                                <input
                                  type="text"
                                  placeholder="Engineer name"
                                  value={acoCheckForm.testedBy}
                                  onChange={(e) => setAcoCheckForm({ ...acoCheckForm, testedBy: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500/50 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-mono text-slate-400 uppercase font-semibold mb-1">Observations</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Bus coupler trip & close timing verified"
                                  value={acoCheckForm.observations}
                                  onChange={(e) => setAcoCheckForm({ ...acoCheckForm, observations: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500/50"
                                />
                              </div>
                              <div className="flex items-end">
                                <button
                                  type="button"
                                  onClick={() => handleAddAcoCheckRecord(activeFeeder)}
                                  className="w-full bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold py-1.5 px-3 rounded-lg transition-all shadow-md shadow-purple-600/20 cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <Plus className="w-3.5 h-3.5" /> Save ACO Check
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ACO History Table */}
                        {activeFeeder.acoCheckRecords && activeFeeder.acoCheckRecords.length > 0 ? (
                          <div className="overflow-x-auto rounded-xl border border-white/5">
                            <table className="w-full text-left font-mono text-xs text-slate-300">
                              <thead className="bg-slate-950 text-[10px] text-slate-400 uppercase tracking-wider border-b border-white/5">
                                <tr>
                                  <th className="p-3">Check Date</th>
                                  <th className="p-3">Result</th>
                                  <th className="p-3">Tested By</th>
                                  <th className="p-3">Observations</th>
                                  {isEditor && <th className="p-3 text-right">Action</th>}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5 bg-slate-900/30">
                                {activeFeeder.acoCheckRecords.map((record) => (
                                  <tr key={record.id} className="hover:bg-white/5 transition-colors">
                                    <td className="p-3 text-amber-300 font-bold">{record.checkDate}</td>
                                    <td className="p-3">
                                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                                        record.result === 'Pass' || record.result === 'Satisfactory' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-red-500/10 border-red-500/30 text-red-400'
                                      }`}>
                                        {record.result}
                                      </span>
                                    </td>
                                    <td className="p-3 text-slate-400">{record.testedBy || 'N/A'}</td>
                                    <td className="p-3 text-slate-300 italic text-[11px] font-sans">{record.observations || '-'}</td>
                                    {isEditor && (
                                      <td className="p-3 text-right">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteAcoCheckRecord(activeFeeder, record.id)}
                                          className="text-slate-500 hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                                          title="Delete entry"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 italic font-mono py-1">No ACO Check records saved yet.</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                )}

              </div>
            )}

            {/* TAB: AUTO CHANGEOVER */}
            {activeFeederTab === 'auto_changeover' && activeFeeder.type === 'Buscoupler' && (
              <div className="space-y-6 animate-in fade-in duration-150 text-left">
                {/* Page Header */}
                <div className="flex justify-between items-center pb-2 border-b border-white/5 gap-2 flex-wrap sm:flex-nowrap">
                  <div>
                    <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                      <Repeat className="w-4 h-4 text-emerald-400" /> Auto Changeover (ACO) Scheme Testing
                    </h3>
                    <p className="text-[11px] text-slate-300 font-mono mt-0.5">
                      Functional check parameters, interlocking logic & trip blocking details for {activeFeeder.name} ({activeFeeder.feederNo})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 text-xs font-mono font-bold rounded-lg border ${
                      activeFeeder.acoChecked === 'Yes'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : activeFeeder.acoChecked === 'No'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                        : 'bg-slate-800 border-white/10 text-slate-400'
                    }`}>
                      ACO Checked: {activeFeeder.acoChecked ? activeFeeder.acoChecked.toUpperCase() : 'NOT SET'}
                    </span>
                  </div>
                </div>

                {/* Section 1: ACO Checked Selection & Date */}
                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-5 shadow-xl space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/5">
                    <div className="space-y-1">
                      <label className="block text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
                        ACO checked or not? *
                      </label>
                      <p className="text-[11px] text-slate-400">
                        Specify if the Auto Changeover scheme verification and interlocking tests have been performed.
                      </p>
                    </div>

                    {isEditor ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSetAcoChecked('Yes')}
                          className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-1.5 cursor-pointer ${
                            activeFeeder.acoChecked === 'Yes'
                              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-400'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-white/10'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" /> YES (ACO Checked)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetAcoChecked('No')}
                          className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-1.5 cursor-pointer ${
                            activeFeeder.acoChecked === 'No'
                              ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30 ring-2 ring-rose-400'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-white/10'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" /> NO (Not Checked)
                        </button>
                      </div>
                    ) : (
                      <div className="px-3 py-1.5 rounded-xl text-xs font-bold font-mono border bg-slate-800/80 border-white/10 text-white">
                        {activeFeeder.acoChecked === 'Yes' ? '✅ ACO Checked' : activeFeeder.acoChecked === 'No' ? '❌ ACO Not Checked' : 'Not Specified'}
                      </div>
                    )}
                  </div>

                  {/* When ACO checked === 'Yes', display Date of Checking & Table */}
                  {activeFeeder.acoChecked === 'Yes' ? (
                    <div className="space-y-5 animate-in fade-in duration-150 pt-2">
                      {/* A. Date of Checking */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950/60 p-4 rounded-xl border border-white/5">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" /> A. Date of Checking *
                          </label>
                          {isEditor ? (
                            <input
                              type="date"
                              value={activeFeeder.acoCheckDate || ''}
                              onChange={(e) => handleSetAcoCheckDate(e.target.value)}
                              className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                            />
                          ) : (
                            <p className="text-xs font-mono text-white font-semibold bg-slate-900 px-3 py-2 rounded-xl border border-white/10">
                              {activeFeeder.acoCheckDate ? activeFeeder.acoCheckDate : 'No date recorded'}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-400 font-mono bg-slate-900/50 p-3 rounded-xl border border-white/5">
                          <div>
                            <span className="text-slate-500 block text-[10px] uppercase font-bold">Verification Summary</span>
                            <span className="text-white font-bold">
                              {getFeederAcoItems(activeFeeder).filter(i => i.checked).length} of {DEFAULT_ACO_CHECK_ITEMS.length} Checked
                            </span>
                            <span className="text-emerald-400 font-bold ml-2">
                              ({getFeederAcoItems(activeFeeder).filter(i => i.foundOkay).length} Okay)
                            </span>
                          </div>
                          {isEditor && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleBulkAcoAction('okayAll')}
                                className="px-2.5 py-1 text-[10px] font-mono font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg transition-all cursor-pointer"
                              >
                                Select All Okay
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBulkAcoAction('resetAll')}
                                className="px-2.5 py-1 text-[10px] font-mono font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-white/10 rounded-lg transition-all cursor-pointer"
                              >
                                Reset
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* B. Verification Questions Table */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center text-xs font-mono font-bold text-slate-300">
                          <span className="flex items-center gap-1.5">
                            <CheckSquare className="w-3.5 h-3.5 text-emerald-400" /> B. ACO Functional & Interlock Verification Table
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            {isEditor ? 'Click ticks to toggle status' : 'Read-only view'}
                          </span>
                        </div>

                        <div className="overflow-x-auto bg-slate-950/80 border border-white/10 rounded-2xl shadow-xl">
                          <table className="w-full text-left border-collapse min-w-[650px]">
                            <thead>
                              <tr className="border-b border-white/10 bg-slate-900/90 text-[11px] font-mono text-slate-300 font-bold uppercase tracking-wider">
                                <th className="py-3 px-4 w-12 text-center">S.N.</th>
                                <th className="py-3 px-4">ACO Parameter / Verification Question</th>
                                <th className="py-3 px-4 text-center w-40">Checked or Not?</th>
                                <th className="py-3 px-4 text-center w-40">Found Okay or Not?</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 text-xs font-sans">
                              {getFeederAcoItems(activeFeeder).map((item, idx) => (
                                <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                                  <td className="py-3 px-4 text-center font-mono font-bold text-slate-500">
                                    {idx + 1}
                                  </td>
                                  <td className="py-3 px-4 font-medium text-slate-200">
                                    {item.description}
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    {isEditor ? (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleAcoCheckItem(item.id, 'checked')}
                                        className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all flex items-center justify-center gap-1.5 mx-auto cursor-pointer border ${
                                          item.checked
                                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                                            : 'bg-slate-800/80 text-slate-400 border-white/10 hover:bg-slate-700'
                                        }`}
                                      >
                                        <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                                          item.checked ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'border-slate-500 bg-slate-900'
                                        }`}>
                                          {item.checked && <Check className="w-3 h-3 stroke-[3]" />}
                                        </div>
                                        <span>{item.checked ? 'Checked' : 'Not Checked'}</span>
                                      </button>
                                    ) : (
                                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border ${
                                        item.checked
                                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                          : 'bg-slate-800/80 text-slate-500 border-white/10'
                                      }`}>
                                        {item.checked ? <Check className="w-3 h-3" /> : null}
                                        {item.checked ? 'Checked' : 'Not Checked'}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    {isEditor ? (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleAcoCheckItem(item.id, 'foundOkay')}
                                        className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all flex items-center justify-center gap-1.5 mx-auto cursor-pointer border ${
                                          item.foundOkay
                                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/30'
                                            : 'bg-slate-800/80 text-slate-400 border-white/10 hover:bg-slate-700'
                                        }`}
                                      >
                                        <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                                          item.foundOkay ? 'bg-cyan-400 border-cyan-300 text-slate-950' : 'border-slate-500 bg-slate-900'
                                        }`}>
                                          {item.foundOkay && <Check className="w-3 h-3 stroke-[3]" />}
                                        </div>
                                        <span>{item.foundOkay ? 'Found Okay' : 'Not Okay'}</span>
                                      </button>
                                    ) : (
                                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border ${
                                        item.foundOkay
                                          ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                                          : 'bg-slate-800/80 text-slate-500 border-white/10'
                                      }`}>
                                        {item.foundOkay ? <Check className="w-3 h-3" /> : null}
                                        {item.foundOkay ? 'Found Okay' : 'Not Okay'}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : activeFeeder.acoChecked === 'No' ? (
                    <div className="p-6 text-center border border-dashed border-rose-500/20 bg-rose-500/[0.02] rounded-xl space-y-2">
                      <XCircle className="w-8 h-8 text-rose-400 mx-auto opacity-80" />
                      <p className="text-xs font-mono font-bold text-rose-300">ACO Scheme marked as NOT CHECKED</p>
                      <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                        Auto Changeover verification tests are currently not performed or not applicable for this bus coupler session.
                      </p>
                      {isEditor && (
                        <button
                          type="button"
                          onClick={() => handleSetAcoChecked('Yes')}
                          className="mt-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-all shadow"
                        >
                          <Check className="w-3.5 h-3.5" /> Enable & Record ACO Verification
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="p-6 text-center border border-dashed border-white/10 bg-white/[0.01] rounded-xl space-y-2">
                      <Repeat className="w-8 h-8 text-slate-500 mx-auto opacity-60" />
                      <p className="text-xs font-mono font-bold text-slate-300">ACO Verification Status Not Set</p>
                      <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                        Select whether the Auto Changeover (ACO) scheme has been checked above to open the checking date and verification checklist table.
                      </p>
                      {isEditor && (
                        <div className="flex justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleSetAcoChecked('Yes')}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-all shadow"
                          >
                            <Check className="w-3.5 h-3.5" /> Mark as ACO Checked (YES)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: MARSHALLING BOX DETAIL */}
            {activeFeederTab === 'marshalling_box' && (
              <div className="space-y-6 animate-in fade-in duration-150 text-left">
                {/* Page Header */}
                <div className="flex justify-between items-center pb-2 border-b border-white/5 gap-2 flex-wrap sm:flex-nowrap">
                  <div>
                    <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-cyan-400" /> Marshalling Box Detail
                    </h3>
                    <p className="text-[11px] text-slate-300 font-mono mt-0.5">
                      Terminal block schedule and Protection / CT secondary wiring mapping for {activeFeeder.name} ({activeFeeder.feederNo})
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-mono text-xs font-bold rounded-lg">
                      {(activeFeeder.marshallingBoxDetails || []).length} Details Recorded
                    </span>
                  </div>
                </div>

                {/* Form to Add / Edit Detail */}
                {isEditor && (
                  <form onSubmit={(e) => handleSaveMbDetail(e, false)} className="bg-slate-950/80 border border-cyan-500/30 rounded-2xl p-5 space-y-4 shadow-2xl">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                      <span className="text-xs font-bold font-mono text-cyan-400 flex items-center gap-1.5">
                        {editingMbId ? '✏️ Edit Marshalling Box Entry' : '➕ Add Protection / CT Terminal Detail'}
                      </span>
                      {editingMbId && (
                        <button
                          type="button"
                          onClick={() => {
                            setMbForm({ protectionCtDetail: '', tbNo: '' });
                            setEditingMbId(null);
                          }}
                          className="text-[10px] text-slate-400 hover:text-white px-2 py-0.5 rounded bg-white/5 border border-white/10 cursor-pointer"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-[10px] uppercase font-mono text-slate-300 font-bold">
                          Protection / CT Detail *
                        </label>
                        <select
                          required
                          value={
                            isCustomMbDetail || (!MARSHALLING_BOX_PROTECTION_OPTIONS.includes(mbForm.protectionCtDetail) && mbForm.protectionCtDetail !== '')
                              ? 'CUSTOM'
                              : mbForm.protectionCtDetail
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === 'CUSTOM') {
                              setIsCustomMbDetail(true);
                              setMbForm({ ...mbForm, protectionCtDetail: '' });
                            } else {
                              setIsCustomMbDetail(false);
                              setMbForm({ ...mbForm, protectionCtDetail: val });
                            }
                          }}
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-sans cursor-pointer font-semibold"
                        >
                          <option value="">-- Select Protection / CT Detail --</option>
                          <optgroup label="Alarm Signal Contacts">
                            <option value="OTI Alarm">OTI Alarm</option>
                            <option value="HV WTI Alarm">HV WTI Alarm</option>
                            <option value="LV WTI Alarm">LV WTI Alarm</option>
                            <option value="Buchholz alarm">Buchholz alarm</option>
                            <option value="MOG alarm">MOG alarm</option>
                            <option value="MOG OLTC Alarm">MOG OLTC Alarm</option>
                          </optgroup>
                          <optgroup label="Trip Signal Contacts">
                            <option value="OTI Trip">OTI Trip</option>
                            <option value="HV WTI Trip">HV WTI Trip</option>
                            <option value="LV WTI Trip">LV WTI Trip</option>
                            <option value="Buchholz trip">Buchholz trip</option>
                            <option value="OSR Trip">OSR Trip</option>
                            <option value="PRV Trip">PRV Trip</option>
                          </optgroup>
                          <optgroup label="Current Transformers (CT)">
                            <option value="REF CT">REF CT</option>
                            <option value="SEF CT">SEF CT</option>
                          </optgroup>
                          <option value="CUSTOM">⚡ Other / Custom Detail...</option>
                        </select>

                        {(isCustomMbDetail || (!MARSHALLING_BOX_PROTECTION_OPTIONS.includes(mbForm.protectionCtDetail) && mbForm.protectionCtDetail !== '')) && (
                          <input
                            type="text"
                            required
                            value={mbForm.protectionCtDetail}
                            onChange={(e) => setMbForm({ ...mbForm, protectionCtDetail: e.target.value })}
                            placeholder="Type custom Protection / CT Detail..."
                            className="w-full bg-slate-900 border border-cyan-500/50 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-sans mt-1"
                          />
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase font-mono text-slate-300 font-bold">
                          TB No. (Terminal Block No.) *
                        </label>
                        <input
                          type="text"
                          required
                          value={mbForm.tbNo}
                          onChange={(e) => setMbForm({ ...mbForm, tbNo: e.target.value })}
                          placeholder="e.g. TB1-1,2 or TB2-14 or TB-X1-05"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/5">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-lg active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <Bookmark className="w-3.5 h-3.5" /> {editingMbId ? 'Update Detail' : 'Save Detail'}
                      </button>
                      
                      {!editingMbId && (
                        <button
                          type="button"
                          onClick={(e) => handleSaveMbDetail(e, true)}
                          className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-lg active:scale-[0.98] transition-all cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Save & Add Another
                        </button>
                      )}
                    </div>
                  </form>
                )}

                {/* Table Display */}
                {(!activeFeeder.marshallingBoxDetails || activeFeeder.marshallingBoxDetails.length === 0) ? (
                  <div className="bg-slate-950/40 border border-white/5 rounded-2xl p-8 text-center text-slate-400 font-sans space-y-3">
                    <Cpu className="w-10 h-10 text-slate-600 mx-auto" />
                    <p className="text-sm font-semibold text-slate-300">No Marshalling Box details added yet.</p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      {isEditor 
                        ? "Enter Protection/CT detail and TB No. above to populate the terminal block schedule."
                        : "Sign in as Administrator or Operational Coordinator to add Marshalling Box details."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-xs text-slate-400 font-mono">
                      <span>Terminal Block Mapping Table</span>
                    </div>
                    <div className="overflow-x-auto bg-slate-950/80 border border-white/10 rounded-2xl shadow-xl">
                      <table className="w-full text-left border-collapse min-w-[500px]">
                        <thead>
                          <tr className="bg-slate-900/90 border-b border-white/10 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                            <th className="py-3.5 px-4 w-16 text-center">S.NO.</th>
                            <th className="py-3.5 px-4">Protection / CT Detail</th>
                            <th className="py-3.5 px-4 w-52 font-mono">TB No.</th>
                            {isEditor && <th className="py-3.5 px-4 w-28 text-center">Action</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-xs text-slate-200">
                          {activeFeeder.marshallingBoxDetails.map((item, index) => (
                            <tr key={item.id} className="hover:bg-cyan-500/[0.03] transition-colors">
                              <td className="py-3.5 px-4 text-center font-mono font-bold text-cyan-400">
                                {index + 1}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-white">
                                {item.protectionCtDetail}
                              </td>
                              <td className="py-3.5 px-4 font-mono font-bold text-amber-300">
                                <span className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 rounded-md">
                                  {item.tbNo}
                                </span>
                              </td>
                              {isEditor && (
                                <td className="py-3.5 px-4 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEditMbDetail(item)}
                                      title="Edit detail"
                                      className="p-1.5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteMbDetail(item.id)}
                                      title="Delete detail"
                                      className="p-1.5 hover:bg-red-500/10 text-red-400 hover:text-red-300 rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: RELAYS */}
            {activeFeederTab === 'relay' && (
              activeFeeder.type === 'MCC SFU Incomer' || 
              activeFeeder.type === 'MCC Motor feeder' || 
              activeFeeder.type === 'MCC Outgoing feeder'
            ) ? (
              <div className="space-y-6 animate-in fade-in duration-150 text-left">
                <div className="flex justify-between items-center pb-2 border-b border-white/5">
                  <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-blue-400" /> MCC Protection & CT Settings
                  </h3>
                  {isEditor && !isEditingMccProtection && (
                    <button
                      onClick={() => setIsEditingMccProtection(true)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Protection Settings
                    </button>
                  )}
                </div>

                {isEditingMccProtection ? (
                  <form onSubmit={handleMccProtectionSubmit} className="bg-slate-950/85 border border-white/10 rounded-2xl p-6 space-y-5 animate-in slide-in-from-top-2 duration-150 text-left relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-40 w-40 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
                    
                    <div className="flex items-center justify-between border-b border-white/5 pb-3">
                      <div className="space-y-0.5">
                        <span className="text-[9px] uppercase font-mono font-bold tracking-widest text-blue-400 block">Protection Workspace</span>
                        <h4 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                          <Settings className="w-4 h-4 text-blue-400 rotate-45" />
                          Configure MCC Protections
                        </h4>
                      </div>
                    </div>

                    {/* MCC Switchgear & Supply Ratings */}
                    <div className="bg-black/20 p-4 rounded-xl border border-white/5 space-y-3">
                      <span className="text-[10px] uppercase font-mono font-bold text-blue-400 block border-b border-white/5 pb-1">MCC Switchgear & Supply Ratings</span>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">SFU Rating</label>
                          <input
                            type="text"
                            value={mccForm.sfuRating}
                            onChange={(e) => setMccForm({ ...mccForm, sfuRating: e.target.value })}
                            placeholder="e.g. 125A, 250A"
                            className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">Fuse Rating</label>
                          <input
                            type="text"
                            value={mccForm.fuseRating}
                            onChange={(e) => setMccForm({ ...mccForm, fuseRating: e.target.value })}
                            placeholder="e.g. 100A, 200A"
                            className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">Control Supply Source</label>
                          <select
                            value={mccForm.controlSupplySource}
                            onChange={(e) => setMccForm({ ...mccForm, controlSupplySource: e.target.value as any })}
                            className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                          >
                            <option value="">-- Select Source --</option>
                            <option value="SFU">SFU</option>
                            <option value="Control transformer">Control transformer</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">ELR Available?</label>
                          <select
                            value={mccForm.elrAvailable}
                            onChange={(e) => setMccForm({ ...mccForm, elrAvailable: e.target.value as any })}
                            className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                          >
                            <option value="">-- Select Option --</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* OLR Details */}
                    <div className="bg-black/20 p-4 rounded-xl border border-white/5 space-y-3">
                      <span className="text-[10px] uppercase font-mono font-bold text-blue-400 block border-b border-white/5 pb-1">Overload Relay (OLR) Settings</span>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">OLR Available?</label>
                          <select
                            value={mccForm.olrAvailable}
                            onChange={(e) => setMccForm({ ...mccForm, olrAvailable: e.target.value as any })}
                            className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                          >
                            <option value="">-- Select Option --</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                          </select>
                        </div>
                        {mccForm.olrAvailable === 'Yes' && (
                          <>
                            <div>
                              <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">OLR Manufacturer</label>
                              <input
                                type="text"
                                value={mccForm.olrManufacturer}
                                onChange={(e) => setMccForm({ ...mccForm, olrManufacturer: e.target.value })}
                                placeholder="e.g. L&T, Siemens"
                                className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">OLR Range/Setting</label>
                              <input
                                type="text"
                                value={mccForm.olrSetting}
                                onChange={(e) => setMccForm({ ...mccForm, olrSetting: e.target.value })}
                                placeholder="e.g. 30A - 50A"
                                className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                              />
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* LCS / DCS Terminal Blocks for Motor Feeder */}
                    {activeFeeder.type === 'MCC Motor feeder' && (
                      <div className="bg-black/20 p-4 rounded-xl border border-white/5 space-y-3">
                        <span className="text-[10px] uppercase font-mono font-bold text-blue-400 block border-b border-white/5 pb-1">Control Station Terminal Blocks (TB)</span>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">LCS Start TB</label>
                            <input
                              type="text"
                              value={mccForm.lcsStartTb}
                              onChange={(e) => setMccForm({ ...mccForm, lcsStartTb: e.target.value })}
                              placeholder="e.g. TB1-5"
                              className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">LCS Stop TB</label>
                            <input
                              type="text"
                              value={mccForm.lcsStopTb}
                              onChange={(e) => setMccForm({ ...mccForm, lcsStopTb: e.target.value })}
                              placeholder="e.g. TB1-6"
                              className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">DCS Start TB</label>
                            <input
                              type="text"
                              value={mccForm.dcsStartTb}
                              onChange={(e) => setMccForm({ ...mccForm, dcsStartTb: e.target.value })}
                              placeholder="e.g. TB2-1"
                              className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">DCS Stop TB</label>
                            <input
                              type="text"
                              value={mccForm.dcsStopTb}
                              onChange={(e) => setMccForm({ ...mccForm, dcsStopTb: e.target.value })}
                              placeholder="e.g. TB2-2"
                              className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                          <div>
                            <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">Run Feedback Available?</label>
                            <select
                              value={mccForm.runFeedbackAvailable}
                              onChange={(e) => setMccForm({ ...mccForm, runFeedbackAvailable: e.target.value as any })}
                              className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                            >
                              <option value="">-- Select Option --</option>
                              <option value="Yes">Yes</option>
                              <option value="No">No</option>
                            </select>
                          </div>
                          {mccForm.runFeedbackAvailable === 'Yes' && (
                            <div>
                              <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">Run Feedback TB</label>
                              <input
                                type="text"
                                value={mccForm.runFeedbackTb}
                                onChange={(e) => setMccForm({ ...mccForm, runFeedbackTb: e.target.value })}
                                placeholder="e.g. TB3-1"
                                className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 font-mono"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                      <button
                        type="button"
                        onClick={() => setIsEditingMccProtection(false)}
                        className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-slate-300 text-xs font-mono transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
                      >
                        Save MCC Protection Settings
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 gap-6">
                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-5 space-y-4">
                      <span className="text-[10px] uppercase font-mono text-blue-400 font-bold block border-b border-white/5 pb-1">MCC Switchgear & Supply Ratings</span>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
                        <div>
                          <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">SFU Rating</span>
                          <span className="text-xs font-bold text-emerald-400">{activeFeeder.sfuRating || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">Fuse Rating</span>
                          <span className="text-xs font-bold text-emerald-400">{activeFeeder.fuseRating || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">Control Supply Source</span>
                          <span className="text-xs font-bold text-amber-400">{activeFeeder.controlSupplySource || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">ELR Available?</span>
                          <span className="text-xs font-bold text-slate-200">{activeFeeder.elrAvailable || 'N/A'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-5 space-y-4">
                      <span className="text-[10px] uppercase font-mono text-blue-400 font-bold block border-b border-white/5 pb-1">Overload Relay (OLR) Settings</span>
                      {activeFeeder.olrAvailable === 'Yes' ? (
                        <div className="grid grid-cols-3 gap-4 font-mono">
                          <div>
                            <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">OLR Available</span>
                            <span className="text-xs font-bold text-emerald-400">Yes</span>
                          </div>
                          <div>
                            <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">Manufacturer</span>
                            <span className="text-xs font-bold text-blue-400">{activeFeeder.olrManufacturer || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">Setting Range</span>
                            <span className="text-xs font-bold text-amber-400">{activeFeeder.olrSetting || 'N/A'}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs font-mono text-slate-500 italic">OLR is not available/configured on this circuit.</span>
                      )}
                    </div>

                    {activeFeeder.type === 'MCC Motor feeder' && (
                      <div className="bg-slate-950/40 border border-white/5 rounded-xl p-5 space-y-4">
                        <span className="text-[10px] uppercase font-mono text-blue-400 font-bold block border-b border-white/5 pb-1">Control Station Terminal Blocks (TB)</span>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
                          <div>
                            <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">LCS Start TB</span>
                            <span className="text-xs font-bold text-slate-300">{activeFeeder.lcsStartTb || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">LCS Stop TB</span>
                            <span className="text-xs font-bold text-slate-300">{activeFeeder.lcsStopTb || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">DCS Start TB</span>
                            <span className="text-xs font-bold text-slate-300">{activeFeeder.dcsStartTb || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">DCS Stop TB</span>
                            <span className="text-xs font-bold text-slate-300">{activeFeeder.dcsStopTb || 'N/A'}</span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-[8px] uppercase font-mono text-slate-500 block font-bold">Run Feedback</span>
                            <span className="text-xs font-bold text-slate-300">
                              {activeFeeder.runFeedbackAvailable === 'Yes' ? `Yes (${activeFeeder.runFeedbackTb || 'N/A'})` : 'No'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : activeFeederTab === 'relay' && (
              <div className="space-y-6 animate-in fade-in duration-150 text-left">
                <div className="flex justify-between items-center pb-2 border-b border-white/5">
                  <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-400" /> Relays Guarding Active Feeder
                  </h3>
                  {isEditor && !isAddingRelay && (
                    <button
                      onClick={() => {
                        setEditingRelayId(null);
                        setRelayForm({ name: '', model: '', manufacturer: '', makeModel: '', settings: '' });
                        setIsAddingRelay(true);
                      }}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add New Relay
                    </button>
                  )}
                </div>

                {/* Adding/Editing Relay Form */}
                {isAddingRelay && (() => {
                  const isMotor = activeFeeder.type === 'Motor Feeder';
                  const isIncomer = activeFeeder.type === 'Incomer';
                  const isOutgoingOrBuscoupler = activeFeeder.type === 'Outgoing Feeder' || activeFeeder.type === 'Buscoupler' || activeFeeder.type === 'Outgoing Transformer Feeder';
                  return (
                    <form onSubmit={handleAddOrEditRelay} className="bg-slate-950/85 border border-white/10 rounded-2xl p-6 space-y-5 animate-in slide-in-from-top-2 duration-150 text-left relative overflow-hidden">
                      <div className="absolute right-0 top-0 h-40 w-40 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
                      
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-3">
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase font-mono font-bold tracking-widest text-blue-400 block">Relay Workspace</span>
                          <h4 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                            <Settings className="w-4 h-4 text-blue-400 rotate-45" />
                            {editingRelayId ? `Configure: ${relayForm.name || 'Relay'}` : 'Register Protection Relay'}
                          </h4>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/15 text-[11px] font-mono font-bold text-blue-400 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          Online Mode
                        </span>
                      </div>

                      {/* Config Tabs selection */}
                      <div className="flex overflow-x-auto pb-1 gap-1 border-b border-white/5 scrollbar-none">
                        {[
                          { id: 'io', label: 'Relay info' },
                          { id: 'ctpt', label: 'CT/PT' },
                          { id: 'protections', label: 'Protections' },
                          { id: 'cbct', label: 'CBCT Core' },
                          { id: 'intertrip', label: 'Inter-Trip' },
                          { id: 'digital_inputs', label: 'Digital Inputs' },
                          { id: 'digital_outputs', label: 'Digital Outputs' },
                          { id: 'led_details', label: 'LED Details' }
                        ].filter((subTab) => {
                          if (subTab.id === 'intertrip') {
                            if (isMotor || activeFeeder?.type === 'Buscoupler' || feederType === 'Buscoupler') return false;
                          }
                          return true;
                        }).map((subTab) => {
                          const isActive = relayConfigTab === subTab.id;
                          return (
                            <button
                              type="button"
                              key={subTab.id}
                              onClick={() => setRelayConfigTab(subTab.id as any)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono tracking-wide transition-all cursor-pointer ${
                                isActive ? 'bg-blue-600/15 border border-blue-500/30 text-blue-400 font-bold' : 'text-slate-450 hover:text-white'
                              }`}
                            >
                              {subTab.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Tab contents */}
                      <div className="min-h-[220px]">
                        {relayConfigTab === 'protections' && (
                          <div className="space-y-4 animate-in fade-in duration-100">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                              <div className="bg-slate-900/40 border border-white/5 p-3.5 rounded-xl space-y-3">
                                <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-amber-400 block border-b border-white/5 pb-1">⚡ Inverse Overcurrent (51-1/2)</span>
                                
                                {/* Stage 1 */}
                                <div className="space-y-2">
                                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">First Stage (I&gt;)</span>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">STG1 Pickup (A)</label>
                                      <input type="text" value={relayProtectionForm.overcurrentStage1?.pickupCurrentAmps || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, overcurrentStage1: { ...(relayProtectionForm.overcurrentStage1 || {}), pickupCurrentAmps: e.target.value } })} placeholder="e.g. 5.1" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                    </div>
                                    <div>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">Curve Type</label>
                                      <select value={relayProtectionForm.overcurrentStage1?.curveType || 'DT'} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, overcurrentStage1: { ...(relayProtectionForm.overcurrentStage1 || {}), curveType: e.target.value as any } })} className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none">
                                        <option value="DT">DT</option><option value="SI">SI</option><option value="VI">VI</option><option value="EI">EI</option>
                                      </select>
                                    </div>
                                    {relayProtectionForm.overcurrentStage1?.curveType !== 'DT' && (
                                      <div className="animate-in fade-in duration-100">
                                        <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">TMS Setting</label>
                                        <input type="text" value={relayProtectionForm.overcurrentStage1?.tms || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, overcurrentStage1: { ...(relayProtectionForm.overcurrentStage1 || {}), tms: e.target.value } })} placeholder="e.g. 0.05" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                      </div>
                                    )}
                                    <div className={relayProtectionForm.overcurrentStage1?.curveType === 'DT' ? 'col-span-2' : 'col-span-1'}>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">Time Delay (s)</label>
                                      <input type="text" value={relayProtectionForm.overcurrentStage1?.timeDelay || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, overcurrentStage1: { ...(relayProtectionForm.overcurrentStage1 || {}), timeDelay: e.target.value } })} placeholder="e.g. 0.5s" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                    </div>
                                  </div>
                                </div>

                                {/* Stage 2 */}
                                <div className="space-y-2 pt-2 border-t border-white/5">
                                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Second Stage (I&gt;&gt;)</span>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">STG2 Pickup (A)</label>
                                      <input type="text" value={relayProtectionForm.overcurrentStage2?.pickupCurrentAmps || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, overcurrentStage2: { ...(relayProtectionForm.overcurrentStage2 || {}), pickupCurrentAmps: e.target.value } })} placeholder="e.g. 25" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                    </div>
                                    <div>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">Curve Type</label>
                                      <select value={relayProtectionForm.overcurrentStage2?.curveType || 'DT'} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, overcurrentStage2: { ...(relayProtectionForm.overcurrentStage2 || {}), curveType: e.target.value as any } })} className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none">
                                        <option value="DT">DT</option><option value="SI">SI</option><option value="VI">VI</option><option value="EI">EI</option>
                                      </select>
                                    </div>
                                    {relayProtectionForm.overcurrentStage2?.curveType !== 'DT' && (
                                      <div className="animate-in fade-in duration-100">
                                        <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">TMS Setting</label>
                                        <input type="text" value={relayProtectionForm.overcurrentStage2?.tms || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, overcurrentStage2: { ...(relayProtectionForm.overcurrentStage2 || {}), tms: e.target.value } })} placeholder="e.g. 0.05" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                      </div>
                                    )}
                                    <div className={relayProtectionForm.overcurrentStage2?.curveType === 'DT' ? 'col-span-2' : 'col-span-1'}>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">Time Delay (s)</label>
                                      <input type="text" value={relayProtectionForm.overcurrentStage2?.timeDelay || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, overcurrentStage2: { ...(relayProtectionForm.overcurrentStage2 || {}), timeDelay: e.target.value } })} placeholder="e.g. 0.05s" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="bg-slate-900/40 border border-white/5 p-3.5 rounded-xl space-y-3">
                                <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-rose-450 block border-b border-white/5 pb-1">🌐 Earth Fault (50N/51N)</span>
                                
                                {/* Stage 1 */}
                                <div className="space-y-2">
                                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">First Stage (Io&gt;)</span>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">STG1 Pickup (A)</label>
                                      <input type="text" value={relayProtectionForm.earthFaultStage1?.pickupCurrentAmps || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthFaultStage1: { ...(relayProtectionForm.earthFaultStage1 || {}), pickupCurrentAmps: e.target.value } })} placeholder="e.g. 1.0" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                    </div>
                                    <div>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">Curve Type</label>
                                      <select value={relayProtectionForm.earthFaultStage1?.curveType || 'DT'} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthFaultStage1: { ...(relayProtectionForm.earthFaultStage1 || {}), curveType: e.target.value as any } })} className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none">
                                        <option value="DT">DT</option><option value="SI">SI</option><option value="VI">VI</option><option value="EI">EI</option>
                                      </select>
                                    </div>
                                    {relayProtectionForm.earthFaultStage1?.curveType !== 'DT' && (
                                      <div className="animate-in fade-in duration-100">
                                        <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">TMS Setting</label>
                                        <input type="text" value={relayProtectionForm.earthFaultStage1?.tms || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthFaultStage1: { ...(relayProtectionForm.earthFaultStage1 || {}), tms: e.target.value } })} placeholder="e.g. 0.05" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                      </div>
                                    )}
                                    <div className={relayProtectionForm.earthFaultStage1?.curveType === 'DT' ? 'col-span-2' : 'col-span-1'}>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">Time Delay (s)</label>
                                      <input type="text" value={relayProtectionForm.earthFaultStage1?.timeDelay || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthFaultStage1: { ...(relayProtectionForm.earthFaultStage1 || {}), timeDelay: e.target.value } })} placeholder="e.g. 0.5s" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                    </div>
                                  </div>
                                </div>

                                {/* Stage 2 */}
                                <div className="space-y-2 pt-2 border-t border-white/5">
                                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Second Stage (Io&gt;&gt;)</span>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">STG2 Pickup (A)</label>
                                      <input type="text" value={relayProtectionForm.earthFaultStage2?.pickupCurrentAmps || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthFaultStage2: { ...(relayProtectionForm.earthFaultStage2 || {}), pickupCurrentAmps: e.target.value } })} placeholder="e.g. 10.0" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                    </div>
                                    <div>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">Curve Type</label>
                                      <select value={relayProtectionForm.earthFaultStage2?.curveType || 'DT'} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthFaultStage2: { ...(relayProtectionForm.earthFaultStage2 || {}), curveType: e.target.value as any } })} className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none">
                                        <option value="DT">DT</option><option value="SI">SI</option><option value="VI">VI</option><option value="EI">EI</option>
                                      </select>
                                    </div>
                                    {relayProtectionForm.earthFaultStage2?.curveType !== 'DT' && (
                                      <div className="animate-in fade-in duration-100">
                                        <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">TMS Setting</label>
                                        <input type="text" value={relayProtectionForm.earthFaultStage2?.tms || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthFaultStage2: { ...(relayProtectionForm.earthFaultStage2 || {}), tms: e.target.value } })} placeholder="e.g. 0.05" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                      </div>
                                    )}
                                    <div className={relayProtectionForm.earthFaultStage2?.curveType === 'DT' ? 'col-span-2' : 'col-span-1'}>
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">Time Delay (s)</label>
                                      <input type="text" value={relayProtectionForm.earthFaultStage2?.timeDelay || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthFaultStage2: { ...(relayProtectionForm.earthFaultStage2 || {}), timeDelay: e.target.value } })} placeholder="e.g. 0.05s" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none" />
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="bg-slate-900/40 border border-white/5 p-3.5 rounded-xl space-y-2">
                                <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-amber-500 block border-b border-white/5 pb-1">⚡ Undervoltage (ANSI 27)</span>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Pickup Voltage</label>
                                    <input type="text" value={relayProtectionForm.undervoltagePickup || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, undervoltagePickup: e.target.value })} placeholder="80V" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                  <div>
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Delay (s)</label>
                                    <input type="text" value={relayProtectionForm.undervoltageTimeDelay || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, undervoltageTimeDelay: e.target.value })} placeholder="2.0s" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                  <div className="col-span-2 pt-1">
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-0.5">PT MCB Blocking Available?</label>
                                    <select
                                      value={relayProtectionForm.undervoltagePtMcbBlocking || ''}
                                      onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, undervoltagePtMcbBlocking: e.target.value as any })}
                                      className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white"
                                    >
                                      <option value="">-- Select Option --</option>
                                      <option value="Yes">Yes</option>
                                      <option value="No">No</option>
                                    </select>
                                  </div>
                                </div>
                              </div>

                              <div className="bg-slate-900/40 border border-white/5 p-3.5 rounded-xl space-y-3">
                                <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-blue-400 block border-b border-white/5 pb-1">🛡️ Stabilizing Resistance</span>
                                <div className="space-y-3">
                                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                                    <input
                                      type="checkbox"
                                      checked={!!relayProtectionForm.stabilizingResistanceAvailable}
                                      onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, stabilizingResistanceAvailable: e.target.checked })}
                                      className="rounded bg-slate-950 border-white/10 text-blue-600 focus:ring-0 w-4 h-4 cursor-pointer"
                                    />
                                    <span>Is stabilizing resistance available?</span>
                                  </label>

                                  {relayProtectionForm.stabilizingResistanceAvailable && (
                                    <div className="space-y-2 animate-in fade-in duration-100">
                                      <div>
                                        <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Used For</label>
                                        <input
                                          type="text"
                                          value={relayProtectionForm.stabilizingResistanceUsedFor || ''}
                                          onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, stabilizingResistanceUsedFor: e.target.value })}
                                          placeholder="e.g. REF, Differential"
                                          className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Rating (ohm)</label>
                                        <input
                                          type="text"
                                          value={relayProtectionForm.stabilizingResistanceRating || ''}
                                          onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, stabilizingResistanceRating: e.target.value })}
                                          placeholder="e.g. 100 ohm"
                                          className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50"
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Motor protections */}
                            {isMotor && (
                              <div className="bg-slate-900/20 border border-white/5 p-4 rounded-xl space-y-3">
                                <span className="text-[10px] uppercase font-mono font-bold text-slate-400 block border-b border-white/5 pb-1">⚙️ Motor ANSI Protections</span>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                  <div>
                                    <label className="block text-[7px] font-mono text-slate-500 font-bold">Thermal Overload (49)</label>
                                    <input type="text" value={relayProtectionForm.thermalPickup || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, thermalPickup: e.target.value })} placeholder="1.05 x FLC" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                  <div>
                                    <label className="block text-[7px] font-mono text-slate-500 font-bold">Negative NPS (46)</label>
                                    <input type="text" value={relayProtectionForm.negativeSequencePickup || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, negativeSequencePickup: e.target.value })} placeholder="0.2 x In" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                  <div>
                                    <label className="block text-[7px] font-mono text-slate-500 font-bold">Stall Pickup (51S)</label>
                                    <input type="text" value={relayProtectionForm.stallPickup || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, stallPickup: e.target.value })} placeholder="1.5 x FLC" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                  <div>
                                    <label className="block text-[7px] font-mono text-slate-500 font-bold">Locked Rotor (51LR)</label>
                                    <input type="text" value={relayProtectionForm.lockedRotorPickup || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, lockedRotorPickup: e.target.value })} placeholder="2.5 x FLC" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {relayConfigTab === 'ctpt' && (
                          <div className="space-y-4 animate-in fade-in duration-100 text-left">
                            <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl space-y-3 max-w-md">
                              <span className="text-[10px] uppercase font-mono font-bold text-blue-400 block border-b border-white/5 pb-1">Instrument Ratios</span>
                              {activeFeeder && activeFeeder.type !== 'Bus PT' && activeFeeder.type !== 'Line PT' ? (
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Phase current CT ratio</label>
                                    <input type="text" value={relayProtectionForm.phaseCtRatio || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, phaseCtRatio: e.target.value })} placeholder="e.g. 400/1 A" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                  <div>
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Earth current CT ratio</label>
                                    <input type="text" value={relayProtectionForm.earthCtRatio || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthCtRatio: e.target.value })} placeholder="e.g. 100/1 A" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                </div>
                              ) : (
                                <div className="text-[10px] font-mono text-slate-400 italic">CT Ratio is not applicable for PT Feeders.</div>
                              )}
                              <div>
                                <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">PT Ratio</label>
                                <input type="text" value={relayProtectionForm.ptRatio || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, ptRatio: e.target.value })} placeholder="e.g. 11kV/110V" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                              </div>
                            </div>
                          </div>
                        )}

                        {relayConfigTab === 'cbct' && (
                          <div className="space-y-4 animate-in fade-in duration-100 text-left">
                            <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl space-y-3 max-w-md">
                              <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                                <input type="checkbox" checked={!!relayProtectionForm.cbctAvailable} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, cbctAvailable: e.target.checked })} className="rounded bg-slate-950 border-white/10 text-blue-600 w-4 h-4" />
                                <span>CBCT earth leakage protection active</span>
                              </label>
                              {relayProtectionForm.cbctAvailable && (
                                <div className="grid grid-cols-3 gap-2.5 pt-2 animate-in slide-in-from-top-1">
                                  <div>
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Ratio</label>
                                    <input type="text" value={relayProtectionForm.cbctCtRatio || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, cbctCtRatio: e.target.value })} placeholder="50/1 A" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                  <div>
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Setting</label>
                                    <input type="text" value={relayProtectionForm.cbctSetting || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, cbctSetting: e.target.value })} placeholder="0.1 A" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                  <div>
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Delay (s)</label>
                                    <input type="text" value={relayProtectionForm.cbctTimeDelay || ''} onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, cbctTimeDelay: e.target.value })} placeholder="0.1s" className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white" />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {relayConfigTab === 'intertrip' && (
                          <div className="space-y-4 animate-in fade-in duration-100 text-left">
                            {isMotor ? (
                              <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl space-y-3 max-w-md">
                                <span className="text-[10px] uppercase font-mono font-bold text-amber-400 block border-b border-white/5 pb-1">⚡ Process Trip Configuration</span>
                                <div className="space-y-3 pt-1">
                                  <div>
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1.5">Is Process Trip Available?</label>
                                    <select
                                      value={relayProtectionForm.processTripAvailable || ''}
                                      onChange={(e) => setRelayProtectionForm({
                                        ...relayProtectionForm,
                                        processTripAvailable: e.target.value as any,
                                        processTripTbDetail: e.target.value === 'Yes' ? (relayProtectionForm.processTripTbDetail || '') : ''
                                      })}
                                      className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none font-mono"
                                    >
                                      <option value="">-- Select Process Trip Option --</option>
                                      <option value="Yes">Yes (Process Trip Available)</option>
                                      <option value="No">No (Not Available)</option>
                                    </select>
                                  </div>

                                  {relayProtectionForm.processTripAvailable === 'Yes' && (
                                    <div className="space-y-1 pt-2 border-t border-white/5 animate-in slide-in-from-top-1 duration-100">
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Terminal Block (TB) Detail / TB No.</label>
                                      <input
                                        type="text"
                                        value={relayProtectionForm.processTripTbDetail || ''}
                                        onChange={(e) => setRelayProtectionForm({
                                          ...relayProtectionForm,
                                          processTripTbDetail: e.target.value
                                        })}
                                        placeholder="e.g. TB2:15-16"
                                        className="w-full bg-slate-950 border border-white/10 rounded text-xs text-white px-2 py-1 focus:outline-none font-mono"
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl space-y-3 max-w-md">
                                <span className="text-[10px] uppercase font-mono font-bold text-orange-400 block border-b border-white/5 pb-1">Marshaling Interlocks</span>
                                <div className="space-y-3 pt-1">
                                  <div>
                                    <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1.5">Inter-Trip Action Type</label>
                                    <select
                                      value={relayProtectionForm.intertripType || ''}
                                      onChange={(e) => setRelayProtectionForm({
                                        ...relayProtectionForm,
                                        intertripType: e.target.value as any,
                                        intertripTbDetail: e.target.value === 'hard' ? (relayProtectionForm.intertripTbDetail || '') : '',
                                        intertripRelayName: e.target.value === 'soft' ? (relayProtectionForm.intertripRelayName || '') : ''
                                      })}
                                      className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none font-mono"
                                    >
                                      <option value="">-- Select Trip Type --</option>
                                      <option value="hard">Hard Trip (Wired/Physical Relay Contact)</option>
                                      <option value="soft">Soft Trip (GOOSE Communication or Virtual)</option>
                                    </select>
                                  </div>

                                  {relayProtectionForm.intertripType === 'hard' && (
                                    <div className="space-y-1 animate-in slide-in-from-top-1 duration-100">
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Terminal Block (TB) Detail</label>
                                      <input
                                        type="text"
                                        value={relayProtectionForm.intertripTbDetail || ''}
                                        onChange={(e) => setRelayProtectionForm({
                                          ...relayProtectionForm,
                                          intertripTbDetail: e.target.value
                                        })}
                                        placeholder="e.g. TB3:12-14 (Main Tripping Coil)"
                                        className="w-full bg-slate-950 border border-white/10 rounded text-xs text-white px-2 py-1 focus:outline-none font-mono"
                                      />
                                    </div>
                                  )}

                                  {relayProtectionForm.intertripType === 'soft' && (
                                    <div className="space-y-1 animate-in slide-in-from-top-1 duration-100">
                                      <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold">Target Tripping Relay Name</label>
                                      <input
                                        type="text"
                                        value={relayProtectionForm.intertripRelayName || ''}
                                        onChange={(e) => setRelayProtectionForm({
                                          ...relayProtectionForm,
                                          intertripRelayName: e.target.value
                                        })}
                                        placeholder="e.g. 86X Lockout Relay (Incomer 1)"
                                        className="w-full bg-slate-950 border border-white/10 rounded text-xs text-white px-2 py-1 focus:outline-none font-mono"
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {relayConfigTab === 'digital_inputs' && (
                          <div className="space-y-4 animate-in fade-in duration-100 text-left">
                            <div>
                              <h5 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Digital Inputs (DI) Map</h5>
                              <p className="text-[10px] text-slate-400">Map binary physical status signals (e.g. limit switches, status contacts) to auxiliary relay channels.</p>
                            </div>

                            {/* Top Horizontal Section: Configure New DI */}
                            <div className="bg-slate-900/40 p-3.5 border border-white/5 rounded-xl space-y-2">
                              <span className="text-[9px] uppercase font-mono font-bold text-blue-400 block border-b border-white/5 pb-1">Configure New DI</span>
                              
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 items-end">
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">Input Channel Number</label>
                                  <input
                                    type="text"
                                    value={newDiChannel}
                                    onChange={(e) => setNewDiChannel(e.target.value)}
                                    placeholder="e.g. DI-1"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">Function / Description</label>
                                  <input
                                    type="text"
                                    value={newDiLabel}
                                    onChange={(e) => setNewDiLabel(e.target.value)}
                                    placeholder="e.g. Emergency Stop"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">Relay TB No. (Terminal Block)</label>
                                  <input
                                    type="text"
                                    value={newDiTbNo}
                                    onChange={(e) => setNewDiTbNo(e.target.value)}
                                    placeholder="e.g. X101:5"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!newDiLabel.trim()) return;
                                    const current = relayProtectionForm.digitalInputs || [];
                                    const suffix = Date.now().toString().slice(-4);
                                    setRelayProtectionForm({
                                      ...relayProtectionForm,
                                      digitalInputs: [
                                        ...current,
                                        {
                                          id: `di_${suffix}`,
                                          channel: newDiChannel.trim() || `DI-${current.length + 1}`,
                                          label: newDiLabel.trim(),
                                          tbNo: newDiTbNo.trim() || undefined
                                        }
                                      ]
                                    });
                                    setNewDiLabel('');
                                    setNewDiTbNo('');
                                    const numMatch = newDiChannel.match(/\d+/);
                                    if (numMatch) {
                                      const nextNum = parseInt(numMatch[0]) + 1;
                                      setNewDiChannel(`DI-${nextNum}`);
                                    }
                                  }}
                                  className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold font-mono text-xs rounded-lg transition-colors cursor-pointer"
                                >
                                  + Bind & Add Digital Input
                                </button>
                              </div>
                            </div>

                            {/* Table Section: Registered DIs */}
                            <div className="bg-slate-900/10 border border-white/5 p-3.5 rounded-xl space-y-2">
                              <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block border-b border-white/5 pb-1">Current Mapped Inputs ({(relayProtectionForm.digitalInputs || []).length})</span>
                              {(relayProtectionForm.digitalInputs || []).length === 0 ? (
                                <div className="py-6 text-center text-slate-500 text-[11px] italic">
                                  No Digital Inputs mapped yet. Enter details above to add.
                                </div>
                              ) : (
                                <div className="overflow-x-auto rounded-lg border border-white/10 bg-slate-950/60 max-h-[300px] overflow-y-auto scrollbar-thin">
                                  <table className="w-full text-left border-collapse font-mono text-xs">
                                    <thead>
                                      <tr className="bg-slate-900/80 border-b border-white/10 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10">
                                        <th className="py-2 px-3">Channel</th>
                                        <th className="py-2 px-3">Signal / Function Description</th>
                                        <th className="py-2 px-3">TB Terminal No.</th>
                                        <th className="py-2 px-3 text-right">Action</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                      {(relayProtectionForm.digitalInputs || []).map((di) => (
                                        <tr key={di.id} className="hover:bg-slate-900/40 transition-colors">
                                          <td className="py-2 px-3 font-bold text-blue-400 whitespace-nowrap">
                                            <span className="px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[10px]">
                                              {di.channel}
                                            </span>
                                          </td>
                                          <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                                            {di.label}
                                          </td>
                                          <td className="py-2 px-3 whitespace-nowrap text-amber-400 font-bold">
                                            {di.tbNo ? (
                                              <span className="bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded text-[10px]">
                                                TB: {di.tbNo}
                                              </span>
                                            ) : (
                                              <span className="text-slate-600 text-[10px]">-</span>
                                            )}
                                          </td>
                                          <td className="py-2 px-3 text-right whitespace-nowrap">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const current = relayProtectionForm.digitalInputs || [];
                                                setRelayProtectionForm({
                                                  ...relayProtectionForm,
                                                  digitalInputs: current.filter(item => item.id !== di.id)
                                                });
                                              }}
                                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10 px-2 py-1 rounded transition-colors text-[10px] font-mono font-bold cursor-pointer"
                                            >
                                              Remove
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {relayConfigTab === 'digital_outputs' && (
                          <div className="space-y-4 animate-in fade-in duration-100 text-left">
                            <div>
                              <h5 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Digital Outputs (DO) Map</h5>
                              <p className="text-[10px] text-slate-400">Map internal protection trips, breaker signals, or master interlocking signals to output dry contacts.</p>
                            </div>

                            {/* Top Horizontal Section: Configure New DO */}
                            <div className="bg-slate-900/40 p-3.5 border border-white/5 rounded-xl space-y-2">
                              <span className="text-[9px] uppercase font-mono font-bold text-emerald-400 block border-b border-white/5 pb-1">Configure New DO</span>
                              
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 items-end">
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">Output Channel Number</label>
                                  <input
                                    type="text"
                                    value={newDoChannel}
                                    onChange={(e) => setNewDoChannel(e.target.value)}
                                    placeholder="e.g. DO-1"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">Assigned Command / Signal</label>
                                  <input
                                    type="text"
                                    value={newDoLabel}
                                    onChange={(e) => setNewDoLabel(e.target.value)}
                                    placeholder="e.g. Master Lockout (86) Trip"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">Relay TB No. (Terminal Block)</label>
                                  <input
                                    type="text"
                                    value={newDoTbNo}
                                    onChange={(e) => setNewDoTbNo(e.target.value)}
                                    placeholder="e.g. X103:7-8"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">Contact Relay Type</label>
                                  <select
                                    value={newDoRelayType}
                                    onChange={(e) => setNewDoRelayType(e.target.value)}
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1.5 text-xs text-white"
                                  >
                                    <option value="Normally Open (NO)">Normally Open (NO)</option>
                                    <option value="Normally Closed (NC)">Normally Closed (NC)</option>
                                  </select>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!newDoLabel.trim()) return;
                                    const current = relayProtectionForm.digitalOutputs || [];
                                    const suffix = Date.now().toString().slice(-4);
                                    setRelayProtectionForm({
                                      ...relayProtectionForm,
                                      digitalOutputs: [
                                        ...current,
                                        {
                                          id: `do_${suffix}`,
                                          channel: newDoChannel.trim() || `DO-${current.length + 1}`,
                                          label: newDoLabel.trim(),
                                          relayType: newDoRelayType,
                                          tbNo: newDoTbNo.trim() || undefined
                                        }
                                      ]
                                    });
                                    setNewDoLabel('');
                                    setNewDoTbNo('');
                                    const numMatch = newDoChannel.match(/\d+/);
                                    if (numMatch) {
                                      const nextNum = parseInt(numMatch[0]) + 1;
                                      setNewDoChannel(`DO-${nextNum}`);
                                    }
                                  }}
                                  className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono text-xs rounded-lg transition-colors cursor-pointer"
                                >
                                  + Bind & Add Digital Output
                                </button>
                              </div>
                            </div>

                            {/* Table Section: Registered DOs */}
                            <div className="bg-slate-900/10 border border-white/5 p-3.5 rounded-xl space-y-2">
                              <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block border-b border-white/5 pb-1">Current Mapped Outputs ({(relayProtectionForm.digitalOutputs || []).length})</span>
                              {(relayProtectionForm.digitalOutputs || []).length === 0 ? (
                                <div className="py-6 text-center text-slate-500 text-[11px] italic">
                                  No Digital Outputs mapped yet. Enter details above to add.
                                </div>
                              ) : (
                                <div className="overflow-x-auto rounded-lg border border-white/10 bg-slate-950/60 max-h-[300px] overflow-y-auto scrollbar-thin">
                                  <table className="w-full text-left border-collapse font-mono text-xs">
                                    <thead>
                                      <tr className="bg-slate-900/80 border-b border-white/10 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10">
                                        <th className="py-2 px-3">Output Channel</th>
                                        <th className="py-2 px-3">Assigned Command / Signal</th>
                                        <th className="py-2 px-3">Contact Type</th>
                                        <th className="py-2 px-3">TB Terminal No.</th>
                                        <th className="py-2 px-3 text-right">Action</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                      {(relayProtectionForm.digitalOutputs || []).map((doItem) => (
                                        <tr key={doItem.id} className="hover:bg-slate-900/40 transition-colors">
                                          <td className="py-2 px-3 font-bold text-emerald-400 whitespace-nowrap">
                                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[10px]">
                                              {doItem.channel}
                                            </span>
                                          </td>
                                          <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                                            {doItem.label}
                                          </td>
                                          <td className="py-2 px-3 whitespace-nowrap text-slate-300 text-[10px]">
                                            {doItem.relayType || 'Tripping'}
                                          </td>
                                          <td className="py-2 px-3 whitespace-nowrap text-amber-400 font-bold">
                                            {doItem.tbNo ? (
                                              <span className="bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded text-[10px]">
                                                TB: {doItem.tbNo}
                                              </span>
                                            ) : (
                                              <span className="text-slate-600 text-[10px]">-</span>
                                            )}
                                          </td>
                                          <td className="py-2 px-3 text-right whitespace-nowrap">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const current = relayProtectionForm.digitalOutputs || [];
                                                setRelayProtectionForm({
                                                  ...relayProtectionForm,
                                                  digitalOutputs: current.filter(item => item.id !== doItem.id)
                                                });
                                              }}
                                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10 px-2 py-1 rounded transition-colors text-[10px] font-mono font-bold cursor-pointer"
                                            >
                                              Remove
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {relayConfigTab === 'led_details' && (
                          <div className="space-y-4 animate-in fade-in duration-100 text-left">
                            <div>
                              <h5 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Front Panel LED & Annunciation Map</h5>
                              <p className="text-[10px] text-slate-400">Configure programmable LEDs on the physical front of the protection relay for visual alarms.</p>
                            </div>

                            {/* Top Horizontal Section: Configure New HMI LED */}
                            <div className="bg-slate-900/40 p-3.5 border border-white/5 rounded-xl space-y-2">
                              <span className="text-[9px] uppercase font-mono font-bold text-amber-400 block border-b border-white/5 pb-1">Configure New HMI LED</span>
                              
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 items-end">
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">LED Number / PIN</label>
                                  <input
                                    type="text"
                                    value={newLedNo}
                                    onChange={(e) => setNewLedNo(e.target.value)}
                                    placeholder="e.g. LED-1"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">LED Legend / Description</label>
                                  <input
                                    type="text"
                                    value={newLedLabel}
                                    onChange={(e) => setNewLedLabel(e.target.value)}
                                    placeholder="e.g. Earth Fault Tripped"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">Color</label>
                                  <select
                                    value={newLedColor}
                                    onChange={(e) => setNewLedColor(e.target.value)}
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1.5 text-xs text-white"
                                  >
                                    <option value="Red">🔴 Red</option>
                                    <option value="Yellow">🟡 Yellow</option>
                                    <option value="Green">🟢 Green</option>
                                    <option value="Orange">🟠 Orange</option>
                                    <option value="Blue">🔵 Blue</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-500 font-bold mb-1">Reset Mode</label>
                                  <select
                                    value={newLedResetType}
                                    onChange={(e) => setNewLedResetType(e.target.value)}
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1.5 text-xs text-white hover:cursor-pointer"
                                  >
                                    <option value="Hand-Reset (Latching)">Latching</option>
                                    <option value="Self-Reset (Non-Latching)">Self-Reset</option>
                                  </select>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!newLedLabel.trim()) return;
                                    const current = relayProtectionForm.ledDetails || [];
                                    const suffix = Date.now().toString().slice(-4);
                                    setRelayProtectionForm({
                                      ...relayProtectionForm,
                                      ledDetails: [
                                        ...current,
                                        {
                                          id: `led_${suffix}`,
                                          ledNo: newLedNo.trim() || `LED-${current.length + 1}`,
                                          label: newLedLabel.trim(),
                                          color: newLedColor,
                                          resetType: newLedResetType
                                        }
                                      ]
                                    });
                                    setNewLedLabel('');
                                    const numMatch = newLedNo.match(/\d+/);
                                    if (numMatch) {
                                      const nextNum = parseInt(numMatch[0]) + 1;
                                      setNewLedNo(`LED-${nextNum}`);
                                    }
                                  }}
                                  className="w-full py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold font-mono text-xs rounded-lg transition-colors cursor-pointer"
                                >
                                  + Bind & Add HMI LED Info
                                </button>
                              </div>
                            </div>

                            {/* Table Section: Registered LEDs */}
                            <div className="bg-slate-900/10 border border-white/5 p-3.5 rounded-xl space-y-2">
                              <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block border-b border-white/5 pb-1">Current Front Panel LEDs ({(relayProtectionForm.ledDetails || []).length})</span>
                              {(relayProtectionForm.ledDetails || []).length === 0 ? (
                                <div className="py-6 text-center text-slate-500 text-[11px] italic">
                                  No physical display panel LEDs mapped yet. Enter details above to add.
                                </div>
                              ) : (
                                <div className="overflow-x-auto rounded-lg border border-white/10 bg-slate-950/60 max-h-[300px] overflow-y-auto scrollbar-thin">
                                  <table className="w-full text-left border-collapse font-mono text-xs">
                                    <thead>
                                      <tr className="bg-slate-900/80 border-b border-white/10 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10">
                                        <th className="py-2 px-3">LED No.</th>
                                        <th className="py-2 px-3">Legend / Description</th>
                                        <th className="py-2 px-3">Color</th>
                                        <th className="py-2 px-3">Reset Mode</th>
                                        <th className="py-2 px-3 text-right">Action</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                      {(relayProtectionForm.ledDetails || []).map((ledItem) => (
                                        <tr key={ledItem.id} className="hover:bg-slate-900/40 transition-colors">
                                          <td className="py-2 px-3 font-bold text-slate-200 whitespace-nowrap">
                                            <span className="px-2 py-0.5 rounded bg-slate-900 text-[10px] font-extrabold inline-flex items-center gap-1.5 border border-white/10">
                                              <span style={{
                                                backgroundColor: ledItem.color === 'Red' ? '#ef4444' :
                                                                ledItem.color === 'Yellow' ? '#f59e0b' :
                                                                ledItem.color === 'Green' ? '#10b981' :
                                                                ledItem.color === 'Orange' ? '#f97316' : '#3b82f6'
                                              }} className="w-2 h-2 rounded-full inline-block animate-pulse"></span>
                                              {ledItem.ledNo}
                                            </span>
                                          </td>
                                          <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                                            {ledItem.label}
                                          </td>
                                          <td className="py-2 px-3 whitespace-nowrap text-slate-300 text-[10px]">
                                            {ledItem.color || 'Red'}
                                          </td>
                                          <td className="py-2 px-3 whitespace-nowrap text-slate-400 text-[10px]">
                                            {ledItem.resetType || 'Hand-Reset (Latching)'}
                                          </td>
                                          <td className="py-2 px-3 text-right whitespace-nowrap">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const current = relayProtectionForm.ledDetails || [];
                                                setRelayProtectionForm({
                                                  ...relayProtectionForm,
                                                  ledDetails: current.filter(item => item.id !== ledItem.id)
                                                });
                                              }}
                                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10 px-2 py-1 rounded transition-colors text-[10px] font-mono font-bold cursor-pointer"
                                            >
                                              Remove
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {relayConfigTab === 'io' && (
                          <div className="space-y-4 animate-in fade-in duration-100 text-left">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 bg-slate-900/40 p-4 border border-white/5 rounded-xl">
                              <div className="space-y-1">
                                <label className="block text-[9px] uppercase font-mono text-slate-500 font-bold">Relay Name/Function</label>
                                <input type="text" value={relayForm.name} onChange={(e) => setRelayForm({ ...relayForm, name: e.target.value })} placeholder="Overcurrent (50/51)" className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white" />
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[9px] uppercase font-mono text-slate-500 font-bold">Relay Model</label>
                                <input type="text" value={relayForm.model} onChange={(e) => setRelayForm({ ...relayForm, model: e.target.value })} placeholder="REF615" className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white" />
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[9px] uppercase font-mono text-slate-500 font-bold">Manufacturer</label>
                                <input type="text" value={relayForm.manufacturer} onChange={(e) => setRelayForm({ ...relayForm, manufacturer: e.target.value })} placeholder="ABB" className="w-full bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white" />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Controls */}
                      <div className="flex justify-end gap-2.5 pt-3 border-t border-white/5 font-mono">
                        <button type="button" onClick={() => { setIsAddingRelay(false); setEditingRelayId(null); }} className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 text-slate-300 text-xs rounded-xl transition-colors cursor-pointer">Cancel</button>
                        <button type="submit" className="px-5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-1.5 cursor-pointer">
                          <Check className="w-4 h-4 text-emerald-400" />
                          <span>{editingRelayId ? 'Save Config' : 'Register Relay'}</span>
                        </button>
                      </div>
                    </form>
                  );
                })()}

                {/* Dead Form Block Bypassed */}
                {false && (
                  <form onSubmit={handleAddOrEditRelay} className="bg-slate-950/40 border border-white/10 rounded-xl p-5 space-y-4 animate-in slide-in-from-top-2 duration-150 text-left">
                    <h4 className="text-xs font-bold text-slate-300 font-mono uppercase tracking-wide font-sans flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-orange-400" />
                      {editingRelayId ? 'Edit Relay Details & Individual Settings' : 'Add Protection Relay & Individual Settings'}
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">Relay Name/Function</label>
                        <input
                          type="text"
                          required
                          value={relayForm.name}
                          onChange={(e) => setRelayForm({ ...relayForm, name: e.target.value })}
                          placeholder="e.g. Overcurrent (50/51)"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-sans"
                        />
                      </div>

                      <div>
                        <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">Relay Model</label>
                        <input
                          type="text"
                          required
                          value={relayForm.model}
                          onChange={(e) => setRelayForm({ ...relayForm, model: e.target.value })}
                          placeholder="e.g. REF615, CAG14"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-sans"
                        />
                      </div>

                      <div>
                        <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">Manufacturer</label>
                        <input
                          type="text"
                          required
                          value={relayForm.manufacturer}
                          onChange={(e) => setRelayForm({ ...relayForm, manufacturer: e.target.value })}
                          placeholder="e.g. ABB, Areva, Alstom"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-sans"
                        />
                      </div>

                      <div>
                        <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">Calculated Parameter Notes (Opt)</label>
                        <input
                          type="text"
                          value={relayForm.settings}
                          onChange={(e) => setRelayForm({ ...relayForm, settings: e.target.value })}
                          placeholder="e.g. Overcurrent secondary thresholds"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-sans"
                        />
                      </div>
                    </div>

                    {/* Advanced Protection Settings inside Relay Form */}
                    <div className="border-t border-white/10 pt-4 mt-2 space-y-4">
                      <div className="text-[10px] sm:text-xs font-bold text-blue-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-blue-400" /> Specify Settings For This Individual Relay
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Area A: Instrument Transformers (CT, PT, CBCT) */}
                        <div className="bg-slate-900/40 border border-white/5 rounded-xl p-4 space-y-3">
                          <span className="text-[10px] font-bold text-slate-350 font-mono uppercase tracking-wide block border-b border-white/5 pb-1">
                            Instrument Transformers (CT / PT / CBCT)
                          </span>

                          {activeFeeder && activeFeeder.type !== 'Bus PT' && activeFeeder.type !== 'Line PT' ? (
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Phase current CT ratio</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.phaseCtRatio || ''}
                                  onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, phaseCtRatio: e.target.value })}
                                  placeholder="e.g. 400/1 A"
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50"
                                />
                              </div>
                              <div>
                                <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Earth current CT ratio</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.earthCtRatio || ''}
                                  onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, earthCtRatio: e.target.value })}
                                  placeholder="e.g. 100/1 A"
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="text-[10px] font-mono text-slate-400 italic">CT Ratio is not applicable for PT Feeders.</div>
                          )}

                          <div>
                            <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">PT Ratio</label>
                            <input
                              type="text"
                              value={relayProtectionForm.ptRatio || ''}
                              onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, ptRatio: e.target.value })}
                              placeholder="e.g. 11kV/110V or 415/110V"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50"
                            />
                          </div>

                          <div className="border-t border-white/5 pt-3">
                            <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                              <input
                                type="checkbox"
                                checked={!!relayProtectionForm.cbctAvailable}
                                onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, cbctAvailable: e.target.checked })}
                                className="rounded bg-slate-950 border-white/10 text-blue-600 focus:ring-0 w-4 h-4 cursor-pointer"
                              />
                              <span className="select-none text-[11px]">CBCT Earth Leakage Protection Available</span>
                            </label>

                            {relayProtectionForm.cbctAvailable && (
                              <div className="grid grid-cols-3 gap-2 mt-2 p-2 bg-blue-500/[0.03] border border-blue-500/15 rounded-lg animate-in fade-in duration-100">
                                <div>
                                  <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">CBCT Ratio</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.cbctCtRatio || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, cbctCtRatio: e.target.value })}
                                    placeholder="50/1 A"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-white focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Setting</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.cbctSetting || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, cbctSetting: e.target.value })}
                                    placeholder="0.1 A"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-white focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Delay (s)</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.cbctTimeDelay || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, cbctTimeDelay: e.target.value })}
                                    placeholder="0.1s"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-white focus:outline-none"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Area B: Undervoltage safety protection */}
                        <div className="bg-slate-900/40 border border-white/5 rounded-xl p-4 space-y-3 flex flex-col justify-between">
                          <div>
                            <span className="text-[10px] font-bold text-slate-350 font-mono uppercase tracking-wide block border-b border-white/5 pb-1 mb-2">
                              {isIncomer ? (
                                <span className="text-emerald-400">Undervoltage Protection (ANSI 27)</span>
                              ) : "Undervoltage Protection (ANSI 27)"}
                            </span>
                            
                            {isIncomer ? (
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Pick Up Voltage</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.undervoltagePickup || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, undervoltagePickup: e.target.value })}
                                    placeholder="e.g. 80V or 70% Un"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Time Delay (Sec)</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.undervoltageTimeDelay || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, undervoltageTimeDelay: e.target.value })}
                                    placeholder="e.g. 2.0s"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                                  />
                                </div>
                                <div className="col-span-2 pt-1">
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">PT MCB Blocking Available?</label>
                                  <select
                                    value={relayProtectionForm.undervoltagePtMcbBlocking || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, undervoltagePtMcbBlocking: e.target.value as any })}
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 font-mono"
                                  >
                                    <option value="">-- Select Option --</option>
                                    <option value="Yes">Yes</option>
                                    <option value="No">No</option>
                                  </select>
                                </div>
                              </div>
                            ) : isOutgoingOrBuscoupler ? (
                              <div className="p-3 bg-amber-500/[0.04] border border-amber-500/10 rounded-xl text-[10.5px] text-amber-300 font-sans leading-relaxed text-left">
                                ⚠️ <strong>Standard Settings Notice:</strong> Undervoltage safety protection is bypassed for Outgoing & Bus Coupler feeders as per refinery engineering standard. Refer to Incomers for master undervoltage trip.
                              </div>
                            ) : isMotor ? (
                              <div className="p-3 bg-blue-500/[0.04] border border-blue-500/10 rounded-xl text-[10.5px] text-blue-300 font-sans leading-relaxed text-left">
                                ℹ️ <strong>Motor Control Standard:</strong> Motor feed undervoltage protection is typically managed via MCC starter controls instead of standard motor protect relays.
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Pick Up Voltage</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.undervoltagePickup || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, undervoltagePickup: e.target.value })}
                                    placeholder="e.g. 80V or 70% Un"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Time Delay (Sec)</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.undervoltageTimeDelay || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, undervoltageTimeDelay: e.target.value })}
                                    placeholder="e.g. 2.0s"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                                  />
                                </div>
                                <div className="col-span-2 pt-1">
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">PT MCB Blocking Available?</label>
                                  <select
                                    value={relayProtectionForm.undervoltagePtMcbBlocking || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, undervoltagePtMcbBlocking: e.target.value as any })}
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                                  >
                                    <option value="">-- Select Option --</option>
                                    <option value="Yes">Yes</option>
                                    <option value="No">No</option>
                                  </select>
                                </div>
                              </div>
                            )}
                          </div>
                          <p className="text-[9.5px] text-slate-450 font-sans leading-normal">
                            {isIncomer ? (
                              <span className="text-emerald-400/90 font-bold">✓ Standard requires Undervoltage Protection for Incomer relays.</span>
                            ) : "Parameters configured specify the undervoltage trip thresholds monitored by this individual protection relay module."}
                          </p>
                        </div>
                      </div>

                      {/* Area C: Overcurrent and Earth Fault Stage Protections */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                        {/* Overcurrent (ANSI 50/51) */}
                        <div className="bg-slate-900/30 border border-white/5 rounded-xl p-4 space-y-3">
                          <span className="text-[10px] font-bold text-amber-400 font-mono uppercase tracking-wide block border-b border-white/5 pb-1">
                            Overcurrent Stages (ANSI 50/51)
                          </span>

                          {/* OC Stage 1 */}
                          <div className="bg-black/20 p-3 rounded-lg border border-white/5 space-y-2">
                            <span className="text-[9px] font-bold text-slate-300 font-mono uppercase block">Stage 1 (OC First Stage - I&gt;)</span>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Pickup (Amps)</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.overcurrentStage1?.pickupCurrentAmps || ''}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    overcurrentStage1: { ...(relayProtectionForm.overcurrentStage1 || {}), pickupCurrentAmps: e.target.value }
                                  })}
                                  placeholder="e.g. 1.1A"
                                  className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Curve Type</label>
                                <select
                                  value={relayProtectionForm.overcurrentStage1?.curveType || 'DT'}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    overcurrentStage1: { ...(relayProtectionForm.overcurrentStage1 || {}), curveType: e.target.value }
                                  })}
                                  className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-white focus:outline-none selection:bg-slate-800"
                                >
                                  <option value="DT">Definite Time (DT)</option>
                                  <option value="Standard Inverse (SI)">Standard Inverse (SI)</option>
                                  <option value="Very Inverse (VI)">Very Inverse (VI)</option>
                                  <option value="Extremely Inverse (EI)">Extremely Inverse (EI)</option>
                                  <option value="Long Time Inverse (LTI)">Long Time Inverse (LTI)</option>
                                </select>
                              </div>
                              {relayProtectionForm.overcurrentStage1?.curveType !== 'DT' && (
                                <div className="animate-in fade-in duration-100">
                                  <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">TMS Setting</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.overcurrentStage1?.tms || ''}
                                    onChange={(e) => setRelayProtectionForm({
                                      ...relayProtectionForm,
                                      overcurrentStage1: { ...(relayProtectionForm.overcurrentStage1 || {}), tms: e.target.value }
                                    })}
                                    placeholder="e.g. 0.05"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                  />
                                </div>
                              )}
                              <div className={relayProtectionForm.overcurrentStage1?.curveType === 'DT' ? 'col-span-2' : 'col-span-1'}>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Time Delay (s)</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.overcurrentStage1?.timeDelay || ''}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    overcurrentStage1: { ...(relayProtectionForm.overcurrentStage1 || {}), timeDelay: e.target.value }
                                  })}
                                  placeholder="e.g. 0.5s"
                                  className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>

                          {/* OC Stage 2 */}
                          <div className="bg-black/20 p-3 rounded-lg border border-white/5 space-y-2">
                            <span className="text-[9px] font-bold text-slate-300 font-mono uppercase block">Stage 2 (OC Second Stage - I&gt;&gt;)</span>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Pickup (Amps)</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.overcurrentStage2?.pickupCurrentAmps || ''}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    overcurrentStage2: { ...(relayProtectionForm.overcurrentStage2 || {}), pickupCurrentAmps: e.target.value }
                                  })}
                                  placeholder="e.g. 5.1A"
                                  className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Curve Type</label>
                                <select
                                  value={relayProtectionForm.overcurrentStage2?.curveType || 'DT'}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    overcurrentStage2: { ...(relayProtectionForm.overcurrentStage2 || {}), curveType: e.target.value }
                                  })}
                                  className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-white focus:outline-none selection:bg-slate-800"
                                >
                                  <option value="DT">Definite Time (DT)</option>
                                  <option value="Standard Inverse (SI)">Standard Inverse (SI)</option>
                                  <option value="Very Inverse (VI)">Very Inverse (VI)</option>
                                  <option value="Extremely Inverse (EI)">Extremely Inverse (EI)</option>
                                  <option value="Long Time Inverse (LTI)">Long Time Inverse (LTI)</option>
                                </select>
                              </div>
                              {relayProtectionForm.overcurrentStage2?.curveType !== 'DT' && (
                                <div className="animate-in fade-in duration-100">
                                  <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">TMS Setting</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.overcurrentStage2?.tms || ''}
                                    onChange={(e) => setRelayProtectionForm({
                                      ...relayProtectionForm,
                                      overcurrentStage2: { ...(relayProtectionForm.overcurrentStage2 || {}), tms: e.target.value }
                                    })}
                                    placeholder="e.g. 0.05"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                  />
                                </div>
                              )}
                              <div className={relayProtectionForm.overcurrentStage2?.curveType === 'DT' ? 'col-span-2' : 'col-span-1'}>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Time Delay (s)</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.overcurrentStage2?.timeDelay || ''}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    overcurrentStage2: { ...(relayProtectionForm.overcurrentStage2 || {}), timeDelay: e.target.value }
                                  })}
                                  placeholder="e.g. 0.1s"
                                  className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Earth Fault (ANSI 50N/51N) */}
                        <div className="bg-slate-900/30 border border-white/5 rounded-xl p-4 space-y-3">
                          <span className="text-[10px] font-bold text-teal-400 font-mono uppercase tracking-wide block border-b border-white/5 pb-1">
                            Earth Fault Stages (ANSI 50N/51N)
                          </span>

                          {/* EF Stage 1 */}
                          <div className="bg-black/20 p-3 rounded-lg border border-white/5 space-y-2">
                            <span className="text-[9px] font-bold text-slate-300 font-mono uppercase block">Stage 1 (EF First Stage - Io&gt;)</span>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Pickup (Amps)</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.earthFaultStage1?.pickupCurrentAmps || ''}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    earthFaultStage1: { ...(relayProtectionForm.earthFaultStage1 || {}), pickupCurrentAmps: e.target.value }
                                  })}
                                  placeholder="e.g. 0.1A"
                                  className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Curve Type</label>
                                <select
                                  value={relayProtectionForm.earthFaultStage1?.curveType || 'DT'}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    earthFaultStage1: { ...(relayProtectionForm.earthFaultStage1 || {}), curveType: e.target.value }
                                  })}
                                  className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-white focus:outline-none selection:bg-slate-800"
                                >
                                  <option value="DT">Definite Time (DT)</option>
                                  <option value="Standard Inverse (SI)">Standard Inverse (SI)</option>
                                  <option value="Very Inverse (VI)">Very Inverse (VI)</option>
                                  <option value="Extremely Inverse (EI)">Extremely Inverse (EI)</option>
                                  <option value="Long Time Inverse (LTI)">Long Time Inverse (LTI)</option>
                                </select>
                              </div>
                              {relayProtectionForm.earthFaultStage1?.curveType !== 'DT' && (
                                <div className="animate-in fade-in duration-100">
                                  <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">TMS Setting</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.earthFaultStage1?.tms || ''}
                                    onChange={(e) => setRelayProtectionForm({
                                      ...relayProtectionForm,
                                      earthFaultStage1: { ...(relayProtectionForm.earthFaultStage1 || {}), tms: e.target.value }
                                    })}
                                    placeholder="e.g. 0.05"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                  />
                                </div>
                              )}
                              <div className={relayProtectionForm.earthFaultStage1?.curveType === 'DT' ? 'col-span-2' : 'col-span-1'}>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Time Delay (s)</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.earthFaultStage1?.timeDelay || ''}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    earthFaultStage1: { ...(relayProtectionForm.earthFaultStage1 || {}), timeDelay: e.target.value }
                                  })}
                                  placeholder="e.g. 0.5s"
                                  className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>

                          {/* EF Stage 2 */}
                          <div className="bg-black/20 p-3 rounded-lg border border-white/5 space-y-2">
                            <span className="text-[9px] font-bold text-slate-300 font-mono uppercase block">Stage 2 (EF Second Stage - Io&gt;&gt;)</span>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Pickup (Amps)</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.earthFaultStage2?.pickupCurrentAmps || ''}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    earthFaultStage2: { ...(relayProtectionForm.earthFaultStage2 || {}), pickupCurrentAmps: e.target.value }
                                  })}
                                  placeholder="e.g. 0.5A"
                                  className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Curve Type</label>
                                <select
                                  value={relayProtectionForm.earthFaultStage2?.curveType || 'DT'}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    earthFaultStage2: { ...(relayProtectionForm.earthFaultStage2 || {}), curveType: e.target.value }
                                  })}
                                  className="w-full bg-slate-950 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-white focus:outline-none selection:bg-slate-800"
                                >
                                  <option value="DT">Definite Time (DT)</option>
                                  <option value="Standard Inverse (SI)">Standard Inverse (SI)</option>
                                  <option value="Very Inverse (VI)">Very Inverse (VI)</option>
                                  <option value="Extremely Inverse (EI)">Extremely Inverse (EI)</option>
                                  <option value="Long Time Inverse (LTI)">Long Time Inverse (LTI)</option>
                                </select>
                              </div>
                              {relayProtectionForm.earthFaultStage2?.curveType !== 'DT' && (
                                <div className="animate-in fade-in duration-100">
                                  <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">TMS Setting</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.earthFaultStage2?.tms || ''}
                                    onChange={(e) => setRelayProtectionForm({
                                      ...relayProtectionForm,
                                      earthFaultStage2: { ...(relayProtectionForm.earthFaultStage2 || {}), tms: e.target.value }
                                    })}
                                    placeholder="e.g. 0.05"
                                    className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                  />
                                </div>
                              )}
                              <div className={relayProtectionForm.earthFaultStage2?.curveType === 'DT' ? 'col-span-2' : 'col-span-1'}>
                                <label className="block text-[7px] uppercase font-mono text-slate-400 font-bold mb-0.5">Time Delay (s)</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.earthFaultStage2?.timeDelay || ''}
                                  onChange={(e) => setRelayProtectionForm({
                                    ...relayProtectionForm,
                                    earthFaultStage2: { ...(relayProtectionForm.earthFaultStage2 || {}), timeDelay: e.target.value }
                                  })}
                                  placeholder="e.g. 0.1s"
                                  className="w-full bg-slate-950 border border-white/10 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Area D: Motor Specific Protections */}
                      {isMotor && (
                        <div className="bg-slate-900/40 border border-white/10 rounded-xl p-5 space-y-4 animate-in slide-in-from-top-2 duration-150">
                          <div className="text-[10px] sm:text-xs font-bold text-orange-400 font-mono uppercase tracking-wider flex items-center gap-1.5 border-b border-white/5 pb-2">
                            <Sliders className="w-4 h-4 text-orange-400" /> Specify Motor Protective Settings (as per refinery standards)
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                            {/* 1. Thermal Overload (ANSI 49) */}
                            <div className="bg-black/25 p-4 rounded-xl border border-white/5 space-y-3 text-left">
                              <span className="text-[10px] font-bold text-slate-250 font-mono uppercase tracking-wide block border-b border-white/5 pb-1 select-none">Thermal Overload (49)</span>
                              <div className="space-y-2">
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Pickup Setting</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.thermalPickup || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, thermalPickup: e.target.value })}
                                    placeholder="e.g. 1.05 x FLC"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Time Constant (tc)</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.thermalTimeConstant || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, thermalTimeConstant: e.target.value })}
                                    placeholder="e.g. 120s"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Trip Delay (s)</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.thermalTimeDelay || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, thermalTimeDelay: e.target.value })}
                                    placeholder="e.g. 10s"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* 2. Negative Phase Sequence (ANSI 46) */}
                            <div className="bg-black/25 p-4 rounded-xl border border-white/5 space-y-3 text-left">
                              <span className="text-[10px] font-bold text-slate-250 font-mono uppercase tracking-wide block border-b border-white/5 pb-1 select-none">Negative NPS (46)</span>
                              <div className="space-y-2">
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Pickup (I2/I1)</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.negativeSequencePickup || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, negativeSequencePickup: e.target.value })}
                                    placeholder="e.g. 0.2 x In"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Trip Delay (s)</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.negativeSequenceTimeDelay || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, negativeSequenceTimeDelay: e.target.value })}
                                    placeholder="e.g. 2.0s"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* 3. Stall Protection (ANSI 51S) */}
                            <div className="bg-black/25 p-4 rounded-xl border border-white/5 space-y-3 text-left">
                              <span className="text-[10px] font-bold text-slate-250 font-mono uppercase tracking-wide block border-b border-white/5 pb-1 select-none">Stall Protection (51S)</span>
                              <div className="space-y-2">
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Pickup Setting</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.stallPickup || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, stallPickup: e.target.value })}
                                    placeholder="e.g. 1.5 x FLC"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Trip Delay (s)</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.stallTimeDelay || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, stallTimeDelay: e.target.value })}
                                    placeholder="e.g. 4.0s"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* 4. Locked Rotor Protection (ANSI 51LR) */}
                            <div className="bg-black/25 p-4 rounded-xl border border-white/5 space-y-3 text-left">
                              <span className="text-[10px] font-bold text-slate-250 font-mono uppercase tracking-wide block border-b border-white/5 pb-1 select-none">Locked Rotor (51LR)</span>
                              <div className="space-y-2">
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Pickup Setting</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.lockedRotorPickup || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, lockedRotorPickup: e.target.value })}
                                    placeholder="e.g. 2.5 x FLC"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Trip Delay (s)</label>
                                  <input
                                    type="text"
                                    value={relayProtectionForm.lockedRotorTimeDelay || ''}
                                    onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, lockedRotorTimeDelay: e.target.value })}
                                    placeholder="e.g. 1.5s"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-blue-500/50"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Area E: Stabilizing Resistance Settings */}
                      <div className="bg-slate-900/40 border border-white/5 rounded-xl p-5 space-y-4 animate-in slide-in-from-top-2 duration-150 text-left">
                        <div className="text-[10px] sm:text-xs font-bold text-blue-400 font-mono uppercase tracking-wider flex items-center gap-1.5 border-b border-white/5 pb-2">
                          <ShieldCheck className="w-4 h-4 text-blue-400" /> Stabilizing Resistance Settings
                        </div>
                        
                        <div className="space-y-4">
                          <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs text-slate-300">
                            <input
                              type="checkbox"
                              checked={!!relayProtectionForm.stabilizingResistanceAvailable}
                              onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, stabilizingResistanceAvailable: e.target.checked })}
                              className="rounded bg-slate-950 border-white/10 text-blue-600 focus:ring-0 w-4 h-4 cursor-pointer"
                            />
                            <span className="select-none font-medium">Is stabilizing resistance available?</span>
                          </label>

                          {relayProtectionForm.stabilizingResistanceAvailable && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-100">
                              <div>
                                <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Used For</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.stabilizingResistanceUsedFor || ''}
                                  onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, stabilizingResistanceUsedFor: e.target.value })}
                                  placeholder="e.g. Restricted Earth Fault (REF), High Impedance Differential"
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50"
                                />
                              </div>
                              <div>
                                <label className="block text-[8px] uppercase font-mono text-slate-400 font-bold mb-1">Rating (ohm)</label>
                                <input
                                  type="text"
                                  value={relayProtectionForm.stabilizingResistanceRating || ''}
                                  onChange={(e) => setRelayProtectionForm({ ...relayProtectionForm, stabilizingResistanceRating: e.target.value })}
                                  placeholder="e.g. 100 ohm"
                                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2.5 pt-3 border-t border-white/5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingRelay(false);
                          setEditingRelayId(null);
                        }}
                        className="px-3.5 py-1.5 bg-white/5 hover:bg-white/15 text-slate-300 text-xs font-mono rounded-lg transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-lg shadow-lg shadow-blue-500/10 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" /> {editingRelayId ? 'Save Changes' : 'Register Relay'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Relay Lists */}
                {(!activeFeeder.relays || activeFeeder.relays.length === 0) ? (
                  <div className="py-12 border border-dashed border-white/10 bg-slate-950/10 text-center rounded-xl text-slate-500 text-xs">
                    No individual relays registered on this protection feeder. Use "Add New Relay" to detail protective devices. Or configure Instrument Transformers & Core Stages below.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeFeeder.relays.map((relay) => {
                      const isExpanded = !!expandedRelayIds[relay.id];
                      const rp = relay.protectionSettings || {};
                      
                      // Count configured features for quick micro-badges
                      const badges: string[] = [];
                      if (rp.phaseCtRatio) badges.push(`Phase CT: ${rp.phaseCtRatio}`);
                      if (rp.earthCtRatio) badges.push(`Earth CT: ${rp.earthCtRatio}`);
                      if (rp.ptRatio) badges.push(`PT: ${rp.ptRatio}`);
                      if (rp.cbctAvailable) badges.push('CBCT');
                      if (rp.overcurrentStage1?.pickupCurrentAmps || rp.overcurrentStage2?.pickupCurrentAmps) badges.push('Overcurrent');
                      if (rp.earthFaultStage1?.pickupCurrentAmps || rp.earthFaultStage2?.pickupCurrentAmps) badges.push('Earth Fault');
                      if (rp.undervoltagePickup) badges.push('Undervoltage');
                      if (rp.stabilizingResistanceAvailable) badges.push(`Stab. Res: ${rp.stabilizingResistanceRating || 'Yes'}`);

                      return (
                        <div key={relay.id} className="p-4 bg-slate-950/40 border border-white/5 hover:border-white/10 rounded-xl flex flex-col gap-3 group animate-in fade-in duration-200">
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1.5 min-w-0 flex-1 text-left">
                              <div className="flex items-center flex-wrap gap-2">
                                <span className="p-1 px-1.5 rounded bg-blue-500/10 text-blue-400 font-mono text-[9px] font-extrabold uppercase select-none">Relay Function</span>
                                <span className="text-xs font-bold text-white font-mono">{relay.name}</span>
                              </div>
                              
                              <div className="text-[11px] font-sans text-slate-350">
                                {relay.manufacturer && relay.model ? (
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                    <div><span className="text-slate-500 text-[10px]">Mfr:</span> <span className="font-semibold text-slate-200">{relay.manufacturer}</span></div>
                                    <div><span className="text-slate-500 text-[10px]">Model:</span> <span className="font-semibold text-slate-200">{relay.model}</span></div>
                                  </div>
                                ) : (
                                  <div>
                                    <span className="text-slate-500 text-[10px]">Make/Model:</span> <span className="font-semibold text-slate-200">{relay.makeModel}</span>
                                  </div>
                                )}
                              </div>

                              {/* Quick-stats badge bar */}
                              {badges.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {badges.map((b, idx) => (
                                    <span key={idx} className="text-[8.5px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 font-mono font-bold border border-white/5 select-none">
                                      {b}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => setExpandedRelayIds(prev => ({ ...prev, [relay.id]: !prev[relay.id] }))}
                                className="p-1 px-2 hover:bg-white/5 border border-white/5 hover:text-white rounded-lg text-slate-400 transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-mono"
                                title="View/Hide parameters details"
                              >
                                {isExpanded ? <ChevronUp className="w-3 h-3 text-slate-200" /> : <ChevronDown className="w-3 h-3 text-slate-450" />}
                                <span>{isExpanded ? 'Hide' : 'View'}</span>
                              </button>

                              {isEditor && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditRelay(relay)}
                                    className="p-1.5 hover:bg-white/5 border border-white/5 hover:text-white rounded-lg text-slate-400 transition-colors cursor-pointer"
                                    title="Edit Relay parameters"
                                  >
                                    <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (confirm("Remove this protective relay setting from registry?")) {
                                        handleDeleteRelay(relay.id);
                                      }
                                    }}
                                    className="p-1.5 hover:bg-white/5 border border-white/5 hover:text-red-400 rounded-lg text-slate-400 transition-colors cursor-pointer"
                                    title="Delete Relay parameters"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {relay.settings && (
                            <div className="p-2 bg-black/40 border border-white/5 rounded-lg text-[10.5px] text-amber-300 font-mono flex items-start gap-1 text-left">
                              <span className="text-[8px] uppercase font-semibold text-slate-500 shrink-0 select-none block mt-0.5 font-sans">Notes:</span>
                              <span className="break-words font-semibold text-amber-400/90">{relay.settings}</span>
                            </div>
                          )}

                          {/* Detail panel (Expanded view) */}
                          {isExpanded && (
                            <div className="mt-2 pt-3 border-t border-white/5 space-y-3 text-[11px] animate-in fade-in duration-150">
                              
                              {/* 1. Transformers parameters */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2 border-b border-white/5 text-left">
                                <div className="space-y-1 bg-black/20 p-2 rounded border border-white/5">
                                  <span className="text-[8px] font-mono text-slate-500 uppercase block font-bold">Instrument Transformers</span>
                                  <div className="grid grid-cols-2 gap-1 font-mono">
                                    <div>Phase CT: <span className="text-slate-100 font-extrabold text-blue-400">{rp.phaseCtRatio || 'Not set'}</span></div>
                                    <div>Earth CT: <span className="text-slate-100 font-extrabold text-blue-400">{rp.earthCtRatio || 'Not set'}</span></div>
                                    <div className="col-span-2">PT Ratio: <span className="text-slate-100 font-extrabold text-blue-400">{rp.ptRatio || 'Not set'}</span></div>
                                  </div>
                                </div>
                                <div className="space-y-1 bg-black/20 p-2 rounded border border-white/5">
                                  <span className="text-[8px] font-mono text-slate-500 uppercase block font-bold">CBCT Earth Protection</span>
                                  {rp.cbctAvailable ? (
                                    <div className="grid grid-cols-3 gap-0.5 font-mono text-[10px]">
                                      <div>Ratio: <span className="text-emerald-400 font-bold">{rp.cbctCtRatio || '-'}</span></div>
                                      <div>Setting: <span className="text-emerald-400 font-bold">{rp.cbctSetting || '-'}</span></div>
                                      <div>Delay: <span className="text-emerald-400 font-bold">{rp.cbctTimeDelay || '-'}</span></div>
                                    </div>
                                  ) : (
                                    <span className="text-slate-500 italic text-[10px] block pt-0.5">Not enabled</span>
                                  )}
                                </div>
                              </div>

                              {/* 2. Protection Stages */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                                {/* Overcurrent (50/51) */}
                                <div className="space-y-1.5">
                                  <span className="text-[8px] font-mono text-amber-400 uppercase tracking-widest block font-bold border-b border-white/5 pb-0.5">Overcurrent (ANSI 50/51)</span>
                                  
                                  <div className="space-y-1 font-mono text-[10px]">
                                    {/* Stage 1 */}
                                    <div className="bg-white/[0.02] p-1.5 rounded">
                                      <div className="text-slate-400 font-bold">First Stage (I&gt;):</div>
                                      {rp.overcurrentStage1?.pickupCurrentAmps ? (
                                        <div className="pl-2 space-y-0.5 text-slate-200">
                                          <div>• Pickup: <span className="text-white font-bold">{rp.overcurrentStage1.pickupCurrentAmps}</span></div>
                                          <div>• Curve: <span className="text-white font-bold">{rp.overcurrentStage1.curveType}</span></div>
                                          {rp.overcurrentStage1.curveType !== 'DT' && <div>• TMS: <span className="text-white font-bold">{rp.overcurrentStage1.tms}</span></div>}
                                          <div>• Delay: <span className="text-white font-bold">{rp.overcurrentStage1.timeDelay}</span></div>
                                        </div>
                                      ) : (
                                        <span className="text-slate-600 pl-2 italic">Not configured</span>
                                      )}
                                    </div>

                                    {/* Stage 2 */}
                                    <div className="bg-white/[0.02] p-1.5 rounded mt-1">
                                      <div className="text-slate-400 font-bold">Second Stage (I&gt;&gt;):</div>
                                      {rp.overcurrentStage2?.pickupCurrentAmps ? (
                                        <div className="pl-2 space-y-0.5 text-slate-200">
                                          <div>• Pickup: <span className="text-white font-bold">{rp.overcurrentStage2.pickupCurrentAmps}</span></div>
                                          <div>• Curve: <span className="text-white font-bold">{rp.overcurrentStage2.curveType}</span></div>
                                          {rp.overcurrentStage2.curveType !== 'DT' && <div>• TMS: <span className="text-white font-bold">{rp.overcurrentStage2.tms}</span></div>}
                                          <div>• Delay: <span className="text-white font-bold">{rp.overcurrentStage2.timeDelay}</span></div>
                                        </div>
                                      ) : (
                                        <span className="text-slate-600 pl-2 italic">Not configured</span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Earth Fault (50N/51N) */}
                                <div className="space-y-1.5">
                                  <span className="text-[8px] font-mono text-teal-400 uppercase tracking-widest block font-bold border-b border-white/5 pb-0.5">Earth Fault (ANSI 50N/51N)</span>
                                  
                                  <div className="space-y-1 font-mono text-[10px]">
                                    {/* Stage 1 */}
                                    <div className="bg-white/[0.02] p-1.5 rounded">
                                      <div className="text-slate-400 font-bold">First Stage (Io&gt;):</div>
                                      {rp.earthFaultStage1?.pickupCurrentAmps ? (
                                        <div className="pl-2 space-y-0.5 text-slate-200">
                                          <div>• Pickup: <span className="text-white font-bold">{rp.earthFaultStage1.pickupCurrentAmps}</span></div>
                                          <div>• Curve: <span className="text-white font-bold">{rp.earthFaultStage1.curveType}</span></div>
                                          {rp.earthFaultStage1.curveType !== 'DT' && <div>• TMS: <span className="text-white font-bold">{rp.earthFaultStage1.tms}</span></div>}
                                          <div>• Delay: <span className="text-white font-bold">{rp.earthFaultStage1.timeDelay}</span></div>
                                        </div>
                                      ) : (
                                        <span className="text-slate-600 pl-2 italic">Not configured</span>
                                      )}
                                    </div>

                                    {/* Stage 2 */}
                                    <div className="bg-white/[0.02] p-1.5 rounded mt-1">
                                      <div className="text-slate-400 font-bold">Second Stage (Io&gt;&gt;):</div>
                                      {rp.earthFaultStage2?.pickupCurrentAmps ? (
                                        <div className="pl-2 space-y-0.5 text-slate-200">
                                          <div>• Pickup: <span className="text-white font-bold">{rp.earthFaultStage2.pickupCurrentAmps}</span></div>
                                          <div>• Curve: <span className="text-white font-bold">{rp.earthFaultStage2.curveType}</span></div>
                                          {rp.earthFaultStage2.curveType !== 'DT' && <div>• TMS: <span className="text-white font-bold">{rp.earthFaultStage2.tms}</span></div>}
                                          <div>• Delay: <span className="text-white font-bold">{rp.earthFaultStage2.timeDelay}</span></div>
                                        </div>
                                      ) : (
                                        <span className="text-slate-600 pl-2 italic">Not configured</span>
                                      )}
                                    </div>
                                  </div>
                              </div>
                              </div>
                                              {/* 3. Undervoltage Safety & Inter-Trip Options */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1.5">
                                <div className="bg-blue-500/[0.02] border border-blue-500/10 p-2 rounded text-left font-mono text-[10px]">
                                  <span className="text-[8px] font-mono text-blue-400 uppercase tracking-widest block font-bold mb-1">Undervoltage Safety parameters</span>
                                  {rp.undervoltagePickup ? (
                                    <div className="space-y-1 text-slate-250">
                                      <div className="grid grid-cols-2 gap-1">
                                        <div>Pickup: <span className="text-white font-extrabold">{rp.undervoltagePickup}</span></div>
                                        <div>Trip Delay: <span className="text-white font-extrabold">{rp.undervoltageTimeDelay || 'Instant'}</span></div>
                                      </div>
                                      {rp.undervoltagePtMcbBlocking && (
                                        <div className="text-[9.5px]">
                                          PT MCB Blocking: <span className={rp.undervoltagePtMcbBlocking === 'Yes' ? 'text-emerald-400 font-bold' : 'text-slate-450 font-bold'}>{rp.undervoltagePtMcbBlocking}</span>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-650 italic">No Undervoltage safety configured</span>
                                  )}
                                </div>

                                <div className="bg-orange-500/[0.02] border border-orange-500/15 p-2 rounded text-left font-mono text-[10px]">
                                  {(activeFeeder?.type === 'Motor Feeder' || activeFeeder?.type === 'MCC Motor feeder' || feederType === 'Motor Feeder') ? (
                                    <>
                                      <span className="text-[8px] font-mono text-amber-400 uppercase tracking-widest block font-bold mb-1">Process Trip Configuration</span>
                                      <div className="text-slate-300">
                                        See <span className="text-amber-400 font-bold">Technical Info</span> page
                                        {(activeFeeder?.processTripAvailable || rp.processTripAvailable) && (
                                          <div className="text-emerald-400 font-bold mt-0.5">
                                            Status: {activeFeeder?.processTripAvailable || rp.processTripAvailable}
                                            {(activeFeeder?.processTripTbDetail || rp.processTripTbDetail || rp.intertripTbDetail) ? ` (${activeFeeder?.processTripTbDetail || rp.processTripTbDetail || rp.intertripTbDetail})` : ''}
                                          </div>
                                        )}
                                      </div>
                                    </>
                                  ) : (activeFeeder?.type === 'Buscoupler' || feederType === 'Buscoupler') ? (
                                    <>
                                      <span className="text-[8px] font-mono text-slate-500 uppercase tracking-widest block font-bold mb-1">Inter-Trip Configuration</span>
                                      <span className="text-slate-500 italic">Not applicable for Buscoupler feeder</span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="text-[8px] font-mono text-orange-400 uppercase tracking-widest block font-bold mb-1">Inter-Trip Configuration</span>
                                      {rp.intertripType ? (
                                        <div className="space-y-0.5 text-slate-250">
                                          <div>Action Type: <span className="text-white font-extrabold capitalize">{rp.intertripType} Trip</span></div>
                                          {rp.intertripType === 'hard' ? (
                                            <div>TB Detail: <span className="text-amber-400 font-bold">{rp.intertripTbDetail || 'N/A'}</span></div>
                                          ) : rp.intertripType === 'soft' ? (
                                            <div>Relay Name: <span className="text-amber-400 font-bold">{rp.intertripRelayName || 'N/A'}</span></div>
                                          ) : null}
                                        </div>
                                      ) : (
                                        <span className="text-slate-650 italic">No Inter-Trip configuration set</span>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Stabilizing Resistance Details */}
                              {rp.stabilizingResistanceAvailable && (
                                <div className="bg-blue-500/[0.03] border border-blue-500/15 p-3 rounded-xl text-left font-mono text-[10px] space-y-1.5 mt-2 animate-in fade-in duration-200">
                                  <span className="text-[8.5px] font-mono text-blue-400 uppercase tracking-widest block font-bold border-b border-white/5 pb-1 flex items-center gap-1.5 leading-none">
                                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> Stabilizing Resistance Settings
                                  </span>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>Used For: <span className="text-white font-extrabold">{rp.stabilizingResistanceUsedFor || 'Not set'}</span></div>
                                    <div>Rating (ohm): <span className="text-white font-extrabold">{rp.stabilizingResistanceRating || 'Not set'}</span></div>
                                  </div>
                                </div>
                              )}

                              {/* 4. Motor Specific Protection settings (ANSI 49/46/51S/51LR) */}
                              {(feederType === 'Motor Feeder' || rp.thermalPickup || rp.negativeSequencePickup || rp.stallPickup || rp.lockedRotorPickup) && (
                                <div className="bg-orange-500/[0.03] border border-orange-500/15 p-3 rounded-xl text-left font-mono text-[10px] space-y-2 select-none mt-2 animate-in fade-in duration-200">
                                  <span className="text-[8.5px] font-mono text-orange-400 uppercase tracking-widest block font-bold border-b border-white/5 pb-1 flex items-center gap-1.5 leading-none">
                                    <Sliders className="w-3.5 h-3.5 text-orange-400" /> Motor Specific Protection (ANSI 49/46/51S/51LR)
                                  </span>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                    {/* Thermal */}
                                    <div className="bg-black/30 p-2 rounded border border-white/5 space-y-0.5">
                                      <div className="font-bold text-slate-350 text-[9px] uppercase border-b border-white/5 pb-0.5 mb-1">Thermal Overload (49)</div>
                                      {rp.thermalPickup ? (
                                        <div className="text-slate-200 space-y-0.5">
                                          <div>Pickup: <span className="text-white font-bold">{rp.thermalPickup}</span></div>
                                          <div>tc: <span className="text-white font-bold">{rp.thermalTimeConstant || '-'}</span></div>
                                          <div>Delay: <span className="text-white font-bold">{rp.thermalTimeDelay || '-'}</span></div>
                                        </div>
                                      ) : (
                                        <span className="text-slate-650 italic text-[9px]">Not configured</span>
                                      )}
                                    </div>

                                    {/* Negative Phase Sequence */}
                                    <div className="bg-black/30 p-2 rounded border border-white/5 space-y-0.5">
                                      <div className="font-bold text-slate-350 text-[9px] uppercase border-b border-white/5 pb-0.5 mb-1">Negative NPS (46)</div>
                                      {rp.negativeSequencePickup ? (
                                        <div className="text-slate-200 space-y-0.5">
                                          <div>Pickup: <span className="text-white font-bold">{rp.negativeSequencePickup}</span></div>
                                          <div>Delay: <span className="text-white font-bold">{rp.negativeSequenceTimeDelay || '-'}</span></div>
                                        </div>
                                      ) : (
                                        <span className="text-slate-650 italic text-[9px]">Not configured</span>
                                      )}
                                    </div>

                                    {/* Stall */}
                                    <div className="bg-black/30 p-2 rounded border border-white/5 space-y-0.5">
                                      <div className="font-bold text-slate-350 text-[9px] uppercase border-b border-white/5 pb-0.5 mb-1">Stall Protection (51S)</div>
                                      {rp.stallPickup ? (
                                        <div className="text-slate-200 space-y-0.5">
                                          <div>Pickup: <span className="text-white font-bold">{rp.stallPickup}</span></div>
                                          <div>Delay: <span className="text-white font-bold">{rp.stallTimeDelay || '-'}</span></div>
                                        </div>
                                      ) : (
                                        <span className="text-slate-650 italic text-[9px]">Not configured</span>
                                      )}
                                    </div>

                                    {/* Locked Rotor */}
                                    <div className="bg-black/30 p-2 rounded border border-white/5 space-y-0.5">
                                      <div className="font-bold text-slate-350 text-[9px] uppercase border-b border-white/5 pb-0.5 mb-1">Locked Rotor (51LR)</div>
                                      {rp.lockedRotorPickup ? (
                                        <div className="text-slate-200 space-y-0.5">
                                          <div>Pickup: <span className="text-white font-bold">{rp.lockedRotorPickup}</span></div>
                                          <div>Delay: <span className="text-white font-bold">{rp.lockedRotorTimeDelay || '-'}</span></div>
                                        </div>
                                      ) : (
                                        <span className="text-slate-650 italic text-[9px]">Not configured</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* 5. Channel Mapping: digital inputs, digital outputs and LED annunciations */}
                              {((rp.digitalInputs && rp.digitalInputs.length > 0) || 
                                (rp.digitalOutputs && rp.digitalOutputs.length > 0) || 
                                (rp.ledDetails && rp.ledDetails.length > 0)) && (
                                <div className="bg-slate-500/[0.02] border border-slate-500/10 p-3.5 rounded-xl text-left font-mono text-[10px] space-y-3 mt-2 animate-in fade-in duration-200">
                                  <span className="text-[8.5px] font-mono text-blue-400 uppercase tracking-widest block font-bold border-b border-white/5 pb-1 flex items-center gap-1.5 leading-none">
                                    ⚙️ Hardware Signal & Front Panel LED Mappings
                                  </span>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    {/* Digital Inputs column */}
                                    <div className="bg-black/30 p-2.5 rounded-lg border border-white/5 space-y-1.5">
                                      <div className="font-bold text-blue-400 text-[8.5px] uppercase border-b border-white/5 pb-1 select-none flex items-center justify-between">
                                        <span>📥 Digital Inputs</span>
                                        <span className="bg-blue-500/10 text-blue-400 px-1.5 py-0.2 rounded text-[8px]">{(rp.digitalInputs || []).length}</span>
                                      </div>
                                      {rp.digitalInputs && rp.digitalInputs.length > 0 ? (
                                        <div className="overflow-x-auto max-h-[160px] overflow-y-auto scrollbar-thin">
                                          <table className="w-full text-left border-collapse text-[9px]">
                                            <thead>
                                              <tr className="border-b border-white/10 text-slate-400 uppercase text-[7.5px]">
                                                <th className="py-1 px-1 font-bold">Ch</th>
                                                <th className="py-1 px-1 font-bold">Signal</th>
                                                <th className="py-1 px-1 font-bold text-right">TB No</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                              {rp.digitalInputs.map(di => (
                                                <tr key={di.id} className="hover:bg-white/[0.02]">
                                                  <td className="py-1 px-1 font-bold text-blue-400 whitespace-nowrap">{di.channel}</td>
                                                  <td className="py-1 px-1 text-slate-200 font-sans font-semibold">{di.label}</td>
                                                  <td className="py-1 px-1 text-amber-400 font-bold text-right whitespace-nowrap">{di.tbNo ? `TB: ${di.tbNo}` : '-'}</td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      ) : (
                                        <div className="text-slate-650 italic text-[9.5px] py-1">No digital inputs mapped</div>
                                      )}
                                    </div>

                                    {/* Digital Outputs column */}
                                    <div className="bg-black/30 p-2.5 rounded-lg border border-white/5 space-y-1.5">
                                      <div className="font-bold text-emerald-400 text-[8.5px] uppercase border-b border-white/5 pb-1 select-none flex items-center justify-between">
                                        <span>📤 Digital Outputs</span>
                                        <span className="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.2 rounded text-[8px]">{(rp.digitalOutputs || []).length}</span>
                                      </div>
                                      {rp.digitalOutputs && rp.digitalOutputs.length > 0 ? (
                                        <div className="overflow-x-auto max-h-[160px] overflow-y-auto scrollbar-thin">
                                          <table className="w-full text-left border-collapse text-[9px]">
                                            <thead>
                                              <tr className="border-b border-white/10 text-slate-400 uppercase text-[7.5px]">
                                                <th className="py-1 px-1 font-bold">Ch</th>
                                                <th className="py-1 px-1 font-bold">Command</th>
                                                <th className="py-1 px-1 font-bold">Type</th>
                                                <th className="py-1 px-1 font-bold text-right">TB No</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                              {rp.digitalOutputs.map(doItem => (
                                                <tr key={doItem.id} className="hover:bg-white/[0.02]">
                                                  <td className="py-1 px-1 font-bold text-emerald-400 whitespace-nowrap">{doItem.channel}</td>
                                                  <td className="py-1 px-1 text-slate-200 font-sans font-semibold">{doItem.label}</td>
                                                  <td className="py-1 px-1 text-slate-400 text-[8px] whitespace-nowrap">{doItem.relayType || '-'}</td>
                                                  <td className="py-1 px-1 text-amber-400 font-bold text-right whitespace-nowrap">{doItem.tbNo ? `TB: ${doItem.tbNo}` : '-'}</td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      ) : (
                                        <div className="text-slate-650 italic text-[9.5px] py-1">No digital outputs mapped</div>
                                      )}
                                    </div>

                                    {/* LED details column */}
                                    <div className="bg-black/30 p-2.5 rounded-lg border border-white/5 space-y-1.5">
                                      <div className="font-bold text-amber-400 text-[8.5px] uppercase border-b border-white/5 pb-1 select-none flex items-center justify-between">
                                        <span>🚨 Panel LEDs</span>
                                        <span className="bg-amber-500/10 text-amber-400 px-1.5 py-0.2 rounded text-[8px]">{(rp.ledDetails || []).length}</span>
                                      </div>
                                      {rp.ledDetails && rp.ledDetails.length > 0 ? (
                                        <div className="overflow-x-auto max-h-[160px] overflow-y-auto scrollbar-thin">
                                          <table className="w-full text-left border-collapse text-[9px]">
                                            <thead>
                                              <tr className="border-b border-white/10 text-slate-400 uppercase text-[7.5px]">
                                                <th className="py-1 px-1 font-bold">LED</th>
                                                <th className="py-1 px-1 font-bold">Legend</th>
                                                <th className="py-1 px-1 font-bold">Color</th>
                                                <th className="py-1 px-1 font-bold text-right">Reset</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                              {rp.ledDetails.map(led => (
                                                <tr key={led.id} className="hover:bg-white/[0.02]">
                                                  <td className="py-1 px-1 font-bold text-slate-200 whitespace-nowrap">
                                                    <span className="inline-flex items-center gap-1">
                                                      <span style={{
                                                        backgroundColor: led.color === 'Red' ? '#ef4444' :
                                                                        led.color === 'Yellow' ? '#f59e0b' :
                                                                        led.color === 'Green' ? '#10b981' :
                                                                        led.color === 'Orange' ? '#f97316' : '#3b82f6'
                                                      }} className="w-1.5 h-1.5 rounded-full inline-block animate-pulse"></span>
                                                      {led.ledNo}
                                                    </span>
                                                  </td>
                                                  <td className="py-1 px-1 text-slate-200 font-sans font-semibold">{led.label}</td>
                                                  <td className="py-1 px-1 text-slate-400 text-[8px] whitespace-nowrap">{led.color || 'Red'}</td>
                                                  <td className="py-1 px-1 text-slate-400 text-[8px] text-right whitespace-nowrap">{led.resetType || '-'}</td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      ) : (
                                        <div className="text-slate-650 italic text-[9.5px] py-1">No panel LEDs mapped</div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            )}

            {/* TAB 3: NOTES */}
            {activeFeederTab === 'notes' && (() => {
              const existingNotesList: EngineeringNote[] = (activeFeeder.engineeringNotes && activeFeeder.engineeringNotes.length > 0)
                ? activeFeeder.engineeringNotes
                : (activeFeeder.notes && activeFeeder.notes.trim().length > 0
                  ? [{
                      id: 'note_legacy_1',
                      title: 'General Engineering Note',
                      category: 'General',
                      text: activeFeeder.notes,
                      date: activeFeeder.updatedAt ? new Date(activeFeeder.updatedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'Saved Record',
                      author: 'System'
                    }]
                  : []);

              const handleSaveNote = (e?: FormEvent, addAnother = false) => {
                if (e) e.preventDefault();
                if (!activeFeeder || !noteForm.text.trim()) return;

                const noteId = editingNoteId || ('note_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6));
                const newNoteItem: EngineeringNote = {
                  id: noteId,
                  title: noteForm.title.trim() || 'Engineering Note',
                  category: noteForm.category || 'General',
                  text: noteForm.text.trim(),
                  date: noteForm.date.trim() || new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
                  author: noteForm.author.trim() || currentUser?.username || 'Field Engineer'
                };

                let updatedList: EngineeringNote[];
                if (editingNoteId) {
                  updatedList = existingNotesList.map(n => n.id === editingNoteId ? newNoteItem : n);
                } else {
                  updatedList = [newNoteItem, ...existingNotesList];
                }

                const summarizedText = updatedList
                  .map(n => `[${n.date}] ${n.title ? n.title + ' ' : ''}(${n.category || 'General'}):\n${n.text}`)
                  .join('\n\n---\n\n');

                updateActiveFeeder({
                  engineeringNotes: updatedList,
                  notes: summarizedText
                });

                setNoteForm({
                  title: '',
                  category: 'General',
                  text: '',
                  date: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
                  author: currentUser?.username || 'Field Engineer'
                });
                setEditingNoteId(null);
                
                if (addAnother) {
                  setIsAddingNote(true);
                } else {
                  setIsAddingNote(false);
                }
              };

              const handleDeleteNote = (noteId: string) => {
                if (!activeFeeder) return;
                const updatedList = existingNotesList.filter(n => n.id !== noteId);
                const summarizedText = updatedList
                  .map(n => `[${n.date}] ${n.title ? n.title + ' ' : ''}(${n.category || 'General'}):\n${n.text}`)
                  .join('\n\n---\n\n');

                updateActiveFeeder({
                  engineeringNotes: updatedList,
                  notes: summarizedText
                });
              };

              const handleEditNote = (note: EngineeringNote) => {
                setNoteForm({
                  id: note.id,
                  title: note.title || '',
                  category: note.category || 'General',
                  text: note.text || '',
                  date: note.date || new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
                  author: note.author || currentUser?.username || 'Field Engineer'
                });
                setEditingNoteId(note.id);
                setIsAddingNote(true);
              };

              return (
                <div className="space-y-6 animate-in fade-in duration-150 text-left">
                  <div className="flex justify-between items-center pb-2 border-b border-white/5 gap-2 flex-wrap sm:flex-nowrap">
                    <div>
                      <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-400" /> Field Engineering & Relay Coordinator Notes
                      </h3>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Record fault calculation summaries, relay coordination remarks, calibration logs, or site inspection notes ({existingNotesList.length} note{existingNotesList.length === 1 ? '' : 's'} recorded)
                      </p>
                    </div>

                    {isEditor && !isAddingNote && (
                      <button
                        type="button"
                        onClick={() => {
                          setNoteForm({
                            title: '',
                            category: 'General',
                            text: '',
                            date: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
                            author: currentUser?.username || 'Field Engineer'
                          });
                          setEditingNoteId(null);
                          setIsAddingNote(true);
                        }}
                        className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-lg shadow-blue-950/20 active:scale-[0.98] transition-all cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Engineering Note
                      </button>
                    )}
                  </div>

                  {/* Form for Adding / Editing Note */}
                  {isEditor && (isAddingNote || existingNotesList.length === 0) && (
                    <form onSubmit={(e) => handleSaveNote(e, false)} className="bg-slate-950/80 border border-blue-500/20 rounded-2xl p-5 space-y-4 shadow-xl">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <span className="text-xs font-bold font-mono text-blue-400 flex items-center gap-1.5">
                          {editingNoteId ? '✏️ Edit Engineering Note' : '➕ Record New Engineering Note'}
                        </span>
                        {existingNotesList.length > 0 && (
                          <button
                            type="button"
                            onClick={() => { setIsAddingNote(false); setEditingNoteId(null); }}
                            className="text-[10px] text-slate-400 hover:text-white px-2 py-0.5 rounded bg-white/5 border border-white/10"
                          >
                            Close Form
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold">Note Title / Subject</label>
                          <input
                            type="text"
                            value={noteForm.title}
                            onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                            placeholder="e.g. Overcurrent protection relay coordination with upstream grid"
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-sans"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold">Category</label>
                          <select
                            value={noteForm.category}
                            onChange={(e) => setNoteForm({ ...noteForm, category: e.target.value })}
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-sans"
                          >
                            <option value="General">General Remarks</option>
                            <option value="Relay Coordination">Relay Coordination Study</option>
                            <option value="Calibration & Testing">Calibration & Testing Log</option>
                            <option value="Site Inspection">Site Inspection Remarks</option>
                            <option value="Fault Investigation">Fault Investigation Report</option>
                            <option value="Circuit Rectification">Circuit Rectification Notes</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold">Timestamp / Date</label>
                          <input
                            type="text"
                            value={noteForm.date}
                            onChange={(e) => setNoteForm({ ...noteForm, date: e.target.value })}
                            placeholder="e.g. 22 Jul 2026, 14:30"
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold">Engineer / Author</label>
                          <input
                            type="text"
                            value={noteForm.author}
                            onChange={(e) => setNoteForm({ ...noteForm, author: e.target.value })}
                            placeholder="e.g. Operational Coordinator"
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-sans"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold">Detailed Note Content *</label>
                        <textarea
                          required
                          value={noteForm.text}
                          onChange={(e) => setNoteForm({ ...noteForm, text: e.target.value })}
                          placeholder="Write technical details, fault currents, coordination parameters, calibration results, or site remarks..."
                          className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-xs sm:text-sm text-slate-100 min-h-[120px] focus:outline-none focus:border-blue-500 leading-relaxed font-sans"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5">
                        {existingNotesList.length > 0 && (
                          <button
                            type="button"
                            onClick={() => { setIsAddingNote(false); setEditingNoteId(null); }}
                            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <div className="flex flex-wrap items-center gap-2 ml-auto">
                          <button
                            type="submit"
                            className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-lg active:scale-[0.98] transition-all cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" /> {editingNoteId ? 'Update Note' : 'Save Note'}
                          </button>
                          
                          {!editingNoteId && (
                            <button
                              type="button"
                              onClick={(e) => handleSaveNote(e, true)}
                              className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-lg active:scale-[0.98] transition-all cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" /> Save & Add Another Note
                            </button>
                          )}
                        </div>
                      </div>
                    </form>
                  )}

                  {/* List of Saved Notes */}
                  {existingNotesList.length === 0 ? (
                    <div className="bg-slate-950/40 border border-white/5 rounded-2xl p-8 text-center text-slate-400 font-sans space-y-2">
                      <FileText className="w-8 h-8 text-slate-600 mx-auto" />
                      <p className="text-sm font-semibold text-slate-300">No engineering notes recorded yet on this feeder.</p>
                      <p className="text-xs text-slate-500">Sign in as Operational Coordinator or Administrator to add specifications, relay coordination logs, or fault study notes.</p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {existingNotesList.map((note) => (
                        <div key={note.id} className="bg-slate-950/70 border border-white/10 hover:border-white/20 rounded-2xl p-4 transition-all space-y-2 shadow-lg">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono text-[10px] font-bold rounded-md uppercase">
                                {note.category || 'General'}
                              </span>
                              <h4 className="text-xs sm:text-sm font-bold text-white font-sans">
                                {note.title || 'Engineering Note'}
                              </h4>
                            </div>

                            <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400 ml-auto">
                              {note.author && (
                                <span className="text-slate-400">By: <strong className="text-slate-200">{note.author}</strong></span>
                              )}
                              {note.date && (
                                <span className="text-slate-500">{note.date}</span>
                              )}

                              {isEditor && (
                                <div className="flex items-center gap-1 ml-2 border-l border-white/10 pl-2">
                                  <button
                                    type="button"
                                    onClick={() => handleEditNote(note)}
                                    title="Edit Note"
                                    className="p-1 hover:bg-white/10 text-slate-300 hover:text-white rounded transition-colors"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteNote(note.id)}
                                    title="Delete Note"
                                    className="p-1 hover:bg-red-500/10 text-red-400 hover:text-red-300 rounded transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="text-xs sm:text-sm text-slate-200 font-sans leading-relaxed whitespace-pre-wrap pt-1">
                            {note.text}
                          </div>
                        </div>
                      ))}

                      {/* Prominent "+ Add Another Engineering Note" Button below the list */}
                      {isEditor && !isAddingNote && (
                        <div className="pt-3 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setNoteForm({
                                title: '',
                                category: 'General',
                                text: '',
                                date: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
                                author: currentUser?.username || 'Field Engineer'
                              });
                              setEditingNoteId(null);
                              setIsAddingNote(true);
                            }}
                            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-white/10 hover:border-blue-500/40 text-blue-400 hover:text-blue-300 text-xs font-bold rounded-xl inline-flex items-center gap-2 transition-all cursor-pointer shadow-md"
                          >
                            <Plus className="w-4 h-4 text-blue-400" /> Add Another Engineering Note
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* TAB 4: PENDING JOBS */}
            {activeFeederTab === 'pending' && (() => {
              const existingJobs = activeFeeder.pendingJobRecords || [];

              const handleSavePendingJob = (e?: FormEvent) => {
                if (e) e.preventDefault();
                if (!activeFeeder || !pendingJobForm.jobTitle.trim()) return;

                const jobId = editingPendingJobId || ('job_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6));
                const newJobItem: PendingJobRecord = {
                  id: jobId,
                  jobTitle: pendingJobForm.jobTitle.trim(),
                  targetDate: pendingJobForm.targetDate || new Date().toISOString().split('T')[0],
                  description: pendingJobForm.description.trim(),
                  priority: pendingJobForm.priority,
                  status: pendingJobForm.status,
                  assignedTo: pendingJobForm.assignedTo.trim() || currentUser?.username || 'Maintenance Team',
                  createdDate: new Date().toISOString().split('T')[0]
                };

                let updatedList: PendingJobRecord[];
                if (editingPendingJobId) {
                  updatedList = existingJobs.map(j => j.id === editingPendingJobId ? newJobItem : j);
                } else {
                  updatedList = [newJobItem, ...existingJobs];
                }

                updateActiveFeeder({ pendingJobRecords: updatedList });

                setPendingJobForm({
                  jobTitle: '',
                  targetDate: new Date().toISOString().split('T')[0],
                  description: '',
                  priority: 'Medium',
                  status: 'Pending',
                  assignedTo: currentUser?.username || 'Maintenance Engineer'
                });
                setEditingPendingJobId(null);
                setIsAddingPendingJob(false);
              };

              const handleDeletePendingJob = (jobId: string) => {
                if (!activeFeeder) return;
                const updatedList = existingJobs.filter(j => j.id !== jobId);
                updateActiveFeeder({ pendingJobRecords: updatedList });
              };

              const handleUpdateJobStatus = (jobId: string, newStatus: 'Pending' | 'In Progress' | 'Completed') => {
                if (!activeFeeder) return;
                const updatedList = existingJobs.map(j => j.id === jobId ? { ...j, status: newStatus } : j);
                updateActiveFeeder({ pendingJobRecords: updatedList });
              };

              const filteredJobs = existingJobs.filter(j => {
                if (pendingJobStatusFilter === 'All') return true;
                return (j.status || 'Pending') === pendingJobStatusFilter;
              });

              const pendingCount = existingJobs.filter(j => (j.status || 'Pending') === 'Pending').length;
              const inProgressCount = existingJobs.filter(j => j.status === 'In Progress').length;
              const completedCount = existingJobs.filter(j => j.status === 'Completed').length;

              return (
                <div className="space-y-6 animate-in fade-in duration-150 text-left">
                  {/* Header & Main Add Button */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                    <div>
                      <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-orange-400" /> Pending Maintenance & Operations Jobs
                      </h3>
                      <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                        Log and track scheduled maintenance tasks, calibration schedules, and shutdown jobs with target dates.
                      </p>
                    </div>

                    {isEditor && !isAddingPendingJob && (
                      <button
                        type="button"
                        onClick={() => {
                          setPendingJobForm({
                            jobTitle: '',
                            targetDate: new Date().toISOString().split('T')[0],
                            description: '',
                            priority: 'Medium',
                            status: 'Pending',
                            assignedTo: currentUser?.username || 'Maintenance Engineer'
                          });
                          setEditingPendingJobId(null);
                          setIsAddingPendingJob(true);
                        }}
                        className="px-3.5 py-2 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-lg shadow-orange-950/20 active:scale-[0.98] transition-all cursor-pointer shrink-0"
                      >
                        <Plus className="w-4 h-4" /> Add Scheduled Job
                      </button>
                    )}
                  </div>

                  {/* Add / Edit Form Modal/Box */}
                  {isAddingPendingJob && isEditor && (
                    <form onSubmit={handleSavePendingJob} className="bg-slate-950/90 border border-orange-500/30 rounded-2xl p-5 space-y-4 shadow-xl shadow-orange-950/10 animate-in fade-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <h4 className="text-xs font-bold text-orange-300 font-mono uppercase tracking-wider flex items-center gap-1.5">
                          {editingPendingJobId ? '✏️ Edit Scheduled Job Entry' : '➕ Add New Scheduled Job'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingPendingJob(false);
                            setEditingPendingJobId(null);
                          }}
                          className="text-slate-400 hover:text-white text-xs font-bold cursor-pointer"
                        >
                          ✕ Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* Job Title */}
                        <div className="sm:col-span-2 space-y-1">
                          <label className="block text-[10px] uppercase font-mono text-slate-300 font-bold">
                            Job / Task Title <span className="text-orange-400">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Relay Calibration & Secondary Injection Test"
                            value={pendingJobForm.jobTitle}
                            onChange={(e) => setPendingJobForm({ ...pendingJobForm, jobTitle: e.target.value })}
                            className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 font-sans"
                          />
                        </div>

                        {/* Scheduled / Target Date Picker */}
                        <div className="space-y-1">
                          <label className="block text-[10px] uppercase font-mono text-slate-300 font-bold flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-orange-400" /> Target Date <span className="text-orange-400">*</span>
                          </label>
                          <input
                            type="date"
                            required
                            value={pendingJobForm.targetDate}
                            onChange={(e) => setPendingJobForm({ ...pendingJobForm, targetDate: e.target.value })}
                            className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 font-mono"
                          />
                        </div>

                        {/* Priority */}
                        <div className="space-y-1">
                          <label className="block text-[10px] uppercase font-mono text-slate-300 font-bold">
                            Priority Level
                          </label>
                          <select
                            value={pendingJobForm.priority}
                            onChange={(e) => setPendingJobForm({ ...pendingJobForm, priority: e.target.value as any })}
                            className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 font-sans"
                          >
                            <option value="Low">Low Priority</option>
                            <option value="Medium">Medium Priority</option>
                            <option value="High">High Priority</option>
                            <option value="Critical">Critical / Shutdown Job</option>
                          </select>
                        </div>

                        {/* Status */}
                        <div className="space-y-1">
                          <label className="block text-[10px] uppercase font-mono text-slate-300 font-bold">
                            Current Status
                          </label>
                          <select
                            value={pendingJobForm.status}
                            onChange={(e) => setPendingJobForm({ ...pendingJobForm, status: e.target.value as any })}
                            className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 font-sans"
                          >
                            <option value="Pending">⏳ Pending</option>
                            <option value="In Progress">🔄 In Progress</option>
                            <option value="Completed">✅ Completed</option>
                          </select>
                        </div>

                        {/* Assigned To */}
                        <div className="space-y-1">
                          <label className="block text-[10px] uppercase font-mono text-slate-300 font-bold">
                            Assigned To / Technician
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Electrical Team 1 / Er. Rahul"
                            value={pendingJobForm.assignedTo}
                            onChange={(e) => setPendingJobForm({ ...pendingJobForm, assignedTo: e.target.value })}
                            className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 font-sans"
                          />
                        </div>

                        {/* Detailed Description */}
                        <div className="sm:col-span-2 lg:col-span-3 space-y-1">
                          <label className="block text-[10px] uppercase font-mono text-slate-300 font-bold">
                            Work Description & Action Item Details
                          </label>
                          <textarea
                            rows={3}
                            placeholder="Detail the scope of work, testing parameters, required equipment, or shutdown window..."
                            value={pendingJobForm.description}
                            onChange={(e) => setPendingJobForm({ ...pendingJobForm, description: e.target.value })}
                            className="w-full bg-slate-900 border border-white/15 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-orange-500 font-sans leading-relaxed"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingPendingJob(false);
                            setEditingPendingJobId(null);
                          }}
                          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white text-xs font-bold rounded-xl shadow-lg shadow-orange-950/20 cursor-pointer"
                        >
                          {editingPendingJobId ? 'Update Job Record' : 'Save Job Record'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Filter Pills Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/60 p-2 rounded-2xl border border-white/5">
                    <div className="flex items-center gap-1 font-mono text-xs overflow-x-auto">
                      <button
                        type="button"
                        onClick={() => setPendingJobStatusFilter('All')}
                        className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                          pendingJobStatusFilter === 'All'
                            ? 'bg-orange-600 text-white shadow-md'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        All ({existingJobs.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingJobStatusFilter('Pending')}
                        className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                          pendingJobStatusFilter === 'Pending'
                            ? 'bg-amber-600 text-white shadow-md'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Pending ({pendingCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingJobStatusFilter('In Progress')}
                        className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                          pendingJobStatusFilter === 'In Progress'
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        In Progress ({inProgressCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingJobStatusFilter('Completed')}
                        className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                          pendingJobStatusFilter === 'Completed'
                            ? 'bg-emerald-600 text-white shadow-md'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Completed ({completedCount})
                      </button>
                    </div>

                    {isEditor && !isAddingPendingJob && (
                      <button
                        type="button"
                        onClick={() => {
                          setPendingJobForm({
                            jobTitle: '',
                            targetDate: new Date().toISOString().split('T')[0],
                            description: '',
                            priority: 'Medium',
                            status: 'Pending',
                            assignedTo: currentUser?.username || 'Maintenance Engineer'
                          });
                          setEditingPendingJobId(null);
                          setIsAddingPendingJob(true);
                        }}
                        className="text-xs text-orange-400 hover:text-orange-300 font-mono font-bold flex items-center gap-1 cursor-pointer underline px-2"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Job
                      </button>
                    )}
                  </div>

                  {/* Scheduled Jobs Cards / List */}
                  {filteredJobs.length === 0 ? (
                    <div className="bg-slate-950/40 border border-white/5 rounded-2xl p-8 text-center space-y-3">
                      <Wrench className="w-8 h-8 text-slate-600 mx-auto" />
                      <p className="text-sm font-semibold text-slate-300">
                        {existingJobs.length === 0
                          ? "No scheduled pending jobs logged yet."
                          : `No jobs match the "${pendingJobStatusFilter}" filter.`}
                      </p>
                      {isEditor && (
                        <button
                          type="button"
                          onClick={() => {
                            setPendingJobForm({
                              jobTitle: '',
                              targetDate: new Date().toISOString().split('T')[0],
                              description: '',
                              priority: 'Medium',
                              status: 'Pending',
                              assignedTo: currentUser?.username || 'Maintenance Engineer'
                            });
                            setEditingPendingJobId(null);
                            setIsAddingPendingJob(true);
                          }}
                          className="px-4 py-2 bg-orange-600/20 hover:bg-orange-600/30 text-orange-400 border border-orange-500/30 text-xs font-bold rounded-xl inline-flex items-center gap-2 transition-all cursor-pointer"
                        >
                          <Plus className="w-4 h-4" /> Add Scheduled Job with Target Date
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredJobs.map((job) => {
                        const isOverdue = job.status === 'Pending' && job.targetDate < new Date().toISOString().split('T')[0];
                        
                        return (
                          <div
                            key={job.id}
                            className={`bg-slate-950/80 border rounded-2xl p-4 transition-all space-y-3 ${
                              isOverdue
                                ? 'border-amber-500/40 bg-amber-950/10'
                                : job.status === 'Completed'
                                ? 'border-emerald-500/20 bg-emerald-950/5'
                                : 'border-white/10 hover:border-white/20'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                              <div className="flex items-center flex-wrap gap-2">
                                {/* Status Pill */}
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border flex items-center gap-1 ${
                                  job.status === 'Completed'
                                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                    : job.status === 'In Progress'
                                    ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
                                    : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                }`}>
                                  {job.status === 'Completed' ? '✅ Completed' : job.status === 'In Progress' ? '🔄 In Progress' : '⏳ Pending'}
                                </span>

                                {/* Priority Pill */}
                                <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider ${
                                  job.priority === 'Critical'
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                    : job.priority === 'High'
                                    ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                                    : job.priority === 'Medium'
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                                    : 'bg-slate-800 text-slate-400'
                                }`}>
                                  {job.priority || 'Medium'} Priority
                                </span>

                                {isOverdue && (
                                  <span className="px-2 py-0.5 bg-rose-600/30 text-rose-300 border border-rose-500/50 rounded text-[9px] font-mono font-bold animate-pulse">
                                    ⚠️ Overdue
                                  </span>
                                )}
                              </div>

                              {/* Target Date Badge */}
                              <div className="flex items-center gap-2 font-mono text-xs text-slate-300">
                                <span className="text-[10px] uppercase text-slate-500 font-bold">Target Date:</span>
                                <span className={`px-2.5 py-1 rounded-lg font-bold border flex items-center gap-1.5 ${
                                  isOverdue
                                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                                    : 'bg-slate-900 border-white/10 text-orange-300'
                                }`}>
                                  <Calendar className="w-3.5 h-3.5 text-orange-400" />
                                  {job.targetDate}
                                </span>
                              </div>
                            </div>

                            {/* Job Details */}
                            <div className="space-y-1.5">
                              <h4 className="text-sm font-bold text-white font-sans flex items-center gap-2">
                                {job.jobTitle}
                              </h4>
                              {job.description && (
                                <p className="text-xs text-slate-300 font-sans leading-relaxed whitespace-pre-wrap bg-slate-900/60 p-3 rounded-xl border border-white/5">
                                  {job.description}
                                </p>
                              )}
                            </div>

                            {/* Footer & Actions */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-white/5 text-[11px] font-mono text-slate-400">
                              <div className="flex items-center gap-3">
                                {job.assignedTo && (
                                  <span>👤 <strong className="text-slate-300">Assigned:</strong> {job.assignedTo}</span>
                                )}
                                {job.createdDate && (
                                  <span>📅 <strong className="text-slate-300">Added:</strong> {job.createdDate}</span>
                                )}
                              </div>

                              {/* Action buttons */}
                              {isEditor && (
                                <div className="flex items-center gap-2 self-end sm:self-auto">
                                  {/* Quick status toggles */}
                                  {job.status !== 'Completed' && (
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateJobStatus(job.id, 'Completed')}
                                      className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold rounded-lg transition-all cursor-pointer"
                                    >
                                      ✓ Mark Completed
                                    </button>
                                  )}
                                  {job.status === 'Pending' && (
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateJobStatus(job.id, 'In Progress')}
                                      className="px-2.5 py-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 text-[10px] font-bold rounded-lg transition-all cursor-pointer"
                                    >
                                      ➔ Start Progress
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPendingJobForm({
                                        id: job.id,
                                        jobTitle: job.jobTitle,
                                        targetDate: job.targetDate,
                                        description: job.description || '',
                                        priority: job.priority || 'Medium',
                                        status: job.status || 'Pending',
                                        assignedTo: job.assignedTo || ''
                                      });
                                      setEditingPendingJobId(job.id);
                                      setIsAddingPendingJob(true);
                                    }}
                                    className="p-1.5 text-slate-400 hover:text-white bg-slate-900 border border-white/10 rounded-lg hover:border-orange-500/50 transition-all cursor-pointer"
                                    title="Edit Job"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDeletePendingJob(job.id)}
                                    className="p-1.5 text-slate-400 hover:text-rose-400 bg-slate-900 border border-white/10 rounded-lg hover:border-rose-500/50 transition-all cursor-pointer"
                                    title="Delete Job"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* General / Legacy Plain Text Notes Accordion */}
                  <details className="bg-slate-950/40 border border-white/10 rounded-2xl p-4 space-y-3 group font-sans">
                    <summary className="text-xs font-bold text-slate-300 cursor-pointer font-mono flex items-center justify-between select-none">
                      <span className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-400" /> General / Unscheduled Pending Notes (Plain Text)
                      </span>
                      <span className="text-[10px] text-slate-500 group-open:rotate-180 transition-transform">▼</span>
                    </summary>

                    <div className="pt-3 space-y-3 border-t border-white/5">
                      {isEditor ? (
                        <div className="space-y-2">
                          <textarea
                            value={pendingJobState}
                            onChange={(e) => setPendingJobState(e.target.value)}
                            placeholder="General remarks or unscheduled tasks..."
                            className="w-full bg-slate-950 border border-white/10 rounded-xl p-3 text-xs text-slate-100 min-h-[100px] focus:outline-none focus:border-blue-500 leading-relaxed font-sans"
                          />
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                updateActiveFeeder({ pendingJob: pendingJobState.trim() });
                                alert("General pending notes synchronized.");
                              }}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg border border-white/10 cursor-pointer"
                            >
                              Save General Notes
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-slate-950/60 p-3 rounded-xl text-xs text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
                          {activeFeeder.pendingJob || "No additional general notes."}
                        </div>
                      )}
                    </div>
                  </details>
                </div>
              );
            })()}

            {/* TAB 5: DRAWINGS & IMAGES */}
            {/* TAB 5: DRAWINGS & IMAGES */}
            {activeFeederTab === 'drawing' && (() => {
              const drawings = activeFeeder.drawings || [];

              return (
                <div className="space-y-6 animate-in fade-in duration-150 text-left">
                  {/* Top Bar / Header */}
                  <div className="pb-3 border-b border-white/10">
                    <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                      <FileImage className="w-4 h-4 text-blue-400" /> Drawings, Schematics & Images
                    </h3>
                    <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                      Upload PDF schematic drawings or image files anytime. View or download attached files whenever needed.
                    </p>
                  </div>

                  {/* Direct File Upload Area */}
                  {isEditor && (
                    <div className="border border-dashed border-blue-500/40 bg-blue-950/20 hover:bg-blue-900/30 hover:border-blue-400 transition-all rounded-2xl p-6 text-center cursor-pointer relative group flex flex-col items-center justify-center gap-2.5 shadow-lg shadow-blue-950/10">
                      <input
                        type="file"
                        accept=".pdf,image/*"
                        multiple
                        onChange={handleDrawingUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                      />
                      <div className="p-3 bg-blue-600/20 text-blue-400 rounded-2xl border border-blue-500/30 group-hover:scale-110 transition-transform">
                        <UploadCloud className="w-8 h-8 stroke-[1.5]" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white font-mono">
                          Click to Upload or Drag & Drop PDF / Image Files
                        </p>
                        <p className="text-[10px] text-slate-400 font-sans mt-0.5">
                          Upload single line diagrams, panel schematics, test curves, or site photos (Multiple files allowed, up to 10MB each)
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Uploaded Files Count Header */}
                  <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-300 pt-1 border-t border-white/5">
                    <span>Attached Files ({drawings.length})</span>
                  </div>

                  {/* Drawings & Images Gallery Grid */}
                  {drawings.length === 0 ? (
                    <div className="py-12 border border-dashed border-white/10 bg-slate-950/20 text-center rounded-2xl text-slate-400 text-xs justify-center space-y-2 p-6">
                      <FileImage className="w-8 h-8 text-slate-600 mx-auto" />
                      <p className="text-sm font-semibold text-slate-300">
                        No drawings or image files uploaded yet.
                      </p>
                      <p className="text-slate-500 text-[11px]">
                        Use the dropzone above to attach PDF schematics or equipment photos.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {drawings.map((draw) => {
                        const isPdf = draw.fileType === 'application/pdf' || draw.name.toLowerCase().endsWith('.pdf');
                        return (
                          <div
                            key={draw.id}
                            className="bg-slate-950/80 border border-white/10 hover:border-blue-500/40 rounded-2xl overflow-hidden flex flex-col justify-between group transition-all shadow-lg hover:shadow-blue-950/20 text-left"
                          >
                            {/* Preview Header / Thumbnail */}
                            <div className="relative bg-slate-900 border-b border-white/5 h-44 overflow-hidden flex items-center justify-center group-hover:bg-slate-850 transition-colors">
                              {isPdf ? (
                                <div
                                  className="flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer w-full h-full"
                                  onClick={() => setPreviewDrawing(draw)}
                                >
                                  <div className="p-3 bg-rose-500/20 border border-rose-500/40 text-rose-400 rounded-2xl">
                                    <FileText className="w-8 h-8" />
                                  </div>
                                  <span className="text-xs font-bold text-slate-200 font-mono">PDF DOCUMENT</span>
                                  <span className="text-[10px] text-blue-400 font-mono flex items-center gap-1">
                                    <Maximize className="w-3 h-3" /> Click to View
                                  </span>
                                </div>
                              ) : (
                                <div className="w-full h-full relative cursor-pointer" onClick={() => setPreviewDrawing(draw)}>
                                  <img
                                    src={draw.dataUrl}
                                    alt={draw.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 text-white text-xs font-mono font-bold">
                                    <Maximize className="w-4 h-4 text-blue-400" /> Click to View
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Content & Action Buttons */}
                            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                              <div className="space-y-1">
                                <h4 className="text-xs font-bold text-white font-sans line-clamp-2" title={draw.name}>
                                  {draw.name}
                                </h4>
                                <span className="text-[10px] font-mono text-slate-500 block">
                                  Uploaded: {new Date(draw.uploadedAt).toLocaleDateString()}
                                </span>
                              </div>

                              <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setPreviewDrawing(draw)}
                                  className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer flex-1 justify-center"
                                >
                                  <Eye className="w-3.5 h-3.5" /> View
                                </button>

                                <a
                                  href={draw.dataUrl}
                                  download={draw.name}
                                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer flex-1 justify-center"
                                  title="Download File"
                                >
                                  <Download className="w-3.5 h-3.5" /> Download
                                </a>

                                {isEditor && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (confirm("Permanently delete this drawing file from asset database?")) {
                                        handleDeleteDrawing(draw.id);
                                      }
                                    }}
                                    className="p-1.5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 rounded-xl transition-colors cursor-pointer"
                                    title="Delete File"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* -------------------- 6. DRAWING DETAILED PREVIEW MODAL LIGHTBOX -------------------- */}
      {previewDrawing && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 z-50">
          <div className="bg-slate-950 border border-white/10 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col justify-between overflow-hidden shadow-2xl relative">
            <div className="p-4 border-b border-white/10 bg-slate-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg uppercase text-[10px] font-mono tracking-widest font-extrabold select-none">
                  {previewDrawing.category || 'Drawing Viewer'}
                </span>
                <h3 className="text-xs sm:text-sm font-bold text-white truncate max-w-xs sm:max-w-md">{previewDrawing.name}</h3>
              </div>
              
              <div className="flex gap-2">
                <a
                  href={previewDrawing.dataUrl}
                  download={previewDrawing.name}
                  className="p-1.5 px-3 bg-blue-600 hover:bg-blue-500 text-white font-mono text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Download File
                </a>
                <button
                  onClick={() => setPreviewDrawing(null)}
                  className="p-1.5 px-3 bg-white/5 hover:bg-white/15 border border-white/10 text-slate-350 text-[10px] font-mono rounded-lg transition-colors cursor-pointer"
                >
                  Close Viewer
                </button>
              </div>
            </div>

            {/* Rendering canvas viewer */}
            <div className="flex-1 bg-slate-900 flex items-center justify-center overflow-auto p-4 relative min-h-0">
              {previewDrawing.fileType === 'application/pdf' || previewDrawing.name.toLowerCase().endsWith('.pdf') ? (
                <iframe
                  src={previewDrawing.dataUrl}
                  className="w-full h-full rounded-lg bg-white border-0"
                  title="PDF drawing layout"
                />
              ) : (
                <img
                  src={previewDrawing.dataUrl}
                  alt={previewDrawing.name}
                  className="max-w-full max-h-full object-contain rounded-lg shadow-xl"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>

            {previewDrawing.description && (
              <div className="p-3 bg-slate-900/90 border-t border-white/10 text-xs text-slate-300 font-sans leading-relaxed">
                <strong className="text-blue-400 font-mono">Remarks / Details:</strong> {previewDrawing.description}
              </div>
            )}
          </div>
        </div>
      )}

      {/* -------------------- DYNAMIC MODALS AND SLIDEOVERS -------------------- */}
      {modalType && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="backdrop-blur-xl bg-slate-950/95 border border-white/15 rounded-2xl w-full max-w-lg p-6 relative animate-in fade-in zoom-in-95 duration-150 shadow-2xl">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider font-mono mb-4 pb-2.5 border-b border-white/10 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-blue-400" />
              {modalType === 'create_unit' && 'Add refinery Unit'}
              {modalType === 'edit_unit' && 'Edit refinery Unit'}
              {modalType === 'create_sub' && 'Add Grid Substation'}
              {modalType === 'edit_sub' && 'Edit Substation Configuration'}
              {modalType === 'create_panel' && 'Add Breaker Control Panel'}
              {modalType === 'edit_panel' && 'Edit Breaker Panel'}
              {modalType === 'create_feeder' && 'Add Feeder Protection Settings'}
              {modalType === 'edit_feeder' && 'Edit Feeder Protection Settings'}
            </h3>

            {/* 1. Unit Form */}
            {(modalType === 'create_unit' || modalType === 'edit_unit') && (
              <form onSubmit={handleUnitSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1.5">Plant Unit Name</label>
                  <input
                    type="text"
                    required
                    value={unitForm.name}
                    onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                    placeholder="e.g. MSQ-Unit III (Diesel Hydrotreater)"
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1.5">Overview description</label>
                  <textarea
                    value={unitForm.description}
                    onChange={(e) => setUnitForm({ ...unitForm, description: e.target.value })}
                    placeholder="Provide information regarding processing blocks, turbine generators, and utility stations..."
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white h-24 focus:outline-none focus:border-blue-500/50 leading-relaxed"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-slate-300 text-xs font-mono transition-colors">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 transition-all cursor-pointer">Save plant structure</button>
                </div>
              </form>
            )}

            {/* 2. Substation Form */}
            {(modalType === 'create_sub' || modalType === 'edit_sub') && (
              <form onSubmit={handleSubSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1.5">Grid Substation Identity / Name</label>
                  <input
                    type="text"
                    required
                    value={subForm.name}
                    onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
                    placeholder="e.g. Substation-22 (Power Grid Block)"
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1.5">Refining Yard Location Area <span className="text-slate-500 font-normal lowercase">(optional)</span></label>
                  <input
                    type="text"
                    value={subForm.location}
                    onChange={(e) => setSubForm({ ...subForm, location: e.target.value })}
                    placeholder="e.g. Zone-4 North Refinery Yard (Optional)"
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-slate-300 text-xs font-mono transition-colors">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 transition-all cursor-pointer">Save Substation</button>
                </div>
              </form>
            )}

            {/* 3. Panel Form */}
            {(modalType === 'create_panel' || modalType === 'edit_panel') && (
              <form onSubmit={handlePanelSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1.5">Cabinet Panel Identity / Name</label>
                  <input
                    type="text"
                    required
                    value={panelForm.name}
                    onChange={(e) => setPanelForm({ ...panelForm, name: e.target.value })}
                    placeholder="e.g. 11kV Switchgear Duplex Panel P3"
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1.5">Functional breaker layout description</label>
                  <textarea
                    value={panelForm.description}
                    onChange={(e) => setPanelForm({ ...panelForm, description: e.target.value })}
                    placeholder="Enter configuration settings of breaker coils, transformer taps, secondary protection alarms..."
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white h-24 focus:outline-none focus:border-blue-500/50 leading-relaxed"
                  />
                </div>

                <div className="bg-slate-900/50 p-4 border border-white/5 rounded-xl space-y-3">
                  <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-blue-400 block border-b border-white/5 pb-1">⚡ Panel Control Supply Specifications (Optional)</span>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[9px] uppercase tracking-wider font-mono text-slate-400 font-bold mb-1">Control Supply Type</label>
                      <select
                        value={panelForm.controlSupplyType}
                        onChange={(e) => setPanelForm({ 
                          ...panelForm, 
                          controlSupplyType: e.target.value as 'DC' | 'AC' | '',
                          diodeORingProvided: e.target.value === 'DC' ? panelForm.diodeORingProvided : false
                        })}
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                      >
                        <option value="">Select Supply Type (Not specified)</option>
                        <option value="DC">DC Supply (e.g., 220V DC Battery bank)</option>
                        <option value="AC">AC Supply (e.g., 230V AC UPS/Utility)</option>
                      </select>
                    </div>

                    <div className="flex flex-col justify-end gap-2.5 pb-1">
                      <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300 select-none">
                        <input
                          type="checkbox"
                          checked={panelForm.dualSourceProvided}
                          onChange={(e) => setPanelForm({ ...panelForm, dualSourceProvided: e.target.checked })}
                          className="rounded bg-slate-950 border-white/10 text-blue-600 focus:ring-0 w-4 h-4 cursor-pointer"
                        />
                        <span>Dual Source provided?</span>
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {panelForm.controlSupplyType === 'DC' && (
                      <div className="flex items-center gap-2 select-none animate-in fade-in duration-150">
                        <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                          <input
                            type="checkbox"
                            checked={panelForm.diodeORingProvided}
                            onChange={(e) => setPanelForm({ ...panelForm, diodeORingProvided: e.target.checked })}
                            className="rounded bg-slate-950 border-white/10 text-blue-600 focus:ring-0 w-4 h-4 cursor-pointer"
                          />
                          <span>Diode O-ring provided?</span>
                        </label>
                      </div>
                    )}

                    <div className="flex items-center gap-2 select-none">
                      <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                        <input
                          type="checkbox"
                          checked={panelForm.changeoverAvailable}
                          onChange={(e) => setPanelForm({ ...panelForm, changeoverAvailable: e.target.checked })}
                          className="rounded bg-slate-950 border-white/10 text-blue-600 focus:ring-0 w-4 h-4 cursor-pointer"
                        />
                        <span>Changeover available?</span>
                      </label>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-slate-300 text-xs font-mono transition-colors">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 transition-all cursor-pointer">Save Breaker Panel</button>
                </div>
              </form>
            )}

            {/* 4. Feeder Form */}
            {(modalType === 'create_feeder' || modalType === 'edit_feeder') && (
              <form onSubmit={handleFeederSubmit} className="space-y-4 font-sans max-h-[500px] overflow-y-auto pr-2">
                <div className="grid grid-cols-2 gap-4">
                  {feederForm.type !== 'ACDB' && feederForm.type !== 'DCDB' && feederForm.type !== 'UPS' ? (
                    <>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1">Feeder tag/No. (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.feederNo}
                          onChange={(e) => setFeederForm({ ...feederForm, feederNo: e.target.value })}
                          placeholder="e.g. F22-DHDS"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1">Feeder Name</label>
                        <input
                          type="text"
                          required
                          value={feederForm.name}
                          onChange={(e) => setFeederForm({ ...feederForm, name: e.target.value })}
                          placeholder="e.g. Recycle Hydrogen Compressor Motor"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="col-span-2">
                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1">Feeder Name</label>
                      <input
                        type="text"
                        required
                        value={feederForm.name}
                        onChange={(e) => setFeederForm({ ...feederForm, name: e.target.value })}
                        placeholder="e.g. Recycle Hydrogen Compressor Motor"
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1">Feeder Type</label>
                    <select
                      value={feederForm.type}
                      onChange={(e) => setFeederForm({ ...feederForm, type: e.target.value as FeederType })}
                      className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                    >
                      <option value="Incomer">Incomer</option>
                      <option value="Generator">Generator</option>
                      <option value="Buscoupler">Buscoupler</option>
                      <option value="Outgoing Feeder">Outgoing Feeder</option>
                      <option value="Motor Feeder">Motor Feeder</option>
                      <option value="Outgoing Transformer Feeder">Outgoing Transformer Feeder</option>
                      <option value="Bus PT">Bus PT</option>
                      <option value="Line PT">Line PT</option>
                      <option value="Battery charger">Battery charger</option>
                      <option value="UPS">UPS</option>
                      <option value="VFD Panel">VFD Panel</option>
                      <option value="Heater Panel">Heater Panel</option>
                      <option value="Excitation Panel">Excitation Panel</option>
                      <option value="ACDB">ACDB</option>
                      <option value="DCDB">DCDB</option>
                      <option value="MCC SFU Incomer">MCC SFU Incomer</option>
                      <option value="MCC Motor feeder">MCC Motor feeder</option>
                      <option value="MCC Outgoing feeder">MCC Outgoing feeder</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold mb-1">Voltage Level (Optional)</label>
                    <input
                      type="text"
                      value={feederForm.voltageLevel}
                      onChange={(e) => setFeederForm({ ...feederForm, voltageLevel: e.target.value })}
                      placeholder="e.g. 11 kV, 33 kV, 415 V"
                      className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                    />
                  </div>
                </div>

                {feederForm.type === 'ACDB' || feederForm.type === 'DCDB' ? (
                  <div className="backdrop-blur-sm bg-slate-900/40 p-4 border border-blue-500/20 rounded-xl space-y-4">
                    <p className="text-[10px] font-mono text-blue-300 flex items-center gap-1 font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" /> ACDB / DCDB Input Source (Optional)
                    </p>
                    {feederForm.type === 'ACDB' ? (
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Which UPS is feeding? (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.feedingUps}
                          onChange={(e) => setFeederForm({ ...feederForm, feedingUps: e.target.value })}
                          placeholder="e.g. UPS-1A, UPS-1B"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Which Battery Charger is feeding? (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.feedingBatteryCharger}
                          onChange={(e) => setFeederForm({ ...feederForm, feedingBatteryCharger: e.target.value })}
                          placeholder="e.g. BC-1, Charger-2A"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                        />
                      </div>
                    )}
                  </div>
                ) : feederForm.type === 'Incomer' ? (
                  <div className="backdrop-blur-sm bg-slate-900/40 p-4 border border-blue-500/20 rounded-xl space-y-4 text-left">
                    <p className="text-[10px] font-mono text-blue-300 flex items-center gap-1 font-bold uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" /> Line PT Configuration
                    </p>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">
                        Line PT available in the same feeder?
                      </label>
                      <select
                        value={feederForm.linePtAvailable}
                        onChange={(e) => setFeederForm({ ...feederForm, linePtAvailable: e.target.value as any })}
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                      >
                        <option value="">-- Select --</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>

                    {feederForm.linePtAvailable === 'Yes' && (
                      <div className="pt-3 border-t border-white/10 space-y-4 animate-in fade-in slide-in-from-top-1 duration-200">
                        <p className="text-[10px] font-mono text-sky-400 font-bold uppercase tracking-wider">
                          Line PT Specifications
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Primary Side */}
                          <div className="space-y-1">
                            <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                              Primary Side Protection Type
                            </label>
                            <select
                              value={feederForm.ptPrimaryType}
                              onChange={(e) => setFeederForm({ ...feederForm, ptPrimaryType: e.target.value as any })}
                              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            >
                              <option value="">-- Select --</option>
                              <option value="MCB">MCB</option>
                              <option value="Fuse">Fuse</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                              Primary PT MCB Rating (If MCB)
                            </label>
                            <input
                              type="text"
                              disabled={feederForm.ptPrimaryType !== 'MCB'}
                              value={feederForm.ptPrimaryMcbRating}
                              onChange={(e) => setFeederForm({ ...feederForm, ptPrimaryMcbRating: e.target.value })}
                              placeholder={feederForm.ptPrimaryType === 'MCB' ? "e.g. 2A, 4A, 6A" : "Disabled (Not MCB)"}
                              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono disabled:opacity-40 disabled:cursor-not-allowed"
                            />
                          </div>

                          {/* Secondary Side */}
                          <div className="space-y-1">
                            <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                              Secondary Side Protection Type
                            </label>
                            <select
                              value={feederForm.ptSecondaryType}
                              onChange={(e) => setFeederForm({ ...feederForm, ptSecondaryType: e.target.value as any })}
                              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            >
                              <option value="">-- Select --</option>
                              <option value="MCB">MCB</option>
                              <option value="Fuse">Fuse</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                              Secondary PT MCB Rating (If MCB)
                            </label>
                            <input
                              type="text"
                              disabled={feederForm.ptSecondaryType !== 'MCB'}
                              value={feederForm.ptSecondaryMcbRating}
                              onChange={(e) => setFeederForm({ ...feederForm, ptSecondaryMcbRating: e.target.value })}
                              placeholder={feederForm.ptSecondaryType === 'MCB' ? "e.g. 2A, 4A, 6A" : "Disabled (Not MCB)"}
                              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono disabled:opacity-40 disabled:cursor-not-allowed"
                            />
                          </div>

                          {/* PT MCB blocking */}
                          <div className="space-y-1">
                            <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                              PT MCB Blocking Available?
                            </label>
                            <select
                              value={feederForm.ptMcbBlockingAvailable}
                              onChange={(e) => setFeederForm({ ...feederForm, ptMcbBlockingAvailable: e.target.value as any })}
                              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            >
                              <option value="">-- Select --</option>
                              <option value="Yes">Yes</option>
                              <option value="No">No</option>
                            </select>
                          </div>

                          {/* PT Fuse Failure Relay */}
                          <div className="space-y-1">
                            <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                              PT Fuse Failure Relay Available?
                            </label>
                            <select
                              value={feederForm.ptFuseFailureRelayAvailable}
                              onChange={(e) => setFeederForm({ ...feederForm, ptFuseFailureRelayAvailable: e.target.value as any })}
                              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            >
                              <option value="">-- Select --</option>
                              <option value="Yes">Yes</option>
                              <option value="No">No</option>
                            </select>
                          </div>

                          {/* Overall PT MCB Rating */}
                          <div className="sm:col-span-2 space-y-1">
                            <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-400 font-bold">
                              Overall PT MCB Rating (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.ptMcbRating}
                              onChange={(e) => setFeederForm({ ...feederForm, ptMcbRating: e.target.value })}
                              placeholder="e.g. 2A overall MCB"
                              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : feederForm.type === 'Motor Feeder' ? (
                  <div className="backdrop-blur-sm bg-blue-900/10 p-4 border border-blue-500/20 rounded-xl space-y-4">
                    <p className="text-[10px] font-mono text-blue-300 flex items-center gap-1 font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" /> Motor Protection Parameters (Optional)
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1">Full Load Current (FLC) (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.flc}
                          onChange={(e) => setFeederForm({ ...feederForm, flc: e.target.value })}
                          placeholder="e.g. 140 Amps"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">kW Power Rating (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.kwRating}
                          onChange={(e) => setFeederForm({ ...feederForm, kwRating: e.target.value })}
                          placeholder="e.g. 1200 kW"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ) : feederForm.type === 'VFD Panel' ? (
                  <div className="backdrop-blur-sm bg-indigo-950/10 p-4 border border-indigo-500/20 rounded-xl space-y-2 text-left animate-in fade-in slide-in-from-bottom-2 duration-250">
                    <p className="text-[10px] font-mono text-indigo-300 flex items-center gap-1 font-bold uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> VFD Specifications Activated
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      All VFD-specific parameters (Make, kW rating, FLC, TB configurations, and bypass option) are configured dynamically below.
                    </p>
                  </div>
                ) : feederForm.type === 'Heater Panel' ? (
                  <div className="backdrop-blur-sm bg-pink-950/10 p-4 border border-pink-500/20 rounded-xl space-y-2 text-left animate-in fade-in slide-in-from-bottom-2 duration-250">
                    <p className="text-[10px] font-mono text-pink-300 flex items-center gap-1 font-bold uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-pink-400" /> Heater Panel Specifications Activated
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      Configure instrument 4-20mA, DCS start/stop, run feedback, manufacturer and KW details dynamically below.
                    </p>
                  </div>
                ) : feederForm.type === 'Excitation Panel' ? (
                  <div className="backdrop-blur-sm bg-amber-950/10 p-4 border border-amber-500/20 rounded-xl space-y-2 text-left animate-in fade-in slide-in-from-bottom-2 duration-250">
                    <p className="text-[10px] font-mono text-amber-300 flex items-center gap-1 font-bold uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Excitation Panel Specifications Activated
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      Configure exciter manufacturer, input supply phases, supply source details, input/output TBs, and rectifier failure relays below.
                    </p>
                  </div>
                ) : feederForm.type === 'Generator' ? (
                  <div className="backdrop-blur-sm bg-emerald-950/10 p-4 border border-emerald-500/20 rounded-xl space-y-4 text-left animate-in fade-in slide-in-from-bottom-2 duration-250">
                    <p className="text-[10px] font-mono text-emerald-300 flex items-center gap-1 font-bold uppercase tracking-wider">
                      <Zap className="w-3.5 h-3.5 text-emerald-400" /> Generator Technical Specifications
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Rating (MW / kW)</label>
                        <input
                          type="text"
                          value={feederForm.generatorMwRating}
                          onChange={(e) => setFeederForm({ ...feederForm, generatorMwRating: e.target.value })}
                          placeholder="e.g. 5 MW / 5000 kW"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Voltage Rating</label>
                        <input
                          type="text"
                          value={feederForm.generatorVoltageRating}
                          onChange={(e) => setFeederForm({ ...feederForm, generatorVoltageRating: e.target.value })}
                          placeholder="e.g. 11 kV, 6.6 kV"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">RPM (Speed)</label>
                        <input
                          type="text"
                          value={feederForm.generatorRpm}
                          onChange={(e) => setFeederForm({ ...feederForm, generatorRpm: e.target.value })}
                          placeholder="e.g. 1500 RPM / 3000 RPM"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Generator Make / Manufacturer</label>
                        <input
                          type="text"
                          value={feederForm.generatorMake}
                          onChange={(e) => setFeederForm({ ...feederForm, generatorMake: e.target.value })}
                          placeholder="e.g. BHEL, Stamford, Caterpillar"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                        />
                      </div>
                    </div>
                  </div>
                ) : (feederForm.type === 'Bus PT' || feederForm.type === 'Line PT') ? (
                  <div className="backdrop-blur-sm bg-slate-900/40 p-4 border border-blue-500/20 rounded-xl space-y-4">
                    <span className="text-[10px] font-mono text-blue-300 flex items-center gap-1 font-bold uppercase tracking-wider">
                      ⚡ PT Specifications
                    </span>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Primary Side */}
                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                          Primary Side Protection Type
                        </label>
                        <select
                          value={feederForm.ptPrimaryType}
                          onChange={(e) => setFeederForm({ ...feederForm, ptPrimaryType: e.target.value as any })}
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        >
                          <option value="">-- Select --</option>
                          <option value="MCB">MCB</option>
                          <option value="Fuse">Fuse</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                          Primary PT MCB Rating (If MCB)
                        </label>
                        <input
                          type="text"
                          disabled={feederForm.ptPrimaryType !== 'MCB'}
                          value={feederForm.ptPrimaryMcbRating}
                          onChange={(e) => setFeederForm({ ...feederForm, ptPrimaryMcbRating: e.target.value })}
                          placeholder={feederForm.ptPrimaryType === 'MCB' ? "e.g. 2A, 4A, 6A" : "Disabled (Not MCB)"}
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono disabled:opacity-40 disabled:cursor-not-allowed"
                        />
                      </div>

                      {/* Secondary Side */}
                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                          Secondary Side Protection Type
                        </label>
                        <select
                          value={feederForm.ptSecondaryType}
                          onChange={(e) => setFeederForm({ ...feederForm, ptSecondaryType: e.target.value as any })}
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        >
                          <option value="">-- Select --</option>
                          <option value="MCB">MCB</option>
                          <option value="Fuse">Fuse</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                          Secondary PT MCB Rating (If MCB)
                        </label>
                        <input
                          type="text"
                          disabled={feederForm.ptSecondaryType !== 'MCB'}
                          value={feederForm.ptSecondaryMcbRating}
                          onChange={(e) => setFeederForm({ ...feederForm, ptSecondaryMcbRating: e.target.value })}
                          placeholder={feederForm.ptSecondaryType === 'MCB' ? "e.g. 2A, 4A, 6A" : "Disabled (Not MCB)"}
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono disabled:opacity-40 disabled:cursor-not-allowed"
                        />
                      </div>

                      {/* PT MCB blocking is available or not */}
                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                          PT MCB Blocking Available?
                        </label>
                        <select
                          value={feederForm.ptMcbBlockingAvailable}
                          onChange={(e) => setFeederForm({ ...feederForm, ptMcbBlockingAvailable: e.target.value as any })}
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        >
                          <option value="">-- Select --</option>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>

                      {/* PT Fuse Failure Relay is available or not */}
                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 font-bold">
                          PT Fuse Failure Relay Available?
                        </label>
                        <select
                          value={feederForm.ptFuseFailureRelayAvailable}
                          onChange={(e) => setFeederForm({ ...feederForm, ptFuseFailureRelayAvailable: e.target.value as any })}
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        >
                          <option value="">-- Select --</option>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>

                      {/* Overall/Legacy PT MCB Rating if any */}
                      <div className="sm:col-span-2 space-y-1">
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-400 font-bold">
                          Overall PT MCB Rating (Optional)
                        </label>
                        <input
                          type="text"
                          value={feederForm.ptMcbRating}
                          onChange={(e) => setFeederForm({ ...feederForm, ptMcbRating: e.target.value })}
                          placeholder="e.g. 2A overall MCB"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ) : feederForm.type === 'UPS' ? (
                  <div className="backdrop-blur-sm bg-blue-950/10 p-4 border border-blue-500/20 rounded-xl space-y-4 text-left">
                    <p className="text-[10px] font-mono text-blue-300 flex items-center gap-1 font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" /> UPS System Specifications
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">KVA Rating (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.kvaRating}
                          onChange={(e) => setFeederForm({ ...feederForm, kvaRating: e.target.value })}
                          placeholder="e.g. 10 KVA, 20 KVA"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Manufacturer Detail (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.manufacturerDetail}
                          onChange={(e) => setFeederForm({ ...feederForm, manufacturerDetail: e.target.value })}
                          placeholder="e.g. APC, Emerson, Consul Neowatt"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Installed Year (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.installedYear}
                          onChange={(e) => setFeederForm({ ...feederForm, installedYear: e.target.value })}
                          placeholder="e.g. 2021, 2024"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ) : feederForm.type === 'Battery charger' ? (
                  <div className="backdrop-blur-sm bg-blue-950/10 p-4 border border-blue-500/20 rounded-xl space-y-4 text-left animate-in fade-in slide-in-from-bottom-2 duration-250">
                    <p className="text-[10px] font-mono text-blue-300 flex items-center gap-1 font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" /> Battery Charger Specifications
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Current Rating (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.currentRating}
                          onChange={(e) => setFeederForm({ ...feederForm, currentRating: e.target.value })}
                          placeholder="e.g. 100 Amps, 200 Amps"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Manufacturer Detail (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.manufacturerDetail}
                          onChange={(e) => setFeederForm({ ...feederForm, manufacturerDetail: e.target.value })}
                          placeholder="e.g. Statcon, Chhabi Electricals"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">Installed Year (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.installedYear}
                          onChange={(e) => setFeederForm({ ...feederForm, installedYear: e.target.value })}
                          placeholder="e.g. 2018"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ) : (feederForm.type === 'MCC SFU Incomer' || feederForm.type === 'MCC Motor feeder' || feederForm.type === 'MCC Outgoing feeder') ? (
                  <div className="backdrop-blur-sm bg-blue-950/10 p-4 border border-blue-500/20 rounded-xl space-y-2 text-left animate-in fade-in slide-in-from-bottom-2 duration-250">
                    <p className="text-[10px] font-mono text-blue-300 flex items-center gap-1 font-bold uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" /> MCC Feeder Specifications
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      All MCC-specific parameters (including <strong className="text-blue-400">SFU Rating</strong>, <strong className="text-blue-400">Fuse Rating</strong>, <strong className="text-blue-400">OLR Settings</strong>, <strong className="text-blue-400">ELR</strong>, <strong className="text-blue-400">Control Supply</strong> source, and control terminal block details) are configured securely under the dedicated <strong className="text-emerald-400">Protection & CT Settings</strong> tab once you have saved the basic feeder information.
                    </p>
                  </div>
                ) : (feederForm.type !== 'Battery charger' && feederForm.type !== 'MCC SFU Incomer' && feederForm.type !== 'MCC Motor feeder' && feederForm.type !== 'MCC Outgoing feeder') ? (
                  <div className="backdrop-blur-sm bg-slate-900/40 p-4 border border-emerald-500/20 rounded-xl font-sans space-y-4">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-300 mb-1 font-bold">
                        Continuous Current Rating (Amperes) (Optional)
                      </label>
                      <input
                        type="text"
                        value={feederForm.currentRating}
                        onChange={(e) => setFeederForm({ ...feederForm, currentRating: e.target.value })}
                        placeholder="e.g. 1250 Amps, 2000 Amps"
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                      />
                    </div>

                    {feederForm.type === 'Buscoupler' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/5 animate-in fade-in duration-150 text-left">
                        <div className="space-y-1">
                          <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-350 font-bold">
                            ACO Healthy Indication Provided?
                          </label>
                          <select
                            value={feederForm.acoHealthyIndication}
                            onChange={(e) => setFeederForm({ ...feederForm, acoHealthyIndication: e.target.value as any })}
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                          >
                            <option value="">-- Select --</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-350 font-bold">
                            Auto/Manual/Independent Switch Available?
                          </label>
                          <select
                            value={feederForm.busCouplerSwitchAvailable}
                            onChange={(e) => setFeederForm({ ...feederForm, busCouplerSwitchAvailable: e.target.value as any })}
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                          >
                            <option value="">-- Select --</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}


                {/* Control Terminal Blocks (TB) Info */}
                {feederForm.type !== 'ACDB' && feederForm.type !== 'DCDB' && feederForm.type !== 'UPS' && feederForm.type !== 'Battery charger' && feederForm.type !== 'MCC SFU Incomer' && feederForm.type !== 'MCC Motor feeder' && feederForm.type !== 'MCC Outgoing feeder' && feederForm.type !== 'Generator' && feederForm.type !== 'Bus PT' && feederForm.type !== 'Line PT' && (
                  <div className="space-y-3 bg-slate-900/30 p-4 border border-white/5 rounded-xl text-left font-sans">
                    <p className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">
                      Control Station TB (Terminal Block) Allocations
                    </p>
                    
                    {/* Incomer / Outgoing Feeder / Bus Coupler field */}
                    {(feederForm.type === 'Incomer' || feederForm.type === 'Buscoupler' || feederForm.type === 'Outgoing Feeder' || feederForm.type === 'Outgoing Transformer Feeder') ? (
                      <div className="space-y-3">
                        <div className="bg-emerald-500/5 border border-emerald-500/20 p-3 rounded-xl space-y-1">
                          <label className="block text-[10px] font-mono text-emerald-400 font-bold uppercase">
                            Remote Close/Stop - TB No.
                          </label>
                          <input
                            type="text"
                            value={feederForm.remoteCloseStopTb}
                            onChange={(e) => setFeederForm({ ...feederForm, remoteCloseStopTb: e.target.value })}
                            placeholder="e.g. TB1-14, TB1-15 (X1)"
                            className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                          />
                        </div>

                        {(feederForm.type === 'Outgoing Transformer Feeder' || feederForm.type === 'Incomer') && (
                          <div className="bg-cyan-500/10 border border-cyan-500/30 p-3 rounded-xl space-y-1.5">
                            <label className="block text-[10px] font-mono text-cyan-400 font-bold uppercase tracking-wider flex items-center justify-between">
                              <span>Marshalling Box Available?</span>
                              {feederForm.marshallingBoxAvailable === 'Yes' && (
                                <span className="text-[9px] text-emerald-400 font-bold font-mono">"Marshalling box detail" page enabled</span>
                              )}
                            </label>
                            <select
                              value={feederForm.marshallingBoxAvailable}
                              onChange={(e) => setFeederForm({ ...feederForm, marshallingBoxAvailable: e.target.value as any })}
                              className="w-full bg-slate-950 border border-cyan-500/40 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-sans cursor-pointer font-bold"
                            >
                              <option value="">-- Select Availability --</option>
                              <option value="Yes">Yes (Marshalling Box Available)</option>
                              <option value="No">No (Not Available)</option>
                            </select>
                          </div>
                        )}
                      </div>
                    ) : null}

                  {/* Motor Feeder fields */}
                  {feederForm.type === 'Motor Feeder' ? (
                    <div className="space-y-4">
                      {/* LCS Section */}
                      <div className="bg-blue-500/5 border border-blue-500/20 p-3 rounded-xl space-y-3">
                        <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-wider block border-b border-blue-500/10 pb-1">
                          Local Control Station (LCS) Connections
                        </span>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              LCS Start TB No.
                            </label>
                            <input
                              type="text"
                              value={feederForm.lcsStartTb}
                              onChange={(e) => setFeederForm({ ...feederForm, lcsStartTb: e.target.value })}
                              placeholder="e.g. TB-LCS:1"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              LCS Stop TB No.
                            </label>
                            <input
                              type="text"
                              value={feederForm.lcsStopTb}
                              onChange={(e) => setFeederForm({ ...feederForm, lcsStopTb: e.target.value })}
                              placeholder="e.g. TB-LCS:2"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      {/* DCS Section */}
                      <div className="bg-amber-500/5 border border-amber-500/20 p-3 rounded-xl space-y-3">
                        <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block border-b border-amber-500/10 pb-1">
                          Distributed Control System (DCS) Connections
                        </span>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              DCS Start TB No.
                            </label>
                            <input
                              type="text"
                              value={feederForm.dcsStartTb}
                              onChange={(e) => setFeederForm({ ...feederForm, dcsStartTb: e.target.value })}
                              placeholder="e.g. TB-DCS:1"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              DCS Stop TB No.
                            </label>
                            <input
                              type="text"
                              value={feederForm.dcsStopTb}
                              onChange={(e) => setFeederForm({ ...feederForm, dcsStopTb: e.target.value })}
                              placeholder="e.g. TB-DCS:2"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              Run Feedback to DCS TB No.
                            </label>
                            <input
                              type="text"
                              value={feederForm.runFeedbackDcsTb}
                              onChange={(e) => setFeederForm({ ...feederForm, runFeedbackDcsTb: e.target.value })}
                              placeholder="e.g. TB-DCS:3"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              Trip Feedback to DCS TB No.
                            </label>
                            <input
                              type="text"
                              value={feederForm.tripFeedbackDcsTb}
                              onChange={(e) => setFeederForm({ ...feederForm, tripFeedbackDcsTb: e.target.value })}
                              placeholder="e.g. TB-DCS:4"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Instrumentation / Ammeter Section */}
                      <div className="bg-purple-500/5 border border-purple-500/20 p-3 rounded-xl space-y-1">
                        <label className="block text-[10px] font-mono text-purple-400 font-bold uppercase tracking-wider">
                          Field Ammeter TB No.
                        </label>
                        <input
                          type="text"
                          value={feederForm.fieldAmmeterTb}
                          onChange={(e) => setFeederForm({ ...feederForm, fieldAmmeterTb: e.target.value })}
                          placeholder="e.g. TB-AM:1"
                          className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500/50 font-mono"
                        />
                      </div>

                      {/* Process Trip Interlock Section */}
                      <div className="bg-orange-500/5 border border-orange-500/20 p-3 rounded-xl space-y-3">
                        <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block border-b border-orange-500/10 pb-1">
                          Process Trip Interlock
                        </span>
                        <div className="space-y-3">
                          <div>
                            <label className="block text-[10px] font-mono text-slate-300 font-bold uppercase mb-1">
                              Is Process Trip Available?
                            </label>
                            <select
                              value={feederForm.processTripAvailable}
                              onChange={(e) => setFeederForm({ ...feederForm, processTripAvailable: e.target.value as any })}
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                            >
                              <option value="">-- Select Availability --</option>
                              <option value="Yes">Yes (Available)</option>
                              <option value="No">No (Not Available)</option>
                            </select>
                          </div>

                          {feederForm.processTripAvailable === 'Yes' && (
                            <div className="space-y-1 animate-in slide-in-from-top-1 duration-100">
                              <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                                Terminal Block (TB) Detail / TB No.
                              </label>
                              <input
                                type="text"
                                value={feederForm.processTripTbDetail}
                                onChange={(e) => setFeederForm({ ...feederForm, processTripTbDetail: e.target.value })}
                                placeholder="e.g. TB2:15-16"
                                className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* VFD Panel fields */}
                  {feederForm.type === 'VFD Panel' ? (
                    <div className="space-y-4">
                      {/* Technical Details Section */}
                      <div className="bg-indigo-500/5 border border-indigo-500/20 p-3 rounded-xl space-y-3">
                        <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-wider block border-b border-indigo-500/10 pb-1">
                          VFD Specifications & Ratings (Optional)
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-indigo-300 font-semibold">
                              VFD Make (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.vfdMake}
                              onChange={(e) => setFeederForm({ ...feederForm, vfdMake: e.target.value })}
                              placeholder="e.g. ABB, Siemens"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-indigo-300 font-semibold">
                              kW Power Rating (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.kwRating}
                              onChange={(e) => setFeederForm({ ...feederForm, kwRating: e.target.value })}
                              placeholder="e.g. 90 kW"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-indigo-300 font-semibold">
                              Full Load Current (FLC) (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.flc}
                              onChange={(e) => setFeederForm({ ...feederForm, flc: e.target.value })}
                              placeholder="e.g. 170 A"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500/50 font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Control Terminal Blocks Section */}
                      <div className="bg-blue-500/5 border border-blue-500/20 p-3 rounded-xl space-y-3">
                        <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-wider block border-b border-blue-500/10 pb-1">
                          Control Terminal Block (TB) Connections (Optional)
                        </span>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              Run Feedback TB No. (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.runFeedbackDcsTb}
                              onChange={(e) => setFeederForm({ ...feederForm, runFeedbackDcsTb: e.target.value })}
                              placeholder="e.g. TB-VFD:3"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              Instrument 4-20 mA Ref TB (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.vfdInstrumentReferenceTb}
                              onChange={(e) => setFeederForm({ ...feederForm, vfdInstrumentReferenceTb: e.target.value })}
                              placeholder="e.g. TB-VFD:6"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              LCS Start TB No. (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.lcsStartTb}
                              onChange={(e) => setFeederForm({ ...feederForm, lcsStartTb: e.target.value })}
                              placeholder="e.g. TB-VFD:1"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              LCS Stop TB No. (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.lcsStopTb}
                              onChange={(e) => setFeederForm({ ...feederForm, lcsStopTb: e.target.value })}
                              placeholder="e.g. TB-VFD:2"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              DCS Start TB No. (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.dcsStartTb}
                              onChange={(e) => setFeederForm({ ...feederForm, dcsStartTb: e.target.value })}
                              placeholder="e.g. TB-VFD:4"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              DCS Stop TB No. (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.dcsStopTb}
                              onChange={(e) => setFeederForm({ ...feederForm, dcsStopTb: e.target.value })}
                              placeholder="e.g. TB-VFD:5"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Bypass Section */}
                      <div className="bg-amber-500/5 border border-amber-500/20 p-3 rounded-xl space-y-3">
                        <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block border-b border-amber-500/10 pb-1">
                          VFD Bypass Configuration (Optional)
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              Bypass Available? (Optional)
                            </label>
                            <select
                              value={feederForm.vfdBypassAvailable}
                              onChange={(e) => setFeederForm({ ...feederForm, vfdBypassAvailable: e.target.value as any })}
                              className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-amber-500/50 font-mono"
                            >
                              <option value="">-- Select option --</option>
                              <option value="Yes">Yes</option>
                              <option value="No">No</option>
                            </select>
                          </div>
                          {feederForm.vfdBypassAvailable === 'Yes' && (
                            <div className="space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                              <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                                Bypass Type (Optional)
                              </label>
                              <select
                                value={feederForm.vfdBypassType}
                                onChange={(e) => setFeederForm({ ...feederForm, vfdBypassType: e.target.value as any })}
                                className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-amber-500/50 font-mono"
                              >
                                <option value="">-- Select type --</option>
                                <option value="DOL">DOL</option>
                                <option value="Breaker">Breaker</option>
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {feederForm.type === 'Heater Panel' ? (
                    <div className="space-y-4">
                      {/* Manufacturer & KW Detail Section */}
                      <div className="bg-pink-500/5 border border-pink-500/20 p-3 rounded-xl space-y-3 text-left">
                        <span className="text-[10px] font-mono font-bold text-pink-400 uppercase tracking-wider block border-b border-pink-500/10 pb-1">
                          Heater Details & Ratings
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-pink-300 font-semibold">
                              Manufacturer
                            </label>
                            <input
                              type="text"
                              required
                              value={feederForm.heaterManufacturer}
                              onChange={(e) => setFeederForm({ ...feederForm, heaterManufacturer: e.target.value })}
                              placeholder="e.g. Vulcanic, Watlow"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-pink-500/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-pink-300 font-semibold">
                              KW Detail (Rating) (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.heaterKwRating}
                              onChange={(e) => setFeederForm({ ...feederForm, heaterKwRating: e.target.value })}
                              placeholder="e.g. 150 kW, 300 kW"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-pink-500/50 font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Control Circuit TB Connections Section */}
                      <div className="bg-blue-500/5 border border-blue-500/20 p-3 rounded-xl space-y-3 text-left">
                        <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-wider block border-b border-blue-500/10 pb-1">
                          Heater Control TB Connections
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              Instrument 4-20mA Reference TB No. (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.heaterInstrumentTb}
                              onChange={(e) => setFeederForm({ ...feederForm, heaterInstrumentTb: e.target.value })}
                              placeholder="e.g. TB3-11"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                              Run Feedback TB No. (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.heaterRunFeedbackTb}
                              onChange={(e) => setFeederForm({ ...feederForm, heaterRunFeedbackTb: e.target.value })}
                              placeholder="e.g. TB3-14"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              DCS Start TB No. (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.heaterDcsStartTb}
                              onChange={(e) => setFeederForm({ ...feederForm, heaterDcsStartTb: e.target.value })}
                              placeholder="e.g. TB3-12"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              DCS Stop TB No. (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.heaterDcsStopTb}
                              onChange={(e) => setFeederForm({ ...feederForm, heaterDcsStopTb: e.target.value })}
                              placeholder="e.g. TB3-13"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {feederForm.type === 'Excitation Panel' ? (
                    <div className="space-y-4">
                      {/* Manufacturer, supply details, failure relay */}
                      <div className="bg-amber-500/5 border border-amber-500/20 p-3 rounded-xl space-y-3 text-left">
                        <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block border-b border-amber-500/10 pb-1">
                          Excitation System Specifications
                        </span>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              Manufacturer (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.excitationManufacturer}
                              onChange={(e) => setFeederForm({ ...feederForm, excitationManufacturer: e.target.value })}
                              placeholder="e.g. Basler, ABB, Siemens"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              Exciter Input Supply (Optional)
                            </label>
                            <select
                              value={feederForm.excitationInputPhase}
                              onChange={(e) => setFeederForm({ ...feederForm, excitationInputPhase: e.target.value as any })}
                              className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-amber-500/50 font-mono"
                            >
                              <option value="">-- Select --</option>
                              <option value="single phase supply">Single Phase Supply</option>
                              <option value="3 phase supply">3 Phase Supply</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-amber-300 font-semibold">
                              Diode Rectifier Failure Relay? (Optional)
                            </label>
                            <select
                              value={feederForm.excitationDiodeFailureRelay}
                              onChange={(e) => setFeederForm({ ...feederForm, excitationDiodeFailureRelay: e.target.value as any })}
                              className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-amber-500/50 font-mono"
                            >
                              <option value="">-- Select --</option>
                              <option value="Yes">Yes</option>
                              <option value="No">No</option>
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[10px] font-mono text-amber-300 font-bold uppercase">
                            Exciter Input Supply Source (Optional)
                          </label>
                          <select
                            value={feederForm.excitationInputSource}
                            onChange={(e) => setFeederForm({ ...feederForm, excitationInputSource: e.target.value as any })}
                            className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-amber-500/50 font-mono"
                          >
                            <option value="">-- Select Supply Source --</option>
                            <option value="PMG">PMG</option>
                            <option value="MCC feeder">MCC feeder</option>
                            <option value="UPS feeder">UPS feeder</option>
                          </select>
                        </div>
                      </div>

                      {/* Conditional MCC Feeder Details */}
                      {feederForm.excitationInputSource === 'MCC feeder' && (
                        <div className="bg-blue-500/5 border border-blue-500/20 p-3 rounded-xl space-y-3 text-left animate-in fade-in duration-200">
                          <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-wider block border-b border-blue-500/10 pb-1">
                            MCC Feeder Connection Details
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                                Changeover Available? (Optional)
                              </label>
                              <select
                                value={feederForm.excitationMccChangeover}
                                onChange={(e) => setFeederForm({ ...feederForm, excitationMccChangeover: e.target.value as any })}
                                className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500/50 font-mono"
                              >
                                <option value="">-- Select --</option>
                                <option value="Yes">Yes</option>
                                <option value="No">No</option>
                              </select>
                            </div>

                            {feederForm.excitationMccChangeover === 'Yes' && (
                              <>
                                <div className="space-y-1 animate-in fade-in duration-150">
                                  <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                                    Feeder Detail Source-1 (Optional)
                                  </label>
                                  <input
                                    type="text"
                                    value={feederForm.excitationMccSource1}
                                    onChange={(e) => setFeederForm({ ...feederForm, excitationMccSource1: e.target.value })}
                                    placeholder="e.g. MCC-1 Feeder 4B"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                  />
                                </div>
                                <div className="space-y-1 animate-in fade-in duration-150">
                                  <label className="block text-[10px] font-mono text-blue-300 font-semibold">
                                    Feeder Detail Source-2 (Optional)
                                  </label>
                                  <input
                                    type="text"
                                    value={feederForm.excitationMccSource2}
                                    onChange={(e) => setFeederForm({ ...feederForm, excitationMccSource2: e.target.value })}
                                    placeholder="e.g. MCC-2 Feeder 2C"
                                    className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                                  />
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Conditional UPS Feeder Details */}
                      {feederForm.excitationInputSource === 'UPS feeder' && (
                        <div className="bg-indigo-500/5 border border-indigo-500/20 p-3 rounded-xl space-y-3 text-left animate-in fade-in duration-200">
                          <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-wider block border-b border-indigo-500/10 pb-1">
                            UPS Feeder Connection Details
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="block text-[10px] font-mono text-indigo-300 font-semibold">
                                UPS Detail (Optional)
                              </label>
                              <input
                                type="text"
                                value={feederForm.excitationUpsDetail}
                                onChange={(e) => setFeederForm({ ...feederForm, excitationUpsDetail: e.target.value })}
                                placeholder="e.g. UPS-1A (10 KVA)"
                                className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500/50"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block text-[10px] font-mono text-indigo-300 font-semibold">
                                ACDB Feeder Detail (Optional)
                              </label>
                              <input
                                type="text"
                                value={feederForm.excitationAcdbFeederDetail}
                                onChange={(e) => setFeederForm({ ...feederForm, excitationAcdbFeederDetail: e.target.value })}
                                placeholder="e.g. ACDB-1 Switched Outgoing 6"
                                className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500/50 font-mono"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TB Connection Details */}
                      <div className="bg-emerald-500/5 border border-emerald-500/20 p-3 rounded-xl space-y-3 text-left">
                        <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider block border-b border-emerald-500/10 pb-1">
                          Exciter Terminal Block (TB) Details
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-emerald-300 font-semibold">
                              Input TB Detail (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.excitationInputTb}
                              onChange={(e) => setFeederForm({ ...feederForm, excitationInputTb: e.target.value })}
                              placeholder="e.g. TB-EXC-IN:1-4"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-mono text-emerald-300 font-semibold">
                              Output TB Detail (Optional)
                            </label>
                            <input
                              type="text"
                              value={feederForm.excitationOutputTb}
                              onChange={(e) => setFeederForm({ ...feederForm, excitationOutputTb: e.target.value })}
                              placeholder="e.g. TB-EXC-OUT:1-2"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* For all other feeder types, keep them optional and flexible */}
                  {!(feederForm.type === 'Incomer' || feederForm.type === 'Buscoupler' || feederForm.type === 'Outgoing Feeder' || feederForm.type === 'Outgoing Transformer Feeder' || feederForm.type === 'Motor Feeder' || feederForm.type === 'VFD Panel' || feederForm.type === 'Heater Panel' || feederForm.type === 'Excitation Panel' || feederForm.type === 'Generator' || feederForm.type === 'Bus PT' || feederForm.type === 'Line PT') && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[9px] uppercase font-mono text-slate-400 font-bold mb-1">Remote Close/Stop TB No. (Optional)</label>
                        <input
                          type="text"
                          value={feederForm.remoteCloseStopTb}
                          onChange={(e) => setFeederForm({ ...feederForm, remoteCloseStopTb: e.target.value })}
                          placeholder="e.g. TB1-14, TB1-15"
                          className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-blue-300 font-bold mb-1">LCS Start TB No. (Optional)</label>
                          <input
                            type="text"
                            value={feederForm.lcsStartTb}
                            onChange={(e) => setFeederForm({ ...feederForm, lcsStartTb: e.target.value })}
                            placeholder="e.g. TB-LCS:1"
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-blue-300 font-bold mb-1">LCS Stop TB No. (Optional)</label>
                          <input
                            type="text"
                            value={feederForm.lcsStopTb}
                            onChange={(e) => setFeederForm({ ...feederForm, lcsStopTb: e.target.value })}
                            placeholder="e.g. TB-LCS:2"
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-amber-300 font-bold mb-1">DCS Start TB No. (Optional)</label>
                          <input
                            type="text"
                            value={feederForm.dcsStartTb}
                            onChange={(e) => setFeederForm({ ...feederForm, dcsStartTb: e.target.value })}
                            placeholder="e.g. TB-DCS:1"
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-amber-300 font-bold mb-1">DCS Stop TB No. (Optional)</label>
                          <input
                            type="text"
                            value={feederForm.dcsStopTb}
                            onChange={(e) => setFeederForm({ ...feederForm, dcsStopTb: e.target.value })}
                            placeholder="e.g. TB-DCS:2"
                            className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                )}


                <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-slate-300 text-xs font-mono transition-colors">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 transition-all cursor-pointer">Save Feeder</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* CUSTOM STATEFUL CONFIRMATION MODAL */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="backdrop-blur-xl bg-slate-900/95 border border-red-500/30 rounded-2xl w-full max-w-md p-6 relative animate-in fade-in zoom-in-95 duration-150 shadow-2xl">
            <h3 className="text-sm font-extrabold text-red-500 uppercase tracking-widest font-mono mb-3 flex items-center gap-2">
              ⚠️ {confirmModal.title}
            </h3>
            <p className="text-slate-200 text-xs font-sans leading-relaxed mb-6">
              {confirmModal.message}
            </p>
            <div className="flex justify-end gap-3 font-mono">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-slate-300 text-xs tracking-wider transition-colors cursor-pointer border border-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm();
                }}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white rounded-xl text-xs font-bold tracking-wider transition-colors cursor-pointer shadow-lg shadow-red-900/30"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EQUIPMENT COMPLIANCE QR CODE ZOOM & EXPORT MODAL */}
      {qrZoomUrl && activeFeeder && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="backdrop-blur-2xl bg-slate-900/95 border border-white/10 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative animate-in zoom-in-95 duration-150 flex flex-col">
            
            {/* Header */}
            <div className="px-6 py-4 bg-white/5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-orange-400 fill-orange-400/10 animate-pulse" />
                <span className="text-sm font-bold tracking-wider text-white font-mono uppercase">Compliance QR Code Tag</span>
              </div>
              <button
                onClick={() => {
                  setQrZoomUrl(null);
                  setCopiedLink(false);
                }}
                className="text-slate-400 hover:text-white text-sm font-mono p-1 rounded-lg hover:bg-white/5 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="p-6 flex flex-col items-center text-center space-y-6 overflow-y-auto max-h-[75vh]">
              <div className="space-y-1">
                <h4 className="text-white font-bold text-lg font-mono">[{activeFeeder.feederNo}] {activeFeeder.name}</h4>
                <p className="text-xs text-slate-400 font-mono">
                  Unit: <b className="text-slate-200">{activeUnit?.name}</b> • Substation: <b className="text-slate-200">{activeSubstation?.name}</b>
                </p>
                <p className="text-[10px] text-slate-400 font-mono">
                  Panel Container: <b className="text-slate-200">{activePanel?.name}</b>
                </p>
              </div>

              {/* QR Code Container with digital visual board */}
              <div className="relative group p-1 bg-gradient-to-tr from-orange-500 via-yellow-500 to-blue-500 rounded-3xl shrink-0 shadow-xl shadow-orange-500/10">
                <div className="p-2 bg-slate-950 rounded-[22px] flex items-center justify-center">
                  <FeederQRCode 
                    text={qrZoomUrl || feederUrl} 
                    size={220} 
                    onCanvasGenerated={(canvas) => {
                      printQrCanvasRef.current = canvas;
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="px-6 py-4 bg-slate-950 border-t border-white/10 flex flex-col sm:flex-row gap-2 font-mono justify-end">
              <button
                type="button"
                onClick={handleDownloadQR}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 justify-center cursor-pointer border border-white/10 hover:border-emerald-500/30 transition-all"
              >
                <Download className="w-4 h-4 text-emerald-400" /> Download PNG Tag
              </button>
            </div>

          </div>
        </div>
      )}

      {/* INDUSTRIAL SYSTEM COMPLIANCE PRINTABLE NAMEPLATE BLOCK (HIDDEN ON SCREEN, SHOWS IN PRINT PREVIEW SHEET) */}
      {printTargetFeeder && (
        <div className="hidden print:block fixed inset-0 bg-white text-black z-[99999] p-8 font-sans">
          <div className="border-[6px] border-double border-black p-8 rounded-3xl max-w-xl mx-auto text-center space-y-6">
            <div className="border-b-2 border-black pb-4">
              <h1 className="text-2xl font-black uppercase tracking-wider">IOCL - INDIVIDUAL ASSET IDENTIFICATION</h1>
              <p className="text-sm font-mono font-bold mt-1 tracking-widest text-slate-800">MOBILE PROTECTION COMPLIANCE TAG</p>
            </div>
            
            <div className="flex justify-center items-center py-6 bg-white shrink-0">
              {/* Printable high contrast black QR Code */}
              <FeederQRCode text={feederUrl} size={240} />
            </div>

            <div className="border-t-2 border-dashed border-slate-400 pb-2 pt-4 space-y-2 text-left font-mono">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div><span className="font-extrabold uppercase">UNIT LOCATION:</span> {printTargetFeeder.unit.name}</div>
                <div><span className="font-extrabold uppercase font-mono">GRID SUBSTATION:</span> {printTargetFeeder.substation.name}</div>
                <div className="col-span-2"><span className="font-extrabold uppercase">SWITCHGEAR PANEL:</span> {printTargetFeeder.panel.name}</div>
                <div><span className="font-extrabold uppercase">FEEDER NO:</span> {printTargetFeeder.feeder.feederNo}</div>
                <div><span className="font-bold uppercase">SYSTEM VOLTAGE:</span> {printTargetFeeder.feeder.voltageLevel}</div>
                <div className="col-span-2"><span className="font-extrabold uppercase">ASSET COMPARTMENT:</span> {printTargetFeeder.feeder.name}</div>
              </div>
            </div>

            <div className="border-t-2 border-black pt-4 text-[9px] uppercase tracking-wider font-extrabold text-center leading-relaxed">
              OPERATIONAL DIRECTIVE: SCAN THIS DIGITAL NAMEPLATE USING SYSTEM FIELD TERMINAL OR CELLULAR DEVICE CAMERA. LOADS INSTANT COMPLIANCE OVERVIEW, PROTECTION RATINGS, CT/PT SETTINGS, ACTIVE DRAWINGS, AND AUDIT FILE NOTES.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
