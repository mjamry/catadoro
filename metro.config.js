// Sentry adds debug IDs to the bundle so crash reports from builds and OTA updates map back to the source (#106).
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
