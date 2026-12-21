const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const path = require('node:path');
const sharedFolders = [
  'data',
  'domain',
  'features/arena-recap',
  'features/brand-icons',
  'features/card-vision',
  'features/live-game-telemetry',
  'features/playgroup-guide',
  'features/table-balance',
  'features/table-presets',
];
config.watchFolders = [
  ...(config.watchFolders || []),
  ...sharedFolders.map(folder => path.resolve(__dirname, '../packages', folder)),
];

// Shared hooks use the same React instance as the Expo renderer.
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  if (process.env.APP_VARIANT === 'fdroid' && name === 'expo-image-picker') {
    return { type: 'empty' };
  }
  if (name === 'react') {
    return { type: 'sourceFile', filePath: require.resolve('react', { paths: [__dirname] }) };
  }
  return (resolveRequest ?? context.resolveRequest)(context, name, platform);
};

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
