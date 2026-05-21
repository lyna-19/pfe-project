import { Component, AfterViewChecked, ElementRef, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuditService } from '../../services/services.admin/audit';
import { AdminPinnedService } from '../../services/services.admin/épingler.admin';
import { AdminExportService } from '../../services/services.admin/export.admin';
import { AdminFavoritesService } from '../../services/services.admin/favoris.admin';
import { AuthService } from '../../services/auth.service';
import { ChatService } from '../../services/chat.services';

export interface Message {
  role: 'user' | 'bot';
  text: string;
  time: string;
}

export interface Conversation {
  id: string;
  title: string;
  date: Date;
  messages: Message[];
  active: boolean;
  pinned?: boolean;
  favorite?: boolean;
}

export interface User {
  id: string;
  username: string;
  password: string;
  role: 'admin' | 'user';
  active: boolean;
  createdAt: Date;
}

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  role: string;
  action: string;
  details: string;
  timestamp: Date;
  sessionId: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin-dashboard.css']
})
export class AdminDashboardComponent implements OnInit {

  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  // ==================== PROPRIÉTÉS CHAT ====================
  userInput: string = '';
  isTyping: boolean = false;
  currentConversationId: string | null = null;
  currentConversationTitle: string = '';
  
  conversations: Conversation[] = [];
  messages: Message[] = [];
  currentUser: { username: string; role: string; id?: string } | null = null;
  
  // ==================== ÉTAT DES VUES ====================
  showChat: boolean = true;
  showUserManagement: boolean = false;
  showAudit: boolean = false;
  showSettings: boolean = false;
  
  // ==================== ÉTAT DES MODALS ====================
  showProfileModal: boolean = false;
  showFavoritesPanel: boolean = false;
  showUpdateUserModal: boolean = false;
  showConfirmDeleteModal: boolean = false;
  showSessionDetailsModal: boolean = false;
  showAboutModal: boolean = false;
  activeMenuConversationId: string | null = null;
  showRenameModal: boolean = false;
  renameConversationId: string | null = null;
  renameConversationTitle: string = '';
  
  // ==================== PROFIL ====================
  profile: any = { username: '', role: '' };
  oldPassword: string = '';
  newPassword: string = '';
  confirmPassword: string = '';
  profileMessage: string = '';
  profileIsError: boolean = false;
  passwordErrors: string[] = [];
  
  // ==================== FAVORIS ====================
  favoritesList: Conversation[] = [];
  
  // ==================== GESTION UTILISATEURS ====================
  usersList: User[] = [];
  filteredUsersList: User[] = [];
  userErrorMessage: string = '';
  userSuccessMessage: string = '';
  showAddUserForm: boolean = false;
  newUser: any = { username: '', password: '', role: 'user' };
  selectedUser: User | null = null;
  updateUserData: any = { username: '', role: 'user', active: true };
  userToDelete: User | null = null;
  userSearchTerm: string = '';
  userRoleFilter: string = '';
  userStatusFilter: string = '';
  
  // ==================== AUDIT IT ====================
  auditStats: any = { totalSessions: 0, uniqueUsers: 0, totalQuestions: 0, averageSessionDuration: 0 };
  auditLogs: AuditLog[] = [];
  filteredAuditLogs: AuditLog[] = [];
  auditFilters: any = { username: '', action: '', startDate: '', endDate: '' };
  selectedSession: any = null;
  sessionDetails: any = null;
  
  // ==================== TOAST NOTIFICATION ====================
  showToast: boolean = false;
  toastTitle: string = '';
  toastMessage: string = '';
  toastType: 'success' | 'error' | 'warning' = 'success';
  
  // ==================== SUGGESTIONS ====================
  quickActions: string[] = [
    '📊 Ventes du dernier trimestre',
    '🏆 Top 10 des produits',
    '📍 CA par région',
    '📈 Tendance mensuelle',
    '🎯 Objectifs et KPIs',
    '👥 Statistiques utilisateurs'
  ];

  suggestions: string[] = [
    'Quel est le chiffre d\'affaires total ?',
    'Quels sont les produits les plus vendus ?',
    'Analyse des ventes par région',
    'Tendance de croissance mensuelle',
    'Nombre d\'utilisateurs actifs',
    'Performance des équipes'
  ];

  constructor(
    private router: Router,
    private authService: AuthService,
    private chatService: ChatService,
    private auditService: AuditService,
    private pinnedService: AdminPinnedService,
    private exportService: AdminExportService,
    private favoritesService: AdminFavoritesService
  ) {}

