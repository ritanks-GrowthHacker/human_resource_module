'use client';

import { useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/utils/api';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/useToast';
import { useRouter } from 'next/navigation';
import { Search, Filter, Calendar, UserCheck, Clock, XCircle, CheckCircle2, Gift, TrendingUp } from 'lucide-react';

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  departmentId: string | null;
  jobTitle: string;
  role: string;
}

interface Department {
  id: string;
  name: string;
}

interface LeaveStats {
  pending: number;
  approved: number;
  rejected: number;
}

export default function LeavePage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const toast = useToast();
  
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [stats, setStats] = useState<LeaveStats>({ pending: 0, approved: 0, rejected: 0 });
  const [assigningLeave, setAssigningLeave] = useState(false);
  const [accruingLeave, setAccruingLeave] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

  useEffect(() => {
    loadEmployees();
    loadDepartments();
    loadLeaveStats();
  }, []);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const response = await fetchWithAuth('/api/hr-employees');
      const data = await response.json();
      setEmployees(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load employees:', error);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const response = await fetchWithAuth('/api/departments');
      const data = await response.json();
      setDepartments(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load departments:', error);
      setDepartments([]);
    }
  };

  const loadLeaveStats = async () => {
    try {
      const response = await fetchWithAuth('/api/leave-requests');
      const data = await response.json();
      const leaveRequests = Array.isArray(data) ? data : [];
      
      const statsData = {
        pending: leaveRequests.filter((r: any) => r.leaveRequest?.status === 'Pending').length,
        approved: leaveRequests.filter((r: any) => r.leaveRequest?.status === 'Approved').length,
        rejected: leaveRequests.filter((r: any) => r.leaveRequest?.status === 'Rejected').length,
      };
      
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load leave stats:', error);
    }
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          emp.jobTitle.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = !selectedDepartment || emp.departmentId === selectedDepartment;
    
    return matchesSearch && matchesDepartment;
  });

  const handleAssignAnnualLeave = async () => {
    if (!confirm('This will assign annual leave quota to all active employees. Continue?')) {
      return;
    }

    try {
      setAssigningLeave(true);
      const response = await fetchWithAuth('/api/leave-balance/assign-annual', {
        method: 'POST',
      });

      if (response.ok) {
        const result = await response.json();
        toast.showToast('success', 'Annual Leave Assigned', `Successfully assigned to ${result.data.totalEmployees} employees`);
      } else {
        const error = await response.json();
        toast.showToast('error', 'Assignment Failed', error.error || 'Failed to assign annual leave');
      }
    } catch (error) {
      console.error('Assign annual leave error:', error);
      toast.showToast('error', 'Assignment Failed', 'An unexpected error occurred');
    } finally {
      setAssigningLeave(false);
    }
  };

  const handleAccrueEarnedLeave = async () => {
    if (!confirm('This will accrue earned leave for all eligible employees. Continue?')) {
      return;
    }

    try {
      setAccruingLeave(true);
      const response = await fetchWithAuth('/api/leave-balance/accrue-earned', {
        method: 'POST',
      });

      if (response.ok) {
        const result = await response.json();
        toast.showToast('success', 'Earned Leave Accrued', result.message);
      } else {
        const error = await response.json();
        toast.showToast('error', 'Accrual Failed', error.error || 'Failed to accrue earned leave');
      }
    } catch (error) {
      console.error('Accrue earned leave error:', error);
      toast.showToast('error', 'Accrual Failed', 'An unexpected error occurred');
    } finally {
      setAccruingLeave(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 bg-linear-to-r from-amber-500 to-orange-500 rounded-full animate-ping opacity-75"></div>
            <div className="relative w-16 h-16 bg-linear-to-r from-amber-600 to-orange-600 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          </div>
          <p className="text-lg font-semibold text-gray-700">Loading employees...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Leave Management</h1>
          <p className="text-gray-600 mt-1">Manage employee leave requests and balances</p>
        </div>
        {user?.role === 'Admin' && (
          <div className="flex space-x-3">
            <button
              onClick={handleAssignAnnualLeave}
              disabled={assigningLeave}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed space-x-2"
            >
              <Gift className="w-5 h-5" />
              <span>{assigningLeave ? 'Assigning...' : 'Assign Annual Leave'}</span>
            </button>
            <button
              onClick={handleAccrueEarnedLeave}
              disabled={accruingLeave}
              className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed space-x-2"
            >
              <TrendingUp className="w-5 h-5" />
              <span>{accruingLeave ? 'Accruing...' : 'Accrue Earned Leave'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Total Employees</p>
              <p className="text-3xl font-bold text-gray-900">{employees.length}</p>
            </div>
            <div className="p-3 bg-linear-to-r from-indigo-100 to-purple-100 rounded-2xl">
              <UserCheck className="w-8 h-8 text-indigo-600" />
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Pending Requests</p>
              <p className="text-3xl font-bold text-orange-600">{stats.pending}</p>
            </div>
            <div className="p-3 bg-linear-to-r from-orange-100 to-amber-100 rounded-2xl">
              <Clock className="w-8 h-8 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Approved</p>
              <p className="text-3xl font-bold text-green-600">{stats.approved}</p>
            </div>
            <div className="p-3 bg-linear-to-r from-green-100 to-emerald-100 rounded-2xl">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Rejected</p>
              <p className="text-3xl font-bold text-red-600">{stats.rejected}</p>
            </div>
            <div className="p-3 bg-linear-to-r from-red-100 to-rose-100 rounded-2xl">
              <XCircle className="w-8 h-8 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, email, or job title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200 appearance-none cursor-pointer"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Employee Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEmployees.length > 0 ? (
          filteredEmployees.map((employee, index) => (
            <div
              key={employee.id}
              onClick={() => {
                setSelectedEmployee(employee);
                setShowLeaveModal(true);
              }}
              className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6 hover:shadow-2xl hover:scale-105 transition-all duration-300 cursor-pointer group"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-linear-to-r from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg shrink-0">
                  {employee.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
                    {employee.name}
                  </h3>
                  <p className="text-sm text-gray-600 truncate">{employee.jobTitle || 'N/A'}</p>
                  <p className="text-sm text-gray-500 truncate">{employee.department || 'No Department'}</p>
                  <p className="text-xs text-gray-400 truncate mt-1">{employee.email}</p>
                  
                  <div className="flex items-center gap-2 mt-3">
                    <Calendar className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs text-indigo-600 font-medium group-hover:text-indigo-700">
                      View Leave Records
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-12">
            <UserCheck className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg font-medium">No employees found</p>
            <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filters</p>
          </div>
        )}
      </div>

      {/* Leave Modal */}
      {showLeaveModal && selectedEmployee && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-7xl w-full max-h-[95vh] overflow-hidden relative">
            {/* Close Button - Top Right */}
            <button
              onClick={() => {
                setShowLeaveModal(false);
                setSelectedEmployee(null);
              }}
              className="absolute top-6 right-6 z-10 bg-white text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-full p-2 shadow-lg transition-all duration-200 hover:scale-110"
            >
              <XCircle className="w-7 h-7" />
            </button>

            {/* Modal Content - Full Height */}
            <div className="w-full h-[95vh] overflow-hidden">
              <iframe
                src={`/leave-details/${selectedEmployee.id}`}
                className="w-full h-full border-0 rounded-3xl"
                title="Employee Leave Records"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
