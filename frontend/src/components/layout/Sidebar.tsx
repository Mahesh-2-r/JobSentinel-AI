import { useState } from 'react';
import type { UserRole } from '@/types/auth.types';
import {
  DashboardSidebar,
  ADMIN_NAV_ITEMS,
  JOB_SEEKER_NAV_ITEMS,
  NAV_ITEMS_BY_ROLE,
  type DashboardSidebarProps,
} from './DashboardSidebar';

interface SidebarProps {
  role?: UserRole;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

/**
 * Backward-compatible wrapper around DashboardSidebar.
 * Supports optional controlled collapse state or manages local fallback state.
 */
export function Sidebar({
  role = 'job_seeker',
  mobileOpen,
  onCloseMobile,
  collapsed: controlledCollapsed,
  onToggleCollapse: controlledToggle,
}: SidebarProps) {
  const [internalCollapsed, setInternalCollapsed] = useState(false);

  const collapsed = controlledCollapsed ?? internalCollapsed;
  const onToggleCollapse = controlledToggle ?? (() => setInternalCollapsed((prev) => !prev));

  return (
    <DashboardSidebar
      role={role}
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      mobileOpen={mobileOpen}
      onCloseMobile={onCloseMobile}
    />
  );
}

export {
  DashboardSidebar,
  ADMIN_NAV_ITEMS,
  JOB_SEEKER_NAV_ITEMS,
  NAV_ITEMS_BY_ROLE,
  type DashboardSidebarProps,
};
