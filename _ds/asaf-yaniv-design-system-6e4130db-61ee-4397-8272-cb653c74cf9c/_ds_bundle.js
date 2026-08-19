/* @ds-bundle: {"format":4,"namespace":"AsafYanivDesignSystem_6e4130","components":[{"name":"DotImageLens","sourcePath":"assets/scripts/dot-image-lens.js"},{"name":"StackedCard","sourcePath":"components/cards/StackedCard.jsx"},{"name":"PillButton","sourcePath":"components/core/PillButton.jsx"},{"name":"SectionHeading","sourcePath":"components/core/SectionHeading.jsx"},{"name":"NavBar","sourcePath":"components/navigation/NavBar.jsx"},{"name":"Home","sourcePath":"ui_kits/website/Home.jsx"}],"sourceHashes":{"assets/scripts/dot-image-lens.js":"1edb23322520","assets/scripts/dot-image-reveal-core.js":"3e5db2ddd8ec","components/cards/StackedCard.jsx":"1b1f5f4ae75c","components/core/PillButton.jsx":"1266da80ff91","components/core/SectionHeading.jsx":"f3857a7df287","components/navigation/NavBar.jsx":"ca161376d922","ui_kits/website/Home.jsx":"9d87c1688526"},"inlinedExternals":[],"unexposedExports":[{"name":"renderDotMaskedImage","sourcePath":"assets/scripts/dot-image-reveal-core.js"}]} */

