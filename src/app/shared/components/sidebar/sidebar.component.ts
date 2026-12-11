import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '../icon/icon.component';
import { LayoutService } from '../../../core/services/layout.service';
import { AuthService } from '../../../core/services/auth.service';

interface Tab {
  label: string;
  route: string;
}

interface SidebarItem {
  id: string;
  agentId: string;
  /** Preset ao qual o item pertence (para respeitar as permissões do usuário). */
  presetId?: string;
  tag?: string;
  tagColor?: string;
}

const TAG_COLORS = {
  setor: '#5B9BE8',
  especialista: '#2ED3A0',
  rh: '#5B9BE8',
  financeiro: '#F6C344'
};

const FAVORITES: (SidebarItem & { name: string })[] = [
  { id: 'fav-rh', name: 'Agente RH', agentId: 'preset-rh', presetId: 'preset-rh', tag: 'Meu setor', tagColor: TAG_COLORS.setor },
  { id: 'fav-job-offer', name: 'Construtor Job Offer', agentId: 'construtor-job-offer', tag: 'Especialista', tagColor: TAG_COLORS.especialista },
  { id: 'fav-ti', name: 'TI - Service', agentId: 'ti-araujo-service', presetId: 'preset-ti' }
];

const RECENTS: (SidebarItem & { title: string; tag: string })[] = [
  { id: 'rec-ferias', title: 'Férias 2026', agentId: 'preset-rh', presetId: 'preset-rh', tag: 'RH', tagColor: TAG_COLORS.rh },
  { id: 'rec-cargo', title: 'Mudança de cargo', agentId: 'preset-rh', presetId: 'preset-rh', tag: 'RH', tagColor: TAG_COLORS.rh },
  { id: 'rec-orcamento', title: 'Orçamento Q3', agentId: 'preset-financeiro', presetId: 'preset-financeiro', tag: 'Financeiro', tagColor: TAG_COLORS.financeiro }
];

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  layout = inject(LayoutService);
  private auth = inject(AuthService);

  /** Usuário logado (rodapé). */
  user = this.auth.user;

  tabs: Tab[] = [
    { label: 'Home', route: '/home' },
    { label: 'Meus Agentes', route: '/criar-agente' }
  ];

  private hidden = computed(() => this.auth.user()?.hiddenPresetIds ?? []);

  /** Itens que o usuário pode ver (esconde os de presets bloqueados). */
  private allowed = <T extends SidebarItem>(items: T[]) =>
    items.filter(i => !i.presetId || !this.hidden().includes(i.presetId));

  get favorites() {
    return this.allowed(FAVORITES);
  }

  get recents() {
    return this.allowed(RECENTS);
  }
}
