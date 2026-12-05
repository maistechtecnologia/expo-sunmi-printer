// Lets Metro read the library from the parent folder. `experiments.autolinkingModuleResolution`
// in app.json resolves react, react-native and expo to this app's copies, avoiding duplicates.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '..')];

module.exports = config;
