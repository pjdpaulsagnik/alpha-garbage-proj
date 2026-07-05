const { execSync } = require('child_process');

const PORTS = [8081, 19000, 19001];

function getConnectedDevices() {
  try {
    const output = execSync('adb devices', { encoding: 'utf8' });
    return output
      .split('\n')
      .slice(1)
      .filter((line) => line.trim().endsWith('\tdevice'))
      .map((line) => line.split('\t')[0]);
  } catch {
    return [];
  }
}

function reversePorts() {
  for (const port of PORTS) {
    execSync(`adb reverse tcp:${port} tcp:${port}`, { stdio: 'ignore' });
  }
}

const devices = getConnectedDevices();

if (devices.length === 0) {
  console.warn(
    '[prepare-android] No USB device found. Connect phone (USB debugging on) or use same Wi-Fi.',
  );
  process.exit(0);
}

console.log(`[prepare-android] Device: ${devices[0]}`);
reversePorts();
console.log('[prepare-android] Port forwarding ready (8081, 19000, 19001).');
