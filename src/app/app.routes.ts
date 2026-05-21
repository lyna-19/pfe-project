import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login';
import { RoleSelectionComponent } from './pages/role-selection/role-selection';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard';
import { UserDashboardComponent } from './pages/user-dashboard/user-dashboard';
import { LogoutComponent } from './logout/logout';
export const routes: Routes = [
  { path: '', redirectTo: '/role-selection', pathMatch: 'full' },
  { path: 'role-selection', component: RoleSelectionComponent },
  { path: 'login', component: LoginComponent },
  { path: 'admin', component: AdminDashboardComponent },
  { path: 'dashboard', component: UserDashboardComponent },
  { path: '**', redirectTo: '/role-selection' },
  { path: 'logout', component: LogoutComponent },
];