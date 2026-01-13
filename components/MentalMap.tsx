
import React from 'react';
import { MentalMapNode, Language } from '../types';

interface MentalMapProps {
  nodes: MentalMapNode[];
  language: Language;
}

export const MentalMap: React.FC<MentalMapProps> = ({ nodes, language }) => {
  const centralLabel = language === 'ru' ? 'ЯДРО КОНТЕНТА' : 'CONTENT CORE';

  return (
    <div className="relative w-full py-12 px-4 overflow-x-auto min-h-[500px] flex items-center justify-center bg-[#0a0a0a]">
      {/* Visual background elements */}
      <div className="absolute inset-0 overflow-hidden opacity-10 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-white/20 rounded-full"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] border border-[#bd1e06]/20 rounded-full"></div>
      </div>

      <div className="relative flex flex-col md:flex-row items-center gap-12 md:gap-24">
        {/* Left Side Nodes */}
        <div className="flex flex-col gap-12 order-2 md:order-1">
          {nodes.slice(0, 2).map((node, idx) => (
            <div key={idx} className="relative group max-w-[200px]">
              <div className="glass p-4 rounded-xl border-l-4 border-l-[#bd1e06] group-hover:bg-white/[0.05] transition-all duration-300">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-[#bd1e06] mb-2">{node.category}</h5>
                <ul className="space-y-1.5">
                  {node.points.map((p, pIdx) => (
                    <li key={pIdx} className="text-[10px] font-bold text-white/60 leading-tight">• {p}</li>
                  ))}
                </ul>
              </div>
              {/* Connection Line (Desktop) */}
              <div className="hidden md:block absolute top-1/2 -right-12 w-12 h-[1px] bg-gradient-to-r from-[#bd1e06]/40 to-transparent"></div>
            </div>
          ))}
        </div>

        {/* Central Hub */}
        <div className="relative order-1 md:order-2">
          <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-gradient-to-br from-[#bd1e06] to-[#6b1104] flex items-center justify-center p-1 border-4 border-white/10 shadow-[0_0_50px_rgba(189,30,6,0.3)] animate-pulse">
            <div className="w-full h-full rounded-full border-2 border-dashed border-white/20 flex items-center justify-center p-4">
              <span className="text-center text-[10px] md:text-xs font-black uppercase tracking-[0.2em] leading-tight">
                {centralLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Right Side Nodes */}
        <div className="flex flex-col gap-12 order-3">
          {nodes.slice(2, 4).map((node, idx) => (
            <div key={idx} className="relative group max-w-[200px]">
              <div className="glass p-4 rounded-xl border-r-4 border-r-blue-500 group-hover:bg-white/[0.05] transition-all duration-300 text-right">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-2">{node.category}</h5>
                <ul className="space-y-1.5">
                  {node.points.map((p, pIdx) => (
                    <li key={pIdx} className="text-[10px] font-bold text-white/60 leading-tight">{p} •</li>
                  ))}
                </ul>
              </div>
              {/* Connection Line (Desktop) */}
              <div className="hidden md:block absolute top-1/2 -left-12 w-12 h-[1px] bg-gradient-to-l from-blue-500/40 to-transparent"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
