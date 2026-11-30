import React, { useState, useEffect } from 'react';
import { X, Camera, Scan, Sparkles, Check } from 'lucide-react';
import { UPIPayee } from '../../../../shared/schemas/payment';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (payee: UPIPayee) => void;
  sampleMerchants: UPIPayee[];
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  sampleMerchants
}) => {
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(true);
  const [scanningStatus, setScanningStatus] = useState<string>('Align QR code within the frame');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSimulateScan = (merchant: UPIPayee) => {
    setScanningStatus(`Identified: ${merchant.name}...`);
    setTimeout(() => {
      onScanSuccess(merchant);
      onClose();
    }, 400);
  };

  const handleManualResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;

    // Call resolve endpoint or generate dynamic payee
    const handle = manualCode.trim().toLowerCase();
    const existing = sampleMerchants.find(m => m.handle.toLowerCase() === handle);
    if (existing) {
      handleSimulateScan(existing);
    } else {
      const dynamicPayee: UPIPayee = {
        id: `payee_${Date.now()}`,
        name: handle.split('@')[0].toUpperCase(),
        handle: handle.includes('@') ? handle : `${handle}@upi`,
        avatar: '🏪',
        verified: true,
        category_id: 'uncategorized',
        suggested_reasons: ['Student Expense', 'Campus Purchase']
      };
      handleSimulateScan(dynamicPayee);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan UPI QR Code"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
    >
      <div className="relative w-full max-w-lg bg-[#141C2A] border border-[#1F2E45] rounded-3xl p-6 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#1F2E45]">
          <div className="flex items-center space-x-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Scan className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Scan Student QR Code</h2>
              <p className="text-xs text-slate-400">Simulated Campus Camera Viewfinder</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close scanner modal"
            className="w-10 h-10 rounded-xl bg-slate-800/60 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors focus:ring-2 focus:ring-emerald-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder Area */}
        <div className="relative my-5 h-64 bg-[#0B0F17] rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
          {/* Simulated Camera Grain & Background */}
          <div
            className={`absolute inset-0 bg-gradient-to-b from-slate-900/60 via-emerald-950/20 to-slate-900/80 transition-opacity ${
              cameraActive ? 'opacity-100' : 'opacity-20'
            }`}
          />
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#10B981_1px,transparent_1px)] [background-size:16px_16px]" />

          {/* Scanner Viewfinder Box */}
          <div className="relative w-48 h-48 rounded-2xl border-2 border-emerald-400/50 flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.15)]">
            {/* Viewfinder Corners */}
            <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
            <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
            <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
            <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />

            {/* Animated Laser Scanning Line */}
            {cameraActive && (
              <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#10B981] animate-scan-laser" />
            )}

            <div className="text-center p-3">
              <Scan className="w-10 h-10 text-emerald-400/60 mx-auto mb-2 animate-pulse" />
              <p className="text-[11px] font-medium text-emerald-300/80 uppercase tracking-wider">
                {scanningStatus}
              </p>
            </div>
          </div>

          {/* Camera Controls Toggle */}
          <button
            type="button"
            onClick={() => setCameraActive(!cameraActive)}
            className="absolute bottom-3 right-3 text-xs bg-slate-800/80 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg flex items-center gap-1.5 border border-slate-700 transition"
          >
            <Camera className="w-3.5 h-3.5 text-emerald-400" />
            {cameraActive ? 'Camera On' : 'Camera Paused'}
          </button>
        </div>

        {/* Quick QR Targets for Simulation */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Tap a Campus Merchant QR to Scan:
          </label>
          <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
            {sampleMerchants.map(merchant => (
              <button
                key={merchant.id}
                type="button"
                onClick={() => handleSimulateScan(merchant)}
                className="flex items-center space-x-2.5 p-2.5 bg-[#0B0F17] hover:bg-[#1B2538] border border-[#1F2E45] hover:border-emerald-500/50 rounded-xl text-left transition-all group"
              >
                <span className="text-xl p-1 bg-slate-800 rounded-lg group-hover:scale-110 transition-transform">
                  {merchant.avatar}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-200 truncate group-hover:text-emerald-300">
                    {merchant.name}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">{merchant.handle}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Manual UPI ID Entry */}
        <form onSubmit={handleManualResolve} className="mt-4 pt-4 border-t border-[#1F2E45]">
          <label htmlFor="manual-upi" className="block text-xs font-semibold text-slate-400 mb-1.5">
            Or Enter UPI ID / QR String Manually:
          </label>
          <div className="flex gap-2">
            <input
              id="manual-upi"
              type="text"
              placeholder="e.g. canteen@campusupi or upi://pay?pa=..."
              value={manualCode}
              onChange={e => setManualCode(e.target.value)}
              className="flex-1 bg-[#0B0F17] border border-[#1F2E45] rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!manualCode.trim()}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" /> Resolve
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
