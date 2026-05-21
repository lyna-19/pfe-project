import { Injectable } from '@angular/core';
import { Conversation } from '../../pages/admin-dashboard/admin-dashboard';
export interface FavoriteItem {
  id: string;
  conversationId: string;
  title: string;
  addedAt: string;
}

@Injectable({ 
  providedIn: 'root' 
})
export class AdminFavoritesService {
  private favorites: string[] = [];

  constructor() {}

  // Charger les favoris depuis localStorage
  loadFavorites(): void {
    const saved = localStorage.getItem('admin_favorites');
    if (saved) {
      this.favorites = JSON.parse(saved);
    } else {
      this.favorites = [];
    }
  }

  // Sauvegarder les favoris dans localStorage
  private saveFavorites(): void {
    localStorage.setItem('admin_favorites', JSON.stringify(this.favorites));
  }

  // Basculer l'état favori d'une conversation
  toggleFavorite(conv: Conversation): void {
    if (this.favorites.includes(conv.id)) {
      this.favorites = this.favorites.filter(id => id !== conv.id);
      conv.favorite = false;
    } else {
      this.favorites.push(conv.id);
      conv.favorite = true;
    }
    this.saveFavorites();
  }

  // Ajouter aux favoris
  addFavorite(convId: string): void {
    if (!this.favorites.includes(convId)) {
      this.favorites.push(convId);
      this.saveFavorites();
    }
  }

  // Retirer des favoris
  removeFavorite(convId: string): void {
    this.favorites = this.favorites.filter(id => id !== convId);
    this.saveFavorites();
  }

  // Vérifier si une conversation est en favori
  isFavorite(convId: string): boolean {
    return this.favorites.includes(convId);
  }

  // Récupérer toutes les conversations favorites (retourne les IDs)
  getFavorites(): string[] {
    return [...this.favorites];
  }

  // Compter le nombre de favoris
  getFavoritesCount(): number {
    return this.favorites.length;
  }

  // Vider tous les favoris
  clearAllFavorites(): void {
    this.favorites = [];
    this.saveFavorites();
  }

  // Récupérer les conversations favorites (avec les objets complets)
  getFavoriteConversations(allConversations: Conversation[]): Conversation[] {
    return allConversations.filter(conv => this.favorites.includes(conv.id));
  }
}