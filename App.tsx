
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { findTrendingReels, deconstructReel, analyzeUploadedVideo } from './services/geminiService';
import { TrendResult, ProductionBlueprint, TimeRange, Language, GroundingSource, CountryPaymentData, PaymentMethod } from './types';
import { BlueprintDisplay } from './components/BlueprintDisplay';
import { MentalMap } from './components/MentalMap';

const PAYMENT_DATA: CountryPaymentData[] = [
  {
    code: 'RU',
    name: 'Россия',
    flag: '🇷🇺',
    methods: [
      { id: 'sbp', name: 'СБП', icon: '📲', description: 'Перевод на 89213212009' },
      { id: 'mir', name: 'Карта МИР', icon: '💳', description: 'Любые банки РФ' },
      { id: 'yoomoney', name: 'ЮMoney', icon: '🟣', description: 'Кошелек или карта' },
      { id: 'crypto', name: 'Криптовалюта', icon: '₿', description: 'USDT, BTC, ETH' },
    ]
  },
  {
    code: 'US',
    name: 'USA',
    flag: '🇺🇸',
    methods: [
      { id: 'stripe', name: 'Stripe', icon: '💳', description: 'Credit or Debit Card' },
      { id: 'paypal', name: 'PayPal', icon: '🔵', description: 'Express Checkout' },
      { id: 'applepay', name: 'Apple Pay', icon: '🍏', description: 'Quick mobile payment' },
      { id: 'crypto', name: 'Crypto', icon: '₿', description: 'USDT, BTC, ETH' },
    ]
  },
  {
    code: 'EU',
    name: 'Europe',
    flag: '🇪🇺',
    methods: [
      { id: 'sepa', name: 'SEPA Transfer', icon: '🏦', description: 'Bank transfer' },
      { id: 'revolut', name: 'Revolut', icon: '⚪', description: 'Direct transfer' },
      { id: 'stripe', name: 'Card', icon: '💳', description: 'VISA/MasterCard' },
      { id: 'crypto', name: 'Crypto', icon: '₿', description: 'USDT, BTC, ETH' },
    ]
  },
  {
    code: 'KZ',
    name: 'Казахстан',
    flag: '🇰🇿',
    methods: [
      { id: 'kaspi', name: 'Kaspi.kz', icon: '🔴', description: 'Перевод Kaspi Gold' },
      { id: 'card', name: 'Карта Visa/MC', icon: '💳', description: 'Любой банк РК' },
      { id: 'crypto', name: 'Криптовалюта', icon: '₿', description: 'USDT, BTC, ETH' },
    ]
  }
];

const TOPUP_PRESETS = [500, 1000, 2500, 5000, 10000];

const QUICK_SEARCH_CHIPS = [
  { label: { ru: 'Нейросети', en: 'AI Tools' }, value: 'AI Tools Neural Networks' },
  { label: { ru: 'Кулинария', en: 'Cooking' }, value: 'Cooking Viral Recipes' },
  { label: { ru: 'Мотивация', en: 'Motivation' }, value: 'Motivational Quotes Success' },
  { label: { ru: 'Путешествия', en: 'Travel' }, value: 'Hidden Travel Gems' },
  { label: { ru: 'Гаджеты', en: 'Gadgets' }, value: 'Tech Gadgets Reviews' },
  { label: { ru: 'Юмор', en: 'Comedy' }, value: 'Viral Comedy Skits' }
];

const LoadingClock = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <circle cx="12" cy="12" r="10" strokeWidth="2" opacity="0.2"/>
    <path d="M12 7v5l3 2" strokeWidth="2" strokeLinecap="round" className="animate-clock-hand"/>
  </svg>
);

const TrendSkeleton = () => (
  <div className="flex flex-col h-full animate-pulse">
    <div className="aspect-[9/16] bg-white/5 rounded-[1.5rem] sm:rounded-[2rem] border border-white/5"></div>
    <div className="mt-4 sm:mt-6 flex gap-2">
      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-white/5"></div>
      <div className="flex-1 rounded-xl sm:rounded-2xl bg-white/5"></div>
    </div>
  </div>
);

