import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, Maximize2, Minimize2, Sparkles, Upload } from 'lucide-react';
import { api } from '../api/client';

const EDITORIAL_FALLBACK_TILES = [
  {
    id: 'career',
    tag: 'Dream Career',
    caption: 'Calm creative studio & purposeful work',
    span: 'col-span-6 sm:col-span-4 lg:col-span-3 row-span-2',
    tone: 'from-[#E7D8C3] via-[#DFCBB3] to-[#C6B7A2]',
    image:
      'https://images.unsplash.com/photo-1497032628192-86f99bcd76bc?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'travel',
    tag: 'Horizons',
    caption: 'Slow mornings by the coast',
    span: 'col-span-6 sm:col-span-4 lg:col-span-3 row-span-1',
    tone: 'from-[#EFE5D8] via-[#E2D2BF] to-[#CBB8A3]',
    image:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'sanctuary',
    tag: 'Dream Lifestyle',
    caption: 'Sunlit minimalist living & quiet clarity',
    span: 'col-span-6 sm:col-span-4 lg:col-span-3 row-span-2',
    tone: 'from-[#F3ECE2] via-[#E7D8C3] to-[#D4C3AE]',
    image:
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'wellness',
    tag: 'Mind & Body',
    caption: 'Daily movement, strength & stillness',
    span: 'col-span-6 sm:col-span-4 lg:col-span-3 row-span-1',
    tone: 'from-[#EDE2D3] via-[#DFCBB4] to-[#C6B7A2]',
    image:
      'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'learning',
    tag: 'Growth & Study',
    caption: 'Deep reading & lifelong curiosity',
    span: 'col-span-6 sm:col-span-4 lg:col-span-3 row-span-2',
    tone: 'from-[#EFE6D9] via-[#E3D3BE] to-[#C6B7A2]',
    image:
      'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'abundance',
    tag: 'Financial Peace',
    caption: 'Intentional stewardship & freedom',
    span: 'col-span-6 sm:col-span-4 lg:col-span-3 row-span-1',
    tone: 'from-[#F3ECE2] via-[#E6D6C1] to-[#CEBEA8]',
    image:
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'summit',
    tag: 'Milestones',
    caption: 'Elevating step by step towards bold goals',
    span: 'col-span-6 sm:col-span-4 lg:col-span-3 row-span-1',
    tone: 'from-[#ECE1D1] via-[#DECAB2] to-[#C6B7A2]',
    image:
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'rituals',
    tag: 'Daily Rituals',
    caption: 'Peaceful mornings & grounded intentions',
    span: 'col-span-6 sm:col-span-4 lg:col-span-3 row-span-1',
    tone: 'from-[#F3ECE2] via-[#E7D8C3] to-[#D1C0AA]',
    image:
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
  },
];

