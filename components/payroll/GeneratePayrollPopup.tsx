'use client';

import { useState, useEffect } from 'react';
import Portal from '@/components/common/Portal';
import { Calendar, FileText, AlertCircle } from 'lucide-react';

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

interface GeneratePayrollPopupProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  departments: Department[];
  onGenerate: (data: PayrollData) => Promise<void>;
  editMode?: boolean;
  bulkMode?: boolean;
  initialData?: Partial<PayrollData> & { id?: number };
}

export interface PayrollData {
  employeeId: string;
  payPeriodStart: string;
  payPeriodEnd: string;
  paymentDate: string;
  baseSalary: string;
  totalAllowances: string;
  totalDeductions: string;
  overtimePay: string;
  bonus: string;
  taxDeducted: string;
  notes: string;
}

export default function GeneratePayrollPopup({
  isOpen,
  onClose,
  employees,
  departments,
  onGenerate,
  editMode = false,
  bulkMode = false,
  initialData,
}: GeneratePayrollPopupProps) {
  const [formData, setFormData] = useState<PayrollData>({
    employeeId: initialData?.employeeId || '',
    payPeriodStart: initialData?.payPeriodStart || '',
    payPeriodEnd: initialData?.payPeriodEnd || '',
    paymentDate: initialData?.paymentDate || '',
    baseSalary: initialData?.baseSalary || '',
    totalAllowances: initialData?.totalAllowances || '0',
    totalDeductions: initialData?.totalDeductions || '0',
    overtimePay: initialData?.overtimePay || '0',
    bonus: initialData?.bonus || '0',
    taxDeducted: initialData?.taxDeducted || '0',
    notes: initialData?.notes || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');

  useEffect(() => {
    if (editMode && initialData) {
      setFormData({
        employeeId: initialData.employeeId || '',
        payPeriodStart: initialData.payPeriodStart || '',
        payPeriodEnd: initialData.payPeriodEnd || '',
        paymentDate: initialData.paymentDate || '',
        baseSalary: initialData.baseSalary || '',
        totalAllowances: initialData.totalAllowances || '0',
        totalDeductions: initialData.totalDeductions || '0',
        overtimePay: initialData.overtimePay || '0',
        bonus: initialData.bonus || '0',
        taxDeducted: initialData.taxDeducted || '0',
        notes: initialData.notes || '',
      });
    }
    
    // Pre-select department if employeeId is provided
    if (initialData?.employeeId && employees.length > 0) {
      const selectedEmployee = employees.find(emp => emp.id === initialData.employeeId);
      if (selectedEmployee?.departmentId) {
        setSelectedDepartment(selectedEmployee.departmentId);
      }
    }
  }, [editMode, initialData, employees]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // In bulk mode, dates are not required (will be auto-generated)
    if (bulkMode) {
      if (!formData.employeeId || !formData.baseSalary) {
        setError('Please select employee and enter base salary');
        return;
      }
    } else {
      if (!formData.employeeId || !formData.payPeriodStart || !formData.payPeriodEnd || !formData.baseSalary) {
        setError('Please fill in all required fields');
        return;
      }
    }

    try {
      setLoading(true);
      await onGenerate(formData);
      // Reset form
      setFormData({
        employeeId: '',
        payPeriodStart: '',
        payPeriodEnd: '',
        paymentDate: '',
        baseSalary: '',
        totalAllowances: '0',
        totalDeductions: '0',
        overtimePay: '0',
        bonus: '0',
        taxDeducted: '0',
        notes: '',
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to generate payroll');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Filter employees by selected department
  const filteredEmployees = selectedDepartment
    ? employees.filter(emp => emp.departmentId === selectedDepartment)
    : employees;

  // Calculate totals
  const baseSalary = parseFloat(formData.baseSalary || '0');
  const allowances = parseFloat(formData.totalAllowances || '0');
  const deductions = parseFloat(formData.totalDeductions || '0');
  const overtime = parseFloat(formData.overtimePay || '0');
  const bonus = parseFloat(formData.bonus || '0');
  const tax = parseFloat(formData.taxDeducted || '0');
  const grossSalary = baseSalary + allowances + overtime + bonus;
  const netSalary = grossSalary - deductions - tax;

  return (
    <Portal isOpen={isOpen} onClose={onClose} title={editMode ? "Edit Payroll" : bulkMode ? "Generate 12-Month Payroll" : "Create Single Payroll"} size="lg">
      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border-2 border-red-200 rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-800">Error</p>
              <p className="text-sm text-red-600">{error}</p>
            </div>
          </div>
        )}

        {/* Employee Selection */}
        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
            <FileText className="w-4 h-4" />
            Department
          </label>
          <select
            value={selectedDepartment}
            onChange={(e) => {
              setSelectedDepartment(e.target.value);
              setFormData(prev => ({ ...prev, employeeId: '' })); // Reset employee selection
            }}
            className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
            <FileText className="w-4 h-4" />
            Employee <span className="text-red-500">*</span>
          </label>
          <select
            name="employeeId"
            value={formData.employeeId}
            onChange={handleChange}
            required
            className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200"
          >
            <option value="">Select Employee</option>
            {filteredEmployees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} - {emp.role} ({emp.department})
              </option>
            ))}
          </select>
        </div>

        {/* Pay Period - Only show for single payroll creation */}
        {!bulkMode && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <Calendar className="w-4 h-4" />
                Period Start <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="payPeriodStart"
                value={formData.payPeriodStart}
                onChange={handleChange}
                required={!bulkMode}
                className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200"
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <Calendar className="w-4 h-4" />
                Period End <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="payPeriodEnd"
                value={formData.payPeriodEnd}
                onChange={handleChange}
                required={!bulkMode}
                className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200"
              />
            </div>
          </div>
        )}

        {/* Payment Date - Only show for single payroll */}
        {!bulkMode && (
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <Calendar className="w-4 h-4" />
              Payment Date
            </label>
            <input
              type="date"
              name="paymentDate"
              value={formData.paymentDate}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200"
            />
          </div>
        )}

        {/* Salary Components */}
        <div className="bg-linear-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            Salary Components
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                Base Salary <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                name="baseSalary"
                value={formData.baseSalary}
                onChange={handleChange}
                required
                placeholder="0.00"
                className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all duration-200"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                Allowances
              </label>
              <input
                type="number"
                step="0.01"
                name="totalAllowances"
                value={formData.totalAllowances}
                onChange={handleChange}
                placeholder="0.00"
                className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all duration-200"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                Overtime Pay
              </label>
              <input
                type="number"
                step="0.01"
                name="overtimePay"
                value={formData.overtimePay}
                onChange={handleChange}
                placeholder="0.00"
                className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all duration-200"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                Bonus
              </label>
              <input
                type="number"
                step="0.01"
                name="bonus"
                value={formData.bonus}
                onChange={handleChange}
                placeholder="0.00"
                className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all duration-200"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                Deductions
              </label>
              <input
                type="number"
                step="0.01"
                name="totalDeductions"
                value={formData.totalDeductions}
                onChange={handleChange}
                placeholder="0.00"
                className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all duration-200"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                Tax Deducted
              </label>
              <input
                type="number"
                step="0.01"
                name="taxDeducted"
                value={formData.taxDeducted}
                onChange={handleChange}
                placeholder="0.00"
                className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all duration-200"
              />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-linear-to-r from-green-50 to-emerald-50 rounded-2xl p-6 space-y-3">
          <h3 className="text-lg font-bold text-gray-900">Summary</h3>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-600">Gross Salary:</span>
              <span className="text-lg font-bold text-blue-600">
                ₹{grossSalary.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-600">Total Deductions:</span>
              <span className="text-lg font-bold text-red-600">
                -₹{(deductions + tax).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="h-px bg-gray-300"></div>
            <div className="flex justify-between items-center">
              <span className="text-base font-bold text-gray-900">Net Salary:</span>
              <span className="text-2xl font-bold text-green-600">
                ₹{netSalary.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="text-sm font-semibold text-gray-700 mb-2 block">
            Notes
          </label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            rows={3}
            placeholder="Additional notes or remarks..."
            className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all duration-200 resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 transition-all duration-200 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-3 bg-linear-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:transform-none"
          >
            {loading 
              ? (editMode ? 'Updating...' : bulkMode ? 'Generating...' : 'Creating...') 
              : (editMode ? 'Update Payroll' : bulkMode ? 'Generate 12 Months' : 'Create Payroll')
            }
          </button>
        </div>
      </form>
    </Portal>
  );
}
