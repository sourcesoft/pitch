// Note frequencies (A4 = 440Hz)
const NOTE_FREQUENCIES = {
  'C': 261.63, 'C#': 277.18, 'D': 293.66, 'D#': 311.13,
  'E': 329.63, 'F': 349.23, 'F#': 369.99, 'G': 392.00,
  'G#': 415.30, 'A': 440.00, 'A#': 466.16, 'B': 493.88
};

// Piano samples (simplified piano-like tones)
const PIANO_SAMPLES = {
  'C': 261.63, 'D': 293.66, 'E': 329.63, 'F': 349.23, 'G': 392.00, 'A': 440.00, 'B': 493.88
};

// Generate all notes from C0 to C8 (C major scale only)
const generateAllNotes = () => {
  const notes = [];
  const noteNames = ['C', 'D', 'E', 'F', 'G', 'A', 'B']; // C major scale only
  
  for (let octave = 0; octave <= 8; octave++) {
    for (let noteIndex = 0; noteIndex < noteNames.length; noteIndex++) {
      const noteName = noteNames[noteIndex];
      const frequency = NOTE_FREQUENCIES[noteName] * Math.pow(2, octave - 4);
      notes.push({
        name: `${noteName}${octave}`,
        frequency: frequency,
        note: noteName,
        octave: octave
      });
    }
  }
  
  return notes;
};

// Get notes within a range
export const getNotesInRange = (startNote, endNote) => {
  const allNotes = generateAllNotes();
  const startIndex = allNotes.findIndex(note => note.name === startNote);
  const endIndex = allNotes.findIndex(note => note.name === endNote);
  
  if (startIndex === -1 || endIndex === -1) {
    return [];
  }
  
  return allNotes.slice(startIndex, endIndex + 1);
};

// Generate a tone with different instruments
export const generateTone = (frequency, duration = 1, volume = 0.3, instrument = 'grand-piano') => {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  
  // Set oscillator type based on instrument
  if (instrument === 'grand-piano') {
    // Use triangle wave for piano-like sound with harmonics
    oscillator.type = 'triangle';
    
    // Add a second oscillator for richer piano sound
    const oscillator2 = audioContext.createOscillator();
    const gainNode2 = audioContext.createGain();
    
    oscillator2.connect(gainNode2);
    gainNode2.connect(audioContext.destination);
    
    oscillator2.frequency.setValueAtTime(frequency * 2, audioContext.currentTime); // Octave up
    oscillator2.type = 'sine';
    
    // Amplify volume by 2x to allow for higher levels
    const amplifiedVolume = volume * 2;
    
    // Main oscillator
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(amplifiedVolume * 0.7, audioContext.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    
    // Second oscillator (harmonics)
    gainNode2.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode2.gain.linearRampToValueAtTime(amplifiedVolume * 0.3, audioContext.currentTime + 0.01);
    gainNode2.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
    oscillator2.start(audioContext.currentTime);
    oscillator2.stop(audioContext.currentTime + duration);
    
    return audioContext;
  } else {
    // Default sine wave
    oscillator.type = 'sine';
    
    // Add fade in/out to prevent clicks
    // Amplify volume by 2x to allow for higher levels
    const amplifiedVolume = volume * 2;
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(amplifiedVolume, audioContext.currentTime + 0.01);
    gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
    
    return audioContext;
  }
};

// Pitch detection using autocorrelation
export const detectPitch = (audioData, sampleRate) => {
  const bufferSize = audioData.length;
  const correlations = new Float32Array(bufferSize);
  
  // Calculate RMS to check if there's enough signal
  let rms = 0;
  for (let i = 0; i < bufferSize; i++) {
    rms += audioData[i] * audioData[i];
  }
  rms = Math.sqrt(rms / bufferSize);
  
  // Only process if there's enough signal
  if (rms < 0.01) {
    return null;
  }
  
  // Autocorrelation
  for (let lag = 0; lag < bufferSize; lag++) {
    let sum = 0;
    for (let i = 0; i < bufferSize - lag; i++) {
      sum += audioData[i] * audioData[i + lag];
    }
    correlations[lag] = sum;
  }
  
  // Find the first peak after the initial drop
  let maxCorrelation = 0;
  let maxIndex = 0;
  
  // Start from a minimum lag to avoid detecting very high frequencies
  const minLag = Math.floor(sampleRate / 2000); // 2000 Hz max
  const maxLag = Math.floor(sampleRate / 80);   // 80 Hz min
  
  for (let i = minLag; i < maxLag && i < bufferSize / 2; i++) {
    if (correlations[i] > maxCorrelation) {
      maxCorrelation = correlations[i];
      maxIndex = i;
    }
  }
  
  // Convert lag to frequency
  const frequency = sampleRate / maxIndex;
  
  // Only return frequency if correlation is strong enough and in reasonable range
  if (maxCorrelation > 0.01 && frequency >= 80 && frequency <= 2000) {
    return frequency;
  }
  
  return null;
};

// Convert frequency to note name (C major scale only)
export const frequencyToNote = (frequency) => {
  if (!frequency || frequency < 20 || frequency > 20000) {
    return null;
  }
  
  const A4 = 440;
  const C0 = A4 * Math.pow(2, -4.75);
  const halfStepsBelowMiddleC = Math.round(12 * Math.log2(frequency / C0));
  const octave = Math.floor(halfStepsBelowMiddleC / 12);
  const noteIndex = (halfStepsBelowMiddleC % 12 + 12) % 12;
  
  // Map to C major scale only for display purposes
  const allNoteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const cMajorNoteNames = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  
  // Find the closest C major note for display
  const detectedNote = allNoteNames[noteIndex];
  let closestNote = 'C';
  let minDistance = 12;
  
  for (const cMajorNote of cMajorNoteNames) {
    const cMajorIndex = allNoteNames.indexOf(cMajorNote);
    const distance = Math.abs(noteIndex - cMajorIndex);
    if (distance < minDistance) {
      minDistance = distance;
      closestNote = cMajorNote;
    }
  }
  
  return {
    name: `${closestNote}${octave}`,
    frequency: frequency, // Use actual detected frequency, not mapped frequency
    note: closestNote,
    octave: octave
  };
};

// Calculate pitch accuracy (how close the sung pitch is to the target)
export const calculateAccuracy = (targetFrequency, sungFrequency) => {
  if (!sungFrequency || !targetFrequency) {
    return 0;
  }
  
  const cents = 1200 * Math.log2(sungFrequency / targetFrequency);
  const accuracy = Math.max(0, 100 - Math.abs(cents) / 2); // 2 cents = 1% accuracy
  
  return Math.min(100, accuracy);
};

// Get accuracy level for display
export const getAccuracyLevel = (accuracy) => {
  if (accuracy >= 80) return 'good';
  if (accuracy >= 50) return 'close';
  return 'far';
};
