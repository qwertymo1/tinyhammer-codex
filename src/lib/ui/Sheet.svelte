<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  /** Bottom sheet on a native <dialog>: escapes every container, closes on Esc, backdrop tap or the close button. */
  let { open, title, onclose, children }: { open: boolean; title: string; onclose: () => void; children: Snippet } = $props();
  let dialog: HTMLDialogElement | undefined = $state();

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  aria-label={title}
  onclose={onclose}
  onclick={(e) => {
    if (e.target === dialog) onclose();
  }}
>
  <div class="sheet">
    <div class="head">
      <h2>{title}</h2>
      <button type="button" class="btn btn-quiet" aria-label="Close" onclick={onclose}><Icon name="close" /></button>
    </div>
    <div class="body">{@render children()}</div>
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 40rem;
    max-height: 85dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-top: 0;
    border-radius: 0;
    background: var(--iron-2);
    color: var(--bone);
    box-shadow: var(--shadow-sheet);
  }
  dialog[open] {
    animation: rise 220ms var(--ease-out);
  }
  dialog::backdrop {
    background: rgb(5 4 3 / 0.6);
  }
  @keyframes rise {
    from {
      transform: translateY(24px);
      opacity: 0.6;
    }
  }
  .sheet {
    display: flex;
    flex-direction: column;
    max-height: 85dvh;
  }
  /* Battlements along the sheet's top edge. */
  .sheet::before {
    content: '';
    flex: none;
    height: 8px;
    background: var(--px-crenel) 0 0 / 16px 8px repeat-x;
    image-rendering: pixelated;
  }
  .head {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
    border-bottom: 1px solid var(--iron-line);
  }
  h2 {
    flex: 1;
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 600;
  }
  .body {
    overflow-y: auto;
    padding: var(--space-4) var(--space-4) calc(var(--space-5) + var(--safe-bottom));
  }
</style>
