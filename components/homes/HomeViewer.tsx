'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Box, Footprints, Info, Map as MapIcon, Maximize2, Minimize2, Orbit, Pause, Play, RotateCcw, RotateCw, Route, Trash2, Undo2, View, X, ZoomIn, ZoomOut } from 'lucide-react';
import { HOMES } from '@/lib/homes';
import { clipWalk, coreBounds, EYE_H, linksFrom, roomAt, route, viewpoint, WALK_EYE_H, type Home } from '@/lib/homes/model';
import { useMediaQuery } from '@/lib/useMediaQuery';
import type { BuildStage, Camera, Engine, Look } from './engine';
import { I } from '@/components/portal/glyphs';
import { PlanView, type PlanLabel } from './PlanView';
import './viewer.css';

export type ViewerMode = 'tour' | 'model' | 'walk';

export interface HomeViewerText {
  label: string;
  enter: string;
  loading: string;
  /** The staged loader's steps (the portal's skin). */
  build?: { label: string; plan: string; walls: string; furniture: string; light: string };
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
  /** The three ways to see the home; only needed when the viewer offers more than the tour. */
  modes?: { label: string; tour: string; model: string; walk: string };
  model?: { enter: string; hint: string; reset: string };
  walk?: {
    hint: string;
    planLabel: string;
    suggested: string;
    clear: string;
    play: string;
    pause: string;
    resume: string;
    restart: string;
    edit: string;
    step: string;
    /** «1,5 m»: the walkthrough's eye height. */
    eye: string;
    cut: string;
    empty: string;
    /** «{m} m a 1,5 m de altura». */
    length: string;
    done: string;
  };
  room: Record<string, { name: string; goTo: string; arrived: string; canvas: string }>;
  info: Record<string, { title: string; text: string; open: string }>;
  planLabels?: Record<string, PlanLabel>;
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
  to: string;
}

interface Stroll {
  pts: [number, number][];
  lens: number[];
  total: number;
  /** Meters walked. */
  s: number;
  playing: boolean;
  follow: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, t: number) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
/** The shortest turn from `a` to `b`, in degrees (−180…180). */
const turn = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const headingOf = (ax: number, az: number, bx: number, bz: number) => (Math.atan2(bx - ax, -(bz - az)) * 180) / Math.PI;

/** The walking pace of the walkthrough, m/s, and the reduced-motion step. */
const PACE = 1.25;
const STEP = 1.5;

/** The field of view that keeps about 75° across, whatever the screen's shape (a phone held upright gets a taller one). */
function baseFov(w: number, h: number): number {
  const aspect = w / Math.max(h, 1);
  if (aspect >= 1.25) return 68;
  const v = (2 * Math.atan(Math.tan((75 * Math.PI) / 360) / aspect) * 180) / Math.PI;
  return clamp(v, 68, 100);
}

const lengths = (pts: [number, number][]) => pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));

/** Where a walk of `s` meters along `pts` stands, and the heading it would take looking `ahead` meters on. */
function along(pts: [number, number][], lens: number[], s: number): [number, number] {
  let i = 0;
  let rest = s;
  while (i < lens.length - 1 && rest > lens[i]) rest -= lens[i++];
  const [ax, az] = pts[i];
  const [bx, bz] = pts[Math.min(i + 1, pts.length - 1)];
  const k = lens[i] > 0 ? clamp(rest / lens[i], 0, 1) : 1;
  return [ax + (bx - ax) * k, az + (bz - az) * k];
}

/** The orbit that frames the home's cut-away model. */
function fitOrbit(home: Home, w: number, h: number) {
  const c = coreBounds(home);
  const diag = Math.hypot(c.x1 - c.x0, c.z1 - c.z0);
  const fov = 40;
  const aspect = w / Math.max(h, 1);
  const half = Math.tan((fov * Math.PI) / 360);
  const dist = Math.max(diag / (2 * half), diag / (2 * half * aspect)) * 1.02;
  return { tx: (c.x0 + c.x1) / 2, ty: 0.6, tz: (c.z0 + c.z1) / 2, az: 200, el: 54, dist, fit: dist, fov };
}

/**
 * A home, three ways (`/<locale>/tour-360/` and each listing of `/<locale>/propiedades/`):
 * - **Recorrido 360°**: stand in each room and look around; the rings at the doors walk you to the next room (through
 *   the doors, never through a wall), the «i» points open a detail, the corner plan shows where you stand.
 * - **Maqueta 3D**: the home without its roof, to turn around and zoom; each room's name takes you inside.
 * - **Plano y recorrido**: draw a line over the floor plan and the camera walks it at 1.5 m, as a person would; the line
 *   is cut where it meets a wall.
 * A cover with one action first: only then does the WebGL renderer load (`import('./engine')`), so pages stay light.
 * Nothing starts by itself. Reduced motion: no walking animations (cuts and steps), no inertia, still water. The camera
 * lives in refs and the frame loop draws only when something changed, so a resting viewer costs nothing.
 */
