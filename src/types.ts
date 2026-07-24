export type FeederType =
  | 'Incomer'
  | 'Buscoupler'
  | 'Outgoing Feeder'
  | 'Motor Feeder'
  | 'Outgoing Transformer Feeder'
  | 'Generator'
  | 'Bus PT'
  | 'Line PT'
  | 'Battery charger'
  | 'UPS'
  | 'VFD Panel'
  | 'Heater Panel'
  | 'Excitation Panel'
  | 'ACDB'
  | 'DCDB'
  | 'MCC SFU Incomer'
  | 'MCC Motor feeder'
  | 'MCC Outgoing feeder';

export interface Relay {
  id: string;
  name: string;             // e.g. "Overcurrent Relay", "Earth Fault Relay"
  makeModel: string;        // Compatibility for old relays (e.g. "ABB REF615")
  settings: string;         // Compatibility for old settings string
  model?: string;           // Relay Model
  manufacturer?: string;    // Relay Manufacturer
  protectionSettings?: FeederProtection; // Advanced settings belonging specifically to this relay
}

export interface StageProtection {
  pickupCurrentAmps?: string;
  curveType?: string;       // e.g. "DT", "SI (Standard Inverse)", "VI (Very Inverse)", "EI (Extremely Inverse)", "LTI (Long Time Inverse)"
  tms?: string;             // Time Multiplier Setting, optional if DT
  timeDelay?: string;       // Time Delay in seconds
}

export interface FeederProtection {
  ctRatio?: string;
  phaseCtRatio?: string;
  earthCtRatio?: string;
  ptRatio?: string;
  cbctAvailable?: boolean;  // whether DBCT is available
  cbctCtRatio?: string;     // if available, CT ratio
  cbctSetting?: string;     // if available, setting
  cbctTimeDelay?: string;   // if available, time delay

  // 1. Overcurrent and Earth Fault Stage Protection (specifically for Incomers or generic)
  overcurrentStage1?: StageProtection;
  overcurrentStage2?: StageProtection;
  earthFaultStage1?: StageProtection;
  earthFaultStage2?: StageProtection;

  // 2. Undervoltage Protection
  undervoltagePickup?: string;
  undervoltageTimeDelay?: string;
  undervoltagePtMcbBlocking?: 'Yes' | 'No' | '';

  // 3. Inter-trip & Process Trip Option
  intertripType?: 'hard' | 'soft' | '';
  intertripTbDetail?: string;
  intertripRelayName?: string;
  processTripAvailable?: 'Yes' | 'No' | '';
  processTripType?: 'hard' | 'soft' | '';
  processTripTbDetail?: string;
  processTripRelayName?: string;

  // 4. Digital I/O and LED Configs
  digitalInputs?: { id: string; channel: string; label: string; activeState?: string; tbNo?: string }[];
  digitalOutputs?: { id: string; channel: string; label: string; relayType?: string; tbNo?: string }[];
  ledDetails?: { id: string; ledNo: string; label: string; color?: string; resetType?: string }[];

  // 5. Motor protection parameters
  thermalPickup?: string;
  thermalTimeConstant?: string;
  thermalTimeDelay?: string;
  
  negativeSequencePickup?: string;
  negativeSequenceTimeDelay?: string;
  
  stallPickup?: string;
  stallTimeDelay?: string;
  
  lockedRotorPickup?: string;
  lockedRotorTimeDelay?: string;
  stabilizingResistanceAvailable?: boolean;
  stabilizingResistanceUsedFor?: string;
  stabilizingResistanceRating?: string;
}

export interface FeederDrawing {
  id: string;
  name: string;
  fileType: string;  // e.g. "application/pdf" or "image/png"
  dataUrl: string;   // Base64 presentation of the uploaded file
  uploadedAt: string;
  category?: string;
  description?: string;
}

export interface EngineeringNote {
  id: string;
  title?: string;
  text: string;
  date: string;
  category?: string;
  author?: string;
}

export interface FeederFuse {
  id: string;
  detail: string;      // e.g. "DC Control Supply", "PT Secondary Sensing", "Space Heater" (or outgoing circuit name)
  rating: string;      // e.g. "2A", "6A HRC", "10A" (or fuse rating)
  useOfFuse: string;   // e.g. "Protection circuit & trip coil" (or use / connected load)
  sfuMccbMcbRating?: string; // SFU/MCCB/MCB Rating (for ACDB/DCDB only)
  feedingSource?: string;    // Which UPS/Battery charger is feeding? (for ACDB/DCDB only)
}

export interface AutoChangeoverCheckItem {
  id: string;
  description: string;
  checked: boolean;
  foundOkay: boolean;
}

export interface MarshallingBoxItem {
  id: string;
  protectionCtDetail: string; // Protection/CT detail
  tbNo: string;               // TB No.
}

