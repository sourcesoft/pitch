import { useState, useEffect, useRef, useCallback } from 'react';
import { detectPitch, frequencyToNote, calculateAccuracy } from '../utils/audioUtils';

export const useAudio = (targetFrequency) => {
  const [isListening, setIsListening] = useState(false);
  const [currentPitch, setCurrentPitch] = useState(null);
  const [accuracy, setAccuracy] = useState(0);
  const [volume, setVolume] = useState(0);
  const [error, setError] = useState(null);
  const previousVolumeRef = useRef(0);
  
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const microphoneRef = useRef(null);
  const animationFrameRef = useRef(null);
  const streamRef = useRef(null);

  // Initialize audio context
  const initializeAudio = useCallback(async () => {
    try {
      setError(null);
      
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        } 
      });
      
      streamRef.current = stream;
      
      // Create audio context
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioContext;
      
      // Create analyser node
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.3; // Less smoothing for more responsive detection
      analyserRef.current = analyser;
      
      // Create microphone source
      const microphone = audioContext.createMediaStreamSource(stream);
      microphoneRef.current = microphone;
      
      // Connect microphone to analyser
      microphone.connect(analyser);
      
      // Add stream error handling
      stream.getTracks().forEach(track => {
        track.onended = () => {
          console.log('Audio track ended, attempting to restart...');
          setError('Microphone connection lost. Please refresh the page.');
          setIsListening(false);
        };
        
        track.onerror = (error) => {
          console.error('Audio track error:', error);
          setError('Microphone error. Please refresh the page.');
          setIsListening(false);
        };
      });
      
      return true;
    } catch (err) {
      setError('Microphone access denied. Please allow microphone access to use pitch detection.');
      console.error('Audio initialization error:', err);
      return false;
    }
  }, []);

  // Start listening for pitch
  const startListening = useCallback(async () => {
    if (!audioContextRef.current) {
      const success = await initializeAudio();
      if (!success) return;
    }
    
    // Resume audio context if suspended
    if (audioContextRef.current.state === 'suspended') {
      try {
        await audioContextRef.current.resume();
      } catch (err) {
        console.error('Failed to resume audio context:', err);
        setError('Audio context suspended. Please refresh the page.');
        return;
      }
    }
    
    setIsListening(true);
    setCurrentPitch(null);
    setAccuracy(0);
    setError(null);
    
    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Float32Array(bufferLength);
    
    const updatePitch = () => {
      if (!isListening) return;
      
      try {
        analyser.getFloatTimeDomainData(dataArray);
        
        // Calculate volume (RMS) with better sensitivity
        let rms = 0;
        for (let i = 0; i < dataArray.length; i++) {
          rms += dataArray[i] * dataArray[i];
        }
        rms = Math.sqrt(rms / dataArray.length);
        
        // More reasonable amplification with smoothing
        const amplifiedVolume = Math.min(1, rms * 20); // Amplify by 20x, cap at 1
        
        // Apply smoothing to prevent sudden jumps
        const smoothingFactor = 0.3;
        const smoothedVolume = (amplifiedVolume * smoothingFactor) + (previousVolumeRef.current * (1 - smoothingFactor));
        previousVolumeRef.current = smoothedVolume;
        
        setVolume(smoothedVolume);
        
        const pitch = detectPitch(dataArray, audioContextRef.current.sampleRate);
        
        if (pitch && pitch > 80 && pitch < 2000) { // Filter out very low/high frequencies
          const note = frequencyToNote(pitch);
          setCurrentPitch(note);
          
          if (targetFrequency) {
            const acc = calculateAccuracy(targetFrequency, pitch);
            setAccuracy(acc);
          }
        } else {
          setCurrentPitch(null);
          setAccuracy(0);
        }
      } catch (err) {
        console.error('Audio processing error:', err);
        setError('Microphone connection lost. Please refresh the page.');
        setIsListening(false);
        return;
      }
      
      animationFrameRef.current = requestAnimationFrame(updatePitch);
    };
    
    updatePitch();
  }, [isListening, targetFrequency, initializeAudio]);

  // Stop listening
  const stopListening = useCallback(() => {
    setIsListening(false);
    setCurrentPitch(null);
    setAccuracy(0);
    setVolume(0);
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopListening();
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [stopListening]);

  return {
    isListening,
    currentPitch,
    accuracy,
    volume,
    error,
    startListening,
    stopListening
  };
};
