import { Injectable } from '@angular/core';

export interface FavoriteItem {
  id: string;
  title: string;
  content: string;
  type: 'question' | 'analysis' | 'visualization';
  createdAt: Date;
  pinned: boolean;
  conversationId?: string;
  messageIndex?: number;
}

@Injectable({
  providedIn: 'root'
})
export class FavoritesService {

  constructor() {}

  private getStorageKey(): string {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) return 'favorites_unknown';
    const user = JSON.parse(userStr);
    return `favorites_${user.username}`;
  }

  getFavorites(): FavoriteItem[] {
    const saved = localStorage.getItem(this.getStorageKey());
    return saved ? JSON.parse(saved) : [];
  }

  addFavorite(title: string, content: string, type: FavoriteItem['type'], conversationId?: string, messageIndex?: number): void {
    const favorites = this.getFavorites();
    const newFavorite: FavoriteItem = {
      id: Date.now().toString(),
      title,
      content,
      type,
      createdAt: new Date(),
      pinned: false,
      conversationId,
      messageIndex
    };
    favorites.unshift(newFavorite);
    localStorage.setItem(this.getStorageKey(), JSON.stringify(favorites));
  }

  removeFavorite(id: string): void {
    const favorites = this.getFavorites();
    const filtered = favorites.filter(f => f.id !== id);
    localStorage.setItem(this.getStorageKey(), JSON.stringify(filtered));
  }

  togglePin(id: string): void {
    const favorites = this.getFavorites();
    const index = favorites.findIndex(f => f.id === id);
    if (index !== -1) {
      favorites[index].pinned = !favorites[index].pinned;
      localStorage.setItem(this.getStorageKey(), JSON.stringify(favorites));
    }
  }

  isFavorite(conversationId: string): boolean {
    const favorites = this.getFavorites();
    return favorites.some(f => f.conversationId === conversationId);
  }

  getPinnedFavorites(): FavoriteItem[] {
    return this.getFavorites().filter(f => f.pinned);
  }
}