(() => {

const __ds_ns = (window.AsafYanivDesignSystem_6e4130 = window.AsafYanivDesignSystem_6e4130 || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// assets/scripts/dot-image-reveal-core.js
try { (() => {
/**
 * dot-image-reveal-core.js — shared rendering technique for both the
 * hero X-ray lens and the section-dissolve transitions, so they read as
 * one consistent system instead of two different effects that happen to
 * both use dots.
 *
 * THE TECHNIQUE (this is the part that was wrong before):
 * The dots don't sit as a colored layer ABOVE the image. They mask the
 * REAL image through a "destination-in" composite:
 *   1. Draw the dot shapes (any opaque color — it gets replaced) onto
 *      the canvas, sized/positioned per the current reveal state. This
 *      is the DESTINATION.
 *   2. Switch to `globalCompositeOperation = 'source-in'` — draws the
 *      new SOURCE only where it overlaps the existing DESTINATION's
 *      alpha, keeping the SOURCE's own color. (Easy to get backwards —
 *      `destination-in` keeps the destination's color clipped by the
 *      source's shape, which is the opposite of what we want here.)
 *   3. Draw the actual source image once, full-size.
 *   4. Only pixels where a dot was drawn show the image; everywhere
 *      else is transparent.
 * Result: the image's OWN pixels appear to materialize out of dot-
 * shaped fragments of itself — not a foreign color block sitting on
 * top of unrelated content.
 *
 * This file exports one function, renderDotMaskedImage(), used by both
 * DotImageLens (cursor-driven) and DotSectionDissolve (scroll-driven).
 * Neither of those files duplicate this compositing logic — they only
 * differ in HOW they compute each cell's reveal amount (0..1).
 */

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width - canvas pixel width
 * @param {number} height - canvas pixel height
 * @param {number} cols
 * @param {number} rows
 * @param {Float32Array} revealGrid - length cols*rows, values 0..1
 * @param {CanvasImageSource|null} image - the real image being revealed,
 *   or null/undefined to fall back to a flat dot color (see fallbackColor)
 *   — use this for areas with no underlying image to reveal (i.e.
 *   anywhere outside the hero / section-entrance photos).
 * @param {number} maxDotSizeFactor - fraction of a cell's min dimension, at full reveal
 * @param {[number,number,number]} fallbackColor - RGB used when image is null
 */
function renderDotMaskedImage(ctx, width, height, cols, rows, revealGrid, image, maxDotSizeFactor = 0.62, fallbackColor = [0x6B, 0x2B, 0x3A]) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, width, height);
  const cellW = width / cols;
  const cellH = height / rows;
  const maxRadius = Math.min(cellW, cellH) * maxDotSizeFactor;
  const [r, g, b] = fallbackColor;
  ctx.fillStyle = image ? '#fff' : `rgb(${r}, ${g}, ${b})`; // '#fff' is irrelevant when compositing — only the alpha shape matters
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const reveal = revealGrid[y * cols + x];
      if (reveal <= 0.02) continue;
      const cx = (x + 0.5) * cellW;
      const cy = (y + 0.5) * cellH;
      const rad = maxRadius * Math.min(1, reveal);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (image) {
    // reveal mode — clip the real image to the dot shapes just drawn
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(image, 0, 0, width, height);
  }
  // else: no image — the colored dots drawn above ARE the final result,
  // nothing further to composite (this is the sitewide/no-image mode)
  ctx.restore();
}
Object.assign(__ds_scope, { renderDotMaskedImage });
})(); } catch (e) { __ds_ns.__errors.push({ path: "assets/scripts/dot-image-reveal-core.js", error: String((e && e.message) || e) }); }

// assets/scripts/dot-image-lens.js
try { (() => {
/**
 * DotImageLens — replaces dot-field-lens.js (the WebGL2 version). Same
 * job (circular cursor-reactive lens with a decaying trail), now using
 * the shared dot-image-reveal-core technique so it's visually and
 * technically consistent with DotSectionDissolve: dots mask the REAL
 * hero image, not a colored WebGL dot grid layered above it.
 *
 * Plain 2D canvas, no WebGL — a JS-side per-cell trail array does the
 * decay + splat simulation (cheap enough at this grid density that a
 * GPU shader isn't needed once the "solid color dots" approach is
 * replaced by this masking technique).
 *
 * Two things stay from the original lens spec:
 *  - A circular lens mask is ALWAYS visible wherever the cursor
 *    currently is (while active/not suppressed) — independent of trail.
 *  - A trail glow extends slightly behind the lens as it moves, then
 *    decays away fast, and does NOT repaint while the cursor is
 *    stationary (the "still cursor must not keep glowing" fix from
 *    earlier carries over).
 *
 * Usage — same contract shape as the old DotFieldLens:
 *   const lens = new DotImageLens(canvasEl, imageEl, { ...options });
 *   lens.resize(width, height, Math.min(devicePixelRatio, 2));
 *   lens.setCursor(xPx, yPx, isInside);
 *   lens.setSuppressed(overTextZone);   // for the sitewide-use case
 *   lens.tick(dtSeconds);                // call once per shared rAF frame
 *   lens.setActive(false);               // pause when off-screen
 *   lens.destroy();
 *
 * imageEl must be a loaded <img> (or other CanvasImageSource) — this
 * canvas STANDS IN for that image; don't render a separate visible
 * <img> underneath it.
 *
 * TWO MODES, same class:
 *   - Pass a real image (hero, section photos) -> dots reveal that
 *     image's actual pixels.
 *   - Pass null (everywhere else on the site — nav, buttons, plain
 *     background) -> dots render in a flat accent color instead, same
 *     trail/decay/lens mechanic, no image to composite. This is what
 *     makes the sitewide cursor trail possible outside the hero.
 */

class DotImageLens {
  constructor(canvas, image, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.image = image || null; // null = color-fallback mode, see class doc above
    this.cfg = {
      gridDensity: options.gridDensity ?? 90,
      decayPerSecond: options.decayPerSecond ?? 0.06,
      splatRadiusPx: options.splatRadiusPx ?? 90,
      moveEpsilonPx: options.moveEpsilonPx ?? 1.5,
      lensRadiusPx: options.lensRadiusPx ?? 220,
      lensFeatherPx: options.lensFeatherPx ?? 60,
      // hero: true — the lens is a magnifier you can hold still.
      // sitewide: false — visibility comes only from the decaying trail.
      showIdleLens: options.showIdleLens ?? true,
      dotColor: options.dotColor ?? [0x6B, 0x2B, 0x3A] // used only when image is null
    };
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.cols = 0;
    this.rows = 0;
    this.trail = null;
    this.revealGrid = null;
    this.cursor = [0, 0]; // css px, canvas-relative
    this.lastFrameCursor = [0, 0];
    this.cursorInside = false;
    this.active = true;
    this.suppressed = false;
  }
  resize(cssWidth, cssHeight, dpr = 1) {
    this.dpr = dpr;
    this.width = Math.max(1, Math.floor(cssWidth * dpr));
    this.height = Math.max(1, Math.floor(cssHeight * dpr));
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.cssWidth = cssWidth;
    this.cssHeight = cssHeight;
    this.cols = this.cfg.gridDensity;
    this.rows = Math.max(1, Math.round(this.cols * (cssHeight / cssWidth)));
    this.trail = new Float32Array(this.cols * this.rows);
    this.revealGrid = new Float32Array(this.cols * this.rows);
  }
  setCursor(xPx, yPx, isInside) {
    this.cursorInside = isInside;
    if (!isInside) return;
    this.cursor = [xPx, yPx];
  }
  setSuppressed(suppressed) {
    this.suppressed = suppressed;
  }
  setActive(active) {
    this.active = active;
  }
  tick(dt) {
    if (!this.active || !this.trail) return;
    const cfg = this.cfg;
    const cellW = this.cssWidth / this.cols;
    const cellH = this.cssHeight / this.rows;
    const decayFactor = Math.pow(cfg.decayPerSecond, dt);
    const moveDist = Math.hypot(this.cursor[0] - this.lastFrameCursor[0], this.cursor[1] - this.lastFrameCursor[1]);
    const isMoving = moveDist > cfg.moveEpsilonPx;
    const shouldSplat = this.cursorInside && !this.suppressed && isMoving;
    const [ax, ay] = this.lastFrameCursor;
    const [bx, by] = this.cursor;
    const abx = bx - ax,
      aby = by - ay;
    const abLenSq = Math.max(abx * abx + aby * aby, 1e-6);
    const lensActive = this.cursorInside && !this.suppressed ? 1 : 0;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const idx = y * this.cols + x;
        const cx = (x + 0.5) * cellW;
        const cy = (y + 0.5) * cellH;

        // decay
        let val = this.trail[idx] * decayFactor;

        // splat along the segment from last frame's cursor to this one
        if (shouldSplat) {
          const t = Math.max(0, Math.min(1, ((cx - ax) * abx + (cy - ay) * aby) / abLenSq));
          const projX = ax + abx * t;
          const projY = ay + aby * t;
          const d = Math.hypot(cx - projX, cy - projY);
          if (d < cfg.splatRadiusPx) {
            const splat = 1 - d / cfg.splatRadiusPx;
            val = Math.max(val, splat);
          }
        }
        this.trail[idx] = val;

        // constant lens disc wherever the cursor currently is
        let lensMask = 0;
        if (lensActive) {
          const d = Math.hypot(cx - bx, cy - by);
          lensMask = 1 - Math.min(1, Math.max(0, (d - cfg.lensRadiusPx) / cfg.lensFeatherPx));
        }
        this.revealGrid[idx] = cfg.showIdleLens ? Math.max(val, lensMask) : val;
      }
    }
    this.lastFrameCursor = this.cursor;
    __ds_scope.renderDotMaskedImage(this.ctx, this.width, this.height, this.cols, this.rows, this.revealGrid, this.image, 0.62, this.cfg.dotColor);
  }
  destroy() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }
}
Object.assign(__ds_scope, { DotImageLens });
})(); } catch (e) { __ds_ns.__errors.push({ path: "assets/scripts/dot-image-lens.js", error: String((e && e.message) || e) }); }

