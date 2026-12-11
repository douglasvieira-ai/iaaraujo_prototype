import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';

export interface AuthUser {
  matricula: string;
  name: string;
  email: string;
  initials: string;
  /** IDs de presets que o usuário NÃO pode ver. */
  hiddenPresetIds: string[];
}

export type LoginResult = { ok: true } | { ok: false; message: string };

/**
 * Usuários simulados (mock) do SSO da rede corporativa, por matrícula.
 * TODO: substituir por retorno do SSO (token/claims) e permissões vindas do backend.
 */
const MOCK_SSO_USERS: Record<string, AuthUser> = {
  '01085344': {
    matricula: '01085344',
    name: 'Douglas Augusto',
    email: 'douglas.augusto@araujo.com.br',
    initials: 'DA',
    hiddenPresetIds: ['preset-financeiro', 'preset-marketing']
  },
  '00712663': {
    matricula: '00712663',
    name: 'Augusto Vivas',
    email: 'augusto.vivas@araujo.com.br',
    initials: 'AV',
    hiddenPresetIds: []
  }
};

const STORAGE_KEY = 'hub-auth-user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  readonly user = signal<AuthUser | null>(this.restore());

  /** Aceita apenas dígitos, de 4 a 12 caracteres. */
  isValidMatricula(value: string): boolean {
    return /^\d{4,12}$/.test(value);
  }

  isAuthenticated(): boolean {
    return this.user() !== null;
  }

  /** Cenário A: SSO simplificado na rede corporativa (matrícula). */
  loginSso(matricula: string): LoginResult {
    const user = MOCK_SSO_USERS[matricula];
    if (!user) return { ok: false, message: 'Matrícula não encontrada.' };
    this.setUser(user);
    return { ok: true };
  }

  /** Cenário B: e-mail corporativo + senha, validados no backend. */
  loginExternal(email: string, password: string): Observable<LoginResult> {
    return this.http
      .post<Omit<AuthUser, 'matricula'> & { matricula?: string }>('/api/auth/external', { email, password })
      .pipe(
        map((u): LoginResult => {
          this.setUser({ ...u, matricula: u.matricula ?? '' });
          return { ok: true };
        }),
        catchError(err =>
          of<LoginResult>({
            ok: false,
            message:
              err?.status === 401
                ? 'Credenciais inválidas. Verifique e-mail e senha.'
                : 'Não foi possível autenticar agora. Tente novamente.'
          })
        )
      );
  }

  /**
   * Cenário C: colaboradores de loja (filial, matrícula e PIN).
   * TODO: integrar com o serviço de autenticação de loja (credenciais de teste ainda não definidas).
   */
  loginLoja(_filial: string, _matricula: string, _pin: string): LoginResult {
    return { ok: false, message: 'O login de colaboradores de loja ainda não está disponível neste ambiente.' };
  }

  logout(): void {
    this.user.set(null);
    sessionStorage.removeItem(STORAGE_KEY);
  }

  private setUser(user: AuthUser): void {
    this.user.set(user);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  }

  private restore(): AuthUser | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }
}
