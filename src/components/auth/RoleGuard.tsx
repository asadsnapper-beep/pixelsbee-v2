"use client";

import { useAuth } from "@/context/AuthContext";
import type { UserRole, UserStatus } from "@/types/database";

interface RoleGuardProps {
  children: React.ReactNode;
  /** Roles allowed to see this content */
  allowedRoles: UserRole[];
  /** Optionally also require a specific status (e.g. 'active') */
  requiredStatus?: UserStatus;
  /** What to render if the guard blocks */
  fallback?: React.ReactNode;
}

export default function RoleGuard({
  children,
  allowedRoles,
  requiredStatus,
  fallback = null,
}: RoleGuardProps) {
  const { profile, loading } = useAuth();

  if (loading) return null;
  if (!profile) return <>{fallback}</>;

  const hasRole = allowedRoles.includes(profile.role);
  const hasStatus = requiredStatus ? profile.status === requiredStatus : true;

  if (!hasRole || !hasStatus) return <>{fallback}</>;

  return <>{children}</>;
}
