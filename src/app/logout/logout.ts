import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuditService } from '../services/services.admin/audit';

@Component({
  selector: 'app-logout',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="logout-container">
      <div class="logout-spinner"></div>
      <p>Déconnexion en cours...</p>
    </div>
  `,
  styles: [`
    .logout-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
      background: linear-gradient(135deg, #0b1426, #0a1a2f);
      color: white;
      font-family: 'Inter', sans-serif;
    }
    .logout-spinner {
      width: 50px;
      height: 50px;
      border: 3px solid rgba(59, 127, 232, 0.2);
      border-top-color: #3b7fe8;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 20px;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    p {
      font-size: 14px;
      color: #9ec5ff;
    }
  `]
})
export class LogoutComponent implements OnInit {

  constructor(
    private router: Router,
    private auditService: AuditService
  ) {}

  ngOnInit() {
    console.log('🔄 LogoutComponent chargé');
    
    // Récupérer l'ID de session AVANT de faire quoi que ce soit
    const sessionId = localStorage.getItem('currentSessionId');
    console.log('📋 Session ID à fermer:', sessionId);
    
    setTimeout(() => {
      // 1. Fermer la session dans l'audit
      this.auditService.endSession();
      
      // 2. Nettoyer le localStorage
      localStorage.clear();
      
      // 3. Rediriger vers la page de sélection du rôle
      console.log('➡️ Redirection vers role-selection');
      this.router.navigate(['/role-selection']);
    }, 500);
  }
}