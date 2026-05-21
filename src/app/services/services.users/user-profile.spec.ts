import { TestBed } from '@angular/core/testing';
import { UserProfileService } from './user-profile';

describe('UserProfileService', () => {
  let service: UserProfileService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UserProfileService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should get current user', () => {
    // Simulation d'un utilisateur dans localStorage
    const mockUser = { id: 1, username: 'testuser', role: 'user' };
    localStorage.setItem('currentUser', JSON.stringify(mockUser));
    
    const user = service.getCurrentUser();
    expect(user).toEqual(mockUser);
    
    localStorage.removeItem('currentUser');
  });

  it('should get profile', () => {
    const mockUser = { id: 1, username: 'testuser', role: 'user' };
    localStorage.setItem('currentUser', JSON.stringify(mockUser));
    
    const profile = service.getProfile();
    expect(profile).toBeTruthy();
    expect(profile?.username).toBe('testuser');
    
    localStorage.removeItem('currentUser');
  });

  it('should update profile', () => {
    const mockUser = { id: 1, username: 'testuser', role: 'user' };
    localStorage.setItem('currentUser', JSON.stringify(mockUser));
    
    const newProfile = {
      username: 'testuser',
      email: 'newemail@test.com',
      fullName: 'New Name',
      preferences: { theme: 'dark', notifications: false }
    };
    
    service.updateProfile(newProfile);
    const saved = localStorage.getItem(`profile_testuser`);
    expect(saved).toBeTruthy();
    
    localStorage.removeItem('currentUser');
    localStorage.removeItem(`profile_testuser`);
  });

  it('should update password', () => {
    // Créer un compte de test
    const mockAccounts = [
      { id: 1, username: 'testuser', password: btoa('oldpass' + 'VALUE_SALT_2024'), role: 'user' }
    ];
    localStorage.setItem('userAccounts', JSON.stringify(mockAccounts));
    
    const mockUser = { id: 1, username: 'testuser', role: 'user' };
    localStorage.setItem('currentUser', JSON.stringify(mockUser));
    
    const result = service.updatePassword('oldpass', 'newpass');
    expect(result.success).toBe(true);
    
    localStorage.removeItem('userAccounts');
    localStorage.removeItem('currentUser');
  });
});