import { useState, FormEvent } from 'react';
import { UserAccount, SignupRequest } from '../types';
import { IndianOilLogo } from './IndianOilLogo';
import refineryHeroImg from '../assets/images/indianoil_refinery_hero_1784710328385.jpg';
import {
  Zap,
  Sparkles,
  Key,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  CheckCircle,
  ShieldCheck,
  Cpu,
  QrCode,
  FileText,
  Activity,
  Layers,
  Building2,
  Shield
} from 'lucide-react';

interface LoginProps {
  users: UserAccount[];
  signupRequests: SignupRequest[];
  onLoginSuccess: (user: UserAccount) => void;
  onSignupRequest: (username: string, passwordHash: string) => Promise<{ success: boolean; message: string }> | { success: boolean; message: string };
}

export default function Login({ users, signupRequests, onLoginSuccess, onSignupRequest }: LoginProps) {
  // Navigation tab state
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Sign In inputs
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sign Up inputs
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regShowPassword, setRegShowPassword] = useState(false);
  const [regErrorMsg, setRegErrorMsg] = useState('');
  const [regSuccessMsg, setRegSuccessMsg] = useState('');

  const handleSignInSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim() || !password.trim()) {
      setErrorMsg('Please enter both username and password.');
      return;
    }

    const cleanUsername = username.trim();
    
    // Find user account
    const foundUser = users.find(
      u => u.username.toLowerCase() === cleanUsername.toLowerCase()
    );

    if (!foundUser) {
      setErrorMsg('Invalid username or password.');
      return;
    }

    if (foundUser.passwordHash !== password) {
      setErrorMsg('Invalid username or password.');
      return;
    }

    onLoginSuccess(foundUser);
  };

  const handleSignUpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRegErrorMsg('');
    setRegSuccessMsg('');

    if (!regUsername.trim()) {
      setRegErrorMsg('Please enter a username.');
      return;
    }

    if (regPassword.length < 4) {
      setRegErrorMsg('Password must be at least 4 characters long.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegErrorMsg('Passwords do not match.');
      return;
    }

    const response = await onSignupRequest(regUsername.trim(), regPassword);
    if (!response.success) {
      setRegErrorMsg(response.message);
      return;
    }

    // Success! Clear input fields
    setRegSuccessMsg(response.message);
    setRegUsername('');
    setRegPassword('');
    setRegConfirmPassword('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6 lg:p-12 relative overflow-hidden font-sans">
      {/* Background Mesh Gradients - IndianOil Corporate Colors - Saffron Orange & Royal Blue */}
      <div className="absolute top-0 left-0 w-full h-full -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[55%] h-[55%] bg-orange-600/15 rounded-full blur-[140px] animate-pulse" style={{ animationDuration: '8s' }}></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-900/25 rounded-full blur-[160px] animate-pulse" style={{ animationDuration: '12s' }}></div>
        <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] bg-amber-500/8 rounded-full blur-[120px]"></div>
      </div>
      
      {/* Decorative electrical grid mesh background */}
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:28px_28px] opacity-[0.04] pointer-events-none"></div>

      <div className="w-full max-w-6xl mx-auto relative z-10 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* LEFT SIDE: Rich Info & Refinery Highlights Showcase */}
          <div className="lg:col-span-7 space-y-6 text-left">
            
            {/* Header Badge & Brand Crest */}
            <div className="flex items-center gap-4">
              <div className="p-2.5 sm:p-3 bg-white rounded-2xl shrink-0 flex items-center justify-center shadow-2xl">
                <IndianOilLogo className="w-12 h-14 sm:w-16 sm:h-18" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-500/10 border border-orange-500/20 rounded-full text-orange-400 font-mono text-[10px] font-bold uppercase tracking-wider mb-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
                  Indian Oil Corporation Limited
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-none">
                  Mathura Refinery
                </h2>
                <p className="text-xs sm:text-sm font-bold font-mono text-blue-400/90 tracking-wider uppercase mt-1">
                  Electrical Maintenance Department
                </p>
              </div>
            </div>

            {/* Title & Tagline */}
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-[1.1]">
                Substation Asset & <br />
                <span className="bg-gradient-to-r from-orange-400 via-amber-300 to-blue-400 bg-clip-text text-transparent">
                  Protection Relay Portal
                </span>
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-2xl font-sans">
                Centralized digital management system for switchgear panels, micro-processor protection relays, and equipment compliance QR tagging across all grid substations.
              </p>
            </div>

            {/* Refinery Hero Image Showcase Card */}
            <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl group my-2 transition-all duration-300 hover:border-orange-500/40">
              <img
                src={refineryHeroImg}
                alt="IndianOil Mathura Refinery Plant & Electrical Engineer"
                className="w-full h-44 sm:h-52 object-cover object-center group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent flex flex-col justify-end p-3.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-900/80 backdrop-blur-md border border-orange-500/30 rounded-full text-white text-[11px] font-mono font-bold uppercase tracking-wider shadow-lg">
                    <Building2 className="w-3.5 h-3.5 text-orange-400" /> Mathura Refinery • Grid Electrical Operations
                  </span>
                  <span className="text-[10px] font-mono text-slate-300 bg-slate-900/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 font-semibold">
                    IOCL Asset Management
                  </span>
                </div>
              </div>
            </div>

            {/* Feature Cards Grid (1x3) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-4 bg-white/[0.02] border border-white/10 hover:border-orange-500/30 rounded-2xl backdrop-blur-md transition-all group">
                <div className="flex items-center gap-2.5 mb-1.5">
                  <div className="p-2 bg-orange-500/10 border border-orange-500/20 rounded-xl text-orange-400 group-hover:scale-110 transition-transform">
                    <Zap className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold font-mono uppercase tracking-wide text-white">Switchgear & Cubicles</h3>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Manage 66kV, 11kV & 6.6kV feeder panels, circuit breaker ratings, busbars, and CT/PT ratios.
                </p>
              </div>

              <div className="p-4 bg-white/[0.02] border border-white/10 hover:border-blue-500/30 rounded-2xl backdrop-blur-md transition-all group">
                <div className="flex items-center gap-2.5 mb-1.5">
                  <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 group-hover:scale-110 transition-transform">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold font-mono uppercase tracking-wide text-white">Relay Settings</h3>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Digitized worksheets for Overcurrent (50/51), Earth Fault (50N/51N), Differential & Distance relays.
                </p>
              </div>

              <div className="p-4 bg-white/[0.02] border border-white/10 hover:border-amber-500/30 rounded-2xl backdrop-blur-md transition-all group">
                <div className="flex items-center gap-2.5 mb-1.5">
                  <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 group-hover:scale-110 transition-transform">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold font-mono uppercase tracking-wide text-white">Compliance QR Tagging</h3>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Scan equipment QR codes directly on switchgear doors to download instant PDF datasheets.
                </p>
              </div>
            </div>

            {/* Stats Bar */}
            <div className="p-4 bg-slate-900/60 border border-white/10 rounded-2xl flex flex-wrap items-center justify-around gap-4 font-mono text-xs">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-orange-400" />
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Refinery Units</span>
                  <span className="font-bold text-white">6 Primary Plant Areas</span>
                </div>
              </div>
              <div className="w-px h-8 bg-white/10 hidden sm:block"></div>
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-400" />
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Substation Grids</span>
                  <span className="font-bold text-white">Main & Captive Power</span>
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT SIDE: Sign In / Signup Card */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto">
            <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-8 relative z-10 hover:border-orange-500/20 transition-all duration-500">
              {/* Glow behind card with saffron and blue */}
              <div className="absolute -inset-1 bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-blue-500/15 rounded-3xl blur-[20px] -z-10 opacity-70"></div>

              <div className="flex flex-col items-center mb-6">
                <h2 className="text-xl font-black tracking-tight text-white font-sans text-center leading-tight">
                  IndianOil <span className="text-orange-500">Mathura Refinery</span>
                </h2>
                <p className="text-slate-400 text-[10px] font-mono mt-1 text-center font-bold tracking-wider uppercase text-blue-400/90">
                  Electrical Maintenance
                </p>
              </div>

              {/* Tab Toggle Navigation */}
              <div className="grid grid-cols-2 bg-slate-950/85 p-1 rounded-2xl border border-white/5 mb-6 font-mono text-[10px] uppercase font-bold tracking-wider">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode(false);
                    setErrorMsg('');
                  }}
                  className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    !isRegisterMode
                      ? 'bg-gradient-to-r from-blue-600/90 to-blue-500/90 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode(true);
                    setRegErrorMsg('');
                    setRegSuccessMsg('');
                  }}
                  className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isRegisterMode
                      ? 'bg-gradient-to-r from-orange-600/90 to-orange-500/90 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Signup
                </button>
              </div>

              {/* Form Container */}
              {!isRegisterMode ? (
                /* ==================== SIGN IN VIEW ==================== */
                <form onSubmit={handleSignInSubmit} className="space-y-4">
                  <div className="relative mb-4 text-center">
                    <span className="text-slate-400 font-mono text-[9px] tracking-wider uppercase bg-white/[0.02] border border-white/5 py-1 px-4 rounded-full">
                      Authorized Staff Credentials Login
                    </span>
                  </div>

                  {errorMsg && (
                    <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 flex items-start gap-2.5 shadow-lg">
                      <span className="font-mono text-red-400">⚠️</span>
                      <div className="font-medium">{errorMsg}</div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 font-mono flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-blue-400" />
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. Lokesh Garg"
                      className="w-full bg-slate-900/45 border border-white/10 rounded-xl px-4 py-3.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:bg-slate-900/80 focus:ring-1 focus:ring-blue-500/25 transition-all duration-300"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 font-mono flex items-center gap-1.5">
                      <Key className="w-3 h-3 text-blue-400" />
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-slate-900/45 border border-white/10 rounded-xl pl-4 pr-10 py-3.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:bg-slate-900/80 focus:ring-1 focus:ring-blue-500/25 transition-all duration-300 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-550 hover:from-blue-550 hover:to-blue-500 active:scale-[0.98] text-white font-black text-xs py-3.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 mt-6 uppercase tracking-widest font-mono cursor-pointer border border-blue-400/25"
                  >
                    <Zap className="w-4 h-4 text-amber-400 fill-amber-400 animate-pulse" />
                    Authorize & Enter System
                  </button>

                  <div className="text-center mt-4">
                    <p className="text-[10px] text-slate-500 leading-relaxed font-sans max-w-xs mx-auto">
                      💡 Note: Scanning an equipment QR code provides the PDF specification sheet for that specific switchgear panel.
                    </p>
                  </div>
                </form>
              ) : (
                /* ==================== SIGN UP VIEW ==================== */
                <form onSubmit={handleSignUpSubmit} className="space-y-4">
                  <div className="relative mb-2 text-center">
                    <span className="text-orange-400 font-mono text-[9px] tracking-wider uppercase bg-white/[0.02] border border-orange-500/15 px-3 py-1 rounded-full">
                      Register Approval Access Form
                    </span>
                  </div>

                  {regSuccessMsg ? (
                    <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-xs space-y-3.5">
                      <div className="flex gap-2 text-emerald-400 font-semibold items-center">
                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                        <span>Request Transmitted!</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed font-sans text-[11px]">
                        {regSuccessMsg}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setIsRegisterMode(false);
                          setRegSuccessMsg('');
                        }}
                        className="w-full bg-white/5 hover:bg-white/10 text-white font-mono text-[10px] uppercase font-bold py-2 rounded-xl transition-all border border-white/5 cursor-pointer"
                      >
                        Return to Sign In
                      </button>
                    </div>
                  ) : (
                    <>
                      {regErrorMsg && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-[11px] text-red-400 flex items-start gap-2 shadow-lg">
                          <span className="font-mono text-red-400">⚠️</span>
                          <div className="font-medium">{regErrorMsg}</div>
                        </div>
                      )}

                      <div>
                        <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 font-mono flex items-center gap-1.5">
                          <Sparkles className="w-3 h-3 text-orange-400" />
                          Requested Username
                        </label>
                        <input
                          type="text"
                          required
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          placeholder="e.g. Sumit / Sunil"
                          className="w-full bg-slate-900/45 border border-white/10 rounded-xl px-4 py-3.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-orange-500/50 focus:bg-slate-900/80 focus:ring-1 focus:ring-orange-500/25 transition-all duration-300"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 font-mono flex items-center gap-1.5">
                          <Key className="w-3 h-3 text-orange-400" />
                          Desired Password
                        </label>
                        <div className="relative">
                          <input
                            type={regShowPassword ? 'text' : 'password'}
                            required
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="At least 4 characters"
                            className="w-full bg-slate-900/45 border border-white/10 rounded-xl pl-4 pr-10 py-3.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-orange-500/50 focus:bg-slate-900/80 focus:ring-1 focus:ring-orange-500/25 transition-all duration-300 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setRegShowPassword(!regShowPassword)}
                            className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                          >
                            {regShowPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 font-mono flex items-center gap-1.5">
                          <CheckCircle className="w-3 h-3 text-orange-400" />
                          Confirm Password
                        </label>
                        <input
                          type="password"
                          required
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full bg-slate-900/45 border border-white/10 rounded-xl px-4 py-3.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-orange-500/50 focus:bg-slate-900/80 focus:ring-1 focus:ring-orange-500/25 transition-all duration-300 font-mono"
                        />
                      </div>

                      <p className="text-[10px] text-slate-400 italic text-center py-1 font-sans">
                        Submitted requests must be approved & assigned as Editor or Viewer role by the primary System Administrator Lokesh Garg.
                      </p>

                      <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-550 hover:to-orange-450 active:scale-[0.98] text-white font-black text-xs py-3.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-550/20 mt-4 uppercase tracking-widest font-mono cursor-pointer border border-orange-400/25"
                      >
                        <UserPlus className="w-4 h-4 text-orange-300 animate-pulse" />
                        Submit Access Request
                      </button>
                    </>
                  )}
                </form>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
