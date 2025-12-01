'use client';

import { useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/utils/api';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/useToast';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, Edit2, Save, X } from 'lucide-react';

interface LeaveRequest {
  id: number;
  leaveType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewComments: string | null;
}

interface LeaveBalance {
  id: number;
  leaveType: string;
  leaveTypeId: string;
  totalAllocated: string;
  totalUsed: string;
  totalAvailable: string;
}

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  jobTitle: string;
}

export default function EmployeeLeavePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const toast = useToast();
  const employeeId = params.id as string;

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBalance, setEditingBalance] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  useEffect(() => {
    if (employeeId) {
      loadEmployeeData();
    }
  }, [employeeId]);

  const loadEmployeeData = async () => {
    try {
      setLoading(true);
      
      // Load employee info
      const empResponse = await fetchWithAuth(`/api/hr-employees/${employeeId}`);
      const empData = await empResponse.json();
      setEmployee(empData);

      // Load leave requests
      const reqResponse = await fetchWithAuth(`/api/leave-requests?employeeId=${employeeId}`);
      const reqData = await reqResponse.json();
      setLeaveRequests(Array.isArray(reqData) ? reqData : []);

      // Load leave balances
      const balResponse = await fetchWithAuth(`/api/leave-balance?employeeId=${employeeId}`);
      const balData = await balResponse.json();
      setLeaveBalances(Array.isArray(balData) ? balData : []);
    } catch (error) {
      console.error('Failed to load employee leave data:', error);
      toast.showToast('error', 'Load Failed', 'Failed to load employee leave data');
    } finally {
      setLoading(false);
    }
  };

  const handleEditBalance = (balance: LeaveBalance) => {
    setEditingBalance(balance.id);
    setEditValue(balance.totalAllocated);
  };

  const handleSaveBalance = async (balance: LeaveBalance) => {
    try {
      const response = await fetchWithAuth(`/api/leave-balance/${employeeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leaveTypeId: balance.leaveTypeId,
          totalAllocated: parseFloat(editValue),
        }),
      });

      if (response.ok) {
        toast.showToast('success', 'Balance Updated', 'Leave balance updated successfully');
        setEditingBalance(null);
        loadEmployeeData();
      } else {
        const error = await response.json();
        toast.showToast('error', 'Update Failed', error.error || 'Failed to update balance');
      }
    } catch (error) {
      console.error('Update balance error:', error);
      toast.showToast('error', 'Update Failed', 'An unexpected error occurred');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-800';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'Rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{employee?.name}</h1>
            <p className="text-sm text-gray-500">{employee?.jobTitle} • {employee?.department}</p>
          </div>
        </div>
      </div>

      {/* Leave Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {leaveBalances.map((balance) => (
          <div key={balance.id} className="bg-white rounded-lg shadow p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-600">{balance.leaveType}</h3>
              {user?.role === 'Admin' && (
                <button
                  onClick={() => handleEditBalance(balance)}
                  className="text-indigo-600 hover:text-indigo-800"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              )}
            </div>
            
            {editingBalance === balance.id ? (
              <div className="space-y-2">
                <input
                  type="number"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  step="0.5"
                />
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleSaveBalance(balance)}
                    className="flex-1 bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 flex items-center justify-center space-x-1"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save</span>
                  </button>
                  <button
                    onClick={() => setEditingBalance(null)}
                    className="flex-1 bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-200 flex items-center justify-center space-x-1"
                  >
                    <X className="w-4 h-4" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Total Allocated:</span>
                  <span className="font-semibold text-gray-900">{balance.totalAllocated} days</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Used:</span>
                  <span className="font-semibold text-red-600">{balance.totalUsed} days</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Available:</span>
                  <span className="font-semibold text-green-600">{balance.totalAvailable} days</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Leave Requests Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Leave History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Leave Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Start Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  End Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Days
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Reason
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {leaveRequests.length > 0 ? (
                leaveRequests.map((request) => (
                  <tr key={request.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {request.leaveType}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(request.startDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(request.endDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {request.totalDays}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                      {request.reason}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(request.status)}`}>
                        {request.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No leave requests found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
