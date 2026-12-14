/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Upload,
  FileText,
  Sparkles,
  Volume2,
  Play,
  Pause,
  Square,
  Eye,
  BookOpen,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Trash2,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Key,
  Settings,
  ExternalLink,
  X
} from 'lucide-react';

interface GlossaryItem {
  term: string;
  definition: string;
}

interface DecodingResult {
  id?: string;
  timestamp?: number;
  summary: string;
  actions: string[];
  deadlinesAndRisks: string;
  glossary: GlossaryItem[];
  originalTitleDetected?: string;
  originalText?: string;
}

const PRESET_EXAMPLES = [
  {
    title: "Circolare Scolastica: Uscita Didattica e Autorizzazione",
    category: "Scuola & Famiglie",
    text: `IL DIRIGENTE SCOLASTICO
VISTO il D.P.R. 275/99 in materia di autonomia delle istituzioni scolastiche;
VISTO il regolamento d'istituto concernente l'approvazione dei viaggi di istruzione e delle uscite didattiche;
COMUNICA che in data 20/04/2026 è prevista un'uscita didattica presso il Museo Civico di Scienze Naturali per le classi terze. La partecipazione è subordinata alla compilazione del tagliando di autorizzazione allegato e al versamento della quota di euro 15,00 tramite piattaforma PagoPA entro e non oltre improrogabilmente il giorno 10/04/2026. La mancata consegna della liberatoria firmata dai esercenti la responsabilità genitoriale comporterà l'esclusione dell'alunno dall'attività con obbligo di frequenza delle lezioni presso altra classe.`
  },
  {
    title: "Avviso Agenzia Entrate: Richiesta Documentazione",
    category: "Fisco & Cittadini",
    text: `AVVISO DI CONTROLLO FORMALE - ART. 36 TER D.P.R. 600/1973
Gentile Contribuente, nell'ambito delle attività di controllo formale delle dichiarazioni dei redditi presentate per il periodo d'imposta precedente, si invita la S.V. a produrre idonea documentazione giustificativa in merito agli oneri detraibili indicati nel quadro E (spese sanitarie edili). La documentazione in originale o copia conforme dovrà essere trasmessa telematicamente ovvero consegnata presso i nostri sportelli entro il termine perentorio di 30 giorni dalla ricezione della presente comunicazione. Decorso inutilmente tale termine, i benefici fiscali saranno disconosciuti con conseguente emissione di cartella esattoriale comprensiva di sanzioni amministrative e interessi legali.`
  },
  {
    title: "Estratto Contratto di Lavoro: Periodo di Prova e Preavviso",
    category: "Lavoro & Università",
    text: `Art. 8 - Periodo di prova e risoluzione del rapporto
L'assunzione s'intende effettuata con un periodo di prova della durata di mesi sei effettivi di prestazione lavorativa. Durante tale periodo ciascuna delle parti potrà rescindere il contratto in qualsiasi momento senza obbligo di preavviso né di indennità sostitutiva dello stesso. Decorso compiutamente il periodo di prova senza che alcuna delle parti abbia manifestato volontà di recesso, l'assunzione diventerà definitiva e decorreranno a tutti gli effetti di legge i termini di preavviso stabiliti dal CCNL applicato, graduati in relazione all'anzianità di servizio maturata.`
  }
];

