'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Info, Map as MapIcon, Maximize2, Minimize2, Orbit, RotateCcw, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { EYE_H, INFO_POINTS, ROOM_IDS, linksFrom, route, viewpoint, type InfoId, type RoomId } from '@/lib/tour360/house';
import { useMediaQuery } from '@/lib/useMediaQuery';
import type { Camera, Engine } from './engine';
import { FloorPlan } from './FloorPlan';
import './tour360.css';

export interface Tour360Text {
  label: string;
  enter: string;
  loading: string;
  unsupported: string;
  lost: string;
  hint: string;
  hintKeys: string;
  rooms: string;
  left: string;
  right: string;
  zoomIn: string;
  zoomOut: string;
  auto: string;
  fullscreen: string;
  exitFullscreen: string;
  plan: string;
  close: string;
  demoBadge: string;
  coverNote: string;
  room: Record<RoomId, { name: string; goTo: string; arrived: string; canvas: string }>;
  info: Record<InfoId, { title: string; text: string; open: string }>;
}

type Phase = 'cover' | 'loading' | 'ready' | 'unsupported';

interface Walk {
  pts: [number, number][];
  lens: number[];
  total: number;
  t0: number;
  dur: number;
  pitch0: number;
  follow: number;
  to: RoomId;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, t: number) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
/** The shortest turn from `a` to `b`, in degrees (−180…180). */
const turn = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** The field of view that keeps about 75° across, whatever the screen's shape (a phone held upright gets a taller one). */
function baseFov(w: number, h: number): number {
  const aspect = w / Math.max(h, 1);
  if (aspect >= 1.25) return 68;
  const v = (2 * Math.atan(Math.tan((75 * Math.PI) / 360) / aspect) * 180) / Math.PI;
  return clamp(v, 68, 100);
}

/**
 * The 360 tour of Casa Aurora (`/<locale>/tour-360/`). A cover with one action, «Entrar a la casa»: only then does the
 * WebGL renderer load (`import('./engine')`), so the page stays light. Inside: drag (or arrows) to look around, the rings
 * at the doors walk you to the next room (through the doors, never through a wall), the «i» points open a detail, the
 * plan shows where you stand and where you look, and the room list is the keyboard's way around.
 *
 * Nothing starts by itself (turning on its own is a button, off by default). Reduced motion: no walking (a cut), no
 * inertia, no turning on its own, still water. The camera lives in refs and the frame loop draws only when something
 * changed (or the water is in sight), so a resting tour costs nothing.
 */
