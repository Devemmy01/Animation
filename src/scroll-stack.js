const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (from, to, progress) => from + (to - from) * progress;

const smoothstep = (edge0, edge1, value) => {
  const t = clamp((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

class ScrollStack extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.frame = 0;
    this.targetProgress = 0;
    this.displayProgress = 0;
    this.velocity = 0;
    this.lastTime = 0;
    this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.update = this.update.bind(this);
    this.requestUpdate = this.requestUpdate.bind(this);
    this.render();
  }

  connectedCallback() {
    window.addEventListener("scroll", this.requestUpdate, { passive: true });
    window.addEventListener("resize", this.requestUpdate, { passive: true });
    if (this.reduceMotion.addEventListener) this.reduceMotion.addEventListener("change", this.requestUpdate);
    else this.reduceMotion.addListener?.(this.requestUpdate);
    this.requestUpdate();
  }

  disconnectedCallback() {
    window.removeEventListener("scroll", this.requestUpdate);
    window.removeEventListener("resize", this.requestUpdate);
    if (this.reduceMotion.removeEventListener) this.reduceMotion.removeEventListener("change", this.requestUpdate);
    else this.reduceMotion.removeListener?.(this.requestUpdate);
    cancelAnimationFrame(this.frame);
  }

  requestUpdate() {
    const artboard = this.shadowRoot.querySelector(".artboard");
    const rect = artboard.getBoundingClientRect();
    const hostRect = this.getBoundingClientRect();
    const viewport = window.innerHeight;
    const width = window.innerWidth;
    const header = width <= 640 ? 44 : 72;
    const range = viewport * (width <= 600 ? 0.21 : width <= 880 ? 0.24 : 0.18);
    const start = rect.top - hostRect.top + header;
    this.targetProgress = clamp((start - rect.top) / range);
    if (!this.frame) this.frame = requestAnimationFrame(this.update);
  }

  update(time) {
    this.frame = 0;
    if (this.reduceMotion.matches) {
      this.displayProgress = 1;
      this.velocity = 0;
    } else {
      const dt = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.034) : 1 / 60;
      const displacement = this.targetProgress - this.displayProgress;
      this.velocity += displacement * 165 * dt;
      this.velocity *= Math.exp(-15 * dt);
      this.displayProgress += this.velocity * dt;
    }
    this.lastTime = time;

    const next = this.displayProgress;
    const bounded = clamp(next);
    const travel = next;
    const closedCenter = 1 - smoothstep(0.64, 0.79, bounded);
    const openCenter = smoothstep(0.7, 0.87, bounded);
    const columnLabel = 1 - smoothstep(0.62, 0.76, bounded);
    const detailLabels = smoothstep(0.74, 0.9, bounded);

    const set = (name, value) => this.style.setProperty(name, value);
    const percentY = (value) => `${(value / 758 * 100).toFixed(4)}%`;

    // First separate the original three plates; the center swap happens later.
    set("--travel", travel.toFixed(5));
    set("--top-shift", `${(travel * -55).toFixed(4)}%`);
    set("--bottom-shift", `${(travel * 88.4615).toFixed(4)}%`);
    set("--closed-center", closedCenter.toFixed(4));
    set("--open-center", openCenter.toFixed(4));
    set("--open-y", `${((1 - openCenter) * 12).toFixed(2)}px`);
    set("--open-scale", mix(0.975, 1, openCenter).toFixed(4));
    set("--column-label", columnLabel.toFixed(4));
    set("--detail-labels", detailLabels.toFixed(4));
    set("--line-company", percentY(mix(248, 190, travel)));
    set("--line-column", percentY(mix(303, 333, travel)));
    set("--line-fed", percentY(mix(343, 468, travel)));

    const open = travel >= 0.5;
    this.shadowRoot.querySelector(".artboard").setAttribute(
      "aria-label",
      open ? "Open investing infrastructure stack" : "Closed investing infrastructure stack"
    );
    this.shadowRoot.querySelector(".status").textContent = open ? "Open" : "Closed";

    const moving = Math.abs(this.targetProgress - this.displayProgress) > 0.0002 || Math.abs(this.velocity) > 0.0002;
    if (moving) this.frame = requestAnimationFrame(this.update);
    else {
      this.displayProgress = this.targetProgress;
      this.velocity = 0;
      this.lastTime = 0;
    }
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --travel: 0;
          --top-shift: 0%;
          --bottom-shift: 0%;
          --closed-center: 1;
          --open-center: 0;
          --open-y: 12px;
          --open-scale: 0.975;
          --column-label: 1;
          --detail-labels: 0;
          --line-company: 32.7177%;
          --line-column: 39.9736%;
          --line-fed: 45.2507%;
          display: block;
          min-height: 100vh;
          min-height: 100svh;
          background: #001e11;
        }

        * { box-sizing: border-box; }

        .sticky {
          position: relative;
          display: grid;
          grid-template-areas: "copy art";
          grid-template-columns: minmax(280px, 430px) minmax(500px, 660px);
          justify-content: center;
          align-items: center;
          gap: clamp(12px, 3vw, 54px);
          min-height: 100vh;
          min-height: 100svh;
          overflow: hidden;
          padding: 76px clamp(22px, 4vw, 64px) 26px;
          color: #f5f8f4;
          isolation: isolate;
          background-color: #001e11;
          background-image: radial-gradient(circle, rgba(117, 174, 144, 0.17) 1px, transparent 1.25px);
          background-size: 27px 27px;
        }

        .sticky::after {
          content: "";
          position: absolute;
          z-index: -1;
          inset: 0;
          background: radial-gradient(circle at 42% 43%, rgba(17, 73, 49, 0.2), transparent 48%);
          pointer-events: none;
        }

        .artboard {
          grid-area: art;
          position: relative;
          justify-self: center;
          width: min(100%, 660px);
          aspect-ratio: 775 / 758;
        }

        .layer {
          position: absolute;
          display: block;
          height: auto;
          user-select: none;
          pointer-events: none;
          will-change: transform, opacity;
        }

        .bottom {
          z-index: 1;
          left: 36.36%;
          top: 37.9947%;
          width: min(46.1538%, 300px);
          transform: translate3d(-50%, var(--bottom-shift), 0);
        }

        .middle-open {
          z-index: 2;
          left: 36.36%;
          top: 30.8707%;
          width: min(53.5385%, 348px);
          opacity: var(--open-center);
          transform: translate3d(-50%, var(--open-y), 0) scale(var(--open-scale));
        }

        .middle-closed {
          z-index: 3;
          left: 36.36%;
          top: 32.7177%;
          width: min(46.1538%, 300px);
          opacity: var(--closed-center);
          transform: translateX(-50%);
        }

        .top {
          z-index: 4;
          left: 36.36%;
          top: 24.1425%;
          width: min(46.1538%, 300px);
          transform: translate3d(-50%, var(--top-shift), 0);
        }

        .status {
          display: none;
        }

        .legend {
          position: absolute;
          z-index: 7;
          left: 68%;
          right: 10%;
          display: flex;
          align-items: center;
          gap: 10px;
          color: rgba(202, 217, 208, 0.68);
          opacity: 0.72;
          font: 400 11px/1 Inter, "Helvetica Neue", Arial, sans-serif;
          white-space: nowrap;
        }

        .legend::before {
          content: "";
          flex: 1;
          height: 1px;
          background: rgba(166, 192, 177, 0.14);
        }

        .company { top: var(--line-company); }
        .column {
          top: var(--line-column);
          opacity: var(--column-label);
        }
        .fed { top: var(--line-fed); }

        .detail {
          left: 65%;
          opacity: var(--detail-labels);
        }

        .middleware { top: 42.2%; }
        .core { top: 48.7%; }
        .sponsor { top: 55.2%; }

        .copy {
          grid-area: copy;
          max-width: 390px;
          opacity: 1;
        }

        .index {
          display: flex;
          align-items: center;
          gap: 12px;
          width: fit-content;
          margin: 0 0 45px;
          padding: 6px 8px;
          color: #98aaa0;
          border: 1px solid rgba(80, 155, 180, 0.18);
          border-radius: 3px;
          background: rgba(20, 91, 112, 0.16);
          font: 600 11px/1.2 Inter, "Helvetica Neue", Arial, sans-serif;
          letter-spacing: 0.13em;
          text-transform: uppercase;
        }

        h2 {
          margin: 0;
          color: #7ca7b5;
          font: 500 clamp(38px, 4vw, 52px)/1.02 Inter, "Helvetica Neue", Arial, sans-serif;
          letter-spacing: -0.05em;
        }

        p {
          margin: 25px 0 0;
          color: #9aa9aa;
          font: 400 clamp(16px, 1.4vw, 19px)/1.42 Inter, "Helvetica Neue", Arial, sans-serif;
          letter-spacing: -0.02em;
        }

        @media (max-width: 880px) {
          :host {
            min-height: 100vh;
            min-height: 100svh;
            margin-inline: 15px;
          }

          .sticky {
            grid-template-areas: "copy" "art";
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: auto minmax(0, 1fr);
            gap: 0;
            align-items: center;
            padding: 72px 0 20px;
          }

          .artboard {
            width: min(90vw, 690px);
          }

          .copy {
            z-index: 10;
            width: 100%;
            max-width: 620px;
            padding: 0 20px 16px;
            opacity: 1;
            transform: none;
          }

          .index { margin-bottom: 28px; }
          h2 { font-size: clamp(38px, 8vw, 48px); }
          p { margin-top: 24px; }
        }

        @media (max-width: 600px) {
          .sticky { padding-top: 58px; }

          .artboard {
            width: min(129vw, 560px);
            transform: translateX(-16vw);
          }

          .bottom,
          .middle-closed,
          .top {
            left: 50%;
            width: 38.7097%;
          }
          .middle-open {
            left: 50%;
            width: 44.9032%;
          }

          .copy { padding-inline: 20px; }
          .copy {
            margin-bottom: -20px;
            transform: translateY(-38px);
          }
          .index { margin-bottom: 20px; }
          h2 { font-size: clamp(38px, 12vw, 52px); }
          p { font-size: 16px; }
          .legend {
            gap: 6px;
            font-size: 7px;
          }
          .middleware { top: 36.3%; }
          .core { top: 42%; }
          .sponsor { top: 47.7%; }
        }

        @media (prefers-reduced-motion: reduce) {
          .middle-closed { display: none; }
          .middle-open { opacity: 1; }
          .copy { opacity: 1; transform: none; }
        }
      </style>

      <div class="sticky">
        <div class="artboard" role="img" aria-label="Closed investing infrastructure stack">
          <span class="status">Closed</span>
          <img class="layer bottom" src="/layer-fed.svg" alt="" draggable="false" />
          <img class="layer middle-open" src="/layer-column-open.svg" alt="" draggable="false" />
          <img class="layer middle-closed" src="/layer-column-closed.svg" alt="" draggable="false" />
          <img class="layer top" src="/layer-company.svg" alt="" draggable="false" />
          <span class="legend company">Your platform</span>
          <span class="legend column">Bluum infrastructure</span>
          <span class="legend detail middleware">Regulatory compliance</span>
          <span class="legend detail core">Trading &amp; execution</span>
          <span class="legend detail sponsor">AI wealth management</span>
          <span class="legend fed">Custody &amp; clearing</span>
        </div>

        <div class="copy">
          <div class="index">Investing infrastructure</div>
          <h2>Everything you need to launch investing</h2>
          <p>Building wealth management infrastructure from scratch takes years. Bluum gives you a complete stack so you can move from idea to launch in weeks.</p>
        </div>
      </div>
    `;
  }
}

customElements.define("scroll-stack", ScrollStack);

export { ScrollStack };
