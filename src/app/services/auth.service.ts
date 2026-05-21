import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:3000/api';
  private tokenKey = 'token';
  private userKey = 'currentUser';
  private sessionKey = 'sessionId';
  private http = inject(HttpClient);

  // ==================== AUTHENTIFICATION ====================
  
  login(username: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/login`, { username, password }).pipe(
      tap((response: any) => {
        if (response.token) {
          localStorage.setItem(this.tokenKey, response.token);
          localStorage.setItem(this.userKey, JSON.stringify(response.user));
          // Stocker l'ID de session
          if (response.user?.sessionId) {
            localStorage.setItem(this.sessionKey, response.user.sessionId);
          }
        }
      })
    );
  }

  logout(): void {
    this.clearLocalSession();
  }

  logoutBackend(): Observable<any> {
    // Récupérer l'ID de session stocké
    const sessionId = localStorage.getItem(this.sessionKey);
    const body = sessionId ? { sessionId } : {};
    return this.http.post(`${this.apiUrl}/auth/logout`, body, this.getHeaders());
  }

  clearLocalSession(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    localStorage.removeItem(this.sessionKey);
    localStorage.removeItem('role');
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getCurrentUser(): any {
    const user = localStorage.getItem(this.userKey);
    return user ? JSON.parse(user) : null;
  }

  getSessionId(): string | null {
    return localStorage.getItem(this.sessionKey);
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  // ==================== HEADERS ====================
  
  private getHeaders(): { headers: HttpHeaders } {
    const token = this.getToken();
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      })
    };
  }

  // ==================== GESTION DES UTILISATEURS (ADMIN) ====================
  
  getAllUsers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/users`, this.getHeaders());
  }

  getUserById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/users/${id}`, this.getHeaders());
  }

  createUser(userData: { username: string; password: string; role: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/users`, userData, this.getHeaders());
  }

  updateUser(id: string, userData: { username?: string; role?: string; isActive?: boolean }): Observable<any> {
    return this.http.put(`${this.apiUrl}/users/${id}`, userData, this.getHeaders());
  }

  deleteUser(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/users/${id}`, this.getHeaders());
  }

  toggleUserStatus(id: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/users/${id}/toggle-status`, {}, this.getHeaders());
  }

  // ==================== RÉINITIALISER MOT DE PASSE ====================
  
  changePassword(oldPassword: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/users/change-password`, { oldPassword, newPassword }, this.getHeaders());
  }

  // ==================== CONVERSATIONS ====================
  
  getAllConversations(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/conversations`, this.getHeaders());
  }

  getConversationById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/conversations/${id}`, this.getHeaders());
  }

  createConversation(title?: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/conversations`, { title: title || 'Nouvelle conversation' }, this.getHeaders());
  }

  addMessage(conversationId: string, content: string, role: 'USER' | 'ASSISTANT'): Observable<any> {
    return this.http.post(`${this.apiUrl}/conversations/${conversationId}/messages`, { content, role }, this.getHeaders());
  }

  togglePinConversation(conversationId: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/conversations/${conversationId}/pin`, {}, this.getHeaders());
  }

  toggleFavoriteConversation(conversationId: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/conversations/${conversationId}/favorite`, {}, this.getHeaders());
  }

  deleteConversation(conversationId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/conversations/${conversationId}`, this.getHeaders());
  }

  // ==================== UTILITAIRES ====================
  
  getUserRole(): string | null {
    const user = this.getCurrentUser();
    return user ? user.role : null;
  }

  isAdmin(): boolean {
    const role = this.getUserRole();
    return role === 'ADMIN';
  }

  // Récupérer son propre profil
  getMyProfile(): Observable<any> {
    return this.http.get(`${this.apiUrl}/users/me`, this.getHeaders());
  }
}