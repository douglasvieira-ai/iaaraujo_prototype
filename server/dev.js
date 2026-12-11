'use strict';

// Sobe a API de detecção de rede e o "ng serve" juntos (npm start / Run and Debug).
// - A API roda com "node --watch": reinicia sozinha quando um arquivo de server/ muda.
// - Se uma API antiga deste projeto estiver ocupando a porta, ela é encerrada e
//   substituída, para nunca rodar código desatualizado.
// - Se o ng serve já estiver rodando, reaproveita (ele recarrega sozinho).
const { spawn, execSync } = require('node:child_process');
const net = require('node:net');

const WEB_PORT = 4200;
const API_PORT = Number(process.env.API_PORT || 3000);

function isPortInUse(port) {
  return new Promise(resolve => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => resolve(false));
  });
}

/** PID do processo escutando na porta (Windows). */
function pidOnPort(port) {
  try {
    const lines = execSync('netstat -ano -p tcp', { encoding: 'utf8' }).split(/\r?\n/);
    const line = lines.find(l => /LISTENING/.test(l) && new RegExp(`:${port}\\s`).test(l));
    return line ? line.trim().split(/\s+/).pop() : null;
  } catch {
    return null;
  }
}

function commandLineOf(pid) {
  try {
    return execSync(
      `powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}').CommandLine"`,
      { encoding: 'utf8' }
    ).trim();
  } catch {
    return '';
  }
}

/** Encerra uma API antiga deste projeto na porta; não mexe em processos de terceiros. */
async function freeApiPort() {
  if (!(await isPortInUse(API_PORT))) return true;
  const pid = pidOnPort(API_PORT);
  const cmd = pid ? commandLineOf(pid) : '';
  if (!/server[\\/]index\.js/.test(cmd)) {
    console.warn(`[dev] Porta ${API_PORT} ocupada por outro programa (PID ${pid ?? '?'}). Libere a porta ou defina API_PORT.`);
    return false;
  }
  console.log(`[dev] Encerrando API antiga (PID ${pid}) para carregar o código atual.`);
  try { execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' }); } catch {}
  await new Promise(r => setTimeout(r, 500));
  return !(await isPortInUse(API_PORT));
}

const stripAnsi = s => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');

(async () => {
  const children = [];
  const shutdown = () => children.forEach(c => c.kill());
  process.on('SIGINT', () => { shutdown(); process.exit(0); });
  process.on('SIGTERM', () => { shutdown(); process.exit(0); });

  if (await freeApiPort()) {
    children.push(spawn(process.execPath, ['--watch', '--env-file-if-exists=.env', 'server/index.js'], { stdio: 'inherit' }));
  }

  if (await isPortInUse(WEB_PORT)) {
    // Mensagem casa com o endsPattern da tarefa: o debug abre no servidor existente.
    console.log(`[dev] Port ${WEB_PORT} is already in use. Local: http://localhost:${WEB_PORT}/ (servidor existente)`);
    // Mantém o processo vivo enquanto a API roda, para ela não ficar órfã.
    return;
  }

  const web = spawn('npx.cmd ng serve', {
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' }
  });
  children.push(web);
  web.stdout.on('data', d => process.stdout.write(stripAnsi(d.toString())));
  web.stderr.on('data', d => process.stderr.write(stripAnsi(d.toString())));
  web.on('exit', code => {
    shutdown();
    process.exit(code ?? 0);
  });
})();