/** The event that picks the viewer's mode from outside it (detail: the mode). */
export const VIEWER_MODE_EVENT = 'homeviewer:mode';

/** The viewer's icons: Eclipse's (lucide) on the site and the 360 tour, the portal's own glyphs on the portal. */
const ICONS = {
  eclipse: { tour: View, model: Box, walk: Route, step: Footprints, clear: Trash2, play: Play, pause: Pause, undo: Undo2, restart: RotateCcw, left: RotateCcw, right: RotateCw, zoomIn: ZoomIn, zoomOut: ZoomOut, orbit: Orbit, info: Info, plan: MapIcon, expand: Maximize2, shrink: Minimize2, close: X },
  portal: { tour: I.tour, model: I.model, walk: I.walk, step: I.walk, clear: I.trash, play: I.play, pause: I.pause, undo: I.undo, restart: I.reset, left: I.turnLeft, right: I.turnRight, zoomIn: I.zoomIn, zoomOut: I.zoomOut, orbit: I.orbit, info: I.info, plan: I.map, expand: I.expand, shrink: I.shrink, close: I.close },
} as const;

/** The staged build, in order: what the loader draws as each one really ends (`createEngineStaged`). */
const BUILD = ['plan', 'walls', 'furniture', 'light'] as const;
const BUILD_AT: Record<BuildStage, number> = { walls: 2, furniture: 3, light: 4 };
/** On the portal each stage stays on screen at least this long, so the build reads; the 360 tour never waits. */
const STAGE_MS = 220;

