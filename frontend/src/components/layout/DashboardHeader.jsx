import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  Calendar,
  ClipboardList,
  FileText,
  History,
  LayoutDashboard,
  Menu,
  PlusCircle,
  ScanSearch,
  Search,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CommandSearch } from '@/components/common/command-search';
import { USER_ROLES } from '@/domain/opportunity';
import { useApp } from '@/app/providers/AppProvider';

export function DashboardHeader({ title, subtitle, onOpenMobileSidebar }) {
  const { user, verifiedRole, analyses, adminOverview } = useApp();
  const [searchText, setSearchText] = useState('');
  const navigate = useNavigate();

  const alertItems =
    verifiedRole === USER_ROLES.ADMIN
      ? (adminOverview?.analyses || []).filter((a) => a.riskScore >= 61).slice(0, 4)
      : verifiedRole === USER_ROLES.STUDENT
      ? analyses.filter((a) => a.riskScore >= 61).slice(0, 4)
      : [];

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const profileRoute =
    verifiedRole === USER_ROLES.ADMIN
      ? '/admin/profile'
      : verifiedRole === USER_ROLES.RECRUITER
      ? '/recruiter/profile'
      : '/settings';

  const commandItems = useMemo(() => {
    if (verifiedRole === USER_ROLES.ADMIN) {
      return [
        {
          id: 'adm-overview',
          title: 'Admin Overview',
          subtitle: 'Platform totals & analytics',
          section: 'Admin Console',
          icon: <LayoutDashboard className="w-4 h-4" />,
          action: () => navigate('/admin/dashboard'),
        },
        {
          id: 'adm-users',
          title: 'User Management',
          subtitle: 'Manage student & recruiter accounts',
          section: 'Admin Console',
          icon: <Users className="w-4 h-4" />,
          action: () => navigate('/admin/users'),
        },
        {
          id: 'adm-reports',
          title: 'Scam Reports',
          subtitle: 'Moderate user incident reports',
          section: 'Admin Console',
          icon: <ShieldAlert className="w-4 h-4" />,
          action: () => navigate('/admin/reports'),
        },
        {
          id: 'adm-listings',
          title: 'Job Listings Monitor',
          subtitle: 'Review recruiter job postings',
          section: 'Admin Console',
          icon: <ClipboardList className="w-4 h-4" />,
          action: () => navigate('/admin/listings'),
        },
      ];
    }

    if (verifiedRole === USER_ROLES.RECRUITER) {
      return [
        {
          id: 'rec-overview',
          title: 'Recruiter Overview',
          subtitle: 'Company & listing summary',
          section: 'Recruiter Portal',
          icon: <LayoutDashboard className="w-4 h-4" />,
          action: () => navigate('/recruiter/dashboard'),
        },
        {
          id: 'rec-submit',
          title: 'Submit Job Listing',
          subtitle: 'Post a new opportunity for review',
          section: 'Recruiter Portal',
          icon: <PlusCircle className="w-4 h-4" />,
          action: () => navigate('/recruiter/submit'),
        },
        {
          id: 'rec-listings',
          title: 'Manage Listings',
          subtitle: 'View status & edit listings',
          section: 'Recruiter Portal',
          icon: <ClipboardList className="w-4 h-4" />,
          action: () => navigate('/recruiter/listings'),
        },
        {
          id: 'rec-profile',
          title: 'Profile & Company Info',
          subtitle: 'Update recruiter and company details',
          section: 'Recruiter Portal',
          icon: <Settings className="w-4 h-4" />,
          action: () => navigate('/recruiter/profile'),
        },
      ];
    }

    const navItems = [
      {
        id: 'nav-overview',
        title: 'Overview',
        subtitle: 'Dashboard metrics & risk distribution',
        section: 'Navigation',
        icon: <LayoutDashboard className="w-4 h-4" />,
        shortcut: 'G O',
        action: () => navigate('/student/dashboard'),
      },
      {
        id: 'nav-analyze',
        title: 'Check a Job',
        subtitle: 'Run AI fraud risk detection',
        section: 'Navigation',
        icon: <ScanSearch className="w-4 h-4" />,
        shortcut: 'G A',
        action: () => navigate('/analyze'),
      },
      {
        id: 'nav-history',
        title: 'Scan History',
        subtitle: 'Browse previously checked jobs',
        section: 'Navigation',
        icon: <History className="w-4 h-4" />,
        action: () => navigate('/history'),
      },
      {
        id: 'nav-saved',
        title: 'Saved Jobs',
        subtitle: 'View saved opportunities & URLs',
        section: 'Navigation',
        icon: <Bookmark className="w-4 h-4" />,
        action: () => navigate('/saved'),
      },
      {
        id: 'nav-report',
        title: 'Report a Scam',
        subtitle: 'Submit suspicious postings & evidence',
        section: 'Navigation',
        icon: <ShieldAlert className="w-4 h-4" />,
        action: () => navigate('/report'),
      },
      {
        id: 'nav-settings',
        title: 'Profile',
        subtitle: 'Account details, password, preferences',
        section: 'Navigation',
        icon: <Settings className="w-4 h-4" />,
        action: () => navigate('/settings'),
      },
    ];

    const reportItems = analyses.slice(0, 5).map((a) => ({
      id: `rep-${a.id}`,
      title: a.input.jobTitle,
      subtitle: `${a.input.companyName} • Score ${a.riskScore}/100 (${a.riskLevel})`,
      section: 'Recent Scans',
      icon: <FileText className="w-4 h-4" />,
      action: () => navigate(`/results/${a.id}`),
    }));

    return [...navItems, ...reportItems];
  }, [verifiedRole, analyses, navigate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    if (verifiedRole === USER_ROLES.STUDENT) {
      navigate(`/history?q=${encodeURIComponent(searchText.trim())}`);
    }
    setSearchText('');
  };

  return (
    <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-[#8F9FA6]/16 bg-[#080B0E]/92 backdrop-blur-xl flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open menu"
          className="lg:hidden p-2 rounded-md text-[#8F9FA6] hover:text-[#F2F6F5] hover:bg-[#141B22]"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-display font-semibold text-[#F2F6F5] truncate">
            {title || `Welcome back, ${user.fullName.split(' ')[0]}`}
          </h1>
          {subtitle && (
            <p className="text-xs text-[#8F9FA6] truncate hidden sm:block">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <div className="hidden lg:block">
          <CommandSearch items={commandItems} />
        </div>

        {verifiedRole === USER_ROLES.STUDENT && (
          <form onSubmit={handleSearchSubmit} className="relative hidden md:block lg:hidden w-48">
            <Search className="w-3.5 h-3.5 text-[#8F9FA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search scans..."
              className="w-full h-9 pl-8 pr-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/20 text-xs text-[#F2F6F5] placeholder:text-[#586972] focus:outline-none focus:border-[#2EF2B8]"
            />
          </form>
        )}

        <div className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0E1318] border border-[#8F9FA6]/16 text-xs text-[#8F9FA6]">
          <Calendar className="w-3.5 h-3.5 text-[#2EF2B8]" />
          <span>{todayLabel}</span>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Notifications"
              className="relative p-2 rounded-md bg-[#0E1318] hover:bg-[#141B22] border border-[#8F9FA6]/18 text-[#8F9FA6] hover:text-[#F2F6F5] transition-colors focus:outline-none"
            >
              <Bell className="w-4 h-4" />
              {alertItems.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF4D6A]" />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-80 bg-[#0E1318] border-[#8F9FA6]/25 text-[#F2F6F5] p-2"
          >
            <DropdownMenuLabel className="flex items-center justify-between text-xs font-semibold text-[#F2F6F5]">
              <span>High-Risk Alerts</span>
              <span className="text-[11px] font-mono text-[#FF4D6A]">
                {alertItems.length} flagged
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-[#8F9FA6]/15" />
            {alertItems.length === 0 ? (
              <div className="py-4 text-center text-xs text-[#8F9FA6]">
                No high-risk scan alerts right now.
              </div>
            ) : (
              alertItems.map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  onClick={() =>
                    navigate(
                      verifiedRole === USER_ROLES.ADMIN ? '/admin/listings' : `/results/${item.id}`
                    )
                  }
                  className="flex items-start gap-2.5 p-2 rounded-md cursor-pointer focus:bg-[#141B22]"
                >
                  <ShieldAlert className="w-4 h-4 text-[#FF4D6A] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#F2F6F5] truncate">
                      {item.input.jobTitle}
                    </p>
                    <p className="text-[11px] text-[#8F9FA6] truncate">
                      {item.input.companyName} • Score {item.riskScore}/100
                    </p>
                  </div>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <Link to={profileRoute} title={`${user.fullName} (${verifiedRole || 'guest'})`}>
          <Avatar className="w-9 h-9 rounded-md border border-[#2EF2B8]/40">
            <AvatarFallback className="rounded-md bg-[#2EF2B8] text-xs font-bold text-[#080B0E]">
              {user.avatarInitials}
            </AvatarFallback>
          </Avatar>
        </Link>
      </div>
    </header>
  );
}
