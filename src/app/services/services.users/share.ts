import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ShareService {

  // Partager par email - CORRIGÉ
  shareByEmail(email: string, title: string, content: string) {
    const subject = encodeURIComponent(`📊 Analyse BI: ${title}`);
    const body = encodeURIComponent(
      `Bonjour,\n\n` +
      `Je partage avec vous cette analyse :\n\n` +
      `"${content}"\n\n` +
      `---\n` +
      `Consultez cette analyse sur VALUE Smart BI\n` +
      `${window.location.href}\n\n` +
      `Cordialement,\n` +
      `L'équipe VALUE Smart BI`
    );
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  }

  // Partager sur Microsoft Teams - CORRIGÉ avec contenu pré-rempli
  shareByTeams(title: string, content: string) {
    // Créer un message formaté pour Teams
    const message = {
      title: title,
      text: content,
      url: window.location.href,
      summary: `Analyse BI: ${title}`
    };
    
    // Encoder le message pour l'URL
    const encodedMessage = encodeURIComponent(
      `📊 *${message.title}*\n\n` +
      `${message.text}\n\n` +
      `🔗 Lien : ${message.url}\n\n` +
      `---\nEnvoyé depuis VALUE Smart BI`
    );
    
    // Ouvrir Teams avec le message pré-rempli
    window.open(`https://teams.microsoft.com/l/chat/0/0?users=&message=${encodedMessage}`, '_blank');
  }

  // Partager sur WhatsApp - CORRIGÉ
  shareByWhatsApp(title: string, content: string) {
    const text = encodeURIComponent(
      `📊 *${title}*\n\n` +
      `${content}\n\n` +
      `🔗 ${window.location.href}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  // Partager sur LinkedIn - CORRIGÉ
  shareByLinkedIn(title: string, content: string) {
    const url = encodeURIComponent(window.location.href);
    const summary = encodeURIComponent(`${title}: ${content.substring(0, 200)}`);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}&summary=${summary}`, '_blank');
  }

  // Copier le lien - CORRIGÉ avec retour visuel
  copyLink(link: string): Promise<boolean> {
    return navigator.clipboard.writeText(link).then(() => {
      return true;
    }).catch(() => {
      return false;
    });
  }

  // Générer un lien de partage
  generateShareLink(title: string, content: string): string {
    const shareId = Date.now().toString();
    const link = `${window.location.origin}/shared/${shareId}`;
    
    const shares = JSON.parse(localStorage.getItem('shared_items') || '[]');
    shares.unshift({ 
      id: shareId, 
      title, 
      content, 
      createdAt: new Date() 
    });
    localStorage.setItem('shared_items', JSON.stringify(shares));
    
    return link;
  }

  // Partager via l'API native du navigateur (pour mobile)
  shareNative(title: string, content: string) {
    if (navigator.share) {
      navigator.share({
        title: title,
        text: content,
        url: window.location.href
      }).catch(err => console.log('Erreur de partage:', err));
    } else {
      this.copyLink(window.location.href);
    }
  }
}