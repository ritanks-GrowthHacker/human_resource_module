'use client';

import { useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/utils/api';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/useToast';
import { Calendar, CheckCircle, CalendarDays, Filter } from 'lucide-react';

interface Attendance {
  id: number;
  employeeId: number;
  date: string;
  checkInTime: string;
  checkOutTime: string | null;
  workHours: number | null;
  status: string;
  remarks: string | null;
  employee?: {
    firstName: string;
    lastName: string;
  } | null;
}

export default function AttendancePage() {
  const { user } = useAuthStore();
  const toast = useToast();
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [checkingIn, setCheckingIn] = useState(false);

  useEffect(() => {
    loadAttendance();
  }, [selectedDate]);


  const loadAttendance = async () => {
    try {
      setLoading(true);
      const response = await fetchWithAuth(`/api/attendance?startDate=${selectedDate}&endDate=${selectedDate}`);
      const result = await response.json();
      
      // Handle the new API response format with data property
      const data = result.data || result;
      
      // Extract attendance records from nested structure
      const attendanceData = Array.isArray(data) 
        ? data.map((record: any) => ({
            id: record.attendance.id,
            employeeId: record.attendance.employeeId,
            date: record.attendance.date,
            checkInTime: record.attendance.checkInTime,
            checkOutTime: record.attendance.checkOutTime,
            workHours: record.attendance.workHours,
            status: record.attendance.status,
            remarks: record.attendance.notes,
            employee: record.employee ? {
              firstName: record.employee.name?.split(' ')[0] || 'Unknown',
              lastName: record.employee.name?.split(' ').slice(1).join(' ') || '',
            } : null,
          }))
        : [];
      
      setAttendances(attendanceData);
    } catch (error) {
      console.error('Failed to load attendance:', error);
      setAttendances([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    if (!user?.id) {
      toast.showToast('error', 'Check-in Failed', 'User ID not found');
      return;
    }

    try {
      setCheckingIn(true);
      
      // First, get the employee record for this user
      const empResponse = await fetchWithAuth('/api/hr-employees');
      const employees = await empResponse.json();
      const currentEmployee = employees.find((emp: any) => emp.email === user.email);
      
      if (!currentEmployee) {
        toast.showToast('error', 'Check-in Failed', 'Employee record not found');
        return;
      }

      const response = await fetchWithAuth('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: currentEmployee.id,
          action: 'check-in',
          date: new Date().toISOString().split('T')[0],
        }),
      });

      if (response.ok) {
        toast.showToast('success', 'Check-in Successful', 'You have checked in successfully!');
        loadAttendance();
      } else {
        const error = await response.json();
        toast.showToast('error', 'Check-in Failed', error.error || 'Failed to check in');
      }
    } catch (error) {
      console.error('Check-in failed:', error);
      toast.showToast('error', 'Check-in Failed', 'An unexpected error occurred');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckOut = async (attendanceId: number, employeeId: number) => {
    try {
      const response = await fetchWithAuth('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: employeeId,
          action: 'check-out',
          date: new Date().toISOString().split('T')[0],
        }),
      });

      if (response.ok) {
        toast.showToast('success', 'Check-out Successful', 'You have checked out successfully!');
        loadAttendance();
      } else {
        const error = await response.json();
        toast.showToast('error', 'Check-out Failed', error.error || 'Failed to check out');
      }
    } catch (error) {
      console.error('Check-out failed:', error);
      toast.showToast('error', 'Check-out Failed', 'An unexpected error occurred');
    }
  };

  const filteredAttendances = attendances.filter((att) => {
    return statusFilter === 'all' || att.status === statusFilter;
  });

  const getStatusBadge = (status: string) => {
    const styles = {
      present: 'bg-green-100 text-green-800',
      absent: 'bg-red-100 text-red-800',
      late: 'bg-yellow-100 text-yellow-800',
      half_day: 'bg-blue-100 text-blue-800',
      on_leave: 'bg-purple-100 text-purple-800',
    };
    return styles[status as keyof typeof styles] || styles.present;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 bg-linear-to-r from-green-500 to-emerald-500 rounded-full animate-ping opacity-75"></div>
            <div className="relative w-16 h-16 bg-linear-to-r from-green-600 to-emerald-600 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          </div>
          <p className="text-lg font-semibold text-gray-700">Loading attendance...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-linear-to-br from-green-500/20 to-emerald-500/20 rounded-full blur-3xl"></div>
        
       <div>
        <button
            onClick={handleCheckIn}
            disabled={checkingIn}
            className="relative group px-6 py-3 bg-linear-to-r from-green-600 to-emerald-600 text-white rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            <span className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              {checkingIn ? 'Checking In...' : 'Check In'}
            </span>
          </button></div>  
          
        

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="relative overflow-hidden bg-white rounded-2xl shadow-lg p-6 transform hover:-translate-y-1 transition-all duration-300">
          <div className="absolute inset-0 bg-linear-to-br from-green-50 to-emerald-50 opacity-50"></div>
          <div className="relative">
            <p className="text-sm font-medium text-gray-600 mb-1">Total Present</p>
            <p className="text-3xl font-bold bg-linear-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              {attendances.filter((a) => a.status?.toLowerCase() === 'present').length}
            </p>
          </div>
        </div>
        <div className="relative overflow-hidden bg-white rounded-2xl shadow-lg p-6 transform hover:-translate-y-1 transition-all duration-300">
          <div className="absolute inset-0 bg-linear-to-br from-red-50 to-pink-50 opacity-50"></div>
          <div className="relative">
            <p className="text-sm font-medium text-gray-600 mb-1">Total Absent</p>
            <p className="text-3xl font-bold bg-linear-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
              {attendances.filter((a) => a.status?.toLowerCase() === 'absent').length}
            </p>
          </div>
        </div>
        <div className="relative overflow-hidden bg-white rounded-2xl shadow-lg p-6 transform hover:-translate-y-1 transition-all duration-300">
          <div className="absolute inset-0 bg-linear-to-br from-amber-50 to-orange-50 opacity-50"></div>
          <div className="relative">
            <p className="text-sm font-medium text-gray-600 mb-1">Late Arrivals</p>
            <p className="text-3xl font-bold bg-linear-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
              {attendances.filter((a) => a.status?.toLowerCase() === 'late').length}
            </p>
          </div>
        </div>
        <div className="relative overflow-hidden bg-white rounded-2xl shadow-lg p-6 transform hover:-translate-y-1 transition-all duration-300">
          <div className="absolute inset-0 bg-linear-to-br from-purple-50 to-pink-50 opacity-50"></div>
          <div className="relative">
            <p className="text-sm font-medium text-gray-600 mb-1">On Leave</p>
            <p className="text-3xl font-bold bg-linear-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              {attendances.filter((a) => a.status?.toLowerCase() === 'on_leave').length}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <CalendarDays className="w-4 h-4" />
              Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-green-500 focus:bg-white transition-all duration-200"
            />
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <Filter className="w-4 h-4" />
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-green-500 focus:bg-white transition-all duration-200"
            >
              <option value="all">All Status</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="half_day">Half Day</option>
              <option value="on_leave">On Leave</option>
            </select>
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr className="bg-linear-to-r from-gray-50 to-gray-100">
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Check In
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Check Out
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Work Hours
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {filteredAttendances.length > 0 ? (
                filteredAttendances.map((attendance, index) => (
                  <tr key={attendance.id} className="hover:bg-linear-to-r hover:from-green-50/50 hover:to-emerald-50/50 transition-all duration-200" style={{ animationDelay: `${index * 50}ms` }}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {attendance.employee
                        ? `${attendance.employee.firstName} ${attendance.employee.lastName}`
                        : `Employee #${attendance.employeeId}`}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(attendance.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(attendance.checkInTime).toLocaleTimeString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {attendance.checkOutTime
                      ? new Date(attendance.checkOutTime).toLocaleTimeString()
                      : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {attendance.workHours ? `${Number(attendance.workHours).toFixed(2)} hrs` : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(
                        attendance.status
                      )}`}
                    >
                      {attendance.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {!attendance.checkOutTime && (
                      <button
                        onClick={() => handleCheckOut(attendance.id, attendance.employeeId)}
                        className="px-4 py-2 bg-linear-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:shadow-lg transition-all"
                      >
                        Check Out
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <svg className="w-16 h-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-gray-500 text-lg font-medium">No attendance records found</p>
                      <p className="text-gray-400 text-sm mt-1">Select a different date or status filter</p>
                    </div>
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
