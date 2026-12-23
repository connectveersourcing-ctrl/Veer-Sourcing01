import React, { useEffect, useState } from 'react';
import { Play, X } from 'lucide-react';
import { ProjectItem, SOURCING_CATEGORIES } from '../data/sourcingData';
import { Reveal } from './Reveal';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  onBecomeSupplier: () => void;
}

/**
 * When no projects are published yet, the Recent Projects block stays completely hidden
 * (clean empty space, no Admin button exposed on the public website).
 * As soon as a project is added in the Admin Panel, the section appears automatically.
 */
export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  projects,
  onBecomeSupplier,
}) => {
  const [filter, setFilter] = useState('All');
  const [lightbox, setLightbox] = useState<ProjectItem | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const categories = ['All', ...SOURCING_CATEGORIES.map((c) => c.shortName)];
  const visible =
    filter === 'All'
      ? projects
      : projects.filter((p) => p.category.toLowerCase().includes(filter.toLowerCase()));

  return (
    <>
      {/* Recent Projects — only rendered when projects exist in Admin */}
      {projects.length > 0 && (
        <section id="projects" className="border-b border-[var(--border)] bg-white py-16 md:py-24">
          <div className="mx-auto max-w-[1200px] px-4 md:px-6">
            <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--accent)]">Recent projects</p>
                <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--brand-dark)] md:text-4xl">
                  Verified sourcing highlights
                </h2>
              </div>
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter projects by category">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={filter === cat}
                    onClick={() => setFilter(cat)}
                    className={`vs-btn-motion whitespace-nowrap shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold ${
                      filter === cat
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--brand-dark)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((proj, idx) => (
                <Reveal key={proj.id} delayMs={(idx % 3) * 70}>
                  <button
                    type="button"
                    onClick={() => setLightbox(proj)}
                    className="group vs-card-lift flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-white text-left"
                  >
                    <div className="relative h-52 w-full overflow-hidden bg-[var(--surface-alt)]">
                      {proj.imageUrl ? (
                        <img
                          src={proj.imageUrl}
                          alt={proj.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-[var(--muted)]">
                          Project media
                        </div>
                      )}
                      {proj.videoUrl && (
                        <span className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--brand-dark)]/85 text-white">
                          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs text-[var(--muted)]">
                        {proj.category}
                        {proj.location ? ` · ${proj.location}` : ''}
                      </p>
                      <h3 className="font-display mt-1 text-base font-semibold text-[var(--brand-dark)]">
                        {proj.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-[var(--muted)]">{proj.summary}</p>
                    </div>
                  </button>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Become a supplier CTA band in deep logo pine-teal */}
      <section id="suppliers" className="border-b border-[var(--border)] bg-[var(--brand-dark)] py-16 text-white md:py-20">
        <Reveal className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 md:flex-row md:items-center md:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#7ee5db]">For suppliers</p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white md:text-3xl">
              Farmers, machine shops, manufacturers, and traders—apply to be listed
            </h2>
            <p className="mt-2 text-sm text-white/80 md:text-base">
              Share your categories, products or machines, optional monthly capacity, and optional GSTIN to receive matched B2B enquiries.
            </p>
          </div>
          <button
            type="button"
            onClick={onBecomeSupplier}
            className="vs-btn-motion inline-flex min-h-[48px] shrink-0 whitespace-nowrap items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-[var(--brand-dark)] shadow-md hover:bg-[#e8f5f3]"
          >
            Become a supplier
          </button>
        </Reveal>
      </section>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#072826]/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightbox(null);
          }}
        >
          <div className="modal-animate relative w-full max-w-3xl overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close lightbox"
              className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[var(--brand-dark)] shadow"
            >
              <X className="h-5 w-5" />
            </button>
            {lightbox.imageUrl && (
              <img
                src={lightbox.imageUrl}
                alt={lightbox.title}
                referrerPolicy="no-referrer"
                className="max-h-[60vh] w-full bg-[var(--surface-alt)] object-contain"
              />
            )}
            <div className="p-6">
              <p className="text-xs font-semibold text-[var(--accent)]">
                {lightbox.category}
                {lightbox.location ? ` · ${lightbox.location}` : ''}
                {lightbox.date ? ` · ${lightbox.date}` : ''}
              </p>
              <h3 className="font-display mt-1 text-xl font-bold text-[var(--brand-dark)]">
                {lightbox.title}
              </h3>
              <p className="mt-2 text-sm text-[var(--muted)]">{lightbox.summary}</p>
              {lightbox.videoUrl && (
                <a
                  href={lightbox.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="vs-btn-motion mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Open project video
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
