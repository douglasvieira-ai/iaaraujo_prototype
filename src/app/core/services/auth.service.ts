import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DEMO_PASSWORD, DEMO_USERS } from '../data/demo-users';

export interface AuthUser {
  matricula: string;
  name: string;
  email: string;
  initials: string;
  /** Setor exibido no rodapé da sidebar (opcional). */
  setor?: string;
  /** IDs de presets que o usuário NÃO pode ver. */
  hiddenPresetIds: string[];
}

export type LoginResult = { ok: true } | { ok: false; message: string };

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

  /** Matrícula + senha (dentro ou fora da rede corporativa), validados no backend. */
  login(matricula: string, password: string): Observable<LoginResult> {
    if (environment.staticDemo) return of(this.loginDemo(matricula, password));
    return this.http
      .post<Omit<AuthUser, 'matricula'> & { matricula?: string }>('/api/auth/external', { matricula, password })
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
                ? 'Credenciais inválidas. Verifique matrícula e senha.'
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

  /** Versão do GitHub Pages: valida no navegador, sem API. */
  private loginDemo(matricula: string, password: string): LoginResult {
    const user = DEMO_USERS.find(u => u.matricula === matricula);
    if (!user || password !== DEMO_PASSWORD) {
      return { ok: false, message: 'Credenciais inválidas. Verifique matrícula e senha.' };
    }
    this.setUser(user);
    return { ok: true };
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
