import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'criar-agente',
    canActivate: [authGuard],
    loadComponent: () => import('./features/criar-agente/criar-agente.component').then(m => m.CriarAgenteComponent)
  },
  {
    path: 'criar-especialista',
    canActivate: [authGuard],
    loadComponent: () => import('./features/criar-especialista/criar-especialista.component').then(m => m.CriarEspecialistaComponent)
  },
  {
    path: 'chat/:agentId',
    canActivate: [authGuard],
    loadComponent: () => import('./features/chat/chat.component').then(m => m.ChatComponent)
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
