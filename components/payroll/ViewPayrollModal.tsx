'use client';

import Portal from '@/components/common/Portal';
import { User, Calendar, FileText, Building, Briefcase } from 'lucide-react';

interface ViewPayrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  payroll: any;
}

export default function ViewPayrollModal({ isOpen, onClose, payroll }: ViewPayrollModalProps) {
  if (!payroll) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    const colors = {
      draft: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      pending: 'bg-orange-100 text-orange-800 border-orange-200',
      approved: 'bg-blue-100 text-blue-800 border-blue-200',
      paid: 'bg-green-100 text-green-800 border-green-200',
      rejected: 'bg-red-100 text-red-800 border-red-200',
    };
    return colors[status.toLowerCase() as keyof typeof colors] || colors.draft;
  };

  return (
    <Portal isOpen={isOpen} onClose={onClose} title="Payroll Details" size="lg">
      <div className="p-8 space-y-6">
        {/* Employee Info */}
        <div className="bg-linear-to-r from-indigo-50 to-purple-50 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-600" />
            Employee Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600 mb-1">Employee Name</p>
              <p className="font-semibold text-gray-900">
                {payroll.employee 
                  ? `${payroll.employee.firstName} ${payroll.employee.lastName}`
                  : `Employee #${payroll.employeeId}`}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                <Building className="w-4 h-4" />
                Department
              </p>
              <p className="font-semibold text-gray-900">
                {payroll.employee?.department || '-'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                <Briefcase className="w-4 h-4" />
                Role
              </p>
              <p className="font-semibold text-gray-900">
                {payroll.employee?.role || '-'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Status</p>
              <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(payroll.status)}`}>
                {payroll.status}
              </span>
            </div>
          </div>
        </div>

        {/* Pay Period */}
        <div className="bg-linear-to-r from-blue-50 to-cyan-50 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            Pay Period
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-600 mb-1">Period Start</p>
              <p className="font-semibold text-gray-900">{formatDate(payroll.payPeriodStart)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Period End</p>
              <p className="font-semibold text-gray-900">{formatDate(payroll.payPeriodEnd)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Payment Date</p>
              <p className="font-semibold text-gray-900">
                {payroll.paymentDate ? formatDate(payroll.paymentDate) : 'Not set'}
              </p>
            </div>
          </div>
        </div>

        {/* Salary Breakdown */}
        <div className="bg-linear-to-r from-green-50 to-emerald-50 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            Salary Breakdown
          </h3>
          
          {/* Earnings */}
          <div className="mb-6">
            <h4 className="text-sm font-semibold text-gray-700 mb-3">Earnings</h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center py-2 border-b border-green-100">
                <span className="text-sm text-gray-600">Base Salary</span>
                <span className="font-semibold text-gray-900">{formatCurrency(payroll.baseSalary)}</span>
              </div>
              {payroll.allowances > 0 && (
                <div className="flex justify-between items-center py-2 border-b border-green-100">
                  <span className="text-sm text-gray-600">Allowances</span>
                  <span className="font-semibold text-gray-900">{formatCurrency(payroll.allowances)}</span>
                </div>
              )}
              {payroll.overtimePay > 0 && (
                <div className="flex justify-between items-center py-2 border-b border-green-100">
                  <span className="text-sm text-gray-600">Overtime Pay</span>
                  <span className="font-semibold text-gray-900">{formatCurrency(payroll.overtimePay)}</span>
                </div>
              )}
              {payroll.bonus > 0 && (
                <div className="flex justify-between items-center py-2 border-b border-green-100">
                  <span className="text-sm text-gray-600">Bonus</span>
                  <span className="font-semibold text-gray-900">{formatCurrency(payroll.bonus)}</span>
                </div>
              )}
              <div className="flex justify-between items-center py-2 bg-blue-50 px-3 rounded-lg">
                <span className="text-sm font-bold text-gray-900">Gross Salary</span>
                <span className="font-bold text-blue-600">{formatCurrency(payroll.grossSalary)}</span>
              </div>
            </div>
          </div>

          {/* Deductions */}
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-3">Deductions</h4>
            <div className="space-y-2">
              {payroll.deductions > 0 && (
                <div className="flex justify-between items-center py-2 border-b border-green-100">
                  <span className="text-sm text-gray-600">Other Deductions</span>
                  <span className="font-semibold text-red-600">-{formatCurrency(payroll.deductions)}</span>
                </div>
              )}
              {payroll.taxAmount > 0 && (
                <div className="flex justify-between items-center py-2 border-b border-green-100">
                  <span className="text-sm text-gray-600">Tax Deducted</span>
                  <span className="font-semibold text-red-600">-{formatCurrency(payroll.taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between items-center py-2 bg-red-50 px-3 rounded-lg">
                <span className="text-sm font-bold text-gray-900">Total Deductions</span>
                <span className="font-bold text-red-600">-{formatCurrency(payroll.deductions + payroll.taxAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Net Salary */}
        <div className="bg-white border-2 border-gray-200 rounded-2xl p-6">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-sm mb-1">Net Salary</p>
              <p className="text-4xl font-bold text-green-600">{formatCurrency(payroll.netSalary)}</p>
            </div>
          </div>
        </div>

        {/* Remarks */}
        {payroll.remarks && (
          <div className="bg-gray-50 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
              <FileText className="w-5 h-5 text-gray-600" />
              Remarks
            </h3>
            <p className="text-gray-700">{payroll.remarks}</p>
          </div>
        )}

        {/* Close Button */}
        <div className="flex justify-end pt-4">
          <button
            onClick={onClose}
            className="px-8 py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 transition-all duration-200"
          >
            Close
          </button>
        </div>
      </div>
    </Portal>
  );
}
