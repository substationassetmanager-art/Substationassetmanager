import { useState } from 'react';
import { UserAccount, SignupRequest } from '../types';
import { Users, Trash2, Key, Check, X, Clock, UserCheck } from 'lucide-react';

interface AdminPanelProps {
  currentUser: UserAccount;
  users: UserAccount[];
  signupRequests: SignupRequest[];
  onApproveRequest: (requestId: string, role: 'editor' | 'viewer') => void;
  onDeclineRequest: (requestId: string) => void;
  onDeleteEditor: (userId: string) => void;
  onResetPassword: (userId: string, newPass: string) => void;
}

export default function AdminPanel({
  currentUser,
  users,
  signupRequests = [],
  onApproveRequest,
  onDeclineRequest,
  onDeleteEditor,
  onResetPassword,
}: AdminPanelProps) {
  const [successMsg, setSuccessMsg] = useState('');
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  if (currentUser.role !== 'admin') {
    return (
      <div className="bg-red-500/10 border border-red-500/20 p-6 rounded-lg text-red-400">
        <h3 className="font-bold mb-2 flex items-center gap-1.5 font-mono text-sm uppercase">
          ⚠️ Admin Rights Required
        </h3>
        <p className="text-sm text-slate-300">
          Only the main administrator <b>Lokesh Garg</b> has permission to access the User Management panel.
        </p>
      </div>
    );
  }

  const handleApprove = (request: SignupRequest, role: 'editor' | 'viewer') => {
    onApproveRequest(request.id, role);
    setSuccessMsg(`Approved "${request.username}" as a system ${role} successfully!`);
  };

  const handleDecline = (request: SignupRequest) => {
    onDeclineRequest(request.id);
    setSuccessMsg(`Declined and removed the signup request for "${request.username}".`);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md font-sans">
      <div className="flex items-center gap-2 mb-6 pb-4 border-b border-slate-800">
        <Users className="w-5 h-5 text-amber-500" />
        <div>
          <h2 className="text-lg font-bold text-white">User Management</h2>
          <p className="text-slate-400 text-xs">Authorize system approvals and view registered system editors and viewers.</p>
        </div>
      </div>

      {successMsg && (
        <div className="mb-6 p-4 text-emerald-400 text-xs bg-emerald-950/30 border border-emerald-900/30 rounded-xl flex items-center justify-between gap-2 animate-in fade-in duration-200">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="text-slate-450 hover:text-white cursor-pointer font-mono text-xs">
            ×
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Pending Signup Requests Approvals Panel */}
        <div className="lg:col-span-1 bg-slate-950 p-5 rounded-lg border border-slate-850 h-fit space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-orange-400 animate-pulse" />
              Pending Requests ({signupRequests.length})
            </h3>
          </div>

          {signupRequests.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-2 border border-white/[0.02] bg-slate-900/10 rounded-xl">
              <UserCheck className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-slate-400 text-xs font-semibold">No Pending Requests</p>
              <p className="text-slate-500 text-[10px] font-sans leading-relaxed">
                All signup requests have been reviewed and approved. New requests will appear here when submitted.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
              {signupRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-slate-900/50 border border-white/5 hover:border-white/10 rounded-xl p-3.5 space-y-3 transition-all"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-bold text-white text-xs">{req.username}</div>
                      <div className="text-[9px] text-slate-500 font-mono mt-0.5">
                        Requested: {new Date(req.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleApprove(req, 'viewer')}
                      className="py-1.5 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 hover:border-emerald-500/40 rounded-lg text-[9px] font-extrabold tracking-wider uppercase transition-all cursor-pointer flex items-center justify-center gap-1 font-mono"
                    >
                      <Check className="w-3 h-3" />
                      Viewer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(req, 'editor')}
                      className="py-1.5 bg-sky-600/10 hover:bg-sky-600/20 text-sky-400 border border-sky-500/20 hover:border-sky-500/40 rounded-lg text-[9px] font-extrabold tracking-wider uppercase transition-all cursor-pointer flex items-center justify-center gap-1 font-mono"
                    >
                      <Check className="w-3 h-3" />
                      Editor
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmModal({
                        isOpen: true,
                        title: 'DECLINE SIGNUP REQUEST',
                        message: `Are you sure you want to decline and remove the request from "${req.username}"? They will not be able to log in.`,
                        onConfirm: () => {
                          handleDecline(req);
                          setConfirmModal(null);
                        }
                      });
                    }}
                    className="w-full py-1.5 bg-red-600/5 hover:bg-red-600/15 text-red-400 border border-red-500/15 rounded-lg text-[9px] font-bold uppercase transition-all cursor-pointer flex items-center justify-center gap-1 font-mono"
                  >
                    <X className="w-3 h-3" />
                    Decline Request
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right columns: Editors table */}
        <div className="lg:col-span-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-4 font-mono">
            Active Registered Users
          </h3>

          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/40 text-[10px] uppercase font-mono tracking-wider text-slate-400">
                  <th className="py-3 px-4">User Details</th>
                  <th className="py-3 px-4">System Role</th>
                  <th className="py-3 px-4">Active Password Hash</th>
                  <th className="py-3 px-4 text-right">Operations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-xs">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-900/10">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      <div>{user.username}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Joined: {new Date(user.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${
                          user.role === 'admin'
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                            : user.role === 'editor'
                            ? 'bg-sky-500/10 border-sky-500/30 text-sky-400'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-medium'
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono font-bold tracking-widest bg-slate-950/20 select-all">
                      {user.passwordHash}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {user.id === 'admin_lokesh' ? (
                        <span className="text-[10px] font-mono text-slate-600 uppercase pr-2">System Primary</span>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setConfirmModal({
                                isOpen: true,
                                title: 'RESET PASSWORD',
                                message: `Are you sure you want to reset the password for "${user.username}" to the default standard format "${user.username}@1234"?`,
                                onConfirm: () => {
                                  onResetPassword(user.id, `${user.username}@1234`);
                                  setSuccessMsg(`Password for user "${user.username}" was reset successfully to "${user.username}@1234".`);
                                  setConfirmModal(null);
                                }
                              });
                            }}
                            title="Reset Password to default"
                            className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-slate-900 rounded transition-colors"
                          >
                            <Key className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setConfirmModal({
                                isOpen: true,
                                title: 'REVOKE ACCESS',
                                message: `Are you absolutely sure you want to permanently delete the account for editor/viewer "${user.username}"? They will lose access to the system registrar.`,
                                onConfirm: () => {
                                  onDeleteEditor(user.id);
                                  setSuccessMsg(`De-authorized and fully removed user account "${user.username}".`);
                                  setConfirmModal(null);
                                }
                              });
                            }}
                            title="Delete Account"
                            className="p-1.5 text-slate-400 hover:text-red-550 hover:bg-slate-900 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* CUSTOM CONFIRMATION DIALOG */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="backdrop-blur-xl bg-slate-900/90 border border-amber-500/30 rounded-2xl w-full max-w-md p-6 relative animate-in fade-in zoom-in-95 duration-150 shadow-2xl">
            <h3 className="text-sm font-extrabold text-amber-500 uppercase tracking-widest font-mono mb-3 flex items-center gap-2">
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
                className="px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-450 text-white rounded-xl text-xs font-bold tracking-wider transition-colors cursor-pointer shadow-lg shadow-amber-900/30"
              >
                Yes, Proceed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
