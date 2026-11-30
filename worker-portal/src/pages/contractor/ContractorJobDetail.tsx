import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { jobService, JobResponse, JobUpdateRequest } from '../../data/services/jobService';
import { worksiteService, WorksiteResponse } from '../../data/services/worksiteService';
import JobApplicants from '../../components/shared/JobApplicants';

export default function ContractorJobDetail() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const [job, setJob] = useState<JobResponse | null>(null);
  const [worksites, setWorksites] = useState<WorksiteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [formData, setFormData] = useState<JobUpdateRequest>({
    worksiteId: '',
    title: '',
    description: '',
    employmentType: 'FULL_TIME',
    wageType: 'DAILY',
    wageAmount: 0,
    startDate: '',
    endDate: ''
  });

  const loadData = async () => {
    if (!jobId) return;
    setLoading(true);
    setError(null);
    try {
      const [jobData, worksitesData] = await Promise.all([
        jobService.getMyJob(jobId),
        worksiteService.getMyWorksites()
      ]);
      setJob(jobData);
      setWorksites(worksitesData.worksites || []);
      setFormData({
        worksiteId: jobData.worksiteId,
        title: jobData.title,
        description: jobData.description || '',
        employmentType: jobData.employmentType || 'FULL_TIME',
        wageType: jobData.wageType || 'DAILY',
        wageAmount: jobData.wageAmount || 0,
        startDate: jobData.startDate || '',
        endDate: jobData.endDate || ''
      });
    } catch (err) {
      setError('Failed to load job details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [jobId]);

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId) return;
    
    setSaving(true);
    setSaveError(null);
    try {
      const payload = { ...formData };
      if (!payload.description) delete payload.description;
      if (!payload.startDate) delete payload.startDate;
      if (!payload.endDate) delete payload.endDate;
      if (!payload.wageAmount) delete payload.wageAmount;
      else payload.wageAmount = Number(payload.wageAmount);

      await jobService.updateMyJob(jobId, payload);
      setIsEditing(false);
      loadData();
    } catch (err) {
      setSaveError('Failed to update job.');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading job details...</div>;
  }

  if (error || !job) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500 mb-4">{error || 'Job not found'}</p>
        <button 
          onClick={() => navigate('/contractor/jobs')}
          className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
        >
          Back to Jobs
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => navigate('/contractor/jobs')}
            className="text-gray-500 hover:text-gray-700"
          >
            <span aria-hidden="true">←</span>
          </button>
          <h1 className="text-3xl font-bold text-gray-900">{job.title}</h1>
        </div>
        {!isEditing && (
          <button 
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Edit Job
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">Edit Job</h2>
          {saveError && (
            <div className="p-4 bg-red-50 text-red-700 rounded mb-4">{saveError}</div>
          )}
          <form onSubmit={handleUpdateSubmit} className="space-y-4">
            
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
                onClick={() => {
                  setIsEditing(false);
                  setFormData({
                    worksiteId: job.worksiteId,
                    title: job.title,
                    description: job.description || '',
                    employmentType: job.employmentType || 'FULL_TIME',
                    wageType: job.wageType || 'DAILY',
                    wageAmount: job.wageAmount || 0,
                    startDate: job.startDate || '',
                    endDate: job.endDate || ''
                  });
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
            <h3 className="text-lg font-medium leading-6 text-gray-900">Job Details</h3>
            <span className={`px-3 py-1 text-sm font-medium rounded-full ${
              job.status === 'OPEN' ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-800'
            }`}>
              {job.status}
            </span>
          </div>
          <div className="px-6 py-5">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6">
              
              <div className="sm:col-span-1">
                <dt className="text-sm font-medium text-gray-500">Worksite</dt>
                <dd className="mt-1 text-sm text-gray-900">{job.worksiteName}</dd>
              </div>

              <div className="sm:col-span-1">
                <dt className="text-sm font-medium text-gray-500">Employment Type</dt>
                <dd className="mt-1 text-sm text-gray-900">{job.employmentType}</dd>
              </div>

              <div className="sm:col-span-1">
                <dt className="text-sm font-medium text-gray-500">Wage</dt>
                <dd className="mt-1 text-sm text-gray-900">₹{job.wageAmount} {job.wageType}</dd>
              </div>

              <div className="sm:col-span-1">
                <dt className="text-sm font-medium text-gray-500">Duration</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {job.startDate ? new Date(job.startDate).toLocaleDateString() : 'N/A'}
                  {job.endDate ? ` - ${new Date(job.endDate).toLocaleDateString()}` : ' onwards'}
                </dd>
              </div>

              <div className="sm:col-span-2">
                <dt className="text-sm font-medium text-gray-500">Description</dt>
                <dd className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{job.description || 'No description provided.'}</dd>
              </div>

            </dl>
          </div>
        </div>
      )}
      {!isEditing && job && <JobApplicants jobId={job.id} wage={job.wageAmount} />}
    </div>
  );
};
