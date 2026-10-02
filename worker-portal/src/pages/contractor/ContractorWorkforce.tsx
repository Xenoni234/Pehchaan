import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { contractorWorkforceService, WorkforceResponse, AvailableWorkerResponse } from '../../data/services/contractorWorkforceService';
import { jobService, JobResponse } from '../../data/services/jobService';

export default function ContractorWorkforce() {
  const [workforce, setWorkforce] = useState<WorkforceResponse[]>([]);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [availableWorkers, setAvailableWorkers] = useState<AvailableWorkerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [wage, setWage] = useState<number | ''>('');

  const navigate = useNavigate();

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [workforceData, jobsData] = await Promise.all([
        contractorWorkforceService.getWorkforce(),
        jobService.getMyJobs()
      ]);
      setWorkforce(workforceData.workforce || []);
      setJobs(jobsData.jobs || []);
    } catch (err) {
      setError('Failed to load workforce data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSearchWorkers = async () => {
    if (!searchQuery.trim()) return;
    try {
      const results = await contractorWorkforceService.searchAvailableWorkers(searchQuery);
      setAvailableWorkers(results || []);
    } catch (err) {
      console.error('Failed to search workers', err);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkerId || !selectedJobId || !startDate) {
      setAssignError("Worker, Job, and Start Date are required.");
      return;
    }
    setAssigning(true);
    setAssignError(null);
    try {
      await contractorWorkforceService.assignWorker(selectedJobId, {
        workerId: selectedWorkerId,
        startDate: startDate,
        wage: wage ? Number(wage) : undefined
      });
      setShowAssignForm(false);
      setSearchQuery('');
      setSelectedWorkerId('');
      setSelectedJobId('');
      setWage('');
      setAvailableWorkers([]);
      loadData();
    } catch (err: any) {
      setAssignError(err.message || 'Failed to assign worker. They might already be assigned.');
    } finally {
      setAssigning(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto flex justify-center items-center h-64">
        <div className="text-gray-500">Loading workforce...</div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Workforce</h1>
        {!showAssignForm && (
          <button 
            onClick={() => setShowAssignForm(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Assign Worker
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded mb-6">
          {error}
          <button 
            onClick={loadData}
            className="ml-4 underline"
          >
            Retry
          </button>
        </div>
      )}

      {showAssignForm && (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Assign Worker to Job</h2>
            <button onClick={() => setShowAssignForm(false)} className="text-gray-500 hover:text-gray-700">Cancel</button>
          </div>
          {assignError && (
            <div className="p-4 bg-red-50 text-red-700 rounded mb-4">{assignError}</div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Search Worker by Phone or Name</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Ramesh or 9876543210"
                    className="flex-1 p-2 border border-gray-300 rounded"
                    onKeyDown={(e) => e.key === 'Enter' && handleSearchWorkers()}
                  />
                  <button type="button" onClick={handleSearchWorkers} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">
                    Search
                  </button>
                </div>
              </div>

              {availableWorkers.length > 0 && (
                <div className="border border-gray-200 rounded max-h-48 overflow-y-auto">
                  {availableWorkers.map(w => (
                    <div 
                      key={w.id} 
                      className={`p-3 border-b border-gray-100 cursor-pointer hover:bg-indigo-50 ${selectedWorkerId === w.id ? 'bg-indigo-100 border-indigo-300' : ''}`}
                      onClick={() => setSelectedWorkerId(w.id)}
                    >
                      <div className="font-medium">{w.fullName}</div>
                      <div className="text-sm text-gray-500">{w.phoneNumber} • Skills: {w.skills.join(', ') || 'None'}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4 border-t md:border-t-0 md:border-l border-gray-200 pt-4 md:pt-0 md:pl-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Job *</label>
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  required
                  className="w-full p-2 border border-gray-300 rounded"
                >
                  <option value="">Select a Job</option>
                  {jobs.map(j => (
                    <option key={j.id} value={j.id}>{j.title} (at {j.worksiteName})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="w-full p-2 border border-gray-300 rounded"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Agreed Wage (₹)</label>
                <input
                  type="number"
                  value={wage}
                  onChange={(e) => setWage(e.target.value === '' ? '' : Number(e.target.value))}
                  min="0"
                  step="0.01"
                  className="w-full p-2 border border-gray-300 rounded"
                  placeholder="Leave empty to use job default"
                />
              </div>

              <button
                type="submit"
                disabled={assigning || !selectedWorkerId || !selectedJobId}
                className="w-full py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50 mt-4"
              >
                {assigning ? 'Assigning...' : 'Assign Selected Worker'}
              </button>
            </form>
          </div>
        </div>
      )}

      {workforce.length === 0 && !error ? (
        <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-center">
          <p className="text-gray-500 mb-4">No workers assigned to your jobs yet.</p>
          <button 
            onClick={() => setShowAssignForm(true)}
            className="text-indigo-600 font-medium hover:underline"
          >
            Assign your first worker
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Worker</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Job & Worksite</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Wage</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {workforce.map((w) => (
                <tr key={w.employmentId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{w.workerName}</div>
                    <div className="text-sm text-gray-500">{w.workerPhone}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{w.jobTitle}</div>
                    <div className="text-sm text-gray-500">{w.worksiteName}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(w.startDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${w.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                      {w.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {w.wage != null ? `₹${w.wage}` : 'Default'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button 
                      onClick={() => navigate(`/contractor/workforce/${w.employmentId}`)}
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