export interface IRTestRecord {
  id: string;
  testType: 'Stator IR' | 'Exciter IR' | 'Rotor IR' | 'General IR';
  value: string;           // e.g., "500 MΩ" or "2 GΩ"
  testDate: string;        // Date of testing
  testedBy?: string;       // Technician / Engineer
  remarks?: string;
}

export interface FieldResistanceRecord {
  id: string;
  value: string;           // e.g., "0.45 Ω"
  temperature?: string;    // e.g., "25 °C"
  testDate: string;        // Date of testing
  testedBy?: string;
  remarks?: string;
}

export interface DAVRTestRecord {
  id: string;
  testType: 'DAVR Step Test' | 'DAVR PM & Testing' | 'Routine Test';
  testDate: string;        // Date of test
  testedBy?: string;
  status?: string;         // e.g., "Satisfactory / Passed", "Action Needed"
  remarks?: string;
}

export interface CO2PanelTestRecord {
  id: string;
  testDate: string;        // Date of CO2 panel PM and testing
  testedBy?: string;
  status?: string;         // e.g., "Normal", "Pressure OK", "Refill Required"
  pressureCheck?: string;
  remarks?: string;
}

export interface AcoCheckRecord {
  id: string;
  checkDate: string;       // Date of auto changeover check
  testedBy?: string;
  result: 'Pass' | 'Fail' | 'Satisfactory' | 'Requires Maintenance';
  observations?: string;
}

export interface PendingJobRecord {
  id: string;
  jobTitle: string;
  targetDate: string;        // Scheduled / Due / Target Date e.g. "2026-08-15"
  description?: string;      // Detailed work description / remarks
  priority?: 'Low' | 'Medium' | 'High' | 'Critical';
  status?: 'Pending' | 'In Progress' | 'Completed';
  assignedTo?: string;       // Technician / Engineer / Contractor
  createdDate?: string;      // Date when job was entered
}

export interface Feeder {
  id: string;
  feederNo: string;
  name: string;
  type: FeederType;
  voltageLevel: string; // e.g. "11kV", "33kV", "415V"
  flc?: string; // only if type === "Motor Feeder"
  kwRating?: string; // only if type === "Motor Feeder"
  currentRating?: string; // only if type !== "Motor Feeder"
  ptMcbRating?: string;   // only if type === "Bus PT" or "Line PT"
  remoteStart?: string; // optional remote start setting
  remoteStop?: string; // optional remote stop setting
  remoteCloseStopTb?: string; // Remote Close / Stop TB No. (for Incomer, Buscoupler, Outgoing Feeders)
  lcsStartStopTb?: string;    // LCS Start / Stop TB No. (for Motor Feeders - backward compatibility)
  dcsStartStopTb?: string;    // DCS Start / Stop TB No. (for Motor Feeders - backward compatibility)
  lcsStartTb?: string;        // 1. LCS start TB No.
  lcsStopTb?: string;         // 2. LCS Stop TB No.
  dcsStartTb?: string;        // 3. DCS Start TB No.
  dcsStopTb?: string;         // 4. DCS Stop TB No.
  runFeedbackDcsTb?: string;  // 5. Run feedback to DCS TB No.
  tripFeedbackDcsTb?: string; // 6. Trip feedback to DCS TB No.
  fieldAmmeterTb?: string;    // 7. Field Ammeter TB No.
  sfuMccbMcbRating?: string;  // SFU/ MCCB/MCB rating (ACDB/DCDB)
  fuseRating?: string;        // Fuse rating (ACDB/DCDB)
  feedingUps?: string;        // Which UPS is feeding (ACDB only)
  feedingBatteryCharger?: string; // Which Battery charger is feeding (DCDB only)
  kvaRating?: string;             // UPS KVA rating
  manufacturerDetail?: string;    // UPS Manufacturer detail
  installedYear?: string;         // UPS installed year
  outputType?: 'Common output' | 'Single output' | '';
  batteryBankType?: 'Single battery bank' | 'Dual battery bank' | 'Double battery bank' | '';
  bypassSupplyType?: 'Single Bypass supply' | 'Dual Bypass supply' | '';
  ups1Source?: string;
  ups2Source?: string;
  bypassSupplySource?: string;
  bypassSupplyUps1Source?: string;
  bypassSupplyUps2Source?: string;
  batteryBank1CellCount?: string;
  batteryBank1AhRating?: string;
  batteryBank2CellCount?: string;
  batteryBank2AhRating?: string;
  lastCapacitorReplacementDate?: string;
  lastFanReplacementDate?: string;
  chargerSourceType?: 'Single Source' | 'Double Source' | '';
  charger1Source?: string;
  charger2Source?: string;
  charger1Source1?: string;
  charger1Source2?: string;
  charger2Source1?: string;
  charger2Source2?: string;
  sfuRating?: string;
  olrAvailable?: 'Yes' | 'No' | '';
  olrManufacturer?: string;
  olrSetting?: string;
  elrAvailable?: 'Yes' | 'No' | '';
  controlSupplySource?: 'SFU' | 'Control transformer' | '';
  runFeedbackAvailable?: 'Yes' | 'No' | '';
  runFeedbackTb?: string;
  vfdMake?: string;
  vfdInstrumentReferenceTb?: string;
  vfdBypassAvailable?: 'Yes' | 'No' | '';
  vfdBypassType?: 'DOL' | 'Breaker' | '';
  // Motor Feeder fields
  processTripAvailable?: 'Yes' | 'No' | '';
  processTripTbDetail?: string;

