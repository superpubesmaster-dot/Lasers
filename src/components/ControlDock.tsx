import React, { useState } from 'react';
import { LaserSettings, AudioSourceType, BuiltInTrackId, ColorPaletteId, ScanPatternId, Shape4DId, CameraModeId } from '../types';
import { BUILT_IN_TRACKS, audioEngine } from '../audio/audioEngine';
import { Music, Mic, Upload, Sliders, Sparkles, Box, Camera, ChevronUp, ChevronDown, Play, Square } from 'lucide-react';

interface ControlDockProps {
  settings: LaserSettings;
  onChangeSettings: (newSettings: LaserSettings) => void;
  activeSource: AudioSourceType;
  activeTrackId: BuiltInTrackId;
  onSourceChange: (type: AudioSourceType, param?: BuiltInTrackId | File) => void;
  cinemaMode: boolean;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  settings,
  onChangeSettings,
  activeSource,
  activeTrackId,
  onSourceChange,
  cinemaMode
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'audio' | 'lasers' | 'geometry' | 'atmosphere' | 'macros'>('audio');
  const [isPlaying, setIsPlaying] = useState(true);

  if (cinemaMode) return null;

  const handleUpdate = <K extends keyof LaserSettings>(key: K, value: LaserSettings[K]) => {
    onChangeSettings({ ...settings, [key]: value });
  };

