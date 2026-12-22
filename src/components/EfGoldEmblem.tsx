import React, { useEffect, useId, useState } from 'react';

interface EfGoldMarkProps {
  size?: number;
  className?: string;
  animateSheen?: boolean;
  dispersed?: boolean;
  label?: string;
}

/**
 * Free-floating luxury metallic-gold "Ef" monogram — NO circle or bezel.
 * Letters are artistically staggered with delicate scattered golden dust accents.
 */
export const EfGoldMark: React.FC<EfGoldMarkProps> = ({
  size = 44,
  className = '',
  animateSheen = false,
  dispersed = false,
  label = 'Ef',
}) => {
  const uid = useId().replace(/:/g, '');
  const goldEId = `ef-gold-e-${uid}`;
  const goldFId = `ef-gold-f-${uid}`;
  const dustId = `ef-dust-${uid}`;
  const sheenId = `ef-sheen-${uid}`;

  const height = Math.round(size * 0.78);

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 156 122"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
      className={className}
    >
      <defs>
        <linearGradient id={goldEId} x1="20" y1="14" x2="96" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff7d6" />
          <stop offset="22%" stopColor="#f5d273" />
          <stop offset="50%" stopColor="#cb9026" />
          <stop offset="76%" stopColor="#fae396" />
          <stop offset="100%" stopColor="#8c5a10" />
        </linearGradient>

        <linearGradient id={goldFId} x1="68" y1="18" x2="132" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffeeb5" />
          <stop offset="28%" stopColor="#e5b950" />
          <stop offset="56%" stopColor="#fff3c9" />
          <stop offset="82%" stopColor="#c4861f" />
          <stop offset="100%" stopColor="#7f500b" />
        </linearGradient>

        <radialGradient id={dustId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8d6" stopOpacity="1" />
          <stop offset="55%" stopColor="#f2c85b" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#b87d1a" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="46%" stopColor="#fff7d8" stopOpacity="0" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.88" />
          <stop offset="54%" stopColor="#fff7d8" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Scattered Delicate Golden Dust & Fine Shimmer Motes (No Circle) */}
      <g className={dispersed ? 'ef-dust-group' : ''}>
        <circle cx="24" cy="34" r="2.2" fill={`url(#${dustId})`} opacity="0.9" />
        <circle cx="18" cy="68" r="1.4" fill="#f7da84" opacity="0.68" />
        <circle cx="38" cy="96" r="1.8" fill={`url(#${dustId})`} opacity="0.8" />
        <circle cx="64" cy="18" r="1.6" fill="#fff2be" opacity="0.85" />
        <circle cx="96" cy="24" r="2.1" fill={`url(#${dustId})`} opacity="0.88" />
        <circle cx="132" cy="38" r="2.4" fill={`url(#${dustId})`} opacity="0.92" />
        <circle cx="140" cy="66" r="1.5" fill="#f7da84" opacity="0.72" />
        <circle cx="122" cy="96" r="1.9" fill={`url(#${dustId})`} opacity="0.85" />
        <circle cx="80" cy="108" r="1.3" fill="#ffeaa8" opacity="0.62" />
        <circle cx="48" cy="22" r="1.2" fill="#f3cb63" opacity="0.65" />
        {/* Tiny diamond star glints */}
        <path d="M128 22 L129.4 26 L133.4 27.4 L129.4 28.8 L128 32.8 L126.6 28.8 L122.6 27.4 L126.6 26 Z" fill="#fff2c2" opacity="0.86" />
        <path d="M30 82 L31 84.8 L33.8 85.8 L31 86.8 L30 89.6 L29 86.8 L26.2 85.8 L29 84.8 Z" fill="#f5d16e" opacity="0.74" />
      </g>

      {/* Free-Floating Staggered "E" */}
      <g className={dispersed ? 'ef-letter-e-drift' : ''}>
        <text
          x="52"
          y="78"
          textAnchor="middle"
          fill="#000000"
          fillOpacity="0.48"
          style={{
            fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
            fontSize: '82px',
            fontWeight: 700,
            fontStyle: 'italic',
          }}
        >
          E
        </text>
        <text
          x="50"
          y="75"
          textAnchor="middle"
          fill={`url(#${goldEId})`}
          stroke="#7c4e0a"
          strokeWidth="0.45"
          style={{
            fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
            fontSize: '82px',
            fontWeight: 700,
            fontStyle: 'italic',
          }}
        >
          E
        </text>
      </g>

      {/* Free-Floating Staggered "f" Slightly Offset for Dispersed Artistic Look */}
      <g className={dispersed ? 'ef-letter-f-drift' : ''}>
        <text
          x="104"
          y="96"
          textAnchor="middle"
          fill="#000000"
          fillOpacity="0.48"
          style={{
            fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
            fontSize: '88px',
            fontWeight: 600,
            fontStyle: 'italic',
          }}
        >
          f
        </text>
        <text
          x="102"
          y="93"
          textAnchor="middle"
          fill={`url(#${goldFId})`}
          stroke="#7c4e0a"
          strokeWidth="0.45"
          style={{
            fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
            fontSize: '88px',
            fontWeight: 600,
            fontStyle: 'italic',
          }}
        >
          f
        </text>
      </g>

      {/* Delicate Sweeping Gold Accent Stroke */}
      <path
        d="M28 98 C58 84, 96 108, 128 88"
        stroke={`url(#${goldEId})`}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />

      {/* Specular Metallic Sweep */}
      {animateSheen && (
        <rect
          x="-60"
          y="0"
          width="88"
          height="122"
          fill={`url(#${sheenId})`}
          className="ef-sheen-rect"
        />
      )}
    </svg>
  );
};

