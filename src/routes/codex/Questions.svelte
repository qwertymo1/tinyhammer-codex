<script lang="ts">
  import { loadCodex } from '../../lib/data/codex';
  import { href } from '../../lib/router';
  import Header from '../../lib/ui/Header.svelte';
  import RichText from '../../lib/ui/RichText.svelte';

  // The file's own "# Questions for the GM" heading is the page title.
  const md = loadCodex().questions.replace(/^# .*\n+/, '');
</script>

<Header title="Questions for the GM" back={href('codex')} />

<article class="leaf">
  <RichText {md} link={false} />
</article>