export function Tour360({ text, posterUrl }: { text: Tour360Text; posterUrl: string }) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [phase, setPhase] = useState<Phase>('cover');
  const [lost, setLost] = useState(false);
  const [room, setRoom] = useState<RoomId>('living');
  const [dest, setDest] = useState<RoomId | null>(null);
  const [openInfo, setOpenInfo] = useState<InfoId | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [auto, setAuto] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [announce, setAnnounce] = useState('');

  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerRef = useRef<SVGGElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const spotRefs = useRef(new Map<string, HTMLElement>());
  const infoButtons = useRef(new Map<InfoId, HTMLButtonElement>());

  const start = viewpoint('living');
  const cam = useRef<Camera>({ x: start.x, y: EYE_H, z: start.z, yaw: start.yaw, pitch: start.pitch, fov: 68 });
  const view = useRef({ zoom: 1, zoomTarget: 1, base: 68, yawTarget: null as number | null, pitchTarget: null as number | null, vel: 0 });
  const drag = useRef({ pointers: new Map<number, { x: number; y: number }>(), lastT: 0, pinch: 0 });
  const walk = useRef<Walk | null>(null);
  const dirty = useRef(true);
  const state = useRef({ room: 'living' as RoomId, auto: false, reduced: false, visible: true });

  useEffect(() => {
    state.current.room = room;
    state.current.auto = auto;
    state.current.reduced = reduced;
    dirty.current = true;
  }, [room, auto, reduced]);

  // ---- Entering: load the renderer, then draw. ----
  const enter = useCallback(async () => {
    setPhase('loading');
    setLost(false);
    try {
      const { createEngine } = await import('./engine');
      const canvas = canvasRef.current;
      const engine = canvas ? createEngine(canvas) : null;
      if (!engine) {
        setPhase('unsupported');
        return;
      }
      engineRef.current = engine;
      setPhase('ready');
    } catch {
      setPhase('unsupported');
    }
  }, []);

  useEffect(() => {
    if (phase === 'ready') stageRef.current?.focus({ preventScroll: true });
  }, [phase]);

  // ---- The frame loop. ----
  useEffect(() => {
    if (phase !== 'ready') return;
    const engine = engineRef.current!;
    const stage = stageRef.current!;
    const canvas = canvasRef.current!;
    let raf = 0;
    let last = performance.now();
    let lastWater = 0;

    const resize = () => {
      engine.resize();
      view.current.base = baseFov(canvas.clientWidth, canvas.clientHeight);
      dirty.current = true;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      state.current.visible = e.isIntersecting;
      dirty.current = true;
    });
    io.observe(stage);
    const onLost = (e: Event) => {
      e.preventDefault();
      engineRef.current = null;
      setLost(true);
      setPhase('cover');
    };
    canvas.addEventListener('webglcontextlost', onLost);

    const place = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      spotRefs.current.forEach((el) => {
        const x = Number(el.dataset.x), y = Number(el.dataset.y), z = Number(el.dataset.z);
        const p = engine.project([x, y, z]);
        const dist = Math.hypot(x - cam.current.x, y - cam.current.y, z - cam.current.z);
        const inView = p.front && p.x > -40 && p.x < w + 40 && p.y > -40 && p.y < h + 40;
        // Only the drawn ring shrinks with distance: the button itself stays ≥ 44 px to touch.
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
        el.style.setProperty('--s', clamp(2.4 / dist, 0.55, 1.1).toFixed(3));
        el.dataset.inView = inView ? 'true' : 'false';
      });
      const m = markerRef.current;
      if (m) m.setAttribute('transform', `translate(${cam.current.x.toFixed(2)} ${cam.current.z.toFixed(2)}) rotate(${cam.current.yaw.toFixed(1)})`);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!state.current.visible || document.hidden) return;
      const c = cam.current;
      const v = view.current;
      let changed = dirty.current;

      const wk = walk.current;
      if (wk) {
        const t = clamp((now - wk.t0) / (wk.dur * 1000), 0, 1);
        let s = ease(t) * wk.total;
        let i = 0;
        while (i < wk.lens.length - 1 && s > wk.lens[i]) s -= wk.lens[i++];
        const [ax, az] = wk.pts[i];
        const [bx, bz] = wk.pts[i + 1];
        const k = wk.lens[i] > 0 ? s / wk.lens[i] : 1;
        c.x = ax + (bx - ax) * k;
        c.z = az + (bz - az) * k;
        const heading = (Math.atan2(bx - ax, -(bz - az)) * 180) / Math.PI;
        wk.follow += turn(wk.follow, heading) * (1 - Math.exp(-dt * 7));
        const vp = viewpoint(wk.to);
        c.yaw = wk.follow + turn(wk.follow, vp.yaw) * smooth(0.55, 1, t);
        c.pitch = wk.pitch0 + (vp.pitch - wk.pitch0) * smooth(0, 1, t);
        changed = true;
        if (t >= 1) {
          walk.current = null;
          c.yaw = vp.yaw;
          setRoom(wk.to);
          setDest(null);
        }
      } else {
        if (drag.current.pointers.size === 0) {
          if (!state.current.reduced && Math.abs(v.vel) > 0.5) {
            c.yaw += v.vel * dt;
            v.vel *= Math.exp(-dt * 5);
            changed = true;
          } else v.vel = 0;
          if (v.yawTarget !== null) {
            const d = turn(c.yaw, v.yawTarget);
            if (Math.abs(d) < 0.1 || state.current.reduced) {
              c.yaw = v.yawTarget;
              v.yawTarget = null;
            } else c.yaw += d * (1 - Math.exp(-dt * 9));
            changed = true;
          }
          if (v.pitchTarget !== null) {
            const d = v.pitchTarget - c.pitch;
            if (Math.abs(d) < 0.1 || state.current.reduced) {
              c.pitch = v.pitchTarget;
              v.pitchTarget = null;
            } else c.pitch += d * (1 - Math.exp(-dt * 9));
            changed = true;
          }
          if (state.current.auto && !state.current.reduced) {
            c.yaw += 5 * dt;
            changed = true;
          }
        }
      }
      if (Math.abs(v.zoomTarget - v.zoom) > 0.001) {
        v.zoom += (v.zoomTarget - v.zoom) * (state.current.reduced ? 1 : 1 - Math.exp(-dt * 10));
        changed = true;
      }
      c.fov = v.base * v.zoom;
      c.yaw = ((c.yaw % 360) + 540) % 360 - 180;

      // The water moves when it can be seen (the patio, the living's window, a walk), at 30 frames a second.
      const water = !state.current.reduced && (wk !== null || state.current.room === 'patio' || state.current.room === 'living');
      if (water && now - lastWater > 33) {
        lastWater = now;
        changed = true;
      }
      if (changed) {
        engine.render(c, now / 1000);
        place();
        dirty.current = false;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
    };
  }, [phase]);

  useEffect(() => () => engineRef.current?.dispose(), []);

  // ---- Moving between rooms. ----
  const goTo = useCallback(
    (to: RoomId) => {
      const from = state.current.room;
      if (walk.current || to === from || phase !== 'ready') return;
      const vp = viewpoint(to);
      const c = cam.current;
      setOpenInfo(null);
      view.current.yawTarget = view.current.pitchTarget = null;
      view.current.vel = 0;
      setAnnounce(text.room[to].arrived);
      if (state.current.reduced) {
        Object.assign(c, { x: vp.x, z: vp.z, yaw: vp.yaw, pitch: vp.pitch });
        setRoom(to);
        dirty.current = true;
        return;
      }
      const pts: [number, number][] = [[c.x, c.z], ...route(from, to).map((s) => [s.x, s.z] as [number, number]), [vp.x, vp.z]];
      const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
      const total = lens.reduce((a, b) => a + b, 0);
      walk.current = { pts, lens, total, t0: performance.now(), dur: clamp(total / 3.2, 1.1, 3.4), pitch0: c.pitch, follow: c.yaw, to };
      setDest(to);
    },
    [phase, text.room],
  );

  // ---- Looking around: pointer, pinch, wheel (only in full screen or with Ctrl), keys. ----
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'ready' || (e.target as HTMLElement).closest('button, a, .t360-ui')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current.lastT = e.timeStamp;
    view.current.vel = 0;
    view.current.yawTarget = view.current.pitchTarget = null;
    if (drag.current.pointers.size === 2) {
      const [a, b] = [...drag.current.pointers.values()];
      drag.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const prev = d.pointers.get(e.pointerId);
    if (!prev || walk.current) return;
    d.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c = cam.current;
    if (d.pointers.size === 1) {
      const k = c.fov / Math.max(stageRef.current?.clientHeight ?? 1, 1);
      const dyaw = -(e.clientX - prev.x) * k;
      c.yaw += dyaw;
      c.pitch = clamp(c.pitch + (e.clientY - prev.y) * k, -70, 70);
      const dts = Math.max((e.timeStamp - d.lastT) / 1000, 0.008);
      view.current.vel = view.current.vel * 0.4 + (dyaw / dts) * 0.6;
      d.lastT = e.timeStamp;
    } else if (d.pointers.size === 2) {
      const [a, b] = [...d.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (d.pinch > 0) view.current.zoomTarget = view.current.zoom = clamp(view.current.zoom * (d.pinch / dist), 0.5, 1.25);
      d.pinch = dist;
    }
    dirty.current = true;
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    drag.current.pointers.delete(e.pointerId);
    if (e.timeStamp - drag.current.lastT > 80) view.current.vel = 0;
    if (drag.current.pointers.size < 2) drag.current.pinch = 0;
  };

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || phase !== 'ready') return;
    const onWheel = (e: WheelEvent) => {
      if (!expanded && !e.ctrlKey) return;
      e.preventDefault();
      view.current.zoomTarget = clamp(view.current.zoomTarget * (1 + e.deltaY * 0.0012), 0.5, 1.25);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [phase, expanded]);

  const nudge = (dyaw: number, dpitch = 0) => {
    const v = view.current;
    v.yawTarget = (v.yawTarget ?? cam.current.yaw) + dyaw;
    if (dpitch) v.pitchTarget = clamp((v.pitchTarget ?? cam.current.pitch) + dpitch, -70, 70);
  };
  const zoom = (f: number) => {
    view.current.zoomTarget = clamp(view.current.zoomTarget * f, 0.5, 1.25);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      if (openInfo) {
        const id = openInfo;
        setOpenInfo(null);
        infoButtons.current.get(id)?.focus();
      } else if (expanded) toggleExpanded();
      return;
    }
    if (e.target !== e.currentTarget || phase !== 'ready') return;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => nudge(-20),
      ArrowRight: () => nudge(20),
      ArrowUp: () => nudge(0, 10),
      ArrowDown: () => nudge(0, -10),
      '+': () => zoom(0.85),
      '=': () => zoom(0.85),
      '-': () => zoom(1 / 0.85),
    };
    const run = keys[e.key];
    if (run) {
      e.preventDefault();
      run();
    }
  };

  /** A hotspot that gets the keyboard's focus while off screen turns the view toward itself. */
  const face = (x: number, y: number, z: number) => {
    const c = cam.current;
    const yaw = (Math.atan2(x - c.x, -(z - c.z)) * 180) / Math.PI;
    if (Math.abs(turn(c.yaw, yaw)) > c.fov * 0.4) view.current.yawTarget = yaw;
    const pitch = (Math.atan2(y - c.y, Math.hypot(x - c.x, z - c.z)) * 180) / Math.PI;
    if (Math.abs(pitch - c.pitch) > c.fov * 0.35) view.current.pitchTarget = clamp(pitch, -60, 60);
  };

  // ---- Full screen: the Fullscreen API where it exists, a fixed layer where it does not (iPhone). ----
  const toggleExpanded = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (document.fullscreenEnabled) {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void wrap.requestFullscreen().catch(() => setExpanded(true));
    } else setExpanded((x) => !x);
  }, []);
  useEffect(() => {
    const onChange = () => setExpanded(document.fullscreenElement === wrapRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  useEffect(() => {
    if (!expanded || document.fullscreenElement) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = before;
    };
  }, [expanded]);

  const ready = phase === 'ready';
  const here = dest ?? room;
  const index = ROOM_IDS.indexOf(here) + 1;
  const links = ready && !dest ? linksFrom(room) : [];
  const infos = ready && !dest ? INFO_POINTS.filter((p) => p.room === room) : [];
  const info = openInfo ? text.info[openInfo] : null;
  const hintId = 't360-hint';

  return (
    <div ref={wrapRef} className="t360" data-phase={phase} data-expanded={expanded ? 'true' : undefined}>
      <div
        ref={stageRef}
        className="t360-stage"
        tabIndex={ready ? 0 : -1}
        role={ready ? 'group' : undefined}
        aria-roledescription={ready ? text.label : undefined}
        aria-label={ready ? text.room[room].canvas : text.label}
        aria-describedby={ready ? hintId : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <canvas ref={canvasRef} className="t360-canvas" aria-hidden />

        {ready ? (
          <>
            <div className="t360-spots" data-moving={dest ? 'true' : undefined}>
              {links.map((l) => (
                <button
                  key={`${room}-${l.to}`}
                  type="button"
                  ref={(el) => {
                    if (el) spotRefs.current.set(`link-${l.to}`, el);
                    else spotRefs.current.delete(`link-${l.to}`);
                  }}
                  data-x={l.x}
                  data-y={0.03}
                  data-z={l.z}
                  className="t360-spot t360-door"
                  onClick={() => goTo(l.to)}
                  onFocus={() => face(l.x, 0.03, l.z)}
                >
                  <span aria-hidden className="t360-door-ring" />
                  <span className="t360-door-label">{text.room[l.to].goTo}</span>
                </button>
              ))}
              {infos.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  ref={(el) => {
                    if (el) {
                      spotRefs.current.set(`info-${p.id}`, el);
                      infoButtons.current.set(p.id, el);
                    } else {
                      spotRefs.current.delete(`info-${p.id}`);
                      infoButtons.current.delete(p.id);
                    }
                  }}
                  data-x={p.x}
                  data-y={p.y}
                  data-z={p.z}
                  aria-expanded={openInfo === p.id}
                  aria-controls="t360-card"
                  aria-label={text.info[p.id].open}
                  className="t360-spot t360-info"
                  onClick={() => setOpenInfo((o) => (o === p.id ? null : p.id))}
                  onFocus={() => face(p.x, p.y, p.z)}
                >
                  <Info aria-hidden size={16} strokeWidth={2} />
                </button>
              ))}
            </div>

            <div className="t360-top t360-ui">
              <p className="t360-where">
                <span className="readout t360-count">
                  {String(index).padStart(2, '0')}/{String(ROOM_IDS.length).padStart(2, '0')}
                </span>
                <span className="t360-room">{text.room[here].name}</span>
              </p>
              <span className="site-demo">{text.demoBadge}</span>
            </div>

            <div className="t360-plan t360-ui" data-open={planOpen ? 'true' : undefined}>
              <FloorPlan room={here} markerRef={markerRef} onPick={goTo} className="t360-plan-svg" />
            </div>

            {info ? (
              <div id="t360-card" className="t360-card t360-ui" role="region" aria-label={info.title}>
                <h3 className="t360-card-title">{info.title}</h3>
                <p className="t360-card-text">{info.text}</p>
                <button
                  type="button"
                  className="t360-icon t360-card-close"
                  aria-label={text.close}
                  onClick={() => {
                    const id = openInfo!;
                    setOpenInfo(null);
                    infoButtons.current.get(id)?.focus();
                  }}
                >
                  <X aria-hidden size={18} />
                </button>
              </div>
            ) : null}

            <div className="t360-bar t360-ui">
              <nav aria-label={text.rooms} className="t360-rooms no-scrollbar">
                <ul>
                  {ROOM_IDS.map((id) => (
                    <li key={id}>
                      <button type="button" className="t360-chip" aria-current={id === here ? 'location' : undefined} onClick={() => goTo(id)}>
                        {text.room[id].name}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="t360-tools">
                <button type="button" className="t360-icon" aria-label={text.left} onClick={() => nudge(-45)}>
                  <RotateCcw aria-hidden size={18} />
                </button>
                <button type="button" className="t360-icon" aria-label={text.right} onClick={() => nudge(45)}>
                  <RotateCw aria-hidden size={18} />
                </button>
                <button type="button" className="t360-icon t360-hide-sm" aria-label={text.zoomIn} onClick={() => zoom(0.8)}>
                  <ZoomIn aria-hidden size={18} />
                </button>
                <button type="button" className="t360-icon t360-hide-sm" aria-label={text.zoomOut} onClick={() => zoom(1.25)}>
                  <ZoomOut aria-hidden size={18} />
                </button>
                {!reduced ? (
                  <button type="button" className="t360-icon" aria-label={text.auto} aria-pressed={auto} onClick={() => setAuto((a) => !a)}>
                    <Orbit aria-hidden size={18} />
                  </button>
                ) : null}
                <button type="button" className="t360-icon t360-plan-toggle" aria-label={text.plan} aria-pressed={planOpen} onClick={() => setPlanOpen((o) => !o)}>
                  <MapIcon aria-hidden size={18} />
                </button>
                <button type="button" className="t360-icon" aria-label={expanded ? text.exitFullscreen : text.fullscreen} onClick={toggleExpanded}>
                  {expanded ? <Minimize2 aria-hidden size={18} /> : <Maximize2 aria-hidden size={18} />}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="t360-cover" style={{ backgroundImage: `url(${posterUrl})` }}>
            <div className="t360-cover-shade" aria-hidden />
            <div className="t360-cover-body">
              <span className="site-demo">{text.demoBadge}</span>
              {phase === 'unsupported' ? (
                <>
                  <p className="t360-cover-note">{text.unsupported}</p>
                  <FloorPlan room="living" className="t360-cover-plan" />
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-primary" onClick={enter} disabled={phase === 'loading'} aria-busy={phase === 'loading'}>
                    {phase === 'loading' ? text.loading : text.enter}
                  </button>
                  <p className="t360-cover-note">{lost ? text.lost : text.coverNote}</p>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      {ready ? (
        <p id={hintId} className="label t360-hint">
          <span>{text.hint}</span> <span className="t360-hint-keys">{text.hintKeys}</span>
        </p>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
