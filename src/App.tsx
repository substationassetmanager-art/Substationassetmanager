import { useState, useEffect, FormEvent, useRef } from 'react';
import { Unit, UserAccount, SignupRequest, AppNotification, Panel, Substation, Feeder } from './types';
import {
  getStoredUnits,
  saveStoredUnits,
  getStoredUsers,
  saveStoredUsers,
  getStoredSignupRequests,
  saveStoredSignupRequests,
  getStoredNotifications,
  addStoredNotification,
  getSyncConfig,
  saveSyncConfig
} from './utils/storage';
import {
  fetchUnitsClient,
  saveUnitsClient,
  fetchUsersClient,
  saveUsersClient,
  fetchSignupRequestsClient,
  saveSignupRequestsClient,
  fetchNotificationsClient,
  saveNotificationsClient,
  isFirebaseClientEnabled
} from './db/firebase-client';
import { generateFeederPDF } from './utils/pdfGenerator';
import Login from './components/Login';
import AdminPanel from './components/AdminPanel';
import AssetHierarchy, { findFeederHierarchy } from './components/AssetHierarchy';
import IndianOilLogo from './components/IndianOilLogo';

import {
  ShieldAlert,
  FolderTree,
  CloudLightning,
  Users,
  KeyRound,
  LogOut,
  Zap,
  Lock,
  Unlock,
  ChevronsRight,
  Info,
  Bell,
  Volume2,
  VolumeX,
  Clock,
  Trash2,
  Check,
  Cloud,
  FileText,
  Download,
  CheckCircle,
  LogIn,
  Globe,
  QrCode,
  Camera
} from 'lucide-react';

