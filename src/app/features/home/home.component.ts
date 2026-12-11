import { Component, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { AGENT_PRESETS } from '../../core/data/agents.data';
import { AgentPreset } from '../../core/models/agent.model';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ChatComponent } from '../chat/chat.component';
import { chatEnter, fadeInUp } from '../../shared/animations/animations';

interface Shortcut {
  area: string;
  label: string;
  presetId: string;
}

/** Agente padrão: roteia automaticamente para o especialista adequado. */
const CORE_AGENT: AgentPreset = {
  id: 'agente-core',
  name: 'Agente Core (Automático)',
  description: 'Direciono sua dúvida automaticamente para o especialista certo.',
  icon: 'sparkles',
  color: '#37C97F',
  agents: AGENT_PRESETS.flatMap(p => p.agents)
};

const SHORTCUTS: Shortcut[] = [
  { area: 'RH', label: 'Solicitar férias', presetId: 'preset-rh' },
  { area: 'Financeiro', label: 'Nota fiscal', presetId: 'preset-financeiro' },
  { area: 'TI', label: 'Abrir chamado', presetId: 'preset-ti' }
];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, ChatComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  animations: [chatEnter, fadeInUp]
})
export class HomeComponent {
  private auth = inject(AuthService);
  private hidden = this.auth.user()?.hiddenPresetIds ?? [];

  /** Agentes que o usuário pode escolher (Core + presets liberados). */
  agents: AgentPreset[] = [CORE_AGENT, ...AGENT_PRESETS.filter(p => !this.hidden.includes(p.id))];

  /** Atalhos visíveis, respeitando as permissões do usuário. */
  shortcuts = SHORTCUTS.filter(s => !this.hidden.includes(s.presetId));

  firstName = (this.auth.user()?.name ?? '').split(' ')[0];

  selectedAgent: AgentPreset = CORE_AGENT;
  menuOpen = false;
  message = '';

  /** Conversa ativa (null = tela de boas-vindas). */
  chatAgent: AgentPreset | null = null;
  chatFirstMessage = '';
  /** Muda a cada conversa para recriar o chat do zero. */
  chatKey = 0;

  /** Fundo do ícone no seletor de agentes (o Agente Core usa um fundo próprio). */
  iconBg(agent: AgentPreset): string {
    return agent.id === CORE_AGENT.id ? '#007AFF' : agent.color;
  }

  toggleMenu(event: Event): void {
    event.stopPropagation();
    this.menuOpen = !this.menuOpen;
  }

  @HostListener('document:click')
  closeMenu(): void {
    this.menuOpen = false;
  }

  chooseAgent(agent: AgentPreset): void {
    this.selectedAgent = agent;
    this.menuOpen = false;
    if (this.chatAgent) this.startChat(agent, '');
  }

  useShortcut(s: Shortcut): void {
    const preset = this.agents.find(a => a.id === s.presetId) ?? this.selectedAgent;
    this.selectedAgent = preset;
    this.startChat(preset, `${s.label}`);
  }

  send(): void {
    const text = this.message.trim();
    if (!text) return;
    this.message = '';
    this.startChat(this.selectedAgent, text);
  }

  handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  newConversation(): void {
    this.chatAgent = null;
    this.chatFirstMessage = '';
    this.message = '';
  }

  private startChat(agent: AgentPreset, firstMessage: string): void {
    this.chatAgent = agent;
    this.chatFirstMessage = firstMessage;
    this.chatKey++;
  }
}
