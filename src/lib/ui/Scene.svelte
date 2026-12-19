<script lang="ts">
  import { ART } from '../art/palette';
  import { pixelDataUri } from '../art/pixel';
  import { ARMOURY_ANIMATED, armoury } from '../art/sprites/armoury';
  import { BATTLEFIELD_ANIMATED, battlefield } from '../art/sprites/battlefield';
  import { CATHEDRAL_ANIMATED, cathedral } from '../art/sprites/cathedral';
  import { H, W, type Animated } from '../art/sprites/common';
  import { SHRINE_ANIMATED, shrine } from '../art/sprites/shrine';
  import { CANDLE_FRAMES, FIRE_FRAMES, sheet } from '../art/sprites/small';

  /**
   * A tab's pixel-art header scene. Decorative only: hidden from assistive tech, never behind text.
   * Drawn at a whole-number scale and cropped at the sides, so every pixel stays square and sharp.
   * Candles and fires flicker in stepped frames; they hold still under reduced motion.
   */
  type Kind = 'cathedral' | 'armoury' | 'battlefield' | 'shrine';
  let { kind }: { kind: Kind } = $props();

  const SCALE = 3;
  const SCENES: Record<Kind, { rows: () => string[]; animated: Animated[] }> = {
    cathedral: { rows: cathedral, animated: CATHEDRAL_ANIMATED },
    armoury: { rows: armoury, animated: ARMOURY_ANIMATED },
    battlefield: { rows: battlefield, animated: BATTLEFIELD_ANIMATED },
    shrine: { rows: shrine, animated: SHRINE_ANIMATED },
  };
  const SPRITES = {
    candle: CANDLE_FRAMES,
    fire: FIRE_FRAMES,
  };
  const artFor = (k: Kind) => cached(k, () => pixelDataUri(SCENES[k].rows(), ART));
  const spriteFor = (k: keyof typeof SPRITES) => `url("${cached(k, () => pixelDataUri(sheet(SPRITES[k]), ART))}")`;
  const bg = $derived(`url("${artFor(kind)}")`);
</script>

<script lang="ts" module>
  const cache = new Map<string, string>();
  /** Each scene is drawn once per session. */
  function cached(key: string, draw: () => string): string {
    let v = cache.get(key);
    if (!v) cache.set(key, (v = draw()));
    return v;
  }
</script>

<div class="scene" aria-hidden="true" style:height="{H * SCALE}px" style:background-image={bg} style:background-size="{W * SCALE}px {H * SCALE}px">
  {#each SCENES[kind].animated as a, i (i)}
    {@const frames = SPRITES[a.sprite]}
    {@const fw = frames[0][0].length * SCALE}
    {@const fh = frames[0].length * SCALE}
    <span
      class="sprite"
      style:left="calc(50% + {(a.x - W / 2) * SCALE}px)"
      style:top="{a.y * SCALE}px"
      style:width="{fw}px"
      style:height="{fh}px"
      style:background-image={spriteFor(a.sprite)}
      style:background-size="{fw * frames.length}px {fh}px"
      style:--shift="{-fw * frames.length}px"
      style:animation-duration={a.sprite === 'fire' ? '0.6s' : '0.9s'}
      style:animation-delay="{-((i * 0.37) % 1)}s"
    ></span>
  {/each}
</div>

<style>
  .scene {
    position: relative;
    overflow: hidden;
    background-color: var(--iron-2);
    background-position: center bottom;
    background-repeat: no-repeat;
    image-rendering: pixelated;
    border-bottom: 2px solid var(--gold-dim);
  }
  .sprite {
    position: absolute;
    image-rendering: pixelated;
    animation: flicker steps(3) infinite;
  }
  @keyframes flicker {
    to {
      background-position: var(--shift) 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .sprite {
      animation: none;
    }
  }
</style>
