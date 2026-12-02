import { useRef, useState } from 'react';

interface TouchControlsProps {
  specialReady: boolean;
  onMove: (dx: number, dy: number) => void;
  onAttack: () => void;
  onJump: () => void;
  onSpecial: () => void;
}

const STICK_MAX_RADIUS = 40;

export function TouchControls({
  specialReady,
  onMove,
  onAttack,
  onJump,
  onSpecial,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);

  const [attackDown, setAttackDown] = useState(false);
  const [jumpDown, setJumpDown] = useState(false);
  const [specialDown, setSpecialDown] = useState(false);

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > STICK_MAX_RADIUS) {
      dx = (dx / dist) * STICK_MAX_RADIUS;
      dy = (dy / dist) * STICK_MAX_RADIUS;
    }

    setKnobOffset({ x: dx, y: dy });

    // Normalize with slight deadzone & crisp 8-directional feel
    const normDist = Math.min(1, dist / STICK_MAX_RADIUS);
    if (normDist < 0.14) {
      onMove(0, 0);
      return;
    }
    const angle = Math.atan2(dy, dx);
    // Gentle snap bias toward 8 cardinal/diagonal directions while remaining smooth
    const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
    const blended = angle * 0.45 + snapped * 0.55;
    onMove(Math.cos(blended) * normDist, Math.sin(blended) * normDist);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    setStickActive(true);
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    activePointerId.current = null;
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-3 sm:px-6 sm:pb-5">
      {/* BOTTOM-LEFT: 8-Directional Arcade Virtual Joystick */}
      <div
        ref={baseRef}
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickRelease}
        onPointerCancel={handleStickRelease}
        role="application"
        aria-label="Virtual 8-directional movement joystick"
        className="pointer-events-auto relative flex h-28 w-28 sm:h-32 sm:w-32 touch-none items-center justify-center rounded-full border-2 border-[#f3d9a4]/45 bg-[#120d0b]/55 shadow-[inset_0_0_18px_rgba(0,0,0,0.65)]"
      >
        {/* Subtle 8-way directional guide ticks */}
        <div className="pointer-events-none absolute top-2 h-2 w-1 rounded-full bg-[#f3d9a4]/40" />
        <div className="pointer-events-none absolute bottom-2 h-2 w-1 rounded-full bg-[#f3d9a4]/40" />
        <div className="pointer-events-none absolute left-2 h-1 w-2 rounded-full bg-[#f3d9a4]/40" />
        <div className="pointer-events-none absolute right-2 h-1 w-2 rounded-full bg-[#f3d9a4]/40" />

        {/* Inner guide ring */}
        <div className="pointer-events-none h-14 w-14 rounded-full border border-[#f3d9a4]/20" />

        {/* Movable Arcade Ball-Top Knob */}
        <div
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0) scale(${
              stickActive ? 1.06 : 1
            })`,
          }}
          className={`pointer-events-none absolute h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 shadow-[0_4px_10px_rgba(0,0,0,0.65)] transition-colors ${
            stickActive
              ? 'border-[#fde047] bg-gradient-to-b from-[#ef4444] to-[#991b1b]'
              : 'border-[#f3d9a4]/70 bg-gradient-to-b from-[#c2410c]/85 to-[#7c2d12]/85'
          }`}
        >
          <div className="ml-2.5 mt-2 h-3 w-4 rounded-full bg-white/30" />
        </div>
      </div>

      {/* BOTTOM-RIGHT: Three Large Arcade Action Buttons (ATTACK, JUMP, SPECIAL) */}
      <div className="pointer-events-none flex items-end gap-2.5 sm:gap-3.5">
        {/* SPECIAL Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            setSpecialDown(true);
            onSpecial();
          }}
          onPointerUp={() => setSpecialDown(false)}
          onPointerLeave={() => setSpecialDown(false)}
          onPointerCancel={() => setSpecialDown(false)}
          aria-label="Special Spin Attack"
          className={`pointer-events-auto mb-7 sm:mb-9 flex h-16 w-16 sm:h-[72px] sm:w-[72px] touch-none flex-col items-center justify-center rounded-full border-2 font-arcade text-sm sm:text-base font-black tracking-wider shadow-[0_4px_0_#140d0a] transition-transform ${
            specialReady
              ? 'border-[#fde68a] bg-gradient-to-b from-[#f59e0b]/90 to-[#b45309]/95 text-[#fffbeb]'
              : 'border-[#94a3b8]/45 bg-[#292524]/70 text-[#a8a29e]'
          } ${specialDown ? 'scale-90 translate-y-0.5' : 'scale-100'}`}
        >
          SPECIAL
        </button>

        {/* ATTACK Button (Primary Largest Arcade Button) */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            setAttackDown(true);
            onAttack();
          }}
          onPointerUp={() => setAttackDown(false)}
          onPointerLeave={() => setAttackDown(false)}
          onPointerCancel={() => setAttackDown(false)}
          aria-label="Attack"
          className={`pointer-events-auto flex h-[74px] w-[74px] sm:h-[84px] sm:w-[84px] touch-none flex-col items-center justify-center rounded-full border-2 border-[#fecaca] bg-gradient-to-b from-[#ef4444]/92 to-[#991b1b]/95 font-arcade text-lg sm:text-xl font-black tracking-wider text-[#fff9eb] shadow-[0_5px_0_#140d0a] transition-transform ${
            attackDown ? 'scale-90 translate-y-1' : 'scale-100'
          }`}
        >
          ATTACK
        </button>

        {/* JUMP Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            setJumpDown(true);
            onJump();
          }}
          onPointerUp={() => setJumpDown(false)}
          onPointerLeave={() => setJumpDown(false)}
          onPointerCancel={() => setJumpDown(false)}
          aria-label="Jump"
          className={`pointer-events-auto mb-5 sm:mb-7 flex h-16 w-16 sm:h-[74px] sm:w-[74px] touch-none flex-col items-center justify-center rounded-full border-2 border-[#bbf7d0] bg-gradient-to-b from-[#16a34a]/90 to-[#14532d]/95 font-arcade text-base sm:text-lg font-black tracking-wider text-[#f0fdf4] shadow-[0_4px_0_#140d0a] transition-transform ${
            jumpDown ? 'scale-90 translate-y-0.5' : 'scale-100'
          }`}
        >
          JUMP
        </button>
      </div>
    </div>
  );
}
