import React from 'react';
import { Bell, X, AlertTriangle, Info, CheckCircle2, RefreshCw, AlertOctagon } from 'lucide-react';

interface NoticesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  primaryColor: string;
  maintenanceEnabled?: boolean;
  onDeactivateMaintenance?: () => void;
  onNavigateMaintenance?: () => void;
}

export const NoticesDrawer: React.FC<NoticesDrawerProps> = ({
  isOpen,
  onClose,
  primaryColor,
  maintenanceEnabled = false,
  onDeactivateMaintenance,
  onNavigateMaintenance,
}) => {
  if (!isOpen) return null;

  const totalNotices = 3 + (maintenanceEnabled ? 1 : 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm animate-fade-in">
      <div 
        className="w-full max-w-md h-full bg-slate-900/90 backdrop-blur-2xl border-l border-white/10 p-6 flex flex-col shadow-2xl overflow-hidden"
        style={{ borderLeftColor: `${primaryColor}40` }}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div 
              className="p-2 rounded-xl text-white shadow-lg"
              style={{ backgroundColor: primaryColor }}
            >
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Admin Notices Drawer</h3>
              <p className="text-xs text-slate-400">All intrusive dashboard alerts centralized here</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 my-4 text-xs font-medium">
          <span className="px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 font-semibold">
            {totalNotices} Active
          </span>
          <span className="text-slate-400">• Notice Cleaner Enabled</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {/* Critical Maintenance Mode Notice */}
          {maintenanceEnabled && (
            <div className="p-4 rounded-xl bg-red-500/20 border border-red-500/50 shadow-lg relative group transition-all">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0 shadow-md">
                  <AlertOctagon className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-black text-red-400 uppercase tracking-wider">Maintenance Mode (503)</h4>
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-red-600 text-white shadow-sm">CRITICAL</span>
                  </div>
                  <p className="text-xs text-red-200 mt-1 font-medium">
                    Maintenance mode is currently active. Public visitors receive HTTP 503. Only logged-in administrators can access the site.
                  </p>
                  <div className="flex items-center gap-2 mt-3">
                    {onDeactivateMaintenance && (
                      <button
                        onClick={onDeactivateMaintenance}
                        className="px-3 py-1 bg-white hover:bg-red-50 text-red-700 text-xs font-black rounded-lg shadow-sm transition-all"
                      >
                        Deactivate Now
                      </button>
                    )}
                    {onNavigateMaintenance && (
                      <button
                        onClick={() => {
                          onNavigateMaintenance();
                          onClose();
                        }}
                        className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg transition-all"
                      >
                        Settings
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* Notice item 1: Warning */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 relative group hover:bg-amber-500/15 transition-all">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">Search Engine Status</h4>
                  <span className="text-[10px] text-slate-400">Settings → Reading</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Search engines are currently discouraged from indexing this site. Remember to enable public indexing before launch.
                </p>
              </div>
            </div>
          </div>

          {/* Notice item 2: Info */}
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/25 relative group hover:bg-blue-500/15 transition-all">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-blue-300 uppercase tracking-wider">WooCommerce Cache</h4>
                  <span className="text-[10px] text-slate-400">System</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  New product attributes were registered. Object cache will be pruned automatically at midnight.
                </p>
              </div>
            </div>
          </div>

          {/* Notice item 3: Success */}
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 relative group hover:bg-emerald-500/15 transition-all">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Security Hardening Active</h4>
                  <span className="text-[10px] text-slate-400">Protection</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Custom login URL is shielding <code>/wp-login.php</code> with automatic 404 cloaking.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between">
          <button 
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            Dismiss All
          </button>
          <span className="text-[11px] text-slate-500 flex items-center gap-1">
            <RefreshCw className="w-3 h-3 animate-spin" /> Auto-syncing notices
          </span>
        </div>
      </div>
    </div>
  );
};