// components/cards/StackedCard.jsx
try { (() => {
function StackedCard({
  titleLine,
  accentLine,
  body,
  background = 'var(--card-core)'
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background,
      borderRadius: 'var(--radius-lg)',
      padding: 56,
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'var(--font-sans)'
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      margin: 0,
      fontWeight: 'var(--weight-semibold)',
      letterSpacing: 'var(--tracking-tighter)',
      fontSize: 'var(--text-heading-card)',
      lineHeight: 0.95,
      color: 'var(--text-on-dark)'
    }
  }, titleLine, /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'var(--on-dark-muted)'
    }
  }, accentLine)), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 44,
      display: 'flex',
      alignItems: 'flex-start',
      gap: 18
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "26",
    height: "26",
    viewBox: "0 0 38 38",
    "aria-hidden": "true",
    style: {
      flexShrink: 0,
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement("g", {
    stroke: "var(--on-dark)",
    strokeWidth: "1.6",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("line", {
    x1: "19",
    y1: "2",
    x2: "19",
    y2: "11"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "19",
    y1: "27",
    x2: "19",
    y2: "36"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "2",
    y1: "19",
    x2: "11",
    y2: "19"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "27",
    y1: "19",
    x2: "36",
    y2: "19"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "7",
    y1: "7",
    x2: "13.4",
    y2: "13.4"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "24.6",
    y1: "24.6",
    x2: "31",
    y2: "31"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "7",
    y1: "31",
    x2: "13.4",
    y2: "24.6"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "24.6",
    y1: "13.4",
    x2: "31",
    y2: "7"
  }))), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 'clamp(23px,1.95vw,32px)',
      lineHeight: 1.35,
      color: 'var(--text-on-dark)',
      opacity: 0.92,
      maxWidth: 760,
      textWrap: 'pretty'
    }
  }, body)));
}
Object.assign(__ds_scope, { StackedCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/cards/StackedCard.jsx", error: String((e && e.message) || e) }); }

// components/core/PillButton.jsx
try { (() => {
function PillButton({
  children,
  href,
  variant = 'primary',
  size = 'md',
  onClick
}) {
  const sizes = {
    md: {
      padding: '0 26px',
      height: 48,
      fontSize: 16.5
    },
    lg: {
      padding: '18px 60px',
      height: 'auto',
      fontSize: 'clamp(40px,4.6vw,88px)'
    }
  };
  const variants = {
    primary: {
      background: 'var(--cta-bg)',
      color: 'var(--cta-text)',
      hoverBg: 'var(--cta-bg-hover)'
    },
    light: {
      background: 'var(--cream-50)',
      color: 'var(--black)',
      hoverBg: '#FFFFFF'
    }
  };
  const s = sizes[size] || sizes.md;
  const v = variants[variant] || variants.primary;
  const [hover, setHover] = React.useState(false);
  const Tag = href ? 'a' : 'button';
  return /*#__PURE__*/React.createElement(Tag, {
    href: href,
    target: href ? '_blank' : undefined,
    rel: href ? 'noopener' : undefined,
    onClick: onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: s.padding,
      height: s.height,
      fontSize: s.fontSize,
      fontFamily: 'var(--font-sans)',
      fontWeight: 'var(--weight-semibold)',
      letterSpacing: size === 'lg' ? 'var(--tracking-tighter)' : 'normal',
      borderRadius: 'var(--radius-pill)',
      border: 'none',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      textDecoration: 'none',
      background: hover ? v.hoverBg : v.background,
      color: v.color,
      boxShadow: variant === 'primary' ? 'var(--shadow-cta)' : 'none',
      transition: 'background 0.15s ease, transform 0.15s ease',
      transform: hover && size === 'lg' ? 'scale(1.025)' : 'scale(1)'
    }
  }, children);
}
Object.assign(__ds_scope, { PillButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/PillButton.jsx", error: String((e && e.message) || e) }); }

// components/core/SectionHeading.jsx
try { (() => {
const sizeMap = {
  name: {
    fontSize: 'var(--text-display-name)',
    letterSpacing: 'var(--tracking-tightest)',
    lineHeight: 0.9
  },
  hero: {
    fontSize: 'var(--text-display-hero)',
    letterSpacing: 'var(--tracking-tighter)',
    lineHeight: 0.92
  },
  section: {
    fontSize: 'var(--text-display-section)',
    letterSpacing: 'var(--tracking-tighter)',
    lineHeight: 0.98
  }
};
function SectionHeading({
  children,
  size = 'section',
  align = 'left',
  weight = 'semibold'
}) {
  const s = sizeMap[size] || sizeMap.section;
  return /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: 0,
      fontFamily: 'var(--font-sans)',
      fontWeight: weight === 'semibold' ? 'var(--weight-semibold)' : 'var(--weight-medium)',
      color: 'var(--text-body)',
      textAlign: align,
      textWrap: 'balance',
      ...s
    }
  }, children);
}
Object.assign(__ds_scope, { SectionHeading });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/SectionHeading.jsx", error: String((e && e.message) || e) }); }

// components/navigation/NavBar.jsx
try { (() => {
function NavBar({
  logoText = 'Asaf Yaniv',
  label = 'Feel good today',
  ctaLabel = "Let's talk",
  ctaHref = '#'
}) {
  return /*#__PURE__*/React.createElement("nav", {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 28,
      height: 62,
      padding: '0 8px 0 22px',
      borderRadius: 'var(--radius-pill)',
      background: 'var(--surface-nav)',
      boxShadow: 'var(--shadow-nav)',
      fontFamily: 'var(--font-sans)',
      fontSize: 16.5
    }
  }, /*#__PURE__*/React.createElement("a", {
    href: "#",
    style: {
      fontWeight: 'var(--weight-semibold)',
      fontSize: 18,
      color: 'var(--text-on-nav)',
      letterSpacing: 'var(--tracking-tight)',
      textDecoration: 'none',
      whiteSpace: 'nowrap'
    }
  }, logoText), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      minWidth: 220,
      textAlign: 'center',
      fontWeight: 'var(--weight-semibold)',
      fontSize: 'var(--text-nav-label)',
      letterSpacing: 'var(--tracking-wide)',
      textTransform: 'uppercase',
      color: 'var(--text-on-nav)',
      opacity: 0.72,
      whiteSpace: 'nowrap'
    }
  }, label), /*#__PURE__*/React.createElement(__ds_scope.PillButton, {
    href: ctaHref,
    variant: "light",
    size: "md"
  }, ctaLabel));
}
Object.assign(__ds_scope, { NavBar });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/NavBar.jsx", error: String((e && e.message) || e) }); }

// ui_kits/website/Home.jsx
try { (() => {
function Home() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: 'var(--surface-page)',
      fontFamily: 'var(--font-sans)',
      color: 'var(--text-body)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'sticky',
      top: 18,
      display: 'flex',
      justifyContent: 'center',
      zIndex: 10
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.NavBar, null)), /*#__PURE__*/React.createElement("section", {
    style: {
      padding: '100px 7vw 80px',
      display: 'flex',
      flexDirection: 'column',
      gap: 28
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.SectionHeading, {
    size: "hero"
  }, "You're better ", /*#__PURE__*/React.createElement("br", null), "with ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: 'var(--accent-word)'
    }
  }, "AI"), ".", /*#__PURE__*/React.createElement("br", null), "Just not as good ", /*#__PURE__*/React.createElement("br", null), "as you could be.")), /*#__PURE__*/React.createElement("section", {
    style: {
      padding: '0 7vw 90px',
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.StackedCard, {
    titleLine: "The Company",
    accentLine: "Core",
    background: "var(--card-core)",
    body: "Every agent starts from the same understanding of the business \u2014 how it talks, what it sells, what matters when a call has to be made."
  }), /*#__PURE__*/React.createElement(__ds_scope.StackedCard, {
    titleLine: "Brain and",
    accentLine: "Data",
    background: "var(--card-data)",
    body: "I connect the tools and information already running the business, so agents can see what's actually happening and act on it."
  })), /*#__PURE__*/React.createElement("section", {
    style: {
      padding: '0 0 100px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 30,
      fontWeight: 600,
      color: 'var(--text-body)'
    }
  }, "Hi, I'm"), /*#__PURE__*/React.createElement(__ds_scope.SectionHeading, {
    size: "name",
    align: "center"
  }, "Asaf")), /*#__PURE__*/React.createElement("section", {
    style: {
      padding: '0 7vw 120px',
      display: 'flex',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.PillButton, {
    variant: "primary",
    size: "lg",
    href: "https://cal.com/asaf-yaniv-77u2an/30min"
  }, "Talk to me.")));
}
Object.assign(__ds_scope, { Home });
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/website/Home.jsx", error: String((e && e.message) || e) }); }

__ds_ns.DotImageLens = __ds_scope.DotImageLens;

__ds_ns.StackedCard = __ds_scope.StackedCard;

__ds_ns.PillButton = __ds_scope.PillButton;

__ds_ns.SectionHeading = __ds_scope.SectionHeading;

__ds_ns.NavBar = __ds_scope.NavBar;

__ds_ns.Home = __ds_scope.Home;

})();
