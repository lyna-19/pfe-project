import { Injectable } from '@angular/core';
import { Conversation } from '../../pages/admin-dashboard/admin-dashboard';

@Injectable({ 
  providedIn: 'root' 
})
export class AdminExportService {

  constructor() {}

  // Exporter une conversation complète au format JSON
  exportConversation(conv: Conversation): void {
    const exportData = {
      exportDate: new Date().toISOString(),
      exportedBy: 'Administrator',
      conversation: {
        id: conv.id,
        title: conv.title,
        date: conv.date,
        messages: conv.messages,
        pinned: conv.pinned,
        favorite: conv.favorite
      }
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = `conversation_admin_${conv.title.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  // Exporter au format TXT (plus lisible)
  exportConversationAsTxt(conv: Conversation): void {
    let content = `╔══════════════════════════════════════════════════════════════════╗\n`;
    content += `║                    EXPORT ADMIN - VALUE BI                         ║\n`;
    content += `╚══════════════════════════════════════════════════════════════════╝\n\n`;
    content += `📋 TITRE : ${conv.title}\n`;
    content += `📅 DATE : ${new Date(conv.date).toLocaleString('fr-FR')}\n`;
    content += `🆔 ID : ${conv.id}\n`;
    content += `${'━'.repeat(70)}\n\n`;
    
    conv.messages.forEach((msg, index) => {
      const role = msg.role === 'user' ? '👤 ADMINISTRATEUR' : '🤖 ASSISTANT BI';
      content += `[${msg.time}] ${role} :\n`;
      content += `${msg.text}\n`;
      content += `${'─'.repeat(70)}\n\n`;
    });
    
    content += `\n${'═'.repeat(70)}\n`;
    content += `📎 Export généré le ${new Date().toLocaleString('fr-FR')}\n`;
    content += `🔒 Document confidentiel - Usage interne uniquement\n`;
    
    this.downloadFile(content, `conversation_${conv.title.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.txt`, 'text/plain;charset=utf-8');
  }

  // Exporter au format CSV
  exportConversationAsCsv(conv: Conversation): void {
    const headers = ['Horodatage', 'Rôle', 'Message'];
    const rows = conv.messages.map(msg => [
      msg.time,
      msg.role === 'user' ? 'Administrateur' : 'Assistant BI',
      `"${msg.text.replace(/"/g, '""')}"`
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.join(','))
      .join('\n');
    
    this.downloadFile(csvContent, `conversation_${conv.title.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.csv`, 'text/csv;charset=utf-8');
  }

  // Exporter toutes les conversations (pour backup admin)
  exportAllConversations(conversations: Conversation[]): void {
    const exportData = {
      exportDate: new Date().toISOString(),
      exportedBy: 'Administrator',
      totalConversations: conversations.length,
      conversations: conversations.map(conv => ({
        id: conv.id,
        title: conv.title,
        date: conv.date,
        messageCount: conv.messages.length,
        pinned: conv.pinned,
        favorite: conv.favorite,
        messages: conv.messages
      }))
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    this.downloadFile(dataStr, `admin_all_conversations_backup_${Date.now()}.json`, 'application/json');
  }

  // Méthode utilitaire pour télécharger un fichier
  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}