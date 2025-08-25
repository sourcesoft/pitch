import React, { useState, useEffect, useCallback } from 'react';
import { generateTone, getNotesInRange } from '../utils/audioUtils';
import { useAudio } from '../hooks/useAudio';
import PitchDisplay from './PitchDisplay';
import PianoKeyboard from './PianoKeyboard';

const GameScreen = () => {
  // Load settings from localStorage
  const loadSettings = () => {
    try {
      const savedStartNote = localStorage.getItem('earTraining_startNote') || 'C3';
      const savedEndNote = localStorage.getItem('earTraining_endNote') || 'B3';
      const savedNoteDisplayCount = parseInt(localStorage.getItem('earTraining_noteDisplayCount')) || 14;
      const savedShowNoteHint = localStorage.getItem('earTraining_showNoteHint') === 'true';

      const savedPlaybackVolume = parseFloat(localStorage.getItem('earTraining_playbackVolume')) || 0.3;
      const savedInstrument = localStorage.getItem('earTraining_instrument') || 'grand-piano';
      return { savedStartNote, savedEndNote, savedNoteDisplayCount, savedShowNoteHint, savedPlaybackVolume, savedInstrument };
    } catch (error) {
      console.error('Error loading settings from localStorage:', error);
      return { savedStartNote: 'C3', savedEndNote: 'B3', savedNoteDisplayCount: 14, savedShowNoteHint: false, savedPlaybackVolume: 0.3, savedInstrument: 'grand-piano' };
    }
  };

  const { savedStartNote, savedEndNote, savedNoteDisplayCount, savedShowNoteHint, savedShowPiano, savedPlaybackVolume, savedInstrument } = loadSettings();

  const [currentNote, setCurrentNote] = useState(null);
  const [availableNotes, setAvailableNotes] = useState([]);
  const [showNoteHint, setShowNoteHint] = useState(savedShowNoteHint);
  const [isPlaying, setIsPlaying] = useState(false);
  const [startNote, setStartNote] = useState(savedStartNote);
  const [endNote, setEndNote] = useState(savedEndNote);
  const [noteDisplayCount, setNoteDisplayCount] = useState(savedNoteDisplayCount);
  const [availableNoteOptions, setAvailableNoteOptions] = useState([]);

  const [playbackVolume, setPlaybackVolume] = useState(savedPlaybackVolume);
  const [instrument, setInstrument] = useState(savedInstrument);
  const [isMuted, setIsMuted] = useState(false);
  
  const { isListening, currentPitch, accuracy, volume, error, startListening, stopListening } = useAudio(
    currentNote?.frequency
  );

  // Generate all possible notes for selection
  useEffect(() => {
    const allNotes = [];
    const noteNames = ['C', 'D', 'E', 'F', 'G', 'A', 'B']; // C major scale only
    
    for (let octave = 0; octave <= 8; octave++) {
      for (const noteName of noteNames) {
        allNotes.push(`${noteName}${octave}`);
      }
    }
    
    setAvailableNoteOptions(allNotes);
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('earTraining_startNote', startNote);
      localStorage.setItem('earTraining_endNote', endNote);
      localStorage.setItem('earTraining_noteDisplayCount', noteDisplayCount.toString());
      localStorage.setItem('earTraining_showNoteHint', showNoteHint.toString());

      localStorage.setItem('earTraining_playbackVolume', playbackVolume.toString());
      localStorage.setItem('earTraining_instrument', instrument);
    } catch (error) {
      console.error('Error saving settings to localStorage:', error);
    }
  }, [startNote, endNote, noteDisplayCount, showNoteHint, playbackVolume, instrument]);

  // Initialize available notes
  useEffect(() => {
    const notes = getNotesInRange(startNote, endNote);
    setAvailableNotes(notes);
    
    if (notes.length > 0) {
      setCurrentNote(notes[0]);
    }
  }, [startNote, endNote]);



  // Start listening when game starts
  useEffect(() => {
    if (currentNote && !isMuted) {
      startListening();
    } else {
      stopListening();
    }
    
    return () => {
      stopListening();
    };
  }, [currentNote, isMuted, startListening, stopListening]);

  const changeToRandomNote = useCallback(() => {
    if (availableNotes.length === 0) return;
    
    const randomIndex = Math.floor(Math.random() * availableNotes.length);
    const newNote = availableNotes[randomIndex];
    setCurrentNote(newNote);
    // Play the new note immediately
    if (newNote) {
      setIsPlaying(true);
      generateTone(newNote.frequency, 1, playbackVolume, instrument);
      setTimeout(() => {
        setIsPlaying(false);
      }, 1000);
    }
  }, [availableNotes]);

  const handlePianoNoteSelect = useCallback((note) => {
    setCurrentNote(note);
  }, []);

  const playCurrentNote = useCallback(() => {
    if (!currentNote) return;
    
    setIsPlaying(true);
    generateTone(currentNote.frequency, 1, playbackVolume, instrument);
    
    setTimeout(() => {
      setIsPlaying(false);
    }, 1000);
  }, [currentNote, playbackVolume, instrument]);

  // Handle keyboard events
  const handleKeyDown = useCallback((event) => {
    // Prevent default for all our keys to avoid conflicts
    if (['Space', 'KeyN', 'KeyM', 'Enter', 'Escape'].includes(event.code)) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    if (event.code === 'Space') {
      playCurrentNote();
    } else if (event.code === 'Enter') {
      changeToRandomNote();
    } else if (event.code === 'KeyN') {
      setShowNoteHint(!showNoteHint);
    } else if (event.code === 'KeyM') {
      setIsMuted(!isMuted);
    } else if (event.code === 'Escape') {
      // Reset to default settings and clear localStorage
      setStartNote('C3');
      setEndNote('B3');
      setNoteDisplayCount(14);
      setShowNoteHint(false);

      setPlaybackVolume(0.3);
      setInstrument('grand-piano');
      try {
        localStorage.removeItem('earTraining_startNote');
        localStorage.removeItem('earTraining_endNote');
        localStorage.removeItem('earTraining_noteDisplayCount');
        localStorage.removeItem('earTraining_showNoteHint');

        localStorage.removeItem('earTraining_playbackVolume');
        localStorage.removeItem('earTraining_instrument');
      } catch (error) {
        console.error('Error clearing localStorage:', error);
      }
    }
  }, [showNoteHint, isMuted, playCurrentNote, changeToRandomNote]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown, true); // Use capture phase
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handleKeyDown]);

  if (error) {
    return (
      <div className="card">
        <h2 className="title">Microphone Error</h2>
        <p style={{ marginBottom: '2rem', color: '#ff6b6b' }}>{error}</p>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
          <button 
            className="btn btn-primary" 
            onClick={() => {
              // Try to restart audio
              stopListening();
              setTimeout(() => {
                startListening();
              }, 1000);
            }}
          >
            Retry Microphone
          </button>
          <button className="btn btn-secondary" onClick={() => window.location.reload()}>
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="game-container fullscreen-layout" style={{ 
      display: 'flex', 
      height: '100vh',
      width: '100%',
      overflow: 'hidden',
      maxWidth: '100vw'
    }}>
      {/* Main content area (80% width) */}
      <div style={{ 
        flex: '1',
        display: 'flex',
        flexDirection: 'column',
        padding: '0.8rem',
        gap: '0.4rem',
        minHeight: 0,
        overflow: 'hidden'
      }}>

        
        {/* Pitch Display - takes most of the vertical space */}
        <div style={{ 
          flex: '1', 
          minHeight: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <PitchDisplay 
            targetNote={currentNote}
            currentPitch={isMuted ? null : currentPitch}
            accuracy={isMuted ? 0 : accuracy}
            volume={isMuted ? 0 : volume}
            showNoteHint={showNoteHint}
            noteDisplayCount={noteDisplayCount}
            isMuted={isMuted}
          />
        </div>
        
        {/* Piano keyboard at the bottom */}
        <div style={{ 
          display: 'flex', 
          gap: '0.5rem', 
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          minHeight: 'fit-content'
        }}>
          {showNoteHint && (
            <div className="current-note" style={{ margin: 0 }}>
              {currentNote ? currentNote.name : 'Loading...'}
            </div>
          )}
          
          <PianoKeyboard 
            startNote={startNote}
            endNote={endNote}
            onNoteSelect={handlePianoNoteSelect}
            volume={playbackVolume}
            instrument={instrument}
            currentNote={currentNote}
            showNoteHint={showNoteHint}
          />
        </div>
      </div>
      
      {/* Sidebar (16% width) */}
      <div style={{ 
        width: '16%',
        minWidth: '200px',
        maxWidth: '260px',
        padding: '0.4rem',
        background: 'rgba(0, 0, 0, 0.1)',
        borderLeft: '1px solid rgba(255, 255, 255, 0.2)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.4rem',
        overflowY: 'auto',
        overflowX: 'hidden',
        boxSizing: 'border-box',
        flexShrink: 0
      }}>
        {/* Buttons Section */}
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column',
          gap: '0.3rem'
        }}>
          <button 
            className={`btn ${isPlaying ? 'btn-secondary' : 'btn-primary'}`}
            onClick={playCurrentNote}
            disabled={isPlaying}
            style={{ 
              padding: '0.3rem 0.5rem', 
              fontSize: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.2rem',
              width: '100%'
            }}
          >
            <span style={{ fontSize: '1rem' }}>▶️</span>
            {isPlaying ? 'Playing...' : 'Play (Space)'}
          </button>
          
          <button 
            className="btn btn-secondary"
            onClick={changeToRandomNote}
            style={{ 
              padding: '0.3rem 0.5rem', 
              fontSize: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.2rem',
              width: '100%'
            }}
          >
            <span style={{ fontSize: '1rem' }}>🎲</span>
            Random (Enter)
          </button>
          
          <button 
            className={`btn ${showNoteHint ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowNoteHint(!showNoteHint)}
            style={{ 
              padding: '0.3rem 0.5rem', 
              fontSize: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.2rem',
              width: '100%'
            }}
          >
            <span style={{ fontSize: '1rem' }}>🎵</span>
            Notes (N)
          </button>
          
          <button 
            className={`btn ${isMuted ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setIsMuted(!isMuted)}
            style={{ 
              padding: '0.3rem 0.5rem', 
              fontSize: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.2rem',
              width: '100%'
            }}
          >
            <span style={{ fontSize: '1rem' }}>{isMuted ? '🔇' : '🔊'}</span>
            {isMuted ? 'Unmute (M)' : 'Mute (M)'}
          </button>
        </div>
        
        {/* Volume Bar */}
        <div>
          <div style={{ 
            textAlign: 'center', 
            marginBottom: '0.3rem', 
            fontSize: '0.8rem', 
            fontWeight: '600',
            opacity: 0.9
          }}>
            Microphone Volume
          </div>
          
          <div style={{
            width: '100%',
            height: '15px',
            background: 'rgba(0, 0, 0, 0.3)',
            borderRadius: '8px',
            position: 'relative',
            overflow: 'hidden',
            border: '1px solid rgba(255, 255, 255, 0.2)'
          }}>
            <div 
              style={{ 
                height: '100%',
                background: 'linear-gradient(90deg, #4ecdc4, #ff6b6b)',
                borderRadius: '8px',
                transition: 'none',
                minWidth: '2px',
                width: `${Math.min(100, Math.max(0, volume * 100))}%`
              }}
            ></div>
          </div>
        </div>
        
        {/* Debug information */}
        <div style={{ 
          padding: '0.4rem', 
          background: 'rgba(0, 0, 0, 0.3)', 
          borderRadius: '6px',
          fontSize: '0.65rem',
          textAlign: 'left'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>Debug Info:</div>
          <div>Listening: {isListening ? 'Yes' : 'No'}</div>
          <div>Current: {currentPitch ? `${currentPitch.name} (${currentPitch.frequency.toFixed(1)} Hz)` : 'None'}</div>
          <div>Target: {currentNote ? `${currentNote.name}` : 'None'}</div>
          <div>Accuracy: {accuracy.toFixed(1)}%</div>
          <div>Volume: {(volume * 100).toFixed(1)}%</div>
        </div>
        
        {/* Settings */}
        <div>
          <div style={{ 
            textAlign: 'center', 
            marginBottom: '0.3rem', 
            fontSize: '0.8rem', 
            fontWeight: '600',
            opacity: 0.9
          }}>
            Settings
          </div>
          
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column',
            gap: '0.3rem',
            padding: '0.4rem', 
            background: 'rgba(0, 0, 0, 0.3)', 
            borderRadius: '6px'
          }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.3rem', opacity: 0.8, fontSize: '0.8rem' }}>
                Note Range:
              </label>
              <div style={{ display: 'flex', gap: '0.3rem' }}>
                <select 
                  value={startNote} 
                  onChange={(e) => setStartNote(e.target.value)}
                  style={{ 
                    flex: '1',
                    padding: '0.4rem', 
                    borderRadius: '6px', 
                    border: 'none', 
                    background: 'rgba(255, 255, 255, 0.2)', 
                    color: 'white',
                    fontSize: '0.8rem'
                  }}
                >
                  {availableNoteOptions.map(note => (
                    <option key={note} value={note}>{note}</option>
                  ))}
                </select>
                
                <select 
                  value={endNote} 
                  onChange={(e) => setEndNote(e.target.value)}
                  style={{ 
                    flex: '1',
                    padding: '0.4rem', 
                    borderRadius: '6px', 
                    border: 'none', 
                    background: 'rgba(255, 255, 255, 0.2)', 
                    color: 'white',
                    fontSize: '0.8rem'
                  }}
                >
                  {availableNoteOptions.map(note => (
                    <option key={note} value={note}>{note}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div>
              <label style={{ display: 'block', marginBottom: '0.3rem', opacity: 0.8, fontSize: '0.8rem' }}>
                Visualizer Notes:
              </label>
              <select 
                value={noteDisplayCount} 
                onChange={(e) => setNoteDisplayCount(parseInt(e.target.value))}
                style={{ 
                  width: '100%',
                  padding: '0.4rem', 
                  borderRadius: '6px', 
                  border: 'none', 
                  background: 'rgba(255, 255, 255, 0.2)', 
                  color: 'white',
                  fontSize: '0.8rem'
                }}
              >
                <option value={7}>7 notes</option>
                <option value={14}>14 notes</option>
                <option value={21}>21 notes</option>
                <option value={28}>28 notes</option>
              </select>
            </div>
            
            <div>
              <label style={{ display: 'block', marginBottom: '0.3rem', opacity: 0.8, fontSize: '0.8rem' }}>
                Instrument:
              </label>
              <select 
                value={instrument} 
                onChange={(e) => setInstrument(e.target.value)}
                style={{ 
                  width: '100%',
                  padding: '0.4rem', 
                  borderRadius: '6px', 
                  border: 'none', 
                  background: 'rgba(255, 255, 255, 0.2)', 
                  color: 'white',
                  fontSize: '0.8rem'
                }}
              >
                <option value="sine">Sine Wave</option>
                <option value="grand-piano">Grand Piano</option>
              </select>
            </div>
            
            <div>
              <label style={{ display: 'block', marginBottom: '0.3rem', opacity: 0.8, fontSize: '0.8rem' }}>
                Volume: {(playbackVolume * 100).toFixed(0)}%
              </label>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.01"
                value={playbackVolume} 
                onChange={(e) => setPlaybackVolume(parseFloat(e.target.value))}
                style={{ 
                  width: '100%',
                  height: '5px',
                  borderRadius: '3px',
                  background: 'rgba(255, 255, 255, 0.2)',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              />
            </div>
          </div>
          
          {/* Made by Pouya */}
          <div style={{ 
            marginTop: 'auto',
            paddingTop: '1rem',
            textAlign: 'center',
            fontSize: '0.75rem',
            opacity: 0.7
          }}>
            Made by{' '}
            <a 
              href="https://sanooei.com" 
              target="_blank" 
              rel="noopener noreferrer"
              style={{ 
                color: '#4ecdc4',
                textDecoration: 'none',
                fontWeight: '600'
              }}
              onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
              onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
            >
              Pouya
            </a>
            {' '} with ❤️
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameScreen;
