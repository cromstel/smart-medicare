import { useEffect, useState } from 'react';
import { useHasPermission } from '@/contexts/AuthContext';

interface EmergencyModeData {
  data: any;
}

const EmergencyPage: React.FC = () => {
  const [data, setData] = useState<EmergencyModeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasPermission = useHasPermission();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/emergency-mode');
        if (response.ok) {
            const data = await response.json();
            setData(data);
            setError(null);
        } else {
            setError('Failed to fetch emergency mode data');
        }
      } catch (err) {
        setError('Error fetching emergency mode data');
        console.error('Error fetching emergency mode data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (!hasPermission('emergency:view')) {
    return <div>Access denied</div>;
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <p className="text-gray-600">Loading emergency mode data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-navy-800">Emergency Mode</h1>
        {hasPermission('emergency:modify') && (
          <button
            onClick={() => setData({ data: { ...data, isActive: true } })}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
          >
            Activate Emergency Mode
          </button>
        )}
      </div>

      {data && (
        <div className="p-6">
          <div className="border border-blue-200 rounded-lg p-4">
            <h2 className="text-xl font-semibold mb-4">Current Mode: {data.data.type}</h2>
            <p className="text-gray-700">Status: {data.data.status}</p>
            <p className="text-gray-700">Last updated: {new Date(data.data.updated_at).toLocaleString()}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmergencyPage;