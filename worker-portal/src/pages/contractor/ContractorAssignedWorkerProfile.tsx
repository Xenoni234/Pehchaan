import React, { useEffect, useState } from 'react';
import { contractorWorkforceService, AssignedWorkerProfileResponse } from '../../data/services/contractorWorkforceService';
import { useParams, useNavigate } from 'react-router-dom';

const ContractorAssignedWorkerProfile: React.FC = () => {
  const { employmentId } = useParams<{ employmentId: string }>();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<AssignedWorkerProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (employmentId) {
      fetchProfile();
    }
  }, [employmentId]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await contractorWorkforceService.getAssignedWorkerProfile(employmentId!);
      setProfile(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load worker profile.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto flex justify-center items-center h-64">
        <div className="text-gray-500">Loading worker profile...</div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <button onClick={() => navigate(`/contractor/workforce/${employmentId}`)} className="mb-4 text-indigo-600 hover:underline">
          &larr; Back to Employment
        </button>
        <div className="bg-red-50 text-red-700 p-4 rounded">{error || 'Worker profile not found'}</div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button onClick={() => navigate(`/contractor/workforce/${employmentId}`)} className="mb-6 text-indigo-600 hover:underline flex items-center">
        &larr; Back to Employment
      </button>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200 bg-gray-50">
          <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
          <p className="text-sm text-gray-500 mt-1">Assigned Worker Profile</p>
        </div>

        <div className="px-6 py-6 grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">Pehchaan ID</h3>
            <p className="font-medium text-gray-900">{profile.pehchaanId}</p>
          </div>
          
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">Phone Number</h3>
            <p className="font-medium text-gray-900">{profile.phone || 'N/A'}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">Gender</h3>
            <p className="text-gray-900">{profile.gender || 'N/A'}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">City</h3>
            <p className="text-gray-900">{profile.city || 'N/A'}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-1">State</h3>
            <p className="text-gray-900">{profile.state || 'N/A'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContractorAssignedWorkerProfile;
