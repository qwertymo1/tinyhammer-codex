<script lang="ts">
  import { href } from '../../lib/router';
  import Header from '../../lib/ui/Header.svelte';
  import WoundChartPanel from '../../lib/ui/WoundChartPanel.svelte';
  import { codexUi } from './state.svelte';
</script>

<Header title="Wound Chart" back={href('codex')} />
<WoundChartPanel pick={codexUi} />
