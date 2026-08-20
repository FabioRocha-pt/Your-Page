/* ============================================================
   Motion catalog — the contract between /examples and the builder.

   Each entry documents one effect: what it does, where it shows up
   on a real page, which plan unlocks it, and the exact `fx` patch
   the builder writes when a visitor presses "Use this".
   ============================================================ */
import type { Fx, PlanId } from "./schema";

export interface EffectDef {
  id: string;
  num: string;
  title: string;
  blurb: string;
  tags: string[];
  /** which page sections ship with this effect */
  usedBy: string[];
  minPlan: PlanId;
  /** what pressing "Use this" writes into a block's fx */
  patch?: Partial<Fx>;
  /** shown in the code peek */
  snippet: string;
}

export const EFFECTS: EffectDef[] = [
  {
    id: "parallax",
    num: "01",
    title: "Parallax depth",
    blurb:
      "Background, midground and title drift at different rates as the page scrolls. It is the single cheapest way to make a flat phone screen feel like a room with air in it.",
    tags: ["Scroll", "Hero", "Depth"],
    usedBy: ["Hero", "Gallery", "Events"],
    minPlan: "free",
    patch: { parallax: 0.26 },
    snippet: `// one transform per layer, driven by a single scroll listener
useParallax(ref, { strength: 0.26 })

// inside the hook — translate against the viewport centre
const y = (rect.top + rect.height / 2 - vh / 2) * -strength
el.style.transform = \`translate3d(0,\${y}px,0)\``,
  },
  {
    id: "tilt",
    num: "02",
    title: "3D pointer tilt",
    blurb:
      "The pointer becomes a light source and a hinge. Cards rotate toward the cursor with a specular sweep, which reads as physical rather than decorative.",
    tags: ["Pointer", "3D", "Cards"],
    usedBy: ["Music", "Gallery", "Shop"],
    minPlan: "pro",
    patch: { tilt: 10 },
    snippet: `const x = (e.clientX - r.left) / r.width - .5
const y = (e.clientY - r.top) / r.height - .5
card.style.transform =
  \`rotateY(\${x * max}deg) rotateX(\${-y * max}deg)\`
card.style.setProperty('--gx', \`\${50 + x * 100}%\`)`,
  },
  {
    id: "reveal",
    num: "03",
    title: "Scroll reveal",
    blurb:
      "Sections arrive instead of appearing. Five entrance characters — rise, fade, mask, scale, blur — with a stagger that walks through a list one child at a time.",
    tags: ["Scroll", "Entrance", "Stagger"],
    usedBy: ["Every section"],
    minPlan: "free",
    patch: { reveal: "mask", revealDistance: 30, stagger: 90 },
    snippet: `const io = new IntersectionObserver(
  es => es.forEach(e => {
    if (!e.isIntersecting) return
    e.target.dataset.in = 'true'
    io.unobserve(e.target)
  }),
  { threshold: .12, rootMargin: '0px 0px -8% 0px' }
)`,
  },
  {
    id: "deck",
    num: "04",
    title: "Glass card deck",
    blurb:
      "A stack of frosted cards that fans out on approach and lifts the one under the pointer. Used for the toolkit here — used for a set list or a roster on a real page.",
    tags: ["Hover", "Glass", "Layout"],
    usedBy: ["Shop", "Press", "Music"],
    minPlan: "pro",
    snippet: `.card-3 { --hover-x: calc(-50% - 82px) }
.deck:hover .card-3 { transform: translate(var(--hover-x),-53%) rotate(-2deg) }
.card:hover { backdrop-filter: blur(34px) saturate(165%) }`,
  },
  {
    id: "ticker",
    num: "05",
    title: "Tilted ticker",
    blurb:
      "An off-axis marquee band. The 1.3° rotation is the whole trick: it breaks the grid just enough to read as designed rather than defaulted.",
    tags: ["Loop", "Type", "Band"],
    usedBy: ["Ticker"],
    minPlan: "free",
    snippet: `.band { transform: rotate(-1.3deg); width: 106%; margin-left: -3% }
.inner { display:flex; width:max-content; animation: scroll 22s linear infinite }
@keyframes scroll { to { transform: translateX(-50%) } }
/* content is duplicated once, so -50% is a seamless loop */`,
  },
  {
    id: "spotlight",
    num: "06",
    title: "Cursor spotlight",
    blurb:
      "A soft accent-coloured wash that follows the pointer across a group of cards, lighting whatever is underneath. Costs two CSS variables and no repaints of layout.",
    tags: ["Pointer", "Light", "Grid"],
    usedBy: ["Events", "Links", "Press"],
    minPlan: "pro",
    patch: { spotlight: true },
    snippet: `el.style.setProperty('--x', \`\${e.clientX - r.left}px\`)
el.style.setProperty('--y', \`\${e.clientY - r.top}px\`)

/* css */
background: radial-gradient(circle var(--r) at var(--x) var(--y),
  color-mix(in srgb, var(--accent) 30%, transparent), transparent 70%);`,
  },
  {
    id: "magnetic",
    num: "07",
    title: "Magnetic buttons",
    blurb:
      "Call-to-action buttons lean toward the cursor before it arrives. On a booking button this measurably raises the odds of the tap — it signals the target is alive.",
    tags: ["Pointer", "CTA", "Micro"],
    usedBy: ["Hero", "Booking", "Links"],
    minPlan: "pro",
    patch: { magnetic: 0.32 },
    snippet: `const dx = e.clientX - (r.left + r.width / 2)
const dy = e.clientY - (r.top + r.height / 2)
const d = Math.hypot(dx, dy)
const pull = Math.max(0, 1 - d / radius) * strength
btn.style.transform = \`translate(\${dx * pull}px, \${dy * pull}px)\``,
  },
  {
    id: "gradient",
    num: "08",
    title: "Flowing gradient type",
    blurb:
      "The headline gradient is 250% wide and animates its background position, so colour moves through the letterforms without a single repaint of the text.",
    tags: ["Type", "Loop", "Accent"],
    usedBy: ["Hero", "About"],
    minPlan: "free",
    snippet: `background: linear-gradient(90deg, var(--text) 12%, #ffb46a 42%,
  var(--accent) 62%, #b85cff 88%, var(--text) 100%);
background-size: 250% 100%;
background-clip: text; color: transparent;
animation: flow 7s linear infinite;
@keyframes flow { to { background-position: -250% 0 } }`,
  },
  {
    id: "sticky",
    num: "09",
    title: "Sticky stack",
    blurb:
      "Cards pin one on top of the next as you scroll, so a long list becomes a deck that deals itself. Ideal for a tour schedule that must not be skimmed.",
    tags: ["Scroll", "Layout", "List"],
    usedBy: ["Events", "About"],
    minPlan: "pro",
    snippet: `.card { position: sticky; top: 26px }
/* each card is taller than its sticky offset, so the next one
   slides over the previous instead of pushing it away */`,
  },
  {
    id: "audio",
    num: "10",
    title: "Audio-reactive bars",
    blurb:
      "The one effect built specifically for this audience: a Web Audio analyser drives the visualiser, so the page moves to whatever is playing on it.",
    tags: ["Audio", "Canvas-free", "DJ"],
    usedBy: ["Music", "Hero"],
    minPlan: "premium",
    snippet: `const ctx = new AudioContext()
const analyser = ctx.createAnalyser()
analyser.fftSize = 64
ctx.createMediaElementSource(audio).connect(analyser)
analyser.connect(ctx.destination)

const data = new Uint8Array(analyser.frequencyBinCount)
const tick = () => {
  analyser.getByteFrequencyData(data)
  bars.forEach((b, i) => b.style.height = \`\${6 + data[i] / 255 * 170}px\`)
  requestAnimationFrame(tick)
}`,
  },
  {
    id: "trail",
    num: "11",
    title: "Cursor trail",
    blurb:
      "A short comet of accent dots trailing the pointer, blended in screen mode. Reads as a light rig, not a gimmick, when the decay is kept under half a second.",
    tags: ["Pointer", "Blend", "Ambient"],
    usedBy: ["Hero", "Gallery"],
    minPlan: "premium",
    snippet: `// a fixed ring buffer, so the DOM never grows
dots[cursor % dots.length].style.transform =
  \`translate(\${x}px, \${y}px) scale(\${1 - i / dots.length})\`
cursor++`,
  },
  {
    id: "grain",
    num: "12",
    title: "Grain & bloom",
    blurb:
      "An SVG turbulence layer at 4% opacity over the whole page. It kills the flatness of pure hex colour and hides gradient banding on cheap phone screens.",
    tags: ["Texture", "Global", "Finish"],
    usedBy: ["Whole page"],
    minPlan: "free",
    snippet: `<filter id="n">
  <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3"/>
</filter>
/* served as a data URI background on a fixed, pointer-events:none layer */`,
  },
];

export function getEffect(id: string): EffectDef | undefined {
  return EFFECTS.find((e) => e.id === id);
}
