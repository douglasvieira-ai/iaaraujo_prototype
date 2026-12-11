'use strict';

const http = require('node:http');
const { detectNetwork, localNetworkContext } = require('./network-detect');
const { authenticateExternal } = require('./homolog-users');

const PORT = Number(process.env.API_PORT || 3000);
const MAX_BODY = 10 * 1024;

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const path = (req.url || '').split('?')[0];
  try {
    if (req.method === 'GET' && path === '/api/network-info') {
      return send(res, 200, await detectNetwork(req));
    }

    if (req.method === 'GET' && path === '/api/network-context') {
      return send(res, 200, localNetworkContext());
    }

    if (req.method === 'POST' && path === '/api/auth/external') {
      const { matricula, password } = await readJson(req);
      const user = authenticateExternal(matricula, password);
      if (!user) return send(res, 401, { message: 'Credenciais inválidas. Verifique matrícula e senha.' });
      return send(res, 200, user);
    }

    return send(res, 404, { message: 'Não encontrado.' });
  } catch {
    return send(res, 400, { message: 'Requisição inválida.' });
  }
});

server.listen(PORT, () => {
  const mode = process.env.MOCK_NETWORK_MODE;
  console.log(`[api] http://localhost:${PORT}` + (mode ? ` (MOCK_NETWORK_MODE=${mode})` : ''));
});
