import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { AuthService, LoginResult } from '../../core/services/auth.service';
import { NetworkInfo, NetworkService } from '../../core/services/network.service';
import { fadeInUp } from '../../shared/animations/animations';

type Vertente = 'admin' | 'loja';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  animations: [fadeInUp]
})
export class LoginComponent implements OnInit {
  private auth = inject(AuthService);
  private network = inject(NetworkService);
  private router = inject(Router);

  vertente: Vertente = 'admin';

  /** null enquanto a rede está sendo detectada. */
  networkInfo: NetworkInfo | null = null;

  // Campos
  matricula = '';
  email = '';
  password = '';
  filial = '';
  lojaMatricula = '';
  pin = '';

  touched = false;
  submitting = false;
  serverError = '';

  ngOnInit(): void {
    this.network.detect().subscribe(info => (this.networkInfo = info));
  }

  get detecting(): boolean {
    return this.vertente === 'admin' && this.networkInfo === null;
  }

  get isCorp(): boolean {
    return this.networkInfo?.isWifiCorp === true;
  }

  get corpLabel(): string {
    return 'araujo.corp';
  }

  /** Diagnóstico exibido sob o formulário: o que foi detectado na máquina. */
  get networkLabel(): string {
    const n = this.networkInfo;
    if (!n || !n.ipv4) return 'Não foi possível detectar a rede (API local indisponível).';
    return `Rede detectada: IPv4 ${n.ipv4} · DNS ${n.dnsServer || 'não identificado'}`;
  }

  setVertente(v: Vertente): void {
    this.vertente = v;
    this.touched = false;
    this.serverError = '';
  }

  /** Mantém apenas dígitos, limitando o tamanho. */
  digits(value: string, max: number): string {
    return value.replace(/\D/g, '').slice(0, max);
  }

  onMatricula(v: string): void { this.matricula = this.digits(v, 12); this.serverError = ''; }
  onFilial(v: string): void { this.filial = this.digits(v, 6); this.serverError = ''; }
  onLojaMatricula(v: string): void { this.lojaMatricula = this.digits(v, 12); this.serverError = ''; }

  // Validação por campo
  get matriculaError(): string {
    return this.auth.isValidMatricula(this.matricula) ? '' : 'Informe uma matrícula válida (4 a 12 números).';
  }
  get emailError(): string {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim()) ? '' : 'Informe um e-mail corporativo válido.';
  }
  get passwordError(): string {
    return this.password ? '' : 'Informe a senha.';
  }
  get filialError(): string {
    return this.filial ? '' : 'Informe a filial.';
  }
  get lojaMatriculaError(): string {
    return this.auth.isValidMatricula(this.lojaMatricula) ? '' : 'Informe uma matrícula válida (4 a 12 números).';
  }
  get pinError(): string {
    return this.pin ? '' : 'Informe a senha/PIN operacional.';
  }

  show(error: string): string {
    return this.touched ? error : '';
  }

  submit(): void {
    this.touched = true;
    this.serverError = '';
    if (this.submitting || this.detecting) return;

    if (this.vertente === 'loja') {
      if (this.filialError || this.lojaMatriculaError || this.pinError) return;
      this.finish(this.auth.loginLoja(this.filial, this.lojaMatricula, this.pin));
      return;
    }

    if (this.isCorp) {
      if (this.matriculaError) return;
      this.finish(this.auth.loginSso(this.matricula));
      return;
    }

    if (this.emailError || this.passwordError) return;
    this.submitting = true;
    this.auth.loginExternal(this.email.trim(), this.password).subscribe(result => {
      this.submitting = false;
      this.finish(result);
    });
  }

  private finish(result: LoginResult): void {
    if (result.ok) {
      this.router.navigateByUrl('/home');
    } else {
      this.serverError = result.message;
    }
  }
}