interface EfIntroOverlayProps {
  visible: boolean;
  onComplete: () => void;
}

/**
 * 2-second circle-free golden welcome reveal with scattered "Ef" calligraphy,
 * ambient golden motes, and developer copyright notice.
 */
export const EfIntroOverlay: React.FC<EfIntroOverlayProps> = ({ visible, onComplete }) => {
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');

  useEffect(() => {
    if (!visible) return;
    setPhase('enter');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const exitTimer = window.setTimeout(
      () => setPhase('exit'),
      prefersReduced ? 350 : 1520
    );
    const doneTimer = window.setTimeout(
      () => onComplete(),
      prefersReduced ? 450 : 2100
    );

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <div
      dir="rtl"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#060503]/97 backdrop-blur-md transition-opacity duration-500 ease-out overflow-hidden ${
        phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-label="جاري الدخول إلى Easy fault"
    >
      {/* Subtle Diagonal Champagne Light Beam */}
      <div
        className="pointer-events-none absolute -inset-x-24 top-1/2 h-64 -translate-y-1/2 -rotate-12 opacity-30 blur-3xl ef-aura-pulse"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(245,210,115,0.28) 42%, rgba(255,244,198,0.42) 50%, rgba(212,155,47,0.18) 62%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Ambient Scattered Golden Motes across Viewport */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {[
          { top: '18%', right: '22%', size: 4, delay: '0s' },
          { top: '26%', left: '19%', size: 5, delay: '0.2s' },
          { top: '64%', right: '16%', size: 3.5, delay: '0.35s' },
          { top: '72%', left: '25%', size: 4.5, delay: '0.15s' },
          { top: '38%', right: '10%', size: 3, delay: '0.4s' },
          { top: '44%', left: '12%', size: 3.5, delay: '0.28s' },
          { top: '20%', left: '46%', size: 3, delay: '0.1s' },
          { top: '78%', right: '42%', size: 3.5, delay: '0.3s' },
        ].map((m, idx) => (
          <span
            key={idx}
            className="absolute rounded-full ef-mote-float"
            style={{
              top: m.top,
              right: m.right,
              left: m.left,
              width: `${m.size}px`,
              height: `${m.size}px`,
              background: 'radial-gradient(circle, #fff7d4 0%, #e5b84b 60%, rgba(229,184,75,0) 100%)',
              animationDelay: m.delay,
            }}
          />
        ))}
      </div>

      {/* Free-Floating Dispersed Golden "Ef" Monogram (NO Circle) */}
      <div
        className={`relative flex flex-col items-center gap-4 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          phase === 'exit'
            ? 'ef-settle-to-corner opacity-0'
            : 'ef-emblem-enter opacity-100'
        }`}
      >
        <EfGoldMark
          size={240}
          animateSheen
          dispersed
          className="drop-shadow-[0_14px_38px_rgba(218,165,52,0.38)]"
          label="شعار Easy fault الذهبي Ef"
        />

        <div className="text-center space-y-2 ef-caption-enter -mt-2">
          <p
            className="text-2xl sm:text-4xl font-semibold tracking-[0.18em]"
            style={{
              background: 'linear-gradient(90deg, #e7bc58 0%, #fff6d1 50%, #c8912a 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Easy fault
          </p>
          <p className="text-xs sm:text-sm text-amber-100/75 tracking-wide">
            مرحباً بك · تشخيص ذكي للسيارات بدقة هندسية
          </p>
        </div>
      </div>

      {/* Welcome Screen Copyright Notice */}
      <p className="pointer-events-none absolute bottom-6 inset-x-4 text-center text-[11px] sm:text-xs text-amber-100/65 tracking-wide">
        © 2026 Easy fault — جميع الحقوق محفوظة لـ عباس فيصل رياح
      </p>

      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-14 sm:bottom-6 sm:start-6 rounded-lg border border-amber-200/20 bg-white/5 px-4 py-1.5 text-xs font-medium text-amber-100/80 hover:bg-white/12 hover:text-amber-50 transition-colors cursor-pointer"
      >
        تخطي
      </button>
    </div>
  );
};
