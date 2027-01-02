import { useEffect, useState } from 'react';
import { useHasPermission } from '@/contexts/AuthContext'; // Adjust import based on actual auth implementation
import { PatientVitalsModule } from '@/components/vitals/PatientVitalsModule';

interface VitalsPageProps {
  patientId?: string;
}

const VitalsPage: React.FC<VitalsPageProps> = ({ patientId }) => {
  const [patientVitals, setPatientVitals] = useState<any>(null);

  useEffect(() => {
    if (patientId) {
      // Fetch vitals for specific patient
      const fetchVitals = async () => {
        try {
          const response = await fetch(`/api/vitals?patientId=${patientId}`);
          if (response.ok) {
            const data = await response.json();
            setPatientVitals(data);
          } else {
            console.error('Failed to fetch vitals:', response.status);
          }
        } catch (error) {
          console.error('Error fetching vitals:', error);
        }
      };
      fetchVitals();
    }
  }, [patientId]);

  if (!hasPermission('patients:view')) {
    return <div>Access denied</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4 text-navy-800">Patient Vitals</h1>

      {patientVitals ? (
        <PatientVitalsModule vitals={patientVitals} />
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-600">Loading patient vitals...</p>
        </div>
      )}
    </div>
  );
};

export default VitalsPage;