<script lang="ts">
  import { registerSW } from 'virtual:pwa-register';

  /**
   * Registers the offline worker. When the GM pushes new rules, the next open downloads them in
   * the background and this bar offers to switch over; nothing changes mid-game until Reload.
   */
  let ready = $state(false);
  let hidden = $state(false);
  const updateSW = registerSW({
    onNeedRefresh: () => (ready = true),
  });
</script>

{#if ready && !hidden}
  <div class="update" role="status" data-testid="update-bar">
    <span>New rules available</span>
    <button type="button" class="btn btn-primary" onclick={() => updateSW(true)}>Reload</button>
    <button type="button" class="btn btn-quiet" onclick={() => (hidden = true)}>Later</button>
  </div>
{/if}

<style>
  .update {
    position: fixed;
    inset-inline: var(--space-3);
    bottom: calc(var(--tabbar-h) + var(--safe-bottom) + var(--space-3));
    z-index: 20;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
    border: 1px solid var(--gold);
    border-radius: var(--radius);
    background: var(--iron-3);
    color: var(--bone);
    font-weight: 700;
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.5);
  }
  .update span {
    flex: 1;
  }
</style>
