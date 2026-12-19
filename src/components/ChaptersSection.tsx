import { ArrowUpRight, Plus } from 'lucide-react';
import { FUTURE_CHAPTER_SIGNATURES, MONOGRAPH_CHAPTERS } from '../data';
import type { MonographPlate } from '../types';

interface ChaptersSectionProps {
  plates: MonographPlate[];
  onSelectPlate: (plate: MonographPlate) => void;
  onFocusOnSphere: (plateIndex: number) => void;
}

export default function ChaptersSection({
  plates,
  onSelectPlate,
  onFocusOnSphere,
}: ChaptersSectionProps) {
  return (
    <section
      id="chapters"
      className="scroll-mt-14 w-full bg-[#FAF9F5] border-t border-[#DDD6C9] py-20 md:py-28 px-6 md:px-10"
    >
      <div className="max-w-[1200px] mx-auto">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-[#DDD6C9]">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-widest uppercase text-[#635C52] mb-3">
              Part I · Monograph Essays
            </p>
            <h2 className="font-display text-4xl md:text-6xl font-medium text-[#1C1917] tracking-tight leading-[1.05] text-balance">
              Chapters
            </h2>
          </div>
          <p className="text-[15px] text-[#635C52] max-w-md leading-relaxed">
            Four foundational chapters spanning birth to age three, paired with reserved signatures for the seasons still unwritten.
          </p>
        </div>

        {/* Quick Editorial Chapter Jump Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-[#DDD6C9]">
          {MONOGRAPH_CHAPTERS.map((chapter, idx) => (
            <a
              key={chapter.id}
              href={`#${chapter.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(chapter.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`group py-5 px-4 transition-colors hover:bg-[#F2EEE6] ${
                idx < 3 ? 'sm:border-r sm:border-[#DDD6C9]' : ''
              } ${idx % 2 === 0 ? 'border-r border-[#DDD6C9] sm:border-r' : ''} ${
                idx < 2 ? 'border-b border-[#DDD6C9] sm:border-b-0' : ''
              }`}
            >
              <div className="font-mono text-[11px] text-[#787066] tabular-nums mb-1">
                {chapter.number} · {chapter.label}
              </div>
              <div className="font-display text-xl text-[#1C1917] group-hover:text-[#8B452F] transition-colors truncate">
                {chapter.title}
              </div>
            </a>
          ))}
        </div>

        {/* Populated Documentary Chapter Spreads */}
        <div className="divide-y divide-[#DDD6C9]">
          {MONOGRAPH_CHAPTERS.map((chapter, i) => {
            const plate = plates[chapter.plateIndex];
            if (!plate) return null;
            const imageOnRight = i % 2 === 1;

            return (
              <article
                key={chapter.id}
                id={chapter.id}
                className="scroll-mt-14 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch"
              >
                {/* Archival Plate Image */}
                <div
                  className={`lg:col-span-5 flex flex-col ${
                    imageOnRight ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectPlate(plate)}
                    className="group relative w-full aspect-[3/4] bg-[#F2EEE6] overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B452F]"
                    aria-label={`Open ${plate.label} plate viewer`}
                  >
                    {plate.image ? (
                      <img
                        src={plate.image}
                        alt={`${plate.label} — ${plate.title}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-[center_30%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center border border-[#DDD6C9] p-6">
                        <span className="font-display text-4xl text-[#787066]">
                          {plate.label}
                        </span>
                        <span className="mt-2 font-mono text-xs text-[#635C52]">
                          Click to add photograph
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent p-5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between">
                      <span className="text-xs font-mono text-[#FAF9F5] tracking-wider uppercase">
                        Inspect Plate
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#FAF9F5]" />
                    </div>
                  </button>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#635C52]">
                    <span className="font-serif italic">
                      Fig. {chapter.number} — {plate.title}
                    </span>
                    <span className="font-mono tabular-nums text-[#787066]">
                      {plate.accession}
                    </span>
                  </div>
                </div>

                {/* Editorial Essay & Accession Column */}
                <div
                  className={`lg:col-span-7 flex flex-col justify-center ${
                    imageOnRight ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <div className="flex items-center gap-3 font-mono text-xs text-[#635C52] tracking-wider uppercase mb-4">
                    <span className="tabular-nums">Chapter {chapter.number}</span>
                    <span aria-hidden="true">·</span>
                    <span>{chapter.label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{chapter.ageRange}</span>
                  </div>

                  <h3 className="font-display text-3xl md:text-5xl font-medium text-[#1C1917] tracking-tight leading-[1.08] text-balance mb-6">
                    {chapter.title}
                  </h3>

                  <p className="font-display italic text-xl md:text-2xl text-[#635C52] leading-snug mb-8 max-w-2xl border-y border-[#DDD6C9] py-5">
                    {chapter.epigraph}
                  </p>

                  <div className="space-y-5 max-w-[65ch] text-[15px] md:text-base text-[#1C1917]/90 leading-[1.75]">
                    <p className="monograph-dropcap">{plate.note}</p>
                    <p className="text-[#635C52]">{chapter.essay[1]}</p>
                  </div>

                  {/* Accession Metadata Definition List */}
                  <dl className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[#DDD6C9]">
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wider text-[#787066] mb-1">
                        Recorded
                      </dt>
                      <dd className="text-sm text-[#1C1917]">{plate.date}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wider text-[#787066] mb-1">
                        Setting
                      </dt>
                      <dd className="text-sm text-[#1C1917]">{plate.location}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wider text-[#787066] mb-1">
                        Medium
                      </dt>
                      <dd className="text-sm text-[#1C1917]">
                        {plate.medium || 'Archival portrait'}
                      </dd>
                    </div>
                  </dl>

                  {/* Quiet inline actions */}
                  <div className="mt-8 flex flex-wrap items-center gap-6">
                    <button
                      type="button"
                      onClick={() => onSelectPlate(plate)}
                      className="text-xs font-medium uppercase tracking-widest text-[#1C1917] border-b border-[#1C1917] pb-1 hover:text-[#8B452F] hover:border-[#8B452F] transition-colors cursor-pointer"
                    >
                      Open Plate &amp; Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onFocusOnSphere(plate.index)}
                      className="text-xs font-medium uppercase tracking-widest text-[#635C52] hover:text-[#1C1917] transition-colors cursor-pointer"
                    >
                      Locate on Sphere
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Reserved Future Chapter Signatures */}
        <div className="pt-14 border-t border-[#DDD6C9]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono text-xs tracking-widest uppercase text-[#787066] mb-2">
                Upcoming Signatures
              </p>
              <h3 className="font-display text-2xl md:text-3xl font-medium text-[#1C1917]">
                Unwritten Chapters Ahead
              </h3>
            </div>
            <p className="text-xs text-[#635C52]">
              Select any reserved volume to upload its opening photograph.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FUTURE_CHAPTER_SIGNATURES.map((sig) => {
              const matchedPlate = plates.find((p) => p.ageYear === sig.ageYear && p.isAnnualMilestone);
              const hasPhoto = Boolean(matchedPlate?.image);

              return (
                <button
                  key={sig.number}
                  type="button"
                  onClick={() => matchedPlate && onSelectPlate(matchedPlate)}
                  className="group flex flex-col justify-between text-left bg-[#F2EEE6]/70 border border-[#DDD6C9] hover:border-[#1C1917] transition-colors p-6 md:p-8 min-h-[260px] cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-mono text-xs text-[#787066] tabular-nums">
                      Chapter {sig.number} · {sig.label}
                    </span>
                    <Plus className="w-4 h-4 text-[#787066] group-hover:text-[#8B452F] transition-colors shrink-0" />
                  </div>

                  {hasPhoto && matchedPlate?.image ? (
                    <div className="my-5 aspect-[4/3] w-full overflow-hidden bg-[#EAE5DA]">
                      <img
                        src={matchedPlate.image}
                        alt={matchedPlate.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-[center_30%] group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                  ) : (
                    <div className="my-8 border-t border-b border-dashed border-[#DDD6C9] py-6 flex items-center justify-center">
                      <span className="font-display text-5xl text-[#787066]/70 group-hover:text-[#1C1917] transition-colors">
                        {sig.label}
                      </span>
                    </div>
                  )}

                  <div>
                    <h4 className="font-display text-2xl font-medium text-[#1C1917] mb-1">
                      {hasPhoto && matchedPlate ? matchedPlate.title : sig.title}
                    </h4>
                    <p className="text-xs text-[#635C52]">
                      {hasPhoto && matchedPlate
                        ? matchedPlate.date
                        : sig.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
