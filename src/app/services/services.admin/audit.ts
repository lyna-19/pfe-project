import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  role: string;
  action: string;
  details: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  sessionId: string;
}

export interface Session {
  id: string;
  userId: string;
  username: string;
  role: string;
  loginTime: Date;
  logoutTime?: Date;
  duration?: number;
  ipAddress: string;
  userAgent: string;
  status: 'active' | 'closed';
  messageCount: number;
  questionsList: string[];
}

export interface ConfigChange {
  id: string;
  userId: string;
  username: string;
  timestamp: Date;
  setting: string;
  oldValue: string;
  newValue: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuditService {
  
  private apiUrl = 'http://localhost:3000/api';
  private http = inject(HttpClient);
  
  private currentSessionId: string | null = null;
  private currentSessionQuestions: string[] = [];
  private currentSessionMessageCount: number = 0;
  
  constructor() {
    this.initSession();
  }

  private getHeaders(): { headers: HttpHeaders } {
    const token = localStorage.getItem('token');
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      })
    };
  }

  private initSession() {
    const savedSession = localStorage.getItem('currentSessionId');
    if (savedSession) {
      this.currentSessionId = savedSession;
      this.loadSessionData();
    }
  }

  private loadSessionData() {
    const savedQuestions = localStorage.getItem(`session_${this.currentSessionId}_questions`);
    if (savedQuestions) {
      this.currentSessionQuestions = JSON.parse(savedQuestions);
    }
    const savedCount = localStorage.getItem(`session_${this.currentSessionId}_messageCount`);
    if (savedCount) {
      this.currentSessionMessageCount = parseInt(savedCount);
    }
  }

  private getIpAddress(): string {
    const ips = ['192.168.1.' + Math.floor(Math.random() * 255), 
                 '10.0.0.' + Math.floor(Math.random() * 255),
                 '172.16.0.' + Math.floor(Math.random() * 255)];
    return ips[Math.floor(Math.random() * ips.length)];
  }

  private getUserAgent(): string {
    return navigator.userAgent;
  }

  // ==================== MÉTHODES API ====================

  logAction(userId: string, username: string, role: string, action: string, details: string) {
    const logData = {
      userId,
      username,
      role,
      action,
      details,
      ipAddress: this.getIpAddress(),
      userAgent: this.getUserAgent(),
      sessionId: this.currentSessionId || 'unknown',
      timestamp: new Date()
    };
    
    this.http.post(`${this.apiUrl}/audit/logs`, logData, this.getHeaders()).subscribe({
      error: (err) => console.error('Erreur lors de l\'enregistrement du log:', err)
    });
    
    this.addToSessionLog(action, details);
  }

  logQuestion(userId: string, username: string, role: string, question: string) {
    if (!this.currentSessionId) {
      return;
    }
    
    this.currentSessionMessageCount++;
    this.currentSessionQuestions.push(question);
    
    localStorage.setItem(`session_${this.currentSessionId}_questions`, JSON.stringify(this.currentSessionQuestions));
    localStorage.setItem(`session_${this.currentSessionId}_messageCount`, this.currentSessionMessageCount.toString());
    
    this.updateSessionMessageCount();
    this.logAction(userId, username, role, 'SEND_MESSAGE', `Question posée: "${question.substring(0, 100)}${question.length > 100 ? '...' : ''}"`);
  }

  logConfigChange(userId: string, username: string, setting: string, oldValue: string, newValue: string) {
    const changeData = {
      userId,
      username,
      setting,
      oldValue,
      newValue,
      timestamp: new Date()
    };
    
    this.http.post(`${this.apiUrl}/audit/config-changes`, changeData, this.getHeaders()).subscribe({
      error: (err) => console.error('Erreur lors de l\'enregistrement du changement:', err)
    });
    
    this.logAction(userId, username, 'admin', 'CONFIG_CHANGE', `Modification paramètre: ${setting} de "${oldValue}" vers "${newValue}"`);
  }

  startSession(userId: string, username: string, role: string) {
    this.currentSessionId = Date.now().toString();
    this.currentSessionQuestions = [];
    this.currentSessionMessageCount = 0;
    
    localStorage.setItem('currentSessionId', this.currentSessionId);
    
    const sessionData = {
      id: this.currentSessionId,
      userId,
      username,
      role,
      loginTime: new Date(),
      ipAddress: this.getIpAddress(),
      userAgent: this.getUserAgent(),
      status: 'active'
    };
    
    this.http.post(`${this.apiUrl}/audit/sessions`, sessionData, this.getHeaders()).subscribe({
      error: (err) => console.error('Erreur lors du démarrage de session:', err)
    });
    
    this.logAction(userId, username, role, 'LOGIN', 'Utilisateur connecté');
    console.log('✅ Session démarrée pour:', username);
  }

  endSession() {
    console.log('🔚 endSession() appelée - Fermeture de la session');
    
    if (this.currentSessionId) {
      const sessionData = {
        logoutTime: new Date(),
        messageCount: this.currentSessionMessageCount,
        questionsList: this.currentSessionQuestions,
        status: 'closed'
      };
      
      this.http.patch(`${this.apiUrl}/audit/sessions/${this.currentSessionId}`, sessionData, this.getHeaders()).subscribe({
        error: (err) => console.error('Erreur lors de la fermeture de session:', err)
      });
      
      this.logAction(
        'admin',
        'admin',
        'admin',
        'LOGOUT',
        `Session fermée - ${this.currentSessionMessageCount} message(s)`
      );
      
      // Nettoyer les données temporaires
      localStorage.removeItem(`session_${this.currentSessionId}_actions`);
      localStorage.removeItem(`session_${this.currentSessionId}_questions`);
      localStorage.removeItem(`session_${this.currentSessionId}_messageCount`);
    }
    
    localStorage.removeItem('currentSessionId');
    
    this.currentSessionId = null;
    this.currentSessionQuestions = [];
    this.currentSessionMessageCount = 0;
    
    console.log('✅ endSession() terminée');
  }

  // ==================== MÉTHODES DE RÉCUPÉRATION (API) ====================

  getLogs(): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.apiUrl}/audit/logs`, this.getHeaders());
  }

  getSessions(): Observable<Session[]> {
    return this.http.get<Session[]>(`${this.apiUrl}/audit/sessions`, this.getHeaders());
  }

  getConfigChanges(): Observable<ConfigChange[]> {
    return this.http.get<ConfigChange[]>(`${this.apiUrl}/audit/config-changes`, this.getHeaders());
  }

  getSessionActions(sessionId?: string): Observable<any[]> {
    const id = sessionId || this.currentSessionId;
    return this.http.get<any[]>(`${this.apiUrl}/audit/sessions/${id}/actions`, this.getHeaders());
  }

  getSessionQuestions(sessionId?: string): Observable<string[]> {
    const id = sessionId || this.currentSessionId;
    return this.http.get<string[]>(`${this.apiUrl}/audit/sessions/${id}/questions`, this.getHeaders());
  }

  getLogsByUser(username: string): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.apiUrl}/audit/logs?username=${username}`, this.getHeaders());
  }

  getLogsByAction(action: string): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.apiUrl}/audit/logs?action=${action}`, this.getHeaders());
  }

  getAuditStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/audit/stats`, this.getHeaders());
  }

  // ==================== MÉTHODES LOCALES (POUR COMPATIBILITÉ) ====================

  private updateSessionMessageCount() {
    // Cette méthode est maintenant gérée par le backend
    console.log('Message count updated');
  }

  private addToSessionLog(action: string, details: string) {
    const sessionActions = this.getSessionActionsLocal();
    sessionActions.push({
      timestamp: new Date(),
      action,
      details
    });
    localStorage.setItem(`session_${this.currentSessionId}_actions`, JSON.stringify(sessionActions));
  }

  private getSessionActionsLocal(): any[] {
    const id = this.currentSessionId;
    if (!id) return [];
    const actions = localStorage.getItem(`session_${id}_actions`);
    return actions ? JSON.parse(actions) : [];
  }

  // ==================== MÉTHODES SYNC POUR ADMIN-DASHBOARD ====================
  
  // Ces méthodes retournent des Observable, à utiliser avec subscribe()
  
  getLogsSync(): Observable<AuditLog[]> {
    return this.getLogs();
  }

  getSessionsSync(): Observable<Session[]> {
    return this.getSessions();
  }

  getAuditStatsSync(): Observable<any> {
    return this.getAuditStats();
  }
  // Récupérer les détails d'une session spécifique
getSessionById(sessionId: string): Observable<any> {
  return this.http.get(`${this.apiUrl}/audit/sessions/${sessionId}`, this.getHeaders());
}
}