import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { CommonModule } from '@angular/common';
import { AGENT_PRESETS } from '../../core/data/agents.data';
import { AgentPreset } from '../../core/models/agent.model';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ChatComponent } from '../chat/chat.component';
import { slidePanel, chatEnter, fadeInUp, listStagger } from '../../shared/animations/animations';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, IconComponent, ChatComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  animations: [slidePanel, chatEnter, fadeInUp, listStagger]
})
export class HomeComponent {
  private auth = inject(AuthService);

  /** Presets liberados para o usuário logado. */
  presets = AGENT_PRESETS.filter(
    p => !this.auth.user()?.hiddenPresetIds.includes(p.id)
  );

  /** Agente atualmente aberto no chat (null = nenhum). */
  selectedAgent: AgentPreset | null = null;

  /** Controla a visibilidade do painel de presets. */
  presetsVisible = true;

  /** Usuário logado (nome, e-mail e iniciais exibidos no cabeçalho). */
  user = this.auth.user() ?? { name: '', email: '', initials: '' };

  selectPreset(preset: AgentPreset): void {
    // Abre o preset no chat ao lado, sem fechar o painel de presets.
    this.selectedAgent = preset;
  }

  isActive(preset: AgentPreset): boolean {
    return this.selectedAgent?.id === preset.id;
  }

  togglePresets(): void {
    this.presetsVisible = !this.presetsVisible;
  }
}
