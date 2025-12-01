'use client';

import { useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/utils/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { Users, UserPlus, Search, Filter } from 'lucide-react';

interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  jobTitle: string;
  department: string;
  departmentId: string | null;
  roles: string[];
  profileImage?: string | null;
  createdAt: string;
}

interface Department {
  id: string;
  name: string;
  description: string | null;
  colorCode: string | null;
  sortOrder: number | null;
  isActive: boolean;
}

export default function EmployeesPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  useEffect(() => {
    loadEmployees();
    loadDepartments();
  }, []);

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

 const loadEmployees = async () => {
    try {
      setLoading(true);
      const response = await fetchWithAuth('/api/employees');
      const data = await response.json();
      // Ensure data is an array
      setEmployees(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load employees:', error);
      setEmployees([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment =
      departmentFilter === 'all' || emp.departmentId === departmentFilter;
    return matchesSearch && matchesDepartment;
  });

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
          <p className="text-lg font-semibold text-gray-700">Loading employees...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-8">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-linear-to-br from-blue-500/20 to-cyan-500/20 rounded-full blur-3xl"></div>
        <div className="relative flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Users className="w-10 h-10 text-blue-600" />
            <h1 className="text-4xl font-bold bg-linear-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
              Employees Directory
            </h1>
          </div>
          <div>
            <p className="text-gray-600 text-lg mt-2">Manage employee records and information</p>
          </div>
          {(user?.role === 'Admin' || user?.role === 'HR') && (
            <button className="relative group px-6 py-3 bg-linear-to-r from-indigo-600 to-purple-600 text-white rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300">
              <span className="flex items-center gap-2">
                <UserPlus className="w-5 h-5" />
                Add Employee
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="relative overflow-hidden bg-white rounded-2xl shadow-lg p-6">
          <div className="absolute inset-0 bg-linear-to-br from-blue-50 to-cyan-50 opacity-50"></div>
          <div className="relative">
            <p className="text-sm font-medium text-gray-600 mb-1">Total Employees</p>
            <p className="text-3xl font-bold bg-linear-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
              {employees.length}
            </p>
          </div>
        </div>
        <div className="relative overflow-hidden bg-white rounded-2xl shadow-lg p-6">
          <div className="absolute inset-0 bg-linear-to-br from-green-50 to-emerald-50 opacity-50"></div>
          <div className="relative">
            <p className="text-sm font-medium text-gray-600 mb-1">Active Today</p>
            <p className="text-3xl font-bold bg-linear-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              {filteredEmployees.length}
            </p>
          </div>
        </div>
        <div className="relative overflow-hidden bg-white rounded-2xl shadow-lg p-6">
          <div className="absolute inset-0 bg-linear-to-br from-purple-50 to-pink-50 opacity-50"></div>
          <div className="relative">
            <p className="text-sm font-medium text-gray-600 mb-1">Departments</p>
            <p className="text-3xl font-bold bg-linear-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              {new Set(employees.map(e => e.department)).size}
            </p>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, email or department..."
              className="w-full pl-12 pr-6 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200 text-lg"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div>
           
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200"
            >
              <option value="all">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Employees Grid */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr className="bg-linear-to-r from-gray-50 to-gray-100">
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Job Title
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Roles
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {filteredEmployees.length > 0 ? (
                filteredEmployees.map((employee, index) => (
                  <tr key={employee.id} className="hover:bg-linear-to-r hover:from-indigo-50/50 hover:to-purple-50/50 transition-all duration-200" style={{ animationDelay: `${index * 50}ms` }}>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="shrink-0 h-12 w-12 relative">
                          {employee.profileImage ? (
                            <img src={employee.profileImage} alt={employee.name} className="h-12 w-12 rounded-xl ring-2 ring-indigo-100" />
                          ) : (
                            <div className="h-12 w-12 bg-linear-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center ring-2 ring-indigo-100 shadow-lg">
                              <span className="text-white font-bold text-lg">
                                {employee.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-semibold text-gray-900">{employee.name}</div>
                          <div className="text-xs text-gray-500 font-mono">ID: {employee.id.substring(0, 8)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{employee.email}</div>
                      <div className="text-sm text-gray-500">{employee.phone}</div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {employee.jobTitle}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-purple-100 text-purple-800">
                        {employee.department}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1">
                        {employee.roles.length > 0 ? (
                          employee.roles.map((role) => (
                            <span key={role} className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                              {role}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-gray-400">No roles</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm font-medium">
                      <button 
                        onClick={() => router.push(`/dashboard/employee/details/${employee.id}`)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4 font-semibold hover:underline">
                        View
                      </button>
                      {(user?.role === 'Admin' || user?.role === 'HR') && (
                        <button className="text-blue-600 hover:text-blue-900 font-semibold hover:underline">Edit</button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <svg className="w-16 h-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                      <p className="text-gray-500 text-lg font-medium">No employees found</p>
                      <p className="text-gray-400 text-sm mt-1">Try adjusting your search</p>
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
