import { useEffect, useRef, useCallback } from 'react';
import { AudioEngine, FFTProcessor } from '@spectrum/audio-engine';
import { useStore } from '../store/useStore';
import { EQUALIZER_BANDS } from '@spectrum/shared';

let engineSingleton: AudioEngine | null = null;
let fftProcessor = new FFTProcessor(64);
let initCount = 0;

export function getAudioEngine(): AudioEngine | null {
  return engineSingleton;
}

export function getFFTData(): { frequency: Float32Array } {
  const engine = engineSingleton;
  if (!engine || !engine.analyserNode) {
    return { frequency: new Float32Array(64) };
  }
  const raw = engine.getAnalyserData();
  const bands = fftProcessor.process(raw.frequency, 1);
  const smoothed = fftProcessor.smooth(
    bands,
    new Float32Array(64).fill(0),
    0,
  );
  return { frequency: smoothed };
}

function ensureEngine(): AudioEngine {
  if (!engineSingleton) {
    engineSingleton = new AudioEngine();
    engineSingleton.createEqualizer(EQUALIZER_BANDS);
  }
  return engineSingleton;
}

export function useAudioPlayer() {
  const rafRef = useRef<number | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    initCount++;

    const engine = ensureEngine();

    const unsub = engine.subscribe((state: any) => {
      useStore.setState({ audio: state });
    });

    const tick = () => {
      const s = useStore.getState();
      if (s.audio.isPlaying && !s.audio.isPaused) {
        useStore.setState({
          audio: { ...s.audio, currentTime: engine.state.currentTime },
        });
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      initCount--;
      if (initCount <= 0) {
        unsub();
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        engine.dispose();
        engineSingleton = null;
      }
    };
  }, []);

  const loadFile = useCallback(async (file: File) => {
    const engine = ensureEngine();
    await engine.loadFile(file);
    useStore.setState({
      audioFile: file,
      audioBuffer: engine.decodedBuffer,
      audio: { ...engine.state, duration: engine.decodedBuffer?.duration ?? 0 },
    });
  }, []);

  const togglePlay = useCallback(() => {
    const engine = ensureEngine();
    const s = engine.state;
    if (s.isPlaying && !s.isPaused) {
      engine.pause();
    } else {
      engine.play();
    }
  }, []);

  const stop = useCallback(() => { ensureEngine().stop(); }, []);
  const seek = useCallback((time: number) => { ensureEngine().seek(time); }, []);
  const setVolume = useCallback((vol: number) => { ensureEngine().setVolume(vol); }, []);

  const toggleMute = useCallback(() => {
    const engine = ensureEngine();
    engine.setMuted(!engine.state.isMuted);
  }, []);

  const toggleLoop = useCallback(() => {
    const engine = ensureEngine();
    engine.setLooping(!engine.state.isLooping);
  }, []);

  const setEqualizerBand = useCallback((index: number, gain: number) => {
    ensureEngine().setEqualizerBand(index, gain);
  }, []);

  const applyEqualizerPreset = useCallback((name: string) => {
    ensureEngine().applyEqualizerPreset(name);
  }, []);

  return {
    loadFile, togglePlay, stop, seek, setVolume, toggleMute, toggleLoop,
    setEqualizerBand, applyEqualizerPreset,
  };
}
