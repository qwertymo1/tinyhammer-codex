<script lang="ts">
  import { href } from '../../lib/router';
  import { updates } from '../../lib/storage/updates.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import UpdateEntryView from '../../lib/ui/UpdateEntryView.svelte';
</script>

<Header title="Update log" back={href('settings')} />
{#each updates.all as e (e.id)}<UpdateEntryView entry={e} />{/each}
