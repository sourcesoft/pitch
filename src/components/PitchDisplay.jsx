import React, { useEffect, useRef, useState } from 'react';

const PitchDisplay = ({ targetNote, currentPitch, accuracy, volume, showNoteHint, noteDisplayCount = 14, isMuted = false }) => {
  const canvasRef = useRef(null);
  const [pitchHistory, setPitchHistory] = useState([]);
  const [startTime, setStartTime] = useState(null);
  
  // Generate note scale for Y-axis
  const generateNoteScale = () => {
    if (!targetNote) return [];
    
    const noteNames = ['C', 'D', 'E', 'F', 'G', 'A', 'B']; // C major scale only
    const notes = [];
    
    // Find target note index
    const targetIndex = noteNames.indexOf(targetNote.note);
    const targetOctave = targetNote.octave;
    
    // Generate notes based on noteDisplayCount (half before, target, half after)
    const halfCount = Math.floor(noteDisplayCount / 2);
    for (let i = -halfCount; i <= halfCount; i++) {
      let noteIndex = targetIndex + i;
      let octave = targetOctave;
      
      // Handle octave changes
      while (noteIndex < 0) {
        noteIndex += 7; // 7 notes in C major scale
        octave--;
      }
      while (noteIndex >= 7) {
        noteIndex -= 7; // 7 notes in C major scale
        octave++;
      }
      
      const noteName = noteNames[noteIndex];
      const frequency = 440 * Math.pow(2, (noteIndex - 9 + (octave - 4) * 12) / 12);
      
      notes.push({
        name: `${noteName}${octave}`,
        frequency: frequency,
        note: noteName,
        octave: octave,
        isTarget: noteName === targetNote.note && octave === targetNote.octave
      });
    }
    
    // Ensure we have exactly noteDisplayCount notes
    while (notes.length < noteDisplayCount) {
      // Add more notes if we don't have enough
      const lastNote = notes[notes.length - 1];
      let nextIndex = noteNames.indexOf(lastNote.note) + 1;
      let nextOctave = lastNote.octave;
      
      if (nextIndex >= 7) {
        nextIndex = 0;
        nextOctave++;
      }
      
      const nextNoteName = noteNames[nextIndex];
      const nextFrequency = 440 * Math.pow(2, (nextIndex - 9 + (nextOctave - 4) * 12) / 12);
      
      notes.push({
        name: `${nextNoteName}${nextOctave}`,
        frequency: nextFrequency,
        note: nextNoteName,
        octave: nextOctave,
        isTarget: false
      });
    }
    
    return notes.slice(0, noteDisplayCount);
  };

  // Convert frequency to Y position (continuous, not snapping to notes)
  const frequencyToY = (frequency, canvasHeight) => {
    if (!frequency || !targetNote) return canvasHeight / 2;
    
    const noteScale = generateNoteScale();
    if (noteScale.length === 0) return canvasHeight / 2;
    
    // Find the frequency range of our scale
    const minFreq = Math.min(...noteScale.map(note => note.frequency));
    const maxFreq = Math.max(...noteScale.map(note => note.frequency));
    
    // Add some padding to show frequencies slightly outside the scale
    const freqRange = maxFreq - minFreq;
    const padding = freqRange * 0.2; // 20% padding
    const paddedMinFreq = minFreq - padding;
    const paddedMaxFreq = maxFreq + padding;
    
    // Map frequency to Y position (inverted: higher frequencies at top)
    const normalizedFreq = (frequency - paddedMinFreq) / (paddedMaxFreq - paddedMinFreq);
    const yPosition = normalizedFreq * canvasHeight;
    return canvasHeight - yPosition; // Invert Y axis
  };

  // Convert time to X position (relative to current time for scrolling effect)
  const timeToX = (time, canvasWidth) => {
    const now = Date.now();
    const elapsed = now - time;
    const maxTime = 5000; // 5 seconds of history
    const x = canvasWidth - (elapsed / maxTime) * canvasWidth;
    return Math.max(0, Math.min(canvasWidth, x));
  };



  // Update pitch history with throttling
  useEffect(() => {
    if (currentPitch && currentPitch.frequency && !isMuted) {
      const now = Date.now();
      if (!startTime) {
        setStartTime(now);
      }
      
      setPitchHistory(prev => {
        // Only add new point if enough time has passed (throttle to ~30fps)
        const lastPoint = prev[prev.length - 1];
        if (lastPoint && now - lastPoint.time < 33) {
          return prev;
        }
        
        const newHistory = [...prev, {
          time: now,
          frequency: currentPitch.frequency,
          volume: volume
        }];
        
        // Keep only last 5 seconds of data (max ~150 points at 30fps)
        const cutoffTime = now - 5000;
        return newHistory.filter(point => point.time > cutoffTime);
      });
    }
  }, [currentPitch, volume, startTime, isMuted]);

  // Set canvas size once on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const setCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    };
    
    // Initial size
    setCanvasSize();
    
    // If container is still small, wait for it to be ready
    const checkSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.height < 200) {
        setTimeout(checkSize, 50);
      } else {
        setCanvasSize();
      }
    };
    
    // Start checking after a short delay
    setTimeout(checkSize, 50);
  }, []); // Only run once on mount

      // Draw the graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Wait a bit for canvas to be sized
    setTimeout(() => {
      let lastDrawTime = 0;
      const frameRate = 30; // Limit to 30 FPS
      const frameInterval = 1000 / frameRate;
      let animationId = null;
      
      // Cache static elements
      let cachedNoteScale = null;
      let cachedTargetY = null;
      let lastPitchHistoryLength = 0;
      let lastCurrentPitch = null;
      let lastIsMuted = null;
      let staticCanvasDrawn = false;
      
      const drawStaticElements = () => {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        if (width < 100 || height < 100) return;
        
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        // Generate note scale
        if (!cachedNoteScale || cachedNoteScale.length !== noteDisplayCount) {
          cachedNoteScale = generateNoteScale();
          cachedTargetY = null;
        }
        
        // Draw background grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        
        // Horizontal lines for notes
        cachedNoteScale.forEach((note, index) => {
          const spacing = height / Math.max(1, cachedNoteScale.length - 1);
          const y = index * spacing;
          
          ctx.beginPath();
          ctx.moveTo(0, height - y);
          ctx.lineTo(width, height - y);
          ctx.stroke();
          
          // Draw note labels
          if (showNoteHint) {
            ctx.fillStyle = note.isTarget ? '#4ecdc4' : 'rgba(255, 255, 255, 0.6)';
            ctx.font = '12px Arial';
            ctx.textAlign = 'right';
            ctx.fillText(note.name, width - 5, height - y + 4);
          }
        });
        
        // Target note line
        if (targetNote && !cachedTargetY) {
          const targetIndex = cachedNoteScale.findIndex(note => note.isTarget);
          if (targetIndex !== -1) {
            const spacing = height / Math.max(1, cachedNoteScale.length - 1);
            cachedTargetY = height - (targetIndex * spacing);
          }
        }
        
        if (cachedTargetY !== null) {
          ctx.strokeStyle = '#4ecdc4';
          ctx.lineWidth = 3;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(0, cachedTargetY);
          ctx.lineTo(width, cachedTargetY);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        
        staticCanvasDrawn = true;
      };
      
      const drawFrame = () => {
        const now = Date.now();
        if (now - lastDrawTime < frameInterval) {
          animationId = requestAnimationFrame(drawFrame);
          return;
        }
        lastDrawTime = now;
        
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        if (width < 100 || height < 100) {
          animationId = requestAnimationFrame(drawFrame);
          return;
        }
        
        // If muted, only draw static elements once and stop animation
        if (isMuted) {
          if (!staticCanvasDrawn || lastIsMuted !== isMuted) {
            drawStaticElements();
            
            // Draw muted indicator
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.font = '16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('🔇 MUTED', width / 2, height / 2);
            
            lastIsMuted = isMuted;
          }
          // Stop animation loop when muted
          return;
        }
        
        // If not muted, draw everything
        if (!staticCanvasDrawn || lastIsMuted !== isMuted) {
          drawStaticElements();
          lastIsMuted = isMuted;
        }
        
        // Draw pitch history only if it changed
        if (pitchHistory.length !== lastPitchHistoryLength && pitchHistory.length > 1) {
          const recentHistory = pitchHistory.slice(-100);
          
          ctx.strokeStyle = '#ff6b6b';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          
          ctx.beginPath();
          let firstPoint = true;
          
          recentHistory.forEach(point => {
            const x = timeToX(point.time, width);
            const y = frequencyToY(point.frequency, height);
            
            if (firstPoint) {
              ctx.moveTo(x, y);
              firstPoint = false;
            } else {
              ctx.lineTo(x, y);
            }
          });
          
          ctx.stroke();
          
          // Draw footsteps
          recentHistory.slice(-50).forEach(point => {
            const x = timeToX(point.time, width);
            const y = frequencyToY(point.frequency, height);
            
            const radius = Math.max(2, Math.min(8, point.volume * 20));
            
            ctx.fillStyle = '#ff6b6b';
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, 2 * Math.PI);
            ctx.fill();
            
            ctx.shadowColor = '#ff6b6b';
            ctx.shadowBlur = 5;
            ctx.fill();
            ctx.shadowBlur = 0;
          });
          
          lastPitchHistoryLength = pitchHistory.length;
        }
        
        // Draw current position if it changed
        const currentPitchKey = currentPitch ? `${currentPitch.frequency}-${isMuted}` : 'null';
        if (currentPitchKey !== lastCurrentPitch) {
          if (currentPitch && currentPitch.frequency && !isMuted) {
            const x = width - 20;
            const y = frequencyToY(currentPitch.frequency, height);
            
            ctx.fillStyle = '#4ecdc4';
            ctx.beginPath();
            ctx.arc(x, y, 10, 0, 2 * Math.PI);
            ctx.fill();
            
            ctx.shadowColor = '#4ecdc4';
            ctx.shadowBlur = 10;
            ctx.fill();
            ctx.shadowBlur = 0;
          }
          
          lastCurrentPitch = currentPitchKey;
        }
        
        // Continue animation only if not muted
        if (!isMuted) {
          animationId = requestAnimationFrame(drawFrame);
        }
      };
      
      // Start animation loop
      drawFrame();
      
      // Cleanup
      return () => {
        if (animationId) {
          cancelAnimationFrame(animationId);
        }
      };
    }, 100); // Close setTimeout
  }, [pitchHistory, targetNote, showNoteHint, noteDisplayCount, currentPitch, isMuted]);

  const getAccuracyText = () => {
    if (!currentPitch || !targetNote) {
      return 'Sing to see your pitch!';
    }
    
    if (accuracy >= 80) {
      return 'Excellent!';
    } else if (accuracy >= 50) {
      return 'Getting closer!';
    } else {
      return 'Keep trying!';
    }
  };

  return (
    <div>
      <div className="pitch-display fullscreen-pitch" style={{ 
        width: '100%', 
        height: '100%',
        background: 'rgba(0, 0, 0, 0.2)',
        borderRadius: '10px',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            height: '100%',
            display: 'block'
          }}
        />
        
        {/* Current and target note info overlay */}
        {currentPitch && (
          <div style={{ 
            position: 'absolute', 
            top: '10px', 
            left: '10px', 
            fontSize: '0.8rem',
            opacity: 0.8,
            background: 'rgba(0, 0, 0, 0.5)',
            padding: '4px 8px',
            borderRadius: '4px'
          }}>
            Current: {currentPitch.name} ({currentPitch.frequency.toFixed(1)} Hz)
          </div>
        )}
      </div>
    </div>
  );
};

export default PitchDisplay;
