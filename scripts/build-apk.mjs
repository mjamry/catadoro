#!/usr/bin/env node
// One command to build an APK on EAS (#141):
//   node scripts/build-apk.mjs [--profile uat] [--dry-run] [--wait] [--skip-native]
// Bump the version in its own commit first. The script then
//   1. stashes local changes to tracked files (e.g. the DEV tweak in common/Hooks.ts) so they never ship,
//   2. checks the version is newer than the newest finished APK of the channel,
//   3. runs the type check, tests and lint, and exports the JS bundle,
//   4. compiles the local native modules (modules/*) unless --skip-native,
//   5. checks .easignore keeps every file the runtime comes from in the upload to EAS,
//   6. starts the EAS build and puts the stashed changes back, whatever happened,
//   7. with --wait, waits for the build and checks its runtime is the one calculated here.
// Why: builds failed 15–45 minutes into EAS on things a local check finds in a minute, e.g. an
// `.easignore` rule that left out modules/*/android, so EAS calculated a different runtime (1.7.0).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Not through `yarn`/`npm run`: under a package-manager script Expo's fingerprint leaves out the app config,
// so the runtime would come out different from the one EAS calculates (#135).
if (process.env.npm_lifecycle_event) {
  console.error('\n✖ Run this with node directly: node scripts/build-apk.mjs');
  process.exit(1);
}

const BuildTypes = { uat: 'TEST', production: 'PROD', preview: 'DEV', development: 'DEV' };
// Windows access violation in the bundler: worth one more try.
const WindowsCrash = 3221225477;
const WaitMinutes = 90;

const args = process.argv.slice(2);
const option = name => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const flag = name => args.includes(`--${name}`);

const profile = option('profile') ?? 'uat';
const buildType = BuildTypes[profile];

const fail = text => {
  console.error(`\n✖ ${text}`);
  process.exitCode = 1;
};

if (!buildType) {
  fail(`Unknown profile "${profile}" (known: ${Object.keys(BuildTypes).join(', ')})`);
  process.exit(1);
}

