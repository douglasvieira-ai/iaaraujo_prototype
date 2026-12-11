'use strict';

// Sobe a API de detecção de rede e o "ng serve" juntos (npm start / Run and Debug).
// - Se a porta já estiver em uso, reaproveita o servidor existente em vez de travar.
// - A saída do ng é encaminhada sem cores e sem prompts interativos, para o
//   problemMatcher do VS Code/Kiro detectar quando o servidor ficou pronto.
const { spawn } = require('node:child_process');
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

const stripAnsi = s => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');

(async () => {
  const children = [];
  const shutdown = () => children.forEach(c => c.kill());
  process.on('SIGINT', () => { shutdown(); process.exit(0); });
  process.on('SIGTERM', () => { shutdown(); process.exit(0); });

  if (await isPortInUse(API_PORT)) {
    console.log(`[dev] API já em execução na porta ${API_PORT}; reaproveitando.`);
  } else {
    children.push(spawn(process.execPath, ['--env-file-if-exists=.env', 'server/index.js'], { stdio: 'inherit' }));
  }

  if (await isPortInUse(WEB_PORT)) {
    // Mensagem casa com o endsPattern da tarefa: o debug abre no servidor existente.
    console.log(`[dev] Port ${WEB_PORT} is already in use. Local: http://localhost:${WEB_PORT}/ (servidor existente)`);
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