export default function App() {
  // Primary state datasets
  const [units, setUnits] = useState<Unit[]>(() => getStoredUnits());
  const [users, setUsers] = useState<UserAccount[]>(() => getStoredUsers());
  const [signupRequests, setSignupRequests] = useState<SignupRequest[]>(() => getStoredSignupRequests());
  
  // Notification related states
  const [notifications, setNotifications] = useState<AppNotification[]>(() => getStoredNotifications());
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  // Scanned QR code panel PDF state
  const [scannedPanelData, setScannedPanelData] = useState<{
    feeder: Feeder;
    panel: Panel;
    substation: Substation;
    unit: Unit;
  } | null>(null);
  const autoDownloadedRef = useRef<string | null>(null);

  // Keep references for polling checks & debouncing
  const unitsRef = useRef<Unit[]>([]);
  const usersRef = useRef<UserAccount[]>([]);
  const signupRequestsRef = useRef<SignupRequest[]>([]);
  const notificationsRef = useRef<AppNotification[]>([]);
  const lastLocalEditTimeRef = useRef<number>(0);
  const saveUnitsDebounceTimerRef = useRef<any>(null);
  const pendingUnitsToSaveRef = useRef<Unit[] | null>(null);

  useEffect(() => { unitsRef.current = units; }, [units]);
  useEffect(() => { usersRef.current = users; }, [users]);
  useEffect(() => { signupRequestsRef.current = signupRequests; }, [signupRequests]);
  useEffect(() => { notificationsRef.current = notifications; }, [notifications]);

  // Handle QR code scanning deep-link PDF auto-generator
  useEffect(() => {
    if (units.length === 0) return;
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    const feederParam = params.get('feeder');
    if (feederParam) {
      const match = findFeederHierarchy(units, feederParam);
      if (match) {
        setScannedPanelData({
          feeder: match.feeder,
          panel: match.panel,
          substation: match.substation,
          unit: match.unit
        });

        if (autoDownloadedRef.current !== feederParam) {
          autoDownloadedRef.current = feederParam;
          try {
            generateFeederPDF(match.feeder, match.panel, match.substation, match.unit, 'Scanned QR Code');
          } catch (err) {
            console.error('Failed auto-generating PDF for scanned QR feeder:', err);
          }
        }
      }
    }
  }, [units]);

  // Authentication & Viewers permissions mode tracking
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const saved = localStorage.getItem('substation_active_user_v1');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  
  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<'hierarchy' | 'admin'>('hierarchy');

  // Change Password Modal values
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [pwdForm, setPwdForm] = useState({ oldPass: '', newPass: '', confirmPass: '' });
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  // Synth chime play function using Web Audio API
  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const now = audioCtx.currentTime;
      
      // Chime Tone 1 (C5)
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now);
      gain1.gain.setValueAtTime(0.0001, now);
      gain1.gain.exponentialRampToValueAtTime(0.08, now + 0.05);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      osc1.start(now);
      osc1.stop(now + 0.4);

      // Chime Tone 2 (E5) after a small delay
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, now + 0.08);
      gain2.gain.setValueAtTime(0.0001, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.06, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.5);
    } catch (e) {
      console.warn('Audio Context sound play blocked by browser policy:', e);
    }
  };

  // Helper to trigger and push notifications to server and Firestore
  const triggerNotification = async (
    user: string,
    actionType: AppNotification['actionType'],
    message: string,
    feederNo?: string,
    feederName?: string
  ) => {
    const rawNotif = addStoredNotification(user, actionType, message, feederNo, feederName);
    const updatedNotifications = getStoredNotifications();
    setNotifications(updatedNotifications);

    // Save to Firestore client
    saveNotificationsClient(updatedNotifications);

    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedNotifications)
      });
    } catch (e) {
      console.warn('Network sync notifications failed:', e);
    }
  };

  // Initial load & real-time background synchronization lookup
  useEffect(() => {
    let active = true;

    const poll = async () => {
      // Don't poll if document is hidden or if local edit occurred within the last 10s
      if (typeof document !== 'undefined' && document.hidden) return;
      if (Date.now() - lastLocalEditTimeRef.current < 10000) return;

      try {
        let serverUnits: Unit[] | null = null;
        let serverSignups: SignupRequest[] | null = null;
        let serverUsers: UserAccount[] | null = null;
        let serverNotifs: AppNotification[] | null = null;

        if (isFirebaseClientEnabled) {
          serverUnits = await fetchUnitsClient(getStoredUnits());
          serverSignups = await fetchSignupRequestsClient();
          serverUsers = await fetchUsersClient(getStoredUsers());
          serverNotifs = await fetchNotificationsClient();
        } else {
          try {
            const unitsRes = await fetch('/api/units');
            const contentType = unitsRes.headers.get('content-type') || '';
            if (unitsRes.ok && contentType.includes('application/json')) {
              serverUnits = await unitsRes.json();
            }
          } catch (e) {}

          try {
            const signupRes = await fetch('/api/signup-requests');
            const contentType = signupRes.headers.get('content-type') || '';
            if (signupRes.ok && contentType.includes('application/json')) {
              serverSignups = await signupRes.json();
            }
          } catch (e) {}

          try {
            const usersRes = await fetch('/api/users');
            const contentType = usersRes.headers.get('content-type') || '';
            if (usersRes.ok && contentType.includes('application/json')) {
              serverUsers = await usersRes.json();
            }
          } catch (e) {}

          try {
            const notifRes = await fetch('/api/notifications');
            const contentType = notifRes.headers.get('content-type') || '';
            if (notifRes.ok && contentType.includes('application/json')) {
              serverNotifs = await notifRes.json();
            }
          } catch (e) {}
        }

        // 1. Check Units
        if (serverUnits && active && Date.now() - lastLocalEditTimeRef.current >= 10000) {
          const current = unitsRef.current;
          if (!current || serverUnits.length !== current.length || JSON.stringify(serverUnits) !== JSON.stringify(current)) {
            setUnits(serverUnits);
            saveStoredUnits(serverUnits);
          }
        }

        // 2. Check Signup Requests
        if (serverSignups && active) {
          const current = signupRequestsRef.current;
          if (!current || serverSignups.length !== current.length || JSON.stringify(serverSignups) !== JSON.stringify(current)) {
            setSignupRequests(serverSignups);
            saveStoredSignupRequests(serverSignups);
          }
        }

        // 3. Check Users
        if (serverUsers && active) {
          const current = usersRef.current;
          if (!current || serverUsers.length !== current.length || JSON.stringify(serverUsers) !== JSON.stringify(current)) {
            setUsers(serverUsers);
            saveStoredUsers(serverUsers);
          }
        }

        // 4. Check Notifications
        if (serverNotifs && active) {
          const current = notificationsRef.current;
          if (!current || serverNotifs.length !== current.length || JSON.stringify(serverNotifs) !== JSON.stringify(current)) {
            const oldNotifs = notificationsRef.current;
            if (serverNotifs.length > 0 && oldNotifs.length > 0) {
              const latest = serverNotifs[0];
              const alreadyExists = oldNotifs.some((n: AppNotification) => n.id === latest.id);
              if (!alreadyExists) {
                playChime();
                setActiveToast(latest);
                setUnreadCount(c => c + 1);
                setTimeout(() => {
                  setActiveToast(curr => curr?.id === latest.id ? null : curr);
                }, 5500);
              }
            }
            setNotifications(serverNotifs);
            localStorage.setItem('substation_notifications_v1', JSON.stringify(serverNotifs));
          }
        }
      } catch (err) {
        console.warn('Background auto-sync failed to complete:', err);
      }
    };

    // First load
    const initLoad = async () => {
      // Seed first from fast local storage
      setUnits(getStoredUnits());
      setUsers(getStoredUsers());
      setSignupRequests(getStoredSignupRequests());
      setNotifications(getStoredNotifications());

      // Immediate poll
      await poll();
    };

    initLoad();

    // 12s poll interval to preserve responsiveness while keeping multi-device sync
    const interval = setInterval(poll, 12000);

    const handleStorageChange = () => {
      setUnits(getStoredUnits());
      setUsers(getStoredUsers());
      setSignupRequests(getStoredSignupRequests());
      setNotifications(getStoredNotifications());
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [soundEnabled]);

  const handleSaveUnits = (updatedUnits: Unit[]) => {
    // 1. Instant local UI update & localStorage update (0ms UI latency!)
    setUnits(updatedUnits);
    unitsRef.current = updatedUnits;
    lastLocalEditTimeRef.current = Date.now();
    saveStoredUnits(updatedUnits);

    // 2. Coalesce & debounce background network POST (300ms timer)
    pendingUnitsToSaveRef.current = updatedUnits;
    if (saveUnitsDebounceTimerRef.current) {
      clearTimeout(saveUnitsDebounceTimerRef.current);
    }

    saveUnitsDebounceTimerRef.current = setTimeout(async () => {
      const unitsToSave = pendingUnitsToSaveRef.current;
      if (!unitsToSave) return;

      if (isFirebaseClientEnabled) {
        saveUnitsClient(unitsToSave);
      } else {
        try {
          await fetch('/api/units', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(unitsToSave)
          });
        } catch (e) {
          console.warn('Background server sync failed, attempting direct client save:', e);
          saveUnitsClient(unitsToSave);
        }
      }
    }, 300);
  };

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    localStorage.setItem('substation_active_user_v1', JSON.stringify(user));
    setActiveTab('hierarchy');
  };

  const handleLogOut = () => {
    setCurrentUser(null);
    localStorage.removeItem('substation_active_user_v1');
  };

  // User Administration Operations (Admin-Only Lokesh Garg)
  const handleSignupRequest = async (username: string, passwordHash: string): Promise<{ success: boolean; message: string }> => {
    const cleanUsername = username.trim();
    if (!cleanUsername) {
      return { success: false, message: 'Please enter a username.' };
    }
    if (cleanUsername.toLowerCase() === 'lokesh garg') {
      return { success: false, message: 'Cannot register with primary Administrator name.' };
    }
    
    // Check if duplicate of an existing user
    const userExists = users.some(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
    if (userExists) {
      return { success: false, message: `User "${cleanUsername}" is already registered.` };
    }

    // Check if duplicate of an existing signup request
    const requestExists = signupRequests.some(r => r.username.toLowerCase() === cleanUsername.toLowerCase());
    if (requestExists) {
      return { success: false, message: `A signup request for "${cleanUsername}" is already pending approval.` };
    }

    const newRequest: SignupRequest = {
      id: 'req_' + Date.now(),
      username: cleanUsername,
      passwordHash: passwordHash,
      createdAt: new Date().toISOString()
    };

    const updatedRequests = [...signupRequests, newRequest];
    setSignupRequests(updatedRequests);
    saveStoredSignupRequests(updatedRequests);
    saveSignupRequestsClient(updatedRequests);

    try {
      await fetch('/api/signup-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRequests)
      });
    } catch (e) {
      console.warn('Failed to sync signup requests to server:', e);
    }

    await triggerNotification(
      'System / Guest',
      'other',
      `Submitted signup request for new user account: "${cleanUsername}"`
    );

    return { success: true, message: 'Your signup request has been submitted successfully. Lokesh Garg (Admin) will review and approve your account as viewer or editor shortly.' };
  };

  const handleApproveRequest = async (requestId: string, role: 'editor' | 'viewer') => {
    const request = signupRequests.find(r => r.id === requestId);
    if (!request) return;

    const newUser: UserAccount = {
      id: 'user_' + Date.now(),
      username: request.username,
      passwordHash: request.passwordHash,
      role: role,
      createdAt: new Date().toISOString()
    };

    const revisedUsers = [...users, newUser];
    setUsers(revisedUsers);
    saveStoredUsers(revisedUsers);
    saveUsersClient(revisedUsers);

    const revisedRequests = signupRequests.filter(r => r.id !== requestId);
    setSignupRequests(revisedRequests);
    saveStoredSignupRequests(revisedRequests);
    saveSignupRequestsClient(revisedRequests);

    try {
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(revisedUsers)
      });
      await fetch('/api/signup-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(revisedRequests)
      });
    } catch (e) {
      console.warn('Failed to sync users and approvals to server:', e);
    }

    await triggerNotification(
      currentUser?.username || 'Administrator',
      'approve',
      `Approved access request for "${request.username}" with role permissions [${role.toUpperCase()}]`
    );
  };

  const handleDeclineRequest = async (requestId: string) => {
    const request = signupRequests.find(r => r.id === requestId);
    const uName = request ? request.username : 'Unknown';

    const revisedRequests = signupRequests.filter(r => r.id !== requestId);
    setSignupRequests(revisedRequests);
    saveStoredSignupRequests(revisedRequests);
    saveSignupRequestsClient(revisedRequests);

    try {
      await fetch('/api/signup-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(revisedRequests)
      });
    } catch (e) {
      console.warn('Failed to sync decline request to server:', e);
    }

    await triggerNotification(
      currentUser?.username || 'Administrator',
      'decline',
      `Declined and deleted signup request for "${uName}"`
    );
  };

  const handleDeleteEditor = async (userId: string) => {
    if (userId === 'admin_lokesh') return; // Cannot delete primary administrator
    const usr = users.find(u => u.id === userId);
    const uName = usr ? usr.username : 'Unknown';

    const revisedUsers = users.filter(usr => usr.id !== userId);
    setUsers(revisedUsers);
    saveStoredUsers(revisedUsers);
    saveUsersClient(revisedUsers);

    try {
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(revisedUsers)
      });
    } catch (e) {
      console.warn('Failed to sync deleted user to server:', e);
    }

    await triggerNotification(
      currentUser?.username || 'Administrator',
      'delete',
      `Revoked permissions and deleted registration for user: "${uName}"`
    );
  };

  const handleResetPassword = async (userId: string, targetPass: string) => {
    const usr = users.find(u => u.id === userId);
    const uName = usr ? usr.username : 'Unknown';

    const revisedUsers = users.map(u => {
      if (u.id === userId) {
        return { ...u, passwordHash: targetPass };
      }
      return u;
    });
    setUsers(revisedUsers);
    saveStoredUsers(revisedUsers);
    saveUsersClient(revisedUsers);

    try {
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(revisedUsers)
      });
    } catch (e) {
      console.warn('Failed to sync reset password to server:', e);
    }

    await triggerNotification(
      currentUser?.username || 'Administrator',
      'other',
      `Administrative password reset completed for user "${uName}"`
    );
  };

  // Change password for active user
  const handlePasswordChangeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (!currentUser) return;

    if (!pwdForm.oldPass.trim() || !pwdForm.newPass.trim() || !pwdForm.confirmPass.trim()) {
      setPwdError('All password fields are required.');
      return;
    }

    // Verify current password
    if (currentUser.username === 'Lokesh Garg') {
      // Admin passwords allow Master credentials as alternate fallback
      if (pwdForm.oldPass !== currentUser.passwordHash && pwdForm.oldPass !== 'Lokesh@1234' && pwdForm.oldPass !== 'Master@1234') {
        setPwdError('Current password verification failed.');
        return;
      }
    } else {
      if (pwdForm.oldPass !== currentUser.passwordHash) {
        setPwdError('Current password verification failed.');
        return;
      }
    }

    if (pwdForm.newPass !== pwdForm.confirmPass) {
      setPwdError('Confirm password does not match new password details.');
      return;
    }

    if (pwdForm.newPass.length < 4) {
      setPwdError('Please assign a secure password (at least 4 characters).');
      return;
    }

    // Update active password in our list
    const revisedUsers = users.map(u => {
      if (u.id === currentUser.id) {
        return { ...u, passwordHash: pwdForm.newPass.trim() };
      }
      return u;
    });

    setUsers(revisedUsers);
    saveStoredUsers(revisedUsers);
    saveUsersClient(revisedUsers);

    try {
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(revisedUsers)
      });
    } catch (err) {
      console.warn('Failed to sync original password change to server:', err);
    }
    
    // Refresh active logged-in user instance reference
    const freshlyUpdatedUser = revisedUsers.find(u => u.id === currentUser.id);
    if (freshlyUpdatedUser) {
      setCurrentUser(freshlyUpdatedUser);
    }

    setPwdSuccess('Your password has been changed successfully. Use your new password on subsequent logins.');
    setPwdForm({ oldPass: '', newPass: '', confirmPass: '' });
  };

  // Priority check: If QR code scanned data is active, show the dedicated PDF Specification Download Portal
  if (scannedPanelData) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4 relative font-sans overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 left-0 w-full h-full -z-10">
          <div className="absolute top-[-10%] left-[-10%] w-[55%] h-[55%] bg-orange-600/15 rounded-full blur-[140px]"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-900/25 rounded-full blur-[160px]"></div>
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none"></div>

        <div className="w-full max-w-xl backdrop-blur-2xl bg-white/[0.03] border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-8 relative z-10 space-y-6">
          {/* Header with IndianOil Logo */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="text-center sm:text-left">
              <span className="px-2.5 py-1 bg-orange-500/10 border border-orange-500/20 text-orange-400 font-mono text-[10px] font-bold uppercase rounded-full tracking-wider inline-block mb-1">
                ⚡ Switchgear Compliance QR Portal
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-white">
                IndianOil <span className="text-orange-500">Mathura Refinery</span>
              </h1>
              <p className="text-xs text-blue-400/90 font-mono font-bold mt-0.5 uppercase tracking-wider">
                Electrical Maintenance • Feeder Specification PDF
              </p>
            </div>
            <div className="p-2.5 sm:p-3 bg-white rounded-2xl shrink-0 flex items-center justify-center shadow-lg">
              <IndianOilLogo className="w-12 h-14 sm:w-16 sm:h-18" />
            </div>
          </div>

          {/* Success Banner */}
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-start gap-3 text-emerald-400 text-xs font-mono">
            <CheckCircle className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
            <div>
              <div className="font-bold text-sm text-emerald-300 uppercase tracking-wide flex items-center gap-2">
                Feeder PDF Specification Ready
              </div>
              <div className="text-emerald-300/90 text-[11px] leading-relaxed mt-1 font-sans">
                The official engineering datasheet for Feeder <b className="text-white">[{scannedPanelData.feeder.feederNo}] {scannedPanelData.feeder.name}</b> in Panel <b className="text-orange-300">{scannedPanelData.panel.name}</b> has been generated for download.
              </div>
            </div>
          </div>

          {/* Panel Specification Summary Box */}
          <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-5 space-y-3 font-mono text-xs">
            <div className="text-[10px] uppercase font-bold text-slate-400 border-b border-white/5 pb-2 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-orange-400" />
                Scanned Equipment Specification Summary
              </span>
              <span className="text-emerald-400 font-bold">PDF Ready</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-300">
              <div>
                <span className="text-[10px] text-slate-500 block uppercase">Unit Location</span>
                <span className="font-bold text-white">{scannedPanelData.unit.name}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block uppercase">Grid Substation</span>
                <span className="font-bold text-white">{scannedPanelData.substation.name}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block uppercase">Switchgear Panel</span>
                <span className="font-bold text-orange-400">{scannedPanelData.panel.name}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block uppercase">Feeder / Cubicle No.</span>
                <span className="font-bold text-white">[{scannedPanelData.feeder.feederNo}] {scannedPanelData.feeder.name}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block uppercase">Voltage Level</span>
                <span className="font-bold text-slate-200">{scannedPanelData.feeder.voltageLevel || '11 kV'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block uppercase">Current Rating</span>
                <span className="font-bold text-slate-200">{scannedPanelData.feeder.ratingCurrent || 'N/A'}</span>
              </div>
              {scannedPanelData.feeder.acbMake && (
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Breaker Make / Model</span>
                  <span className="font-bold text-slate-200">{scannedPanelData.feeder.acbMake} {scannedPanelData.feeder.acbModel ? `/ ${scannedPanelData.feeder.acbModel}` : ''}</span>
                </div>
              )}
              {scannedPanelData.feeder.breakingCapacity && (
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Breaking Capacity</span>
                  <span className="font-bold text-slate-200">{scannedPanelData.feeder.breakingCapacity}</span>
                </div>
              )}
            </div>
          </div>

          {/* Security & Access Policy Banner */}
          <div className="p-3.5 bg-blue-950/40 border border-blue-500/20 rounded-2xl text-blue-200 text-xs font-sans flex items-start gap-2.5">
            <Lock className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-white block font-mono text-[11px] uppercase tracking-wide mb-0.5">Website Security & Access Policy</strong>
              The interactive substation management website is restricted. Access to live settings, hierarchy trees, and admin tools requires authorized staff sign-in.
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                generateFeederPDF(
                  scannedPanelData.feeder,
                  scannedPanelData.panel,
                  scannedPanelData.substation,
                  scannedPanelData.unit,
                  'Scanned QR Code'
                );
              }}
              className="flex-1 py-4 px-4 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-extrabold text-xs rounded-xl transition-all flex items-center justify-center gap-2 shadow-xl shadow-orange-600/20 font-mono cursor-pointer uppercase tracking-wider"
            >
              <Download className="w-5 h-5 animate-bounce" /> Download Feeder PDF Datasheet
            </button>
            <button
              type="button"
              onClick={() => {
                setScannedPanelData(null);
                setCurrentUser(null);
                localStorage.removeItem('substation_active_user_v1');
                const newUrl = window.location.origin + window.location.pathname;
                window.history.replaceState({}, document.title, newUrl);
              }}
              className="py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 rounded-xl transition-all flex items-center justify-center gap-2 font-mono text-xs cursor-pointer font-bold uppercase tracking-wider"
            >
              <LogIn className="w-4 h-4 text-cyan-400" /> Staff Sign In to Access Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Auth gate checks
  if (!currentUser) {
    return (
      <Login
        users={users}
        signupRequests={signupRequests}
        onLoginSuccess={handleLoginSuccess}
        onSignupRequest={handleSignupRequest}
      />
    );
  }

  // Check editor permission
  const isEditingPermitted = currentUser !== null && (currentUser.role === 'admin' || currentUser.role === 'editor');

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100 flex flex-col relative overflow-hidden selection:bg-orange-500/30 selection:text-white">
      {/* Background Mesh Gradients - IndianOil Corporate Saffron and Blue tones */}
      <div className="absolute top-0 left-0 w-full h-full -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] bg-orange-600/15 rounded-full blur-[125px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-900/20 rounded-full blur-[150px]"></div>
        <div className="absolute top-[20%] right-[10%] w-[33%] h-[33%] bg-amber-500/8 font-bold rounded-full blur-[100px]"></div>
      </div>
      {/* Decorative electrical grid mesh background layout as visual style */}
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none"></div>

      {/* Floating Real-Time Popup Notification Toast */}
      {activeToast && (
        <div id="toast_notification_popup" className="fixed top-20 right-6 z-50 max-w-sm w-full bg-slate-900/95 border-l-4 border-l-orange-500 border border-white/10 p-4 rounded-xl shadow-2xl backdrop-blur-md animate-in slide-in-from-right duration-350">
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-orange-400 fill-orange-400/20" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-orange-400 uppercase tracking-widest font-mono">LATEST UPDATE</span>
                <span className="text-[9px] text-slate-400 font-mono">Just Now</span>
              </div>
              <p className="text-xs font-semibold text-white mt-1 leading-relaxed break-words">{activeToast.message}</p>
              <div className="flex items-center gap-1.5 mt-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                <span className="text-[10px] text-slate-400">Triggered by: <b className="text-slate-200">{activeToast.user}</b></span>
              </div>
            </div>
            <button 
              onClick={() => setActiveToast(null)} 
              className="text-slate-500 hover:text-white self-start text-xs font-mono p-0.5"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      
      {/* Header Dashboard Bar with Frosted Glass style */}
      <header className="sticky top-0 h-16 border-b border-white/10 backdrop-blur-md bg-white/5 px-6 flex items-center z-40 transition-all">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-tr from-orange-600 to-amber-500 rounded-lg flex items-center justify-center text-white shadow-lg shadow-orange-900/40">
              <Zap className="w-4 h-4 text-white fill-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-white flex items-center gap-1">
                  IndianOil <span className="text-orange-500">Mathura Refinery</span>
                  <span className="text-blue-400 font-semibold text-xs ml-1 bg-white/5 py-0.5 px-2 rounded border border-white/10 hidden md:inline-block font-mono">
                    Substation Asset Manager
                  </span>
                </span>
                <ChevronsRight className="w-3.5 h-3.5 text-slate-500 hidden md:inline-block" />
                <span className="text-[9px] font-extrabold py-0.5 px-1.5 rounded bg-orange-500/10 border border-orange-500/20 text-orange-400 font-mono tracking-widest uppercase hidden md:inline-block">
                  IOCL-MRSS
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Status indicator badge */}
            <div className={`p-1 px-3 rounded-lg border text-[10px] font-mono flex items-center gap-1.5 font-bold tracking-wider ${
              isEditingPermitted
                ? 'bg-blue-500/20 border-blue-500/30 text-blue-300'
                : 'bg-white/5 border-white/10 text-slate-400'
            }`}>
              {isEditingPermitted ? (
                <>
                  <Unlock className="w-3 h-3 text-blue-400 animate-pulse" />
                  <span className="uppercase">ADMIN MODE: <b className="text-white">{currentUser?.username}</b></span>
                </>
              ) : (
                <>
                  <Lock className="w-3 h-3 text-slate-500" />
                  <span className="uppercase">READ-ONLY VIEW</span>
                </>
              )}
            </div>

            {/* Real-time Notification Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifDropdown(!showNotifDropdown);
                  setUnreadCount(0);
                }}
                className={`relative p-2 rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                  showNotifDropdown
                    ? 'bg-orange-500/20 border-orange-500/40 text-orange-400'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
                title="Real-Time Substation Audio Chime & Data Activity Feed"
              >
                <Bell className={`w-4 h-4 ${unreadCount > 0 ? 'animate-bounce text-orange-400' : ''}`} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-orange-600 text-[9px] font-bold text-white flex items-center justify-center border border-slate-950 shadow-md">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifDropdown && (
                <div id="notif_dropdown" className="absolute right-0 mt-2 w-80 max-h-[480px] bg-slate-900 border border-white/15 rounded-xl shadow-2xl backdrop-blur-xl z-50 flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-3 duration-200">
                  {/* Dropdown Header */}
                  <div className="px-4 py-3 bg-white/5 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white uppercase tracking-wider">MRSS Live Feed</span>
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                        title={soundEnabled ? "Mute audio alert chime" : "Unmute audio alert chime"}
                      >
                        {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-orange-400" /> : <VolumeX className="w-3.5 h-3.5" />}
                      </button>
                      {currentUser?.role === 'admin' && (
                        <button
                          onClick={() => {
                            if (confirm('Clear entire notification audit history?')) {
                              localStorage.setItem('substation_notifications_v1', JSON.stringify([]));
                              setNotifications([]);
                              window.dispatchEvent(new Event('storage'));
                            }
                          }}
                          className="px-1.5 py-0.5 rounded hover:bg-white/10 text-[10px] font-mono transition-colors border border-white/5 text-red-400 hover:text-red-300"
                          title="Clear logs"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Dropdown List */}
                  <div className="overflow-y-auto max-h-[320px] divide-y divide-white/5 custom-scrollbar">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                        <Clock className="w-6 h-6 text-slate-600" />
                        <p className="text-xs font-mono">No actions logged yet in this session.</p>
                      </div>
                    ) : (
                      notifications.map(n => {
                        let icon = <Clock className="w-3.5 h-3.5 text-blue-400 animate-pulse" />;
                        if (n.actionType === 'add') icon = <Zap className="w-3.5 h-3.5 text-emerald-400 fill-emerald-500/10" />;
                        if (n.actionType === 'edit') icon = <Zap className="w-3.5 h-3.5 text-amber-400" />;
                        if (n.actionType === 'delete') icon = <Trash2 className="w-3.5 h-3.5 text-red-500" />;
                        if (n.actionType === 'approve') icon = <Check className="w-3.5 h-3.5 text-emerald-400" />;
                        if (n.actionType === 'decline') icon = <Trash2 className="w-3.5 h-3.5 text-slate-400" />;

                        return (
                          <div key={n.id} className="p-3 hover:bg-white/5 transition-all flex gap-2.5">
                            <div className="mt-0.5 shrink-0">
                              {icon}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-white leading-relaxed font-sans">{n.message}</p>
                              <div className="flex items-center justify-between text-[9px] text-slate-500 mt-1 font-mono">
                                <span>User: <b className="text-slate-400">{n.user}</b></span>
                                <span>{new Date(n.timestamp).toLocaleTimeString()}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Dropdown Footer */}
                  <div className="p-2 bg-slate-950 text-center border-t border-white/5">
                    <span className="text-[10px] text-slate-500 font-mono">
                      Collaborative Live Storage Auditing Mode
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Auth Action triggers */}
            {currentUser ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowPwdModal(true)}
                  className="px-2.5 py-1.5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white border border-white/10 text-[11px] flex items-center gap-1 font-mono transition-all"
                  title="Change Password"
                >
                  <KeyRound className="w-3 h-3 text-blue-400" />
                  <span>Credential</span>
                </button>
                <button
                  onClick={handleLogOut}
                  className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 text-[11px] flex items-center gap-1 font-mono transition-all cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={handleLogOut}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition-all cursor-pointer shadow-lg shadow-blue-900/30"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Editor Access</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container Stage Body */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-6 relative z-20 space-y-6">
        
        {/* Navigation Tabs bar with custom glass elements */}
        <div className="flex border-b border-white/10 gap-1">
          <button
            onClick={() => setActiveTab('hierarchy')}
            className={`py-3 px-5 text-xs font-bold font-sans tracking-wide transition-all border-b-2 uppercase flex items-center gap-2 -mb-[2px] ${
              activeTab === 'hierarchy'
                ? 'border-blue-500 text-blue-400 bg-white/5 rounded-t-lg'
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5 hover:rounded-t-lg'
            }`}
          >
            <FolderTree className="w-4 h-4" />
            IOCL Substation Units
          </button>

          {/* Admin tab is only visible to Lokesh Garg */}
          {currentUser?.role === 'admin' && (
            <button
              onClick={() => setActiveTab('admin')}
              className={`py-3 px-5 text-xs font-bold font-sans tracking-wide transition-all border-b-2 uppercase flex items-center gap-2 -mb-[2px] ${
                activeTab === 'admin'
                  ? 'border-blue-500 text-blue-400 bg-white/5 rounded-t-lg'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5 hover:rounded-t-lg'
              }`}
            >
              <Users className="w-4 h-4" />
              User Manager
            </button>
          )}
        </div>

        {/* Tab display stage */}
        <div className="py-1 animate-in fade-in slide-in-from-bottom-2 duration-200">
          {activeTab === 'hierarchy' && (
            <AssetHierarchy
              units={units}
              isEditor={isEditingPermitted}
              onSaveUnits={handleSaveUnits}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'admin' && currentUser?.role === 'admin' && (
            <AdminPanel
              currentUser={currentUser}
              users={users}
              signupRequests={signupRequests}
              onApproveRequest={handleApproveRequest}
              onDeclineRequest={handleDeclineRequest}
              onDeleteEditor={handleDeleteEditor}
              onResetPassword={handleResetPassword}
            />
          )}
        </div>
      </main>

      {/* FOOTER BAR with Frosted Glass design details */}
      <footer className="border-t border-white/5 bg-black/40 py-4 px-8 text-center text-slate-500 font-mono text-[10px] select-none flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex gap-4">
          <span>IOCL MATHURA REFINERY</span>
          <span className="hidden sm:inline text-slate-700">|</span>
          <span>ELECTRICAL MAINTENANCE</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></div>
          <span className="text-slate-400">Offline-First SCADA Synchronizer Active</span>
        </div>
      </footer>

      {/* CHANGE PASSWORD MODAL SLIDEOVER with Glass style */}
      {showPwdModal && currentUser && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="backdrop-blur-xl bg-slate-900/90 border border-white/15 rounded-2xl w-full max-w-md p-6 relative shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-white mb-4 pb-2.5 border-b border-white/10 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-400" />
              Change Password for {currentUser.username}
            </h3>

            {pwdError && <div className="p-3 text-xs bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl mb-4">{pwdError}</div>}
            {pwdSuccess && <div className="p-3 text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl mb-4">{pwdSuccess}</div>}

            <form onSubmit={handlePasswordChangeSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-widest font-mono font-bold text-slate-400 mb-1.5">
                  Current Password / Alternate Hash
                </label>
                <input
                  type="password"
                  required
                  value={pwdForm.oldPass}
                  onChange={(e) => setPwdForm({ ...pwdForm, oldPass: e.target.value })}
                  placeholder="verify ya current password..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500/50"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest font-mono font-bold text-slate-400 mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={pwdForm.newPass}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPass: e.target.value })}
                  placeholder="minimum 4 char keys..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500/50"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest font-mono font-bold text-slate-400 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={pwdForm.confirmPass}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPass: e.target.value })}
                  placeholder="re-enter new password..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500/50"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setShowPwdModal(false);
                    setPwdError('');
                    setPwdSuccess('');
                    setPwdForm({ oldPass: '', newPass: '', confirmPass: '' });
                  }}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-slate-300 text-xs font-mono"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-xs font-bold font-mono tracking-wider"
                >
                  Update Credentials
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
