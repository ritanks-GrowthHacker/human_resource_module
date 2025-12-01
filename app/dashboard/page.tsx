'use client';

import { useAuthStore } from '@/store/authStore';
import { useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/utils/api';
import Link from 'next/link';
import { Users, Calendar, DollarSign, Building2, UserPlus, CheckCircle, FileText, BarChart3 } from 'lucide-react';

interface DashboardStats {
  totalEmployees: number;
  todayAttendance: number;
  pendingPayroll: number;
  totalDepartments: number;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats>({
    totalEmployees: 0,
    todayAttendance: 0,
    pendingPayroll: 0,
    totalDepartments: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const statsRes = await fetchWithAuth('/api/dashboard/stats');
      const statsData = await statsRes.json();
      
      setStats({
        totalEmployees: statsData.totalEmployees || 0,
        todayAttendance: statsData.todayAttendance || 0,
        pendingPayroll: statsData.pendingPayroll || 0,
        totalDepartments: statsData.totalDepartments || 0,
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Employees',
      value: stats.totalEmployees,
      icon: Users,
      gradient: 'from-blue-500 to-cyan-500',
      bg: 'from-blue-50 to-cyan-50',
      href: '/dashboard/employees',
    },
    {
      title: "Today's Attendance",
      value: stats.todayAttendance,
      icon: Calendar,
      gradient: 'from-green-500 to-emerald-500',
      bg: 'from-green-50 to-emerald-50',
      href: '/dashboard/attendance',
    },
    {
      title: 'Pending Payroll',
      value: stats.pendingPayroll,
      icon: DollarSign,
      gradient: 'from-amber-500 to-orange-500',
      bg: 'from-amber-50 to-orange-50',
      href: '/dashboard/payroll',
    },
    {
      title: 'Departments',
      value: stats.totalDepartments,
      icon: Building2,
      gradient: 'from-purple-500 to-pink-500',
      bg: 'from-purple-50 to-pink-50',
      href: '/dashboard',
    },
  ];

  const quickActions = [
    { 
      name: 'Add Employee', 
      icon: UserPlus, 
      color: 'from-indigo-500 to-purple-500',
      description: 'Register new employee',
    },
    { 
      name: 'Mark Attendance', 
      icon: CheckCircle, 
      color: 'from-green-500 to-teal-500',
      description: 'Check-in/Check-out',
    },
    { 
      name: 'Process Payroll', 
      icon: FileText, 
      color: 'from-amber-500 to-red-500',
      description: 'Generate payslips',
    },
    { 
      name: 'View Reports', 
      icon: BarChart3, 
      color: 'from-blue-500 to-indigo-500',
      description: 'Analytics & insights',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 bg-linear-to-r from-indigo-500 to-purple-500 rounded-full animate-ping opacity-75"></div>
            <div className="relative w-16 h-16 bg-linear-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          </div>
          <p className="text-lg font-semibold text-gray-700">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-8">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-linear-to-br from-indigo-500/20 to-purple-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-32 h-32 bg-linear-to-br from-pink-500/20 to-orange-500/20 rounded-full blur-3xl"></div>
        <div className="relative">
          <h1 className="text-4xl font-bold bg-linear-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-gray-600 text-lg">Here's what's happening in your HR portal today.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Link
            key={stat.title}
            href={stat.href}
            className="group relative overflow-hidden bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1"
            style={{ animationDelay: `${index * 100}ms` }}>
            <div className={`absolute inset-0 bg-linear-to-br ${stat.bg} opacity-50`}></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 bg-linear-to-br ${stat.gradient} rounded-xl shadow-lg transform group-hover:scale-110 transition-transform duration-300`}>
                  <stat.icon className="w-7 h-7 text-white" />
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-indigo-600 transform group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
              <p className={`text-4xl font-bold bg-linear-to-r ${stat.gradient} bg-clip-text text-transparent`}>
                {stat.value}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Quick Actions</h2>
          <div className="px-4 py-2 bg-linear-to-r from-indigo-50 to-purple-50 rounded-full">
            <span className="text-sm font-semibold text-indigo-600">Shortcuts</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action, index) => (
            <button
              key={action.name}
              className="group relative overflow-hidden bg-white border-2 border-gray-100 hover:border-transparent rounded-2xl p-6 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-1"
              style={{ animationDelay: `${index * 100}ms` }}>
              <div className={`absolute inset-0 bg-linear-to-br ${action.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
              <div className="relative text-center">
                <div className={`inline-flex p-4 bg-linear-to-br ${action.color} rounded-2xl mb-4 transform group-hover:scale-110 transition-transform duration-300`}>
                  <action.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">{action.name}</h3>
                <p className="text-xs text-gray-500">{action.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Recent Activity</h2>
          <div className="space-y-4">
            <div className="flex items-start space-x-4 p-4 bg-linear-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-100">
              <div className="shrink-0 w-12 h-12 bg-linear-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-lg">{user?.name?.charAt(0)}</span>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">System Login</p>
                <p className="text-sm text-gray-600">You logged in to HR Portal</p>
                <p className="text-xs text-gray-500 mt-1">{new Date().toLocaleString()}</p>
              </div>
            </div>
            <div className="text-center py-8 text-gray-500">
              <svg className="w-16 h-16 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-sm">No recent activities</p>
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">System Status</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-2xl border border-green-100">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="font-semibold text-gray-900">All Systems Operational</span>
              </div>
              <span className="text-sm text-green-600">100%</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-2xl border border-blue-100">
              <span className="font-medium text-gray-700">Database Status</span>
              <span className="px-3 py-1 bg-blue-500 text-white text-xs font-semibold rounded-full">Connected</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-purple-50 rounded-2xl border border-purple-100">
              <span className="font-medium text-gray-700">API Status</span>
              <span className="px-3 py-1 bg-purple-500 text-white text-xs font-semibold rounded-full">Online</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
