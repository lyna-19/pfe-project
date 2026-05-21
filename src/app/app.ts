import { Component, HostListener } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuditService } from './services/services.admin/audit';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent {

  constructor(private auditService: AuditService) {}

  // ✅ IMPORTANT : ferme session si onglet fermé / refresh
  @HostListener('window:beforeunload', ['$event'])
  handleBeforeUnload(event: any) {
    this.auditService.endSession();
  }
}