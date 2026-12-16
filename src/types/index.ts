export type AudioSourceType = 'synth' | 'mic' | 'file';

export type BuiltInTrackId = 'cyber_pulse' | 'neon_trance' | 'hyperspace_void' | 'acid_rave' | 'strobe_euphoria' | 'dubstep_wub' | 'trap_808';

export interface BuiltInTrack {
  id: BuiltInTrackId;
  name: string;
  genre: string;
  bpm: number;
}

export type ColorPaletteId = 'cyber_neon' | 'acid_rave' | 'ultraviolet' | 'laser_green' | 'sunset_gradient' | 'rainbow_spectrum' | 'monochrome';

export type ScanPatternId = 'tunnel' | 'vortex' | 'lissajous' | 'starburst' | 'lattice' | 'dna_helix';

export type Shape4DId = 'tesseract' | 'hypersphere' | 'clifford_torus' | 'pentachoron';

export type CameraModeId = 'orbit' | 'auto_fly' | 'cockpit' | 'beat_shaker';

export interface LaserSettings {
  projectorCount: number; // 4, 8, 16, 32
  colorPalette: ColorPaletteId;
  scanPattern: ScanPatternId;
  beamIntensity: number; // 0.2 to 2.0
  beamWidth: number; // 1 to 5
  strobeSpeed: number; // 0 to 10
  hazeDensity: number; // 0.0 to 1.0
  rotationSpeed4D: {
    xw: number;
    yw: number;
    zw: number;
  };
  shape4D: Shape4DId;
  cameraMode: CameraModeId;
  audioReactivity: number; // 0.0 to 2.0
}

export interface AudioMetrics {
  bass: number; // 0 to 1
  mid: number; // 0 to 1
  treble: number; // 0 to 1
  overall: number; // 0 to 1
  isBeat: boolean;
  frequencyData: Uint8Array;
}