  // Bus PT / Line PT fields
  linePtAvailable?: 'Yes' | 'No' | '';
  ptPrimaryType?: 'MCB' | 'Fuse' | '';
  ptPrimaryMcbRating?: string;
  ptSecondaryType?: 'MCB' | 'Fuse' | '';
  ptSecondaryMcbRating?: string;
  ptMcbBlockingAvailable?: 'Yes' | 'No' | '';
  ptFuseFailureRelayAvailable?: 'Yes' | 'No' | '';
  // Buscoupler fields
  acoHealthyIndication?: 'Yes' | 'No' | '';
  busCouplerSwitchAvailable?: 'Yes' | 'No' | '';
  acoChecked?: 'Yes' | 'No' | '';
  acoCheckDate?: string;
  acoCheckItems?: AutoChangeoverCheckItem[];
  // Heater Panel fields
  heaterInstrumentTb?: string;
  heaterDcsStartTb?: string;
  heaterDcsStopTb?: string;
  heaterRunFeedbackTb?: string;
  heaterManufacturer?: string;
  heaterKwRating?: string;
  // Excitation Panel fields
  excitationManufacturer?: string;
  excitationInputPhase?: '3 phase supply' | 'single phase supply' | '';
  excitationInputSource?: 'PMG' | 'MCC feeder' | 'UPS feeder' | '';
  excitationMccChangeover?: 'Yes' | 'No' | '';
  excitationMccSource1?: string;
  excitationMccSource2?: string;
  excitationUpsDetail?: string;
  excitationAcdbFeederDetail?: string;
  excitationInputTb?: string;
  excitationOutputTb?: string;
  excitationDiodeFailureRelay?: 'Yes' | 'No' | '';
  // Generator & Panel testing records
  generatorMwRating?: string;
  generatorVoltageRating?: string;
  generatorRpm?: string;
  generatorMake?: string;
  lastStatorIrValue?: string;
  lastStatorIrDate?: string;
  lastExciterIrValue?: string;
  lastExciterIrDate?: string;
  lastFieldResistanceValue?: string;
  lastFieldResistanceDate?: string;
  lastDavrStepTestDate?: string;
  lastDavrPmTestingDate?: string;
  lastCo2PanelPmTestingDate?: string;
  lastAcoCheckDate?: string;
  irTestRecords?: IRTestRecord[];
  fieldResistanceRecords?: FieldResistanceRecord[];
  davrTestRecords?: DAVRTestRecord[];
  co2PanelTestRecords?: CO2PanelTestRecord[];
  acoCheckRecords?: AcoCheckRecord[];
  additionalSettings?: string; // custom settings or notes
  relays?: Relay[];
  protectionSettings?: FeederProtection; // advanced protection configurations
  notes?: string;
  engineeringNotes?: EngineeringNote[];
  pendingJob?: string;
  pendingJobRecords?: PendingJobRecord[];
  drawings?: FeederDrawing[];
  fuses?: FeederFuse[];
  marshallingBoxAvailable?: 'Yes' | 'No' | '';
  marshallingBoxDetails?: MarshallingBoxItem[];
  updatedAt: string;
}

export interface Panel {
  id: string;
  name: string;
  description: string;
  feeders: Feeder[];
  controlSupplyType?: 'DC' | 'AC' | '';
  dualSourceProvided?: boolean;
  diodeORingProvided?: boolean;
  changeoverAvailable?: boolean;
  updatedAt: string;
}

export interface Substation {
  id: string;
  name: string;
  location: string;
  panels: Panel[];
  updatedAt: string;
}

export interface Unit {
  id: string;
  name: string;
  description: string;
  substations: Substation[];
  updatedAt: string;
}

export interface UserAccount {
  id: string;
  username: string;
  passwordHash: string; // Plain-text or hashed, standard password field as requested
  role: 'admin' | 'editor' | 'viewer';
  createdAt: string;
}

export interface SignupRequest {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
}

export interface BackupHistory {
  timestamp: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  fileName?: string;
  success: boolean;
  message: string;
}

export interface GoogleSyncConfig {
  accessToken: string | null;
  spreadsheetId: string | null;
  spreadsheetUrl: string | null;
  backupFolderId: string | null;
  autoSync: boolean;
  syncHistory: BackupHistory[];
}

export interface AppNotification {
  id: string;
  user: string;
  actionType: 'add' | 'edit' | 'delete' | 'sync' | 'approve' | 'decline' | 'other';
  message: string;
  timestamp: string;
  feederNo?: string;
  feederName?: string;
}
