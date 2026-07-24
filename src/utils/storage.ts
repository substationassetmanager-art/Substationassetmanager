import { Unit, UserAccount, GoogleSyncConfig, SignupRequest, AppNotification } from '../types';

const UNITS_KEY = 'substation_units_data_v2';
const USERS_KEY = 'substation_users_data_v1';
const SIGNUP_REQUESTS_KEY = 'substation_signup_requests_v1';
const SYNC_CONFIG_KEY = 'substation_sync_config_v1';

// Starter demo data to make the app gorgeous on first load
const DEMO_UNITS: Unit[] = [
  {
    id: 'unit_1',
    name: 'TPS-1 (Thermal Power Station)',
    description: 'Thermal Power Station Area 1 containing main turbogenerator sets, 11kV busbars, and power evacuation switchgear.',
    updatedAt: new Date().toISOString(),
    substations: [
      {
        id: 'sub_1',
        name: 'TPS-1 Main 11kV Substation',
        location: 'TPS-1 Main Switchgear Building',
        updatedAt: new Date().toISOString(),
        panels: [
          {
            id: 'panel_1',
            name: 'TG-1 Evacuation Panel G1',
            description: 'Evacuation control panel for Turbogenerator 1 with microprocessor protection relays.',
            updatedAt: new Date().toISOString(),
            feeders: [
              {
                id: 'feeder_1_1',
                feederNo: '11-F01-TG1',
                name: 'Turbogenerator-1 Incomer Feeder',
                type: 'Generator',
                voltageLevel: '11 kV',
                currentRating: '2500 A',
                generatorMake: 'BHEL',
                generatorMwRating: '20',
                generatorVoltageRating: '11 kV',
                generatorRpm: '3000',
                additionalSettings: 'Generator differential relay and reverse power protection active.',
                updatedAt: new Date().toISOString()
              },
              {
                id: 'feeder_1_2',
                feederNo: '11-F02-TRF',
                name: 'Auxiliary Service Transformer 1',
                type: 'Outgoing Transformer Feeder',
                voltageLevel: '11 kV',
                currentRating: '630 A',
                marshallingBoxAvailable: 'Yes',
                marshallingBoxDetails: [
                  { id: 'mb_sample_1', protectionCtDetail: 'WTI (Winding Temp) Trip Contact', tbNo: 'TB1-1,2' },
                  { id: 'mb_sample_2', protectionCtDetail: 'OTI (Oil Temp) Alarm Contact', tbNo: 'TB1-3,4' },
                  { id: 'mb_sample_3', protectionCtDetail: 'Buchholz Relay Main Tank Trip', tbNo: 'TB2-1,2' },
                  { id: 'mb_sample_4', protectionCtDetail: 'PRV (Pressure Relief Valve) Trip', tbNo: 'TB2-5' }
                ],
                additionalSettings: 'Buchholz relay trip output connected. Over-temperature alarm active.',
                updatedAt: new Date().toISOString()
              }
            ]
          },
          {
            id: 'panel_2',
            name: 'TPS-1 11kV Bus-Coupler Panel',
            description: 'Interconnection panel between Bus-A and Bus-B with auto-changeover scheme.',
            updatedAt: new Date().toISOString(),
            feeders: [
              {
                id: 'feeder_2_1',
                feederNo: '11-BC-01',
                name: 'TPS-1 11kV Bus Coupler',
                type: 'Buscoupler',
                voltageLevel: '11 kV',
                currentRating: '3150 A',
                additionalSettings: 'Interlock active: Coupler cannot close if buses are out of phase.',
                updatedAt: new Date().toISOString()
              }
            ]
          }
        ]
      },
      {
        id: 'sub_2',
        name: 'TPS-1 6.6kV Auxiliary Substation',
        location: 'Boiler House Utility Annex',
        updatedAt: new Date().toISOString(),
        panels: [
          {
            id: 'panel_3',
            name: 'Boiler Aux Motoring Panel MA',
            description: 'High-voltage motor panel for boiler feed pumps and forced draft fans.',
            updatedAt: new Date().toISOString(),
            feeders: [
              {
                id: 'feeder_3_1',
                feederNo: '6.6-M01',
                name: 'Boiler Feed Water Pump Motor 1A',
                type: 'Motor Feeder',
                voltageLevel: '6.6 kV',
                flc: '145 A',
                kwRating: '1200 kW',
                additionalSettings: 'Thermal overload protection Curve-4. Starting delay 15 min.',
                updatedAt: new Date().toISOString()
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'unit_2',
    name: 'TPS-2 (Thermal Power Station)',
    description: 'TPS-2 Thermal Power Station block with captive power generation and grid tie sub-stations.',
    updatedAt: new Date().toISOString(),
    substations: [
      {
        id: 'sub_3',
        name: 'TPS-2 33kV Main Switchyard',
        location: 'TPS-2 Substation Complex',
        updatedAt: new Date().toISOString(),
        panels: [
          {
            id: 'panel_4',
            name: 'TPS-2 Grid Incomer Panel 1',
            description: '33kV Grid Tie Incomer Panel connecting TPS-2 busbars with refinery internal distribution grid.',
            updatedAt: new Date().toISOString(),
            feeders: [
              {
                id: 'feeder_4_1',
                feederNo: '33-F01-INC',
                name: 'TPS-2 Main Grid Incomer Line',
                type: 'Incomer',
                voltageLevel: '33 kV',
                currentRating: '1250 A',
                additionalSettings: 'Distance protection and overcurrent relay configured.',
                updatedAt: new Date().toISOString()
              }
            ]
          }
        ]
      }
    ]
  }
];

// Initialize users list
const INITIAL_USERS: UserAccount[] = [
  {
    id: 'admin_lokesh',
    username: 'Lokesh Garg',
    passwordHash: 'Lokesh@1234', // Plain text for local evaluation as requested
    role: 'admin',
    createdAt: new Date().toISOString()
  }
];

export const getStoredUnits = (): Unit[] => {
  const data = localStorage.getItem(UNITS_KEY);
  if (!data) {
    localStorage.setItem(UNITS_KEY, JSON.stringify(DEMO_UNITS));
    return DEMO_UNITS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    console.error('Error parsing units data:', e);
    return DEMO_UNITS;
  }
};

export const saveStoredUnits = (units: Unit[]) => {
  localStorage.setItem(UNITS_KEY, JSON.stringify(units));
};

export const getStoredUsers = (): UserAccount[] => {
  const data = localStorage.getItem(USERS_KEY);
  if (!data) {
    localStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_USERS));
    return INITIAL_USERS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    console.error('Error parsing users data:', e);
    return INITIAL_USERS;
  }
};

export const saveStoredUsers = (users: UserAccount[]) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const getStoredSignupRequests = (): SignupRequest[] => {
  const data = localStorage.getItem(SIGNUP_REQUESTS_KEY);
  if (!data) {
    return [];
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    console.error('Error parsing signup requests:', e);
    return [];
  }
};

export const saveStoredSignupRequests = (requests: SignupRequest[]) => {
  localStorage.setItem(SIGNUP_REQUESTS_KEY, JSON.stringify(requests));
};

export const getSyncConfig = (): GoogleSyncConfig => {
  const data = localStorage.getItem(SYNC_CONFIG_KEY);
  const defaultConfig: GoogleSyncConfig = {
    accessToken: null,
    spreadsheetId: null,
    spreadsheetUrl: null,
    backupFolderId: null,
    autoSync: false,
    syncHistory: []
  };
  if (!data) {
    return defaultConfig;
  }
  try {
    return { ...defaultConfig, ...JSON.parse(data) };
  } catch (e) {
    console.error('Error parsing sync config:', e);
    return defaultConfig;
  }
};

export const saveSyncConfig = (config: GoogleSyncConfig) => {
  localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(config));
};

const NOTIFICATIONS_KEY = 'substation_notifications_v1';

export const getStoredNotifications = (): AppNotification[] => {
  const data = localStorage.getItem(NOTIFICATIONS_KEY);
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch (e) {
    console.error('Error parsing notifications:', e);
    return [];
  }
};

export const saveStoredNotifications = (notifications: AppNotification[]) => {
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
  // Dispatch 'storage' event to let our active window hear changes immediately
  window.dispatchEvent(new Event('storage'));
};

export const addStoredNotification = (
  user: string,
  actionType: AppNotification['actionType'],
  message: string,
  feederNo?: string,
  feederName?: string
): AppNotification => {
  const notifications = getStoredNotifications();
  const newNotif: AppNotification = {
    id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    user: user || 'Anonymous User',
    actionType,
    message,
    timestamp: new Date().toISOString(),
    feederNo,
    feederName
  };
  // Limit to most recent 100 to avoid memory overflow
  const updated = [newNotif, ...notifications].slice(0, 100);
  saveStoredNotifications(updated);
  return newNotif;
};
