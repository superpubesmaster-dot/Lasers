import { AudioMetrics, BuiltInTrackId, AudioSourceType } from '../types';

export const BUILT_IN_TRACKS: { id: BuiltInTrackId; name: string; genre: string; bpm: number; }[] = [
  { id: 'cyber_pulse', name: 'Cyber Pulse 138', genre: 'Cyberpunk Trance', bpm: 138 },
  { id: 'neon_trance', name: 'Neon Euphoria', genre: 'Progressive House', bpm: 128 },
  { id: 'dubstep_wub', name: 'Cyber Wub Drop', genre: 'Heavy Dubstep', bpm: 140 },
  { id: 'trap_808', name: 'Sub-Zero Trap 808', genre: 'Hybrid Trap', bpm: 150 },
  { id: 'hyperspace_void', name: 'Hyperspace Void', genre: 'Dark Techno', bpm: 135 },
  { id: 'acid_rave', name: 'Acid 303 Breakdown', genre: 'Hard Acid', bpm: 142 },
  { id: 'strobe_euphoria', name: 'Strobe Overdrive', genre: 'EDM Banger', bpm: 150 },
];

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private audioSourceNode: MediaElementAudioSourceNode | null = null;
  
  // Synth sequencer state
  private isPlayingSynth = false;
  private synthTimer: number | null = null;
  private currentTrackId: BuiltInTrackId = 'dubstep_wub';
  private step = 0;
  private beatTime = 0;

  // Analysis buffers
  private freqData = new Uint8Array(128);
  private lastBass = 0;
  private beatCooldown = 0;

  constructor() {
    // AudioContext initialized on user interaction
  }

  private initCtx() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public async setSource(type: AudioSourceType, param?: BuiltInTrackId | File | MediaStream): Promise<void> {
    this.initCtx();
    this.stopAll();

    if (type === 'mic') {
      try {
        this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (this.ctx && this.analyser) {
          this.micSource = this.ctx.createMediaStreamSource(this.micStream);
          this.micSource.connect(this.analyser);
        }
      } catch (err) {
        console.error('Microphone access denied:', err);
        throw err;
      }
    } else if (type === 'file' && param instanceof File) {
      const url = URL.createObjectURL(param);
      this.audioElement = new Audio(url);
      this.audioElement.crossOrigin = 'anonymous';
      this.audioElement.loop = true;
      if (this.ctx && this.analyser) {
        this.audioSourceNode = this.ctx.createMediaElementSource(this.audioElement);
        this.audioSourceNode.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
      }
      await this.audioElement.play();
    } else if (type === 'synth' && typeof param === 'string') {
      this.currentTrackId = param;
      this.startSynthLoop();
    }
  }

  public stopAll() {
    if (this.micStream) {
      this.micStream.getTracks().forEach(t => t.stop());
      this.micStream = null;
    }
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement = null;
    }
    if (this.audioSourceNode) {
      this.audioSourceNode.disconnect();
      this.audioSourceNode = null;
    }
    this.stopSynthLoop();
  }

  private startSynthLoop() {
    this.isPlayingSynth = true;
    const track = BUILT_IN_TRACKS.find(t => t.id === this.currentTrackId) || BUILT_IN_TRACKS[0];
    const intervalMs = (60 / track.bpm) * 250; // 16th notes

    this.step = 0;
    this.beatTime = performance.now();

    const playStep = () => {
      if (!this.isPlayingSynth || !this.ctx) return;

      const now = this.ctx.currentTime;
      const trackDef = this.currentTrackId;

      if (trackDef === 'dubstep_wub') {
        // Dubstep pattern (140 BPM, half-time snare on step 8, heavy wub bass)
        if (this.step % 8 === 0) {
          this.playDubstepKick(now);
        }
        if (this.step === 8) {
          this.playTrapSnare(now, true); // Massive snare
        }
        if (this.step % 2 === 0) {
          this.playHiHat(now, false);
        }
        if (this.step % 4 === 2 || this.step % 4 === 3) {
          this.playWubBass(now, this.step);
        }
      } else if (trackDef === 'trap_808') {
        // Trap pattern (150 BPM, 808 sub bass, triplet hi-hat rolls, snare on 8)
        if (this.step % 8 === 0 || this.step === 10) {
          this.playTrap808(now);
        }
        if (this.step === 8) {
          this.playTrapSnare(now, false);
        }
        // Rolling hi-hats
        this.playHiHat(now, true);
        if (this.step % 2 === 1) {
          this.playHiHat(now, true);
        }
      } else {
        // Standard EDM / Trance / Acid tracks
        if (this.step % 4 === 0) {
          this.playKick(now);
        }
        if (this.step % 2 === 1 || this.step % 2 === 0) {
          this.playHiHat(now, trackDef === 'acid_rave');
        }
        const bassNotes = [110, 110, 164.81, 130.81, 146.83, 110, 220, 196];
        const note = bassNotes[(Math.floor(this.step / 2)) % bassNotes.length];
        if (this.step % 2 === 0) {
          this.playSynthNote(now, note, trackDef);
        }
      }

      this.step = (this.step + 1) % 16;
      this.synthTimer = window.setTimeout(playStep, intervalMs);
    };

    playStep();
  }

  private stopSynthLoop() {
    this.isPlayingSynth = false;
    if (this.synthTimer !== null) {
      clearTimeout(this.synthTimer);
      this.synthTimer = null;
    }
  }

  private playKick(time: number) {
    if (!this.ctx || !this.analyser) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(30, time + 0.12);

    gain.gain.setValueAtTime(1.0, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

    osc.connect(gain);
    gain.connect(this.analyser);

    osc.start(time);
    osc.stop(time + 0.15);
  }

  private playDubstepKick(time: number) {
    if (!this.ctx || !this.analyser) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.frequency.setValueAtTime(220, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.2);

    gain.gain.setValueAtTime(1.2, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

    osc.connect(gain);
    gain.connect(this.analyser);

    osc.start(time);
    osc.stop(time + 0.25);
  }

  private playTrap808(time: number) {
    if (!this.ctx || !this.analyser) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, time);
    osc.frequency.exponentialRampToValueAtTime(35, time + 0.35);

    gain.gain.setValueAtTime(1.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);

    osc.connect(gain);
    gain.connect(this.analyser);

    osc.start(time);
    osc.stop(time + 0.4);
  }

  private playTrapSnare(time: number, isDubstepClap: boolean) {
    if (!this.ctx || !this.analyser) return;
    const bufferSize = this.ctx.sampleRate * 0.2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isDubstepClap ? 1800 : 2500;
    filter.Q.value = 1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isDubstepClap ? 1.2 : 0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.analyser);

    noise.start(time);
  }

  private playWubBass(time: number, stepIndex: number) {
    if (!this.ctx || !this.analyser) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, time); // Low A1

    filter.type = 'lowpass';
    const filterFreq = 200 + Math.abs(Math.sin(stepIndex * 0.8)) * 3500;
    filter.frequency.setValueAtTime(filterFreq, time);
    filter.Q.value = 8; // Heavy resonance for wub sound

    gain.gain.setValueAtTime(0.7, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.analyser);

    osc.start(time);
    osc.stop(time + 0.18);
  }

  private playHiHat(time: number, isFast: boolean) {
    if (!this.ctx || !this.analyser) return;
    const bufferSize = this.ctx.sampleRate * 0.04;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = isFast ? 9000 : 6000;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isFast ? 0.25 : 0.35, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.analyser);

    noise.start(time);
  }

  private playSynthNote(time: number, freq: number, trackId: BuiltInTrackId) {
    if (!this.ctx || !this.analyser) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = trackId === 'acid_rave' ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(trackId === 'acid_rave' ? 2500 : 1200, time);
    filter.frequency.exponentialRampToValueAtTime(300, time + 0.2);
    filter.Q.value = trackId === 'acid_rave' ? 12 : 4;

    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.analyser);

    osc.start(time);
    osc.stop(time + 0.25);
  }

  public getMetrics(): AudioMetrics {
    if (!this.analyser) {
      return { bass: 0, mid: 0, treble: 0, overall: 0, isBeat: false, frequencyData: this.freqData };
    }

    this.analyser.getByteFrequencyData(this.freqData);

    let bassSum = 0;
    let midSum = 0;
    let trebleSum = 0;

    const bassCount = 10;
    const midCount = 40;
    const trebleCount = 78;

    for (let i = 0; i < bassCount; i++) bassSum += this.freqData[i];
    for (let i = bassCount; i < bassCount + midCount; i++) midSum += this.freqData[i];
    for (let i = bassCount + midCount; i < bassCount + midCount + trebleCount; i++) trebleSum += this.freqData[i];

    const bass = bassSum / (bassCount * 255);
    const mid = midSum / (midCount * 255);
    const treble = trebleSum / (trebleCount * 255);
    const overall = (bass * 1.5 + mid + treble * 0.8) / 3.3;

    let isBeat = false;
    const now = performance.now();
    if (bass > 0.6 && bass > this.lastBass + 0.12 && now - this.beatCooldown > 220) {
      isBeat = true;
      this.beatCooldown = now;
    }
    this.lastBass = bass;

    return { bass, mid, treble, overall, isBeat, frequencyData: this.freqData };
  }

  public switchTrack(trackId: BuiltInTrackId) {
    this.currentTrackId = trackId;
    if (this.isPlayingSynth) {
      this.stopSynthLoop();
      this.startSynthLoop();
    }
  }
}

export const audioEngine = new AudioEngine();
