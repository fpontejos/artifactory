<script lang="ts">
  import type { Doc, ImgRef, Item } from "./types";
  import { assets } from "./assets";
  import { editorProvider } from "./export";
  import { clamp, frameFit, gridGeometry, MAX_ZOOM, MIN_ZOOM, hitItem, inRect, itemBox, renderDoc, roundRect, toLocal, unit, type Divider } from "./render";
  import { commit, doc, importFiles, select, selectedItem, selectedRef, ui } from "./store.svelte";

  let wrap = $state<HTMLDivElement>();
  let canvas = $state<HTMLCanvasElement>();
  let box = $state({ w: 0, h: 0 });
  let swapTo = $state(-1);
  let dropping = $state(false);

  // box excludes the 28px kept for the hint line; space-16 stays between the collage and the panel under it.
  const view = $derived.by(() => {
    const k = Math.max(0.01, Math.min((box.w - 24) / doc.w, (box.h - 16) / doc.h));
    return { w: Math.round(doc.w * k), h: Math.round(doc.h * k) };
  });

  $effect(() => {
    if (!wrap) return;
    const ro = new ResizeObserver(([e]) => (box = { w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(wrap);
    return () => ro.disconnect();
  });

  /* ---------- drawing ---------- */

  // Selection outlines and handles use the system's primary; canvas drawing cannot read CSS tokens.
  const HANDLE = "#4A5AA8";
  let raf = 0;

  $effect(() => {
    const snap = $state.snapshot(doc) as Doc;
    const sel = $state.snapshot(ui.sel);
    const target = swapTo;
    const size = { ...view };
    void ui.tick;
    if (!canvas || !size.w) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => draw(snap, sel, target, size));
  });

  function draw(d: Doc, sel: typeof ui.sel, target: number, size: { w: number; h: number }) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const W = Math.round(size.w * dpr);
    const H = Math.round(size.h * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const ctx = canvas.getContext("2d")!;
    const k = W / d.w;
    renderDoc(ctx, d, k, editorProvider, { empty: true });

    const px = dpr / k; // one CSS pixel in document units
    const outline = (path: () => void, dash = false) => {
      path();
      ctx.setLineDash([]);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 4 * px;
      ctx.stroke();
      path();
      ctx.setLineDash(dash ? [7 * px, 5 * px] : []);
      ctx.strokeStyle = HANDLE;
      ctx.lineWidth = 2 * px;
      ctx.stroke();
      ctx.setLineDash([]);
    };
    if (d.mode === "grid") {
      const { cells } = gridGeometry(d);
      const radius = d.grid.radius * unit(d);
      const ring = (i: number, dash: boolean) => {
        const r = cells[i];
        if (r) outline(() => roundRect(ctx, r.x + px, r.y + px, r.w - 2 * px, r.h - 2 * px, radius), dash);
      };
      if (sel?.type === "cell") ring(sel.i, false);
      if (target >= 0) ring(target, true);
    }
    if (sel?.type === "item") {
      const it = d.items.find((i) => i.id === sel.id);
      if (it && (d.mode === "free" || it.kind !== "image")) {
        const b = itemBox(it);
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate((it.rot * Math.PI) / 180);
        outline(() => {
          ctx.beginPath();
          ctx.rect(-b.w / 2, -b.h / 2, b.w, b.h);
        }, it.kind === "image" && it.fixed);
        if (!(it.kind === "image" && it.fixed)) {
          const knob = (x: number, y: number, round: boolean) => {
            ctx.beginPath();
            if (round) ctx.arc(x, y, 7 * px, 0, Math.PI * 2);
            else ctx.rect(x - 6 * px, y - 6 * px, 12 * px, 12 * px);
            ctx.fillStyle = "#fff";
            ctx.fill();
            ctx.strokeStyle = HANDLE;
            ctx.lineWidth = 2 * px;
            ctx.stroke();
          };
          ctx.beginPath();
          ctx.moveTo(0, -b.h / 2);
          ctx.lineTo(0, -b.h / 2 - 28 * px);
          ctx.strokeStyle = HANDLE;
          ctx.lineWidth = 2 * px;
          ctx.stroke();
          for (const sx of [-1, 1]) for (const sy of [-1, 1]) knob((sx * b.w) / 2, (sy * b.h) / 2, false);
          knob(0, -b.h / 2 - 28 * px, true);
        }
        ctx.restore();
      }
    }
  }

  /* ---------- pointer gestures ---------- */

  type P = { x: number; y: number };
  type Drag =
    | { t: "stroke" }
    | { t: "pan"; ref: ImgRef; fw: number; fh: number; rot: number }
    | { t: "cell"; i: number }
    | { t: "divider"; d: Divider; a: number; b: number; len: number; total: number }
    | { t: "move"; it: Item; bx: number; by: number }
    | { t: "scale"; it: Item; d0: number; base: number[] }
    | { t: "rotate"; it: Item; a0: number; base: number }
    | { t: "pinch"; d0: number; a0: number; ref: ImgRef | null; it: Item | null; base: number[] };

  const pointers = new Map<number, P>();
  let drag: Drag | null = null;
  let start: P = { x: 0, y: 0 };
  let last: P = { x: 0, y: 0 };
  let moved = false;
  let perPx = 1;

  function pt(e: PointerEvent | WheelEvent): P {
    const r = canvas!.getBoundingClientRect();
    perPx = doc.w / r.width;
    return { x: (e.clientX - r.left) * perPx, y: (e.clientY - r.top) * perPx };
  }

  const sizes = (it: Item) => (it.kind === "image" ? [it.w, it.h] : [it.size]);
  function scaleItem(it: Item, base: number[], f: number) {
    const min = 30 * unit(doc);
    if (it.kind === "image") {
      f = Math.max(f, min / Math.min(base[0], base[1]));
      it.w = base[0] * f;
      it.h = base[1] * f;
    } else it.size = Math.max(min * 0.6, base[0] * f);
  }

  function panBy(g: Extract<Drag, { t: "pan" }>, dx: number, dy: number) {
    const a = assets.get(g.ref.asset);
    if (!a) return;
    const r = (-g.rot * Math.PI) / 180;
    const lx = dx * Math.cos(r) - dy * Math.sin(r);
    const ly = dx * Math.sin(r) + dy * Math.cos(r);
    const { maxX, maxY } = frameFit(a.w, a.h, g.ref, g.fw, g.fh);
    g.ref.px = clamp(clamp(g.ref.px, maxX) + lx / g.fw, maxX);
    g.ref.py = clamp(clamp(g.ref.py, maxY) + ly / g.fh, maxY);
  }

  function down(e: PointerEvent) {
    canvas!.setPointerCapture(e.pointerId);
    const p = pt(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) return startPinch();
    if (pointers.size > 2) return;
    start = last = p;
    moved = false;
    const slack = (e.pointerType === "mouse" ? 9 : 18) * perPx;

    if (ui.tab === "draw") {
      doc.strokes.push({ color: ui.brush.color, width: ui.brush.width * unit(doc), opacity: ui.brush.opacity, pts: [p.x, p.y] });
      drag = { t: "stroke" };
      return;
    }

    const cur = selectedItem();
    if (cur && !(cur.kind === "image" && cur.fixed) && (doc.mode === "free" || cur.kind !== "image")) {
      const b = itemBox(cur);
      const l = toLocal(cur, p.x, p.y);
      if (Math.hypot(l.x, l.y + b.h / 2 + 28 * perPx) < slack * 1.2) {
        drag = { t: "rotate", it: cur, a0: Math.atan2(p.y - cur.y, p.x - cur.x), base: cur.rot };
        return;
      }
      if (Math.abs(Math.abs(l.x) - b.w / 2) < slack && Math.abs(Math.abs(l.y) - b.h / 2) < slack) {
        drag = { t: "scale", it: cur, d0: Math.max(1, Math.hypot(p.x - cur.x, p.y - cur.y)), base: sizes(cur) };
        return;
      }
    }

    const hit = hitItem(doc, p.x, p.y, 0);
    if (hit) {
      const same = cur?.id === hit.id;
      if (!same) select({ type: "item", id: hit.id });
      if (hit.kind === "image" && hit.img && (hit.fixed || (same && ui.crop))) {
        drag = { t: "pan", ref: hit.img, fw: hit.w, fh: hit.h, rot: hit.rot };
      } else if (!(hit.kind === "image" && hit.fixed)) {
        drag = { t: "move", it: hit, bx: hit.x, by: hit.y };
      }
      return;
    }

    if (doc.mode === "grid") {
      const geo = gridGeometry(doc);
      const d = geo.dividers.find((x) => inRect(x.rect, p.x, p.y, slack * 0.6));
      if (d) {
        const g = doc.grid;
        if (d.kind === "track") {
          drag = { t: "divider", d, a: g.tracks[d.t].size, b: g.tracks[d.t + 1].size, len: geo.mainLen, total: g.tracks.reduce((s, t) => s + t.size, 0) };
        } else {
          const cells = g.tracks[d.t].cells;
          drag = { t: "divider", d, a: cells[d.i], b: cells[d.i + 1], len: geo.crossLen - geo.gap * (cells.length - 1), total: cells.reduce((s, c) => s + c, 0) };
        }
        return;
      }
      const i = geo.cells.findIndex((r) => inRect(r, p.x, p.y));
      if (i >= 0) {
        const ref = doc.grid.slots[i];
        if (ui.sel?.type === "cell" && ui.sel.i === i && ref) {
          drag = { t: "pan", ref, fw: geo.cells[i].w, fh: geo.cells[i].h, rot: 0 };
        } else drag = { t: "cell", i };
        return;
      }
    }
    select(null);
  }

  function startPinch() {
    const [a, b] = [...pointers.values()];
    if (drag?.t === "stroke") doc.strokes.pop();
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (!ui.sel) {
      const hit = hitItem(doc, mid.x, mid.y, 0);
      const i = doc.mode === "grid" ? gridGeometry(doc).cells.findIndex((r) => inRect(r, mid.x, mid.y)) : -1;
      if (hit) select({ type: "item", id: hit.id });
      else if (i >= 0) select({ type: "cell", i });
    }
    const it = selectedItem();
    const freeItem = it && !(it.kind === "image" && (it.fixed || ui.crop)) ? it : null;
    const ref = freeItem ? null : selectedRef();
    drag = {
      t: "pinch",
      d0: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      a0: Math.atan2(b.y - a.y, b.x - a.x),
      ref,
      it: freeItem,
      base: freeItem ? [...sizes(freeItem), freeItem.rot] : [ref?.zoom ?? 1, ref?.rot ?? 0],
    };
    moved = true;
  }

  function move(e: PointerEvent) {
    if (!pointers.has(e.pointerId)) return;
    const p = pt(e);
    pointers.set(e.pointerId, p);
    const g = drag;
    if (!g) return;
    if (g.t === "pinch") {
      if (pointers.size < 2) return;
      const [a, b] = [...pointers.values()];
      const f = Math.hypot(a.x - b.x, a.y - b.y) / g.d0;
      if (g.it) {
        scaleItem(g.it, g.base, f);
        g.it.rot = g.base[g.base.length - 1] + ((Math.atan2(b.y - a.y, b.x - a.x) - g.a0) * 180) / Math.PI;
      } else if (g.ref) {
        g.ref.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, g.base[0] * f));
        // a twist turns the photo once it passes 10 degrees, so a plain pinch keeps the angle
        let turn = ((Math.atan2(b.y - a.y, b.x - a.x) - g.a0) * 180) / Math.PI;
        turn = ((((turn + 180) % 360) + 360) % 360) - 180;
        const past = Math.abs(turn) - 10;
        if (past > 0) g.ref.rot = ((((g.base[1] + Math.sign(turn) * past + 180) % 360) + 360) % 360) - 180;
      }
      return;
    }
    const dx = p.x - last.x;
    const dy = p.y - last.y;
    if (Math.hypot(p.x - start.x, p.y - start.y) > 5 * perPx) moved = true;
    if (g.t === "stroke") {
      const s = doc.strokes[doc.strokes.length - 1];
      if (s && Math.hypot(dx, dy) > 1.5 * perPx) {
        s.pts.push(p.x, p.y);
        last = p;
      }
      return;
    }
    last = p;
    if (g.t === "pan") panBy(g, dx, dy);
    else if (g.t === "cell") {
      const i = moved ? gridGeometry(doc).cells.findIndex((r) => inRect(r, p.x, p.y)) : -1;
      swapTo = i === g.i ? -1 : i;
    } else if (g.t === "divider") {
      const rows = doc.grid.dir === "rows";
      const along = g.d.kind === "track" ? (rows ? p.y - start.y : p.x - start.x) : rows ? p.x - start.x : p.y - start.y;
      const min = (g.a + g.b) * 0.14;
      const a = Math.max(min, Math.min(g.a + g.b - min, g.a + (along / g.len) * g.total));
      if (g.d.kind === "track") {
        doc.grid.tracks[g.d.t].size = a;
        doc.grid.tracks[g.d.t + 1].size = g.a + g.b - a;
      } else {
        const cells = doc.grid.tracks[g.d.t].cells;
        cells[g.d.i] = a;
        cells[g.d.i + 1] = g.a + g.b - a;
      }
    } else if (g.t === "move") {
      let x = g.bx + p.x - start.x;
      let y = g.by + p.y - start.y;
      // settle on the canvas centre lines when close
      if (Math.abs(x - doc.w / 2) < 6 * perPx) x = doc.w / 2;
      if (Math.abs(y - doc.h / 2) < 6 * perPx) y = doc.h / 2;
      g.it.x = x;
      g.it.y = y;
    } else if (g.t === "scale") {
      scaleItem(g.it, g.base, Math.hypot(p.x - g.it.x, p.y - g.it.y) / g.d0);
    } else if (g.t === "rotate") {
      let rot = g.base + ((Math.atan2(p.y - g.it.y, p.x - g.it.x) - g.a0) * 180) / Math.PI;
      const near = Math.round(rot / 45) * 45;
      if (Math.abs(rot - near) < 3) rot = near;
      g.it.rot = rot;
    }
  }

  function up(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return;
    const g = drag;
    if (!g) return;
    if (g.t === "pinch") {
      if (pointers.size >= 2) return;
      pointers.clear();
    } else if (g.t === "cell") {
      if (!moved) select({ type: "cell", i: g.i });
      else if (swapTo >= 0) {
        const s = doc.grid.slots;
        [s[g.i], s[swapTo]] = [s[swapTo], s[g.i]];
        select({ type: "cell", i: swapTo });
      }
      swapTo = -1;
    }
    drag = null;
    commit();
  }

  /* ---------- wheel zoom ---------- */

  let wheelTimer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    const el = canvas;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const it = selectedItem();
      const ref = selectedRef();
      const f = Math.exp(-e.deltaY * 0.0015);
      if (it && !(it.kind === "image" && (it.fixed || ui.crop))) scaleItem(it, sizes(it), f);
      else if (ref) ref.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, ref.zoom * f));
      else return;
      e.preventDefault();
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(commit, 300);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  const hint = $derived.by(() => {
    if (ui.tab === "draw") return "Draw with one finger or the mouse";
    const s = ui.sel;
    if (!s) return doc.mode === "grid" ? "Tap a cell to edit. Drag to swap or resize." : "Tap a layer to select it";
    if (s.type === "cell") return selectedRef() ? "Drag to move. Pinch to zoom, twist to turn." : "Pick a photo from the tray";
    const it = selectedItem();
    if (it?.kind === "image" && (it.fixed || ui.crop)) return "Drag the photo inside its frame";
    return "Drag to move. Handles resize and rotate.";
  });
