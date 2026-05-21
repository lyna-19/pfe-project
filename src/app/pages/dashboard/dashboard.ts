import { Component, AfterViewChecked, ElementRef, ViewChild, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Message {
  role: 'user' | 'bot';
  text: string;
  time: string;
}

interface Conversation {
  id: number;
  title: string;
  date: Date;
  messages: Message[];
  active: boolean;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class DashboardComponent implements AfterViewChecked {

  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  // Variables du chat
  userInput: string = '';
  isTyping: boolean = false;
  currentConversationId: number | null = null;
  
  // Liste des conversations
  conversations: Conversation[] = [];
  
  // Messages actuels
  messages: Message[] = [];
  
  // Informations utilisateur
  currentUser: { username: string; role: string } | null = null;
  
  // Quick actions suggestions
  quickActions: string[] = [
    '📊 Ventes du dernier trimestre',
    '📈 Top 10 des produits',
    '💰 CA par région',
    '📉 Tendance mensuelle',
    '🎯 Objectifs atteints',
    '📅 Comparaison annuelle'
  ];

  constructor(private router: Router) {
    this.loadUserInfo();
    this.loadConversations();
    this.createNewChat();
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  private scrollToBottom() {
    try {
      const el = this.messagesContainer?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    } catch {}
  }

  // Charger les infos utilisateur
  loadUserInfo() {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      this.currentUser = JSON.parse(userStr);
    } else {
      this.router.navigate(['/login']);
    }
  }

  // Charger l'historique des conversations
  loadConversations() {
    const saved = localStorage.getItem(`user_conversations_${this.currentUser?.username}`);
    if (saved) {
      this.conversations = JSON.parse(saved);
      this.conversations.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } else {
      const defaultConv: Conversation = {
        id: 1,
        title: 'Nouvelle conversation',
        date: new Date(),
        messages: [
          {
            role: 'bot',
            text: 'Bonjour ! Je suis votre assistant BI intelligent. Comment puis-je vous aider aujourd\'hui ?',
            time: this.getCurrentTime()
          }
        ],
        active: true
      };
      this.conversations = [defaultConv];
      this.saveConversations();
    }
    
    const activeConv = this.conversations.find(c => c.active === true);
    if (activeConv) {
      this.currentConversationId = activeConv.id;
      this.messages = [...activeConv.messages];
    } else if (this.conversations.length > 0) {
      this.conversations[0].active = true;
      this.currentConversationId = this.conversations[0].id;
      this.messages = [...this.conversations[0].messages];
    }
  }

  // Sauvegarder les conversations
  saveConversations() {
    localStorage.setItem(`user_conversations_${this.currentUser?.username}`, JSON.stringify(this.conversations));
  }

  // Créer une nouvelle conversation
  createNewChat() {
    this.conversations.forEach(conv => conv.active = false);
    
    const newId = this.conversations.length + 1;
    const newConversation: Conversation = {
      id: newId,
      title: 'Nouvelle conversation',
      date: new Date(),
      messages: [
        {
          role: 'bot',
          text: 'Bonjour ! Je suis votre assistant BI intelligent. Comment puis-je vous aider aujourd\'hui ?',
          time: this.getCurrentTime()
        }
      ],
      active: true
    };
    
    this.conversations.unshift(newConversation);
    this.currentConversationId = newId;
    this.messages = [...newConversation.messages];
    this.saveConversations();
  }

  // Sélectionner une conversation existante
  selectConversation(conversation: Conversation) {
    this.conversations.forEach(conv => conv.active = false);
    conversation.active = true;
    this.currentConversationId = conversation.id;
    this.messages = [...conversation.messages];
    this.saveConversations();
    this.scrollToBottom();
  }

  // Mettre à jour le titre de la conversation
  updateConversationTitle() {
    const activeConv = this.conversations.find(c => c.id === this.currentConversationId);
    if (activeConv && activeConv.messages.length > 1) {
      const firstUserMessage = activeConv.messages.find(m => m.role === 'user');
      if (firstUserMessage && activeConv.title === 'Nouvelle conversation') {
        let title = firstUserMessage.text.substring(0, 30);
        if (firstUserMessage.text.length > 30) title += '...';
        activeConv.title = title;
        this.saveConversations();
      }
    }
  }

  // Envoyer un message
  send(text?: string) {
    const msg = (text || this.userInput).trim();
    if (!msg) return;

    const userMessage: Message = {
      role: 'user',
      text: msg,
      time: this.getCurrentTime()
    };
    
    this.messages.push(userMessage);
    this.userInput = '';
    
    const activeConv = this.conversations.find(c => c.id === this.currentConversationId);
    if (activeConv) {
      activeConv.messages.push(userMessage);
      this.saveConversations();
    }
    
    this.updateConversationTitle();
    this.isTyping = true;

    setTimeout(() => {
      this.isTyping = false;
      
      const botResponse = this.generateBotResponse(msg);
      const botMessage: Message = {
        role: 'bot',
        text: botResponse,
        time: this.getCurrentTime()
      };
      
      this.messages.push(botMessage);
      
      if (activeConv) {
        activeConv.messages.push(botMessage);
        this.saveConversations();
      }
      
      this.scrollToBottom();
    }, 1500);
    
    this.scrollToBottom();
  }

  // ✅ MÉTHODE CORRIGÉE - Accepte Event et le caste en KeyboardEvent
  onEnter(event: Event) {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.key === 'Enter' && !keyboardEvent.shiftKey) {
      keyboardEvent.preventDefault();
      this.send();
    }
  }

  // Générer une réponse intelligente
  generateBotResponse(userQuestion: string): string {
    const lowerQuestion = userQuestion.toLowerCase();
    
    if (lowerQuestion.includes('vente') || lowerQuestion.includes('ca') || lowerQuestion.includes('chiffre')) {
      return '📊 **Analyse des ventes**\n\nLes ventes du dernier trimestre ont augmenté de 15% par rapport à la même période l\'année dernière. Le CA total s\'élève à 2.5M€. Les performances sont particulièrement fortes dans la région Nord-Est (+23%).';
    }
    else if (lowerQuestion.includes('produit') || lowerQuestion.includes('top')) {
      return '🏆 **Top 10 des produits**\n\n1. UltraBook Pro (245k€)\n2. SmartWatch X (189k€)\n3. AudioBuds+ (156k€)\n4. Tablet Pro (134k€)\n5. Gaming Mouse (98k€)\n\nSouhaitez-vous plus de détails sur un produit spécifique ?';
    }
    else if (lowerQuestion.includes('region') || lowerQuestion.includes('geographique')) {
      return '📍 **Ventes par région**\n\n• Nord-Est : 850k€ (34%)\n• Île-de-France : 720k€ (29%)\n• Sud-Est : 450k€ (18%)\n• Ouest : 310k€ (12%)\n• Autres : 170k€ (7%)';
    }
    else if (lowerQuestion.includes('tendance') || lowerQuestion.includes('mensuel')) {
      return '📈 **Tendance mensuelle**\n\nJan: 210k€ | Fév: 245k€ | Mar: 298k€\nAvr: 312k€ | Mai: 356k€ | Jun: 389k€\n\nCroissance constante de +7% en moyenne par mois.';
    }
    else if (lowerQuestion.includes('objectif') || lowerQuestion.includes('cible')) {
      return '🎯 **Objectifs 2024**\n\n• Objectif annuel : 5.2M€\n• Réalisé à date : 2.8M€ (54%)\n• Sur Objectif : +4% par rapport au plan\n• Projection fin d\'année : 5.4M€ (+3.8%)';
    }
    else {
      return 'Je suis votre assistant BI. Je peux vous aider à analyser :\n\n• 📊 Les ventes et chiffres d\'affaires\n• 🏆 Les top produits\n• 📍 Les performances par région\n• 📈 Les tendances mensuelles\n• 🎯 Les objectifs et KPIs\n\nQue souhaitez-vous explorer ?';
    }
  }

  // Quick action
  sendQuick(q: string) {
    this.send(q);
  }

  // Supprimer une conversation
  deleteConversation(id: number, event: Event) {
    event.stopPropagation();
    if (this.conversations.length === 1) {
      return;
    }
    
    const index = this.conversations.findIndex(c => c.id === id);
    if (index !== -1) {
      const wasActive = this.conversations[index].active;
      this.conversations.splice(index, 1);
      
      if (wasActive && this.conversations.length > 0) {
        this.conversations[0].active = true;
        this.currentConversationId = this.conversations[0].id;
        this.messages = [...this.conversations[0].messages];
      }
      
      this.saveConversations();
    }
  }

  // Formater la date
  formatDate(date: Date): string {
    const now = new Date();
    const convDate = new Date(date);
    
    if (convDate.toDateString() === now.toDateString()) {
      return "Aujourd'hui";
    } else if (convDate.toDateString() === new Date(now.setDate(now.getDate() - 1)).toDateString()) {
      return "Hier";
    } else if (now.getTime() - convDate.getTime() < 7 * 24 * 60 * 60 * 1000) {
      return convDate.toLocaleDateString('fr-FR', { weekday: 'long' });
    } else {
      return convDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    }
  }

  private getCurrentTime(): string {
    return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  // Déconnexion
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    this.router.navigate(['/login']);
  }
}