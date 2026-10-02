import React, { useEffect, useState } from 'react';
import { worksiteService, WorksiteResponse, WorksiteUpdateRequest } from '../../data/services/worksiteService';
import { useParams, useNavigate } from 'react-router-dom';

const ContractorWorksiteDetail: React.FC = () => {
  const { worksiteId } = useParams<{ worksiteId: string }>();
  const navigate = useNavigate();

  const [worksite, setWorksite] = useState<WorksiteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<WorksiteUpdateRequest>({ name: '', city: '', state: '' });
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (worksiteId) {
      fetchWorksite();
    }
  }, [worksiteId]);

  const fetchWorksite = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await worksiteService.getMyWorksite(worksiteId!);
      setWorksite(data);
      setEditData({
        name: data.name,
        city: data.city || '',
        state: data.state || ''
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load worksite.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worksiteId) return;

    try {
      setSaving(true);
      setEditError(null);
      const updated = await worksiteService.updateMyWorksite(worksiteId, editData);
      setWorksite(updated);
      setIsEditing(false);
    } catch (err: any) {
      setEditError(err.response?.data?.message || 'Failed to update worksite.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !worksite) {
    return (
      <div className="p-6">
        <div className="bg-red-50 p-4 rounded-md">
          <p className="text-sm text-red-600">{error || 'Worksite not found'}</p>
          <button onClick={() => navigate('/contractor/worksites')} className="mt-2 text-sm text-red-700 underline">
            Back to Worksites
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <button 
          onClick={() => navigate('/contractor/worksites')}
          className="text-sm text-blue-600 hover:underline flex items-center"
        >
          &larr; Back to Worksites
        </button>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
          <div>
            <h3 className="text-lg leading-6 font-medium text-gray-900">Worksite Details</h3>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">Details and configuration for this location.</p>
          </div>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded text-sm hover:bg-gray-200"
            >
              Edit
            </button>
          )}
        </div>
        
        <div className="border-t border-gray-200">
          {isEditing ? (
            <div className="p-6">
              <form onSubmit={handleUpdate}>
                {editError && (
                  <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded">{editError}</div>
                )}
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Worksite Name *</label>
                    <input
                      type="text"
                      required
                      maxLength={255}
                      value={editData.name}
                      onChange={e => setEditData({...editData, name: e.target.value})}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">City</label>
                      <input
                        type="text"
                        maxLength={100}
                        value={editData.city}
                        onChange={e => setEditData({...editData, city: e.target.value})}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">State</label>
                      <input
                        type="text"
                        maxLength={100}
                        value={editData.state}
                        onChange={e => setEditData({...editData, state: e.target.value})}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex space-x-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setEditData({ name: worksite.name, city: worksite.city || '', state: worksite.state || '' });
                      setEditError(null);
                    }}
                    disabled={saving}
                    className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <dl>
              <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Worksite Name</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{worksite.name}</dd>
              </div>
              <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    worksite.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {worksite.status}
                  </span>
                </dd>
              </div>
              <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Location</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                  {worksite.city}{worksite.city && worksite.state ? ', ' : ''}{worksite.state}
                  {!worksite.city && !worksite.state && <span className="text-gray-400 italic">Not specified</span>}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>

      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-md p-4">
        <h4 className="text-blue-800 font-medium text-sm mb-2">Future Features Placeholder</h4>
        <p className="text-blue-600 text-xs">
          Jobs, Workers, Attendance, and Wages are not available in this phase.
        </p>
      </div>
    </div>
  );
};

export default ContractorWorksiteDetail;
