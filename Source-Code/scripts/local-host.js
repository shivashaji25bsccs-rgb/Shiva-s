const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const backendDir = path.join(root, 'backend');
const frontendDir = path.join(root, 'frontend');
const apiPort = process.env.PORT || 5000;
const webPort = process.env.WEB_PORT || 5173;

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const children = [];

function start(name, command, args, cwd) {
  const child = spawn(command, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, PORT: String(apiPort) },
    shell: process.platform === 'win32' && command === npmCmd,
  });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[PawCover] ${name} exited with code ${code}`);
    }
  });
  children.push(child);
  return child;
}

console.log('');
console.log('  PawCover — Smart Pet Insurance Guide (Local Host)');
console.log('  --------------------------------------------------');
console.log(`  Frontend (dev):   http://localhost:${webPort}`);
console.log(`  Backend + API:    http://localhost:${apiPort}`);
console.log(`  Built app:        http://localhost:${apiPort}  (after npm run build)`);
console.log('  Press Ctrl+C to stop both servers.');
console.log('');

start('backend', process.execPath, ['server.js'], backendDir);
start('frontend', npmCmd, ['run', 'dev', '--', '--host', 'localhost', '--port', String(webPort)], frontendDir);

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
