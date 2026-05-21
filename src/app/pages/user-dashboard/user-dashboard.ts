import { Component, AfterViewChecked, ElementRef, ViewChild, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuditService } from '../../services/services.admin/audit';
import { AuthService } from '../../services/auth.service';
import { ChatService } from '../../services/chat.services';

interface Message {
  role: 'user' | 'bot';
  text: string;
  time: string;
}

interface Conversation {
  id: string;
  title: string;
  date: Date;
  messages: Message[];
  active: boolean;
  pinned?: boolean;
  favorite?: boolean;
}

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './user-dashboard.html',
  styleUrls: ['./user-dashboard.css']
})
export class UserDashboardComponent implements AfterViewChecked, OnInit {

  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  userInput: string = '';
  isTyping: boolean = false;
  currentConversationId: string | null = null;
  currentConversationTitle: string = '';
  
  conversations: Conversation[] = [];
  messages: Message[] = [];
  currentUser: { username: string; role: string; id?: string } | null = null;
  
  // État des modals et panneaux
  showProfileModal: boolean = false;
  showFavoritesPanel: boolean = false;
  showAboutModal: boolean = false;
  activeMenuConversationId: string | null = null;
  showRenameModal: boolean = false;
  renameConversationId: string | null = null;
  renameConversationTitle: string = '';
  
  // Propriétés pour le profil
  profile: any = { username: '', role: '' };
  oldPassword: string = '';
  newPassword: string = '';
  confirmPassword: string = '';
  profileMessage: string = '';
  profileIsError: boolean = false;
  passwordErrors: string[] = [];
  
  // Propriétés pour les favoris
  favoritesList: Conversation[] = [];
  
  // ========== TOAST NOTIFICATION ==========
  showToast: boolean = false;
  toastTitle: string = '';
  toastMessage: string = '';
  toastType: 'success' | 'error' | 'warning' = 'success';
  
  quickActions: string[] = [
    '📊 Ventes du dernier trimestre',
    '🏆 Top 10 des produits',
    '📍 CA par région',
    '📈 Tendance mensuelle',
    '🎯 Objectifs et KPIs'
  ];

  suggestions: string[] = [
    'Quel est le chiffre d\'affaires total ?',
    'Quels sont les produits les plus vendus ?',
    'Analyse des ventes par région',
    'Tendance de croissance mensuelle'
  ];

  constructor(
    private router: Router,
    private authService: AuthService,
    private chatService: ChatService,
    private auditService: AuditService
  ) {}

  ngOnInit() {
    this.loadUserInfo();
    this.loadConversations();
    this.loadProfile();
    this.loadFavorites();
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

  formatMessage(text: string): string {
    if (!text) return '';
    let formatted = text.replace(/\n/g, '<br>');
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    return formatted;
  }

  loadUserInfo() {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.currentUser = { id: user.id, username: user.username, role: user.role === 'ADMIN' ? 'admin' : 'user' };
    } else {
      this.router.navigate(['/login']);
    }
  }

  // ==================== CONVERSATIONS API ====================

