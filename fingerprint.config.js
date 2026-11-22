// Runtime fingerprint (#105): keep the defaults, and ignore package.json scripts too.
// Changing a script (e.g. the list of test files) must not cut installed APKs off from OTA updates.
const { SourceSkips, DEFAULT_SOURCE_SKIPS } = require('expo/fingerprint');

/** @type {import('expo/fingerprint').Config} */
module.exports = {
  sourceSkips: DEFAULT_SOURCE_SKIPS | SourceSkips.PackageJsonScriptsAll,
};
