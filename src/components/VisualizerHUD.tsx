import React from 'react';
import { AudioMetrics } from '../types';
import { Activity, Zap } from 'lucide-react';

interface VisualizerHUDProps {
  metrics: AudioMetrics;
  cinemaMode: boolean;
}

export const VisualizerHUD: React.FC<VisualizerHUDProps> = ({ metrics, cinemaMode }) => {
  if (cinemaMode) return null;

  const { bass, mid, treble, isBeat, frequencyData } = metrics;
  const bars = Array.from({ length: 24 }, (_, i) => {
    const val = frequencyData[i * 4] || 0;
    return val / 255;
  });

  return (
    <div className="absolute top-20 right-6 z-20 flex flex-col gap-3 pointer-events-none">
      {/* Frequency Bars */}
      <div className="bg-black/50 backdrop-blur-md p-3 rounded-xl border border-cyan-500/20 shadow-lg flex flex-col gap-2">
        <div className="flex items-center justify-between text-[10px] text-cyan-400 font-mono tracking-wider">
          <span className="flex items-center gap-1"><Activity className="w-3 h-3" /> SPECTRUM EQ</span>
          <span className={`${isBeat ? 'text-fuchsia-400 font-bold scale-110' : 'text-gray-400'} transition-all flex items-center gap-1`}>
            <Zap className="w-3 h-3" /> {isBeat ? 'BEAT DROP' : 'LIVE'}
          </span>
        </div>
        <div className="flex items-end gap-1 h-12 w-48">
          {bars.map((val, idx) => (
            <div
              key={idx}
              className="flex-1 rounded-t bg-gradient-to-t from-cyan-500 to-fuchsia-500 transition-all duration-75"
              style={{ height: `${Math.max(10, val * 100)}%` }}
            />
          ))}
        </div>
      </div>

      {/* EQ Band Meters */}
      <div className="bg-black/50 backdrop-blur-md p-3 rounded-xl border border-cyan-500/20 shadow-lg flex flex-col gap-2 font-mono text-[10px]">
        <div className="flex justify-between text-cyan-300">
          <span>BASS: {Math.round(bass * 100)}%</span>
          <div className="w-24 bg-gray-800 rounded-full h-1.5 overflow-hidden">
            <div className="bg-cyan-400 h-full transition-all duration-75" style={{ width: `${bass * 100}%` }} />
          </div>
        </div>
        <div className="flex justify-between text-cyan-300">
          <span>MID: {Math.round(mid * 100)}%</span>
          <div className="w-24 bg-gray-800 rounded-full h-1.5 overflow-hidden">
            <div className="bg-fuchsia-400 h-full transition-all duration-75" style={{ width: `${mid * 100}%` }} />
          </div>
        </div>
        <div className="flex justify-between text-cyan-300">
          <span>TREB: {Math.round(treble * 100)}%</span>
          <div className="w-24 bg-gray-800 rounded-full h-1.5 overflow-hidden">
            <div className="bg-green-400 h-full transition-all duration-75" style={{ width: `${treble * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};