  loadConversations() {
    this.chatService.getConversations().subscribe({
      next: (apiConversations: any[]) => {
        this.conversations = apiConversations.map((conv: any) => ({
          id: conv.id,
          title: conv.title,
          date: new Date(conv.updatedAt),
          messages: (conv.messages || []).map((msg: any) => ({
            role: msg.role === 'USER' ? 'user' : 'bot',
            text: msg.content,
            time: new Date(msg.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
          })),
          active: false,
          pinned: conv.isPinned,
          favorite: conv.isFavorite
        }));
        
        this.sortConversations();
        
        const activeConv = this.conversations.find(c => c.active === true);
        if (activeConv) {
          this.currentConversationId = activeConv.id;
          this.messages = [...activeConv.messages];
          this.currentConversationTitle = activeConv.title;
        } else if (this.conversations.length > 0) {
          this.conversations[0].active = true;
          this.currentConversationId = this.conversations[0].id;
          this.messages = [...this.conversations[0].messages];
          this.currentConversationTitle = this.conversations[0].title;
        } else {
          this.createNewChat();
        }
      },
      error: (err: any) => {
        console.error('Erreur chargement conversations:', err);
        this.createNewChat();
      }
    });
  }

  sortConversations() {
    this.conversations.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }

  createNewChat() {
    this.chatService.createConversation().subscribe({
      next: (newConv: any) => {
        const newConversation: Conversation = {
          id: newConv.id,
          title: newConv.title,
          date: new Date(),
          messages: [
            {
              role: 'bot',
              text: 'Bonjour ! Je suis votre assistant BI intelligent. Comment puis-je vous aider aujourd\'hui ?\n\nJe peux vous aider à analyser :\n• 📊 Les ventes et chiffres d\'affaires\n• 🏆 Les top produits\n• 📍 Les performances par région\n• 📈 Les tendances mensuelles\n• 🎯 Les objectifs et KPIs',
              time: this.getCurrentTime()
            }
          ],
          active: true,
          pinned: false,
          favorite: false
        };
        
        this.conversations.unshift(newConversation);
        this.conversations.forEach(conv => conv.active = false);
        newConversation.active = true;
        
        this.currentConversationId = newConv.id;
        this.messages = [...newConversation.messages];
        this.currentConversationTitle = 'Nouvelle conversation';
        this.scrollToBottom();
      },
      error: (err: any) => console.error('Erreur création conversation:', err)
    });
  }

  selectConversation(conversation: Conversation) {
    this.conversations.forEach(conv => conv.active = false);
    conversation.active = true;
    this.currentConversationId = conversation.id;
    this.messages = [...conversation.messages];
    this.currentConversationTitle = conversation.title;
    this.scrollToBottom();
    this.closeMenu();
  }

  updateConversationTitle() {
    const conv = this.conversations.find(c => c.id === this.currentConversationId);
    if (conv && conv.title === 'Nouvelle conversation' && this.messages.length > 1) {
      const firstUserMessage = this.messages.find(m => m.role === 'user');
      if (firstUserMessage) {
        let title = firstUserMessage.text.substring(0, 30);
        if (firstUserMessage.text.length > 30) title += '...';
        conv.title = title;
        this.currentConversationTitle = title;
        this.chatService.updateTitle(conv.id, title).subscribe({
          error: (err: any) => console.error('Erreur mise à jour titre:', err)
        });
      }
    }
  }

  deleteConversation(id: string, event: Event) {
    event.stopPropagation();
    
    this.chatService.deleteConversation(id).subscribe({
      next: () => {
        const index = this.conversations.findIndex(c => c.id === id);
        if (index !== -1) {
          const wasActive = this.conversations[index].active;
          this.conversations.splice(index, 1);
          
          if (wasActive && this.conversations.length > 0) {
            this.conversations[0].active = true;
            this.currentConversationId = this.conversations[0].id;
            this.messages = [...this.conversations[0].messages];
            this.currentConversationTitle = this.conversations[0].title;
          } else if (this.conversations.length === 0) {
            this.createNewChat();
          }
        }
        this.showNotification('🗑️ Conversation supprimée', 'Cette conversation a été supprimée', 'warning');
      },
      error: (err: any) => console.error('Erreur suppression:', err)
    });
    this.closeMenu();
  }

  // ==================== ÉPINGLER ====================
  
  togglePin(conv: Conversation, event: Event) {
    event.stopPropagation();
    this.chatService.togglePin(conv.id).subscribe({
      next: (updated: any) => {
        conv.pinned = updated.isPinned;
        this.sortConversations();
        this.showNotification(
          conv.pinned ? '📌 Conversation épinglée' : '📍 Conversation désépinglée',
          conv.pinned ? `"${conv.title}" apparaîtra en haut de la liste` : `"${conv.title}" n'est plus épinglé`,
          'success'
        );
      },
      error: (err: any) => console.error('Erreur togglePin:', err)
    });
    this.closeMenu();
  }

  // ==================== FAVORIS ====================
  
  toggleFavorite(conv: Conversation, event: Event) {
    event.stopPropagation();
    this.chatService.toggleFavorite(conv.id).subscribe({
      next: (updated: any) => {
        conv.favorite = updated.isFavorite;
        this.loadFavorites();
        this.showNotification(
          conv.favorite ? '⭐ Ajouté aux favoris' : '⭐ Retiré des favoris',
          `Conversation ${conv.favorite ? 'ajoutée aux' : 'retirée des'} favoris`,
          'success'
        );
      },
      error: (err: any) => console.error('Erreur toggleFavorite:', err)
    });
    this.closeMenu();
  }

  loadFavorites() {
    this.favoritesList = this.conversations.filter(conv => conv.favorite === true);
  }

  openFavoritesPanel() {
    this.loadFavorites();
    this.showFavoritesPanel = true;
  }

  closeFavoritesPanel() {
    this.showFavoritesPanel = false;
  }

  loadFavoriteConversation(conv: Conversation) {
    this.selectConversation(conv);
    this.closeFavoritesPanel();
    this.showNotification('💬 Conversation chargée', `"${conv.title}" a été chargée`, 'success');
  }

  removeFavorite(convId: string, event: Event) {
    event.stopPropagation();
    const conv = this.conversations.find(c => c.id === convId);
    if (conv) {
      this.chatService.toggleFavorite(conv.id).subscribe({
        next: (updated: any) => {
          conv.favorite = updated.isFavorite;
          this.loadFavorites();
          this.showNotification('🗑️ Favori supprimé', 'L\'élément a été retiré de vos favoris', 'warning');
        }
      });
    }
  }

  // ==================== RENOMMER ====================

  openRenameModal(conv: Conversation, event: Event) {
    event.stopPropagation();
    this.renameConversationId = conv.id;
    this.renameConversationTitle = conv.title;
    this.showRenameModal = true;
    this.closeMenu();
  }

  closeRenameModal() {
    this.showRenameModal = false;
    this.renameConversationId = null;
    this.renameConversationTitle = '';
  }

  saveRename() {
    if (!this.renameConversationId || !this.renameConversationTitle.trim()) {
      return;
    }
    
    this.chatService.updateTitle(this.renameConversationId, this.renameConversationTitle).subscribe({
      next: (updated: any) => {
        const conv = this.conversations.find(c => c.id === this.renameConversationId);
        if (conv) {
          conv.title = updated.title;
        }
        if (this.currentConversationId === this.renameConversationId) {
          this.currentConversationTitle = updated.title;
        }
        this.showNotification('✏️ Conversation renommée', `Nouveau titre : "${updated.title}"`, 'success');
        this.closeRenameModal();
      },
      error: (err: any) => {
        console.error('Erreur renommage:', err);
        this.showNotification('❌ Erreur', 'Impossible de renommer la conversation', 'error');
      }
    });
  }

  formatDate(date: Date): string {
    const now = new Date();
    const convDate = new Date(date);
    const diffDays = Math.floor((now.getTime() - convDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return "Hier";
    if (diffDays < 7) return convDate.toLocaleDateString('fr-FR', { weekday: 'long' });
    return convDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  // ================= GESTION DU MENU À 3 POINTS =================
  
  openMenu(conversationId: string, event: Event) {
    event.stopPropagation();
    this.activeMenuConversationId = this.activeMenuConversationId === conversationId ? null : conversationId;
  }

  closeMenu() {
    this.activeMenuConversationId = null;
  }

  // ================= EXPORT =================

  exportConversation(id: string, event: Event) {
    event.stopPropagation();
    
    this.chatService.exportConversation(id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const conv = this.conversations.find(c => c.id === id);
        const fileName = conv ? `${conv.title}_${Date.now()}.csv` : `conversation_${Date.now()}.csv`;
        a.download = fileName;
        a.click();
        window.URL.revokeObjectURL(url);
        this.showNotification('📎 Export terminé', 'La conversation a été exportée en CSV', 'success');
      },
      error: (err: any) => {
        console.error('Erreur export:', err);
        this.showNotification('❌ Erreur', 'Impossible d\'exporter la conversation', 'error');
      }
    });
    this.closeMenu();
  }

  // ==================== VALIDATION MOT DE PASSE ====================

  hasUpperCase(password: string): boolean {
    if (!password) return false;
    return /[A-Z]/.test(password);
  }

  hasNumber(password: string): boolean {
    if (!password) return false;
    return /[0-9]/.test(password);
  }

  checkSymbol(password: string): boolean {
    if (!password) return false;
    const symbols = '!@#$%^&*(),.?":{}|<>';
    for (let i = 0; i < password.length; i++) {
      if (symbols.indexOf(password[i]) !== -1) {
        return true;
      }
    }
    return false;
  }

  checkPasswordStrength(password: string): void {
    this.passwordErrors = [];
    
    if (password.length < 12) {
      this.passwordErrors.push('• Au moins 12 caractères');
    }
    if (!this.hasUpperCase(password)) {
      this.passwordErrors.push('• Au moins une lettre majuscule');
    }
    if (!this.hasNumber(password)) {
      this.passwordErrors.push('• Au moins un chiffre');
    }
    if (!this.checkSymbol(password)) {
      this.passwordErrors.push('• Au moins un symbole (!@#$%^&*...)');
    }
  }

  // ================= PROFIL =================
  
  loadProfile() {
    this.authService.getMyProfile().subscribe({
      next: (user: any) => {
        this.profile = {
          username: user.username,
          role: user.role
        };
      },
      error: (err: any) => {
        console.error('Erreur chargement profil:', err);
        this.profile = {
          username: this.currentUser?.username || '',
          role: this.currentUser?.role || 'user'
        };
      }
    });
  }

saveProfile() {
  this.profileMessage = '';
  this.profileIsError = false;
  
  if (this.newPassword) {
    if (this.newPassword !== this.confirmPassword) {
      this.showNotification('❌ Erreur', 'Les mots de passe ne correspondent pas', 'error');
      return;
    }
    
    this.checkPasswordStrength(this.newPassword);
    if (this.passwordErrors.length > 0) {
      this.showNotification('❌ Erreur', 'Le mot de passe ne respecte pas les critères de sécurité', 'error');
      return;
    }
    
    this.authService.changePassword(this.oldPassword, this.newPassword).subscribe({
      next: () => {
        this.showNotification('✅ Succès', 'Mot de passe modifié avec succès !', 'success');
        this.oldPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.passwordErrors = [];
        setTimeout(() => this.closeProfileModal(), 1500);
      },
      error: (err: any) => {
        this.showNotification('❌ Erreur', err.error?.error || 'Erreur lors du changement', 'error');
      }
    });
  } else {
    this.showNotification('ℹ️ Info', 'Aucune modification apportée', 'success');
    setTimeout(() => this.closeProfileModal(), 1500);
  }
}

  openProfileModal() {
    this.loadProfile();
    this.showProfileModal = true;
    this.oldPassword = '';
    this.newPassword = '';
    this.confirmPassword = '';
    this.profileMessage = '';
    this.profileIsError = false;
    this.passwordErrors = [];
  }

  closeProfileModal() {
    this.showProfileModal = false;
    this.profileMessage = '';
    this.profileIsError = false;
    this.oldPassword = '';
    this.newPassword = '';
    this.confirmPassword = '';
    this.passwordErrors = [];
  }

  openAboutModal() {
    this.showAboutModal = true;
  }

  closeAboutModal() {
    this.showAboutModal = false;
  }

  // ================= TOAST NOTIFICATION =================
  
  showNotification(title: string, message: string, type: 'success' | 'error' | 'warning' = 'success') {
    this.toastTitle = title;
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    
    setTimeout(() => {
      this.showToast = false;
    }, 3000);
  }

  // ================= CHAT BI =================
  
  onEnter(event: Event) {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.key === 'Enter' && !keyboardEvent.shiftKey) {
      keyboardEvent.preventDefault();
      this.send();
    }
  }

  send(text?: string) {
    const msg = (text || this.userInput).trim();
    if (!msg || !this.currentConversationId) return;

    const userMessage: Message = {
      role: 'user',
      text: msg,
      time: this.getCurrentTime()
    };
    
    this.messages.push(userMessage);
    this.userInput = '';
    this.updateConversationTitle();
    
    this.chatService.addMessage(this.currentConversationId, msg, 'USER').subscribe({
      error: (err: any) => console.error('Erreur sauvegarde message:', err)
    });
    
    if (this.currentUser) {
      this.auditService.logQuestion(
        this.currentUser.id || 'unknown',
        this.currentUser.username,
        'user',
        msg
      );
    }
    
    this.isTyping = true;
    this.scrollToBottom();

    setTimeout(() => {
      this.isTyping = false;
      const botResponse = this.chatService.generateMockResponse(msg);
      const botMessage: Message = {
        role: 'bot',
        text: botResponse,
        time: this.getCurrentTime()
      };
      this.messages.push(botMessage);
      
      this.chatService.addMessage(this.currentConversationId!, botResponse, 'ASSISTANT').subscribe({
        error: (err: any) => console.error('Erreur sauvegarde réponse:', err)
      });
      
      this.scrollToBottom();
    }, 1500);
  }

  sendQuick(q: string) {
    this.send(q);
  }

  useSuggestion(suggestion: string) {
    this.send(suggestion);
  }

  private getCurrentTime(): string {
    return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  // ================= DÉCONNEXION =================
  
  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}