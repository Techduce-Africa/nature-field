import { SEED_DISTRIBUTORS, SEED_PROFILE, SEED_STAFF_USERS } from '../data/mockData';
import { IAuthService } from './contracts';
import {
  clearDemoSession,
  createDefaultDemoSession,
  loadDemoSession,
  resolveBrowserStorage,
  saveDemoSession,
  StorageLike,
} from './storage';
import { ActiveRole, DemoPersonaPreset, DemoSession } from '../types';

export class DemoAuthAdapter implements IAuthService {
  private readonly storage: StorageLike;
  private readonly delayMs: number;

  constructor(storage: StorageLike = resolveBrowserStorage(), delayMs = 140) {
    this.storage = storage;
    this.delayMs = delayMs;
  }

  private async simulateLatency(): Promise<void> {
    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }
  }

  getSession(): DemoSession {
    return loadDemoSession(this.storage);
  }

  async loginCustomer(identifier: string, password: string): Promise<DemoSession> {
    await this.simulateLatency();
    const idClean = identifier.trim();
    const passClean = password.trim();
    if (!idClean || !passClean) {
      throw new Error('Demo Mode requires any non-empty email/username and password.');
    }

    const session: DemoSession = {
      version: 2,
      isAuthenticated: true,
      role: 'customer',
      displayName: idClean.includes('@') ? SEED_PROFILE.fullName : idClean,
      identifier: idClean,
      loggedInAt: new Date().toISOString(),
    };
    return saveDemoSession(session, this.storage);
  }

  async registerCustomer(
    fullName: string,
    email: string,
    _phone: string,
    password: string
  ): Promise<DemoSession> {
    await this.simulateLatency();
    if (!fullName.trim() || !email.trim() || !password.trim()) {
      throw new Error('Name, email, and password are required to create a demo customer session.');
    }
    const session: DemoSession = {
      version: 2,
      isAuthenticated: true,
      role: 'customer',
      displayName: fullName.trim(),
      identifier: email.trim(),
      loggedInAt: new Date().toISOString(),
    };
    return saveDemoSession(session, this.storage);
  }

  async loginDistributor(
    identifier: string,
    password: string,
    personaDistributorId = 'dist-001'
  ): Promise<DemoSession> {
    await this.simulateLatency();
    const idClean = identifier.trim();
    const passClean = password.trim();
    if (!idClean || !passClean) {
      throw new Error('Enter any non-empty partner email/code and password to start a demo session.');
    }

    const dist =
      SEED_DISTRIBUTORS.find((d) => d.id === personaDistributorId) ?? SEED_DISTRIBUTORS[0];
    const role: ActiveRole =
      dist.status === 'Pending KYC' ? 'distributor_applicant' : 'approved_distributor';

    const session: DemoSession = {
      version: 2,
      isAuthenticated: true,
      role,
      displayName: `${dist.name} (${dist.businessName})`,
      identifier: idClean,
      activeDistributorId: dist.id,
      loggedInAt: new Date().toISOString(),
    };
    return saveDemoSession(session, this.storage);
  }

  async loginStaff(
    identifier: string,
    password: string,
    staffRole: Extract<ActiveRole, 'ops_staff' | 'kyc_reviewer' | 'finance_reviewer' | 'admin'>
  ): Promise<DemoSession> {
    await this.simulateLatency();
    const idClean = identifier.trim();
    const passClean = password.trim();
    if (!idClean || !passClean) {
      throw new Error('Enter any non-empty staff email/username and password for Demo Admin access.');
    }

    const staffMap: Record<typeof staffRole, { name: string; staffId: string }> = {
      ops_staff: { name: SEED_STAFF_USERS[0].name, staffId: SEED_STAFF_USERS[0].id },
      kyc_reviewer: { name: SEED_STAFF_USERS[2].name, staffId: SEED_STAFF_USERS[2].id },
      finance_reviewer: { name: SEED_STAFF_USERS[3].name, staffId: SEED_STAFF_USERS[3].id },
      admin: { name: 'Executive Super Admin', staffId: 'stf-admin' },
    };
    const picked = staffMap[staffRole];

    const session: DemoSession = {
      version: 2,
      isAuthenticated: true,
      role: staffRole,
      displayName: picked.name,
      identifier: idClean,
      staffUserId: picked.staffId,
      loggedInAt: new Date().toISOString(),
    };
    return saveDemoSession(session, this.storage);
  }

  async switchDemoPersona(preset: DemoPersonaPreset): Promise<DemoSession> {
    await this.simulateLatency();
    return this.selectDemoPersona(preset);
  }

  selectDemoPersona(preset: DemoPersonaPreset): DemoSession {
    if (preset === 'public_visitor') {
      return clearDemoSession(this.storage);
    }
    if (preset === 'customer') {
      return saveDemoSession(
        {
          version: 2,
          isAuthenticated: true,
          role: 'customer',
          displayName: SEED_PROFILE.fullName,
          identifier: SEED_PROFILE.email,
          loggedInAt: new Date().toISOString(),
        },
        this.storage
      );
    }
    if (preset === 'dist_active' || preset === 'dist_pending_kyc' || preset === 'dist_suspended') {
      const id =
        preset === 'dist_active'
          ? 'dist-001'
          : preset === 'dist_pending_kyc'
            ? 'dist-003'
            : 'dist-004';
      const dist = SEED_DISTRIBUTORS.find((d) => d.id === id) ?? SEED_DISTRIBUTORS[0];
      return saveDemoSession(
        {
          version: 2,
          isAuthenticated: true,
          role: dist.status === 'Pending KYC' ? 'distributor_applicant' : 'approved_distributor',
          displayName: `${dist.name} (${dist.businessName})`,
          identifier: dist.distributorCode,
          activeDistributorId: dist.id,
          loggedInAt: new Date().toISOString(),
        },
        this.storage
      );
    }

    const roleMap: Record<
      Extract<DemoPersonaPreset, 'staff_ops' | 'staff_kyc' | 'staff_finance' | 'staff_admin'>,
      { role: Extract<ActiveRole, 'ops_staff' | 'kyc_reviewer' | 'finance_reviewer' | 'admin'>; name: string; email: string; staffId: string }
    > = {
      staff_ops: {
        role: 'ops_staff',
        name: SEED_STAFF_USERS[0].name,
        email: SEED_STAFF_USERS[0].email,
        staffId: SEED_STAFF_USERS[0].id,
      },
      staff_kyc: {
        role: 'kyc_reviewer',
        name: SEED_STAFF_USERS[2].name,
        email: SEED_STAFF_USERS[2].email,
        staffId: SEED_STAFF_USERS[2].id,
      },
      staff_finance: {
        role: 'finance_reviewer',
        name: SEED_STAFF_USERS[3].name,
        email: SEED_STAFF_USERS[3].email,
        staffId: SEED_STAFF_USERS[3].id,
      },
      staff_admin: {
        role: 'admin',
        name: 'Executive Super Admin',
        email: 'admin@naturefield.example',
        staffId: 'stf-admin',
      },
    };
    const chosen = roleMap[preset];
    return saveDemoSession(
      {
        version: 2,
        isAuthenticated: true,
        role: chosen.role,
        displayName: chosen.name,
        identifier: chosen.email,
        staffUserId: chosen.staffId,
        loggedInAt: new Date().toISOString(),
      },
      this.storage
    );
  }

  async logout(): Promise<DemoSession> {
    await this.simulateLatency();
    clearDemoSession(this.storage);
    return createDefaultDemoSession();
  }
}
