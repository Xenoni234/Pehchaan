import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jobService, JobResponse, JobCreateRequest } from '../../data/services/jobService';
import { worksiteService, WorksiteResponse } from '../../data/services/worksiteService';

export default function ContractorJobs() {
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [worksites, setWorksites] = useState<WorksiteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [formData, setFormData] = useState<JobCreateRequest>({
    worksiteId: '',
    title: '',
    description: '',
    employmentType: 'FULL_TIME',
    wageType: 'DAILY',
    wageAmount: 0,
    startDate: '',
    endDate: ''
  });

  const navigate = useNavigate();

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [jobsData, worksitesData] = await Promise.all([
        jobService.getMyJobs(),
        worksiteService.getMyWorksites()
      ]);
      setJobs(jobsData.jobs || []);
      setWorksites(worksitesData.worksites || []);
    } catch (err) {
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const payload = { ...formData };
      if (!payload.description) delete payload.description;
      if (!payload.startDate) delete payload.startDate;
      if (!payload.endDate) delete payload.endDate;
      if (!payload.wageAmount) delete payload.wageAmount;
      else payload.wageAmount = Number(payload.wageAmount);
      
      await jobService.createMyJob(payload);
      setShowCreateForm(false);
      setFormData({
        worksiteId: '',
        title: '',
        description: '',
        employmentType: 'FULL_TIME',
        wageType: 'DAILY',
        wageAmount: 0,
        startDate: '',
        endDate: ''
      });
      loadData();
    } catch (err) {
      setCreateError('Failed to create job.');
    } finally {
      setCreating(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  if (loading && !jobs.length) {
    return <div className="p-8 text-center text-gray-500">Loading jobs...</div>;
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500 mb-4">{error}</p>
        <button 
          onClick={loadData}
          className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Jobs</h1>
        {!showCreateForm && (
          <button 
            onClick={() => setShowCreateForm(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Create Job
          </button>
        )}
      </div>

      {showCreateForm && (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
          <h2 className="text-xl font-semibold mb-4">Create New Job</h2>
          {createError && (
            <div className="p-4 bg-red-50 text-red-700 rounded mb-4">{createError}</div>
          )}
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Worksite *</label>
              <select
                name="worksiteId"
                value={formData.worksiteId}
                onChange={handleInputChange}
                required
                className="w-full p-2 border border-gray-300 rounded"
              >
                <option value="">Select a Worksite</option>
                {worksites.map(w => (
                  <option key={w.id} value={w.id}>{w.name} ({w.city})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
                className="w-full p-2 border border-gray-300 rounded"
                maxLength={255}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="w-full p-2 border border-gray-300 rounded"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employment Type *</label>
                <select
                  name="employmentType"
                  value={formData.employmentType}
                  onChange={handleInputChange}
                  required
                  className="w-full p-2 border border-gray-300 rounded"
                >
                  <option value="FULL_TIME">Full Time</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="TEMPORARY">Temporary</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Wage Type *</label>
                <select
                  name="wageType"
                  value={formData.wageType}
                  onChange={handleInputChange}
                  required
                  className="w-full p-2 border border-gray-300 rounded"
                >
                  <option value="DAILY">Daily</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="HOURLY">Hourly</option>
                  <option value="FIXED">Fixed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Wage Amount</label>
                <input
                  type="number"
                  name="wageAmount"
                  value={formData.wageAmount || ''}
                  onChange={handleInputChange}
                  min="0"
                  step="0.01"
                  className="w-full p-2 border border-gray-300 rounded"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                <input
                  type="date"
                  name="startDate"
                  value={formData.startDate || ''}
                  onChange={handleInputChange}
                  className="w-full p-2 border border-gray-300 rounded"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                <input
                  type="date"
                  name="endDate"
                  value={formData.endDate || ''}
                  onChange={handleInputChange}
                  className="w-full p-2 border border-gray-300 rounded"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50"
                disabled={creating}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
              >
                {creating ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {!jobs.length && !showCreateForm && (
        <div className="bg-white p-12 text-center rounded-lg shadow-sm border border-gray-200">
          <p className="text-gray-500">No jobs yet.</p>
        </div>
      )}

      {jobs.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.map(job => (
            <div 
              key={job.id} 
              className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => navigate(`/contractor/jobs/${job.id}`)}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
                  <p className="text-sm text-gray-500">{job.worksiteName}</p>
                </div>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                  job.status === 'OPEN' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  {job.status}
                </span>
              </div>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Employment</span>
                  <span className="font-medium">{job.employmentType}</span>
                </div>
                <div className="flex justify-between">
                  <span>Wage</span>
                  <span className="font-medium">₹{job.wageAmount} {job.wageType}</span>
                </div>
                {job.startDate && (
                  <div className="flex justify-between">
                    <span>Duration</span>
                    <span className="font-medium">
                      {new Date(job.startDate).toLocaleDateString()}
                      {job.endDate ? ` - ${new Date(job.endDate).toLocaleDateString()}` : ' onwards'}
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-6 pt-4 border-t border-gray-100 text-indigo-600 font-medium text-sm text-center">
                View / Edit Details
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
