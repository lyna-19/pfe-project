import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = 'http://localhost:3000/api';
  private http = inject(HttpClient);

  private getHeaders(): { headers: HttpHeaders } {
    const token = localStorage.getItem('token');
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      })
    };
  }

  getConversations(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/conversations`, this.getHeaders());
  }

  createConversation(title?: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/conversations`, { title: title || 'Nouvelle conversation' }, this.getHeaders());
  }

  deleteConversation(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/conversations/${id}`, this.getHeaders());
  }

  addMessage(conversationId: string, content: string, role: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/conversations/${conversationId}/messages`, { content, role }, this.getHeaders());
  }

  togglePin(id: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/conversations/${id}/pin`, {}, this.getHeaders());
  }

  toggleFavorite(id: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/conversations/${id}/favorite`, {}, this.getHeaders());
  }

  updateTitle(id: string, title: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/conversations/${id}/title`, { title }, this.getHeaders());
  }

  generateMockResponse(question: string): string {
    const lowerQuestion = question.toLowerCase();
    
    if (lowerQuestion.includes('vente') || lowerQuestion.includes('ca') || lowerQuestion.includes('chiffre')) {
      return '📊 **Analyse des ventes**\n\nLes ventes du dernier trimestre ont augmenté de 15%.\n\n• **CA total** : 2.5M€\n• **Croissance** : +15%\n• **Meilleure région** : Nord-Est (+23%)';
    }
    else if (lowerQuestion.includes('produit') || lowerQuestion.includes('top')) {
      return '🏆 **Top 5 des produits**\n\n1. UltraBook Pro (245k€)\n2. SmartWatch X (189k€)\n3. AudioBuds+ (156k€)\n4. Tablet Pro (134k€)\n5. Gaming Mouse (98k€)';
    }
    else if (lowerQuestion.includes('region')) {
      return '📍 **Ventes par région**\n\n• Nord-Est: 850k€ (34%)\n• Île-de-France: 720k€ (29%)\n• Sud-Est: 450k€ (18%)\n• Ouest: 310k€ (12%)\n• Autres: 170k€ (7%)';
    }
    else if (lowerQuestion.includes('tendance')) {
      return '📈 **Tendance mensuelle**\n\nJan: 210k€ | Fév: 245k€ | Mar: 298k€\nAvr: 312k€ | Mai: 356k€ | Jun: 389k€\n\nCroissance moyenne: +7% par mois';
    }
    else if (lowerQuestion.includes('objectif')) {
      return '🎯 **Objectifs 2024**\n\n• Objectif CA annuel: 5.2M€\n• Réalisé: 2.8M€ (54%)\n• Projection: 5.4M€ (+3.8%)';
    }
    else {
      return '📊 **Assistant BI**\n\nJe peux vous aider à analyser les ventes, les produits, les tendances et les objectifs. Que souhaitez-vous explorer ?';
    }
  }
  // Exporter une conversation
exportConversation(id: string): Observable<Blob> {
  const token = localStorage.getItem('token');
  return this.http.get(`${this.apiUrl}/conversations/${id}/export`, {
    headers: new HttpHeaders({
      'Authorization': `Bearer ${token}`
    }),
    responseType: 'blob'
  });
}
}