import type { AuthUser } from '../services/auth.service';

/**
 * Usuários da versão de DEMONSTRAÇÃO (GitHub Pages), espelhando server/homolog-users.js.
 * Ficam visíveis no código do site publicado: use apenas dados de teste.
 */
export const DEMO_PASSWORD = '1234';

export const DEMO_USERS: AuthUser[] = [
  {
    matricula: '01085344',
    name: 'Douglas Augusto',
    email: 'douglas.augusto@araujo.com.br',
    initials: 'DA',
    hiddenPresetIds: ['preset-financeiro', 'preset-marketing']
  },
  { matricula: '00712663', name: 'Augusto Vivas', email: 'augusto.vivas@araujo.com.br', initials: 'AV', hiddenPresetIds: [] },
  { matricula: '1073036', name: 'Raphael Alencar', email: 'raphael.alencar@araujo.com.br', initials: 'RA', hiddenPresetIds: [] }
];
