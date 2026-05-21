import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AdminDashboardComponent } from './admin-dashboard';
import { AuditService } from '../../services/services.admin/audit';
import { AdminPinnedService } from '../../services/services.admin/épingler.admin';
import { AdminExportService } from '../../services/services.admin/export.admin';
import { AdminFavoritesService } from '../../services/services.admin/favoris.admin';

class MockAuditService {
  logAction() {}
  logQuestion() {}
}

class MockPinnedService {
  loadPinned() {}
  isPinned() {
    return false;
  }
  togglePinned() {}
}

class MockExportService {
  exportConversation() {}
}

class MockFavoritesService {
  loadFavorites() {}
  getFavorites() {
    return [];
  }
  isFavorite() {
    return false;
  }
  toggleFavorite() {}
}

describe('AdminDashboardComponent', () => {
  let component: AdminDashboardComponent;
  let fixture: ComponentFixture<AdminDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminDashboardComponent, RouterTestingModule],
      providers: [
        { provide: AuditService, useClass: MockAuditService },
        { provide: AdminPinnedService, useClass: MockPinnedService },
        { provide: AdminExportService, useClass: MockExportService },
        { provide: AdminFavoritesService, useClass: MockFavoritesService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboardComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