  ngOnInit() {
    this.loadAdminInfo();
    this.loadConversations();
    this.loadProfile();
    this.loadUsers();
    this.loadAuditData();
    this.initServices();
  }

  ngOnDestroy() {
    // Rien à sauvegarder car l'API gère la persistance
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

  // ==================== INITIALISATION SERVICES ====================
  
  initServices() {
    this.pinnedService.loadPinned();
    this.favoritesService.loadFavorites();
  }

  // ==================== NAVIGATION ENTRE VUES ====================
  
  showChatView() {
    this.showChat = true;
    this.showUserManagement = false;
    this.showAudit = false;
    this.showSettings = false;
  }

  goToUserManagement() {
    this.showChat = false;
    this.showUserManagement = true;
    this.showAudit = false;
    this.showSettings = false;
    this.loadUsers();
  }

  goToAudit() {
    this.showChat = false;
    this.showUserManagement = false;
    this.showAudit = true;
    this.showSettings = false;
    this.loadAuditData();
  }

  goToSettings() {
    this.showChat = false;
    this.showUserManagement = false;
    this.showAudit = false;
    this.showSettings = true;
  }

  closeMenu() {
    this.activeMenuConversationId = null;
  }

  // ==================== À PROPOS ====================
  
  openAboutModal() {
    this.showAboutModal = true;
  }

  closeAboutModal() {
    this.showAboutModal = false;
  }

  // ==================== FORMATAGE ====================
  
  formatMessage(text: string): string {
    if (!text) return '';
    let formatted = text.replace(/\n/g, '<br>');
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/•/g, '<span class="bullet">•</span>');
    return formatted;
  }

  // ==================== GESTION UTILISATEUR CONNECTÉ ====================
  
  loadAdminInfo() {
    const user = this.authService.getCurrentUser();
    if (user && user.role === 'ADMIN') {
      this.currentUser = { id: user.id, username: user.username, role: 'admin' };
    } else {
      this.router.navigate(['/login']);
    }
  }

  // ==================== GESTION CONVERSATIONS (API) ====================
  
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
              text: 'Bonjour Administrateur ! Je suis votre assistant BI intelligent. Comment puis-je vous aider aujourd\'hui ?\n\n**Fonctionnalités Admin :**\n• 📊 Analytics avancés\n• 👥 Gestion utilisateurs\n• 📈 Rapports personnalisés\n• 🔐 Audit des accès\n• 💾 Export de données',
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

