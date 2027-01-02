import { useEffect, useState } from 'react';
import { useHasPermission } from '@/contexts/AuthContext'; // Adjust import based on actual auth implementation
import { EmergencyModeModule } from '@/components/emergency/EmergencyModeModule';

const EmergencyPage: React.FC = () => {
  const [boardData, setBoardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBoardData = async () => {
    try {
      const response = await fetch('/api/emergency/triage-board', {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        setBoardData(data);
        setError(null);
      } else {
        setError('Failed to fetch emergency board data');
      }
    } catch (err) {
      setError('Error fetching emergency board data');
      console.error('Error fetching emergency board data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoardData();
  }, []);

  if (!hasPermission('emergency:view')) {
    return <div>Access denied</div>;
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <p className="text-gray-600">Loading emergency board...</p>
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
        <h1 className="text-2xl font-bold text-navy-800">Emergency Department</h1>
        {hasPermission('emergency:add/edit') && (
          <button
            onClick={() => setBoardData(null)} // Clear board - could be a reset button
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
          >
            Reset Board
          </button>
        )}
      </div>

      {boardData ? (
        <EmergencyModeModule data={boardData} />
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-600">No emergency data available.</p>
        </div>
      )}
    </div>
  );
};

export default EmergencyPage;