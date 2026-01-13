
import React from 'react';
import { Language } from '../types';

interface HeaderProps {
  onShowTrends: () => void;
  onShowAnalyzer: () => void;
  onShowProfile?: () => void;
  onShowTraining?: () => void;
  language: Language;
  onToggleLanguage: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onShowTrends, onShowAnalyzer, onShowProfile, onShowTraining, language, onToggleLanguage }) => {
  return (
    <header className="sticky top-0 z-50 glass border-b border-white/5 px-6 py-1.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2 group cursor-pointer" onClick={onShowTrends}>
          <div className="relative w-7 h-7 flex items-center justify-center">
             <div className="absolute inset-0 bg-[#bd1e06] rounded-md rotate-45 opacity-20 group-hover:rotate-90 transition-transform duration-500"></div>
             <svg viewBox="0 0 100 100" className="w-5 h-5 relative z-10 fill-[#bd1e06]">
                <path d="M50 10 L60 30 L80 30 L70 45 L80 65 L60 65 L50 85 L40 65 L20 65 L30 45 L20 30 L40 30 Z" />
                <circle cx="50" cy="48" r="22" fill="black" />
                <path d="M42 38 L65 48 L42 58 Z" fill="#bd1e06" />
             </svg>
          </div>
          <div className="flex flex-col">
            <h1 className="text-xs font-black tracking-tighter leading-none uppercase">
              {language === 'ru' ? 'Контент ' : 'Content '}
              <span className="text-[#bd1e06]">{language === 'ru' ? 'Завод' : 'Factory'}</span> Pro
            </h1>
            <span className="text-[7px] font-bold text-white/30 uppercase tracking-[0.2em] mt-0.5">
              {language === 'ru' ? 'Content Factory Pro' : 'Контент Завод Pro'}
            </span>
          </div>
        </div>
        
        <nav className="hidden md:flex items-center gap-6">
          <button 
            onClick={onShowTrends}
            className="text-[9px] font-black uppercase tracking-widest text-white/50 hover:text-[#bd1e06] transition-colors"
          >
            {language === 'ru' ? 'Тренды' : 'Trends'}
          </button>
          <button 
            onClick={onShowAnalyzer}
            className="text-[9px] font-black uppercase tracking-widest text-white/50 hover:text-[#bd1e06] transition-colors"
          >
            {language === 'ru' ? 'Анализатор' : 'Analyzer'}
          </button>
          <button 
            onClick={onShowTraining}
            className="text-[9px] font-black uppercase tracking-widest text-white/50 hover:text-[#bd1e06] transition-colors"
          >
            {language === 'ru' ? 'Обучение' : 'Training'}
          </button>
          <button 
            onClick={onShowProfile}
            className="text-[9px] font-black uppercase tracking-widest text-white/50 hover:text-[#bd1e06] transition-colors"
          >
            {language === 'ru' ? 'Кабинет' : 'Cabinet'}
          </button>
          <div className="h-2.5 w-[1px] bg-white/10"></div>
          <span className="text-[8px] font-bold text-[#bd1e06] opacity-50 uppercase tracking-widest">
            Real Distract Deconstruct
          </span>
        </nav>

        <div className="flex items-center gap-2.5">
          <button 
            onClick={onToggleLanguage}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded border border-white/10 text-[8px] font-black uppercase tracking-widest text-white/70 hover:bg-white/5 transition-all"
          >
            <span className={language === 'ru' ? 'text-[#bd1e06]' : ''}>RU</span>
            <div className="w-[1px] h-2 bg-white/20"></div>
            <span className={language === 'en' ? 'text-[#bd1e06]' : ''}>EN</span>
          </button>

          <button 
            onClick={onShowProfile}
            className="hidden sm:flex w-7 h-7 items-center justify-center rounded-full bg-white/5 border border-white/10 hover:border-[#bd1e06] transition-all group"
          >
            <svg className="w-3.5 h-3.5 text-white/60 group-hover:text-[#bd1e06]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </button>

          <button 
            onClick={onShowAnalyzer}
            className="px-3 py-1.5 rounded-md bg-[#bd1e06] text-white text-[9px] font-black uppercase tracking-widest hover:bg-[#9e1905] transition-all active:scale-95 shadow-md shadow-red-900/10"
          >
            {language === 'ru' ? 'Загрузить' : 'Upload'}
          </button>
        </div>
      </div>
    </header>
  );
};