export function HomeViewer({
  homeId,
  text,
  posterUrl,
  modes = ['tour'],
  initialMode,
  locale = 'es',
  primary = true,
  look = 'classic',
  skin = look === 'portal' ? 'portal' : 'eclipse',
}: {
  locale?: string;
  /** The controls' skin: Eclipse's (dark glass, lucide) or the portal's (its glyphs, the staged loader). */
  skin?: 'eclipse' | 'portal';
  /** The engine's light and colour: `portal` on the property portal, `classic` (the 360 tour). */
  look?: Look;
  /** Whether the viewer's main buttons take the screen's one solid amber (not next to a live auction's «Ofertar»). */
  primary?: boolean;
  homeId: string;
  text: HomeViewerText;
  posterUrl: string;
  modes?: ViewerMode[];
  initialMode?: ViewerMode;
}) {
  const home = HOMES[homeId];
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [phase, setPhase] = useState<Phase>('cover');
  /** How far the staged build got: 0 fetching the renderer, 1 plan, 2 walls, 3 furniture, 4 light. */
  const [build, setBuild] = useState(0);
  const Ic = ICONS[skin];
  const [lost, setLost] = useState(false);
  const [mode, setMode] = useState<ViewerMode>(initialMode ?? modes[0]);
  const [room, setRoom] = useState(home.start);
  const [dest, setDest] = useState<string | null>(null);
  const [openInfo, setOpenInfo] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [auto, setAuto] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [announce, setAnnounce] = useState('');
  // The walkthrough: the drawn line, whether it was cut at a wall, and whether it is being walked.
  const [path, setPath] = useState<[number, number][]>([]);
  const [cut, setCut] = useState(false);
  const [strollState, setStrollState] = useState<'draw' | 'walking' | 'paused' | 'done'>('draw');
  /** «Recorrer» before the renderer was ready: the walk starts once it is. */
  const pendingPlay = useRef(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerRef = useRef<SVGGElement>(null);
  const drawRef = useRef<SVGSVGElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const spotRefs = useRef(new Map<string, HTMLElement>());
  const infoButtons = useRef(new Map<string, HTMLButtonElement>());

  const start = viewpoint(home, home.start);
  const cam = useRef<Camera>({ x: start.x, y: EYE_H, z: start.z, yaw: start.yaw, pitch: start.pitch, fov: 68 });
  const view = useRef({ zoom: 1, zoomTarget: 1, base: 68, yawTarget: null as number | null, pitchTarget: null as number | null, vel: 0 });
  const orbit = useRef(fitOrbit(home, 16, 9));
  const drag = useRef({ pointers: new Map<number, { x: number; y: number }>(), lastT: 0, pinch: 0 });
  const walk = useRef<Walk | null>(null);
  const stroll = useRef<Stroll | null>(null);
  const drawing = useRef<{ id: number } | null>(null);
  const dirty = useRef(true);
  const state = useRef({ room: home.start, mode: mode, auto: false, reduced: false, visible: true });

  // Rooms whose view reaches the pool: the water moves only while it can be seen.
  const waterRooms = useMemo(() => {
    if (home.site.kind !== 'garden' || !home.site.pool) return new Set<string>();
    const out = new Set(home.rooms.filter((r) => !r.interior).map((r) => r.id));
    for (const o of home.openings) {
      if (o.bottom > 0.05 || o.kind === 'door') continue;
      const mid = (o.from + o.to) / 2;
      const pts = o.axis === 'x' ? [[mid, o.at - 0.2], [mid, o.at + 0.2]] : [[o.at - 0.2, mid], [o.at + 0.2, mid]];
      const rs = pts.map(([x, z]) => roomAt(home, x, z));
      if (rs.some((r) => r && !r.interior)) rs.forEach((r) => r && out.add(r.id));
    }
    return out;
  }, [home]);

  useEffect(() => {
    state.current.room = room;
    state.current.mode = mode;
    state.current.auto = auto;
    state.current.reduced = reduced;
    dirty.current = true;
  }, [room, mode, auto, reduced]);

  // ---- Loading the renderer. ----
  const load = useCallback(async () => {
    setPhase('loading');
    setBuild(0);
    setLost(false);
    // Between stages: let the page paint the stage that just ended and, on the portal, keep it a moment.
    const dwell = skin === 'portal' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? STAGE_MS : 0;
    let since = performance.now();
    const between = async () => {
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      const wait = dwell - (performance.now() - since);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      since = performance.now();
    };
    try {
      const { createEngineStaged } = await import('./engine');
      setBuild(1);
      await between();
      const canvas = canvasRef.current;
      const engine = canvas ? await createEngineStaged(canvas, home, look, (s) => setBuild(BUILD_AT[s]), between) : null;
      if (!engine) {
        setPhase('unsupported');
        return;
      }
      if (dwell) await between();
      engineRef.current = engine;
      setPhase('ready');
    } catch {
      setPhase('unsupported');
    }
  }, [home, look, skin]);

  useEffect(() => {
    if (phase === 'ready' && !(mode === 'walk' && strollState === 'draw')) stageRef.current?.focus({ preventScroll: true });
  }, [phase, mode, strollState]);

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
      const o = orbit.current;
      const fresh = fitOrbit(home, canvas.clientWidth, canvas.clientHeight);
      const k = o.dist / o.fit;
      Object.assign(o, { fit: fresh.fit, dist: fresh.fit * k });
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

    const place = (eye: [number, number, number]) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      spotRefs.current.forEach((el) => {
        const x = Number(el.dataset.x), y = Number(el.dataset.y), z = Number(el.dataset.z);
        const p = engine.project([x, y, z]);
        const dist = Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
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
      const md = state.current.mode;
      let changed = dirty.current;

      if (md === 'model') {
        const o = orbit.current;
        if (drag.current.pointers.size === 0 && !state.current.reduced && Math.abs(v.vel) > 0.5) {
          o.az += v.vel * dt;
          v.vel *= Math.exp(-dt * 5);
          changed = true;
        } else if (drag.current.pointers.size === 0) v.vel = 0;
        if (v.yawTarget !== null) {
          const d = turn(o.az, v.yawTarget);
          if (Math.abs(d) < 0.1 || state.current.reduced) {
            o.az = v.yawTarget;
            v.yawTarget = null;
          } else o.az += d * (1 - Math.exp(-dt * 9));
          changed = true;
        }
        if (state.current.auto && !state.current.reduced && drag.current.pointers.size === 0) {
          o.az += 6 * dt;
          changed = true;
        }
        const target = o.fit * v.zoomTarget;
        if (Math.abs(target - o.dist) > 0.01) {
          o.dist += (target - o.dist) * (state.current.reduced ? 1 : 1 - Math.exp(-dt * 10));
          changed = true;
        }
        if (changed) {
          const a = (o.az * Math.PI) / 180, e = (o.el * Math.PI) / 180;
          const eye: [number, number, number] = [o.tx - Math.sin(a) * Math.cos(e) * o.dist, o.ty + Math.sin(e) * o.dist, o.tz + Math.cos(a) * Math.cos(e) * o.dist];
          engine.render({ x: eye[0], y: eye[1], z: eye[2], yaw: o.az, pitch: -o.el, fov: o.fov }, now / 1000, { cutaway: true });
          place(eye);
          dirty.current = false;
        }
        return;
      }

      const wk = walk.current;
      const st = stroll.current;
      if (md === 'walk' && st) {
        if (st.playing) {
          st.s = Math.min(st.total, st.s + PACE * dt);
          if (st.s >= st.total) {
            st.playing = false;
            setStrollState('done');
            setAnnounce(text.walk?.done ?? '');
          }
          changed = true;
        }
        if (st.playing || changed) {
          const [x, z] = along(st.pts, st.lens, st.s);
          const [ax, az] = along(st.pts, st.lens, Math.min(st.total, st.s + 1.2));
          if (Math.hypot(ax - x, az - z) > 0.05) {
            const heading = headingOf(x, z, ax, az);
            st.follow += turn(st.follow, heading) * (state.current.reduced ? 1 : 1 - Math.exp(-dt * 4));
          }
          c.x = x;
          c.z = z;
          c.y = WALK_EYE_H;
          if (st.playing) {
            // Looking where the walk goes, the way a person does; the visitor may look around when it stops.
            c.yaw = st.follow;
            c.pitch += (-5 - c.pitch) * (1 - Math.exp(-dt * 3));
          }
        }
      } else if (wk) {
        const t = clamp((now - wk.t0) / (wk.dur * 1000), 0, 1);
        let rest = ease(t) * wk.total;
        let i = 0;
        while (i < wk.lens.length - 1 && rest > wk.lens[i]) rest -= wk.lens[i++];
        const [ax, az] = wk.pts[i];
        const [bx, bz] = wk.pts[i + 1];
        const k = wk.lens[i] > 0 ? rest / wk.lens[i] : 1;
        c.x = ax + (bx - ax) * k;
        c.z = az + (bz - az) * k;
        wk.follow += turn(wk.follow, headingOf(ax, az, bx, bz)) * (1 - Math.exp(-dt * 7));
        const vp = viewpoint(home, wk.to);
        c.yaw = wk.follow + turn(wk.follow, vp.yaw) * smooth(0.55, 1, t);
        c.pitch = wk.pitch0 + (vp.pitch - wk.pitch0) * smooth(0, 1, t);
        changed = true;
        if (t >= 1) {
          walk.current = null;
          c.yaw = vp.yaw;
          setRoom(wk.to);
          setDest(null);
        }
      }
      if (!wk && !(st && st.playing)) {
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
          if (state.current.auto && !state.current.reduced && md === 'tour') {
            c.yaw += 5 * dt;
            changed = true;
          }
        }
      }
      if (Math.abs(v.zoomTarget - v.zoom) > 0.001) {
        v.zoom += (v.zoomTarget - v.zoom) * (state.current.reduced ? 1 : 1 - Math.exp(-dt * 10));
        changed = true;
      }
      c.fov = v.base * clamp(v.zoom, 0.5, 1.25);
      c.yaw = ((c.yaw % 360) + 540) % 360 - 180;

      const water = !state.current.reduced && (wk !== null || !!st?.playing || waterRooms.has(state.current.room));
      if (water && now - lastWater > 33) {
        lastWater = now;
        changed = true;
      }
      if (changed) {
        engine.render(c, now / 1000);
        place([c.x, c.y, c.z]);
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
  }, [phase, home, text.walk, waterRooms]);

  useEffect(() => () => engineRef.current?.dispose(), []);

  // ---- Modes. ----
  const switchMode = useCallback(
    (m: ViewerMode) => {
      if (m === mode) return;
      walk.current = null;
      setDest(null);
      setOpenInfo(null);
      setAuto(false);
      view.current.vel = 0;
      view.current.yawTarget = view.current.pitchTarget = null;
      view.current.zoomTarget = view.current.zoom = 1;
      if (m === 'tour') {
        // Back to the tour: in the room where the walkthrough stopped, or where the tour was.
        const here = roomAt(home, cam.current.x, cam.current.z);
        const r = mode === 'walk' && stroll.current && here ? here.id : room;
        const vp = viewpoint(home, r);
        Object.assign(cam.current, mode === 'walk' && stroll.current ? { y: EYE_H } : { x: vp.x, y: EYE_H, z: vp.z, yaw: vp.yaw, pitch: vp.pitch });
        setRoom(r);
      }
      if (m === 'walk') {
        stroll.current = null;
        setStrollState('draw');
      }
      setMode(m);
      dirty.current = true;
    },
    [mode, home, room],
  );

  // Buttons outside the viewer (the listing's gallery) pick a mode: `window.dispatchEvent(new CustomEvent(VIEWER_MODE_EVENT, { detail: 'model' }))`.
  useEffect(() => {
    const onPick = (e: Event) => {
      const m = (e as CustomEvent<ViewerMode>).detail;
      if (modes.includes(m)) switchMode(m);
    };
    window.addEventListener(VIEWER_MODE_EVENT, onPick);
    return () => window.removeEventListener(VIEWER_MODE_EVENT, onPick);
  }, [modes, switchMode]);

  // ---- Moving between rooms (tour). ----
  const goTo = useCallback(
    (to: string) => {
      const from = state.current.room;
      if (walk.current || to === from || phase !== 'ready') return;
      const vp = viewpoint(home, to);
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
      const pts: [number, number][] = [[c.x, c.z], ...route(home, from, to).map((s) => [s.x, s.z] as [number, number]), [vp.x, vp.z]];
      const lens = lengths(pts);
      const total = lens.reduce((a, b) => a + b, 0);
      walk.current = { pts, lens, total, t0: performance.now(), dur: clamp(total / 3.2, 1.1, 3.4), pitch0: c.pitch, follow: c.yaw, to };
      setDest(to);
    },
    [phase, text.room, home],
  );

  /** From the cut-away model: straight into a room's tour. */
  const enterRoom = (id: string) => {
    const vp = viewpoint(home, id);
    Object.assign(cam.current, { x: vp.x, y: EYE_H, z: vp.z, yaw: vp.yaw, pitch: vp.pitch });
    setRoom(id);
    setAnnounce(text.room[id].arrived);
    setMode('tour');
    view.current.zoomTarget = view.current.zoom = 1;
    dirty.current = true;
  };

  // ---- The walkthrough: drawing on the plan, then walking it. ----
  const toPlan = (e: { clientX: number; clientY: number }): [number, number] | null => {
    const svg = drawRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  };
  const extend = (pts: [number, number][], p: [number, number]): { pts: [number, number][]; cut: boolean } => {
    const lastP = pts[pts.length - 1];
    if (!roomAt(home, p[0], p[1])) return { pts, cut: true };
    if (lastP && Math.hypot(p[0] - lastP[0], p[1] - lastP[1]) < 0.25) return { pts, cut: false };
    const next = [...pts, p];
    const clipped = clipWalk(home, next);
    return clipped;
  };
  const onDrawDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = toPlan(e);
    if (!p || !roomAt(home, p[0], p[1])) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = { id: e.pointerId };
    setPath([p]);
    setCut(false);
  };
  const onDrawMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drawing.current || drawing.current.id !== e.pointerId || cut) return;
    const p = toPlan(e);
    if (!p) return;
    setPath((pts) => {
      const r = extend(pts, p);
      if (r.cut) {
        setCut(true);
        drawing.current = null;
      }
      return r.pts;
    });
  };
  const onDrawUp = () => {
    drawing.current = null;
  };

  const startStroll = useCallback(
    (pts: [number, number][]) => {
      if (pts.length < 2) return;
      const lens = lengths(pts);
      const total = lens.reduce((a, b) => a + b, 0);
      const follow = headingOf(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
      stroll.current = { pts, lens, total, s: 0, playing: !state.current.reduced, follow };
      Object.assign(cam.current, { x: pts[0][0], y: WALK_EYE_H, z: pts[0][1], yaw: follow, pitch: -5 });
      view.current.zoomTarget = view.current.zoom = 1;
      setStrollState(state.current.reduced ? 'paused' : 'walking');
      dirty.current = true;
    },
    [],
  );
  const play = () => {
    if (path.length < 2) return;
    if (phase !== 'ready') {
      pendingPlay.current = true;
      void load();
      return;
    }
    startStroll(path);
  };
  useEffect(() => {
    if (phase !== 'ready' || !pendingPlay.current) return;
    const id = requestAnimationFrame(() => {
      pendingPlay.current = false;
      startStroll(path);
    });
    return () => cancelAnimationFrame(id);
  }, [phase, path, startStroll]);
  const togglePause = () => {
    const st = stroll.current;
    if (!st) return;
    if (strollState === 'done') {
      startStroll(st.pts);
      return;
    }
    st.playing = !st.playing;
    setStrollState(st.playing ? 'walking' : 'paused');
    dirty.current = true;
  };
  const stepOn = () => {
    const st = stroll.current;
    if (!st) return;
    st.s = Math.min(st.total, st.s + STEP);
    if (st.s >= st.total) setStrollState('done');
    // A step looks along the way.
    const [x, z] = along(st.pts, st.lens, st.s);
    const [ax, az] = along(st.pts, st.lens, Math.min(st.total, st.s + 1.2));
    if (Math.hypot(ax - x, az - z) > 0.05) cam.current.yaw = st.follow = headingOf(x, z, ax, az);
    dirty.current = true;
  };
  const editPath = () => {
    stroll.current = null;
    setStrollState('draw');
  };

  // ---- Looking around: pointer, pinch, wheel (only in full screen or with Ctrl), keys. ----
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'ready' || (e.target as HTMLElement).closest('button, a, .t360-ui, .hv-draw')) return;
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
    if (!prev || walk.current || stroll.current?.playing) return;
    d.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c = cam.current;
    const hgt = Math.max(stageRef.current?.clientHeight ?? 1, 1);
    if (d.pointers.size === 1) {
      const dts = Math.max((e.timeStamp - d.lastT) / 1000, 0.008);
      if (state.current.mode === 'model') {
        const o = orbit.current;
        const k = 180 / hgt;
        const daz = (e.clientX - prev.x) * k;
        o.az += daz;
        o.el = clamp(o.el + (e.clientY - prev.y) * k * 0.6, 18, 88);
        view.current.vel = view.current.vel * 0.4 + (daz / dts) * 0.6;
      } else {
        const k = c.fov / hgt;
        const dyaw = -(e.clientX - prev.x) * k;
        c.yaw += dyaw;
        c.pitch = clamp(c.pitch + (e.clientY - prev.y) * k, -70, 70);
        view.current.vel = view.current.vel * 0.4 + (dyaw / dts) * 0.6;
      }
      d.lastT = e.timeStamp;
    } else if (d.pointers.size === 2) {
      const [a, b] = [...d.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const [lo, hi] = state.current.mode === 'model' ? [0.4, 1.8] : [0.5, 1.25];
      if (d.pinch > 0) view.current.zoomTarget = view.current.zoom = clamp(view.current.zoomTarget * (d.pinch / dist), lo, hi);
      d.pinch = dist;
    }
    dirty.current = true;
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    drag.current.pointers.delete(e.pointerId);
    if (e.timeStamp - drag.current.lastT > 80) view.current.vel = 0;
    if (drag.current.pointers.size < 2) drag.current.pinch = 0;
  };

  const zoomRange = (): [number, number] => (state.current.mode === 'model' ? [0.4, 1.8] : [0.5, 1.25]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || phase !== 'ready') return;
    const onWheel = (e: WheelEvent) => {
      if (!expanded && !e.ctrlKey) return;
      e.preventDefault();
      const [lo, hi] = zoomRange();
      view.current.zoomTarget = clamp(view.current.zoomTarget * (1 + e.deltaY * 0.0012), lo, hi);
      dirty.current = true;
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [phase, expanded]);

  const nudge = (dyaw: number, dpitch = 0) => {
    const v = view.current;
    if (state.current.mode === 'model') {
      v.yawTarget = (v.yawTarget ?? orbit.current.az) - dyaw;
      if (dpitch) orbit.current.el = clamp(orbit.current.el - dpitch, 18, 88);
    } else {
      v.yawTarget = (v.yawTarget ?? cam.current.yaw) + dyaw;
      if (dpitch) v.pitchTarget = clamp((v.pitchTarget ?? cam.current.pitch) + dpitch, -70, 70);
    }
    dirty.current = true;
  };
  const zoom = (f: number) => {
    const [lo, hi] = zoomRange();
    view.current.zoomTarget = clamp(view.current.zoomTarget * f, lo, hi);
    dirty.current = true;
  };
  const resetModel = () => {
    const fresh = fitOrbit(home, canvasRef.current?.clientWidth ?? 16, canvasRef.current?.clientHeight ?? 9);
    Object.assign(orbit.current, { az: fresh.az, el: fresh.el });
    view.current.zoomTarget = 1;
    view.current.vel = 0;
    dirty.current = true;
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
    if (state.current.mode === 'model') return;
    const c = cam.current;
    const yaw = headingOf(c.x, c.z, x, z);
    if (Math.abs(turn(c.yaw, yaw)) > c.fov * 0.4) view.current.yawTarget = yaw;
    const pitch = (Math.atan2(y - c.y, Math.hypot(x - c.x, z - c.z)) * 180) / Math.PI;
    if (Math.abs(pitch - c.pitch) > c.fov * 0.35) view.current.pitchTarget = clamp(pitch, -60, 60);
    dirty.current = true;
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
  const drawingPlan = mode === 'walk' && strollState === 'draw';
  const live = ready && !drawingPlan;
  const roomIds = home.rooms.map((r) => r.id);
  const here = dest ?? room;
  const index = roomIds.indexOf(here) + 1;
  const links = live && mode === 'tour' && !dest ? linksFrom(home, room) : [];
  const infos = live && mode === 'tour' && !dest ? home.infos.filter((p) => p.room === room) : [];
  const info = openInfo ? text.info[openInfo] : null;
  const hintId = `hv-hint-${homeId}`;
  const pathLength = lengths(path).reduce((a, b) => a + b, 0);
  const fmt = (n: number) => n.toLocaleString(locale === 'en' ? 'en-US' : locale === 'pt' ? 'pt-BR' : 'es-AR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const pathD = (pts: [number, number][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ');
  const hint = mode === 'model' ? (text.model?.hint ?? text.hint) : mode === 'walk' ? (text.walk?.hint ?? text.hint) : text.hint;

  return (
    <div ref={wrapRef} className="t360 hv" data-skin={skin} data-phase={phase} data-mode={mode} data-expanded={expanded ? 'true' : undefined}>
      {modes.length > 1 && text.modes ? (
        <div role="group" aria-label={text.modes.label} className="hv-modes">
          {modes.map((m) => {
            const Icon = Ic[m];
            return (
              <button key={m} type="button" className="hv-mode" aria-pressed={mode === m} onClick={() => switchMode(m)}>
                <Icon aria-hidden size={16} />
                {text.modes![m]}
              </button>
            );
          })}
        </div>
      ) : null}

      <div
        ref={stageRef}
        className="t360-stage"
        tabIndex={live ? 0 : -1}
        role={live ? 'group' : undefined}
        aria-roledescription={live ? text.label : undefined}
        aria-label={live ? (mode === 'tour' ? text.room[room].canvas : text.label) : text.label}
        aria-describedby={live ? hintId : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <canvas ref={canvasRef} className="t360-canvas" aria-hidden />

        {drawingPlan ? (
          <div className="hv-draw">
            <div className="hv-draw-plan">
              <PlanView
                home={home}
                variant="mini"
                className="hv-draw-svg"
                svgRef={drawRef}
                title={text.walk?.planLabel}
              >
                {path.length > 1 ? <path d={pathD(path)} className="hv-path" /> : null}
                {path.length ? <circle cx={path[0][0]} cy={path[0][1]} r={0.3} className="hv-path-start" /> : null}
                {path.length > 1 ? <circle cx={path[path.length - 1][0]} cy={path[path.length - 1][1]} r={0.22} className="hv-path-end" /> : null}
              </PlanView>
              <div
                className="hv-draw-catch"
                aria-hidden
                onPointerDown={onDrawDown}
                onPointerMove={onDrawMove}
                onPointerUp={onDrawUp}
                onPointerCancel={onDrawUp}
              />
            </div>
            <div className="hv-draw-bar t360-ui">
              <p className="hv-draw-note" aria-live="polite">
                {cut ? text.walk?.cut : path.length > 1 ? text.walk?.length.replace('{m}', fmt(pathLength)) : text.walk?.empty}
              </p>
              <div className="hv-draw-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => (setPath(home.walk), setCut(false))}>
                  <Ic.step aria-hidden size={16} />
                  {text.walk?.suggested}
                </button>
                <button type="button" className="t360-icon" aria-label={text.walk?.clear} disabled={!path.length} onClick={() => (setPath([]), setCut(false))}>
                  <Ic.clear aria-hidden size={18} />
                </button>
                <button type="button" className={`btn ${primary ? 'btn-primary' : 'btn-ghost'} btn-sm`} disabled={path.length < 2 || phase === 'loading'} aria-busy={phase === 'loading'} onClick={play}>
                  <Ic.play aria-hidden size={16} />
                  {phase === 'loading' ? text.loading : text.walk?.play}
                </button>
              </div>
              {phase === 'unsupported' ? <p className="hv-draw-note">{text.unsupported}</p> : null}
            </div>
          </div>
        ) : null}

        {live ? (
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
                  aria-controls={`hv-card-${homeId}`}
                  aria-label={text.info[p.id].open}
                  className="t360-spot t360-info"
                  onClick={() => setOpenInfo((o) => (o === p.id ? null : p.id))}
                  onFocus={() => face(p.x, p.y, p.z)}
                >
                  <Ic.info aria-hidden size={16} strokeWidth={2} />
                </button>
              ))}
              {mode === 'model'
                ? home.rooms.map((r) => {
                    const vp = viewpoint(home, r.id);
                    const big = !r.interior && (r.x1 - r.x0) * (r.z1 - r.z0) > 60;
                    const [x, z] = big ? [vp.x, vp.z] : [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
                    return (
                      <button
                        key={r.id}
                        type="button"
                        ref={(el) => {
                          if (el) spotRefs.current.set(`room-${r.id}`, el);
                          else spotRefs.current.delete(`room-${r.id}`);
                        }}
                        data-x={x}
                        data-y={0.4}
                        data-z={z}
                        className="t360-spot hv-room"
                        aria-label={text.room[r.id].goTo}
                        onClick={() => enterRoom(r.id)}
                      >
                        {text.room[r.id].name}
                      </button>
                    );
                  })
                : null}
            </div>

            <div className="t360-top t360-ui">
              {mode === 'tour' ? (
                <p className="t360-where">
                  <span className="readout t360-count">
                    {String(index).padStart(2, '0')}/{String(roomIds.length).padStart(2, '0')}
                  </span>
                  <span className="t360-room">{text.room[here].name}</span>
                </p>
              ) : mode === 'walk' ? (
                <p className="t360-where">
                  <span className="readout t360-count">{text.walk?.eye}</span>
                  <span className="t360-room">{text.modes?.walk}</span>
                </p>
              ) : (
                <p className="t360-where">
                  <span className="readout t360-count">3D</span>
                  <span className="t360-room">{text.modes?.model}</span>
                </p>
              )}
              <span className="site-demo">{text.demoBadge}</span>
            </div>

            {mode !== 'model' ? (
              <div className="t360-plan t360-ui" data-open={planOpen ? 'true' : undefined}>
                <PlanView home={home} variant="mini" here={mode === 'tour' ? here : undefined} markerRef={markerRef} onPick={mode === 'tour' ? goTo : undefined} className="t360-plan-svg">
                  {mode === 'walk' && strollState !== 'draw' && path.length > 1 ? <path d={pathD(path)} className="hv-path" /> : null}
                </PlanView>
              </div>
            ) : null}

            {info ? (
              <div id={`hv-card-${homeId}`} className="t360-card t360-ui" role="region" aria-label={info.title}>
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
                  <Ic.close aria-hidden size={18} />
                </button>
              </div>
            ) : null}

            <div className="t360-bar t360-ui">
              {mode === 'tour' ? (
                <nav aria-label={text.rooms} className="t360-rooms no-scrollbar">
                  <ul>
                    {roomIds.map((id) => (
                      <li key={id}>
                        <button type="button" className="t360-chip" aria-current={id === here ? 'location' : undefined} onClick={() => goTo(id)}>
                          {text.room[id].name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : mode === 'walk' ? (
                <div className="hv-walk-actions">
                  {reduced ? (
                    <button type="button" className="btn btn-ghost btn-sm" disabled={strollState === 'done'} onClick={stepOn}>
                      <Ic.step aria-hidden size={16} />
                      {text.walk?.step}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={togglePause}>
                      {strollState === 'walking' ? <Ic.pause aria-hidden size={16} /> : <Ic.play aria-hidden size={16} />}
                      {strollState === 'walking' ? text.walk?.pause : strollState === 'done' ? text.walk?.restart : text.walk?.resume}
                    </button>
                  )}
                  <button type="button" className="btn btn-ghost btn-sm" onClick={editPath}>
                    <Ic.undo aria-hidden size={16} />
                    {text.walk?.edit}
                  </button>
                </div>
              ) : (
                <div className="hv-walk-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={resetModel}>
                    <Ic.restart aria-hidden size={16} />
                    {text.model?.reset}
                  </button>
                </div>
              )}
              <div className="t360-tools">
                <button type="button" className="t360-icon" aria-label={text.left} onClick={() => nudge(-45)}>
                  <Ic.left aria-hidden size={18} />
                </button>
                <button type="button" className="t360-icon" aria-label={text.right} onClick={() => nudge(45)}>
                  <Ic.right aria-hidden size={18} />
                </button>
                <button type="button" className="t360-icon t360-hide-sm" aria-label={text.zoomIn} onClick={() => zoom(0.8)}>
                  <Ic.zoomIn aria-hidden size={18} />
                </button>
                <button type="button" className="t360-icon t360-hide-sm" aria-label={text.zoomOut} onClick={() => zoom(1.25)}>
                  <Ic.zoomOut aria-hidden size={18} />
                </button>
                {!reduced && mode !== 'walk' ? (
                  <button type="button" className="t360-icon" aria-label={text.auto} aria-pressed={auto} onClick={() => setAuto((a) => !a)}>
                    <Ic.orbit aria-hidden size={18} />
                  </button>
                ) : null}
                {mode !== 'model' ? (
                  <button type="button" className="t360-icon t360-plan-toggle" aria-label={text.plan} aria-pressed={planOpen} onClick={() => setPlanOpen((o) => !o)}>
                    <Ic.plan aria-hidden size={18} />
                  </button>
                ) : null}
                <button type="button" className="t360-icon" aria-label={expanded ? text.exitFullscreen : text.fullscreen} onClick={toggleExpanded}>
                  {expanded ? <Ic.shrink aria-hidden size={18} /> : <Ic.expand aria-hidden size={18} />}
                </button>
              </div>
            </div>
          </>
        ) : null}

        {!ready && !drawingPlan ? (
          <div className="t360-cover" style={{ backgroundImage: `url(${posterUrl})` }}>
            <div className="t360-cover-shade" aria-hidden />
            <div className="t360-cover-body">
              <span className="site-demo">{text.demoBadge}</span>
              {phase === 'unsupported' ? (
                <>
                  <p className="t360-cover-note">{text.unsupported}</p>
                  <PlanView home={home} variant="mini" here={home.start} className="t360-cover-plan" />
                </>
              ) : phase === 'loading' && skin === 'portal' && text.build ? (
                <div className="hv-build" role="status" tabIndex={-1} ref={(el) => el?.focus({ preventScroll: true })}>
                  <div className="hv-build-plan" data-build={build}>
                    <PlanView home={home} variant="card" />
                  </div>
                  <ol className="hv-build-steps" aria-hidden>
                    {BUILD.map((b, i) => (
                      <li key={b} data-state={build > i ? 'done' : build === i ? 'now' : undefined}>
                        {build > i ? <I.check size={14} /> : <span className="hv-build-dot" />}
                        {text.build![b]}
                      </li>
                    ))}
                  </ol>
                  <span className="hv-build-bar" aria-hidden>
                    <span style={{ scale: `${build / BUILD.length} 1` }} />
                  </span>
                  <span className="sr-only">
                    {text.build.label}: {text.build[BUILD[Math.min(build, BUILD.length - 1)]]}
                  </span>
                </div>
              ) : (
                <>
                  <button type="button" className={`btn ${primary ? 'btn-primary' : 'btn-ghost'}`} onClick={load} disabled={phase === 'loading'} aria-busy={phase === 'loading'}>
                    {phase === 'loading' ? text.loading : mode === 'model' ? (text.model?.enter ?? text.enter) : text.enter}
                  </button>
                  <p className="t360-cover-note">{lost ? text.lost : text.coverNote}</p>
                </>
              )}
            </div>
          </div>
        ) : null}
      </div>
      {live ? (
        <p id={hintId} className="label t360-hint">
          <span>{hint}</span> <span className="t360-hint-keys">{text.hintKeys}</span>
        </p>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
