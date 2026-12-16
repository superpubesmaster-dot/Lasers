import React from 'react';
import { Disc3, Eye, EyeOff } from 'lucide-react';

interface NavbarProps {
  cinemaMode: boolean;
  setCabinMode: (val: boolean) => void;
  activeTrackName: string;
}

export const Navbar: React.FC<NavbarProps> = ({ cinemaMode, setCabinMode, activeTrackName }) => {
  return (
    <header className={`absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-6 py-4 transition-opacity duration-300 ${cinemaMode ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      <div className="flex items-center gap-3 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-cyan-500/30 shadow-[0_0_15px_rgba(0,255,255,0.15)]">
        <Disc3 className="w-5 h-5 text-cyan-400 animate-spin" style={{ animationDuration: '4s' }} />
        <span className="font-bold text-white tracking-wider text-sm bg-gradient-to-r from-cyan-400 to-fuchsia-500 bg-clip-text text-transparent">
          4D LASER STUDIO
        </span>
        <span className="text-xs bg-cyan-950/80 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/30">
          {activeTrackName}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => setCabinMode(!cinemaMode)}
          className="flex items-center gap-2 bg-black/50 hover:bg-black/70 backdrop-blur-md text-cyan-300 hover:text-cyan-200 px-4 py-2 rounded-full border border-cyan-500/30 transition-all text-xs font-medium shadow-[0_0_10px_rgba(0,255,255,0.1)]"
        >
          {cinemaMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          <span>{cinemaMode ? 'Show HUD' : 'Cinema Mode'}</span>
        </button>
      </div>
    </header>
  );
};
