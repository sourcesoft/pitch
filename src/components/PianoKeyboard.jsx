import React from 'react';
import { generateTone } from '../utils/audioUtils';

const PianoKeyboard = ({ startNote, endNote, onNoteSelect, volume = 0.3, instrument = 'grand-piano', currentNote = null, showNoteHint = false }) => {
  // Generate C major notes in the range (C, D, E, F, G, A, B)
  const generateCMajorNotes = () => {
    const cMajorNotes = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    const notes = [];
    
    // Parse start and end notes to get octaves
    const startOctave = parseInt(startNote.slice(-1));
    const endOctave = parseInt(endNote.slice(-1));
    const startNoteName = startNote.slice(0, -1);
    const endNoteName = endNote.slice(0, -1);
    
    // Find the C major notes within the range
    for (let octave = startOctave; octave <= endOctave; octave++) {
      for (const noteName of cMajorNotes) {
        const noteWithOctave = `${noteName}${octave}`;
        
        // Check if this note is within our range
        if (octave === startOctave && cMajorNotes.indexOf(noteName) < cMajorNotes.indexOf(startNoteName)) {
          continue; // Skip notes before start note in first octave
        }
        if (octave === endOctave && cMajorNotes.indexOf(noteName) > cMajorNotes.indexOf(endNoteName)) {
          continue; // Skip notes after end note in last octave
        }
        
        // Calculate frequency for this note
        const noteIndex = cMajorNotes.indexOf(noteName);
        const frequency = 261.63 * Math.pow(2, (noteIndex + (octave - 4) * 7) / 7);
        
        notes.push({
          name: noteWithOctave,
          frequency: frequency,
          note: noteName,
          octave: octave
        });
      }
    }
    
    return notes;
  };

  const cMajorNotes = generateCMajorNotes();

  const handleNoteClick = (note) => {
    // Play the note
    generateTone(note.frequency, 0.5, volume, instrument);
    
    // Set it as the new challenge note
    onNoteSelect(note);
  };

  return (
    <div style={{
      marginTop: '0.5rem',
      padding: '0.8rem',
      background: 'rgba(0, 0, 0, 0.2)',
      borderRadius: '10px',
      border: '1px solid rgba(255, 255, 255, 0.2)'
    }}>
      <div style={{
        textAlign: 'center',
        marginBottom: '0.5rem',
        fontSize: '0.9rem',
        fontWeight: '600',
        opacity: 0.9
      }}>
        Click a key to set it as your challenge note
      </div>
      
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '0.5rem',
        flexWrap: 'wrap'
      }}>
        {cMajorNotes.map((note) => {
          const isCurrentNote = showNoteHint && currentNote && note.name === currentNote.name;
          return (
            <button
              key={note.name}
              onClick={() => handleNoteClick(note)}
              style={{
                width: '60px',
                height: '120px',
                background: isCurrentNote 
                  ? 'linear-gradient(to bottom, #4ecdc4 0%, #44a08d 100%)' 
                  : 'linear-gradient(to bottom, #fff 0%, #f0f0f0 100%)',
                border: isCurrentNote ? '2px solid #2c7a7b' : '2px solid #333',
                borderRadius: '0 0 8px 8px',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 'bold',
                color: isCurrentNote ? 'white' : '#333',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                paddingBottom: '0.5rem',
                transition: 'all 0.1s ease',
                boxShadow: isCurrentNote 
                  ? '0 4px 8px rgba(78, 205, 196, 0.4)' 
                  : '0 2px 4px rgba(0, 0, 0, 0.2)'
              }}
              onMouseDown={(e) => {
                e.target.style.transform = 'translateY(2px)';
                e.target.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.2)';
              }}
              onMouseUp={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.2)';
              }}
          >
            {note.name}
          </button>
        );
        })}
      </div>
    </div>
  );
};

export default PianoKeyboard;
