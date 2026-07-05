const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const androidDir = path.join(root, 'android');
const isWin = process.platform === 'win32';
const gradlew = isWin ? 'gradlew.bat' : './gradlew';

const env = {
  ...process.env,
  NODE_ENV: 'production',
};

function run(command, cwd = root) {
  execSync(command, {
    cwd,
    stdio: 'inherit',
    shell: isWin,
    env,
  });
}

function outputPath(kind) {
  if (kind === 'aab') {
    return path.join(androidDir, 'app/build/outputs/bundle/release/app-release.aab');
  }
  return path.join(androidDir, 'app/build/outputs/apk/release/app-release.apk');
}

const buildKind = process.env.BUILD_AAB === '1' || process.argv.includes('--aab') ? 'aab' : 'apk';
const gradleTask = buildKind === 'aab' ? 'bundleRelease' : 'assembleRelease';

console.log(`[android:release] target=${buildKind}`);

if (process.env.SKIP_PREBUILD !== '1' && !process.argv.includes('--fast')) {
  console.log('[android:release] expo prebuild...');
  run('npx expo prebuild --platform android --no-install');
} else {
  console.log('[android:release] SKIP_PREBUILD=1 — reusing android/');
}

if (!fs.existsSync(path.join(androidDir, gradlew))) {
  console.error('[android:release] android/ gradlew missing — run without SKIP_PREBUILD=1');
  process.exit(1);
}

console.log(`[android:release] ${gradleTask} (no gradlew clean — avoids RN codegen/CMake failure on Windows)`);
run(`${gradlew} ${gradleTask}`, androidDir);

const artifact = outputPath(buildKind);
if (!fs.existsSync(artifact)) {
  console.error(`[android:release] expected artifact missing: ${artifact}`);
  process.exit(1);
}

const sizeMb = (fs.statSync(artifact).size / (1024 * 1024)).toFixed(2);
console.log(`\n[android:release] OK ${artifact} (${sizeMb} MB)`);
