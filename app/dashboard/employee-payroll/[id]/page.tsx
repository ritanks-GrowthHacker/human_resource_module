'use client';

import { useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/utils/api';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/useToast';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Plus, MoreVertical, Eye, Edit, CheckCircle, Calendar, Trash2 } from 'lucide-react';
import GeneratePayrollPopup, { PayrollData } from '@/components/payroll/GeneratePayrollPopup';
import ViewPayrollModal from '@/components/payroll/ViewPayrollModal';

interface Payroll {
  id: number;
  employeeId: number;
  payPeriodStart: string;
  payPeriodEnd: string;
  baseSalary: number;
  allowances: number;
  overtimePay: number;
  bonus: number;
  deductions: number;
  taxAmount: number;
  grossSalary: number;
  netSalary: number;
  status: string;
  paymentDate: string | null;
  remarks: string | null;
  employee?: {
    firstName: string;
    lastName: string;
    department?: string | null;
    role?: string | null;
  };
}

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

export default function EmployeePayrollPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const toast = useToast();
  const employeeId = params.id as string;
  
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGeneratePopup, setShowGeneratePopup] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [selectedPayroll, setSelectedPayroll] = useState<Payroll | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [editingPayroll, setEditingPayroll] = useState<(Partial<PayrollData> & { id?: number }) | null>(null);
  const [bulkMode, setBulkMode] = useState(false);

  useEffect(() => {
    if (employeeId) {
      loadEmployee();
      loadPayrolls();
      loadEmployees();
      loadDepartments();
    }
  }, [employeeId]);

  const loadEmployee = async () => {
    try {
      const response = await fetchWithAuth(`/api/hr-employees/${employeeId}`);
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Failed to fetch employee:', errorData);
        toast.showToast('error', 'Load Failed', errorData.error || 'Failed to load employee details');
        return;
      }
      const data = await response.json();
      setEmployee(data);
    } catch (error) {
      console.error('Failed to load employee:', error);
      toast.showToast('error', 'Load Failed', 'An unexpected error occurred while loading employee');
    }
  };

  const loadPayrolls = async () => {
    try {
      setLoading(true);
      const response = await fetchWithAuth(`/api/payroll?employeeId=${employeeId}`);
      const result = await response.json();
      const rawData = Array.isArray(result) ? result : (result.data || []);
      
      const mappedData = rawData.map((item: any) => {
        const payrollData = item.payroll || item;
        const employeeData = item.employee;
        
        return {
          id: payrollData.id,
          employeeId: payrollData.employeeId,
          payPeriodStart: payrollData.payPeriodStart,
          payPeriodEnd: payrollData.payPeriodEnd,
          baseSalary: parseFloat(payrollData.baseSalary || 0),
          allowances: parseFloat(payrollData.totalAllowances || 0),
          overtimePay: parseFloat(payrollData.overtimePay || 0),
          bonus: parseFloat(payrollData.bonus || 0),
          deductions: parseFloat(payrollData.totalDeductions || 0),
          taxAmount: parseFloat(payrollData.taxDeducted || 0),
          grossSalary: parseFloat(payrollData.grossSalary || 0),
          netSalary: parseFloat(payrollData.netSalary || 0),
          status: payrollData.status,
          paymentDate: payrollData.paymentDate,
          remarks: payrollData.notes,
          employee: employeeData ? {
            firstName: employeeData.firstName,
            lastName: employeeData.lastName,
            department: employeeData.department,
            role: employeeData.role,
          } : undefined,
        };
      });
      
      // Sort by payPeriodStart descending (latest first)
      mappedData.sort((a: any, b: any) => new Date(b.payPeriodStart).getTime() - new Date(a.payPeriodStart).getTime());
      
      setPayrolls(mappedData);
    } catch (error) {
      console.error('Failed to load payrolls:', error);
      setPayrolls([]);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const response = await fetchWithAuth('/api/hr-employees');
      const data = await response.json();
      setEmployees(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load employees:', error);
      setEmployees([]);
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

  const handleGeneratePayroll = async (payrollData: PayrollData & { id?: number }) => {
    try {
      // If editing existing payroll, use PUT endpoint
      if (payrollData.id) {
        const response = await fetchWithAuth(`/api/payroll/${payrollData.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payrollData),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Failed to update payroll');
        }

        await loadPayrolls();
        toast.showToast('success', 'Payroll Updated', 'Payroll has been updated successfully!');
      } else if (bulkMode) {
        // Generate 12-month payroll using bulk API
        const response = await fetchWithAuth('/api/payroll/generate-yearly', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payrollData),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Failed to generate payroll');
        }

        await loadPayrolls();
        toast.showToast('success', '12-Month Payroll Generated', 'Successfully generated payroll for 12 months!');
      } else {
        // Create single payroll using regular POST endpoint
        const response = await fetchWithAuth('/api/payroll', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payrollData),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Failed to create payroll');
        }

        await loadPayrolls();
        toast.showToast('success', 'Payroll Created', 'New payroll record has been created successfully!');
      }
    } catch (error: any) {
      console.error('Payroll operation error:', error);
      throw error;
    }
  };

  const handleApprove = async (payrollId: number) => {
    if (!confirm('Are you sure you want to approve this payroll? An email with payslip will be sent to the employee.')) {
      return;
    }

    try {
      const response = await fetchWithAuth('/api/payroll/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payrollId }),
      });

      const result = await response.json();

      if (response.ok) {
        toast.showToast('success', 'Payroll Approved', result.message || 'Payroll approved and email sent to employee!');
        loadPayrolls();
        setOpenMenuId(null);
      } else {
        toast.showToast('error', 'Approval Failed', result.error || 'Failed to approve payroll');
      }
    } catch (error) {
      console.error('Approve failed:', error);
      toast.showToast('error', 'Approval Failed', 'An unexpected error occurred');
    }
  };

  const handleDelete = async (payrollId: number) => {
    if (!confirm('Are you sure you want to delete this payroll? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetchWithAuth(`/api/payroll/${payrollId}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (response.ok) {
        toast.showToast('success', 'Payroll Deleted', result.message || 'Payroll record deleted successfully!');
        loadPayrolls();
        setOpenMenuId(null);
      } else {
        toast.showToast('error', 'Delete Failed', result.error || 'Failed to delete payroll');
      }
    } catch (error) {
      console.error('Delete failed:', error);
      toast.showToast('error', 'Delete Failed', 'An unexpected error occurred');
    }
  };

  const handleViewPayroll = (payroll: Payroll) => {
    setSelectedPayroll(payroll);
    setShowViewModal(true);
    setOpenMenuId(null);
  };

  const handleEditPayroll = (payroll: Payroll) => {
    const editData: Partial<PayrollData> & { id: number } = {
      id: payroll.id,
      employeeId: employee?.id || '',
      payPeriodStart: payroll.payPeriodStart,
      payPeriodEnd: payroll.payPeriodEnd,
      paymentDate: payroll.paymentDate || '',
      baseSalary: payroll.baseSalary.toString(),
      totalAllowances: payroll.allowances.toString(),
      totalDeductions: payroll.deductions.toString(),
      overtimePay: payroll.overtimePay.toString(),
      bonus: payroll.bonus.toString(),
      taxDeducted: payroll.taxAmount.toString(),
      notes: payroll.remarks || '',
    };
    setEditingPayroll(editData);
    setShowGeneratePopup(true);
    setOpenMenuId(null);
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      draft: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      pending: 'bg-orange-100 text-orange-800 border-orange-200',
      approved: 'bg-blue-100 text-blue-800 border-blue-200',
      paid: 'bg-green-100 text-green-800 border-green-200',
      rejected: 'bg-red-100 text-red-800 border-red-200',
    };
    return styles[status.toLowerCase() as keyof typeof styles] || styles.draft;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  const getMonthName = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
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
          <p className="text-lg font-semibold text-gray-700">Loading payroll records...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard/payroll')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {employee?.name || 'Employee'} Payroll
            </h1>
            <p className="text-gray-600 mt-1">
              {employee?.department || '-'} • {employee?.role || '-'}
            </p>
          </div>
        </div>
        {(user?.role === 'Admin' || user?.role === 'HR' || user?.role === 'Manager') && (
          <div className="flex gap-3">
            <button 
              onClick={() => {
                setBulkMode(false);
                setShowGeneratePopup(true);
              }}
              className="px-6 py-3 bg-white border-2 border-indigo-600 text-indigo-600 rounded-xl shadow-lg hover:shadow-xl hover:bg-indigo-50 transform hover:scale-105 transition-all duration-300"
            >
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Create Single Payroll
              </span>
            </button>
            <button 
              onClick={() => {
                setBulkMode(true);
                setShowGeneratePopup(true);
              }}
              className="px-6 py-3 bg-linear-to-r from-indigo-600 to-purple-600 text-white rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
            >
              <span className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Generate 12-Month Payroll
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Payroll Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr className="bg-linear-to-r from-gray-50 to-gray-100">
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Month
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Gross Salary
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Deductions
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Net Salary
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
              {payrolls.length > 0 ? (
                payrolls.map((payroll, index) => (
                  <tr key={payroll.id} className="hover:bg-linear-to-r hover:from-amber-50/50 hover:to-orange-50/50 transition-all duration-200" style={{ animationDelay: `${index * 50}ms` }}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-900">
                          {getMonthName(payroll.payPeriodStart)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      {formatCurrency(payroll.grossSalary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                      {formatCurrency(payroll.deductions + payroll.taxAmount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold">
                      {formatCurrency(payroll.netSalary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border ${getStatusBadge(
                          payroll.status
                        )}`}
                      >
                        {payroll.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {payroll.status.toLowerCase() === 'approved' || payroll.status.toLowerCase() === 'paid' ? (
                        <button 
                          onClick={() => handleViewPayroll(payroll)}
                          className="text-indigo-600 hover:text-indigo-900 p-2 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                      ) : (
                        <div className="relative">
                          <button
                            onClick={() => setOpenMenuId(openMenuId === payroll.id ? null : payroll.id)}
                            className="text-gray-600 hover:text-gray-900 p-2 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <MoreVertical className="w-5 h-5" />
                          </button>
                          {openMenuId === payroll.id && (
                            <>
                              <div 
                                className="fixed inset-0 z-10" 
                                onClick={() => setOpenMenuId(null)}
                              />
                              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-200 py-1 z-20">
                                <button
                                  onClick={() => handleEditPayroll(payroll)}
                                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Edit className="w-4 h-4" />
                                  Edit
                                </button>
                                {(user?.role === 'Admin' || user?.role === 'Manager' || user?.role === 'HR') && (
                                  <button
                                    onClick={() => handleApprove(payroll.id)}
                                    className="w-full px-4 py-2 text-left text-sm text-green-700 hover:bg-green-50 flex items-center gap-2"
                                  >
                                    <CheckCircle className="w-4 h-4" />
                                    Approve
                                  </button>
                                )}
                                <button
                                  onClick={() => handleViewPayroll(payroll)}
                                  className="w-full px-4 py-2 text-left text-sm text-indigo-700 hover:bg-indigo-50 flex items-center gap-2"
                                >
                                  <Eye className="w-4 h-4" />
                                  View
                                </button>
                                <button
                                  onClick={() => handleDelete(payroll.id)}
                                  className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Delete
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <Calendar className="w-16 h-16 text-gray-400 mb-4" />
                      <p className="text-gray-500 text-lg font-medium">No payroll records found</p>
                      <p className="text-gray-400 text-sm mt-1">Generate 12-month payroll to get started</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generate/Edit Payroll Popup */}
      <GeneratePayrollPopup
        isOpen={showGeneratePopup}
        onClose={() => {
          setShowGeneratePopup(false);
          setEditingPayroll(null);
          setBulkMode(false);
        }}
        employees={employees}
        departments={departments}
        onGenerate={handleGeneratePayroll}
        editMode={!!editingPayroll}
        bulkMode={bulkMode}
        initialData={editingPayroll || { employeeId: employeeId }}
      />

      {/* View Payroll Modal */}
      <ViewPayrollModal
        isOpen={showViewModal}
        onClose={() => {
          setShowViewModal(false);
          setSelectedPayroll(null);
        }}
        payroll={selectedPayroll}
      />
    </div>
  );
}
