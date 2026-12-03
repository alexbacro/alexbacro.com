// <home-name>: "Alex Bacro" as the quiet link home, shared by every project page.
// On hover (fine pointers only) or keyboard focus, the landing page's red sun and stone moon
// orbit the name on a tilted ellipse, passing behind the letters and then in front of them.
//
// Usage, from a Vite app's src/main.tsx:
//   import "../../site/home-name.js";   // registers the tag; no exports
// then in markup:  <home-name></home-name>
// Size and colour come from the element itself: set `font-size` (and `color` if you need to)
// on `home-name` in your CSS. No attributes. The discs are absolutely positioned, so hovering
// never shifts layout. Uses --display, --red, --stone and --moon-shade from /theme.css when present.
(() => {
  if (typeof customElements === "undefined" || customElements.get("home-name")) return;

  // One orbit, drawn twice: a back layer under the letters and a front layer over them.
  // Each disc is visible in exactly one layer at a time, switching at the ends of the ellipse
  // (where it's clear of the letters), so it reads as one disc going round.
  const orbit = `
    <span class="tilt">
      <span class="x"><span class="y"><i class="sun"></i></span></span>
      <span class="x moon-orbit"><span class="y"><i class="moon"><b></b></i></span></span>
    </span>`;

  const css = `
    :host {
      display: inline-block;
      font-family: var(--display, "Gloock", "Iowan Old Style", Georgia, serif);
      font-weight: 400;
      line-height: 1;
      letter-spacing: -0.01em;
      --period: 5.6s;
      --a: calc(50% + 0.5em);   /* half the ellipse's width: just past the ends of the name */
      --b: 0.56em;              /* half its height before the tilt */
      --sine: cubic-bezier(0.37, 0, 0.63, 1); /* easeInOutSine: what circular motion looks like from the side */
      --ease-out-local: var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1));
    }
    a {
      position: relative;
      display: inline-block;
      color: inherit;
      text-decoration: none;
      white-space: nowrap;
      -webkit-tap-highlight-color: transparent;
    }
    a:focus { outline: none; }
    a:focus-visible { outline: 2px solid currentColor; outline-offset: 0.25em; }
    .word { position: relative; z-index: 1; }

    .layer {
      position: absolute; inset: 0;
      pointer-events: none;
      opacity: 0;
      transform: scale(0.86);
      /* leaving: a quick fade */
      transition: opacity 120ms ease-out, transform 120ms ease-out;
    }
    .back { z-index: 0; }
    .front { z-index: 2; }
    .tilt { position: absolute; inset: 0; transform: rotate(-11deg); }
    .x, .y, i { animation-duration: var(--period); animation-iteration-count: infinite; animation-play-state: paused; }
    .x { position: absolute; inset: 0; animation-name: orbit-x; animation-timing-function: var(--sine); }
    .y {
      position: absolute; left: 50%; top: 50%; width: 0; height: 0;
      animation-name: orbit-y; animation-timing-function: var(--sine);
      animation-delay: calc(var(--period) * -0.75); /* a quarter-turn behind x: together, an ellipse */
    }
    i { position: absolute; display: block; border-radius: 50%; animation-timing-function: step-end; }
    .back i { animation-name: in-back; }
    .front i { animation-name: in-front; }
    .sun {
      width: 0.44em; height: 0.44em; margin: -0.22em 0 0 -0.22em;
      background: var(--red, #e0381f);
      box-shadow: inset 0 0 0 1px rgba(120, 18, 8, 0.25);
    }
    .moon {
      width: 0.34em; height: 0.34em; margin: -0.17em 0 0 -0.17em;
      background: var(--stone, #cfcbbd);
      overflow: hidden;
    }
    .moon b { position: absolute; inset: 0; border-radius: 50%; background: var(--moon-shade, #7f8a82); transform: translateX(-62%); }
    /* the moon rides half a turn behind the sun */
    .moon-orbit, .moon-orbit i { animation-delay: calc(var(--period) * -0.5); }
    .moon-orbit .y { animation-delay: calc(var(--period) * -1.25); }

    /* x = a cos, y = b sin; the front half is the lower half (nearer the viewer) */
    @keyframes orbit-x { 0%, 100% { transform: translateX(var(--a)); } 50% { transform: translateX(calc(var(--a) * -1)); } }
    @keyframes orbit-y { 0%, 100% { transform: translateY(var(--b)); } 50% { transform: translateY(calc(var(--b) * -1)); } }
    @keyframes in-front { 0% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @keyframes in-back { 0% { opacity: 0; } 50%, 100% { opacity: 1; } }

    a:focus-visible .layer { opacity: 1; transform: none; transition: opacity 260ms var(--ease-out-local), transform 360ms var(--ease-out-local); }
    a:focus-visible .x, a:focus-visible .y, a:focus-visible i { animation-play-state: running; }
    @media (hover: hover) and (pointer: fine) {
      a:hover .layer { opacity: 1; transform: none; transition: opacity 260ms var(--ease-out-local), transform 360ms var(--ease-out-local); }
      a:hover .x, a:hover .y, a:hover i { animation-play-state: running; }
    }

    /* reduced motion: no orbit; the sun and moon just fade in beside the name */
    @media (prefers-reduced-motion: reduce) {
      .x, .y, i { animation: none; }
      .layer, a:hover .layer, a:focus-visible .layer { transform: none; }
      .back i { opacity: 0; }
      .x { transform: translateX(calc(var(--a) * 0.96)); }
      .x .y { transform: translateY(calc(var(--b) * -0.55)); }
      .moon-orbit { transform: translateX(calc(var(--a) * -0.96)); }
      .moon-orbit .y { transform: translateY(calc(var(--b) * 0.55)); }
    }
  `;

  class HomeName extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${css}</style><a href="/" part="link"><span class="layer back" aria-hidden="true">${orbit}</span><span class="word">Alex Bacro</span><span class="layer front" aria-hidden="true">${orbit}</span></a>`;
    }
  }
  customElements.define("home-name", HomeName);
})();
