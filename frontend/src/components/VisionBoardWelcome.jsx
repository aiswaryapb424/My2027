import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, Maximize2, Minimize2, Sparkles, Upload } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../store/AuthContext';

/**
 * Curated Pinterest-inspired editorial mood-board tiles shown only when the user
 * has not uploaded their personal Vision Board image yet.
 */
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
    caption: 'Slow mornings by the Mediterranean coast',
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
    caption: 'Deep reading, mastery & lifelong curiosity',
    span: 'col-span-6 sm:col-span-4 lg:col-span-3 row-span-2',
    tone: 'from-[#EFE6D9] via-[#E3D3BE] to-[#C6B7A2]',
    image:
      'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'abundance',
    tag: 'Financial Peace',
    caption: 'Intentional stewardship & long-term freedom',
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
  const { user } = useAuth();
  const [visionBoard, setVisionBoard] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [fitMode, setFitMode] = useState('cover');
  const [scrollState, setScrollState] = useState({ scrollY: 0, progress: 0 });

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

  useEffect(() => {
    let ticking = false;

    const updateScroll = () => {
      const vh = Math.max(window.innerHeight, 1);
      const y = Math.max(0, window.scrollY);
      const progress = Math.min(1, y / vh);
      setScrollState({ scrollY: y, progress });
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScroll);
        ticking = true;
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth && naturalHeight) {
      const ratio = naturalWidth / naturalHeight;
      setFitMode(ratio >= 1.15 ? 'cover' : 'contain');
    }
  };

  const { scrollY, progress } = scrollState;
  const collageTranslateY = -(scrollY * 0.22);
  const collageScale = 1 + progress * 0.035;
  const textTranslateY = -(scrollY * 0.34);
  const textOpacity = Math.max(0, 1 - progress * 1.5);
  const curtainWashOpacity = Math.min(0.65, progress * 0.65);

  const firstName = user?.name?.trim()?.split(' ')[0] || '';
  const hasPersonalBoard = Boolean(visionBoard?.imageUrl);

  return (
    <section
      aria-label="Vision Board Welcome"
      className={`sticky top-0 h-screen w-full z-10 overflow-hidden bg-[#F3ECE2] ${
        progress >= 0.98 ? 'pointer-events-none' : ''
      }`}
    >
      {/* 1. IMMERSIVE VISION BOARD LAYER (PARALLAX) */}
      <div
        className="absolute inset-0 will-change-transform transition-opacity duration-700"
        style={{
          opacity: loaded ? 1 : 0,
          transform: `translate3d(0, ${collageTranslateY}px, 0) scale(${collageScale})`,
        }}
      >
        {hasPersonalBoard ? (
          <div className="relative w-full h-full p-2.5 sm:p-4 lg:p-5 bg-[#F3ECE2]">
            <div className="relative w-full h-full rounded-[26px] overflow-hidden border border-[#C6B7A2]/80 shadow-[0_14px_42px_rgba(83,27,36,0.10)] bg-[#FAF6F0]">
              {fitMode === 'contain' && (
                <img
                  src={visionBoard.imageUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-35"
                />
              )}
              <img
                src={visionBoard.imageUrl}
                alt="Your Personal Vision Board"
                onLoad={handleImageLoad}
                className={`relative z-10 w-full h-full transition-all duration-500 ${
                  fitMode === 'cover' ? 'object-cover' : 'object-contain p-3 sm:p-5'
                }`}
              />
            </div>
          </div>
        ) : (
          <div className="w-full h-full p-3 sm:p-5 lg:p-6 bg-[#F3ECE2]">
            <div className="grid grid-cols-12 grid-rows-3 gap-3 sm:gap-4 w-full h-full">
              {EDITORIAL_FALLBACK_TILES.map((tile) => (
                <div
                  key={tile.id}
                  className={`${tile.span} relative rounded-2xl sm:rounded-[22px] overflow-hidden bg-gradient-to-br ${tile.tone} border border-[#C6B7A2]/75 shadow-[0_6px_24px_rgba(83,27,36,0.06)] group`}
                >
                  <img
                    src={tile.image}
                    alt={tile.caption}
                    loading="eager"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03] saturate-[0.9] contrast-[0.98]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#2D1418]/40 via-transparent to-transparent opacity-75" />
                  <span className="absolute bottom-3 left-3.5 px-2.5 py-1 rounded-full bg-[#FAF6F0]/88 backdrop-blur-[2px] text-[10px] font-medium tracking-[0.14em] uppercase text-[#531B24]">
                    {tile.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. SUBTLE WARM CREAM TRANSLUCENT OVERLAY FOR READABILITY */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 62% 52% at 50% 48%, rgba(250, 246, 240, 0.90) 0%, rgba(243, 236, 226, 0.68) 46%, rgba(243, 236, 226, 0.22) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-32 pointer-events-none bg-gradient-to-t from-[#F3ECE2] via-[#F3ECE2]/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[#F3ECE2]"
        style={{ opacity: curtainWashOpacity }}
      />

      {/* 3. MINIMAL FLOATING TOP BAR */}
      <header
        className="relative z-20 flex items-center justify-between px-6 sm:px-10 pt-6 sm:pt-8"
        style={{ opacity: textOpacity }}
      >
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#531B24] text-[#F3ECE2] border border-[#6A2931] shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-[#E7D8C3]" />
          <span className="font-display text-lg font-semibold tracking-wide">
            Elevate&apos;27
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {hasPersonalBoard ? (
            <>
              <button
                type="button"
                onClick={() => setFitMode((m) => (m === 'cover' ? 'contain' : 'cover'))}
                title={fitMode === 'cover' ? 'Show entire image uncropped' : 'Fill screen'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF6F0]/88 backdrop-blur-xs border border-[#C6B7A2] text-xs font-medium text-[#531B24] hover:bg-[#FAF6F0] transition-colors cursor-pointer"
              >
                {fitMode === 'cover' ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5 text-[#6A2931]" />
                    <span className="hidden sm:inline">Fit Board</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5 text-[#6A2931]" />
                    <span className="hidden sm:inline">Fill Screen</span>
                  </>
                )}
              </button>
              <Link
                to="/vision-board"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium transition-colors shadow-xs"
              >
                <span>Edit Board</span>
              </Link>
            </>
          ) : (
            <Link
              to="/vision-board"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium transition-colors shadow-sm"
            >
              <Upload className="w-3.5 h-3.5 text-[#E7D8C3]" />
              <span>Personalize Vision Board</span>
            </Link>
          )}
        </div>
      </header>

      {/* 4. CENTERED EDITORIAL GREETING IN SIGNATURE BURGUNDY & CREAM */}
      <div
        className="relative z-20 flex flex-col items-center justify-center text-center px-6 h-[calc(100vh-9.5rem)] will-change-transform"
        style={{
          opacity: textOpacity,
          transform: `translate3d(0, ${textTranslateY}px, 0)`,
        }}
      >
        <div className="max-w-2xl mx-auto px-6 sm:px-10 py-7 sm:py-9 rounded-3xl">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#E7D8C3]/90 border border-[#C6B7A2] text-[11px] font-medium uppercase tracking-[0.22em] text-[#531B24] mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#6A2931]" />
            {firstName ? `${firstName}'s Vision Sanctuary` : 'Your Vision Sanctuary'}
          </span>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.01em] leading-[1.12] text-[#531B24]">
            Welcome back. Your future starts here.
          </h1>

          <p className="mt-4 text-sm sm:text-base md:text-[17px] font-normal text-[#6E585B] tracking-[0.01em] max-w-lg mx-auto leading-relaxed">
            Take a moment. Remember what you&apos;re working towards.
          </p>
        </div>
      </div>

      {/* 5. MINIMAL SCROLL INDICATOR AT BOTTOM */}
      <div
        className="absolute inset-x-0 bottom-6 sm:bottom-8 z-20 flex justify-center"
        style={{ opacity: textOpacity }}
      >
        <button
          type="button"
          onClick={onScrollToWorkspace}
          aria-label="Scroll down to your dashboard"
          className="group inline-flex flex-col items-center gap-2 px-5 py-2 rounded-full text-[#531B24] hover:text-[#6A2931] transition-colors cursor-pointer"
        >
          <span className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#531B24]/85 group-hover:text-[#531B24] transition-colors">
            Scroll to workspace
          </span>
          <span className="w-8 h-8 rounded-full bg-[#531B24] text-[#F3ECE2] border border-[#6A2931] flex items-center justify-center shadow-sm group-hover:bg-[#6A2931] transition-colors animate-gentle-float">
            <ArrowDown className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </section>
  );
};