export const VisionBoardWelcome = ({ onScrollToWorkspace }) => {
  const [visionBoard, setVisionBoard] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [fitMode, setFitMode] = useState('cover'); // Edge-to-edge full-screen fill by default
  const [progress, setProgress] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const fetchBoard = useCallback(async () => {
    try {
      const { data } = await api.get('/vision-board');
      setVisionBoard(data?.data?.visionBoard || null);
    } catch {
      setVisionBoard(null);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchBoard();
    const handleBoardUpdated = () => fetchBoard();
    window.addEventListener('vision-board-updated', handleBoardUpdated);
    return () => window.removeEventListener('vision-board-updated', handleBoardUpdated);
  }, [fetchBoard]);

  // Smooth 60fps scroll progress across the 100vh reveal into the Dashboard
  useEffect(() => {
    let rafId = null;

    const updateScroll = () => {
      rafId = null;
      const vh = Math.max(window.innerHeight, 1);
      const p = Math.max(0, Math.min(1, window.scrollY / vh));
      setProgress(p);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const hasPersonalBoard = Boolean(visionBoard?.imageUrl);

  // Subtle GPU-only parallax & fade as the Dashboard glides smoothly over the landing screen
  const stageOpacity = prefersReducedMotion ? 1 : Math.max(0.15, 1 - progress * 0.85);
  const stageScale = prefersReducedMotion ? 1 : 1 - progress * 0.03;
  const stageTranslateY = prefersReducedMotion ? 0 : -(progress * 32);
  const controlsOpacity = prefersReducedMotion ? 1 : Math.max(0, 1 - progress * 1.8);

  return (
    <section
      aria-label="Vision Board Welcome"
      className={`sticky top-0 h-screen w-full z-10 overflow-hidden bg-[#F3ECE2] ${
        progress >= 0.98 ? 'pointer-events-none' : ''
      }`}
    >
      {/* 1. FULL-BLEED 100vw x 100vh VISION BOARD CANVAS (ZERO BARS STEALING HEIGHT) */}
      <div
        className="absolute inset-0 w-full h-full will-change-transform transition-opacity duration-300"
        style={{
          opacity: loaded ? stageOpacity : 0,
          transform: `translate3d(0, ${stageTranslateY}px, 0) scale(${stageScale})`,
        }}
      >
        {hasPersonalBoard ? (
          <div className="relative w-full h-full bg-[#F3ECE2]">
            {fitMode === 'contain' && (
              <img
                src={visionBoard.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover scale-105 opacity-20"
              />
            )}
            <img
              src={visionBoard.imageUrl}
              alt="Your Personal Vision Board"
              className={`relative z-10 w-full h-full object-center transition-all duration-300 ${
                fitMode === 'cover' ? 'object-cover' : 'object-contain'
              }`}
            />
          </div>
        ) : (
          <div className="w-full h-full p-2.5 sm:p-4 bg-[#F3ECE2]">
            <div className="grid grid-cols-12 grid-rows-3 gap-2.5 sm:gap-3.5 w-full h-full">
              {EDITORIAL_FALLBACK_TILES.map((tile) => (
                <div
                  key={tile.id}
                  className={`${tile.span} relative rounded-2xl p-1.5 bg-[#FFFCF8] border border-[#D9C8B4] shadow-[0_6px_20px_rgba(83,27,36,0.07)] flex flex-col overflow-hidden group`}
                >
                  <div
                    className={`relative flex-1 rounded-xl overflow-hidden bg-gradient-to-br ${tile.tone}`}
                  >
                    <img
                      src={tile.image}
                      alt={tile.caption}
                      loading="eager"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="pt-1.5 px-1.5 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#531B24] truncate">
                      {tile.tag}
                    </span>
                    <span className="hidden xl:inline text-[10px] text-[#6E585B] truncate">
                      {tile.caption}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. ULTRA-MINIMAL FLOATING CORNER CONTROLS (NEVER CROPS OR BLOCKS THE BOARD) */}
      <div
        className="absolute top-4 left-4 sm:top-5 sm:left-6 z-20"
        style={{ opacity: controlsOpacity }}
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#531B24]/92 text-[#F3ECE2] border border-[#6A2931] shadow-md">
          <Sparkles className="w-3.5 h-3.5 text-[#E7D8C3]" />
          <span className="font-display text-base font-semibold tracking-wide">
            Elevate&apos;27
          </span>
        </div>
      </div>

      <div
        className="absolute top-4 right-4 sm:top-5 sm:right-6 z-20 flex items-center gap-2"
        style={{ opacity: controlsOpacity }}
      >
        {hasPersonalBoard ? (
          <>
            <button
              type="button"
              onClick={() => setFitMode((m) => (m === 'cover' ? 'contain' : 'cover'))}
              title={fitMode === 'cover' ? 'Show entire board uncropped' : 'Fill entire page'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFCF8]/92 border border-[#D9C8B4] text-xs font-medium text-[#531B24] hover:bg-[#FFFCF8] shadow-md transition-colors cursor-pointer"
            >
              {fitMode === 'cover' ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 text-[#6A2931]" />
                  <span className="hidden sm:inline">Fit Full</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-[#6A2931]" />
                  <span className="hidden sm:inline">Fill Page</span>
                </>
              )}
            </button>
            <Link
              to="/vision-board"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#531B24]/92 hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium shadow-md transition-colors"
            >
              <span>Edit Board</span>
            </Link>
          </>
        ) : (
          <Link
            to="/vision-board"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#531B24]/92 hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium shadow-md transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-[#E7D8C3]" />
            <span>Upload Your Vision Board</span>
          </Link>
        )}
      </div>

      {/* 3. FLOATING "SCROLL TO WORKSPACE" PILL AT BOTTOM */}
      <div
        className="absolute inset-x-0 bottom-5 z-20 flex justify-center pointer-events-none"
        style={{ opacity: controlsOpacity }}
      >
        <button
          type="button"
          onClick={onScrollToWorkspace}
          aria-label="Scroll to workspace"
          className="pointer-events-auto group inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-[#FFFCF8]/92 hover:bg-[#FFFCF8] border border-[#D9C8B4] shadow-lg text-[#531B24] transition-colors cursor-pointer"
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em]">
            Scroll to workspace
          </span>
          <span className="w-6 h-6 rounded-full bg-[#531B24] text-[#F3ECE2] flex items-center justify-center group-hover:bg-[#6A2931] transition-colors animate-gentle-float">
            <ArrowDown className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </section>
  );
};
