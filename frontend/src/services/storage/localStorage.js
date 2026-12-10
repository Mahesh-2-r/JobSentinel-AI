import { INITIAL_ANALYSES, INITIAL_SETTINGS, INITIAL_USER } from '@/domain/mockData';
import { LISTING_STATUSES, USER_ROLES } from '@/domain/opportunity';
import { getInitials } from '@/lib/formatters';
import { evaluateOpportunityRisk } from '@/features/analyze/services/scoringEngine';

const KEYS = {
  ACCOUNTS: 'scamshield_accounts_v4',
  SESSION: 'scamshield_session_v4',
  WORKSPACE_PREFIX: 'scamshield_workspace_v4:',
  LISTINGS: 'scamshield_recruiter_listings_v4',
};

const SEEDED_ACCOUNTS = [
  {
    ...INITIAL_USER,
    roleType: USER_ROLES.STUDENT,
    password: 'DemoPass#2026',
    status: 'Active',
  },
  {
    id: 'usr-recruiter-01',
    fullName: 'Ananya Verma',
    email: 'talent@northstarfintech.com',
    companyName: 'Northstar FinTech Labs',
    companyWebsite: 'https://northstarfintech.example.com',
    role: 'Technical Recruiter',
    institution: 'Northstar FinTech Labs',
    roleType: USER_ROLES.RECRUITER,
    password: 'Recruit#2026',
    avatarInitials: 'AV',
    plan: 'Recruiter Portal',
    joinedAt: '2026-10-18',
    status: 'Active',
  },
  {
    id: 'usr-admin-01',
    fullName: 'Vikram Rao',
    email: 'admin@scamshield.ai',
    role: 'Security Administrator',
    institution: 'ScamShield Security Team',
    roleType: USER_ROLES.ADMIN,
    password: 'AdminShield#2026',
    avatarInitials: 'VR',
    plan: 'Platform Admin Console',
    joinedAt: '2026-09-01',
    status: 'Active',
  },
];

const SEEDED_LISTINGS = [
  {
    id: 'lst-2001',
    recruiterId: 'usr-recruiter-01',
    recruiterName: 'Ananya Verma',
    recruiterEmail: 'talent@northstarfintech.com',
    companyName: 'Northstar FinTech Labs',
    companyWebsite: 'https://northstarfintech.example.com',
    jobTitle: 'Frontend Engineering Intern (React & TypeScript)',
    jobType: 'Internship',
    workMode: 'Hybrid',
    jobLocation: 'Hyderabad, India',
    salaryAmount: '30,000 INR',
    paymentFrequency: 'Monthly',
    workHours: '40 hrs/week',
    applicationUrl: 'https://northstarfintech.example.com/careers/frontend-intern',
    jobDescription:
      'Collaborate with senior web engineers on React UI components, accessibility audits, and automated tests. Selection includes a coding assessment and two technical interviews.',
    applicationRequirements: 'Resume and GitHub portfolio link. No fees required.',
    status: LISTING_STATUSES.ACTIVE,
    moderationNote: 'Listing published by administrator review.',
    heuristicRiskScore: 4,
    createdAt: '2026-12-06T10:00:00.000Z',
    updatedAt: '2026-12-06T12:15:00.000Z',
  },
  {
    id: 'lst-2002',
    recruiterId: 'usr-recruiter-01',
    recruiterName: 'Ananya Verma',
    recruiterEmail: 'talent@northstarfintech.com',
    companyName: 'Northstar FinTech Labs',
    companyWebsite: 'https://northstarfintech.example.com',
    jobTitle: 'Backend API Intern (Python / FastAPI)',
    jobType: 'Internship',
    workMode: 'Remote',
    jobLocation: 'Remote (India)',
    salaryAmount: '32,000 INR',
    paymentFrequency: 'Monthly',
    workHours: '40 hrs/week',
    applicationUrl: 'https://northstarfintech.example.com/careers/fastapi-intern',
    jobDescription:
      'Build REST endpoints, schema validation, and unit tests for internal analytics tooling. Structured mentorship and two technical interviews.',
    applicationRequirements: 'Resume and sample Python repository.',
    status: LISTING_STATUSES.PENDING,
    moderationNote: 'Awaiting administrator listing review.',
    heuristicRiskScore: 4,
    createdAt: '2026-12-09T09:30:00.000Z',
    updatedAt: '2026-12-09T09:30:00.000Z',
  },
];