export default function App() {
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DecodingResult | null>(null);
  const [history, setHistory] = useState<DecodingResult[]>([]);
  
  // API Key management state
  const [apiKey, setApiKey] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  
  // Accessibility states
  const [dsaMode, setDsaMode] = useState(false);
  const [fontSizeLevel, setFontSizeLevel] = useState<number>(0);
  
  // TTS states
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'input' | 'result' | 'history'>('input');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Load history and API key from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('burocratese_zero_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to load history', e);
      }
    }

    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
      setApiKey(savedKey);
      setApiKeyInput(savedKey);
    } else {
      // If no key saved and modal hasn't been opened yet, prompt or let user open settings
      // We can check if it's completely empty
    }
  }, []);

  const saveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    setApiKey(trimmed);
    localStorage.setItem('gemini_api_key', trimmed);
    setShowSettingsModal(false);
    setError(null);
  };

  const saveToHistory = (newResult: DecodingResult) => {
    const itemWithMeta = {
      ...newResult,
      id: Date.now().toString(),
      timestamp: Date.now(),
      originalText: inputText || (selectedImage ? '[Immagine caricata]' : '')
    };
    const updated = [itemWithMeta, ...history].slice(0, 15);
    setHistory(updated);
    localStorage.setItem('burocratese_zero_history', JSON.stringify(updated));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('burocratese_zero_history');
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Si prega di caricare un file immagine valido (JPG, PNG, WEBP).');
      return;
    }

    setImageMimeType(file.type);
    const reader = new FileReader();
    reader.onload = (event) => {
      setSelectedImage(event.target?.result as string);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleDocumentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
      handleImageChange(e);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setInputText(content);
        setError(null);
      }
    };
    reader.readAsText(file);
  };

  const handleDecode = async () => {
    if (!inputText.trim() && !selectedImage) {
      setError('Inserisci del testo burocratico oppure carica una foto/documento.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (apiKey) {
        headers['x-gemini-api-key'] = apiKey;
      }

      const response = await fetch('/api/decode', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: inputText,
          image: selectedImage,
          mimeType: imageMimeType,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401 || (data.error && data.error.includes('Chiave API'))) {
          setShowSettingsModal(true);
        }
        throw new Error(data.error || 'Errore durante la comunicazione con il server.');
      }

      setResult(data);
      saveToHistory(data);
      setActiveTab('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Si è verificato un errore imprevisto. Riprova tra poco.');
    } finally {
      setLoading(false);
    }
  };

  const stopSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
  };

  const speakText = () => {
    if (!result || !('speechSynthesis' in window)) {
      alert('La sintesi vocale non è supportata dal tuo browser.');
      return;
    }

    window.speechSynthesis.cancel();

    const synth = window.speechSynthesis;
    const textToSpeak = `
      In poche parole: cosa significa. ${result.summary}.
      Cosa devi fare in pratica. ${result.actions.join('. ')}.
      Scadenze e rischi. ${result.deadlinesAndRisks}.
      Parole difficili spiegate. ${result.glossary.map(g => `${g.term}: ${g.definition}`).join('. ')}.
    `;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'it-IT';
    utterance.rate = 0.95;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    synth.speak(utterance);
  };

  const pauseSpeech = () => {
    if ('speechSynthesis' in window) {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        setIsPaused(true);
        setIsSpeaking(false);
      } else if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setIsPaused(false);
        setIsSpeaking(true);
      }
    }
  };

  const copyToClipboard = () => {
    if (!result) return;
    const text = `
BUROCRATESE ZERO - DECODIFICA CIVICA
------------------------------------
IN POCHE PAROLE:
${result.summary}

COSA DEVI FARE IN PRATICA:
${result.actions.map(a => `- ${a}`).join('\n')}

SCADENZE E RISCHI:
${result.deadlinesAndRisks}

PAROLE DIFFICILI SPIEGATE:
${result.glossary.map(g => `• ${g.term}: ${g.definition}`).join('\n')}
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const loadPreset = (presetText: string) => {
    setInputText(presetText);
    setSelectedImage(null);
    setError(null);
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const getFontSizeClass = () => {
    if (dsaMode) return 'text-[19px] leading-[1.8] tracking-[0.06em]';
    if (fontSizeLevel === -1) return 'text-sm';
    if (fontSizeLevel === 1) return 'text-lg';
    if (fontSizeLevel === 2) return 'text-xl';
    return 'text-base';
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      dsaMode 
        ? 'bg-[#FAF6EE] text-[#1A202C]' 
        : 'bg-slate-50 text-slate-900'
    }`} style={{ fontFamily: dsaMode ? "'Atkinson Hyperlegible', 'Lexend', sans-serif, system-ui" : "inherit" }}>
      
      {/* Top Banner / Accessibility & API Key Bar */}
      <header className={`sticky top-0 z-50 backdrop-blur-md border-b transition-colors ${
        dsaMode 
          ? 'bg-[#FAF6EE]/95 border-[#E2D8C5]' 
          : 'bg-white/90 border-slate-200 shadow-xs'
      }`}>
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          
          {/* Logo & Title */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setActiveTab('input'); window.scrollTo({top:0, behavior:'smooth'}); }}>
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xl shadow-md">
              BZ
            </div>
            <div>
              <h1 className="font-extrabold text-lg sm:text-xl tracking-tight flex items-center gap-2">
                Burocratese Zero
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-semibold hidden sm:inline-block">
                  Decodificatore Civico
                </span>
              </h1>
              <p className="text-xs opacity-75 hidden md:block">
                Inclusivo, semplice e accessibile per studenti, docenti e cittadini
              </p>
            </div>
          </div>

          {/* Global Accessibility & API Key Toolbar */}
          <div className="flex items-center gap-2 flex-wrap">
            
            {/* API Key Settings Button */}
            <button
              onClick={() => setShowSettingsModal(true)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-medium text-xs sm:text-sm transition-all border ${
                apiKey
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100 animate-pulse'
              }`}
              title="Configura la tua chiave API di Gemini"
            >
              <Key className="w-4 h-4" />
              <span>{apiKey ? 'Chiave API Configurata' : 'Inserisci Chiave API'}</span>
            </button>

            {/* DSA Mode Toggle */}
            <button
              onClick={() => setDsaMode(!dsaMode)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-medium text-sm transition-all border ${
                dsaMode
                  ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-sm ring-2 ring-amber-400/50'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
              }`}
              title="Attiva la modalità ad alta leggibilità per DSA e ipovedenti"
              aria-pressed={dsaMode}
            >
              <Eye className="w-4 h-4 text-amber-700" />
              <span>Modalità DSA</span>
              <span className={`w-2.5 h-2.5 rounded-full ${dsaMode ? 'bg-emerald-600 animate-pulse' : 'bg-slate-400'}`} />
            </button>

            {/* Font Size Adjusters */}
            <div className="hidden sm:flex items-center bg-slate-100 border border-slate-300 rounded-xl p-0.5">
              <button
                onClick={() => setFontSizeLevel(prev => Math.max(-1, prev - 1))}
                className="px-2.5 py-1 text-xs font-bold hover:bg-slate-200 rounded-lg transition-colors"
                title="Riduci dimensione carattere"
              >
                A-
              </button>
              <span className="px-2 text-xs font-semibold text-slate-600">Carattere</span>
              <button
                onClick={() => setFontSizeLevel(prev => Math.min(2, prev + 1))}
                className="px-2.5 py-1 text-sm font-bold hover:bg-slate-200 rounded-lg transition-colors"
                title="Aumenta dimensione carattere"
              >
                A+
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex bg-slate-100 border border-slate-300 rounded-xl p-0.5">
              <button
                onClick={() => setActiveTab('input')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'input' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Traduci
              </button>
              {result && (
                <button
                  onClick={() => setActiveTab('result')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'result' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Risultato
                </button>
              )}
              <button
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'history' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Storico ({history.length})
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* API Key Configuration Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 relative animate-fadeIn">
            <button
              onClick={() => setShowSettingsModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                <Key className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Configura la tua Chiave API Gemini
                </h3>
                <p className="text-xs text-slate-500">
                  Inserisci la tua chiave personale per utilizzare l'app ovunque.
                </p>
              </div>
            </div>

            <form onSubmit={saveApiKey} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Chiave API (Gemini API Key)
                </label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full p-3.5 rounded-xl border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200 outline-none text-sm font-mono"
                />
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 space-y-2">
                <p className="font-bold flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-amber-700" />
                  <span>Come ottenere una chiave gratuita?</span>
                </p>
                <p className="leading-relaxed">
                  Puoi generare una chiave API personale gratuitamente su Google AI Studio in pochi secondi.
                </p>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:underline pt-1"
                >
                  <span>Ottieni una chiave su Google AI Studio</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-colors"
                >
                  Salva Chiave
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto px-4 py-8">

        {/* Hero Banner / Mission */}
        {activeTab === 'input' && (
          <div className="mb-8 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6 bg-gradient-to-r from-indigo-900 via-indigo-800 to-blue-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-700/60 text-indigo-200 text-xs font-medium border border-indigo-500/30">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" />
                <span>Decodifica Civica Universale</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Trasforma il burocratese in un linguaggio chiaro per tutti.
              </h2>
              <p className="text-indigo-100 text-sm sm:text-base leading-relaxed">
                Circolari scolastiche, avvisi fiscali, moduli universitari o contratti legali decodificati istantaneamente in concetti semplici, azioni pratiche e glossario accessibile.
              </p>
            </div>
            <div className="hidden md:flex flex-col items-center justify-center bg-white/10 p-4 rounded-2xl border border-white/20 backdrop-blur-md text-center min-w-[180px]">
              <ShieldCheck className="w-10 h-10 text-emerald-400 mb-1" />
              <span className="text-xs font-bold text-white">Alta Accessibilità</span>
              <span className="text-[11px] text-indigo-200">Compatibile DSA & IP</span>
            </div>
          </div>
        )}

        {/* TAB: INPUT */}
        {activeTab === 'input' && (
          <div className="space-y-6">
            
            {/* Quick Presets */}
            <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200">
              <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-indigo-600" />
                <span>Prova subito un esempio guidato:</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PRESET_EXAMPLES.map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => loadPreset(preset.text)}
                    className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 transition-all group flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md inline-block mb-1.5">
                        {preset.category}
                      </span>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-indigo-900 line-clamp-2">
                        {preset.title}
                      </h4>
                    </div>
                    <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-indigo-600 group-hover:translate-x-1 transition-transform">
                      <span>Carica testo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Multimodal Input Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-slate-200 space-y-6">
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Inserisci il documento da decodificare
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Scegli una delle 3 modalità integrate: scatta una foto, allega un file o incolla il testo.
                  </p>
                </div>

                {/* 3 Input Methods Toolbar */}
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  
                  {/* Camera / Photo Capture */}
                  <button
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs sm:text-sm border border-indigo-200 transition-colors"
                  >
                    <Camera className="w-4 h-4 text-indigo-600" />
                    <span>Scatta Foto</span>
                  </button>
                  <input
                    type="file"
                    ref={cameraInputRef}
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleImageChange}
                  />

                  {/* Document / Image File Upload */}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs sm:text-sm border border-slate-300 transition-colors"
                  >
                    <Upload className="w-4 h-4 text-slate-600" />
                    <span>Carica File</span>
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*,.txt,.pdf,.doc,.docx"
                    className="hidden"
                    onChange={handleDocumentUpload}
                  />

                </div>
              </div>

              {/* Selected Image Preview Area */}
              {selectedImage && (
                <div className="relative p-4 bg-indigo-50/70 border-2 border-dashed border-indigo-300 rounded-2xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedImage}
                      alt="Anteprima documento"
                      className="w-16 h-16 object-cover rounded-xl shadow-xs border border-indigo-200"
                    />
                    <div>
                      <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider block">
                        Immagine allegata pronta
                      </span>
                      <span className="text-xs text-indigo-700">
                        Gemini leggerà automaticamente il testo dall'immagine.
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedImage(null)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 font-bold text-xs border border-rose-200 transition-colors"
                  >
                    Rimuovi
                  </button>
                </div>
              )}

              {/* Textarea Input */}
              <div className="space-y-2">
                <label htmlFor="bureau-text" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Oppure incolla o scrivi qui il testo burocratico / giuridico:
                </label>
                <textarea
                  id="bureau-text"
                  rows={7}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Es. Il sottoscritto Dirigente Scolastico comunica che ai sensi dell'art. 3... Incollare qui il testo da decodificare."
                  className={`w-full p-4 rounded-2xl border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200 outline-none transition-all ${
                    dsaMode ? 'text-lg leading-relaxed' : 'text-base'
                  }`}
                />
              </div>

              {error && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Primary Action Button */}
              <div className="pt-2">
                <button
                  onClick={handleDecode}
                  disabled={loading}
                  className="w-full py-4 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base sm:text-lg shadow-lg hover:shadow-indigo-500/25 transition-all flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-6 h-6 animate-spin" />
                      <span>Decodifica in corso con Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-6 h-6 text-amber-300 animate-bounce" />
                      <span>Spiega in modo semplice</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>
        )}

        {/* TAB: RESULT */}
        {activeTab === 'result' && result && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* Accessibility & Actions Toolbar for Output */}
            <div className={`p-4 rounded-2xl border shadow-sm flex flex-wrap items-center justify-between gap-4 ${
              dsaMode ? 'bg-[#FAF6EE] border-[#E2D8C5]' : 'bg-white border-slate-200'
            }`}>
              
              {/* TTS Controls */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mr-2">
                  <Volume2 className="w-4 h-4 text-indigo-600" />
                  <span>Lettura Vocale:</span>
                </span>

                {!isSpeaking && !isPaused ? (
                  <button
                    onClick={speakText}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                    title="Ascolta tutta la spiegazione ad alta voce"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Ascolta tutto</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={pauseSpeech}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                    >
                      {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5 fill-current" />}
                      <span>{isPaused ? 'Riprendi' : 'Pausa'}</span>
                    </button>
                    <button
                      onClick={stopSpeech}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop</span>
                    </button>
                  </>
                )}

                {isSpeaking && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full animate-pulse border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Lettura in corso...
                  </span>
                )}
              </div>

              {/* Utility Buttons: Copy & New */}
              <div className="flex items-center gap-2">
                <button
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs border border-slate-300 transition-colors"
                  title="Copia negli appunti"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-600" />}
                  <span>{copied ? 'Copiato!' : 'Copia'}</span>
                </button>

                <button
                  onClick={() => { setActiveTab('input'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs border border-indigo-200 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Nuova Analisi</span>
                </button>
              </div>

            </div>

            {/* Detected Document Title Badge */}
            {result.originalTitleDetected && (
              <div className="px-5 py-3 rounded-2xl bg-indigo-900 text-indigo-100 text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-sm">
                <FileText className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Documento analizzato: <strong className="text-white">{result.originalTitleDetected}</strong></span>
              </div>
            )}

            {/* 4 Structured Output Sections */}
            <div className="grid grid-cols-1 gap-6">

              {/* Section 1: In poche parole */}
              <div className={`p-6 sm:p-8 rounded-3xl border shadow-sm transition-all ${
                dsaMode ? 'bg-white border-[#E2D8C5]' : 'bg-white border-slate-200'
              }`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    1
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 tracking-tight">
                      In poche parole: cosa significa?
                    </h3>
                    <p className="text-xs text-slate-500">Sintesi chiara e diretta del documento</p>
                  </div>
                </div>
                <p className={`text-slate-800 leading-relaxed font-medium ${getFontSizeClass()}`}>
                  {result.summary}
                </p>
              </div>

              {/* Section 2: Cosa devi fare in pratica */}
              <div className={`p-6 sm:p-8 rounded-3xl border shadow-sm transition-all ${
                dsaMode ? 'bg-white border-[#E2D8C5]' : 'bg-white border-slate-200'
              }`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                    2
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 tracking-tight">
                      Cosa devi fare in pratica
                    </h3>
                    <p className="text-xs text-slate-500">Elenco puntato con azioni concrete da compiere</p>
                  </div>
                </div>
                <ul className="space-y-3">
                  {result.actions.map((action, index) => (
                    <li key={index} className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                      <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                      <span className={`text-slate-800 ${getFontSizeClass()}`}>
                        {action}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Section 3: Scadenze e rischi */}
              <div className={`p-6 sm:p-8 rounded-3xl border shadow-sm transition-all ${
                dsaMode ? 'bg-amber-50/50 border-amber-200' : 'bg-amber-50/70 border-amber-200'
              }`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                    3
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-amber-950 tracking-tight">
                      Scadenze e rischi
                    </h3>
                    <p className="text-xs text-amber-800/80">Date importanti e conseguenze in caso di mancata azione</p>
                  </div>
                </div>
                <div className={`flex items-start gap-3 p-4 rounded-2xl bg-white/80 border border-amber-300 text-amber-950 ${getFontSizeClass()}`}>
                  <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <p className="font-medium leading-relaxed">
                    {result.deadlinesAndRisks}
                  </p>
                </div>
              </div>

              {/* Section 4: Parole difficili spiegate */}
              <div className={`p-6 sm:p-8 rounded-3xl border shadow-sm transition-all ${
                dsaMode ? 'bg-white border-[#E2D8C5]' : 'bg-white border-slate-200'
              }`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                    4
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 tracking-tight">
                      Parole difficili spiegate (Mini-Glossario)
                    </h3>
                    <p className="text-xs text-slate-500">Termini burocratici o giuridici presenti nel testo originale</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {result.glossary.map((item, index) => (
                    <div key={index} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                      <div>
                        <span className="text-xs font-black text-indigo-700 uppercase tracking-wider block mb-1">
                          {item.term}
                        </span>
                        <p className={`text-slate-700 font-medium ${dsaMode ? 'text-base' : 'text-sm'}`}>
                          {item.definition}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* TAB: HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Storico Decodifiche Salvate
                </h3>
                <p className="text-xs text-slate-500">
                  I documenti analizzati di recente sul tuo dispositivo.
                </p>
              </div>
              {history.length > 0 && (
                <button
                  onClick={clearHistory}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Svuota Storico</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8">
                <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h4 className="font-bold text-slate-700 text-base">Nessuna decodifica recente</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Le analisi che effettuerai compariranno qui automaticamente per essere consultate o riascoltate.
                </p>
                <button
                  onClick={() => setActiveTab('input')}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-sm hover:bg-indigo-700 transition-colors"
                >
                  Inizia una nuova analisi
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setResult(item);
                      setActiveTab('result');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                          {item.originalTitleDetected || 'Documento Civico'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(item.timestamp || Date.now()).toLocaleDateString('it-IT', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm line-clamp-1">
                        {item.summary}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 shrink-0">
                      <span>Visualizza</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 Burocratese Zero - Decodificatore Civico Inclusivo.</p>
          <div className="flex items-center gap-4">
            <span>Progettato per l'accessibilità universale (DSA & Ipovedenti)</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
