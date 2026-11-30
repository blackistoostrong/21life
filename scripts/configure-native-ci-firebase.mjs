import { appendFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isAbsolute, resolve } from 'node:path';
import { nativeCiFirebaseConfiguration } from './native-ci-config.mjs';

const fixture = nativeCiFirebaseConfiguration(process.env);
if (!process.env.RUNNER_TEMP || !isAbsolute(process.env.RUNNER_TEMP)) throw Error('Isolated runner temp directory required');
const requireExpo = createRequire(resolve('expo/package.json'));
if (process.argv[2] === '--disable-cloud-init') {
  const { AndroidConfig } = requireExpo('expo/config-plugins');
  const path = resolve('expo/android/app/src/main/AndroidManifest.xml');
  const manifest = await AndroidConfig.Manifest.readAndroidManifestAsync(path);
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, 'firebase_messaging_auto_init_enabled', 'false');
  AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, 'firebase_analytics_collection_enabled', 'false');
  await AndroidConfig.Manifest.writeAndroidManifestAsync(path, manifest);
  console.log('Firebase cloud auto-init disabled in the generated CI manifest only.');
} else {
  if (process.argv.length !== 2 || !process.env.GITHUB_ENV) throw Error('Use the isolated CI workflow');
  const path = resolve(process.env.RUNNER_TEMP, 'native-ci-firebase.json');
  writeFileSync(path, JSON.stringify(fixture), { flag: 'wx', mode: 0o600 });
  const { validatePushConfiguration } = requireExpo('./plugins/with-push-configuration.js');
  validatePushConfiguration(path, 'com.phyrexianarena.app.dev');
  appendFileSync(process.env.GITHUB_ENV, `GOOGLE_SERVICES_FILE_DEV=${path}\n`);
  console.log('Synthetic Firebase client configured for the isolated CI package; no cloud credentials.');
}
