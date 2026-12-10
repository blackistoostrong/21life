const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const path = require('node:path');
config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname, '../packages/features/live-game-telemetry')];
config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname, '../packages/domain'), path.resolve(__dirname, '../packages/data'), path.resolve(__dirname, '../packages/features/table-presets'), path.resolve(__dirname, '../packages/features/arena-recap'), path.resolve(__dirname, '../packages/features/playgroup-guide'), path.resolve(__dirname, '../packages/features/brand-icons')];

// On Windows, jest-worker child processes open a CMD window per node.exe.
// Single worker + worker threads avoids the console spam.
if (process.platform === 'win32') {
  config.maxWorkers = 1;
  config.transformer = {
    ...config.transformer,
    unstable_workerThreads: true,
  };
  config.watcher = {
    ...config.watcher,
    unstable_workerThreads: true,
  };
}

module.exports = config;
