<script lang="ts">
  import { activeCodex } from '../../lib/data/active.svelte';
  import { href } from '../../lib/router';
  import Header from '../../lib/ui/Header.svelte';
  import RichText from '../../lib/ui/RichText.svelte';

  // The file's own "# Questions for the GM" heading is the page title.
  const md = activeCodex().questions.replace(/^# .*\n+/, '');
</script>

<Header title="Questions for the GM" back={href('codex')} />

<article class="leaf">
  <RichText {md} link={false} />
</article>