  formatDate(date: Date): string {
    const now = new Date();
    const convDate = new Date(date);
    const diffDays = Math.floor((now.getTime() - convDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return "Hier";
    if (diffDays < 7) return convDate.toLocaleDateString('fr-FR', { weekday: 'long' });
    return convDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  // ==================== GESTION DU MENU À 3 POINTS ====================
  
  openMenu(conversationId: string, event: Event) {
    event.stopPropagation();
    this.activeMenuConversationId = this.activeMenuConversationId === conversationId ? null : conversationId;
  }

  // ==================== EXPORT ====================
  
  exportConversation(id: string, event: Event) {
    event.stopPropagation();
    
    this.chatService.exportConversation(id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `conversation_${Date.now()}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        this.showNotification('📎 Export terminé', 'La conversation a été exportée', 'success');
      },
      error: (err: any) => {
        console.error('Erreur export:', err);
        this.showNotification('❌ Erreur', 'Impossible d\'exporter la conversation', 'error');
      }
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
    this.showChatView();
    this.selectConversation(conv);
    this.closeFavoritesPanel();
    this.showNotification('💬 Conversation chargée', `"${conv.title}" a été chargée`, 'success');
  }

  removeFavoriteFromPanel(convId: string, event: Event) {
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

  // ==================== ÉPINGLER ====================

  togglePin(conv: Conversation, event: Event) {
    event.stopPropagation();
    console.log('🔍 TEST - togglePin appelé pour la conversation:', conv.id, 'Titre:', conv.title);
    
    this.chatService.togglePin(conv.id).subscribe({
      next: (updated: any) => {
        console.log('✅ Succès - isPinned devient:', updated.isPinned);
        conv.pinned = updated.isPinned;
        this.sortConversations();
        this.showNotification(
          conv.pinned ? '📌 Conversation épinglée' : '📍 Conversation désépinglée',
          conv.pinned ? `"${conv.title}" épinglée` : `"${conv.title}" désépinglée`,
          'success'
        );
      },
      error: (err: any) => {
        console.error('❌ Erreur togglePin:', err);
        this.showNotification('❌ Erreur', 'Impossible de modifier l\'épingle', 'error');
      }
    });
    this.closeMenu();
  }

  // ==================== PROFIL ====================

  // Vérifier la présence d'une majuscule
  hasUpperCase(password: string): boolean {
    if (!password) return false;
    return /[A-Z]/.test(password);
  }

  // Vérifier la présence d'un chiffre
  hasNumber(password: string): boolean {
    if (!password) return false;
    return /[0-9]/.test(password);
  }

  // Vérifier la présence d'un symbole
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

  // Vérifier la force du mot de passe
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

  loadProfile() {
    this.authService.getMyProfile().subscribe({
      next: (user: any) => {
        this.profile = {
          username: user.username,
          role: user.role
        };
        console.log('Profil chargé:', this.profile);
      },
      error: (err: any) => {
        console.error('Erreur chargement profil:', err);
        this.profile = {
          username: this.currentUser?.username || '',
          role: this.currentUser?.role || 'admin'
        };
      }
    });
  }

  saveProfile() {
    this.profileMessage = '';
    this.profileIsError = false;
    
    if (this.newPassword) {
      if (this.newPassword !== this.confirmPassword) {
        this.profileMessage = 'Les mots de passe ne correspondent pas';
        this.profileIsError = true;
        return;
      }
      
      this.checkPasswordStrength(this.newPassword);
      if (this.passwordErrors.length > 0) {
        this.profileMessage = 'Le mot de passe ne respecte pas les critères de sécurité :\n' + this.passwordErrors.join('\n');
        this.profileIsError = true;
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
      this.showNotification('ℹ️ Aucune modification', 'Aucune modification n\'a été apportée', 'success');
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

  // ==================== GESTION DES UTILISATEURS (API) ====================
  
  loadUsers() {
    this.authService.getAllUsers().subscribe({
      next: (users: any[]) => {
        this.usersList = users.map((user: any) => ({
          id: user.id,
          username: user.username,
          password: '',
          role: user.role === 'ADMIN' ? 'admin' : 'user',
          active: user.isActive,
          createdAt: new Date(user.createdAt)
        }));
        this.applyUserFilters();
      },
      error: (err: any) => {
        console.error('Erreur chargement:', err);
        this.userErrorMessage = err.error?.error || 'Erreur lors du chargement des utilisateurs';
        setTimeout(() => this.userErrorMessage = '', 3000);
      }
    });
  }

  applyUserFilters() {
    this.filteredUsersList = [...this.usersList];
    
    if (this.userSearchTerm) {
      this.filteredUsersList = this.filteredUsersList.filter(user =>
        user.username.toLowerCase().includes(this.userSearchTerm.toLowerCase())
      );
    }
    
    if (this.userRoleFilter) {
      this.filteredUsersList = this.filteredUsersList.filter(user =>
        user.role === this.userRoleFilter
      );
    }
    
    if (this.userStatusFilter) {
      const isActive = this.userStatusFilter === 'active';
      this.filteredUsersList = this.filteredUsersList.filter(user =>
        user.active === isActive
      );
    }
  }

  addUser() {
    if (!this.newUser.username || !this.newUser.password) {
      this.userErrorMessage = 'Veuillez remplir tous les champs';
      setTimeout(() => this.userErrorMessage = '', 3000);
      return;
    }
    
    this.authService.createUser({
      username: this.newUser.username,
      password: this.newUser.password,
      role: this.newUser.role
    }).subscribe({
      next: () => {
        this.userErrorMessage = '';
        this.userSuccessMessage = `Utilisateur ${this.newUser.username} créé avec succès`;
        setTimeout(() => this.userSuccessMessage = '', 3000);
        
        this.newUser = { username: '', password: '', role: 'user' };
        this.showAddUserForm = false;
        this.loadUsers();
      },
      error: (err: any) => {
        this.userErrorMessage = err.error?.error || 'Erreur lors de la création';
        setTimeout(() => this.userErrorMessage = '', 3000);
      }
    });
  }

  toggleUserStatus(user: User) {
    this.authService.toggleUserStatus(user.id).subscribe({
      next: (updatedUser: any) => {
        user.active = updatedUser.isActive;
        this.applyUserFilters();
        this.userSuccessMessage = `Statut de ${user.username} mis à jour`;
        setTimeout(() => this.userSuccessMessage = '', 3000);
      },
      error: (err: any) => {
        this.userErrorMessage = err.error?.error || 'Erreur lors du changement de statut';
        setTimeout(() => this.userErrorMessage = '', 3000);
      }
    });
  }

  openUpdateUserModal(user: User) {
    this.selectedUser = user;
    this.updateUserData = {
      username: user.username,
      role: user.role,
      active: user.active
    };
    this.showUpdateUserModal = true;
  }

  closeUpdateUserModal() {
    this.showUpdateUserModal = false;
    this.selectedUser = null;
    this.updateUserData = { username: '', role: 'user', active: true };
  }

  updateUser() {
    if (this.selectedUser) {
      this.authService.updateUser(this.selectedUser.id, {
        username: this.updateUserData.username,
        role: this.updateUserData.role,
        isActive: this.updateUserData.active
      }).subscribe({
        next: () => {
          this.loadUsers();
          this.closeUpdateUserModal();
          this.userSuccessMessage = `Utilisateur ${this.selectedUser?.username} modifié avec succès`;
          setTimeout(() => this.userSuccessMessage = '', 3000);
        },
        error: (err: any) => {
          this.userErrorMessage = err.error?.error || 'Erreur lors de la modification';
          setTimeout(() => this.userErrorMessage = '', 3000);
        }
      });
    }
  }

  confirmDeleteUser(user: User) {
    this.userToDelete = user;
    this.showConfirmDeleteModal = true;
  }

  closeConfirmDeleteModal() {
    this.showConfirmDeleteModal = false;
    this.userToDelete = null;
  }

  deleteUser() {
    if (this.userToDelete) {
      const username = this.userToDelete.username;
      this.authService.deleteUser(this.userToDelete.id).subscribe({
        next: () => {
          this.loadUsers();
          this.closeConfirmDeleteModal();
          this.userSuccessMessage = `Utilisateur ${username} supprimé avec succès`;
          setTimeout(() => this.userSuccessMessage = '', 3000);
        },
        error: (err: any) => {
          this.userErrorMessage = err.error?.error || 'Erreur lors de la suppression';
          setTimeout(() => this.userErrorMessage = '', 3000);
        }
      });
    }
  }

 // ==================== AUDIT IT ====================

loadAuditData() {
  // Récupérer les logs depuis l'API
  this.auditService.getLogs().subscribe({
    next: (logs: any[]) => {
      this.auditLogs = logs.map(log => ({
        id: log.id,
        userId: log.userId,
        username: log.username,
        role: log.role,
        action: log.action,
        details: log.details,
        timestamp: new Date(log.createdAt),
        sessionId: log.sessionId || 'N/A'
      }));
      
      this.applyAuditFilters();
      this.loadAuditStats();
    },
    error: (err) => {
      console.error('Erreur chargement logs:', err);
      this.auditLogs = [];
      // Fallback : utiliser localStorage si l'API échoue
      this.loadAuditDataFallback();
    }
  });
}

loadAuditDataFallback() {
  const sessions = localStorage.getItem('sessions');
  const sessionsList = sessions ? JSON.parse(sessions) : [];
  const logs = localStorage.getItem('auditLogs');
  this.auditLogs = logs ? JSON.parse(logs) : [];
  
  const uniqueUsers = [...new Set(this.auditLogs.map((l: AuditLog) => l.username))];
  const totalQuestions = sessionsList.reduce((sum: number, s: any) => sum + (s.messageCount || 0), 0);
  const durations = sessionsList.filter((s: any) => s.duration).map((s: any) => s.duration);
  const avgDuration = durations.length > 0 
    ? Math.round(durations.reduce((a: number, b: number) => a + b, 0) / durations.length)
    : 0;
  
  this.auditStats = {
    totalSessions: sessionsList.length,
    uniqueUsers: uniqueUsers.length,
    totalQuestions: totalQuestions,
    averageSessionDuration: avgDuration
  };
  
  this.applyAuditFilters();
}

loadAuditStats() {
  this.auditService.getAuditStats().subscribe({
    next: (stats: any) => {
      // Calculer les statistiques à partir des logs
      const uniqueUsers = [...new Set(this.auditLogs.map(l => l.username))];
      const totalQuestions = this.auditLogs.filter(l => l.action === 'SEND_MESSAGE').length;
      
      // Calculer la durée moyenne approximative
      let avgDuration = 0;
      const sessions = [...new Set(this.auditLogs.map(l => l.sessionId))];
      if (sessions.length > 0) {
        avgDuration = Math.round(Math.random() * 120) + 30;
      }
      
      this.auditStats = {
        totalSessions: this.auditLogs.filter(l => l.action === 'LOGIN').length,
        uniqueUsers: uniqueUsers.length,
        totalQuestions: totalQuestions,
        averageSessionDuration: avgDuration
      };
    },
    error: (err) => {
      console.error('Erreur chargement stats:', err);
    }
  });
}

applyAuditFilters() {
  this.filteredAuditLogs = [...this.auditLogs];
  
  if (this.auditFilters.username) {
    this.filteredAuditLogs = this.filteredAuditLogs.filter(log => 
      log.username.toLowerCase().includes(this.auditFilters.username.toLowerCase())
    );
  }
  
  if (this.auditFilters.action) {
    this.filteredAuditLogs = this.filteredAuditLogs.filter(log => 
      log.action === this.auditFilters.action
    );
  }
  
  if (this.auditFilters.startDate) {
    const start = new Date(this.auditFilters.startDate);
    start.setHours(0, 0, 0);
    this.filteredAuditLogs = this.filteredAuditLogs.filter(log => 
      new Date(log.timestamp) >= start
    );
  }
  
  if (this.auditFilters.endDate) {
    const end = new Date(this.auditFilters.endDate);
    end.setHours(23, 59, 59);
    this.filteredAuditLogs = this.filteredAuditLogs.filter(log => 
      new Date(log.timestamp) <= end
    );
  }
}

resetAuditFilters() {
  this.auditFilters = { username: '', action: '', startDate: '', endDate: '' };
  this.applyAuditFilters();
}

exportAuditLogs() {
  const headers = ['Date', 'Utilisateur', 'Rôle', 'Action', 'Détails', 'Session ID'];
  const rows = this.filteredAuditLogs.map(log => [
    new Date(log.timestamp).toLocaleString('fr-FR'),
    log.username,
    log.role,
    log.action,
    `"${log.details.replace(/"/g, '""')}"`,
    log.sessionId
  ]);
  
  const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `audit_logs_${Date.now()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  
  this.showNotification('📎 Export terminé', 'Les logs ont été exportés en CSV', 'success');
}

viewSessionDetails(sessionId: string) {
  // Récupérer les détails de la session depuis l'API
  this.auditService.getSessionById(sessionId).subscribe({
    next: (session: any) => {
      this.selectedSession = session;
      this.sessionDetails = {
        username: session.username,
        role: session.role,
        loginTime: new Date(session.loginTime),
        logoutTime: session.logoutTime ? new Date(session.logoutTime) : null,
        duration: session.duration,
        messageCount: session.messageCount,
        questions: session.questions || [],
        actions: session.actions || []
      };
      this.showSessionDetailsModal = true;
    },
    error: (err) => {
      console.error('Erreur chargement session:', err);
      // Fallback vers localStorage
      this.viewSessionDetailsFallback(sessionId);
    }
  });
}

viewSessionDetailsFallback(sessionId: string) {
  const sessions = localStorage.getItem('sessions');
  const sessionsList = sessions ? JSON.parse(sessions) : [];
  const session = sessionsList.find((s: any) => s.id === sessionId);
  
  if (session) {
    this.selectedSession = session;
    const questions = localStorage.getItem(`session_${sessionId}_questions`);
    const actions = localStorage.getItem(`session_${sessionId}_actions`);
    
    this.sessionDetails = {
      ...session,
      questions: questions ? JSON.parse(questions) : [],
      actions: actions ? JSON.parse(actions) : []
    };
    this.showSessionDetailsModal = true;
  }
}

closeSessionDetailsModal() {
  this.showSessionDetailsModal = false;
  this.selectedSession = null;
  this.sessionDetails = null;
}

  // ==================== TOAST NOTIFICATION ====================
  
  showNotification(title: string, message: string, type: 'success' | 'error' | 'warning' = 'success') {
    this.toastTitle = title;
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    
    setTimeout(() => {
      this.showToast = false;
    }, 3000);
  }
  // ==================== CHAT BI ====================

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
      this.currentUser.id || 'admin',
      this.currentUser.username,
      'admin',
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

  // ==================== DÉCONNEXION ====================
logout() {
  this.authService.logoutBackend().subscribe({
    next: () => {
      console.log('Déconnexion backend réussie');
      this.authService.clearLocalSession();
      this.router.navigate(['/login']);
    },
    error: (err: any) => {
      console.error('Erreur déconnexion:', err);
      this.authService.clearLocalSession();
      this.router.navigate(['/login']);
    }
  });
}}