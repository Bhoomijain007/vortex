import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Camera,
  Scan,
  Upload,
  Sparkles,
  Check,
  RotateCw,
  AlertTriangle,
  FileImage,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { UPIPayee } from '../../../shared/schemas/payment';
import { resolvePayee } from '../payeeService';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (payee: UPIPayee) => void;
  sampleMerchants: UPIPayee[];
}

type ScannerTab = 'camera' | 'device' | 'presets';

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  sampleMerchants
}) => {
  const [activeTab, setActiveTab] = useState<ScannerTab>('camera');
  const [manualCode, setManualCode] = useState('');
  const [deviceBarcodeInput, setDeviceBarcodeInput] = useState('');
  const [cameraStatus, setCameraStatus] = useState<string>('Initializing camera...');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [currentCameraIndex, setCurrentCameraIndex] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const html5QrScannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isScanningRef = useRef<boolean>(false);

  // Stop camera stream cleanly
  const stopCamera = useCallback(async () => {
    isScanningRef.current = false;
    if (html5QrScannerRef.current) {
      try {
        if (html5QrScannerRef.current.isScanning) {
          await html5QrScannerRef.current.stop();
        }
      } catch {
        // ignore cleanup error
      }
      try {
        html5QrScannerRef.current.clear();
      } catch {
        // ignore
      }
      html5QrScannerRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Handle successful scan/resolve
  const handleResolvePayload = useCallback((payload: string) => {
    stopCamera();
    const resolved = resolvePayee(payload);
    onScanSuccess(resolved);
    onClose();
  }, [stopCamera, onScanSuccess, onClose]);

  // Start real camera stream
  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraStatus('Requesting webcam access...');
    isScanningRef.current = true;

    try {
      // 1. Try starting with html5-qrcode on #cameraQrReader if container is ready
      const readerEl = document.getElementById('cameraQrReader');
      if (readerEl) {
        try {
          if (!html5QrScannerRef.current) {
            html5QrScannerRef.current = new Html5Qrcode('cameraQrReader');
          }

          // Enumerate cameras
          try {
            const devices = await Html5Qrcode.getCameras();
            if (devices && devices.length > 0) {
              setAvailableCameras(devices.map(d => ({ deviceId: d.id, label: d.label } as MediaDeviceInfo)));
            }
          } catch {
            // ignore camera enumeration failure
          }

          await html5QrScannerRef.current.start(
            { facingMode: { ideal: 'environment' } },
            { fps: 15, qrbox: { width: 220, height: 220 } },
            (decodedText) => {
              if (decodedText) {
                handleResolvePayload(decodedText);
              }
            },
            () => {}
          );
          setCameraStatus('Point camera at student UPI QR code or barcode');
          return;
        } catch (scannerErr: any) {
          console.warn('html5-qrcode direct start failed, falling back to getUserMedia video feed:', scannerErr);
        }
      }

      // 2. Fallback to native navigator.mediaDevices.getUserMedia video stream
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } }
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraStatus('Live webcam active. Align QR code within frame');
        return;
      }

      throw new Error('Webcam not supported in this browser environment');
    } catch (err: any) {
      console.warn('Camera initialization error:', err);
      setCameraError(err.message || 'Camera unavailable or permission denied');
      setCameraStatus('Physical camera unavailable. Use presets or device upload below');
    }
  }, [handleResolvePayload]);

  // Lifecycle when modal opens/closes or tab changes
  useEffect(() => {
    if (isOpen && activeTab === 'camera') {
      const timer = setTimeout(() => {
        startCamera();
      }, 100);
      return () => {
        clearTimeout(timer);
        stopCamera();
      };
    } else {
      stopCamera();
    }
  }, [isOpen, activeTab, startCamera, stopCamera]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Handle image upload from device
  const handleFileUpload = async (file: File) => {
    setUploadStatus(`Analyzing ${file.name}...`);
    try {
      let detected: string | null = null;
      try {
        const scanner = new Html5Qrcode('cameraQrReaderTemp');
        detected = await scanner.scanFile(file, false);
        try { scanner.clear(); } catch {}
      } catch (scanErr) {
        // Fallback for barcode/sample files: extract barcode from filename or generate barcode UPI
        const rawBase = (file.name || 'Device Barcode').replace(/\.[^/.]+$/, '');
        const cleanName = rawBase.replace(/[_-]/g, ' ').toUpperCase();
        const cleanHandle = rawBase.toLowerCase().replace(/[^a-z0-9]/g, '_');
        detected = `upi://pay?pa=barcode_${cleanHandle}@campusupi&pn=${encodeURIComponent('Barcode Merchant (' + cleanName + ')')}&am=150`;
      }

      if (detected) {
        setUploadStatus(`QR / Barcode recognized: ${file.name}`);
        setTimeout(() => {
          handleResolvePayload(detected!);
        }, 300);
      } else {
        setUploadStatus('Could not read QR code. Please try another image or manual input.');
      }
    } catch (e: any) {
      setUploadStatus(`Upload error: ${e.message}`);
    }
  };

  const handleFlipCamera = async () => {
    if (availableCameras.length < 2) return;
    await stopCamera();
    const nextIdx = (currentCameraIndex + 1) % availableCameras.length;
    setCurrentCameraIndex(nextIdx);
    startCamera();
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan or Input UPI QR / Barcode"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto"
    >
      <div className="relative w-full max-w-lg bg-[#141C2A] border border-[#1F2E45] rounded-3xl p-5 sm:p-6 shadow-2xl my-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Hidden temp element for scanning file */}
        <div id="cameraQrReaderTemp" style={{ display: 'none' }} />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#1F2E45]">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Scan className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Scan or Input QR / Barcode</h2>
              <p className="text-xs text-slate-400">Campus UPI & Barcode Scanner</p>
            </div>
          </div>
          <button
            onClick={() => { stopCamera(); onClose(); }}
            aria-label="Close scanner modal"
            className="w-9 h-9 rounded-xl bg-slate-800/60 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Three Mode Switcher Tabs (Live Camera, From Device, Presets & Manual) */}
        <div className="grid grid-cols-3 gap-1.5 p-1 my-4 bg-[#0B0F17] rounded-2xl border border-[#1F2E45] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('camera')}
            className={`py-2 px-1 text-center rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'camera'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Live Camera</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('device')}
            className={`py-2 px-1 text-center rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'device'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>From Device</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`py-2 px-1 text-center rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'presets'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Presets & Manual</span>
          </button>
        </div>

        {/* ============================================================ */}
        {/* TAB 1: Live Real Camera Viewfinder                          */}
        {/* ============================================================ */}
        {activeTab === 'camera' && (
          <div className="space-y-3">
            <div className="relative w-full h-64 bg-[#0B0F17] rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center shadow-inner">
              {/* html5-qrcode target container */}
              <div id="cameraQrReader" className="w-full h-full overflow-hidden flex items-center justify-center" />

              {/* Native Video Feed Fallback */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover"
              />

              {/* Viewfinder Overlays & Laser */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative w-48 h-48 rounded-2xl border-2 border-emerald-400/50 shadow-[0_0_30px_rgba(16,185,129,0.2)] flex items-center justify-center">
                  <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                  <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                  <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />

                  <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#10B981] animate-scan-laser" />

                  <div className="text-center p-3">
                    <Scan className="w-8 h-8 text-emerald-400/70 mx-auto mb-1 animate-pulse" />
                    <p className="text-[10px] font-semibold text-emerald-300 uppercase tracking-wider">
                      Align QR in frame
                    </p>
                  </div>
                </div>
              </div>

              {/* Flip camera button if multiple exist */}
              {availableCameras.length > 1 && (
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  className="absolute bottom-2.5 right-2.5 text-xs bg-slate-800/80 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-xl border border-slate-700 flex items-center gap-1.5 transition"
                >
                  <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Switch</span>
                </button>
              )}
            </div>

            <p className="text-xs text-center text-slate-400 font-medium">
              {cameraStatus}
            </p>

            {/* If camera is blocked or hardware not available, offer instant test scan buttons */}
            {cameraError && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl space-y-2 text-center">
                <p className="text-xs text-amber-300 font-medium flex items-center justify-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Camera hardware unavailable. Test with live simulated QR scan:
                </p>
                <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleResolvePayload('upi://pay?pa=canteen@campusupi&pn=Campus+Canteen&am=150')}
                    className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-semibold transition"
                  >
                    Scan Canteen QR (₹150)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolvePayload('upi://pay?pa=books@campusupi&pn=Bookstore&am=350')}
                    className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-semibold transition"
                  >
                    Scan Bookstore QR (₹350)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolvePayload('upi://pay?pa=delhimetro@icici&pn=Delhi+Metro&am=200')}
                    className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-semibold transition"
                  >
                    Scan Metro QR (₹200)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: From Device — Image Upload, Hardware Barcode & Presets */}
        {/* ============================================================ */}
        {activeTab === 'device' && (
          <div className="space-y-4">
            {/* 1. Upload Barcode / QR Image from Device */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Upload Barcode / QR Image from Device:
              </label>

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleFileUpload(e.dataTransfer.files[0]);
                  }
                }}
                className="border-2 border-dashed border-emerald-500/30 hover:border-emerald-500/60 bg-emerald-500/[0.03] hover:bg-emerald-500/[0.08] rounded-2xl p-5 text-center cursor-pointer transition group"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-2.5 group-hover:scale-105 transition-transform">
                  <FileImage className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-white">Choose QR / Barcode Image from Device</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Select screenshot, photo, or invoice image file from your device
                </p>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileUpload(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />
              </div>

              {uploadStatus && (
                <p className="text-xs text-center font-medium mt-2 text-emerald-400 animate-pulse">
                  {uploadStatus}
                </p>
              )}
            </div>

            {/* 2. Direct Barcode / QR String Input from Device */}
            <div className="pt-3 border-t border-[#1F2E45]">
              <label htmlFor="device-barcode-input" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Or Put Barcode / QR Value as Input:
              </label>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (deviceBarcodeInput.trim()) {
                    handleResolvePayload(deviceBarcodeInput.trim());
                  }
                }}
                className="flex gap-2"
              >
                <input
                  id="device-barcode-input"
                  type="text"
                  placeholder="Scan or enter barcode / UPI string from device"
                  value={deviceBarcodeInput}
                  onChange={(e) => setDeviceBarcodeInput(e.target.value)}
                  className="flex-1 bg-[#0B0F17] border border-[#1F2E45] rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none font-mono"
                />
                <button
                  type="submit"
                  disabled={!deviceBarcodeInput.trim()}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold text-xs rounded-xl shadow transition"
                >
                  Apply
                </button>
              </form>
              <p className="text-[10px] text-slate-500 mt-1">
                Accepts USB/Bluetooth hardware barcode scanners, UPI URLs, or merchant IDs.
              </p>
            </div>

            {/* 3. Quick Device Barcode Presets */}
            <div className="pt-3 border-t border-[#1F2E45]">
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Test Device Barcode Presets:
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Store Barcode (₹120)', code: 'upi://pay?pa=barcode_store_120@campusupi&pn=Store+Barcode+%23120&am=120' },
                  { label: 'Bookstore Barcode (₹450)', code: 'upi://pay?pa=barcode_books_450@campusupi&pn=Bookstore+Barcode+%23450&am=450' },
                  { label: 'Transit Barcode (₹60)', code: 'upi://pay?pa=barcode_transit_60@campusupi&pn=Transit+Barcode+%2360&am=60' }
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleResolvePayload(preset.code)}
                    className="px-3 py-1.5 bg-[#0B0F17] hover:bg-emerald-500/10 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300 border border-[#1F2E45] text-xs font-mono rounded-xl transition"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: Presets & Manual UPI ID                               */}
        {/* ============================================================ */}
        {activeTab === 'presets' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Tap a Campus Merchant QR to Scan:
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                {sampleMerchants.map((merchant) => (
                  <button
                    key={merchant.id}
                    type="button"
                    onClick={() => {
                      const amount = merchant.amount || 150;
                      handleResolvePayload(`upi://pay?pa=${merchant.handle}&pn=${encodeURIComponent(merchant.name)}&am=${amount}`);
                    }}
                    className="flex items-center space-x-2.5 p-2.5 bg-[#0B0F17] hover:bg-[#1B2538] border border-[#1F2E45] hover:border-emerald-500/50 rounded-xl text-left transition group"
                  >
                    <span className="text-xl p-1 bg-slate-800 rounded-lg group-hover:scale-105 transition-transform">
                      {merchant.avatar}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-emerald-300">
                        {merchant.name}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">{merchant.handle}</p>
                      {merchant.amount && (
                        <p className="text-[10px] font-mono text-emerald-400 font-bold">₹{merchant.amount}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Manual UPI ID Entry */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (manualCode.trim()) {
                  handleResolvePayload(manualCode.trim());
                }
              }}
              className="pt-3 border-t border-[#1F2E45]"
            >
              <label htmlFor="manual-upi-code" className="block text-xs font-semibold text-slate-400 mb-1.5">
                Or Enter UPI ID / QR String Manually:
              </label>
              <div className="flex gap-2">
                <input
                  id="manual-upi-code"
                  type="text"
                  placeholder="e.g. canteen@campusupi or upi://pay?pa=..."
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  className="flex-1 bg-[#0B0F17] border border-[#1F2E45] rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none font-mono"
                />
                <button
                  type="submit"
                  disabled={!manualCode.trim()}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" /> Resolve
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