const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>('ru');
  const [topic, setTopic] = useState('');
  const [timeRange, setTimeRange] = useState<TimeRange>('week');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [trends, setTrends] = useState<TrendResult[]>([]);
  const [hiddenTrends, setHiddenTrends] = useState<Set<number>>(new Set());
  const [sources, setSources] = useState<GroundingSource[]>([]);
  const [isGlobalSearch, setIsGlobalSearch] = useState(false);
  const [selectedBlueprint, setSelectedBlueprint] = useState<ProductionBlueprint | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showTraining, setShowTraining] = useState(false);
  const [showTopup, setShowTopup] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  // User States
  const [balance, setBalance] = useState(1250);
  const [selectedCountryCode, setSelectedCountryCode] = useState('RU');
  
  // Payment Flow State
  const [activePaymentStep, setActivePaymentStep] = useState<'methods' | 'amount' | 'processing' | 'success'>('methods');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [topupAmount, setTopupAmount] = useState<number>(1000);
  const [copied, setCopied] = useState(false);

  const [userVideoUrl, setUserVideoUrl] = useState<string | null>(null);
  const [userVideoAnalysis, setUserVideoAnalysis] = useState<ProductionBlueprint | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const locale = navigator.language.toUpperCase();
    if (locale.includes('RU')) setSelectedCountryCode('RU');
    else if (locale.includes('US')) setSelectedCountryCode('US');
    else if (locale.includes('KZ')) setSelectedCountryCode('KZ');
    else if (locale.includes('DE') || locale.includes('FR') || locale.includes('IT')) setSelectedCountryCode('EU');
  }, []);

  const toggleLanguage = () => setLanguage(prev => prev === 'ru' ? 'en' : 'ru');

  const fetchTrends = async (searchTopic: string) => {
    setLoading(true);
    setHasSearched(true);
    setError(null);
    setShowProfile(false);
    setShowTraining(false);
    setSources([]);
    setTrends([]);
    setHiddenTrends(new Set());
    setIsGlobalSearch(!searchTopic.trim());
    try {
      const { trends: results, sources: groundingSources } = await findTrendingReels(searchTopic, timeRange, language);
      setTrends(results);
      setSources(groundingSources);
    } catch (err) {
      setError(language === 'ru' ? 'Ошибка загрузки данных. Проверьте соединение.' : 'Error loading data. Please check connection.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showGlobalTrends = useCallback(() => {
    setShowProfile(false);
    setShowTraining(false);
    setUserVideoUrl(null);
    setTopic('');
    setHasSearched(false);
    fetchTrends('');
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    fetchTrends(topic);
  };

  const handleChipClick = (value: string) => {
    setTopic(value);
    fetchTrends(value);
  };

  const startVoiceSearch = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError(language === 'ru' ? 'Ваш браузер не поддерживает голосовой ввод.' : 'Your browser does not support voice input.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === 'ru' ? 'ru-RU' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setTopic(transcript);
      fetchTrends(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setError(language === 'ru' ? 'Доступ к микрофону заблокирован.' : 'Microphone access is blocked.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const handleDeconstruct = async (trend: TrendResult) => {
    setAnalyzing(true);
    setError(null);
    try {
      const blueprint = await deconstructReel(trend, language);
      setSelectedBlueprint(blueprint);
    } catch (err) {
      setError(language === 'ru' ? 'Ошибка анализа контента.' : 'Error analyzing content.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setShowProfile(false);
    setShowTraining(false);
    setAnalyzing(true);
    setError(null);
    setUserVideoUrl(URL.createObjectURL(file));
    setUserVideoAnalysis(null);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1];
        const blueprint = await analyzeUploadedVideo(base64String, file.type, language);
        setUserVideoAnalysis(blueprint);
        setAnalyzing(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError(language === 'ru' ? 'Ошибка анализа видео.' : 'Error analyzing video.');
      setAnalyzing(false);
    }
  };

  const handlePaymentSelect = (method: PaymentMethod) => {
    setSelectedPaymentMethod(method);
    setActivePaymentStep('amount');
  };

  const handleCopyPhone = () => {
    navigator.clipboard.writeText('89213212009');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFinalPay = () => {
    setActivePaymentStep('processing');
    setTimeout(() => {
      setBalance(prev => prev + topupAmount);
      setActivePaymentStep('success');
      setTimeout(() => {
        setShowTopup(false);
        setActivePaymentStep('methods');
      }, 2500);
    }, 3000);
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleMediaError = (index: number) => {
    setHiddenTrends(prev => {
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  };

  const selectedCountry = PAYMENT_DATA.find(c => c.code === selectedCountryCode) || PAYMENT_DATA[0];

  const timeRangeOptions: { value: TimeRange; label: string }[] = language === 'ru' ? [
    { value: 'day', label: 'День' },
    { value: 'week', label: 'Неделя' },
    { value: 'year', label: 'Год' },
    { value: 'all', label: 'Всегда' },
  ] : [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'year', label: 'Year' },
    { value: 'all', label: 'Always' },
  ];

  const handleBuyCourse = () => {
    setShowProfile(true);
    setShowTraining(false);
    setShowTopup(true);
    setTopupAmount(language === 'ru' ? 999 : 1000); // 1000 CR close to 15 USD
    setActivePaymentStep('methods');
  };

  const TrainingSection = () => (
    <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 max-w-4xl mx-auto">
       <div className="text-center mb-12">
          <h2 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter italic mb-4">
             {language === 'ru' ? <>Курс <span className="text-[#bd1e06]">Инженера</span></> : <>Engineer <span className="text-[#bd1e06]">Course</span></>}
          </h2>
          <p className="text-xs font-bold text-white/30 uppercase tracking-[0.4em]">Mastering the content factory workflow</p>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {/* Main Info */}
          <div className="space-y-6">
             <div className="glass p-6 rounded-[2rem] border-l-8 border-l-[#bd1e06] relative overflow-hidden">
                <div className="absolute -top-4 -right-4 text-8xl font-black text-white/5 pointer-events-none">01</div>
                <h3 className="text-xl font-black uppercase italic mb-4">{language === 'ru' ? 'Добыча трендов' : 'Trend Mining'}</h3>
                <p className="text-sm text-white/60 leading-relaxed uppercase font-bold">
                   {language === 'ru' 
                     ? 'Используйте поисковую строку для обнаружения вирального контента в вашей нише.'
                     : 'Use the search bar to discover viral content in your niche.'}
                </p>
             </div>
             <div className="glass p-6 rounded-[2rem] border-l-8 border-l-blue-500 relative overflow-hidden">
                <div className="absolute -top-4 -right-4 text-8xl font-black text-white/5 pointer-events-none">02</div>
                <h3 className="text-xl font-black uppercase italic mb-4">{language === 'ru' ? 'Деконструкция' : 'Deconstruction'}</h3>
                <p className="text-sm text-white/60 leading-relaxed uppercase font-bold">
                   {language === 'ru' 
                     ? 'Нажмите кнопку "Получить план" на любой карточке тренда.'
                     : 'Click the "Get Blueprint" button on any trend card.'}
                </p>
             </div>
          </div>

          {/* Paid Course Card */}
          <div className="glass p-8 rounded-[2.5rem] border-2 border-[#bd1e06] relative flex flex-col justify-between group shadow-2xl shadow-red-900/10">
             <div className="absolute top-4 right-6 bg-[#bd1e06] text-white px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest animate-pulse">
                {language === 'ru' ? 'Топ Продаж' : 'Best Seller'}
             </div>
             <div>
                <h3 className="text-2xl font-black uppercase italic tracking-tight mb-2">
                   {language === 'ru' ? 'Мастер Монтажа' : 'Video Editing Pro'}
                </h3>
                <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-6">
                   {language === 'ru' ? 'Профессиональный курс по созданию виральных роликов' : 'Master professional viral video creation'}
                </p>
                <ul className="space-y-3 mb-8">
                   {[
                      language === 'ru' ? 'Секреты динамичного монтажа' : 'Dynamic editing secrets',
                      language === 'ru' ? 'Работа с цветом и звуком' : 'Color & Sound grading',
                      language === 'ru' ? 'Удержание внимания аудитории' : 'Audience retention hacks',
                      language === 'ru' ? 'Трендовые эффекты 2024' : '2024 Trending effects'
                   ].map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-[10px] font-bold uppercase text-white/80">
                         <svg className="w-3 h-3 text-[#bd1e06]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                         </svg>
                         {item}
                      </li>
                   ))}
                </ul>
             </div>
             <div className="space-y-4">
                <div className="flex items-baseline gap-2">
                   <span className="text-4xl font-black tracking-tighter">
                      {language === 'ru' ? '999 ₽' : '$15'}
                   </span>
                   <span className="text-[10px] font-black uppercase text-white/30 line-through">
                      {language === 'ru' ? '2500 ₽' : '$40'}
                   </span>
                </div>
                <button 
                  onClick={handleBuyCourse}
                  className="w-full py-4 bg-[#bd1e06] hover:bg-white hover:text-black transition-all rounded-2xl font-black uppercase tracking-[0.2em] shadow-lg shadow-red-900/20 active:scale-95"
                >
                   {language === 'ru' ? 'Купить курс' : 'Buy Course'}
                </button>
             </div>
          </div>
       </div>

       <div className="mt-12 text-center">
          <button 
            onClick={showGlobalTrends}
            className="px-12 py-5 bg-white/5 border border-white/10 text-white/50 font-black uppercase tracking-[0.2em] rounded-2xl hover:text-white hover:border-white/20 transition-all active:scale-95"
          >
             {language === 'ru' ? 'Вернуться в цех' : 'Back to shop'}
          </button>
       </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white selection:bg-[#bd1e06]/30 pb-32 md:pb-20">
      <Header 
        onShowTrends={showGlobalTrends} 
        onShowAnalyzer={triggerFileUpload}
        onShowTraining={() => { setShowTraining(true); setShowProfile(false); setUserVideoUrl(null); }}
        onShowProfile={() => { setShowProfile(true); setShowTraining(false); setShowTopup(false); setActivePaymentStep('methods'); }}
        language={language}
        onToggleLanguage={toggleLanguage}
      />
      
      <input 
        ref={fileInputRef}
        type="file" 
        accept="video/*" 
        className="hidden" 
        onChange={handleFileUpload} 
      />

      <main className="max-w-7xl mx-auto px-6 py-12">
        {showTraining ? (
          <TrainingSection />
        ) : showProfile ? (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="flex flex-col lg:flex-row items-start justify-between gap-8 mb-12">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#bd1e06] to-[#6b1104] flex items-center justify-center border border-white/10 shadow-xl shadow-red-900/20 relative group overflow-hidden">
                    <span className="text-3xl font-black relative z-10">AI</span>
                    <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                </div>
                <div>
                    <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tighter italic">
                      {language === 'ru' ? 'Личный Кабинет' : 'Personal Office'}
                    </h2>
                    <div className="flex items-center gap-3 mt-1">
                      <p className="text-[10px] sm:text-xs font-bold text-[#bd1e06] uppercase tracking-[0.3em]">Chief Content Engineer</p>
                    </div>
                </div>
              </div>

              {/* Balance Card */}
              <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
                <div className="glass p-6 rounded-3xl border-brand-red border flex items-center justify-between gap-8 flex-1 sm:min-w-[300px] shadow-lg shadow-red-900/10 relative overflow-hidden">
                  <div className="relative z-10">
                    <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-1">
                      {language === 'ru' ? 'Баланс счета' : 'Account Balance'}
                    </p>
                    <p className="text-4xl font-black tracking-tighter">
                      {balance} <span className="text-sm font-bold text-[#bd1e06]">CR</span>
                    </p>
                  </div>
                  <div className="flex gap-2 relative z-10">
                    <button 
                      onClick={() => { setShowTopup(!showTopup); setActivePaymentStep('methods'); }}
                      className="bg-[#bd1e06] hover:bg-[#9e1905] transition-all px-6 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-red-900/30 active:scale-95"
                    >
                      {language === 'ru' ? 'Пополнить' : 'Top Up'}
                    </button>
                  </div>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-red-600/5 pulse-red rounded-full opacity-20"></div>
                </div>
              </div>
            </div>

            {showTopup && (
              <div className="mb-12 animate-in slide-in-from-top-4 duration-500">
                <div className="glass rounded-3xl p-8 border border-white/10">
                  {activePaymentStep === 'methods' && (
                    <>
                      <div className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4">
                        <h3 className="text-xl font-black uppercase italic tracking-tighter">
                          {language === 'ru' ? 'Выберите способ' : 'Choose Method'}
                        </h3>
                        
                        {/* Country Selector */}
                        <div className="flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/5">
                          {PAYMENT_DATA.map(c => (
                            <button
                              key={c.code}
                              onClick={() => setSelectedCountryCode(c.code)}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${selectedCountryCode === c.code ? 'bg-white/10 text-white shadow-md' : 'text-white/30 hover:text-white'}`}
                            >
                              <span>{c.flag}</span>
                              <span className="hidden sm:inline uppercase">{c.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {selectedCountry.methods.map(method => (
                          <div 
                            key={method.id} 
                            onClick={() => handlePaymentSelect(method)}
                            className="group relative p-6 glass rounded-2xl border border-white/5 hover:border-[#bd1e06]/50 transition-all cursor-pointer bg-white/[0.02]"
                          >
                            <div className="text-3xl mb-4 group-hover:scale-110 transition-transform">{method.icon}</div>
                            <h4 className="text-sm font-black uppercase tracking-widest mb-1">{method.name}</h4>
                            <p className="text-[10px] font-bold text-white/40 uppercase">{method.description}</p>
                            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                              <svg className="w-4 h-4 text-[#bd1e06]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                              </svg>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {activePaymentStep === 'amount' && (
                    <div className="animate-in fade-in zoom-in-95 duration-300">
                      <button 
                        onClick={() => setActivePaymentStep('methods')}
                        className="mb-6 text-[10px] font-black uppercase tracking-widest text-[#bd1e06] flex items-center gap-2 hover:translate-x-[-4px] transition-transform"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7"/></svg>
                        {language === 'ru' ? 'Вернуться к способам' : 'Back to methods'}
                      </button>
                      
                      <div className="flex items-center gap-4 mb-8">
                        <div className="text-4xl">{selectedPaymentMethod?.icon}</div>
                        <div>
                          <h3 className="text-2xl font-black uppercase italic tracking-tighter">{selectedPaymentMethod?.name}</h3>
                          <p className="text-xs font-bold text-white/30 uppercase tracking-widest">{selectedPaymentMethod?.description}</p>
                        </div>
                      </div>

                      <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 mb-4">{language === 'ru' ? 'Выберите сумму пополнения' : 'Select amount to top up'}</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
                        {TOPUP_PRESETS.map(amt => (
                          <button
                            key={amt}
                            onClick={() => setTopupAmount(amt)}
                            className={`p-4 rounded-xl border font-black transition-all ${topupAmount === amt ? 'bg-[#bd1e06] border-[#bd1e06] shadow-lg shadow-red-900/20 scale-105' : 'glass border-white/5 text-white/40 hover:text-white hover:border-white/20'}`}
                          >
                            <span className="text-lg">{amt}</span>
                            <span className="text-[10px] ml-1 opacity-60">CR</span>
                          </button>
                        ))}
                      </div>

                      {/* SBP Specific Instructions - ENHANCED */}
                      {selectedPaymentMethod?.id === 'sbp' && (
                        <div className="mb-8 p-6 glass rounded-2xl border-l-4 border-l-[#bd1e06] bg-[#bd1e06]/5 animate-in slide-in-from-left-4 relative overflow-hidden">
                          <div className="absolute top-0 right-0 p-2 opacity-10">
                            <svg className="w-24 h-24" viewBox="0 0 100 100" fill="currentColor">
                              <path d="M10 10 H90 V90 H10 Z" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5,5" />
                            </svg>
                          </div>
                          <h5 className="text-[11px] font-black uppercase tracking-widest text-[#bd1e06] mb-4">Инструкция по оплате через СБП</h5>
                          <div className="space-y-4 relative z-10">
                            <div 
                              onClick={handleCopyPhone}
                              className="group flex justify-between items-center bg-white/5 p-4 rounded-xl border border-white/5 hover:border-[#bd1e06]/30 cursor-pointer transition-all"
                            >
                              <div className="flex flex-col">
                                <span className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1">Номер телефона получателя</span>
                                <span className="text-2xl font-black text-white tracking-tighter">8 921 321 20 09</span>
                              </div>
                              <div className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${copied ? 'bg-green-600 text-white' : 'bg-white/10 text-white/40 group-hover:bg-[#bd1e06] group-hover:text-white'}`}>
                                {copied ? 'Скопировано' : 'Копировать'}
                              </div>
                            </div>
                            <div className="flex justify-between items-center bg-white/5 p-4 rounded-xl border border-white/5">
                              <span className="text-[9px] font-black text-white/30 uppercase tracking-widest">Банк</span>
                              <span className="text-sm font-bold text-white uppercase tracking-widest">Т-Банк (Тинькофф) / Сбербанк</span>
                            </div>
                            <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                              <p className="text-[10px] font-bold text-white/60 leading-relaxed uppercase">
                                1. Откройте приложение вашего банка.<br/>
                                2. Переведите <span className="text-[#bd1e06] font-black">{topupAmount} руб.</span> по номеру телефона СБП.<br/>
                                3. В качестве получателя должен отобразиться владелец номера.<br/>
                                4. После подтверждения перевода нажмите кнопку ниже.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      <button 
                        onClick={handleFinalPay}
                        className="w-full sm:w-auto px-12 py-5 bg-[#bd1e06] hover:bg-[#9e1905] transition-all rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl shadow-red-900/20 active:scale-95"
                      >
                        {selectedPaymentMethod?.id === 'sbp' 
                          ? (language === 'ru' ? 'Я подтверждаю перевод' : 'Confirm Transfer')
                          : (language === 'ru' ? `Оплатить ${topupAmount} CR` : `Pay ${topupAmount} CR`)}
                      </button>
                    </div>
                  )}

                  {activePaymentStep === 'processing' && (
                    <div className="py-12 flex flex-col items-center justify-center gap-8 animate-in zoom-in-95">
                      <LoadingClock className="w-20 h-20 text-[#bd1e06]" />
                      <div className="text-center space-y-2">
                        <h3 className="text-2xl font-black uppercase italic tracking-tighter">{language === 'ru' ? 'Проверка транзакции' : 'Verifying Transaction'}</h3>
                        <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.4em] animate-pulse">{language === 'ru' ? 'Сверка данных реестра СБП...' : 'Syncing with secure node...'}</p>
                      </div>
                    </div>
                  )}

                  {activePaymentStep === 'success' && (
                    <div className="py-12 flex flex-col items-center justify-center gap-8 animate-in slide-in-from-bottom-8">
                      <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center shadow-2xl shadow-green-900/40">
                        <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <div className="text-center space-y-2">
                        <h3 className="text-3xl font-black uppercase italic tracking-tighter text-green-500">{language === 'ru' ? 'Баланс обновлен!' : 'Balance Updated!'}</h3>
                        <p className="text-base font-bold text-white/80 uppercase tracking-widest">
                          {language === 'ru' ? `+ ${topupAmount} CR успешно зачислено` : `+ ${topupAmount} CR successfully added`}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
               <div className="glass p-6 rounded-2xl border-l-4 border-l-[#bd1e06]">
                  <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-1">{language === 'ru' ? 'Анализов проведено' : 'Analyses Conducted'}</p>
                  <p className="text-3xl font-black">12</p>
               </div>
               <div className="glass p-6 rounded-2xl border-l-4 border-l-blue-500">
                  <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-1">{language === 'ru' ? 'Трендов в избранном' : 'Saved Trends'}</p>
                  <p className="text-3xl font-black">48</p>
               </div>
               <div className="glass p-6 rounded-2xl border-l-4 border-l-green-600">
                  <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-1">{language === 'ru' ? 'Заряд Фабрики' : 'Factory Charge'}</p>
                  <p className="text-3xl font-black">84%</p>
               </div>
            </div>

            <div className="space-y-6">
               <h3 className="text-xl font-black uppercase italic border-b border-white/5 pb-4">
                 {language === 'ru' ? 'История активности' : 'Activity History'}
               </h3>
               <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center justify-between p-4 glass rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-[#bd1e06]">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-bold uppercase">{language === 'ru' ? `Проект_${i}.mp4` : `Project_${i}.mp4`}</p>
                          <p className="text-[9px] text-white/30 font-black uppercase tracking-widest">24.03.2024 • Deconstructed</p>
                        </div>
                      </div>
                      <button className="text-[10px] font-black uppercase text-[#bd1e06] hover:underline transition-all">
                        {language === 'ru' ? 'Открыть' : 'Open'}
                      </button>
                    </div>
                  ))}
               </div>
            </div>
          </div>
        ) : !userVideoUrl ? (
          <div className="text-center mb-16 space-y-8 animate-in fade-in duration-1000">
            <div className="space-y-4">
              <h2 className="text-4xl sm:text-5xl md:text-8xl font-black tracking-tighter uppercase leading-[0.9]">
                {language === 'ru' ? <>Производство <br /><span className="text-[#bd1e06]">Контента</span></> : <><span className="text-[#bd1e06]">Content</span> <br />Production</>}
              </h2>
              <p className="text-sm sm:text-lg text-white/40 font-bold uppercase tracking-[0.3em]">
                Real Distract Deconstruct
              </p>
            </div>
            
            <div className="max-w-3xl mx-auto pt-8 space-y-6">
              <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-2 bg-white/5 p-2 rounded-2xl border border-white/5 shadow-2xl relative">
                <div className="flex-1 relative flex items-center">
                  <input 
                    id="search-input"
                    type="text" 
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder={language === 'ru' ? "НИША ИЛИ ТЕМА..." : "NICHE OR TOPIC..."}
                    className="w-full bg-transparent py-4 pl-6 pr-14 focus:outline-none text-white font-black placeholder:text-white/10 uppercase tracking-widest text-sm sm:text-base"
                  />
                  
                  {/* Voice Search Button (Positioned on the Right of the input area) */}
                  <button
                    type="button"
                    onClick={startVoiceSearch}
                    className={`absolute right-2 p-2 rounded-full transition-all group ${isListening ? 'bg-[#bd1e06] shadow-lg shadow-red-900/40 pulse-red' : 'hover:bg-white/5'}`}
                  >
                    <svg className={`w-5 h-5 ${isListening ? 'text-white' : 'text-white/30 group-hover:text-[#bd1e06]'}`} fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
                    </svg>
                  </button>
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="bg-[#bd1e06] text-white font-black uppercase tracking-widest px-10 py-4 rounded-xl hover:bg-[#9e1905] transition-all flex items-center justify-center gap-3 disabled:opacity-50 text-sm"
                >
                  {loading ? (
                    <LoadingClock className="w-5 h-5 text-white" />
                  ) : (language === 'ru' ? 'Запустить завод' : 'Start Factory')}
                </button>
              </form>

              {/* Quick Search Chips */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {QUICK_SEARCH_CHIPS.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleChipClick(chip.value)}
                    className="px-4 py-1.5 rounded-full border border-white/5 bg-white/5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-[#bd1e06] hover:border-[#bd1e06]/40 transition-all"
                  >
                    #{chip.label[language]}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4">
                <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                  {timeRangeOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setTimeRange(option.value)}
                      className={`px-3 sm:px-5 py-2 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all ${
                        timeRange === option.value 
                        ? 'bg-[#bd1e06] text-white shadow-lg shadow-red-900/40' 
                        : 'text-white/20 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Google Search Grounding Sources Display */}
            {sources.length > 0 && (
              <div className="max-w-3xl mx-auto flex flex-wrap justify-center gap-2 mt-6 animate-in fade-in duration-500">
                <p className="w-full text-[9px] font-black uppercase tracking-widest text-white/20 mb-1">
                  {language === 'ru' ? 'Источники данных:' : 'Data Sources:'}
                </p>
                {sources.map((source, idx) => (
                  source.web && (
                    <a 
                      key={idx} 
                      href={source.web.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-1.5 glass rounded-lg border border-white/5 text-[9px] font-bold text-[#bd1e06] hover:bg-white/10 transition-all"
                    >
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      <span className="max-w-[150px] truncate">{source.web.title || source.web.uri}</span>
                    </a>
                  )
                ))}
              </div>
            )}

            <div className="pt-4">
              <button 
                onClick={triggerFileUpload}
                className="group inline-flex items-center gap-3 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-white/30 hover:text-[#bd1e06] transition-colors"
              >
                <div className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center group-hover:border-[#bd1e06] transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                {language === 'ru' ? 'Загрузить свой исходник' : 'Upload your source'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-20 animate-in fade-in slide-in-from-top-12 duration-700">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-12 gap-6">
              <div className="flex items-center gap-4 sm:gap-6">
                <button 
                  onClick={() => {setUserVideoUrl(null); setUserVideoAnalysis(null);}}
                  className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-xl bg-white/5 hover:bg-[#bd1e06] transition-all group"
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                </button>
                <div>
                  <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tighter italic">
                    {language === 'ru' ? <>Цех <span className="text-[#bd1e06]">Аналитики</span></> : <>Analytics <span className="text-[#bd1e06]">Workshop</span></>}
                  </h2>
                  <p className="text-[9px] sm:text-[10px] font-bold text-white/30 uppercase tracking-[0.3em] mt-1">Video Processing Unit</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-start">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-b from-[#bd1e06] to-transparent opacity-20 blur-xl rounded-[2rem] sm:rounded-[3rem]"></div>
                <div className="relative glass rounded-[1.5rem] sm:rounded-[2.5rem] overflow-hidden border border-white/10 p-3 sm:p-5 sticky top-32">
                  <video 
                    src={userVideoUrl} 
                    controls 
                    className="w-full h-auto aspect-[9/16] object-cover rounded-[1rem] sm:rounded-[1.8rem] bg-black shadow-2xl"
                  />
                </div>
              </div>

              <div className="space-y-8 sm:space-y-10">
                {!userVideoAnalysis ? (
                  <div className="p-12 sm:p-20 text-center glass rounded-[1.5rem] sm:rounded-[2.5rem] border-white/5 space-y-6">
                    <div className="relative w-16 h-16 sm:w-20 h-20 mx-auto flex items-center justify-center">
                       <LoadingClock className="w-20 h-20 text-[#bd1e06]" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xl sm:text-2xl font-black uppercase italic tracking-tighter">
                        {language === 'ru' ? 'Идет деконструкция...' : 'Deconstructing...'}
                      </p>
                      <p className="text-[10px] sm:text-xs font-bold text-white/30 uppercase tracking-widest">
                        {language === 'ru' ? 'Обработка нейросетью Gemini' : 'Gemini AI Processing'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-10 sm:space-y-12 animate-in fade-in duration-1000">
                    <div className="space-y-6">
                       <h3 className="text-xl font-black uppercase italic tracking-tighter border-b border-white/10 pb-4">
                        {language === 'ru' ? <>Ментальная <span className="text-[#bd1e06]">Карта</span></> : <>Mental <span className="text-[#bd1e06]">Map</span></>}
                      </h3>
                      {userVideoAnalysis.mentalMap && (
                        <MentalMap nodes={userVideoAnalysis.mentalMap} language={language} />
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:gap-6">
                      <div className="glass p-6 sm:p-8 rounded-2xl sm:rounded-3xl border-l-[6px] border-l-[#bd1e06] hover:bg-white/[0.03] transition-colors">
                        <h4 className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] text-[#bd1e06] mb-3 sm:mb-4">
                          {language === 'ru' ? 'План доработок' : 'Improvement Plan'}
                        </h4>
                        <p className="text-base sm:text-lg font-medium text-white/90 leading-snug">{userVideoAnalysis.whatToChange}</p>
                      </div>
                      <div className="glass p-6 sm:p-8 rounded-2xl sm:rounded-3xl border-l-4 sm:border-l-[6px] border-l-green-600 hover:bg-white/[0.03] transition-colors">
                        <h4 className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] text-green-500 mb-3 sm:mb-4">
                          {language === 'ru' ? 'Добавить элементы' : 'Engagement Elements'}
                        </h4>
                        <p className="text-base sm:text-lg font-medium text-white/90 leading-snug">{userVideoAnalysis.whatToAdd}</p>
                      </div>
                    </div>

                    <div className="space-y-4 sm:space-y-6">
                      <h4 className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 ml-2">
                        {language === 'ru' ? 'Виральные хуки' : 'Viral Hooks'}
                      </h4>
                      <div className="grid grid-cols-1 gap-3">
                        {userVideoAnalysis.viralHooks?.map((hook, idx) => (
                          <div key={idx} className="flex gap-3 sm:gap-5 p-4 sm:p-5 bg-white/5 rounded-xl sm:rounded-2xl border border-white/5 hover:border-blue-500/30 transition-all">
                            <span className="text-lg sm:text-xl font-black text-blue-500 italic">0{idx + 1}</span>
                            <p className="text-sm sm:text-md font-bold text-white/80 leading-tight">"{hook}"</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-6 sm:space-y-8 pt-4">
                      <h3 className="text-xl sm:text-2xl font-black uppercase italic tracking-tighter border-b border-white/10 pb-4">
                        {language === 'ru' ? <>Технический <span className="text-[#bd1e06]">Разбор</span></> : <>Technical <span className="text-[#bd1e06]">Breakdown</span></>}
                      </h3>
                      <div className="space-y-8 sm:space-y-12">
                        {userVideoAnalysis.frames.map((frame, idx) => (
                          <div key={idx} className="flex gap-4 sm:gap-8 group">
                            <div className="flex flex-col items-center">
                              <span className="text-[9px] sm:text-[10px] font-black text-[#bd1e06] bg-[#bd1e06]/10 px-2 py-1 rounded mb-2">{frame.timestamp}</span>
                              <div className="w-[2px] flex-1 bg-gradient-to-b from-[#bd1e06] to-transparent"></div>
                            </div>
                            <div className="flex-1 pb-4">
                              <h5 className="text-lg sm:text-xl font-black uppercase tracking-tight mb-2 group-hover:text-[#bd1e06] transition-colors">{frame.visual}</h5>
                              <div className="flex flex-wrap gap-3 sm:gap-4 text-[10px] sm:text-xs font-bold text-white/30 uppercase tracking-widest">
                                <span>{language === 'ru' ? 'Аудио' : 'Audio'}: {frame.audio}</span>
                                {frame.textOverlay && <span className="text-blue-500/70">{language === 'ru' ? 'Текст' : 'Text'}: {frame.textOverlay}</span>}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {error && !showProfile && !showTraining && (
          <div className="mb-12 p-6 bg-red-900/20 border border-red-500/30 rounded-2xl text-red-500 font-black uppercase text-xs tracking-[0.2em] text-center">
            {error}
          </div>
        )}

        {(trends.length > 0 || loading || (hasSearched && !loading)) && !userVideoUrl && !showProfile && !showTraining && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-12 border-b border-white/5 pb-6 gap-4">
            <h3 className="text-2xl sm:text-4xl font-black uppercase tracking-tighter italic">
              {language === 'ru' ? <>Конвейер <span className="text-[#bd1e06]">Трендов</span></> : <>Trends <span className="text-[#bd1e06]">Conveyor</span></>}
            </h3>
            <span className="text-[9px] sm:text-[10px] font-black text-white/20 uppercase tracking-[0.4em]">
              {isGlobalSearch ? 'Global Feed' : `Topic: ${topic}`}
            </span>
          </div>
        )}

        {!userVideoUrl && !showProfile && !showTraining && (
          <div className="relative">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
                {[1, 2, 3, 4, 5, 6].map(i => <TrendSkeleton key={i} />)}
              </div>
            ) : hasSearched && trends.length === 0 ? (
              <div className="py-20 flex flex-col items-center justify-center text-center space-y-6 glass rounded-[3rem] border-dashed border-white/10">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center border border-white/10">
                   <svg className="w-10 h-10 text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 9.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                   </svg>
                </div>
                <div>
                   <h3 className="text-2xl font-black uppercase italic tracking-tighter">
                     {language === 'ru' ? 'Ничего не найдено' : 'No Results Found'}
                   </h3>
                   <p className="text-xs font-bold text-white/30 uppercase tracking-widest max-w-md mx-auto mt-2 leading-relaxed">
                     {language === 'ru' 
                        ? 'Мы перерыли весь интернет, но в этом цеху пусто. Попробуйте другой запрос или измените временной интервал.' 
                        : 'We searched everywhere, but this factory floor is empty. Try another keyword or a different time frame.'}
                   </p>
                </div>
                <button 
                  onClick={() => setTopic('')}
                  className="px-8 py-3 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest hover:text-[#bd1e06] transition-all"
                >
                  {language === 'ru' ? 'Сбросить поиск' : 'Reset Search'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
                {trends.map((trend, index) => {
                  if (hiddenTrends.has(index)) return null;
                  
                  return (
                    <div 
                      key={index}
                      className="group relative flex flex-col h-full animate-in fade-in slide-in-from-bottom-8 duration-700"
                      style={{ animationDelay: `${index * 80}ms` }}
                    >
                      <div className="aspect-[9/16] bg-[#111] relative overflow-hidden rounded-[1.5rem] sm:rounded-[2rem] border border-white/5 group-hover:border-[#bd1e06]/50 transition-all duration-500 shadow-2xl">
                        {trend.videoUrl ? (
                          <video 
                            src={trend.videoUrl} 
                            autoPlay 
                            muted 
                            loop 
                            playsInline
                            poster={trend.thumbnail}
                            onError={() => handleMediaError(index)}
                            className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-70 transition-opacity duration-500 pointer-events-none"
                          />
                        ) : trend.thumbnail && (
                          <img 
                            src={trend.thumbnail} 
                            alt={trend.title} 
                            onError={() => handleMediaError(index)}
                            className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity duration-500 pointer-events-none"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent z-10" />
                        <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20">
                           <span className="px-2 py-1 rounded-md sm:rounded-lg bg-black/80 backdrop-blur-md border border-white/10 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-[#bd1e06]">
                             {trend.platform}
                           </span>
                        </div>
                        
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0">
                           <div className="w-16 h-16 sm:w-20 sm:h-20 border border-[#bd1e06] rounded-full flex items-center justify-center animate-pulse">
                              <div className="w-0 h-0 border-t-[8px] sm:border-t-[10px] border-t-transparent border-l-[14px] sm:border-l-[18px] border-l-[#bd1e06] border-b-[8px] sm:border-b-[10px] border-b-transparent ml-1.5 sm:ml-2"></div>
                           </div>
                        </div>

                        <div className="absolute bottom-6 left-6 right-6 sm:bottom-8 sm:left-8 sm:right-8 z-20 space-y-2 sm:space-y-3">
                          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-none line-clamp-2 transform group-hover:-translate-y-1 transition-transform duration-500">
                            {trend.title}
                          </h3>
                          <p className="text-[10px] sm:text-xs font-bold text-white/40 line-clamp-2 uppercase tracking-tight">
                            {trend.description}
                          </p>
                          <div className="flex items-center justify-between pt-1 sm:pt-2 border-t border-white/5 mt-2">
                             <div className="flex flex-col">
                               <span className="text-[8px] font-black text-[#bd1e06] uppercase tracking-[0.1em]">
                                 {trend.uploadDate || (language === 'ru' ? 'Недавно' : 'Recent')}
                               </span>
                               <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">{trend.views || 'Viral'}</span>
                             </div>
                             <a 
                               href={trend.sourceUrl} 
                               target="_blank" 
                               className="text-[8px] font-black text-blue-500 uppercase hover:underline flex items-center gap-1"
                             >
                               {language === 'ru' ? 'Источник' : 'Source'}
                               <svg className="w-2 h-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                               </svg>
                             </a>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 sm:mt-6 flex gap-2 px-1 sm:px-2">
                        <a 
                          href={trend.sourceUrl} 
                          target="_blank" 
                          className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-xl sm:rounded-2xl bg-white/5 border border-white/5 hover:border-white/20 transition-all"
                        >
                          <svg className="w-4 h-4 sm:w-5 sm:h-5 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                        <button 
                          onClick={() => handleDeconstruct(trend)}
                          disabled={analyzing}
                          className="flex-1 bg-[#bd1e06] text-white font-black uppercase tracking-widest text-[10px] sm:text-xs rounded-xl sm:rounded-2xl hover:bg-[#9e1905] transition-all flex items-center justify-center gap-2 sm:gap-3 shadow-lg shadow-red-900/20"
                        >
                          {analyzing ? <LoadingClock className="w-4 h-4 text-white" /> : (language === 'ru' ? 'Получить План' : 'Get Blueprint')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden glass border-t border-white/10 px-6 py-4 flex items-center justify-around">
        <button 
          onClick={showGlobalTrends}
          className={`flex flex-col items-center gap-1.5 group ${!showProfile && !userVideoUrl && !showTraining ? 'active' : ''}`}
        >
          <div className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${!showProfile && !userVideoUrl && !showTraining ? 'bg-[#bd1e06]/20' : 'bg-white/5 border border-white/5'}`}>
            <svg className={`w-5 h-5 ${!showProfile && !userVideoUrl && !showTraining ? 'text-[#bd1e06]' : 'text-white/60'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <span className={`text-[9px] font-black uppercase tracking-widest ${!showProfile && !userVideoUrl && !showTraining ? 'text-[#bd1e06]' : 'text-white/40'}`}>
            {language === 'ru' ? 'Тренды' : 'Trends'}
          </span>
        </button>

        <button 
          onClick={triggerFileUpload}
          className="flex flex-col items-center gap-1.5 group"
        >
          <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#bd1e06] border border-[#bd1e06] shadow-lg shadow-red-900/40 group-active:scale-95 transition-all">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <span className="text-[9px] font-black uppercase tracking-widest text-[#bd1e06]">
            {language === 'ru' ? 'Анализ' : 'Analyze'}
          </span>
        </button>

        <button 
          onClick={() => { setShowTraining(true); setShowProfile(false); setUserVideoUrl(null); }}
          className={`flex flex-col items-center gap-1.5 group ${showTraining ? 'active' : ''}`}
        >
          <div className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${showTraining ? 'bg-[#bd1e06]/20' : 'bg-white/5 border border-white/5'}`}>
            <svg className={`w-5 h-5 ${showTraining ? 'text-[#bd1e06]' : 'text-white/60'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <span className={`text-[9px] font-black uppercase tracking-widest ${showTraining ? 'text-[#bd1e06]' : 'text-white/40'}`}>
            {language === 'ru' ? 'Обучение' : 'Study'}
          </span>
        </button>

        <button 
          onClick={() => { setShowProfile(true); setShowTraining(false); }}
          className={`flex flex-col items-center gap-1.5 group ${showProfile ? 'active' : ''}`}
        >
          <div className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${showProfile ? 'bg-[#bd1e06]/20' : 'bg-white/5 border border-white/5'}`}>
            <svg className={`w-5 h-5 ${showProfile ? 'text-[#bd1e06]' : 'text-white/60'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <span className={`text-[9px] font-black uppercase tracking-widest ${showProfile ? 'text-[#bd1e06]' : 'text-white/40'}`}>
            {language === 'ru' ? 'Кабинет' : 'Profile'}
          </span>
        </button>
      </div>

      {selectedBlueprint && (
        <BlueprintDisplay 
          blueprint={selectedBlueprint} 
          onClose={() => setSelectedBlueprint(null)} 
          language={language}
        />
      )}
    </div>
  );
};

export default App;