</script>

<div
  class={["mat", dropping && "dropping"]}
  bind:this={wrap}
  role="group"
  aria-label="Collage canvas"
  ondragover={(e) => {
    e.preventDefault();
    dropping = true;
  }}
  ondragleave={() => (dropping = false)}
  ondrop={(e) => {
    e.preventDefault();
    dropping = false;
    if (e.dataTransfer?.files.length) void importFiles(e.dataTransfer.files);
  }}
>
  <div class="sheet" style="width:{view.w}px">
    <canvas
      bind:this={canvas}
      class="checker"
      style="width:{view.w}px;height:{view.h}px;cursor:{ui.tab === 'draw' ? 'crosshair' : 'default'}"
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
    ></canvas>
  </div>
  <p class="hint type-caption">{dropping ? "Drop photos to add them" : hint}</p>
</div>

<style>
  .mat {
    position: relative;
    min-height: 0;
    height: 100%;
    display: grid;
    /* the collage starts under the hint: one caption line and space-8 */
    align-content: start;
    justify-items: center;
    padding-top: 28px;
    box-sizing: border-box;
    overflow: hidden;
  }
  .mat.dropping {
    outline: var(--stroke-mark) dashed var(--primary);
    outline-offset: -4px;
  }
  .sheet {
    display: grid;
    gap: var(--space-8);
  }
  canvas {
    display: block;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-md);
  }
  .hint {
    position: absolute;
    left: var(--space-8);
    right: var(--space-8);
    top: 0;
    margin: 0;
    text-align: center;
    color: var(--muted-foreground);
    pointer-events: none;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
