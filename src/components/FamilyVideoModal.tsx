import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Film, Link2, Trash2, Upload, X } from 'lucide-react';
import { parseSafeVideoEmbed, type FamilyVideoEntry } from '../utils/videoStorage';

interface FamilyVideoModalProps {
  entry: FamilyVideoEntry;
  isNew?: boolean;
  onClose: () => void;
  onSave: (entry: FamilyVideoEntry) => Promise<void>;
  onDelete: (id: string, isDefaultSlot?: boolean) => Promise<void>;
}

const MAX_LOCAL_VIDEO_MB = 120;

export default function FamilyVideoModal({
  entry,
  isNew = false,
  onClose,
  onSave,
  onDelete,
}: FamilyVideoModalProps) {
  const [memberName, setMemberName] = useState(entry.memberName);
  const [relationship, setRelationship] = useState(entry.relationship);
  const [title, setTitle] = useState(entry.title);
  const [date, setDate] = useState(entry.date === 'Open · Ready to record' ? '' : entry.date);
  const [message, setMessage] = useState(entry.message);
  const [sourceMode, setSourceMode] = useState<'upload' | 'link'>(
    entry.videoUrl && !entry.videoBlob ? 'link' : 'upload'
  );
  const [videoUrl, setVideoUrl] = useState(entry.videoUrl || '');
  const [videoBlob, setVideoBlob] = useState<Blob | null>(entry.videoBlob || null);
  const [videoFileName, setVideoFileName] = useState(entry.videoFileName || '');
  const [videoMimeType, setVideoMimeType] = useState(entry.videoMimeType || '');
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isSavingRef = useRef(false);
  isSavingRef.current = isSaving;

  // Lock background page scroll and support Escape key close
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSavingRef.current) onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  // Create and cleanly revoke local blob preview URL
  useEffect(() => {
    if (!videoBlob) {
      setPreviewObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(videoBlob);
    setPreviewObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [videoBlob]);

  const handleFileChange = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Please choose a valid video file (MP4, MOV, or WebM).');
      return;
    }
    if (file.size > MAX_LOCAL_VIDEO_MB * 1024 * 1024) {
      setError(`Video file is larger than ${MAX_LOCAL_VIDEO_MB} MB. Try a shorter clip or paste a link instead.`);
      return;
    }
    setVideoBlob(file);
    setVideoFileName(file.name);
    setVideoMimeType(file.type);
    setVideoUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!memberName.trim()) {
      setError('Please enter the family member’s name.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a title for this video message.');
      return;
    }

    const trimmedUrl = sourceMode === 'link' ? videoUrl.trim() : '';
    if (sourceMode === 'link' && trimmedUrl && !parseSafeVideoEmbed(trimmedUrl)) {
      setError('Please enter a valid https:// video link (YouTube, Vimeo, or direct MP4).');
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        ...entry,
        memberName: memberName.trim(),
        relationship: relationship.trim() || 'Family',
        title: title.trim(),
        date: date.trim() || 'Recorded message',
        message: message.trim(),
        videoBlob: sourceMode === 'upload' ? videoBlob : null,
        videoFileName: sourceMode === 'upload' && videoBlob ? videoFileName : undefined,
        videoMimeType: sourceMode === 'upload' && videoBlob ? videoMimeType : undefined,
        videoUrl: sourceMode === 'link' && trimmedUrl ? trimmedUrl : undefined,
        updatedAt: Date.now(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this video message.');
      setIsSaving(false);
    }
  };

  const handleRemove = async () => {
    setIsSaving(true);
    try {
      await onDelete(entry.id, entry.isDefaultSlot);
      onClose();
    } catch {
      setIsSaving(false);
    }
  };

  const parsedLink = sourceMode === 'link' ? parseSafeVideoEmbed(videoUrl) : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 bg-[#1C1917]/65 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSavingRef.current) onClose();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="family-video-modal-title"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl bg-[#FAF9F5] border border-[#DDD6C9] shadow-2xl my-auto max-h-[92vh] overflow-y-auto"
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-[#FAF9F5] border-b border-[#DDD6C9] px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#787066]">
              Motion Picture · Reel {entry.reelNumber}
            </p>
            <h3
              id="family-video-modal-title"
              className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917]"
            >
              {isNew ? 'Add Family Video' : `Edit ${entry.memberName}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video dialog"
            className="p-2 text-[#635C52] hover:text-[#1C1917] hover:bg-[#F2EEE6] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Source Selector Tabs */}
          <div>
            <div className="inline-flex p-1 bg-[#F2EEE6] border border-[#DDD6C9] mb-4">
              <button
                type="button"
                onClick={() => setSourceMode('upload')}
                className={`inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  sourceMode === 'upload'
                    ? 'bg-[#FAF9F5] text-[#1C1917] shadow-xs'
                    : 'text-[#635C52] hover:text-[#1C1917]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Video File</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('link')}
                className={`inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  sourceMode === 'link'
                    ? 'bg-[#FAF9F5] text-[#1C1917] shadow-xs'
                    : 'text-[#635C52] hover:text-[#1C1917]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Paste Video Link</span>
              </button>
            </div>

            {sourceMode === 'upload' ? (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm,video/*"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />

                {previewObjectUrl ? (
                  <div className="space-y-2">
                    <div className="aspect-video w-full bg-[#1C1917] overflow-hidden">
                      <video
                        src={previewObjectUrl}
                        controls
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#635C52]">
                      <span className="truncate">{videoFileName || 'Uploaded video'}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoBlob(null);
                          setVideoFileName('');
                          setVideoMimeType('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="text-[#8B452F] hover:text-[#6F3523] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Replace video
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full aspect-video border border-dashed border-[#DDD6C9] hover:border-[#8B452F] bg-[#F2EEE6]/65 hover:bg-[#F2EEE6] transition-colors flex flex-col items-center justify-center p-6 text-center cursor-pointer"
                  >
                    <Film className="w-7 h-7 text-[#635C52] mb-3" />
                    <span className="text-sm font-medium text-[#1C1917]">
                      Click to choose a video file
                    </span>
                    <span className="mt-1 text-xs text-[#787066]">
                      MP4, MOV, or WebM · Saved locally in this browser (up to {MAX_LOCAL_VIDEO_MB} MB)
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or https://vimeo.com/..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DDD6C9] text-[#1C1917] placeholder:text-[#787066]/70 focus:outline-none focus:border-[#8B452F]"
                />
                {parsedLink && (
                  <div className="aspect-video w-full bg-[#1C1917] overflow-hidden">
                    {parsedLink.kind === 'iframe' ? (
                      <iframe
                        src={parsedLink.src}
                        title={title || 'Family video preview'}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        src={parsedLink.src}
                        controls
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Metadata Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                Family Member
              </span>
              <input
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="e.g., Gogo, Mom, Uncle"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DDD6C9] text-[#1C1917] focus:outline-none focus:border-[#8B452F]"
              />
            </label>

            <label className="block">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                Relationship
              </span>
              <input
                type="text"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="e.g., Grandmother"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DDD6C9] text-[#1C1917] focus:outline-none focus:border-[#8B452F]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block sm:col-span-2">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                Title
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Blessings on Your Third Birthday"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DDD6C9] text-[#1C1917] focus:outline-none focus:border-[#8B452F]"
              />
            </label>

            <label className="block">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
                Date
              </span>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="e.g., Dec 2026"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DDD6C9] text-[#1C1917] focus:outline-none focus:border-[#8B452F]"
              />
            </label>
          </div>

          <label className="block">
            <span className="block font-mono text-[11px] uppercase tracking-wider text-[#635C52] mb-1.5">
              Message for Tatenda
            </span>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the family message, story, or blessing accompanying this video..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DDD6C9] text-[#1C1917] leading-relaxed focus:outline-none focus:border-[#8B452F] resize-y"
            />
          </label>

          {error && (
            <p className="text-xs text-[#8B452F] font-medium" role="alert">
              {error}
            </p>
          )}

          {/* Action Row */}
          <div className="pt-4 border-t border-[#DDD6C9] flex flex-wrap items-center justify-between gap-3">
            {!isNew && (entry.videoBlob || entry.videoUrl || entry.updatedAt > 0) ? (
              <button
                type="button"
                onClick={handleRemove}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 text-xs text-[#8B452F] hover:text-[#6F3523] font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{entry.isDefaultSlot ? 'Clear Reel' : 'Delete Reel'}</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="px-4 py-2.5 text-xs font-medium text-[#635C52] hover:text-[#1C1917] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 text-xs font-medium bg-[#1C1917] text-[#FAF9F5] hover:bg-[#8B452F] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Saving…' : 'Save Video Message'}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
