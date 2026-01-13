
import React, { useState, useEffect, useRef } from 'react';
import { ProductionBlueprint, Language, VisualAsset } from '../types';
import { generateAIClip, generateFrameImage } from '../services/geminiService';
import { jsPDF } from 'https://esm.sh/jspdf@2.5.1';
import html2canvas from 'https://esm.sh/html2canvas@1.4.1';

interface BlueprintDisplayProps {
  blueprint: ProductionBlueprint;
  onClose: () => void;
  language?: Language;
}

// Fix: Use AIStudio interface name to match global expectations
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    aistudio?: AIStudio;
  }
}

const LoadingClock = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <circle cx="12" cy="12" r="10" strokeWidth="2" opacity="0.2"/>
    <path d="M12 7v5l3 2" strokeWidth="2" strokeLinecap="round" className="animate-clock-hand"/>
  </svg>
);

export const BlueprintDisplay: React.FC<BlueprintDisplayProps> = ({ blueprint, onClose, language = 'ru' }) => {
  const [generating, setGenerating] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Per-frame image generation state
  const [frameImages, setFrameImages] = useState<Record<number, string>>({});
  const [generatingFrames, setGeneratingFrames] = useState<Record<number, boolean>>({});
  const [generatingStoryboard, setGeneratingStoryboard] = useState(false);

  // Visual Assets state
  const [assetImages, setAssetImages] = useState<Record<number, string>>({});
  const [generatingAssets, setGeneratingAssets] = useState<Record<number, boolean>>({});

  const messages = language === 'ru' ? [
    "Настраиваем камеры...",
    "Запускаем нейронные цеха...",
    "Рендерим кадры по чертежам...",
    "Оптимизируем виральность...",
    "Почти готово. Остались детали..."
  ] : [
    "Setting up cameras...",
    "Starting neural workshops...",
    "Rendering frames from blueprints...",
    "Optimizing virality...",
    "Almost there. Finishing touches..."
  ];

  useEffect(() => {
    let interval: any;
    if (generating) {
      let i = 0;
      setLoadingMessage(messages[0]);
      interval = setInterval(() => {
        i = (i + 1) % messages.length;
        setLoadingMessage(messages[i]);
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [generating, messages]);

  const handleGenerate = async () => {
    try {
      const hasKey = await window.aistudio?.hasSelectedApiKey();
      if (!hasKey) {
        await window.aistudio?.openSelectKey();
      }

      setGenerating(true);
      setError(null);
      const url = await generateAIClip(blueprint);
      setGeneratedVideoUrl(url);
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
        await window.aistudio?.openSelectKey();
      }
      setError(language === 'ru' ? 'Ошибка генерации. Попробуйте снова.' : 'Generation error. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleVisualizeFrame = async (idx: number, prompt: string) => {
    try {
      setGeneratingFrames(prev => ({ ...prev, [idx]: true }));
      const imageUrl = await generateFrameImage(prompt);
      setFrameImages(prev => ({ ...prev, [idx]: imageUrl }));
    } catch (err) {
      console.error("Frame visualization error:", err);
    } finally {
      setGeneratingFrames(prev => ({ ...prev, [idx]: false }));
    }
  };

  const handleGenerateStoryboard = async () => {
    setGeneratingStoryboard(true);
    for (let i = 0; i < blueprint.frames.length; i++) {
      if (!frameImages[i]) {
        await handleVisualizeFrame(i, blueprint.frames[i].visual);
      }
    }
    setGeneratingStoryboard(false);
  };

  const handleGenerateAsset = async (idx: number, prompt: string) => {
    try {
      setGeneratingAssets(prev => ({ ...prev, [idx]: true }));
      const imageUrl = await generateFrameImage(prompt);
      setAssetImages(prev => ({ ...prev, [idx]: imageUrl }));
    } catch (err) {
      console.error("Asset generation error:", err);
    } finally {
      setGeneratingAssets(prev => ({ ...prev, [idx]: false }));
    }
  };

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleDownloadImage = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadPDF = async () => {
    if (!contentRef.current) return;
    
    setDownloadingPdf(true);
    try {
      const canvas = await html2canvas(contentRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#0a0a0a',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      
      // ratio to fit width
      const ratio = pageWidth / (imgWidth / 2);
      const scaledHeight = (imgHeight / 2) * ratio;

      let heightLeft = scaledHeight;
      let position = 0;

      while (heightLeft > 0) {
        pdf.addImage(imgData, 'JPEG', 0, position, pageWidth, scaledHeight);
        heightLeft -= pageHeight;
        if (heightLeft > 0) {
          position -= pageHeight;
          pdf.addPage();
        }
      }

      pdf.save(`Blueprint_${blueprint.titleProposal?.substring(0, 20).replace(/\s+/g, '_') || 'Project'}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      setError(language === 'ru' ? 'Ошибка создания PDF.' : 'PDF Generation failed.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const t = {
    title: language === 'ru' ? 'План' : 'Plan',
    hook: language === 'ru' ? 'Хук (Крючок)' : 'Hook',
    storytelling: language === 'ru' ? 'Сторителлинг' : 'Storytelling',
    equipment: language === 'ru' ? 'Оборудование' : 'Equipment',
    breakdown: language === 'ru' ? 'Покадровый разбор' : 'Frame Breakdown',
    text: language === 'ru' ? 'Текст' : 'Text',
    none: language === 'ru' ? 'Нет' : 'None',
    transition: language === 'ru' ? 'Переход' : 'Transition',
    cut: language === 'ru' ? 'Склейка' : 'Cut',
    cta: language === 'ru' ? 'Призыв к действию (CTA)' : 'Call to Action (CTA)',
    share: language === 'ru' ? 'Создать свой клип AI' : 'Generate AI Clip',
    downloadPdf: language === 'ru' ? 'PDF план' : 'PDF Plan',
    billingInfo: language === 'ru' ? 'Для генерации видео требуется API ключ с привязанным биллингом.' : 'Video generation requires an API key with billing enabled.',
    billingLink: 'ai.google.dev/gemini-api/docs/billing',
    suggestedTitle: language === 'ru' ? 'Заголовок (Catchy)' : 'Viral Title',
    suggestedDesc: language === 'ru' ? 'Описание и теги' : 'Viral Description',
    copy: language === 'ru' ? 'Копировать' : 'Copy',
    copied: language === 'ru' ? 'Готово!' : 'Copied!',
    visualize: language === 'ru' ? 'Визуализировать' : 'Visualize',
    visualAssets: language === 'ru' ? 'Визуальные ассеты AI' : 'AI Visual Assets',
    genStoryboard: language === 'ru' ? 'Создать раскадровку' : 'Generate Storyboard',
    genAsset: language === 'ru' ? 'Сгенерировать ассет' : 'Generate Asset',
    download: language === 'ru' ? 'Скачать' : 'Download',
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/95 animate-in fade-in duration-300">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-8 gap-4">
          <h2 className="text-xl sm:text-3xl font-black uppercase italic tracking-tighter text-[#bd1e06] shrink-0">
            {language === 'ru' ? 'Производство' : 'Production'}
          </h2>
          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              onClick={handleDownloadPDF}
              disabled={downloadingPdf}
              className="flex items-center gap-1 sm:gap-2 px-2.5 py-1.5 sm:px-4 sm:py-2 bg-[#bd1e06] hover:bg-[#9e1905] border border-white/10 rounded-xl text-[8px] sm:text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50 whitespace-nowrap"
            >
              {downloadingPdf ? <LoadingClock className="w-3 h-3 sm:w-4 sm:h-4" /> : (
                <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              )}
              {t.downloadPdf}
            </button>
            <button 
              onClick={onClose}
              className="p-1.5 sm:p-2 rounded-full hover:bg-white/10 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div ref={contentRef} className="p-4 rounded-3xl bg-[#0a0a0a]">
          {/* Viral Packaging Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            {blueprint.titleProposal && (
              <div className="glass p-6 rounded-2xl border-l-4 border-l-[#bd1e06] relative group">
                <h4 className="text-[10px] font-black text-[#bd1e06] uppercase tracking-widest mb-3">{t.suggestedTitle}</h4>
                <p className="text-xl font-black tracking-tight mb-4">"{blueprint.titleProposal}"</p>
                <button 
                  onClick={() => handleCopy(blueprint.titleProposal!, 'title')}
                  className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 transition-all ${copiedField === 'title' ? 'text-green-500' : 'text-white/40'}`}
                >
                  {copiedField === 'title' ? t.copied : t.copy}
                </button>
              </div>
            )}
            {blueprint.descriptionProposal && (
              <div className="glass p-6 rounded-2xl border-l-4 border-l-blue-500 relative group">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-3">{t.suggestedDesc}</h4>
                <p className="text-xs text-white/70 mb-4 line-clamp-3 leading-relaxed">{blueprint.descriptionProposal}</p>
                <button 
                  onClick={() => handleCopy(blueprint.descriptionProposal!, 'desc')}
                  className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 transition-all ${copiedField === 'desc' ? 'text-green-500' : 'text-white/40'}`}
                >
                  {copiedField === 'desc' ? t.copied : t.copy}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <div className="glass p-6 rounded-2xl border-l-4 border-l-[#bd1e06]">
              <h4 className="text-[10px] font-black text-[#bd1e06] uppercase tracking-widest mb-2">{t.hook}</h4>
              <p className="text-lg text-white/90 leading-relaxed font-bold italic">"{blueprint.hook}"</p>
            </div>
            <div className="glass p-6 rounded-2xl border-l-4 border-l-blue-500">
              <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-2">{t.storytelling}</h4>
              <p className="text-lg text-white/90 leading-relaxed">{blueprint.storytelling}</p>
            </div>
            <div className="glass p-6 rounded-2xl border-l-4 border-l-yellow-500">
              <h4 className="text-[10px] font-black text-yellow-500 uppercase tracking-widest mb-2">{t.equipment}</h4>
              <ul className="list-disc list-inside text-white/70 space-y-1">
                {blueprint.equipmentNeeded?.map((item, idx) => (
                  <li key={idx} className="text-sm font-bold">{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Visual Assets Section */}
          <div className="mb-12 space-y-6">
            <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {t.visualAssets}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {blueprint.visualAssets?.map((asset, idx) => (
                <div key={idx} className="glass rounded-2xl overflow-hidden border border-white/5 flex flex-col bg-white/[0.01]">
                  <div className="aspect-square relative bg-black flex items-center justify-center">
                    {assetImages[idx] ? (
                      <img src={assetImages[idx]} className="w-full h-full object-cover animate-in fade-in duration-500" alt={asset.name} />
                    ) : (
                      <div className="text-center p-4">
                        {generatingAssets[idx] ? (
                          <LoadingClock className="w-8 h-8 mx-auto text-purple-500 mb-2" />
                        ) : (
                          <div className="w-8 h-8 mx-auto text-white/10 mb-2">
                             <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                          </div>
                        )}
                        <span className="text-[8px] font-black uppercase text-white/30 tracking-widest">{t.visualize}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h5 className="text-[10px] font-black uppercase tracking-widest text-purple-400 mb-1">{asset.name}</h5>
                      <p className="text-[8px] text-white/40 line-clamp-2 italic mb-3">"{asset.prompt}"</p>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleGenerateAsset(idx, asset.prompt)}
                        disabled={generatingAssets[idx]}
                        className="flex-1 py-2 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-[8px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
                      >
                        {generatingAssets[idx] ? <LoadingClock className="w-3 h-3 mx-auto" /> : t.genAsset}
                      </button>
                      {assetImages[idx] && (
                        <button 
                          onClick={() => handleDownloadImage(assetImages[idx], `asset_${idx}.png`)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-all"
                        >
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#bd1e06]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
                {t.breakdown}
              </h3>
              <button 
                onClick={handleGenerateStoryboard}
                disabled={generatingStoryboard}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-600/30 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all"
              >
                {generatingStoryboard ? <LoadingClock className="w-3 h-3" /> : (
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                )}
                {t.genStoryboard}
              </button>
            </div>
            
            <div className="relative border-l-2 border-white/10 ml-4 pl-8 space-y-12 py-4">
              {blueprint.frames.map((frame, index) => (
                <div key={index} className="relative group">
                  <div className="absolute -left-[41px] top-0 w-4 h-4 rounded-full bg-[#bd1e06] ring-4 ring-red-500/10 group-hover:scale-125 transition-transform" />
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <div>
                        <span className="inline-block px-3 py-1 rounded bg-[#bd1e06]/10 text-[#bd1e06] text-[10px] font-black mb-3">{frame.timestamp}</span>
                        <h5 className="text-xl font-black uppercase tracking-tight text-white mb-2">{frame.visual}</h5>
                        <div className="flex flex-wrap gap-2">
                          <span className="text-xs font-bold text-white/30 flex items-center gap-1">
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.982 5.982 0 0115 10a5.982 5.982 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.982 3.982 0 0013 10a3.982 3.982 0 00-1.172-2.828a1 1 0 010-1.415z"/></svg>
                            {frame.audio}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleVisualizeFrame(index, frame.visual)}
                          disabled={generatingFrames[index]}
                          className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-[#bd1e06]/20 border border-white/10 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
                        >
                          {generatingFrames[index] ? <LoadingClock /> : (
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          )}
                          {t.visualize}
                        </button>
                        {frameImages[index] && (
                          <button 
                            onClick={() => handleDownloadImage(frameImages[index], `frame_${index}.png`)}
                            className="p-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-all text-[9px] font-black uppercase flex items-center gap-2"
                          >
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                            {t.download}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {frameImages[index] && (
                        <div className="relative aspect-[9/16] w-full max-w-[180px] mx-auto rounded-xl overflow-hidden border border-white/10 shadow-xl animate-in zoom-in-95 duration-500">
                           <img src={frameImages[index]} alt="Frame visualization" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="glass p-5 rounded-2xl border border-white/5 bg-white/[0.02] space-y-2">
                        <p className="text-xs text-white/40 uppercase tracking-widest"><span className="font-black text-white/60">{t.text}:</span> {frame.textOverlay || t.none}</p>
                        <p className="text-xs text-white/40 uppercase tracking-widest"><span className="font-black text-white/60">{t.transition}:</span> {frame.transition || t.cut}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-12 p-8 glass rounded-3xl text-center border-t-4 border-t-green-600">
            <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-green-500 mb-2">{t.cta}</h4>
            <p className="text-xl font-bold text-white italic">"{blueprint.cta}"</p>
          </div>
        </div>

        <div className="mt-8 space-y-6">
          {generatedVideoUrl && (
            <div className="animate-in zoom-in-95 duration-500">
              <h3 className="text-xl font-black uppercase italic text-[#bd1e06] mb-4">
                {language === 'ru' ? 'Сгенерированный клип' : 'Generated Clip'}
              </h3>
              <div className="max-w-sm mx-auto glass p-3 rounded-[2rem] border-[#bd1e06]/30">
                <video src={generatedVideoUrl} controls autoPlay className="w-full aspect-[9/16] object-cover rounded-[1.5rem]" />
              </div>
            </div>
          )}

          <div className="p-8 glass rounded-3xl text-center space-y-6">
            {error && <p className="text-red-500 font-bold mb-4">{error}</p>}
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={handleGenerate}
                disabled={generating}
                className="px-10 py-4 rounded-xl bg-green-600 text-white text-xs font-black uppercase tracking-widest hover:bg-green-500 transition-all shadow-xl shadow-green-900/20 disabled:opacity-50 disabled:cursor-not-allowed min-w-[200px]"
              >
                {generating ? (
                  <div className="flex items-center gap-3">
                    <LoadingClock className="w-4 h-4 text-white" />
                    {loadingMessage}
                  </div>
                ) : t.share}
              </button>
            </div>
            
            <p className="text-[8px] text-white/20 uppercase tracking-widest">
              {t.billingInfo} <a href={`https://${t.billingLink}`} target="_blank" className="underline">{t.billingLink}</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
