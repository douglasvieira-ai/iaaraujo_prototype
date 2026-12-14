import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface NetworkInfo {
  isWifiCorp: boolean;
  ipv4: string;
  dnsServer: string;
}

/** Resultado seguro quando a detecção falha: trata como rede externa. */
const EXTERNAL_FALLBACK: NetworkInfo = { isWifiCorp: false, ipv4: '', dnsServer: '' };

@Injectable({ providedIn: 'root' })
export class NetworkService {
  private http = inject(HttpClient);

  /** Lê IPv4 e servidor DNS reais da máquina via backend local (GET /api/network-context). */
  detect(): Observable<NetworkInfo> {
    // GitHub Pages não tem API: trata como rede externa.
    if (environment.staticDemo) return of(EXTERNAL_FALLBACK);
    return this.http.get<NetworkInfo>('/api/network-context').pipe(
      timeout(5000),
      catchError(() => of(EXTERNAL_FALLBACK))
    );
  }
}
