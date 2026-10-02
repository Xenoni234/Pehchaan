import React, { useEffect, useState } from 'react';
import { contractorWorkforceService, WorkforceResponse } from '../../data/services/contractorWorkforceService';
import { useParams, useNavigate } from 'react-router-dom';

const ContractorEmploymentDetail: React.FC = () => {
  const { employmentId } = useParams<{ employmentId: string }>();
  const navigate = useNavigate();

  const [employment, setEmployment] = useState<WorkforceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [showEndForm, setShowEndForm] = useState(false);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [ending, setEnding] = useState(false);
  const [endError, setEndError] = useState<string | null>(null);

  useEffect(() => {
    if (employmentId) {
      fetchEmployment();
    }
  }, [employmentId]);

  const fetchEmployment = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await contractorWorkforceService.getEmployment(employmentId!);
      setEmployment(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load employment details.');
    } finally {
      setLoading(false);
    }
  };

  const handleEndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employmentId || !endDate) return;

    try {
      setEnding(true);
      setEndError(null);
      const updated = await contractorWorkforceService.endEmployment(employmentId, { endDate });
      setEmployment(updated);
      setShowEndForm(false);
    } catch (err: any) {
      setEndError(err.message || 'Failed to end employment.');
    } finally {
      setEnding(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto flex justify-center items-center h-64">
        <div className="text-gray-500">Loading details...</div>
      </div>
    );
  }

  if (error || !employment) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <button onClick={() => navigate('/contractor/workforce')} className="mb-4 text-indigo-600 hover:underline">
          &larr; Back to Workforce
        </button>
        <div className="bg-red-50 text-red-700 p-4 rounded">{error || 'Employment not found'}</div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button onClick={() => navigate('/contractor/workforce')} className="mb-6 text-indigo-600 hover:underline flex items-center">
        &larr; Back to Workforce
      </button>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200 flex justify-between items-start bg-gray-50">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{employment.workerName}</h1>
            <p className="text-sm text-gray-500 mt-1">{employment.workerPhone}</p>
          </div>
          <span className={`px-3 py-1 inline-flex text-sm font-semibold rounded-full ${employment.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-800'}`}>
            {employment.status}
          </span>
        </div>

        <div className="px-6 py-6 grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">Job Details</h3>
            <p className="font-medium text-gray-900">{employment.jobTitle}</p>
            <button 
              onClick={() => navigate(`/contractor/jobs/${employment.jobId}`)}
              className="text-indigo-600 hover:underline text-sm"
            >
              View Job
            </button>
          </div>
          
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">Worksite</h3>
            <p className="font-medium text-gray-900">{employment.worksiteName}</p>
            <button 
              onClick={() => navigate(`/contractor/worksites/${employment.worksiteId}`)}
              className="text-indigo-600 hover:underline text-sm"
            >
              View Worksite
            </button>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">Start Date</h3>
            <p className="text-gray-900">{new Date(employment.startDate).toLocaleDateString()}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">End Date</h3>
            <p className="text-gray-900">{employment.endDate ? new Date(employment.endDate).toLocaleDateString() : 'N/A'}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">Wage (₹)</h3>
            <p className="text-gray-900">{employment.wage != null ? employment.wage : 'Default'}</p>
          </div>
        </div>

        {employment.status === 'ACTIVE' && (
          <div className="px-6 py-5 border-t border-gray-200 bg-gray-50 space-y-4">
            <button 
              onClick={() => navigate(`/contractor/workforce/${employmentId}/worker`)}
              className="w-full md:w-auto px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 font-medium mr-4 inline-block"
            >
              View Worker Profile
            </button>
            {!showEndForm ? (
              <button 
                onClick={() => setShowEndForm(true)}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-medium"
              >
                End Employment
              </button>
            ) : (
              <form onSubmit={handleEndSubmit} className="max-w-md bg-white p-4 rounded border border-gray-300 shadow-sm">
                <h4 className="font-semibold text-gray-900 mb-3">End this employment</h4>
                {endError && <div className="p-2 mb-3 bg-red-50 text-red-700 text-sm rounded">{endError}</div>}
                
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded"
                    min={employment.startDate}
                  />
                  <p className="text-xs text-gray-500 mt-1">Must be on or after start date ({new Date(employment.startDate).toLocaleDateString()})</p>
                </div>
                
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={ending || !endDate}
                    className="flex-1 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                  >
                    {ending ? 'Ending...' : 'Confirm End'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEndForm(false)}
                    className="flex-1 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ContractorEmploymentDetail;