// Yarn's npm_* variables change the Expo config the fingerprint is computed from (#135): Expo gets a clean env.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(npm_|YARN_|INIT_CWD$|PROJECT_CWD$|NODE_OPTIONS$)/i.test(key)));
env.EXPO_PUBLIC_BUILD_TYPE = buildType;
const run = (command, { capture = false, cwd } = {}) => {
  console.log(`\n› ${command}`);
  const result = spawnSync(command, { shell: true, env, cwd, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit', maxBuffer: 64 * 1024 * 1024 });
  // `json` is stdout only: eas prints notices ("eas-cli@x is now available") on stderr, after its JSON (#149).
  return { status: result.status, out: `${result.stdout ?? ''}${result.stderr ?? ''}`, json: result.stdout ?? '' };
};
const step = title => console.log(`\n=== ${title}`);
// The JSON starts on its own line and ends at the last closing bracket; text around it is dropped (#149).
const jsonFrom = (text, opener) => {
  const start = text.search(opener === '[' ? /^\[/m : /^\{/m);
  const end = text.lastIndexOf(opener === '[' ? ']' : '}');
  return JSON.parse(text.slice(start, end + 1));
};
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// 1.7.0 > 1.6.4; anything that isn't x.y.z compares as 0.
const parts = version => (version ?? '').split('.').map(n => parseInt(n, 10) || 0);
const newer = (a, b) => {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
};

// The runtime this code has, and the files it is calculated from.
const localFingerprint = () => {
  const result = run('npx expo-updates runtimeversion:resolve --platform android', { capture: true });
  try {
    return jsonFrom(result.json, '{');
  } catch {
    return undefined;
  }
};

const localChanges = run('git status --porcelain --untracked-files=no', { capture: true }).out.trim();
let stashed = false;
if (localChanges) {
  step('Keeping local changes out of the build');
  console.log(localChanges);
  stashed = run('git stash push --message "build-apk: local changes"').status === 0;
  if (!stashed) {
    fail('Could not stash local changes; nothing was built.');
    process.exit(1);
  }
}

// Returns the started build's id and the runtime it should have, or undefined when a check failed.
const build = () => {
  step(`Version vs the newest ${profile} APK`);
  const version = /"version":\s*"([^"]+)"/.exec(readFileSync('app.config.js', 'utf8'))?.[1];
  const builds = run(`npx eas build:list --channel ${profile} --platform android --status finished --limit 1 --json --non-interactive`, { capture: true });
  let apkVersion;
  try {
    apkVersion = jsonFrom(builds.json, '[')[0]?.appVersion;
  } catch {
    return fail('Could not read the newest APK; check `eas whoami` and try again.');
  }
  console.log(`Newest APK ${apkVersion ?? 'none'}, this code ${version}`);
  if (!version) return fail('No "version" found in app.config.js.');
  if (apkVersion && !newer(version, apkVersion)) {
    return fail(`Version ${version} is not newer than the APK's ${apkVersion}. Bump it in its own commit first (a new APK is a minor bump).`);
  }

  step('Type check');
  if (run('npx tsc --noEmit -p .').status !== 0) return fail('Type check failed.');
  step('Tests');
  if (run('yarn -s test').status !== 0) return fail('Tests failed.');
  step('Lint');
  if (run('yarn -s lint --quiet').status !== 0) return fail('Lint found errors.');

  step('JS bundle');
  const bundleDir = mkdtempSync(join(tmpdir(), 'catadoro-bundle-'));
  try {
    const exportCommand = `npx expo export --platform android --output-dir "${bundleDir}"`;
    let exported = run(exportCommand, { capture: true });
    if (exported.status === WindowsCrash) {
      console.log('The bundler crashed (a known Windows problem); trying once more.');
      exported = run(exportCommand, { capture: true });
    }
    if (exported.status !== 0) {
      console.log(exported.out.trim().split('\n').slice(-20).join('\n'));
      return fail('The JS bundle could not be built.');
    }
  } finally {
    rmSync(bundleDir, { recursive: true, force: true });
  }

  const modules = existsSync('modules') ? readdirSync('modules').filter(name => existsSync(join('modules', name, 'android', 'build.gradle'))) : [];
  if (flag('skip-native')) {
    step('Native modules: skipped (--skip-native)');
  } else if (modules.length) {
    step(`Native modules: ${modules.join(', ')}`);
    // The generated android/ folder is ignored by git and EAS; it is only made here to compile against.
    if (!existsSync(join('android', 'settings.gradle')) && run('npx expo prebuild --platform android --no-install').status !== 0) {
      return fail('expo prebuild failed.');
    }
    // Full path: the shell may not look in the current folder for commands.
    const gradle = `"${join(process.cwd(), 'android', process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')}"`;
    const tasks = modules.map(name => `:${name}:compileReleaseKotlin`).join(' ');
    const compiled = run(`${gradle} ${tasks} --quiet`, { cwd: 'android' });
    for (const name of modules) rmSync(join('modules', name, 'android', 'build'), { recursive: true, force: true });
    if (compiled.status !== 0) return fail('A native module does not compile.');
  }

  step('Upload check: everything the runtime comes from goes to EAS');
  const fingerprint = localFingerprint();
  if (!fingerprint?.runtimeVersion) return fail('Could not calculate the runtime of this code.');
  // Packages come from the lockfile on EAS; generated native folders (no hash) are made there too.
  const sources = fingerprint.fingerprintSources
    .filter(source => source.filePath && source.hash && !source.filePath.startsWith('node_modules/'))
    .map(source => source.filePath);
  // EAS leaves out what .easignore matches (or .gitignore when there is no .easignore), in gitignore syntax.
  // `eas build:inspect` can't show this: its archive copy skips the ignore rules. git applies them exactly.
  const ignoreFile = existsSync('.easignore') ? '.easignore' : '.gitignore';
  const ignored = run(`git ls-files -c -o -i --exclude-from=${ignoreFile} -- ${sources.map(path => `"${path}"`).join(' ')}`, { capture: true });
  console.log(`${sources.length} sources checked against ${ignoreFile}, runtime ${fingerprint.runtimeVersion.slice(0, 7)}`);
  if (ignored.status !== 0) return fail('Could not check the ignore rules.');
  const missing = ignored.out.trim().split('\n').filter(Boolean);
  if (missing.length) {
    missing.forEach(path => console.log(`  left out: ${path}`));
    return fail(`EAS would not get these files, so its runtime would differ from this one. Check ${ignoreFile} (root folders need a leading slash, e.g. /android/).`);
  }

  if (flag('dry-run')) {
    console.log('\n✔ Dry run: all checks passed, no build started.');
    return;
  }

  step(`Starting the ${profile} build`);
  const started = run(`npx eas build --platform android --profile ${profile} --non-interactive --no-wait --json`, { capture: true });
  let id;
  try {
    id = jsonFrom(started.json, '[')[0]?.id;
  } catch {
    id = /builds\/([0-9a-f-]{36})/.exec(started.out)?.[1];
  }
  if (started.status !== 0 || !id) {
    console.log(started.out.trim().split('\n').slice(-20).join('\n'));
    return fail('The build did not start.');
  }
  console.log(`\n✔ Build started: https://expo.dev/accounts/mjamry/projects/Catadoro/builds/${id}`);
  console.log(`  Expected runtime ${fingerprint.runtimeVersion}`);
  return { id, runtime: fingerprint.runtimeVersion };
};

let started;
try {
  started = build();
} finally {
  if (stashed) {
    step('Putting local changes back');
    if (run('git stash pop').status !== 0) fail('Could not put the local changes back: run `git stash pop` yourself.');
  }
}

if (started && flag('wait')) {
  step(`Waiting for the build (up to ${WaitMinutes} minutes)`);
  let done;
  for (let minute = 0; minute < WaitMinutes && !done; minute++) {
    if (minute) sleep(60_000);
    const view = spawnSync(`npx eas build:view ${started.id} --json`, { shell: true, env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    try {
      const status = jsonFrom(view.stdout ?? '', '{');
      if (['FINISHED', 'ERRORED', 'CANCELED'].includes(status.status)) done = status;
      else process.stdout.write(`${status.status.toLowerCase()} `);
    } catch {
      // a network hiccup: ask again next minute
    }
  }
  if (!done) {
    fail(`Still not finished after ${WaitMinutes} minutes; check the build page.`);
  } else if (done.status !== 'FINISHED') {
    fail(`Build ${done.status.toLowerCase()}: ${done.error?.message ?? 'see the build page'}`);
  } else if (done.runtime?.version !== started.runtime) {
    fail(`APK runtime ${done.runtime?.version} differs from ${started.runtime}: OTA updates published from here would not reach it.`);
  } else {
    console.log(`\n✔ APK ${done.appVersion} ready, runtime ${started.runtime.slice(0, 7)}: ${done.artifacts?.buildUrl}`);
    console.log('  Add it to the Versions table in docs/redesign/plan.html.');
  }
}
