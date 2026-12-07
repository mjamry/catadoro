#!/usr/bin/env node
// One command to publish an OTA update (#135):
//   node scripts/publish-ota.mjs --message "1.6.4: what is in it" [--channel uat] [--rollout 20] [--end-rollout] [--dry-run]
// Bump the version in its own commit first. The script then
//   1. stashes local changes to tracked files (e.g. the DEV tweak in common/Hooks.ts) so they never ship,
//   2. runs the type check, tests and lint,
//   3. checks the runtime against the newest finished APK build of the channel,
//   4. publishes the Android update (retrying once when the Windows bundler crashes),
//   5. puts the stashed changes back, whatever happened.
import { spawnSync } from 'node:child_process';

// Not through `yarn`/`npm run`: under a package-manager script Expo's fingerprint leaves out the app config,
// so the runtime comes out different from the APK's and the update could never reach phones (#135).
if (process.env.npm_lifecycle_event) {
  console.error('\n✖ Run this with node directly: node scripts/publish-ota.mjs --message "..."');
  process.exit(1);
}

const BuildTypes = { uat: 'TEST', production: 'PROD', preview: 'DEV', development: 'DEV' };
// Windows access violation in the bundler: worth one more try.
const WindowsCrash = 3221225477;

const args = process.argv.slice(2);
const option = name => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const flag = name => args.includes(`--${name}`);

const message = option('message');
const channel = option('channel') ?? 'uat';
const rollout = option('rollout');
const buildType = BuildTypes[channel];

const fail = text => {
  console.error(`\n✖ ${text}`);
  process.exitCode = 1;
};

if (!message) {
  fail('Missing --message "<version>: <what is in it>"');
  process.exit(1);
}
if (!buildType) {
  fail(`Unknown channel "${channel}" (known: ${Object.keys(BuildTypes).join(', ')})`);
  process.exit(1);
}
if (rollout !== undefined && !(Number(rollout) >= 1 && Number(rollout) <= 100)) {
  fail('--rollout must be a number from 1 to 100');
  process.exit(1);
}

// Started through `yarn ota`, the process carries yarn's npm_* variables; they change the Expo config the
// fingerprint is computed from, so the runtime would differ from the APK's. Expo commands get a clean env.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(npm_|YARN_|INIT_CWD$|PROJECT_CWD$|NODE_OPTIONS$)/i.test(key)));
env.EXPO_PUBLIC_BUILD_TYPE = buildType;
const run = (command, { capture = false } = {}) => {
  console.log(`\n› ${command}`);
  const result = spawnSync(command, { shell: true, env, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit', maxBuffer: 64 * 1024 * 1024 });
  // `json` is stdout only: eas prints notices ("eas-cli@x is now available") on stderr, after its JSON (#149).
  return { status: result.status, out: `${result.stdout ?? ''}${result.stderr ?? ''}`, json: result.stdout ?? '' };
};
const step = title => console.log(`\n=== ${title}`);

const localChanges = run('git status --porcelain --untracked-files=no', { capture: true }).out.trim();
let stashed = false;
if (localChanges) {
  step('Keeping local changes out of the update');
  console.log(localChanges);
  stashed = run('git stash push --message "publish-ota: local changes"').status === 0;
  if (!stashed) {
    fail('Could not stash local changes; nothing was published.');
    process.exit(1);
  }
}

const publish = () => {
  {
    step('Type check');
    if (run('npx tsc --noEmit -p .').status !== 0) return fail('Type check failed.');
    step('Tests');
    if (run('yarn -s test').status !== 0) return fail('Tests failed.');
    step('Lint');
    if (run('yarn -s lint --quiet').status !== 0) return fail('Lint found errors.');
  }

  step(`Runtime of this code vs the newest ${channel} APK`);
  const local = run('npx expo-updates runtimeversion:resolve --platform android', { capture: true });
  const localRuntime = /"runtimeVersion":"([^"]+)"/.exec(local.out)?.[1];
  const builds = run(`npx eas build:list --channel ${channel} --platform android --status finished --limit 1 --json --non-interactive`, { capture: true });
  let apkRuntime;
  try {
    // The JSON array starts on its own line; warnings before it can contain "[" too.
    const start = builds.json.search(/^\[/m);
    const list = JSON.parse(builds.json.slice(start, builds.json.lastIndexOf(']') + 1));
    apkRuntime = list[0]?.runtime?.version ?? list[0]?.runtimeVersion;
    console.log(`APK ${list[0]?.appVersion ?? '?'} runtime ${apkRuntime}`);
  } catch {
    // handled below
  }
  console.log(`This code runtime ${localRuntime}`);
  if (!localRuntime || !apkRuntime) return fail('Could not read both runtimes; check `eas whoami` and try again.');
  if (localRuntime !== apkRuntime) {
    return fail(`Runtime ${localRuntime.slice(0, 7)} doesn't match the APK's ${apkRuntime.slice(0, 7)}: phones on that APK would never get this update. A native change needs a new APK.`);
  }

  if (flag('dry-run')) {
    console.log('\n✔ Dry run: all checks passed, nothing published.');
    return;
  }

  step(`Publishing to ${channel}${rollout ? ` for ${rollout}% of phones` : ''}`);
  const command = [
    'npx eas update',
    `--channel ${channel}`,
    '--environment production',
    '--platform android',
    `--message ${JSON.stringify(message)}`,
    rollout ? `--rollout-percentage ${rollout}` : '',
    flag('end-rollout') ? '--force-end-active-rollout' : '',
    '--non-interactive',
  ].filter(Boolean).join(' ');
  let result = run(command, { capture: true });
  if (result.status !== 0 && (result.status === WindowsCrash || result.out.includes(String(WindowsCrash)) || result.out.includes('Export failed'))) {
    console.log('The bundler crashed (a known Windows problem); trying once more.');
    result = run(command, { capture: true });
  }
  const shown = result.out.split('\n').filter(line => !line.startsWith('[expo-cli]')).join('\n');
  console.log(shown.trim().split('\n').slice(-14).join('\n'));
  if (result.status !== 0) {
    if (result.out.includes('--force-end-active-rollout')) {
      return fail('A rollout is still running. Raise it (eas update:edit <group> --rollout-percentage 100) or pass --end-rollout to replace it.');
    }
    return fail('Publishing failed.');
  }
  const group = /Update group ID\s+(\S+)/.exec(result.out)?.[1];
  console.log(`\n✔ Published${group ? `: update group ${group}` : ''}. Add it to the Versions table in docs/redesign/plan.html.`);
};

try {
  publish();
} finally {
  if (stashed) {
    step('Putting local changes back');
    if (run('git stash pop').status !== 0) fail('Could not put the local changes back: run `git stash pop` yourself.');
  }
}
