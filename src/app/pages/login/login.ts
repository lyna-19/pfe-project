import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {

  username: string = '';
  password: string = '';
  errorMessage: string = '';
  showPassword: boolean = false;
  isLoading: boolean = false;

  values = [
    { label: 'Engagement', icon: 'heart', color: '#E8862A', bg: 'rgba(232,134,42,0.15)' },
    { label: 'Imagination', icon: 'bulb', color: '#3b7fe8', bg: 'rgba(59,127,232,0.15)' },
    { label: 'Éthique', icon: 'shield', color: '#22c55e', bg: 'rgba(34,197,94,0.15)' },
    { label: 'Excellence', icon: 'star', color: '#E8862A', bg: 'rgba(232,134,42,0.15)' },
  ];

  constructor(
    private router: Router,
    private authService: AuthService
  ) {}

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  login() {
    if (!this.username || !this.password) {
      this.errorMessage = 'Veuillez remplir tous les champs';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    console.log('Tentative de connexion - Username:', this.username);

    this.authService.login(this.username, this.password).subscribe({
      next: (response) => {
        this.isLoading = false;
        console.log('Connexion réussie:', response);
        
        // Redirection selon le rôle
        if (response.user.role === 'ADMIN') {
          console.log('Redirection vers /admin');
          this.router.navigate(['/admin']);
        } else {
          console.log('Redirection vers /dashboard');
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Erreur de connexion:', err);
        this.errorMessage = err.error?.error || 'Identifiants invalides';
      }
    });
  }
}