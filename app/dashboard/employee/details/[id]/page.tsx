'use client';

import { useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/utils/api';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Mail, Phone, Calendar, Briefcase, MapPin, Edit2, Save, X } from 'lucide-react';
import { useToast } from '@/hooks/useToast';

interface EmployeeDetails {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  department: string | null;
  location: string | null;
  dateOfBirth: string | null;
  profilePictureUrl: string | null;
  about: string | null;
  hireDate: string | null;
  terminationDate: string | null;
}

export default function EmployeeDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const employeeId = params.id as string;
  
  const [employee, setEmployee] = useState<EmployeeDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    hireDate: '',
    terminationDate: '',
  });

  useEffect(() => {
    if (employeeId) {
      loadEmployee();
    }
  }, [employeeId]);

  const loadEmployee = async () => {
    try {
      setLoading(true);
      const response = await fetchWithAuth(`/api/hr-employees/${employeeId}`);
      if (!response.ok) {
        showToast('error', 'Error', 'Failed to load employee details');
        return;
      }
      const data = await response.json();
      setEmployee(data);
      setEditData({
        hireDate: data.hireDate || '',
        terminationDate: data.terminationDate || '',
      });
    } catch (error) {
      console.error('Failed to load employee:', error);
      showToast('error', 'Error', 'Failed to load employee details');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const response = await fetchWithAuth(`/api/hr-employees/${employeeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editData),
      });

      if (!response.ok) {
        showToast('error', 'Error', 'Failed to update employee details');
        return;
      }

      showToast('success', 'Success', 'Employee details updated successfully');
      setIsEditing(false);
      loadEmployee();
    } catch (error) {
      console.error('Failed to update employee:', error);
      showToast('error', 'Error', 'Failed to update employee details');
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
          <p className="text-lg font-semibold text-gray-700">Loading employee details...</p>
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Employee not found</p>
      </div>
    );
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard/employees')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Employee Profile</h1>
            <p className="text-gray-600 mt-1">View and manage employee information</p>
          </div>
        </div>
        
        {!isEditing ? (
          <button
            onClick={() => setIsEditing(true)}
            className="px-6 py-3 bg-linear-to-r from-indigo-600 to-purple-600 text-white rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
          >
            <span className="flex items-center gap-2">
              <Edit2 className="w-5 h-5" />
              Edit Dates
            </span>
          </button>
        ) : (
          <div className="flex gap-3">
            <button
              onClick={() => {
                setIsEditing(false);
                setEditData({
                  hireDate: employee.hireDate || '',
                  terminationDate: employee.terminationDate || '',
                });
              }}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
            >
              <span className="flex items-center gap-2">
                <X className="w-5 h-5" />
                Cancel
              </span>
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-3 bg-linear-to-r from-green-600 to-emerald-600 text-white rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
            >
              <span className="flex items-center gap-2">
                <Save className="w-5 h-5" />
                Save Changes
              </span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6">
            <div className="text-center">
              <div className="w-32 h-32 rounded-full bg-linear-to-r from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-4xl mx-auto mb-4">
                {employee.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
              </div>
              <h2 className="text-2xl font-bold text-gray-900">{employee.name}</h2>
              <p className="text-gray-600 mt-1">{employee.jobTitle || 'No Job Title'}</p>
              <p className="text-gray-500 text-sm mt-1">{employee.department || 'No Department'}</p>
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <Mail className="w-5 h-5 text-gray-400" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm font-medium text-gray-900 truncate">{employee.email}</p>
                </div>
              </div>

              {employee.phone && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Phone</p>
                    <p className="text-sm font-medium text-gray-900">{employee.phone}</p>
                  </div>
                </div>
              )}

              {employee.location && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <MapPin className="w-5 h-5 text-gray-400" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Location</p>
                    <p className="text-sm font-medium text-gray-900">{employee.location}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Details Card */}
        <div className="lg:col-span-2">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Employee Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Date of Birth */}
              {employee.dateOfBirth && (
                <div className="p-4 bg-gray-50 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-5 h-5 text-indigo-600" />
                    <label className="text-sm font-semibold text-gray-700">Date of Birth</label>
                  </div>
                  <p className="text-gray-900">{formatDate(employee.dateOfBirth)}</p>
                </div>
              )}

              {/* Joining Date */}
              <div className="p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Briefcase className="w-5 h-5 text-green-600" />
                  <label className="text-sm font-semibold text-gray-700">Joining Date</label>
                </div>
                {isEditing ? (
                  <input
                    type="date"
                    value={editData.hireDate}
                    onChange={(e) => setEditData({ ...editData, hireDate: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-indigo-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                ) : (
                  <p className="text-gray-900">{formatDate(employee.hireDate)}</p>
                )}
              </div>

              {/* Last Working Date */}
              <div className="p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-5 h-5 text-red-600" />
                  <label className="text-sm font-semibold text-gray-700">Last Working Date</label>
                </div>
                {isEditing ? (
                  <input
                    type="date"
                    value={editData.terminationDate}
                    onChange={(e) => setEditData({ ...editData, terminationDate: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-indigo-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                ) : (
                  <p className="text-gray-900">{formatDate(employee.terminationDate)}</p>
                )}
              </div>
            </div>

            {/* About Section */}
            {employee.about && (
              <div className="mt-6 p-4 bg-gray-50 rounded-xl">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">About</h4>
                <p className="text-gray-900 whitespace-pre-wrap">{employee.about}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
