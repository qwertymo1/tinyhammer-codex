<script lang="ts">
  import type { Army } from '../../lib/domain/army';
  import type { GameState } from '../../lib/domain/battle';
  import { href } from '../../lib/router';
  import { makeBackup, mergeBackup, readBackup } from '../../lib/storage/backup';
  import { importArmy } from '../../lib/storage/share';
  import { armies, games, saveArmy } from '../../lib/storage/stores.svelte';
  import { refreshArmies } from '../../lib/storage/updates.svelte';
  import Frame from '../../lib/ui/Frame.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import Scene from '../../lib/ui/Scene.svelte';
  import UpdateLog from './UpdateLog.svelte';

  let { path = [] }: { path?: string[] } = $props();

  let code = $state('');
  let message = $state('');
  let error = $state('');

  function say(ok: string) {
    message = ok;
    error = '';
  }
  function fail(e: string) {
    error = e;
    message = '';
  }

  function importCode(text: string) {
    const r = importArmy(text);
    if (!r.ok) return fail(r.error);
    saveArmy(r.army);
    refreshArmies();
    code = '';
    say(`Imported "${r.army.name}". Find it in Muster.`);
  }

  async function readFile(e: Event, then: (text: string) => void) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) then(await file.text());
  }

  function exportAll() {
    const text = makeBackup($state.snapshot(armies.value) as Army[], $state.snapshot(games.value) as GameState[]);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `tinyhammer-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say('Backup saved to your downloads.');
  }

  function restore(text: string) {
    const r = readBackup(text);
    if (!r.ok) return fail(r.error);
    const merged = mergeBackup(
      { armies: $state.snapshot(armies.value) as Army[], games: $state.snapshot(games.value) as GameState[] },
      r,
    );
    armies.value = merged.armies;
    games.value = merged.games;
    refreshArmies();
    say(`Restored ${r.armies.length} ${r.armies.length === 1 ? 'army' : 'armies'} and ${r.games.length} ${r.games.length === 1 ? 'game' : 'games'}.`);
  }
</script>

{#if path[0] === 'updates'}
<UpdateLog />
{:else}
<Scene kind="shrine" />
<Header title="Settings" />

<div class="page">
  <Frame>
  <section aria-labelledby="import-h">
    <h2 id="import-h" class="section-title">Import an army</h2>
    <p class="help">Paste a share code from another player, or pick an army file.</p>
    <textarea class="field" rows="3" bind:value={code} aria-label="Army share code" placeholder="THC1:…"></textarea>
    <div class="buttons">
      <button type="button" class="btn btn-primary" disabled={!code.trim()} onclick={() => importCode(code)}>Import code</button>
      <label class="btn btn-quiet file">
        Pick file
        <input type="file" accept=".json,.txt,application/json,text/plain" onchange={(e) => readFile(e, importCode)} />
      </label>
    </div>
  </section>
  </Frame>

  <Frame>
  <section aria-labelledby="backup-h">
    <h2 id="backup-h" class="section-title">Backup</h2>
    <p class="help">
      Armies and games live on this phone only. Save a backup file to keep them safe or move them to another phone.
      Restoring brings back what the backup holds and never deletes anything else on this phone.
    </p>
    <div class="buttons">
      <button type="button" class="btn btn-primary" onclick={exportAll}>Export all</button>
      <label class="btn btn-quiet file">
        Restore backup
        <input type="file" accept=".json,application/json" aria-label="Restore backup file" onchange={(e) => readFile(e, restore)} />
      </label>
    </div>
    <p class="count">{armies.value.length} {armies.value.length === 1 ? 'army' : 'armies'} · {games.value.length} {games.value.length === 1 ? 'game' : 'games'} on this phone</p>
  </section>
  </Frame>

  {#if message}<p class="ok" role="status">{message}</p>{/if}
  {#if error}<p class="err" role="alert">{error}</p>{/if}

  <section aria-labelledby="install-h">
    <h2 id="install-h" class="section-title">Install on your phone</h2>
    <ul class="steps">
      <li><strong>iPhone:</strong> open this page in Safari, tap Share, then <em>Add to Home Screen</em>.</li>
      <li><strong>Android:</strong> open it in Chrome, tap the menu, then <em>Install app</em>.</li>
    </ul>
    <p class="help">Once installed it works with no signal. Rule changes arrive the next time you open it online.</p>
  </section>

  <section aria-labelledby="about-h">
    <h2 id="about-h" class="section-title">About</h2>
    <ul class="rows">
      <li><a href={href('settings', 'updates')}><span>Update log</span></a></li>
      <li><a href={href('codex', 'questions')}><span>Questions for the GM</span></a></li>
    </ul>
    <p class="version">Version <span data-testid="version">{__APP_VERSION__}</span></p>
    <p class="fine">Unofficial fan reference for a homebrew ruleset. Not affiliated with any game publisher.</p>
  </section>
</div>
{/if}

<style>
  .page {
    display: grid;
    gap: var(--space-5);
    padding-bottom: var(--space-6);
  }
  section {
    display: grid;
    gap: var(--space-3);
  }
  .section-title {
    margin: 0;
  }
  .help,
  .steps,
  .count,
  .version,
  .fine,
  textarea,
  .buttons,
  .ok,
  .err {
    margin: 0 var(--space-4);
  }
  .help {
    max-width: 60ch;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    line-height: 1.5;
  }
  textarea {
    width: auto;
    resize: vertical;
    font-family: var(--font-ui);
  }
  .buttons {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
  .file {
    position: relative;
    overflow: hidden;
    border: 1px solid var(--iron-line);
  }
  .file input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
  .file:focus-within {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
  }
  .count {
    color: var(--bone-faint);
    font-size: var(--text-sm);
  }
  .ok,
  .err {
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--gold-dim);
    border-radius: var(--radius);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .err {
    border-color: var(--crimson);
    color: var(--crimson-text);
  }
  .steps {
    display: grid;
    gap: var(--space-2);
    padding-left: var(--space-4);
    line-height: 1.5;
  }
  .version {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .fine {
    color: var(--bone-faint);
    font-size: var(--text-xs);
  }
</style>
