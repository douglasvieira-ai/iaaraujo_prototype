'use strict';

const dns = require('node:dns').promises;
const dnsCore = require('node:dns');
const os = require('node:os');
const net = require('node:net');

const CORP_DNS_SUFFIX = 'araujo.corp';
const DNS_TIMEOUT_MS = 2000;

/** Faixas/IPs corporativos (CIDR ou IP exato), separados por vírgula. */
function corpRanges() {
  return (process.env.CORP_IP_RANGES || '172.17.250.41')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

/** Proxies cujo X-Forwarded-For é confiável (padrão: apenas loopback). */
function trustedProxies() {
  return (process.env.TRUSTED_PROXIES || '127.0.0.1,::1')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

/** Remove o prefixo IPv4-mapped (::ffff:a.b.c.d). */
function normalizeIp(ip) {
  if (!ip) return '';
  return ip.startsWith('::ffff:') ? ip.slice(7) : ip;
}

function ipv4ToInt(ip) {
  return ip.split('.').reduce((acc, o) => ((acc << 8) + Number(o)) >>> 0, 0);
}

function inRange(ip, range) {
  if (net.isIPv4(ip) === false) return false;
  const [base, bits] = range.split('/');
  if (!net.isIPv4(base)) return false;
  if (bits === undefined) return ip === base;
  const n = Number(bits);
  if (!Number.isInteger(n) || n < 0 || n > 32) return false;
  const mask = n === 0 ? 0 : (~0 << (32 - n)) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

/**
 * IP do cliente. X-Forwarded-For só é considerado quando a conexão vem de um
 * proxy confiável; caso contrário o header seria falsificável.
 */
function getClientIp(req) {
  const remote = normalizeIp(req.socket.remoteAddress);
  const xff = req.headers['x-forwarded-for'];
  if (xff && trustedProxies().includes(remote)) {
    const first = String(xff).split(',')[0].trim();
    if (first) return normalizeIp(first);
  }
  return remote;
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
  ]);
}

/** Lookup reverso; devolve o sufixo DNS (hostname sem o primeiro rótulo) ou ''. */
async function reverseDnsSuffix(ip) {
  try {
    const hostnames = await withTimeout(dns.reverse(ip), DNS_TIMEOUT_MS);
    const suffixes = hostnames.map(h => h.toLowerCase().replace(/\.$/, '')).map(h => h.split('.').slice(1).join('.'));
    return suffixes.find(s => s === CORP_DNS_SUFFIX || s.endsWith('.' + CORP_DNS_SUFFIX)) || suffixes[0] || '';
  } catch {
    return '';
  }
}

/** Resposta simulada via MOCK_NETWORK_MODE=corp|external (ignorada em produção). */
function mockResult() {
  if (process.env.NODE_ENV === 'production') return null;
  const mode = (process.env.MOCK_NETWORK_MODE || '').toLowerCase();
  if (mode === 'corp') return { isWifiCorp: true, ipv4: '172.17.250.41', dnsSuffix: CORP_DNS_SUFFIX };
  if (mode === 'external') return { isWifiCorp: false, ipv4: '172.20.10.2', dnsSuffix: '' };
  return null;
}

/** @returns {Promise<{isWifiCorp: boolean, ipv4: string, dnsSuffix: string}>} */
async function detectNetwork(req) {
  const mock = mockResult();
  if (mock) return mock;

  const ip = getClientIp(req);
  const ipv4 = net.isIPv4(ip) ? ip : '';
  const dnsSuffix = ip ? await reverseDnsSuffix(ip) : '';

  const dnsMatch = dnsSuffix === CORP_DNS_SUFFIX || dnsSuffix.endsWith('.' + CORP_DNS_SUFFIX);
  const ipMatch = ipv4 !== '' && corpRanges().some(r => inRange(ipv4, r));

  return { isWifiCorp: dnsMatch || ipMatch, ipv4, dnsSuffix };
}

/** Servidores DNS corporativos (IPv4, separados por vírgula). */
function corpDnsServers() {
  return (process.env.CORP_DNS_SERVERS || '172.16.201.12')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

/** IPv4 ativo da máquina: ignora loopback, link-local (169.254.x.x) e prefere o IP corporativo. */
function pickLocalIpv4() {
  const candidates = Object.values(os.networkInterfaces())
    .flat()
    .filter(i => i && i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.'))
    .map(i => i.address);
  return candidates.find(ip => corpRanges().some(r => inRange(ip, r))) || candidates[0] || '';
}

/**
 * Contexto de rede da máquina onde o backend roda (os.networkInterfaces + dns.getServers).
 * Só representa o computador do usuário quando a API é executada localmente nele.
 * @returns {{ipv4: string, dnsServer: string, isWifiCorp: boolean}}
 */
function localNetworkContext() {
  const mock = mockResult();
  if (mock) {
    return mock.isWifiCorp
      ? { ipv4: mock.ipv4, dnsServer: corpDnsServers()[0] || '', isWifiCorp: true }
      : { ipv4: mock.ipv4, dnsServer: '172.20.10.1', isWifiCorp: false };
  }
  const ipv4 = pickLocalIpv4();
  const dnsServer = dnsCore.getServers().find(s => net.isIPv4(s)) || '';
  // Rede corporativa somente quando IPv4 E servidor DNS coincidem com os corporativos.
  const isWifiCorp =
    ipv4 !== '' && corpRanges().some(r => inRange(ipv4, r)) &&
    dnsServer !== '' && corpDnsServers().includes(dnsServer);
  return { ipv4, dnsServer, isWifiCorp };
}

module.exports = { localNetworkContext, detectNetwork, getClientIp, inRange, normalizeIp };