function safeRead(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeEmail(email = '') {
  return email.trim().toLowerCase();
}

function createEmptyWorkspace() {
  return {
    analyses: [],
    savedIds: [],
    reports: [],
    settings: { ...INITIAL_SETTINGS },
  };
}

function createDefaultStudentWorkspace() {
  return {
    analyses: [...INITIAL_ANALYSES],
    savedIds: ['scn-1042', 'scn-1041'],
    reports: [],
    settings: { ...INITIAL_SETTINGS },
  };
}

function ensureAccountsInitialized() {
  const existing = safeRead(KEYS.ACCOUNTS, null);
  if (Array.isArray(existing) && existing.length > 0) return existing;
  safeWrite(KEYS.ACCOUNTS, SEEDED_ACCOUNTS);
  return SEEDED_ACCOUNTS;
}

function ensureListingsInitialized() {
  const existing = safeRead(KEYS.LISTINGS, null);
  if (Array.isArray(existing)) return existing;
  safeWrite(KEYS.LISTINGS, SEEDED_LISTINGS);
  return SEEDED_LISTINGS;
}

export const storageService = {
  loadAccounts() {
    return ensureAccountsInitialized();
  },

  findAccountByEmail(email) {
    const target = normalizeEmail(email);
    const accounts = ensureAccountsInitialized();
    return accounts.find((acc) => normalizeEmail(acc.email) === target) || null;
  },

  findAccountById(userId) {
    const accounts = ensureAccountsInitialized();
    return accounts.find((acc) => acc.id === userId) || null;
  },

  /**
   * Resolves the session cleanly against the authoritative account store so
   * client-side edits to cached role strings cannot elevate privileges.
   */
  loadVerifiedSession() {
    const accounts = ensureAccountsInitialized();
    const saved = safeRead(KEYS.SESSION, null);
    if (saved && saved.isAuthenticated === false) {
      return { isAuthenticated: false, userId: null, role: null, mode: 'signed_out' };
    }
    if (saved && saved.userId) {
      const account = accounts.find((a) => a.id === saved.userId);
      if (account && account.status !== 'Suspended') {
        return {
          isAuthenticated: true,
          userId: account.id,
          role: account.roleType,
          mode: saved.mode || 'local-auth',
        };
      }
      return { isAuthenticated: false, userId: null, role: null, mode: 'signed_out' };
    }

    // Default first-visit student demo session so direct /analyze links remain testable
    const defaultStudent = accounts.find((a) => a.roleType === USER_ROLES.STUDENT) || accounts[0];
    const initial = {
      isAuthenticated: true,
      userId: defaultStudent.id,
      role: defaultStudent.roleType,
      mode: 'demo',
    };
    safeWrite(KEYS.SESSION, initial);
    return initial;
  },

  saveSession(session) {
    safeWrite(KEYS.SESSION, session);
  },

  loadWorkspace(userId) {
    if (!userId) return createEmptyWorkspace();
    const key = `${KEYS.WORKSPACE_PREFIX}${userId}`;
    const existing = safeRead(key, null);
    if (existing && Array.isArray(existing.analyses)) {
      return {
        analyses: existing.analyses || [],
        savedIds: Array.isArray(existing.savedIds) ? existing.savedIds : [],
        reports: Array.isArray(existing.reports) ? existing.reports : [],
        settings: existing.settings
          ? { ...INITIAL_SETTINGS, ...existing.settings }
          : { ...INITIAL_SETTINGS },
      };
    }

    const seed =
      userId === INITIAL_USER.id ? createDefaultStudentWorkspace() : createEmptyWorkspace();
    safeWrite(key, seed);
    return seed;
  },

  saveWorkspace(userId, workspace) {
    if (!userId) return;
    safeWrite(`${KEYS.WORKSPACE_PREFIX}${userId}`, workspace);
  },

  authenticateAccount({ email, password, expectedPortalRole }) {
    const target = normalizeEmail(email);
    const accounts = ensureAccountsInitialized();
    const match = accounts.find((acc) => normalizeEmail(acc.email) === target);

    if (!match) {
      throw new Error('Invalid email or password.');
    }
    if (match.status === 'Suspended') {
      throw new Error('This account has been suspended by an administrator.');
    }
    if (match.password !== password) {
      throw new Error('Invalid email or password.');
    }

    // Never trust client UI tab over authoritative stored role
    if (expectedPortalRole && match.roleType !== expectedPortalRole) {
      const roleLabels = {
        [USER_ROLES.ADMIN]: 'Admin',
        [USER_ROLES.STUDENT]: 'Student/User',
        [USER_ROLES.RECRUITER]: 'Recruiter',
      };
      throw new Error(
        `Access denied for the ${roleLabels[expectedPortalRole] || expectedPortalRole} portal. This account belongs to the ${roleLabels[match.roleType]} role.`
      );
    }

    const session = {
      isAuthenticated: true,
      userId: match.id,
      role: match.roleType,
      mode: 'local-auth',
    };
    safeWrite(KEYS.SESSION, session);
    return { account: match, session };
  },

  registerAccount({ roleType, fullName, companyName, email, password }) {
    if (roleType === USER_ROLES.ADMIN) {
      throw new Error(
        'Administrator accounts cannot be created through public registration.'
      );
    }
    if (roleType !== USER_ROLES.STUDENT && roleType !== USER_ROLES.RECRUITER) {
      throw new Error('Invalid registration role requested.');
    }

    const target = normalizeEmail(email);
    const accounts = ensureAccountsInitialized();
    if (accounts.some((acc) => normalizeEmail(acc.email) === target)) {
      throw new Error('An account with this email already exists. Please sign in.');
    }

    const userId = `usr-${roleType.slice(0, 3)}-${Date.now().toString(36)}`;
    const cleanName = fullName.trim();
    const cleanCompany = (companyName || '').trim();

    const newAccount = {
      id: userId,
      fullName: cleanName,
      email: email.trim(),
      password,
      roleType,
      companyName: roleType === USER_ROLES.RECRUITER ? cleanCompany : undefined,
      companyWebsite: '',
      role: roleType === USER_ROLES.RECRUITER ? 'Recruiter' : 'Student / Job Seeker',
      institution: roleType === USER_ROLES.RECRUITER ? cleanCompany : 'Independent Applicant',
      avatarInitials: getInitials(cleanName),
      plan: roleType === USER_ROLES.RECRUITER ? 'Recruiter Portal' : 'Student Workspace',
      joinedAt: new Date().toISOString().slice(0, 10),
      status: 'Active',
    };

    safeWrite(KEYS.ACCOUNTS, [...accounts, newAccount]);

    const emptyWorkspace = createEmptyWorkspace();
    safeWrite(`${KEYS.WORKSPACE_PREFIX}${userId}`, emptyWorkspace);

    const session = {
      isAuthenticated: true,
      userId,
      role: roleType,
      mode: 'local-auth',
    };
    safeWrite(KEYS.SESSION, session);

    return { account: newAccount, session, workspace: emptyWorkspace };
  },

  updateAccountProfile(userId, updates) {
    const accounts = ensureAccountsInitialized();
    if (updates.email) {
      const normalizedNext = normalizeEmail(updates.email);
      const duplicate = accounts.find(
        (acc) => acc.id !== userId && normalizeEmail(acc.email) === normalizedNext
      );
      if (duplicate) {
        throw new Error('That email address is already registered to another account.');
      }
    }

    // Never allow client profile update to escalate roleType
    const { roleType: _ignoredRole, id: _ignoredId, status: _ignoredStatus, ...safeUpdates } = updates;

    let updatedAccount = null;
    const nextAccounts = accounts.map((acc) => {
      if (acc.id !== userId) return acc;
      const nextName = safeUpdates.fullName !== undefined ? safeUpdates.fullName : acc.fullName;
      updatedAccount = {
        ...acc,
        ...safeUpdates,
        fullName: nextName,
        avatarInitials: getInitials(nextName),
      };
      return updatedAccount;
    });

    safeWrite(KEYS.ACCOUNTS, nextAccounts);
    return updatedAccount;
  },

  changeAccountPassword(userId, currentPassword, newPassword) {
    const accounts = ensureAccountsInitialized();
    const existing = accounts.find((acc) => acc.id === userId);
    if (!existing) throw new Error('Active user account could not be found.');
    if (existing.password !== currentPassword) {
      throw new Error('Current password is incorrect.');
    }
    const nextAccounts = accounts.map((acc) =>
      acc.id === userId ? { ...acc, password: newPassword } : acc
    );
    safeWrite(KEYS.ACCOUNTS, nextAccounts);
  },

  getPublicUser(account) {
    if (!account) return null;
    const { password: _omitted, ...publicFields } = account;
    return publicFields;
  },

  // ---------------- Recruiter Listing Persistence ----------------
  loadListingsForRecruiter(recruiterId) {
    if (!recruiterId) return [];
    return ensureListingsInitialized().filter((item) => item.recruiterId === recruiterId);
  },

  createRecruiterListing(recruiterAccount, listingInput) {
    const evaluation = evaluateOpportunityRisk({
      jobTitle: listingInput.jobTitle,
      jobType: listingInput.jobType,
      companyName: listingInput.companyName || recruiterAccount.companyName || '',
      companyWebsite: listingInput.companyWebsite || recruiterAccount.companyWebsite || '',
      jobLocation: listingInput.jobLocation,
      workMode: listingInput.workMode,
      recruiterName: recruiterAccount.fullName,
      recruiterEmail: recruiterAccount.email,
      recruiterContact: '',
      recruitmentPlatform: 'Company Career Page',
      applicationUrl: listingInput.applicationUrl,
      salaryAmount: listingInput.salaryAmount,
      paymentFrequency: listingInput.paymentFrequency,
      experienceRequired: listingInput.experienceRequired || '',
      workHours: listingInput.workHours,
      jobDescription: listingInput.jobDescription,
      applicationRequirements: listingInput.applicationRequirements,
      additionalNotes: '',
    });

    const newListing = {
      id: `lst-${Date.now().toString().slice(-6)}`,
      recruiterId: recruiterAccount.id,
      recruiterName: recruiterAccount.fullName,
      recruiterEmail: recruiterAccount.email,
      companyName: listingInput.companyName || recruiterAccount.companyName || '',
      companyWebsite: listingInput.companyWebsite || recruiterAccount.companyWebsite || '',
      jobTitle: listingInput.jobTitle.trim(),
      jobType: listingInput.jobType,
      workMode: listingInput.workMode,
      jobLocation: (listingInput.jobLocation || '').trim(),
      salaryAmount: (listingInput.salaryAmount || '').trim(),
      paymentFrequency: listingInput.paymentFrequency,
      workHours: (listingInput.workHours || '').trim(),
      applicationUrl: (listingInput.applicationUrl || '').trim(),
      jobDescription: listingInput.jobDescription.trim(),
      applicationRequirements: (listingInput.applicationRequirements || '').trim(),
      status: LISTING_STATUSES.PENDING,
      moderationNote: 'Submitted for administrator review.',
      heuristicRiskScore: evaluation.riskScore,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const all = ensureListingsInitialized();
    safeWrite(KEYS.LISTINGS, [newListing, ...all]);
    return newListing;
  },

  updateRecruiterListing(recruiterId, listingId, updates) {
    const all = ensureListingsInitialized();
    const target = all.find((l) => l.id === listingId);
    if (!target || target.recruiterId !== recruiterId) {
      throw new Error('Not authorized to modify this job listing.');
    }

    const updated = {
      ...target,
      ...updates,
      status: LISTING_STATUSES.PENDING,
      moderationNote: 'Updated by recruiter — awaiting review.',
      updatedAt: new Date().toISOString(),
    };

    const nextAll = all.map((l) => (l.id === listingId ? updated : l));
    safeWrite(KEYS.LISTINGS, nextAll);
    return updated;
  },

  deleteRecruiterListing(recruiterId, listingId) {
    const all = ensureListingsInitialized();
    const target = all.find((l) => l.id === listingId);
    if (!target || target.recruiterId !== recruiterId) {
      throw new Error('Not authorized to remove this listing.');
    }
    safeWrite(
      KEYS.LISTINGS,
      all.filter((l) => l.id !== listingId)
    );
  },

  // ---------------- Admin Authorized Operations ----------------
  loadAdminPlatformOverview(adminRole) {
    if (adminRole !== USER_ROLES.ADMIN) {
      throw new Error('Administrator authorization required.');
    }

    const accounts = ensureAccountsInitialized().map((a) => storageService.getPublicUser(a));
    const listings = ensureListingsInitialized();

    let allAnalyses = [];
    let allReports = [];

    accounts.forEach((acc) => {
      const ws = storageService.loadWorkspace(acc.id);
      ws.analyses.forEach((scan) => {
        allAnalyses.push({ ...scan, ownerId: acc.id, ownerEmail: acc.email, ownerName: acc.fullName });
      });
      ws.reports.forEach((rep) => {
        allReports.push({ ...rep, ownerId: acc.id, ownerEmail: acc.email, ownerName: acc.fullName });
      });
    });

    allAnalyses.sort((a, b) => new Date(b.analyzedAt) - new Date(a.analyzedAt));
    allReports.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

    const totalUsers = accounts.length;
    const totalStudents = accounts.filter((a) => a.roleType === USER_ROLES.STUDENT).length;
    const totalRecruiters = accounts.filter((a) => a.roleType === USER_ROLES.RECRUITER).length;
    const totalJobsScanned = allAnalyses.length;
    const genuinePredictions = allAnalyses.filter((a) => a.riskScore < 31).length;
    const fraudulentPredictions = allAnalyses.filter((a) => a.riskScore >= 61).length;
    const mediumPredictions = allAnalyses.filter((a) => a.riskScore >= 31 && a.riskScore < 61).length;
    const reportedScams = allReports.length;

    return {
      metrics: {
        totalUsers,
        totalStudents,
        totalRecruiters,
        totalJobsScanned,
        genuinePredictions,
        fraudulentPredictions,
        mediumPredictions,
        reportedScams,
      },
      users: accounts,
      analyses: allAnalyses,
      reports: allReports,
      listings,
    };
  },

  adminSetUserStatus(adminRole, targetUserId, nextStatus) {
    if (adminRole !== USER_ROLES.ADMIN) {
      throw new Error('Administrator authorization required.');
    }
    const accounts = ensureAccountsInitialized();
    const target = accounts.find((a) => a.id === targetUserId);
    if (!target) throw new Error('User account not found.');
    if (target.roleType === USER_ROLES.ADMIN) {
      throw new Error('Administrator account status cannot be suspended here.');
    }
    const nextAccounts = accounts.map((a) =>
      a.id === targetUserId ? { ...a, status: nextStatus } : a
    );
    safeWrite(KEYS.ACCOUNTS, nextAccounts);
  },

  adminUpdateReportStatus(adminRole, reportOwnerId, reportId, nextStatus) {
    if (adminRole !== USER_ROLES.ADMIN) {
      throw new Error('Administrator authorization required.');
    }
    const ws = storageService.loadWorkspace(reportOwnerId);
    const updatedReports = ws.reports.map((r) =>
      r.id === reportId ? { ...r, status: nextStatus, reviewedAt: new Date().toISOString() } : r
    );
    storageService.saveWorkspace(reportOwnerId, { ...ws, reports: updatedReports });
  },

  adminModerateListing(adminRole, listingId, nextStatus, moderationNote) {
    if (adminRole !== USER_ROLES.ADMIN) {
      throw new Error('Administrator authorization required.');
    }
    const all = ensureListingsInitialized();
    const nextAll = all.map((l) =>
      l.id === listingId
        ? {
            ...l,
            status: nextStatus,
            moderationNote: moderationNote || `Marked ${nextStatus} by Admin`,
            updatedAt: new Date().toISOString(),
          }
        : l
    );
    safeWrite(KEYS.LISTINGS, nextAll);
  },
};
