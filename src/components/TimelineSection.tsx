import { useState, useMemo } from 'react';
import { Plus, Download, RotateCcw, ArrowUpRight } from 'lucide-react';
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

  return (
    <section
      id="timeline"
      className="scroll-mt-14 w-full bg-[#F2EEE6]/55 border-t border-[#DDD6C9] py-20 md:py-28 px-6 md:px-10"
    >
      <div className="max-w-[1200px] mx-auto">
        {/* Header & Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-12 border-b border-[#DDD6C9]">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-widest uppercase text-[#635C52] mb-3">
              Part II · Chronological Index
            </p>
            <h2 className="font-display text-4xl md:text-6xl font-medium text-[#1C1917] tracking-tight leading-[1.05] text-balance">
              Timeline
            </h2>
            <p className="text-[15px] text-[#635C52] mt-4 leading-relaxed max-w-xl">
              An expandable record stretching from Birth to Year Eighteen. Every photograph added here updates the corresponding curved frame on the 3D sphere automatically.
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
        <div className="w-full h-1 bg-[#DDD6C9]/60 mb-10">
          <div
            className="h-full bg-[#8B452F] transition-all duration-500"
            style={{ width: `${Math.max(4, (recordedCount / Math.max(1, annualMilestones.length)) * 100)}%` }}
          />
        </div>

        {/* Chronological Ledger */}
        <div className="relative">
          {filteredMilestones.length === 0 ? (
            <div className="py-16 text-center border border-dashed border-[#DDD6C9] bg-[#FAF9F5]">
              <p className="font-display text-2xl text-[#635C52]">
                No milestones match this filter yet.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#DDD6C9] border-b border-[#DDD6C9]">
              {filteredMilestones.map((plate) => {
                const isRecorded = Boolean(plate.image);
                return (
                  <div
                    key={plate.id}
                    className={`group grid grid-cols-1 md:grid-cols-12 gap-6 py-7 md:py-8 items-center transition-colors ${
                      isRecorded ? 'hover:bg-[#FAF9F5]/80' : 'hover:bg-[#FAF9F5]/50'
                    }`}
                  >
                    {/* Column 1: Tabular Age & Accession */}
                    <div className="md:col-span-3 flex md:flex-col items-baseline md:items-start justify-between gap-2">
                      <span
                        className={`font-display text-3xl md:text-4xl font-medium leading-none ${
                          isRecorded ? 'text-[#1C1917]' : 'text-[#787066]'
                        }`}
                      >
                        {plate.label}
                      </span>
                      <span className="font-mono text-[11px] tracking-wider uppercase text-[#787066] tabular-nums">
                        {plate.accession} · {isRecorded ? plate.date : 'Awaiting entry'}
                      </span>
                    </div>

                    {/* Column 2: Portrait Thumbnail or Blank Frame */}
                    <div className="md:col-span-2">
                      <button
                        type="button"
                        onClick={() => onSelectPlate(plate)}
                        className={`relative block w-28 sm:w-32 md:w-full aspect-[3/4] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B452F] ${
                          isRecorded
                            ? 'bg-[#EAE5DA]'
                            : 'bg-[#FAF9F5] border border-dashed border-[#C7BEB0] hover:border-[#8B452F]'
                        }`}
                        aria-label={isRecorded ? `View ${plate.label}` : `Add photo for ${plate.label}`}
                      >
                        {plate.image ? (
                          <img
                            src={plate.thumbnail || plate.image}
                            alt={`${plate.label} — ${plate.title}`}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-[center_30%] transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#787066] group-hover:text-[#8B452F] transition-colors">
                            <Plus className="w-4 h-4" />
                            <span className="font-mono text-[10px] uppercase tracking-wider">
                              Add
                            </span>
                          </div>
                        )}
                      </button>
                    </div>

                    {/* Column 3: Narrative Title & Memory Preview */}
                    <div className="md:col-span-5">
                      <h3
                        className={`font-display text-2xl md:text-[28px] font-medium leading-tight mb-2 ${
                          isRecorded ? 'text-[#1C1917]' : 'text-[#635C52]'
                        }`}
                      >
                        {plate.title}
                      </h3>
                      <p className="text-sm text-[#635C52] leading-relaxed line-clamp-3 max-w-prose">
                        {plate.note}
                      </p>
                      {isRecorded && (
                        <p className="mt-2 font-mono text-[11px] text-[#787066]">
                          {plate.location}
                        </p>
                      )}
                    </div>

                    {/* Column 4: Direct Actions */}
                    <div className="md:col-span-2 flex md:flex-col items-start md:items-end gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectPlate(plate)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isRecorded
                            ? 'border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FAF9F5]'
                            : 'border border-[#DDD6C9] bg-[#FAF9F5] text-[#635C52] hover:border-[#8B452F] hover:text-[#8B452F]'
                        }`}
                      >
                        <span>{isRecorded ? 'View Plate' : 'Add Photo'}</span>
                        {isRecorded ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onFocusOnSphere(plate.index)}
                        className="text-[11px] font-mono text-[#787066] hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Find on sphere
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quiet Archive Utility Row */}
        <div className="mt-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#635C52]">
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
