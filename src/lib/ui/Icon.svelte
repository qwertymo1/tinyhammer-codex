<script lang="ts">
  export type IconName =
    | 'codex'
    | 'muster'
    | 'battle'
    | 'settings'
    | 'search'
    | 'back'
    | 'plus'
    | 'minus'
    | 'close'
    | 'chevron'
    | 'alert'
    | 'trash'
    | 'share'
    | 'more'
    | 'dice'
    | 'undo'
    | 'chart'
    | 'list';

  let { name, size = 24, label }: { name: IconName; size?: number; label?: string } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.75"
  stroke-linecap="round"
  stroke-linejoin="round"
  role={label ? 'img' : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : 'true'}
>
  {#if name === 'codex'}
    <!-- a bound book with a clasp -->
    <path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5z" />
    <path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" />
    <path d="M11 4.5c.6-.4 1.4-.4 2 0M11 19.5c.6.4 1.4.4 2 0" />
    <path d="M6.5 8h2.5M6.5 11h2.5M15 8h2.5M15 11h2.5" />
  {:else if name === 'muster'}
    <!-- a hanging banner on a crossbar -->
    <path d="M4 4h16" />
    <path d="M6 4v13l3-2.2 3 2.2 3-2.2 3 2.2V4" />
    <path d="M12 8v4M10 10h4" />
  {:else if name === 'battle'}
    <!-- two crossed blades -->
    <path d="M5 4l9.5 9.5M19 4L9.5 13.5" />
    <path d="M12.5 15.5l3 3M11.5 15.5l-3 3" />
    <path d="M17 20l3-3M7 20l-3-3" />
  {:else if name === 'settings'}
    <circle cx="12" cy="12" r="3" />
    <path
      d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"
    />
    <circle cx="12" cy="12" r="6.5" />
  {:else if name === 'search'}
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="M15 15l5 5" />
  {:else if name === 'back'}
    <path d="M15 5l-7 7 7 7" />
  {:else if name === 'chevron'}
    <path d="M9 5l7 7-7 7" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'minus'}
    <path d="M5 12h14" />
  {:else if name === 'close'}
    <path d="M6 6l12 12M18 6L6 18" />
  {:else if name === 'alert'}
    <path d="M12 3.5l9 16H3z" />
    <path d="M12 10v4.5M12 17.2v.3" />
  {:else if name === 'trash'}
    <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" />
  {:else if name === 'share'}
    <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5" />
    <path d="M5 13v6.5h14V13" />
  {:else if name === 'more'}
    <path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3" />
  {:else if name === 'dice'}
    <path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z" />
    <path d="M4 7.4l8 4.6 8-4.6M12 12v9.2" />
  {:else if name === 'undo'}
    <path d="M8.5 5L4 9.5 8.5 14" />
    <path d="M4 9.5h10a5.5 5.5 0 0 1 0 11h-3" />
  {:else if name === 'chart'}
    <path d="M4 4h16v16H4z" />
    <path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16" />
  {:else if name === 'list'}
    <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  {/if}
</svg>
