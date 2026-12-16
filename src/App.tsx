import React, { useEffect, useRef, useState } from 'react';
import { LaserSettings, AudioSourceType, BuiltInTrackId, AudioMetrics } from './types';
import { audioEngine, BUILT_IN_TRACKS } from './audio/audioEngine';
import { LaserSceneController } from './three/laserScene';
import { Navbar } from './components/Navbar';
import { VisualizerHUD } from './components/VisualizerHUD';
import { ControlDock } from './components/ControlDock';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<LaserSceneController | null>(null);

  const [settings, setSettings] = useState<LaserSettings>({
    projectorCount: 8,
    colorPalette: 'cyber_neon',
    scanPattern: 'tunnel',
    beamIntensity: 1.2,
    beamWidth: 2,
    strobeSpeed: 5,
    hazeDensity: 0.5,
    rotationSpeed4D: { xw: 1.0, yw: 0.8, zw: 0.5 },
    shape4D: 'tesseract',
    cameraMode: 'orbit',
    audioReactivity: 1.2,
  });

  const [activeSource, setActiveSource] = useState<AudioSourceType>('synth');
  const [activeTrackId, setActiveTrackId] = useState<BuiltInTrackId>('cyber_pulse');
  const [cinemaMode, setCinemaMode] = useState<boolean>(false);
  const [metrics, setMetrics] = useState<AudioMetrics>({
    bass: 0,
    mid: 0,
    treble: 0,
    overall: 0,
    isBeat: false,
    frequencyData: new Uint8Array(128)
  });

  // Initialize Three.js scene
  useEffect(() => {
    if (!containerRef.current) return;
    const controller = new LaserSceneController(containerRef.current, settings);
    controllerRef.current = controller;

    // Start default synth track on mount
    audioEngine.setSource('synth', 'cyber_pulse').catch(err => console.log('Audio init notice:', err));

    // Audio polling loop
    let animId = 0;
    const pollAudio = () => {
      const m = audioEngine.getMetrics();
      setMetrics(m);
      if (controllerRef.current) {
        controllerRef.current.updateAudioMetrics(m);
      }
      animId = requestAnimationFrame(pollAudio);
    };
    animId = requestAnimationFrame(pollAudio);

    return () => {
      cancelAnimationFrame(animId);
      audioEngine.stopAll();
      controller.dispose();
    };
  }, []);

  const handleSettingsChange = (newSettings: LaserSettings) => {
    setSettings(newSettings);
    if (controllerRef.current) {
      controllerRef.current.updateSettings(newSettings);
    }
  };

  const handleSourceChange = async (type: AudioSourceType, param?: BuiltInTrackId | File) => {
    setActiveSource(type);
    if (type === 'synth' && typeof param === 'string') {
      setActiveTrackId(param);
    }
    try {
      await audioEngine.setSource(type, param);
    } catch (err) {
      console.error('Failed to set audio source:', err);
    }
  };

  const activeTrack = BUILT_IN_TRACKS.find(t => t.id === activeTrackId);
  const activeTrackName = activeSource === 'synth' ? (activeTrack?.name || 'Cyber Pulse') : (activeSource === 'mic' ? 'Microphone Live' : 'Custom Audio File');

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none font-sans">
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Top Navbar */}
      <Navbar
        cinemaMode={cinemaMode}
        setCabinMode={setCinemaMode}
        activeTrackName={activeTrackName}
      />

      {/* Live Visualizer HUD */}
      <VisualizerHUD metrics={metrics} cinemaMode={cinemaMode} />

      {/* Glassmorphic Bottom Control Dock */}
      <ControlDock
        settings={settings}
        onChangeSettings={handleSettingsChange}
        activeSource={activeSource}
        activeTrackId={activeTrackId}
        onSourceChange={handleSourceChange}
        cinemaMode={cinemaMode}
      />
    </div>
  );
}
