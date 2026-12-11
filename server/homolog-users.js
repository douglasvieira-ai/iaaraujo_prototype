'use strict';

const crypto = require('node:crypto');

/**
 * Usuários do ambiente de HOMOLOGAÇÃO para login externo (e-mail + senha).
 * Remover/substituir pela integração real antes de ir para produção.
 */
const HOMOLOG_USERS = [
  {
    email: 'douglas.vieira@araujo.com.br',
    password: '1234',
    profile: { matricula: '', name: 'Douglas Vieira', initials: 'DV', hiddenPresetIds: [] }
  },
  {
    email: 'raphael.alencar@araujo.com.br',
    password: '1234',
    profile: { matricula: '1073036', name: 'Raphael Alencar', initials: 'RA', hiddenPresetIds: [] }
  }
];

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/** Retorna o perfil do usuário ou null se as credenciais forem inválidas. */
function authenticateExternal(email, password) {
  const normalized = String(email || '').trim().toLowerCase();
  const user = HOMOLOG_USERS.find(u => u.email === normalized);
  // Compara a senha mesmo sem usuário, para manter o tempo de resposta similar.
  const passwordOk = safeEqual(password || '', user ? user.password : '');
  if (!user || !passwordOk) return null;
  return { ...user.profile, email: user.email };
}

module.exports = { authenticateExternal };
