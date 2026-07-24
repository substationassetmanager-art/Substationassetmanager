import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import {
  getUnits as getFirebaseUnits,
  saveUnits as saveFirebaseUnits,
  getUsers as getFirebaseUsers,
  saveUsers as saveFirebaseUsers,
  getSignupRequests as getFirebaseSignupRequests,
  saveSignupRequests as saveFirebaseSignupRequests,
  getNotifications as getFirebaseNotifications,
  saveNotifications as saveFirebaseNotifications
} from './src/db/firebase-server';

// Default initial data to seed if files are missing
const DEFAULT_USERS = [
  {
    id: 'admin_lokesh',
    username: 'Lokesh Garg',
    passwordHash: 'Lokesh@1234',
    role: 'admin',
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_UNITS = [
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
                  { id: 'mb_sample_1', protectionCtDetail: 'WTI (Winding Temp) Alarm Contact', tbNo: 'TB1-1,2' },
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

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Configure Express parser
  app.use(express.json({ limit: '100mb' }));
  app.use(express.urlencoded({ extended: true, limit: '100mb' }));

  // API Endpoints
  app.get('/api/units', async (req, res) => {
    try {
      const units = await getFirebaseUnits(DEFAULT_UNITS);
      res.json(units);
    } catch (e: any) {
      console.error('Error in GET /api/units:', e);
      res.status(500).json({ success: false, error: e.message || String(e) });
    }
  });

  app.post('/api/units', async (req, res) => {
    const units = req.body;
    if (Array.isArray(units)) {
      try {
        await saveFirebaseUnits(units);
        res.json({ success: true, message: 'Units updated successfully on server database.' });
      } catch (e: any) {
        console.error('Error in POST /api/units:', e);
        res.status(500).json({ success: false, error: e.message || String(e) });
      }
    } else {
      res.status(400).json({ success: false, error: 'Invalid data format. Expected array of units.' });
    }
  });

  app.get('/api/users', async (req, res) => {
    try {
      const users = await getFirebaseUsers(DEFAULT_USERS);
      res.json(users);
    } catch (e: any) {
      console.error('Error in GET /api/users:', e);
      res.status(500).json({ success: false, error: e.message || String(e) });
    }
  });

  app.post('/api/users', async (req, res) => {
    const users = req.body;
    if (Array.isArray(users)) {
      try {
        await saveFirebaseUsers(users);
        res.json({ success: true, message: 'Users updated successfully on server database.' });
      } catch (e: any) {
        console.error('Error in POST /api/users:', e);
        res.status(500).json({ success: false, error: e.message || String(e) });
      }
    } else {
      res.status(400).json({ success: false, error: 'Invalid data format. Expected array of users.' });
    }
  });

  app.get('/api/signup-requests', async (req, res) => {
    try {
      const requests = await getFirebaseSignupRequests();
      res.json(requests);
    } catch (e: any) {
      console.error('Error in GET /api/signup-requests:', e);
      res.status(500).json({ success: false, error: e.message || String(e) });
    }
  });

  app.post('/api/signup-requests', async (req, res) => {
    const requests = req.body;
    if (Array.isArray(requests)) {
      try {
        await saveFirebaseSignupRequests(requests);
        res.json({ success: true, message: 'Signup requests successfully synchronized.' });
      } catch (e: any) {
        console.error('Error in POST /api/signup-requests:', e);
        res.status(500).json({ success: false, error: e.message || String(e) });
      }
    } else {
      res.status(400).json({ success: false, error: 'Invalid requests format.' });
    }
  });

  app.get('/api/notifications', async (req, res) => {
    try {
      const notifications = await getFirebaseNotifications();
      res.json(notifications);
    } catch (e: any) {
      console.error('Error in GET /api/notifications:', e);
      res.status(500).json({ success: false, error: e.message || String(e) });
    }
  });

  app.post('/api/notifications', async (req, res) => {
    const notifications = req.body;
    if (Array.isArray(notifications)) {
      try {
        await saveFirebaseNotifications(notifications);
        res.json({ success: true, message: 'Notifications saved successfully.' });
      } catch (e: any) {
        console.error('Error in POST /api/notifications:', e);
        res.status(500).json({ success: false, error: e.message || String(e) });
      }
    } else {
      res.status(400).json({ success: false, error: 'Invalid notifications format.' });
    }
  });

  // Vite development vs production router middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SUBSTATION SERVER] Running persistently on port ${PORT}`);
  });
}

startServer();
