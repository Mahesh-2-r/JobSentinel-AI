import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  Calendar,
  FileText,
  History,
  LayoutDashboard,
  Menu,
  ScanSearch,
  Search,
  Settings,
  ShieldAlert,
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
import { useApp } from '@/app/providers/AppProvider';

export function DashboardHeader({ title, subtitle, onOpenMobileSidebar }) {
  const { user, analyses } = useApp();
  const [searchText, setSearchText] = useState('');
  const navigate = useNavigate();

  const highRiskItems = analyses.filter((a) => a.riskScore >= 61).slice(0, 4);
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const commandItems = useMemo(() => {
    const navItems = [
      {
        id: 'nav-overview',
        title: 'Security Overview',
        subtitle: 'Dashboard analytics & metrics',
        section: 'Navigation',
        icon: <LayoutDashboard className="w-4 h-4" />,
        shortcut: 'G O',
        action: () => navigate('/dashboard'),
      },
      {
        id: 'nav-analyze',
        title: 'Analyze Opportunity',
        subtitle: 'Run simulated fraud risk evaluation',
        section: 'Navigation',
        icon: <ScanSearch className="w-4 h-4" />,
        shortcut: 'G A',
        action: () => navigate('/analyze'),
      },
      {
        id: 'nav-history',
        title: 'Analysis History',
        subtitle: 'Browse stored risk assessments',
        section: 'Navigation',
        icon: <History className="w-4 h-4" />,
        action: () => navigate('/history'),
      },
      {
        id: 'nav-saved',
        title: 'Saved Opportunities',
        subtitle: 'View bookmarked reports',
        section: 'Navigation',
        icon: <Bookmark className="w-4 h-4" />,
        action: () => navigate('/saved'),
      },
      {
        id: 'nav-settings',
        title: 'Workspace Settings',
        subtitle: 'Profile, notifications, preferences',
        section: 'Navigation',
        icon: <Settings className="w-4 h-4" />,
        action: () => navigate('/settings'),
      },
    ];

    const reportItems = analyses.slice(0, 5).map((a) => ({
      id: `rep-${a.id}`,
      title: a.input.jobTitle,
      subtitle: `${a.input.companyName} • Score ${a.riskScore}/100 (${a.riskLevel})`,
      section: 'Recent Reports',
      icon: <FileText className="w-4 h-4" />,
      action: () => navigate(`/results/${a.id}`),
    }));

    return [...navItems, ...reportItems];
  }, [analyses, navigate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    navigate(`/history?q=${encodeURIComponent(searchText.trim())}`);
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

        <form onSubmit={handleSearchSubmit} className="relative hidden md:block lg:hidden w-48">
          <Search className="w-3.5 h-3.5 text-[#8F9FA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search..."
            className="w-full h-9 pl-8 pr-3 rounded-md bg-[#0E1318] border border-[#8F9FA6]/20 text-xs text-[#F2F6F5] placeholder:text-[#586972] focus:outline-none focus:border-[#2EF2B8]"
          />
        </form>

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
              {highRiskItems.length > 0 && (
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
                {highRiskItems.length} flagged
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-[#8F9FA6]/15" />
            {highRiskItems.length === 0 ? (
              <div className="py-4 text-center text-xs text-[#8F9FA6]">
                No high-risk alerts in recent history.
              </div>
            ) : (
              highRiskItems.map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  onClick={() => navigate(`/results/${item.id}`)}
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

        <Link to="/settings" title={user.fullName}>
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
