import { Injectable } from '@angular/core';
import { Conversation } from '../../pages/admin-dashboard/admin-dashboard';

@Injectable({ 
  providedIn: 'root' 
})
export class AdminPinnedService {
  private pinned: string[] = [];

  constructor() {}

  // Charger les conversations épinglées depuis localStorage
  loadPinned(): void {
    const saved = localStorage.getItem('admin_pinned');
    if (saved) {
      this.pinned = JSON.parse(saved);
    } else {
      this.pinned = [];
    }
  }

  // Sauvegarder les conversations épinglées dans localStorage
  private savePinned(): void {
    localStorage.setItem('admin_pinned', JSON.stringify(this.pinned));
  }

  // Basculer l'état épinglé d'une conversation
  togglePinned(conv: Conversation): void {
    if (this.pinned.includes(conv.id)) {
      this.pinned = this.pinned.filter(id => id !== conv.id);
      conv.pinned = false;
    } else {
      this.pinned.push(conv.id);
      conv.pinned = true;
    }
    this.savePinned();
  }

  // Vérifier si une conversation est épinglée
  isPinned(convId: string): boolean {
    return this.pinned.includes(convId);
  }

  // Récupérer toutes les conversations épinglées (retourne les IDs)
  getPinnedIds(): string[] {
    return [...this.pinned];
  }

  // Désépingler une conversation par son ID
  unpinById(convId: string): void {
    this.pinned = this.pinned.filter(id => id !== convId);
    this.savePinned();
  }

  // Épingler une conversation par son ID
  pinById(convId: string): void {
    if (!this.pinned.includes(convId)) {
      this.pinned.push(convId);
      this.savePinned();
    }
  }

  // Réinitialiser tous les épinglés
  clearAllPinned(): void {
    this.pinned = [];
    this.savePinned();
  }
}