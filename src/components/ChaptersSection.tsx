import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Film, Play, Plus } from 'lucide-react';
import {
  DEFAULT_FAMILY_VIDEO_SLOTS,
  deleteFamilyVideo,
  loadFamilyVideos,
  mergeFamilyVideosWithDefaults,
  parseSafeVideoEmbed,
  saveFamilyVideo,
  type FamilyVideoEntry,
} from '../utils/videoStorage';

const FamilyVideoModal = lazy(() => import('./FamilyVideoModal'));

type ReelFilter = 'all' | 'added' | 'reserved';

function VideoReelFrame({
  entry,
  onOpen,
}: {
  entry: FamilyVideoEntry;
  onOpen: () => void;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!entry.videoBlob) {
      setBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(entry.videoBlob);
    setBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [entry.videoBlob]);

  const parsedEmbed = useMemo(() => parseSafeVideoEmbed(entry.videoUrl), [entry.videoUrl]);

  if (blobUrl) {
    return (
      <div className="relative aspect-video w-full bg-[#1C1917] overflow-hidden">
        <video
          src={blobUrl}
          controls
          playsInline
          preload="metadata"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  if (parsedEmbed) {
    return (
      <div className="relative aspect-video w-full bg-[#1C1917] overflow-hidden">
        {parsedEmbed.kind === 'iframe' ? (
          <iframe
            src={parsedEmbed.src}
            title={`${entry.memberName} — ${entry.title}`}
            loading="lazy"
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            src={parsedEmbed.src}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-contain"
          />
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative aspect-video w-full bg-[#F2EEE6] border border-dashed border-[#DDD6C9] hover:border-[#8B452F] hover:bg-[#ECE7DC] transition-colors flex flex-col items-center justify-center p-6 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B452F]"
      aria-label={`Add video message for ${entry.memberName}`}
    >
      <div className="w-12 h-12 rounded-full border border-[#1C1917]/20 group-hover:border-[#8B452F] group-hover:bg-[#8B452F] flex items-center justify-center transition-colors mb-3">
        <Play className="w-4 h-4 text-[#1C1917] group-hover:text-[#FAF9F5] ml-0.5 transition-colors" />
      </div>
      <span className="font-mono text-[11px] tracking-widest uppercase text-[#635C52] group-hover:text-[#1C1917] transition-colors">
        Add Video &amp; Message
      </span>
      <span className="mt-1 text-xs text-[#787066]">
        Upload MP4 / MOV or paste a link
      </span>
    </button>
  );
}

export default function ChaptersSection() {
  const [reels, setReels] = useState<FamilyVideoEntry[]>(DEFAULT_FAMILY_VIDEO_SLOTS);
  const [filter, setFilter] = useState<ReelFilter>('all');
  const [editing, setEditing] = useState<{ entry: FamilyVideoEntry; isNew?: boolean } | null>(null);

  // Hydrate saved family videos from dedicated IndexedDB store
  useEffect(() => {
    let active = true;
    loadFamilyVideos().then((saved) => {
      if (!active || saved.length === 0) return;
      setReels(mergeFamilyVideosWithDefaults(saved));
    });
    return () => {
      active = false;
    };
  }, []);

  const hasVideo = (entry: FamilyVideoEntry) =>
    Boolean(entry.videoBlob || (entry.videoUrl && entry.videoUrl.trim().length > 0));

  const addedCount = useMemo(() => reels.filter(hasVideo).length, [reels]);
  const reservedCount = reels.length - addedCount;

  const filteredReels = useMemo(() => {
    if (filter === 'added') return reels.filter(hasVideo);
    if (filter === 'reserved') return reels.filter((r) => !hasVideo(r));
    return reels;
  }, [reels, filter]);

  const handleOpenAddNew = () => {
    const nextNum = String(reels.length + 1).padStart(2, '0');
    setEditing({
      isNew: true,
      entry: {
        id: `video-custom-${Date.now()}`,
        reelNumber: nextNum,
        memberName: '',
        relationship: '',
        title: '',
        date: '',
        message: '',
        isDefaultSlot: false,
        updatedAt: Date.now(),
      },
    });
  };

  const handleSaveReel = async (updated: FamilyVideoEntry) => {
    await saveFamilyVideo(updated);
    setReels((prev) => {
      const exists = prev.some((item) => item.id === updated.id);
      if (exists) {
        return prev.map((item) => (item.id === updated.id ? updated : item));
      }
      return [...prev, updated];
    });
  };

  const handleDeleteReel = async (id: string, isDefaultSlot?: boolean) => {
    await deleteFamilyVideo(id);
    setReels((prev) => {
      if (isDefaultSlot) {
        const defaultSlot = DEFAULT_FAMILY_VIDEO_SLOTS.find((s) => s.id === id);
        if (!defaultSlot) return prev;
        return prev.map((item) => (item.id === id ? defaultSlot : item));
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  return (
    <section
      id="chapters"
      className="scroll-mt-14 w-full bg-[#FAF9F5] border-t border-[#DDD6C9] py-20 md:py-28 px-6 md:px-10"
    >
      <div className="max-w-[1200px] mx-auto">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#DDD6C9]">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-widest uppercase text-[#635C52] mb-3">
              Motion Picture
            </p>
            <h2 className="font-display text-4xl md:text-6xl font-medium text-[#1C1917] tracking-tight leading-[1.05] text-balance">
              Chapters
            </h2>
          </div>

          <div className="flex flex-col sm:items-end gap-4">
            <p className="text-[15px] text-[#635C52] max-w-md md:text-right leading-relaxed">
              Video reels and spoken messages recorded by family members for Tatenda to revisit as he grows.
            </p>
            <button
              type="button"
              onClick={handleOpenAddNew}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] bg-[#1C1917] text-[#FAF9F5] text-xs font-medium hover:bg-[#8B452F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Family Video</span>
            </button>
          </div>
        </div>

        {/* Filter & Count Strip */}
        <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6C9]">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F2EEE6] border border-[#DDD6C9] self-start">
            {(
              [
                { id: 'all', label: 'All Reels', count: reels.length },
                { id: 'added', label: 'Added', count: addedCount },
                { id: 'reserved', label: 'Open', count: reservedCount },
              ] as Array<{ id: ReelFilter; label: string; count: number }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#FAF9F5] text-[#1C1917] shadow-xs'
                    : 'text-[#635C52] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
                <span className="ml-1.5 font-mono text-[11px] tabular-nums text-[#787066]">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#635C52] font-mono tabular-nums">
            <Film className="w-3.5 h-3.5 text-[#787066]" />
            <span>
              {addedCount} of {reels.length} family reels recorded
            </span>
          </div>
        </div>

        {/* Family Video Messages Grid */}
        {filteredReels.length === 0 ? (
          <div className="py-16 text-center border-b border-[#DDD6C9]">
            <p className="font-display text-2xl text-[#1C1917]">No reels in this view yet</p>
            <p className="mt-2 text-sm text-[#635C52]">
              Switch back to All Reels or add a new family video message above.
            </p>
          </div>
        ) : (
          <div className="py-12 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12">
            {filteredReels.map((entry) => {
              const filled = hasVideo(entry);
              return (
                <article
                  key={entry.id}
                  className="flex flex-col border-b border-[#DDD6C9] pb-8"
                >
                  <VideoReelFrame
                    entry={entry}
                    onOpen={() => setEditing({ entry })}
                  />

                  <div className="mt-4 flex items-center justify-between gap-3 text-xs font-mono text-[#787066]">
                    <div className="truncate">
                      <span className="tabular-nums text-[#1C1917]">Reel {entry.reelNumber}</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span>{entry.memberName}</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span>{entry.relationship}</span>
                    </div>
                    <span className="shrink-0 tabular-nums">
                      {filled ? entry.date : 'Open'}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-2xl md:text-3xl font-medium text-[#1C1917] tracking-tight">
                    {entry.title}
                  </h3>

                  <p className="mt-2 text-[15px] text-[#635C52] leading-relaxed whitespace-pre-line flex-1">
                    {entry.message || 'Ready for a personal note accompanying this family video.'}
                  </p>

                  <div className="mt-5 flex items-center gap-5">
                    <button
                      type="button"
                      onClick={() => setEditing({ entry })}
                      className="text-xs font-medium uppercase tracking-widest text-[#1C1917] border-b border-[#1C1917] pb-0.5 hover:text-[#8B452F] hover:border-[#8B452F] transition-colors cursor-pointer"
                    >
                      {filled ? 'Edit Video & Message' : 'Add Video & Message'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Family Video Upload & Message Editor Modal */}
      <AnimatePresence>
        {editing && (
          <Suspense fallback={null}>
            <FamilyVideoModal
              entry={editing.entry}
              isNew={editing.isNew}
              onClose={() => setEditing(null)}
              onSave={handleSaveReel}
              onDelete={handleDeleteReel}
            />
          </Suspense>
        )}
      </AnimatePresence>
    </section>
  );
}
