<script lang="ts">
  import { ART } from '../art/palette';
  import { pixelDataUri } from '../art/pixel';
  import { CATHEDRAL_CANDLES, H, W, cathedral } from '../art/sprites/cathedral';
  import { CANDLE_FRAMES, sheet } from '../art/sprites/small';

  /**
   * A tab's pixel-art header scene. Decorative only: hidden from assistive tech, never behind text.
   * Drawn at a whole-number scale and cropped at the sides, so every pixel stays square and sharp.
   */
  type Kind = 'cathedral';
  let { kind = 'cathedral' }: { kind?: Kind } = $props();

  const SCALE = 3;
  const scenes: Record<Kind, { rows: () => string[]; candles: { x: number; y: number }[] }> = {
    cathedral: { rows: cathedral, candles: CATHEDRAL_CANDLES },
  };
  const cache = new Map<Kind, string>();
  const art = $derived.by(() => {
    let uri = cache.get(kind);
    if (!uri) cache.set(kind, (uri = pixelDataUri(scenes[kind].rows(), ART)));
    return uri;
  });
  const bg = $derived(`url("${art}")`);
  const candle = `url("${pixelDataUri(sheet(CANDLE_FRAMES), ART)}")`;
  const CW = CANDLE_FRAMES[0][0].length;
  const CH = CANDLE_FRAMES[0].length;
</script>

<div
  class="scene"
  aria-hidden="true"
  style:height="{H * SCALE}px"
  style:background-image={bg}
  style:background-size="{W * SCALE}px {H * SCALE}px"
  style:--candle={candle}
  style:--cw="{CW * SCALE}px"
  style:--ch="{CH * SCALE}px"
>
  {#each scenes[kind].candles as c, i (i)}
    <span
      class="candle"
      style:left="calc(50% + {(c.x - W / 2) * SCALE}px)"
      style:top="{c.y * SCALE}px"
      style:animation-delay="{-(i * 0.37) % 1}s"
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
  .candle {
    position: absolute;
    width: var(--cw);
    height: var(--ch);
    background-image: var(--candle);
    background-size: calc(var(--cw) * 3) var(--ch);
    image-rendering: pixelated;
    animation: flicker 0.9s steps(3) infinite;
  }
  @keyframes flicker {
    to {
      background-position: calc(var(--cw) * -3) 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .candle {
      animation: none;
    }
  }
</style>
