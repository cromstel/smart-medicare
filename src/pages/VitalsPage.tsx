import { useEffect, useState } from 'react';
import { useHasPermission } from '@/contexts/AuthContext';

interface VitalsData {
  vitals: any;
}

const VitalsPage: React.FC = () => {
  const [vitals, setVitals] = useState<VitalsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasPermission = useHasPermission();

  useEffect(() => {
    const fetchVitals = async () => {
      try {
        const response = await fetch('/api/vitals');
        if (response.ok) {
            const data = await response.json();
            setVitals(data);
            setError(null);
        } else {
            setError('Failed to fetch vitals data');
        }
      } catch (err) {
        setError('Error fetching vitals data');
        console.error('Error fetching vitals data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchVitals();
  }, []);

  if (!hasPermission('vitals:view')) {
    return <div>Access denied</div>;
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <p className="text-gray-600">Loading vitals data...</p>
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
        <h1 className="text-2xl font-bold text-navy-800">Patient Vitals</h1>
        {hasPermission('vitals:update') && (
          <button
            onClick={() => setVitals({ vitals: { ...vitals, updated: true } })}
            className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
          >
            Update Vitals
          </button>
        )}
      </div>

      {vitals && (
        <div className="p-6">
          <div className="border border-green-200 rounded-lg p-4">
            <h2 className="text-xl font-semibold mb-4">Current Vitals</h2>
            <p className="text-gray-700">Heart Rate: {vitals.vitals.heart_rate} bpm</p>
            <p className="text-gray-700">Blood Pressure: {vitals.vitals.blood_pressure}</p>
            <p className="text-gray-700">Oxygen Saturation: {vitals.vitals.oxygen_saturation}%</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default VitalsPage;