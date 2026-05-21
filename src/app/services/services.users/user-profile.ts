import { Injectable } from '@angular/core';
import { AuditService } from '../services.admin/audit';

export interface UserProfile {
  username: string;
  email: string;
  fullName: string;
  avatar?: string;
  createdAt: Date;
  preferences: {
    theme: 'light' | 'dark';
    notifications: boolean;
    language: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class UserProfileService {

  constructor(private auditService: AuditService) {}

  getCurrentUser(): { id: string; username: string; role: string } | null {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) return null;
    return JSON.parse(userStr);
  }

  getProfile(): UserProfile | null {
    const user = this.getCurrentUser();
    if (!user) return null;
    
    const savedProfile = localStorage.getItem(`user_profile_${user.username}`);
    
    if (savedProfile) {
      return JSON.parse(savedProfile);
    }
    
    // Profil par défaut
    return {
      username: user.username,
      email: `${user.username}@example.com`,
      fullName: user.username,
      createdAt: new Date(),
      preferences: {
        theme: 'dark',
        notifications: true,
        language: 'fr'
      }
    };
  }

  updateProfile(profile: UserProfile): void {
    const user = this.getCurrentUser();
    if (user) {
      localStorage.setItem(`user_profile_${user.username}`, JSON.stringify(profile));
      
      this.auditService.logAction(
        user.id,
        user.username,
        user.role,
        'UPDATE_PROFILE',
        `Profil utilisateur mis à jour`
      );
    }
  }

  updatePassword(currentPassword: string, newPassword: string): { success: boolean; message: string } {
    const user = this.getCurrentUser();
    if (!user) return { success: false, message: 'Utilisateur non trouvé' };
    
    const accountsStr = localStorage.getItem('userAccounts');
    if (!accountsStr) return { success: false, message: 'Erreur système' };
    
    const accounts = JSON.parse(accountsStr);
    const userIndex = accounts.findIndex((a: any) => a.username === user.username);
    
    if (userIndex === -1) return { success: false, message: 'Utilisateur non trouvé' };
    
    const hashPassword = (pwd: string) => btoa(pwd + 'VALUE_SALT_2024');
    
    if (accounts[userIndex].password !== hashPassword(currentPassword)) {
      return { success: false, message: 'Mot de passe actuel incorrect' };
    }
    
    accounts[userIndex].password = hashPassword(newPassword);
    localStorage.setItem('userAccounts', JSON.stringify(accounts));
    
    this.auditService.logAction(
      user.id,
      user.username,
      user.role,
      'CHANGE_PASSWORD',
      `Mot de passe modifié`
    );
    
    return { success: true, message: 'Mot de passe modifié avec succès' };
  }
}