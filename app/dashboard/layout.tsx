'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { fetchWithAuth } from '@/lib/utils/api';
import Link from 'next/link';
import { LayoutDashboard, Users, Calendar, DollarSign, LogOut, Building2, Plane } from 'lucide-react';
import ToastContainer from '@/components/common/ToastContainer';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, user, logout, checkAuth, isInitialized } = useAuthStore();
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);
  const [orgLogo, setOrgLogo] = useState<string | null>(null);
  const [orgName, setOrgName] = useState<string>('HR Portal');

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (isAuthenticated) {
      loadPendingLeaveCount();
      loadOrganizationLogo();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    // Jab tak initialize nahi ho tab tak wait karo
    if (!isInitialized) return;
    
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isInitialized, router]);

  const loadPendingLeaveCount = async () => {
    try {
      const response = await fetchWithAuth('/api/leave-requests?status=Pending');
      const data = await response.json();
      const count = Array.isArray(data) ? data.length : 0;
      setPendingLeaveCount(count);
    } catch (error) {
      console.error('Failed to load pending leave count:', error);
    }
  };

  const loadOrganizationLogo = async () => {
    try {
      const response = await fetchWithAuth('/api/organization/logo');
      const data = await response.json();
      setOrgLogo(data.logoUrl);
      setOrgName(data.name || 'HR Portal');
    } catch (error) {
      console.error('Failed to load organization logo:', error);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  // Loading state jab tak initialize nahi hua
  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Employees', href: '/dashboard/employees', icon: Users },
    { name: 'Attendance', href: '/dashboard/attendance', icon: Calendar },
    { name: 'Payroll', href: '/dashboard/payroll', icon: DollarSign },
    { name: 'Leave', href: '/dashboard/leave', icon: Plane, badge: pendingLeaveCount },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="w-full px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="shrink-0 flex items-center space-x-3">
                {orgLogo ? (
                  <img 
                    src={orgLogo} 
                    alt={orgName}
                    className="w-9 h-9 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-white" />
                  </div>
                )}
                <div>
                  <span className="text-lg font-semibold text-gray-900">{orgName}</span>
                  <p className="text-xs text-gray-500">Management System</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="hidden md:flex items-center space-x-3 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
                <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium text-sm">{user?.name?.charAt(0)}</span>
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                  <p className="text-xs text-gray-500">{user?.role}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-4rem)]">
          <nav className="p-4 space-y-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'text-gray-700 hover:bg-gray-50 border-transparent'
                  } group flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors border`}>
                  <div className="flex items-center">
                    <Icon className={`mr-3 h-5 w-5 ${isActive ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'}`} />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && item.badge > 0 && (
                    <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-white bg-red-600 rounded-full animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8 overflow-y-auto bg-gray-50">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
      
      {/* Toast Notifications */}
      <ToastContainer />
    </div>
  );
}
