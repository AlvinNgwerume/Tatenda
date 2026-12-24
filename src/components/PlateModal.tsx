import { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { X, Upload, Camera, Pencil, Trash2, Check, ArrowLeft } from 'lucide-react';
import { compressImageFile } from '../utils/storage';
import type { MonographPlate } from '../types';

interface PlateModalProps {
  plate: MonographPlate;
  initialMode?: 'view' | 'edit';
  onClose: () => void;
  onSave: (
    plateIndex: number,
    updates: {
      label: string;
      title: string;
      date: string;
      location: string;
      note: string;
      detail: string;
      image: string | null;
    }
  ) => Promise<void> | void;
  onRevertDefault?: (plateIndex: number) => Promise<void> | void;
}

export default function PlateModal({
  plate,
  initialMode,
  onClose,
  onSave,
  onRevertDefault,
}: PlateModalProps) {
  const [mode, setMode] = useState<'view' | 'edit'>(
    initialMode ?? (plate.image ? 'view' : 'edit')
  );

  // Editable draft state
  const [label, setLabel] = useState(plate.label);
  const [title, setTitle] = useState(plate.image ? plate.title : plate.isAnnualMilestone ? `Year ${plate.ageYear}` : `Plate ${plate.label}`);
  const [date, setDate] = useState(plate.date === 'Open slot' ? '' : plate.date);
  const [location, setLocation] = useState(plate.location === 'To be added' ? '' : plate.location);
  const [note, setNote] = useState(plate.image ? plate.note : '');
  const [detail, setDetail] = useState(plate.detail ?? '');
  const [draftImage, setDraftImage] = useState<string | null>(plate.image);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Optional live camera capture state (carried forward from original IntroScreen)
  const [useCamera, setUseCamera] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isMountedRef = useRef(true);
  const isSavingRef = useRef(false);
  isSavingRef.current = isSaving;
  const cameraReqIdRef = useRef(0);

  const stopCamera = () => {
    cameraReqIdRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setUseCamera(false);
  };

  useEffect(() => {
    isMountedRef.current = true;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSavingRef.current) {
        stopCamera();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      isMountedRef.current = false;
      window.removeEventListener('keydown', onKey);
      stopCamera();
    };
  }, [onClose]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    setErrorMsg(null);
    try {
      const compressed = await compressImageFile(file, 1200, 0.86);
      setDraftImage(compressed);
    } catch {
      setErrorMsg('Could not process that image. Please try another file.');
    }
  };

  const startCamera = async () => {
    setErrorMsg(null);
    stopCamera();
    const reqId = ++cameraReqIdRef.current;
    try {
      setUseCamera(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (!isMountedRef.current || reqId !== cameraReqIdRef.current || !videoRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      void videoRef.current.play().catch(() => {});
    } catch {
      if (isMountedRef.current && reqId === cameraReqIdRef.current) {
        setUseCamera(false);
        setErrorMsg('Camera access is unavailable on this device. Please upload a photo instead.');
      }
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const srcW = videoRef.current.videoWidth || 640;
    const srcH = videoRef.current.videoHeight || 480;
    const scale = Math.min(1, 1200 / Math.max(srcW, srcH));
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));
    canvasRef.current.width = w;
    canvasRef.current.height = h;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, w, h);
      setDraftImage(canvasRef.current.toDataURL('image/jpeg', 0.86));
      stopCamera();
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onSave(plate.index, {
        label: label.trim() || plate.label,
        title: title.trim() || plate.title,
        date: date.trim() || 'Recorded memory',
        location: location.trim() || 'Family Archive',
        note: note.trim() || 'Preserved in the monograph archive.',
        detail: detail.trim(),
        image: draftImage,
      });
      onClose();
    } catch {
      setErrorMsg('Unable to save this entry locally.');
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 md:p-12"
      role="dialog"
      aria-modal="true"
      aria-label={`${plate.label} archival plate`}
    >
      {/* Dim backdrop click listener */}
      <div
        className="absolute inset-0 bg-[#1C1917]/45"
        onClick={() => {
          if (isSavingRef.current) return;
          stopCamera();
          onClose();
        }}
      />

      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 18 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 14 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-6xl max-h-[90vh] bg-[#FAF9F5] border border-[#DDD6C9] shadow-[0_24px_80px_rgba(28,25,23,0.22)] flex flex-col md:flex-row overflow-hidden"
      >
        {/* Top-right Close */}
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-30 p-2.5 bg-[#FAF9F5] border border-[#DDD6C9] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FAF9F5] hover:border-[#1C1917] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Column: Photograph / Upload Canvas */}
        <div
          className={`w-full md:w-[46%] min-h-[280px] md:min-h-[580px] bg-[#F2EEE6] flex-shrink-0 relative overflow-hidden flex flex-col ${
            mode === 'edit' && isDraggingFile ? 'ring-2 ring-inset ring-[#8B452F]' : ''
          }`}
          onDragOver={(e) => {
            if (mode !== 'edit') return;
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            if (mode !== 'edit') return;
            e.preventDefault();
            setIsDraggingFile(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          {useCamera ? (
            <div className="relative flex-1 flex flex-col bg-[#1C1917]">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover flex-1"
              />
              <div className="absolute bottom-5 inset-x-0 flex items-center justify-center gap-3 px-4">
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FAF9F5] text-[#1C1917] text-xs font-medium uppercase tracking-widest hover:bg-[#F2EEE6] cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capture</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2.5 border border-[#FAF9F5]/60 text-[#FAF9F5] text-xs font-medium uppercase tracking-widest hover:bg-black/40 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : draftImage ? (
            <div className="relative w-full h-full flex-1 group overflow-hidden">
              <img
                src={draftImage}
                alt={title || plate.label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-[center_30%] transition-transform duration-[18s] ease-linear group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-6 flex items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-widest text-[#FAF9F5]/80">
                    {plate.accession}
                  </span>
                  <div className="font-display text-3xl text-[#FAF9F5] leading-none mt-1">
                    {mode === 'edit' ? label || plate.label : plate.label}
                  </div>
                </div>
                {mode === 'edit' && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-[#FAF9F5] text-[#1C1917] text-xs font-medium hover:bg-[#F2EEE6] transition-colors cursor-pointer"
                  >
                    Replace
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center border-b md:border-b-0 md:border-r border-[#DDD6C9]">
              <span className="font-mono text-xs tracking-widest uppercase text-[#787066] mb-3">
                {plate.accession} · Reserved Frame
              </span>
              <span className="font-display text-7xl text-[#1C1917]/25 leading-none mb-6">
                {label || plate.label}
              </span>
              <p className="text-sm text-[#635C52] max-w-xs mb-6 leading-relaxed">
                Drop a portrait here, choose from your device, or capture a new frame with your camera.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1C1917] text-[#FAF9F5] text-xs font-medium uppercase tracking-widest hover:bg-[#8B452F] transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Photo</span>
                </button>
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#1C1917] text-[#1C1917] text-xs font-medium uppercase tracking-widest hover:bg-[#1C1917] hover:text-[#FAF9F5] transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Camera</span>
                </button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Right Column: Essay View OR Memory Editor Form */}
        <div className="w-full md:w-[54%] p-6 sm:p-10 md:p-14 overflow-y-auto flex flex-col justify-center">
          {mode === 'view' ? (
            <div>
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-[#635C52] uppercase tracking-wider mb-3">
                <span className="tabular-nums">{plate.accession}</span>
                <span aria-hidden="true">·</span>
                <span>{plate.label}</span>
                <span aria-hidden="true">·</span>
                <span>{plate.date}</span>
              </div>

              <h2 className="font-display text-4xl md:text-5xl font-medium text-[#1C1917] tracking-tight leading-[1.06] text-balance mb-3">
                {plate.title}
              </h2>

              {plate.subtitle && (
                <p className="font-display italic text-xl text-[#635C52] mb-7">
                  {plate.subtitle}
                </p>
              )}

              <div className="border-t border-[#DDD6C9] pt-6 mb-8">
                <p className="text-[15px] md:text-base text-[#1C1917]/90 leading-[1.78] max-w-prose whitespace-pre-line">
                  {plate.note}
                </p>
                {plate.detail && (
                  <p className="mt-4 text-sm text-[#635C52] leading-relaxed italic">
                    {plate.detail}
                  </p>
                )}
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-[#DDD6C9] mb-8">
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[#787066] mb-1">
                    Setting
                  </dt>
                  <dd className="text-sm text-[#1C1917]">{plate.location}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[#787066] mb-1">
                    Archival Medium
                  </dt>
                  <dd className="text-sm text-[#1C1917]">
                    {plate.medium || 'Personal archive upload'}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMode('edit')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1C1917] text-[#FAF9F5] text-xs font-medium uppercase tracking-widest hover:bg-[#8B452F] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Entry</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#DDD6C9] text-[#1C1917] text-xs font-medium uppercase tracking-widest hover:border-[#1C1917] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Monograph</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <p className="font-mono text-xs tracking-widest uppercase text-[#8B452F] mb-1">
                  {plate.image ? 'Update Archival Plate' : 'Add Future Memory'}
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-medium text-[#1C1917]">
                  {plate.accession} · {label || plate.label}
                </h2>
              </div>

              {errorMsg && (
                <div className="px-4 py-2.5 bg-[#8B452F]/10 border border-[#8B452F]/35 text-xs text-[#6F3523]">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                    Globe Label
                  </label>
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    maxLength={14}
                    placeholder="e.g. @4"
                    className="w-full px-3 py-2 bg-white border border-[#DDD6C9] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                    Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. First Day of Preschool"
                    className="w-full px-3 py-2 bg-white border border-[#DDD6C9] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                    Date / Age
                  </label>
                  <input
                    type="text"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    placeholder="e.g. October 2027 · Age 4"
                    className="w-full px-3 py-2 bg-white border border-[#DDD6C9] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Back Porch, Morning Light"
                    className="w-full px-3 py-2 bg-white border border-[#DDD6C9] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                  Documentary Note
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={4}
                  placeholder="Write what happened in this frame, what he said, or what you want to remember years from now..."
                  className="w-full px-3 py-2 bg-white border border-[#DDD6C9] text-sm text-[#1C1917] leading-relaxed focus:outline-none focus:border-[#1C1917] resize-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                  Optional Footnote (height, favorite toy, song)
                </label>
                <input
                  type="text"
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  placeholder="e.g. Favorite book: Blueberries for Sal"
                  className="w-full px-3 py-2 bg-white border border-[#DDD6C9] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                />
              </div>

              <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#DDD6C9]">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1C1917] text-[#FAF9F5] text-xs font-medium uppercase tracking-widest hover:bg-[#8B452F] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{isSaving ? 'Saving...' : 'Save to Archive'}</span>
                  </button>

                  {draftImage && (
                    <button
                      type="button"
                      onClick={() => setDraftImage(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#635C52] hover:text-[#8B452F] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Photo</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {plate.isCustom && onRevertDefault && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onRevertDefault(plate.index);
                        onClose();
                      }}
                      className="text-xs text-[#787066] hover:text-[#1C1917] underline underline-offset-4 cursor-pointer"
                    >
                      Reset Slot
                    </button>
                  )}

                  {plate.image && (
                    <button
                      type="button"
                      onClick={() => setMode('view')}
                      className="text-xs text-[#635C52] hover:text-[#1C1917] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
