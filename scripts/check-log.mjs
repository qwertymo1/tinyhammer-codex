// Fails when rules data changed after the update log was last touched, so no rules change can go
// live without telling the players. Works on uncommitted changes too.
import { execFileSync } from 'node:child_process';

const LOG = 'data/updates.json';
const RULES = ['data', `:!${LOG}`, ':!data/core/questions.md', ':!data/factions/_template', ':!data/**/README.md'];
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

const logEdited = git('status', '--porcelain', '--', LOG) !== '';
const since = git('log', '-1', '--format=%H', '--', LOG);
const changed = since ? git('diff', '--name-only', since, '--', ...RULES) : '';
const untracked = git('ls-files', '--others', '--exclude-standard', '--', ...RULES);
const files = [changed, untracked].filter(Boolean).join('\n');

if (files && !logEdited) {
  console.error(
    `The rules changed but the update log did not:\n${files}\n\n` +
      `Add an entry at the top of ${LOG} saying what changed, with old and new values, and commit it.\n` +
      'Players see it when they open the app. See "The update log" in README.md.',
  );
  process.exit(1);
}
console.log('Update log is up to date with the rules.');