  const handleMacro = (macro: 'drop' | 'void' | 'storm' | 'chill') => {
    if (macro === 'drop') {
      onChangeSettings({
        ...settings,
        scanPattern: 'vortex',
        beamIntensity: 1.8,
        audioReactivity: 1.8,
        rotationSpeed4D: { xw: 1.5, yw: 2.0, zw: 1.2 },
        colorPalette: 'acid_rave'
      });
    } else if (macro === 'void') {
      onChangeSettings({
        ...settings,
        scanPattern: 'tunnel',
        beamIntensity: 1.2,
        shape4D: 'tesseract',
        colorPalette: 'ultraviolet',
        rotationSpeed4D: { xw: 0.3, yw: 0.2, zw: 0.5 }
      });
    } else if (macro === 'storm') {
      onChangeSettings({
        ...settings,
        projectorCount: 16,
        scanPattern: 'starburst',
        beamIntensity: 2.0,
        colorPalette: 'laser_green',
        rotationSpeed4D: { xw: 2.0, yw: 1.8, zw: 2.2 }
      });
    } else if (macro === 'chill') {
      onChangeSettings({
        ...settings,
        projectorCount: 6,
        scanPattern: 'lissajous',
        beamIntensity: 0.8,
        audioReactivity: 0.8,
        colorPalette: 'sunset_gradient',
        rotationSpeed4D: { xw: 0.4, yw: 0.4, zw: 0.3 }
      });
    }
  };

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 w-full max-w-[920px] px-4 pointer-events-auto">
      {/* Collapse Toggle */}
      <div className="flex justify-center mb-1">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-1.5 bg-black/70 hover:bg-black/90 backdrop-blur-md text-cyan-300 px-4 py-1 rounded-t-xl border-t border-x border-cyan-500/30 text-xs font-mono transition-all shadow-[0_-5px_15px_rgba(0,255,255,0.1)]"
        >
          <span>{isCollapsed ? '▴ SHOW CONTROL DOCK' : '▾ HIDE CONTROL DOCK'}</span>
          {isCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Main Dock Container */}
      <div className={`bg-black/80 backdrop-blur-xl rounded-2xl border border-cyan-500/30 shadow-[0_0_30px_rgba(0,255,255,0.2)] transition-all duration-300 overflow-hidden ${isCollapsed ? 'max-h-0 opacity-0 border-none' : 'max-h-[380px] opacity-100 p-5'}`}>
        
        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3 mb-4">
          <div className="flex items-center gap-2">
            {[
              { id: 'audio', label: 'Audio / Music', icon: Music },
              { id: 'lasers', label: 'Laser Rig', icon: Sliders },
              { id: 'geometry', label: '4D Geometry', icon: Box },
              { id: 'atmosphere', label: 'Atmosphere & FX', icon: Camera },
              { id: 'macros', label: 'Show Director', icon: Sparkles },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${isActive ? 'bg-gradient-to-r from-cyan-500/20 to-fuchsia-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_10px_rgba(0,255,255,0.15)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={() => {
              if (isPlaying) {
                audioEngine.stopAll();
                setIsPlaying(false);
              } else {
                onSourceChange(activeSource, activeSource === 'synth' ? activeTrackId : undefined);
                setIsPlaying(true);
              }
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-all ${isPlaying ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40' : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'}`}
          >
            {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? 'Stop Audio' : 'Play Audio'}</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="min-h-[180px] max-h-[220px] overflow-y-auto pr-1">
          {activeTab === 'audio' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Audio Source Picker */}
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-mono text-cyan-400">AUDIO SOURCE</span>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => { onSourceChange('synth', activeTrackId); setIsPlaying(true); }}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs text-left transition-all ${activeSource === 'synth' ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'}`}
                  >
                    <Music className="w-4 h-4 text-cyan-400" />
                    <div>
                      <div className="font-medium">Built-in Synth Tracks</div>
                      <div className="text-[10px] text-gray-400">Pulsing electronic beats</div>
                    </div>
                  </button>

                  <button
                    onClick={() => { onSourceChange('mic'); setIsPlaying(true); }}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs text-left transition-all ${activeSource === 'mic' ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'}`}
                  >
                    <Mic className="w-4 h-4 text-fuchsia-400" />
                    <div>
                      <div className="font-medium">Microphone Input</div>
                      <div className="text-[10px] text-gray-400">React to voice, music, or clap</div>
                    </div>
                  </button>

                  <label className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs text-left cursor-pointer transition-all ${activeSource === 'file' ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50' : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'}`}>
                    <Upload className="w-4 h-4 text-green-400" />
                    <div>
                      <div className="font-medium">Upload Audio File</div>
                      <div className="text-[10px] text-gray-400">MP3, WAV, AAC music</div>
                    </div>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          onSourceChange('file', file);
                          setIsPlaying(true);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Built-in Tracks List */}
              <div className="flex flex-col gap-2.5 md:col-span-2">
                <span className="text-xs font-mono text-cyan-400">BUILT-IN EDM / TRANCE TRACKS</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {BUILT_IN_TRACKS.map(track => (
                    <button
                      key={track.id}
                      onClick={() => { onSourceChange('synth', track.id); setIsPlaying(true); }}
                      className={`flex items-center justify-between p-3 rounded-xl border text-xs text-left transition-all ${activeSource === 'synth' && activeTrackId === track.id ? 'bg-gradient-to-r from-cyan-500/25 to-fuchsia-500/25 border-cyan-400 text-white shadow-[0_0_15px_rgba(0,255,255,0.2)]' : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'}`}
                    >
                      <div>
                        <div className="font-bold text-cyan-200">{track.name}</div>
                        <div className="text-[10px] text-gray-400">{track.genre} • {track.bpm} BPM</div>
                      </div>
                      <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    </button>
                  ))}
                </div>

                <div className="mt-2 flex items-center justify-between bg-black/40 p-3 rounded-xl border border-cyan-500/20">
                  <span className="text-xs text-cyan-300 font-mono">Audio Reactivity Sensitivity</span>
                  <input
                    type="range"
                    min="0.2"
                    max="2.5"
                    step="0.1"
                    value={settings.audioReactivity}
                    onChange={(e) => handleUpdate('audioReactivity', parseFloat(e.target.value))}
                    className="w-48 accent-cyan-400 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-cyan-400">{Math.round(settings.audioReactivity * 100)}%</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'lasers' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Projectors count */}
              <div className="flex flex-col gap-2 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <span className="text-xs font-mono text-cyan-400">PROJECTOR RIG DENSITY</span>
                <div className="flex items-center gap-2">
                  {[4, 8, 16, 32].map(count => (
                    <button
                      key={count}
                      onClick={() => handleUpdate('projectorCount', count)}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all ${settings.projectorCount === count ? 'bg-cyan-500 text-black border-cyan-300 shadow-[0_0_10px_rgba(0,255,255,0.4)]' : 'bg-black/40 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/20'}`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scan Patterns */}
              <div className="flex flex-col gap-2 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <span className="text-xs font-mono text-cyan-400">SCAN PATTERN</span>
                <select
                  value={settings.scanPattern}
                  onChange={(e) => handleUpdate('scanPattern', e.target.value as ScanPatternId)}
                  className="bg-black/60 border border-cyan-500/40 text-cyan-200 text-xs rounded-xl p-2.5 focus:outline-none focus:border-cyan-400"
                >
                  <option value="tunnel">Hyper Tunnel</option>
                  <option value="vortex">Laser Vortex</option>
                  <option value="lissajous">Lissajous Waves</option>
                  <option value="starburst">Starburst Nova</option>
                  <option value="lattice">Matrix Lattice</option>
                </select>
              </div>

              {/* Color Palettes */}
              <div className="flex flex-col gap-2 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <span className="text-xs font-mono text-cyan-400">COLOR PALETTE</span>
                <select
                  value={settings.colorPalette}
                  onChange={(e) => handleUpdate('colorPalette', e.target.value as ColorPaletteId)}
                  className="bg-black/60 border border-cyan-500/40 text-cyan-200 text-xs rounded-xl p-2.5 focus:outline-none focus:border-cyan-400"
                >
                  <option value="cyber_neon">Cyber Neon (Cyan/Magenta)</option>
                  <option value="acid_rave">Acid Rave (Lime/Hot Pink)</option>
                  <option value="ultraviolet">Ultraviolet Void</option>
                  <option value="laser_green">Pure Laser Green</option>
                  <option value="sunset_gradient">Sunset Horizon</option>
                  <option value="rainbow_spectrum">Rainbow Spectrum</option>
                  <option value="monochrome">Pure White Monochrome</option>
                </select>
              </div>

              {/* Beam Intensity & Width */}
              <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs font-mono text-cyan-300">
                    <span>Beam Glow Intensity</span>
                    <span>{Math.round(settings.beamIntensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="2.5"
                    step="0.1"
                    value={settings.beamIntensity}
                    onChange={(e) => handleUpdate('beamIntensity', parseFloat(e.target.value))}
                    className="accent-cyan-400"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs font-mono text-cyan-300">
                    <span>Beam Line Width</span>
                    <span>{settings.beamWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={settings.beamWidth}
                    onChange={(e) => handleUpdate('beamWidth', parseInt(e.target.value))}
                    className="accent-cyan-400"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'geometry' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 4D Shape Selector */}
              <div className="flex flex-col gap-2.5 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <span className="text-xs font-mono text-cyan-400">4D HYPER-POLYTOPE</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'tesseract', name: '4D Tesseract' },
                    { id: 'hypersphere', name: 'Hypersphere' },
                    { id: 'clifford_torus', name: 'Clifford Torus' },
                    { id: 'pentachoron', name: 'Pentachoron (4-Simplex)' },
                  ].map(shape => (
                    <button
                      key={shape.id}
                      onClick={() => handleUpdate('shape4D', shape.id as Shape4DId)}
                      className={`p-2.5 rounded-xl border text-xs font-medium text-left transition-all ${settings.shape4D === shape.id ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(0,255,255,0.2)]' : 'bg-black/40 border-white/10 text-gray-300 hover:bg-white/10'}`}
                    >
                      {shape.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4D Rotation Speeds (XW, YW, ZW) */}
              <div className="flex flex-col gap-3 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <span className="text-xs font-mono text-cyan-400">4D ROTATION PLANES (W-AXIS)</span>
                
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs text-cyan-300 font-mono">
                    <span>XW Rotation Speed</span>
                    <span>{settings.rotationSpeed4D.xw.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="3"
                    step="0.1"
                    value={settings.rotationSpeed4D.xw}
                    onChange={(e) => handleUpdate('rotationSpeed4D', { ...settings.rotationSpeed4D, xw: parseFloat(e.target.value) })}
                    className="accent-cyan-400"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs text-cyan-300 font-mono">
                    <span>YW Rotation Speed</span>
                    <span>{settings.rotationSpeed4D.yw.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="3"
                    step="0.1"
                    value={settings.rotationSpeed4D.yw}
                    onChange={(e) => handleUpdate('rotationSpeed4D', { ...settings.rotationSpeed4D, yw: parseFloat(e.target.value) })}
                    className="accent-fuchsia-400"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs text-cyan-300 font-mono">
                    <span>ZW Rotation Speed</span>
                    <span>{settings.rotationSpeed4D.zw.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="3"
                    step="0.1"
                    value={settings.rotationSpeed4D.zw}
                    onChange={(e) => handleUpdate('rotationSpeed4D', { ...settings.rotationSpeed4D, zw: parseFloat(e.target.value) })}
                    className="accent-green-400"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'atmosphere' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Fog / Haze Density */}
              <div className="flex flex-col gap-3 bg-white/5 p-4 rounded-xl border border-white/10">
                <span className="text-xs font-mono text-cyan-400">ATMOSPHERIC HAZE / SMOKE</span>
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs text-cyan-300 font-mono">
                    <span>Fog Density</span>
                    <span>{Math.round(settings.hazeDensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings.hazeDensity}
                    onChange={(e) => handleUpdate('hazeDensity', parseFloat(e.target.value))}
                    className="accent-cyan-400"
                  />
                </div>
                <p className="text-[11px] text-gray-400">
                  Dense haze catches laser beams for high-contrast volumetric light cone visibility.
                </p>
              </div>

              {/* Camera Mode */}
              <div className="flex flex-col gap-3 bg-white/5 p-4 rounded-xl border border-white/10">
                <span className="text-xs font-mono text-cyan-400">CAMERA DIRECTOR MODE</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'orbit', name: 'Stationary Orbit' },
                    { id: 'auto_fly', name: 'Cinematic Flyby' },
                    { id: 'beat_shaker', name: 'Beat Drop Shaker' },
                  ].map(cam => (
                    <button
                      key={cam.id}
                      onClick={() => handleUpdate('cameraMode', cam.id as CameraModeId)}
                      className={`p-2.5 rounded-xl border text-xs font-medium text-left transition-all ${settings.cameraMode === cam.id ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(0,255,255,0.2)]' : 'bg-black/40 border-white/10 text-gray-300 hover:bg-white/10'}`}
                    >
                      {cam.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'macros' && (
            <div className="flex flex-col gap-3">
              <span className="text-xs font-mono text-cyan-400">INSTANT SHOW DIRECTOR MACROS</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <button
                  onClick={() => handleMacro('drop')}
                  className="p-4 rounded-xl bg-gradient-to-br from-fuchsia-600/30 to-purple-900/40 border border-fuchsia-500/40 text-left hover:border-fuchsia-400 transition-all shadow-[0_0_15px_rgba(255,0,255,0.2)]"
                >
                  <div className="font-bold text-fuchsia-300 text-sm">DROP THE BASS</div>
                  <div className="text-[11px] text-gray-300 mt-1">Maximum reactivity & acid vortex lasers</div>
                </button>

                <button
                  onClick={() => handleMacro('void')}
                  className="p-4 rounded-xl bg-gradient-to-br from-cyan-600/30 to-blue-900/40 border border-cyan-500/40 text-left hover:border-cyan-400 transition-all shadow-[0_0_15px_rgba(0,255,255,0.2)]"
                >
                  <div className="font-bold text-cyan-300 text-sm">HYPERSATIN VOID</div>
                  <div className="text-[11px] text-gray-300 mt-1">Ultraviolet tesseract tunnel</div>
                </button>

                <button
                  onClick={() => handleMacro('storm')}
                  className="p-4 rounded-xl bg-gradient-to-br from-green-600/30 to-emerald-900/40 border border-green-500/40 text-left hover:border-green-400 transition-all shadow-[0_0_15px_rgba(0,255,255,0.2)]"
                >
                  <div className="font-bold text-green-300 text-sm">LASER STORM 32</div>
                  <div className="text-[11px] text-gray-300 mt-1">32 high-power green laser starburst</div>
                </button>

                <button
                  onClick={() => handleMacro('chill')}
                  className="p-4 rounded-xl bg-gradient-to-br from-orange-600/30 to-yellow-900/40 border border-orange-500/40 text-left hover:border-orange-400 transition-all shadow-[0_0_15px_rgba(255,165,0,0.2)]"
                >
                  <div className="font-bold text-orange-300 text-sm">SUNSET LISSAJOUS</div>
                  <div className="text-[11px] text-gray-300 mt-1">Smooth ambient wave motion</div>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
