import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-role-selection',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './role-selection.html',
  styleUrls: ['./role-selection.css']
})
export class RoleSelectionComponent {
  constructor(private router: Router) {}

  selectRole(role: string) {
    // On ne stocke plus le rôle dans localStorage
    // Le rôle viendra du backend après connexion
    this.router.navigate(['/login']);
  }
}