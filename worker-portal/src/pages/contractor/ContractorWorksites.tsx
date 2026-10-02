import React, { useEffect, useState } from 'react';
import { worksiteService, WorksiteResponse, WorksiteCreateRequest } from '../../data/services/worksiteService';
import { useNavigate } from 'react-router-dom';

const ContractorWorksites: React.FC = () => {
  const [worksites, setWorksites] = useState<WorksiteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isCreating, setIsCreating] = useState(false);
  const [newWorksite, setNewWorksite] = useState<WorksiteCreateRequest>({
    name: '',
    city: '',
    state: ''
  });
  const [createError, setCreateError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  
  const navigate = useNavigate();

  useEffect(() => {
    fetchWorksites();
  }, []);

  const fetchWorksites = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await worksiteService.getMyWorksites();
      setWorksites(data.worksites);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load worksites.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setCreateError(null);
      const created = await worksiteService.createMyWorksite(newWorksite);
      setWorksites([...worksites, created]);
      setIsCreating(false);
      setNewWorksite({ name: '', city: '', state: '' });
    } catch (err: any) {
      setCreateError(err.response?.data?.message || 'Failed to create worksite.');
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

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Worksites</h1>
        {!isCreating && (
          <button
            onClick={() => setIsCreating(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
          >
            Create Worksite
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 p-4 rounded-md mb-6">
          <p className="text-sm text-red-600">{error}</p>
          <button onClick={fetchWorksites} className="mt-2 text-sm text-red-700 underline">
            Retry
          </button>
        </div>
      )}

      {isCreating && (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6">
          <h2 className="text-lg font-semibold mb-4">New Worksite</h2>
          <form onSubmit={handleCreate}>
            {createError && (
              <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded">{createError}</div>
            )}
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Worksite Name *</label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  value={newWorksite.name}
                  onChange={e => setNewWorksite({...newWorksite, name: e.target.value})}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">City</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={newWorksite.city}
                    onChange={e => setNewWorksite({...newWorksite, city: e.target.value})}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">State</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={newWorksite.state}
                    onChange={e => setNewWorksite({...newWorksite, state: e.target.value})}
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
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                disabled={saving}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {worksites.length === 0 && !isCreating && !error ? (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500">No worksites yet.</p>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {worksites.map(worksite => (
              <li key={worksite.id}>
                <div 
                  className="px-4 py-4 sm:px-6 hover:bg-gray-50 cursor-pointer transition"
                  onClick={() => navigate(`/contractor/worksites/${worksite.id}`)}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-blue-600 truncate">{worksite.name}</p>
                    <div className="ml-2 flex-shrink-0 flex">
                      <p className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        worksite.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {worksite.status}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 sm:flex sm:justify-between">
                    <div className="sm:flex">
                      <p className="flex items-center text-sm text-gray-500">
                        {worksite.city}{worksite.city && worksite.state ? ', ' : ''}{worksite.state}
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ContractorWorksites;
