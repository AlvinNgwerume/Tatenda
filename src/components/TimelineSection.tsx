import { useState, useMemo } from 'react';
import { Plus, Download, RotateCcw, ArrowUpRight, Compass } from 'lucide-react';
import type { MonographPlate } from '../types';

interface TimelineSectionProps {
  plates: MonographPlate[];
  onSelectPlate: (plate: MonographPlate) => void;
  onFocusOnSphere: (plateIndex: number) => void;
  onResetArchive: () => void;
}

type TimelineFilter = 'all' | 'recorded' | 'open';

export default function TimelineSection({
  plates,
  onSelectPlate,
  onFocusOnSphere,
  onResetArchive,
}: TimelineSectionProps) {
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [confirmingReset, setConfirmingReset] = useState(false);

  // Annual milestone timeline entries: Birth, @1, @2, @3, @4 ... @18
  const annualMilestones = useMemo(() => {
    return plates
      .filter((p) => p.isAnnualMilestone)
      .sort((a, b) => a.ageYear - b.ageYear);
  }, [plates]);

  const recordedCount = annualMilestones.filter((p) => Boolean(p.image)).length;
  const totalSpherePlates = plates.length;
  const totalSphereRecorded = plates.filter((p) => Boolean(p.image)).length;

  const filteredMilestones = useMemo(() => {
    if (filter === 'recorded') return annualMilestones.filter((p) => Boolean(p.image));
    if (filter === 'open') return annualMilestones.filter((p) => !p.image);
    return annualMilestones;
  }, [annualMilestones, filter]);

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      title: 'Tatenda Ngwerume — Documentary Monograph',
      recordedCount: totalSphereRecorded,
      totalPlates: totalSpherePlates,
      plates: plates
        .filter((p) => p.isHighlighted || p.isCustom || p.image)
        .map((p) => ({
          index: p.index,
          accession: p.accession,
          label: p.label,
          title: p.title,
          date: p.date,
          location: p.location,
          note: p.note,
          detail: p.detail,
          hasCustomImage: Boolean(p.isCustom && p.image),
        })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monograph-index-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const scrollToStackCard = (plateId: string) => {
    const el = document.getElementById(`timeline-card-${plateId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <section
      id="timeline"
      className="scroll-mt-14 w-full bg-[#F2EEE6]/55 border-t border-[#DDD6C9] py-20 md:py-28 px-5 md:px-10"
    >
      <div className="max-w-[1040px] mx-auto">
        {/* Header & Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[#DDD6C9]">
          <div className="max-w-xl">
            <p className="font-mono text-xs tracking-widest uppercase text-[#635C52] mb-3">
              Part II · Rolling Archive Deck
            </p>
            <h2 className="font-display text-4xl md:text-6xl font-medium text-[#1C1917] tracking-tight leading-[1.05] text-balance">
              Timeline
            </h2>
            <p className="text-[15px] text-[#635C52] mt-4 leading-relaxed">
              Scroll downward to roll each year from Birth to @18 onto the stack. Every photograph added here updates the corresponding curved frame on the 3D sphere automatically.
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-4">
            <div className="font-mono text-xs text-[#635C52] tabular-nums">
              {recordedCount} of {annualMilestones.length} annual milestones · {totalSphereRecorded} / {totalSpherePlates} sphere plates
            </div>

            {/* Clean interactive segmented filter */}
            <div className="inline-flex items-center p-1 bg-[#FAF9F5] border border-[#DDD6C9]">
              {(
                [
                  { id: 'all', label: 'All Years' },
                  { id: 'recorded', label: `Recorded (${recordedCount})` },
                  { id: 'open', label: `Open (${annualMilestones.length - recordedCount})` },
                ] as Array<{ id: TimelineFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#1C1917] text-[#FAF9F5]'
                      : 'text-[#635C52] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Thin Hairline Archive Progress Indicator */}
        <div className="w-full h-1 bg-[#DDD6C9]/60 mb-6 overflow-hidden">
          <div
            className="h-full w-full bg-[#8B452F] origin-left transition-transform duration-500 ease-out"
            style={{
              transform: `scaleX(${Math.max(0.04, recordedCount / Math.max(1, annualMilestones.length))})`,
            }}
          />
        </div>

        {/* Quick Scroll Jump Rail from Birth to @18 */}
        {filteredMilestones.length > 0 && (
          <div
            aria-label="Jump to milestone card"
            className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-8"
          >
            {filteredMilestones.map((plate) => {
              const isRecorded = Boolean(plate.image);
              return (
                <button
                  key={plate.id}
                  type="button"
                  onClick={() => scrollToStackCard(plate.id)}
                  className={`px-2.5 py-1 font-mono text-[11px] whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    isRecorded
                      ? 'bg-[#1C1917] text-[#FAF9F5] border-[#1C1917] hover:bg-[#8B452F] hover:border-[#8B452F]'
                      : 'bg-[#FAF9F5] text-[#635C52] border-[#DDD6C9] hover:border-[#1C1917] hover:text-[#1C1917]'
                  }`}
                >
                  {plate.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Vertical Card Rolling Stack (Birth -> @18) */}
        {filteredMilestones.length === 0 ? (
          <div className="py-16 text-center border border-dashed border-[#DDD6C9] bg-[#FAF9F5]">
            <p className="font-display text-2xl text-[#635C52]">
              No milestones match this filter yet.
            </p>
          </div>
        ) : (
          <div className="relative flex flex-col gap-10 md:gap-12 pb-16">
            {filteredMilestones.map((plate, idx) => {
              const isRecorded = Boolean(plate.image);
              // Gentle repeating stack stagger so cards roll cleanly on top of each other
              // without overflowing short laptop viewports
              const stackLayer = idx % 5;
              const stickyTopPx = 76 + stackLayer * 14;
              const totalCount = filteredMilestones.length;
              const cardIndexLabel = `${String(idx + 1).padStart(2, '0')} / ${String(
                totalCount
              ).padStart(2, '0')}`;

              return (
                <div
                  key={plate.id}
                  id={`timeline-card-${plate.id}`}
                  className="sticky scroll-mt-24"
                  style={{
                    top: `${stickyTopPx}px`,
                    zIndex: idx + 1,
                  }}
                >
                  <article
                    className={`w-full grid grid-cols-1 md:grid-cols-12 border overflow-hidden transition-shadow duration-300 ${
                      isRecorded
                        ? 'bg-[#FAF9F5] border-[#CFC6B6] shadow-[0_8px_24px_rgba(28,25,23,0.09)]'
                        : 'bg-[#F6F3EC] border-[#DDD6C9] shadow-[0_6px_18px_rgba(28,25,23,0.06)]'
                    }`}
                  >
                    {/* Subtle Top Index Strip Inside Each Rolled Card */}
                    <div
                      className={`md:col-span-12 flex items-center justify-between px-5 sm:px-7 py-3 border-b text-[11px] font-mono tabular-nums ${
                        isRecorded
                          ? 'bg-[#1C1917] text-[#FAF9F5] border-[#1C1917]'
                          : 'bg-[#ECE7DC] text-[#635C52] border-[#DDD6C9]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="tracking-widest uppercase">{plate.label}</span>
                        <span aria-hidden="true" className="opacity-50">
                          ·
                        </span>
                        <span className="opacity-80">{plate.accession}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="opacity-80 hidden sm:inline">
                          {isRecorded ? plate.date : 'Awaiting entry'}
                        </span>
                        <span>{cardIndexLabel}</span>
                      </div>
                    </div>

                    {/* Left Column: Portrait or Open Frame */}
                    <div className="md:col-span-5 bg-[#EAE5DA] relative">
                      <button
                        type="button"
                        onClick={() => onSelectPlate(plate)}
                        className="group relative block w-full h-full min-h-[260px] md:min-h-[360px] aspect-[4/3] md:aspect-[3/4] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8B452F]"
                        aria-label={
                          isRecorded ? `Open ${plate.label}` : `Add photo for ${plate.label}`
                        }
                      >
                        {plate.image ? (
                          <img
                            src={plate.thumbnail || plate.image}
                            alt={`${plate.label} — ${plate.title}`}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-[center_30%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-[#F6F3EC] border-b md:border-b-0 md:border-r border-dashed border-[#CFC6B6]">
                            <span className="font-display text-6xl md:text-7xl text-[#1C1917]/22 leading-none mb-4 group-hover:text-[#8B452F]/55 transition-colors">
                              {plate.label}
                            </span>
                            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#635C52] group-hover:text-[#8B452F] transition-colors">
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Photograph</span>
                            </div>
                          </div>
                        )}
                      </button>
                    </div>

                    {/* Right Column: Narrative Content & Direct Controls */}
                    <div className="md:col-span-7 p-6 sm:p-8 md:p-10 flex flex-col justify-between">
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-widest text-[#787066] mb-2">
                          {isRecorded ? plate.location : `Year ${String(plate.ageYear).padStart(2, '0')} · Open Signature`}
                        </p>
                        <h3
                          className={`font-display text-3xl sm:text-4xl font-medium leading-[1.08] tracking-tight mb-4 ${
                            isRecorded ? 'text-[#1C1917]' : 'text-[#635C52]'
                          }`}
                        >
                          {plate.title}
                        </h3>
                        <p className="text-[15px] text-[#635C52] leading-[1.7] max-w-prose">
                          {plate.note}
                        </p>
                        {plate.detail && isRecorded && (
                          <p className="mt-4 text-xs italic text-[#787066] border-t border-[#DDD6C9] pt-3">
                            {plate.detail}
                          </p>
                        )}
                      </div>

                      <div className="mt-8 pt-5 border-t border-[#DDD6C9] flex flex-wrap items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => onSelectPlate(plate)}
                          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium uppercase tracking-widest transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isRecorded
                              ? 'bg-[#1C1917] text-[#FAF9F5] hover:bg-[#8B452F]'
                              : 'border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FAF9F5]'
                          }`}
                        >
                          <span>{isRecorded ? 'Inspect & Edit' : 'Add Memory'}</span>
                          {isRecorded ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onFocusOnSphere(plate.index)}
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#635C52] hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5" />
                          <span>Locate on sphere</span>
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        )}

        {/* Quiet Archive Utility Row */}
        <div className="mt-8 pt-8 border-t border-[#DDD6C9] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#635C52]">
          <p>
            All uploaded photographs and notes are saved privately inside this browser&apos;s local archive storage.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 text-[#1C1917] hover:text-[#8B452F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Index (JSON)</span>
            </button>

            {confirmingReset ? (
              <div className="inline-flex items-center gap-2">
                <span className="text-[#8B452F] font-medium">Clear local edits?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetArchive();
                    setConfirmingReset(false);
                  }}
                  className="px-2.5 py-1 bg-[#8B452F] text-[#FAF9F5] hover:bg-[#6F3523] transition-colors cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="px-2.5 py-1 border border-[#DDD6C9] text-[#635C52] hover:text-[#1C1917] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex items-center gap-1.5 text-[#787066] hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
