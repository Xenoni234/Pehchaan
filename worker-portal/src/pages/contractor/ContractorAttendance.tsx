import React, { useState, useEffect } from 'react';
import { 
  contractorAttendanceService, 
  ContractorAttendanceResponse 
} from '../../data/services/contractorAttendanceService';
import { contractorWorkforceService, WorkforceResponse } from '../../data/services/contractorWorkforceService';

export const ContractorAttendance: React.FC = () => {
  const [attendances, setAttendances] = useState<ContractorAttendanceResponse[]>([]);
  const [workforce, setWorkforce] = useState<WorkforceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [selectedEmploymentId, setSelectedEmploymentId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');

  // form state
  const [showForm, setShowForm] = useState(false);
  const [formEmploymentId, setFormEmploymentId] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formStatus, setFormStatus] = useState('PRESENT');
  const [formHours, setFormHours] = useState('8.0');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [selectedEmploymentId, selectedDate]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [attData, wfData] = await Promise.all([
        contractorAttendanceService.getAttendance(
          selectedEmploymentId || undefined, 
          selectedDate || undefined
        ),
        contractorWorkforceService.getWorkforce()
      ]);
      setAttendances(attData);
      setWorkforce(wfData.workforce);
    } catch (err: any) {
      setError(err.message || 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormEmploymentId('');
    setFormDate(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()));
    setFormStatus('PRESENT');
    setFormHours('8.0');
    setFormError('');
    setFormSuccess('');
    setShowForm(true);
  };

  const handleOpenEdit = (att: ContractorAttendanceResponse) => {
    setEditingId(att.id);
    setFormEmploymentId(att.employmentId);
    setFormDate(att.attendanceDate);
    setFormStatus(att.status);
    setFormHours(att.hoursWorked.toString());
    setFormError('');
    setFormSuccess('');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    try {
      if (editingId) {
        await contractorAttendanceService.updateAttendance(editingId, {
          attendanceDate: formDate,
          status: formStatus,
          hoursWorked: parseFloat(formHours) || 0
        });
        setFormSuccess('Attendance updated successfully');
      } else {
        await contractorAttendanceService.createAttendance({
          employmentId: formEmploymentId,
          attendanceDate: formDate,
          status: formStatus,
          hoursWorked: parseFloat(formHours) || 0
        });
        setFormSuccess('Attendance recorded successfully');
      }
      setShowForm(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save attendance');
    }
  };

  const alertError = (message: string) => setError(message);

  if (loading && attendances.length === 0) return <div className="loading-state"><span className="spinner" /> Loading attendance…</div>;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Worker Attendance</h1>
        <button 
          onClick={handleOpenCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700"
        >
          Record Attendance
        </button>
      </div>

      {error && <div className="bg-red-100 text-red-700 p-3 mb-4 rounded">{error}</div>}

      <div className="bg-white p-4 rounded shadow mb-6 flex gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Worker</label>
          <select 
            value={selectedEmploymentId}
            onChange={e => setSelectedEmploymentId(e.target.value)}
            className="border border-gray-300 rounded px-3 py-2"
          >
            <option value="">All Workers</option>
            {workforce.map(w => (
              <option key={w.employmentId} value={w.employmentId}>
                {w.workerName}{w.jobTitle ? ` (${w.jobTitle})` : ` — ${w.worksiteName}`}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Date</label>
          <input 
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="border border-gray-300 rounded px-3 py-2"
          />
        </div>
        <div>
          <button 
            onClick={() => { setSelectedEmploymentId(''); setSelectedDate(''); }}
            className="text-blue-600 hover:underline px-2 py-2"
          >
            Clear Filters
          </button>
        </div>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Worker</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Worksite & Job</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hours</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {attendances.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-4 text-center text-gray-500">No attendance records found.</td></tr>
            ) : (
              attendances.map(att => (
                <tr key={att.id}>
                  <td className="px-6 py-4 whitespace-nowrap">{att.attendanceDate}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{att.workerName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {att.worksiteName} <br/> <span className="text-xs text-gray-400">{att.jobTitle}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded-full ${att.status === 'PRESENT' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {att.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {att.hoursWorked ?? '—'}
                    {att.distanceMeters != null && (
                      <div className="text-xs text-gray-500">
                        GPS · {att.distanceMeters} m{att.approvedAt ? ' · approved' : ''}
                      </div>
                    )}
                    {att.markedVia === 'VOICE_SELF' && (
                      <div className="text-xs text-gray-500">🎙 Worker said by voice{att.approvedAt ? ' · approved' : ' · needs approval'}</div>
                    )}
                    {att.markedVia === 'VOICE' && <div className="text-xs text-gray-500">🎙 Marked by voice</div>}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    {(att.distanceMeters != null || att.markedVia === 'VOICE_SELF') && !att.approvedAt && (
                      <button
                        onClick={async () => {
                          try {
                            await contractorAttendanceService.approve(att.id);
                            loadData();
                          } catch (err) {
                            alertError((err as Error).message);
                          }
                        }}
                        className="text-green-700 hover:text-green-900 font-semibold mr-4"
                      >
                        Approve
                      </button>
                    )}
                    <button onClick={() => handleOpenEdit(att)} className="text-blue-600 hover:text-blue-900">Edit</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">{editingId ? 'Edit' : 'Record'} Attendance</h2>
            
            {formError && <div className="bg-red-100 text-red-700 p-2 mb-3 rounded">{formError}</div>}
            {formSuccess && <div className="bg-green-100 text-green-700 p-2 mb-3 rounded">{formSuccess}</div>}
            
            <form onSubmit={handleSubmit}>
              {!editingId && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Worker</label>
                  <select 
                    value={formEmploymentId}
                    onChange={e => setFormEmploymentId(e.target.value)}
                    required
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  >
                    <option value="">Select Worker</option>
                    {workforce.filter(w => w.status === 'ACTIVE').map(w => (
                      <option key={w.employmentId} value={w.employmentId}>
                        {w.workerName}{w.jobTitle ? ` (${w.jobTitle})` : ` — ${w.worksiteName}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input 
                  type="date"
                  value={formDate}
                  onChange={e => setFormDate(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select 
                  value={formStatus}
                  onChange={e => setFormStatus(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                >
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="HALF_DAY">Half Day</option>
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">Hours Worked</label>
                <input 
                  type="number"
                  step="0.5"
                  min="0"
                  value={formHours}
                  onChange={e => setFormHours(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button 
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
