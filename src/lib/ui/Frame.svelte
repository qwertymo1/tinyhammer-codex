<script lang="ts">
  import type { Snippet } from 'svelte';

  /** A pixel-art frame around a panel: gold edge, skull medallions above, cog medallions below. */
  let { children, label }: { children: Snippet; label?: string } = $props();
</script>

<section class="frame" aria-label={label}>
  <span class="medal skull tl" aria-hidden="true"></span>
  <span class="medal skull tr" aria-hidden="true"></span>
  <span class="medal cog bl" aria-hidden="true"></span>
  <span class="medal cog br" aria-hidden="true"></span>
  {@render children()}
</section>

<style>
  .frame {
    position: relative;
    margin: var(--space-4) var(--space-4) 0;
    border: 10px solid transparent;
    border-image: var(--px-frame) 5 / 10px stretch;
    background: var(--iron-2);
    background-clip: padding-box;
    image-rendering: pixelated;
  }
  .medal {
    position: absolute;
    z-index: 1;
    width: 22px;
    height: 22px;
    background: center / 22px 22px no-repeat;
    image-rendering: pixelated;
    pointer-events: none;
  }
  .skull {
    background-image: var(--px-medal-skull);
  }
  .cog {
    background-image: var(--px-medal-cog);
  }
  .tl {
    top: -16px;
    left: -16px;
  }
  .tr {
    top: -16px;
    right: -16px;
  }
  .bl {
    bottom: -16px;
    left: -16px;
  }
  .br {
    bottom: -16px;
    right: -16px;
  }
</style>
