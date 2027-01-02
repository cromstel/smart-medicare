import { useEffect, useState } from 'react';
import { useHasPermission } from '@/contexts/AuthContext'; // Adjust import based on actual auth implementation
import { ClinicalNotesVoiceModal } from '@/components/patients/ClinicalNotesVoiceModal';

interface ClinicalNoteRecord {
  id: string;
  patientId: string;
  patientName: string;
  doctorName: string;
  content: string;
  timestamp: string;
  tags?: string[];
}

const ClinicalNotesPage: React.FC = () => {
  const [notes, setNotes] = useState<ClinicalNoteRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showVoiceModal, setShowVoiceModal] = useState(false);

  const fetchNotes = async () => {
    try {
      const response = await fetch('/api/clinical-notes', {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        setNotes(data.notes || []);
        setError(null);
      } else {
        setError('Failed to fetch clinical notes');
      }
    } catch (err) {
      setError('Error fetching clinical notes');
      console.error('Error fetching clinical notes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleVoiceDictationComplete = (content: string) => {
    // Handle voice dictation completion - could auto-create a note or update the current one
    console.log('Voice dictation completed with content:', content);
    // For now, just log - could integrate with note creation
    setShowVoiceModal(false);
  };

  if (!hasPermission('patients:view')) {
    return <div>Access denied</div>;
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <p className="text-gray-600">Loading clinical notes...</p>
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
        <h1 className="text-2xl font-bold text-navy-800">Clinical Notes</h1>
        {hasPermission('patients:add') && (
          <button
            onClick={() => setShowVoiceModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            Add Note with Voice
          </button>
        )}
      </div>

      {notes.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-600">No clinical notes found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notes.map((note) => (
            <div key={note.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-semibold text-lg">{note.patientName}</h3>
                  <p className="text-sm text-gray-600">
                    Dr. {note.doctorName} • {new Date(note.timestamp).toLocaleDateString()}
                  </p>
                </div>
                {note.tags && note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {note.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-gray-700">{note.content}</p>
            </div>
          ))}
        </div>
      )}

      {showVoiceModal && (
        <ClinicalNotesVoiceModal
          isOpen={showVoiceModal}
          onClose={() => setShowVoiceModal(false)}
          onDictationComplete={handleVoiceDictationComplete}
        />
      )}
    </div>
  );
};

export default ClinicalNotesPage;