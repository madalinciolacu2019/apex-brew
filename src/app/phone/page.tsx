'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { generatePaddockAIResponse, AIPersona, AI_PERSONAS } from '@/lib/paddockAI';
import { speakHumanVoice, stopHumanVoice } from '@/lib/humanVoice';
import { processClientImage, ClientImageAnalysis } from '@/lib/browserVision';
import { SAMPLE_PRESET_PHOTOS, PresetPhoto } from '@/lib/samplePhotos';
import { getRuntimeOrigin } from '@/lib/siteConfig';
import { 
  ArrowLeft, RotateCw, Smartphone, RefreshCw, 
  Wifi, Battery, Signal, Coffee, Utensils, Wrench, 
  ShoppingBag, Flag, ExternalLink, X,
  Radio, Phone as PhoneIcon, MessageSquare, Compass,
  Sliders, Play, Activity, Volume2, VolumeX, Volume1,
  Sun, Moon, Send, Timer, RotateCcw,
  Power, Shield, Award, Sparkles, Check, PhoneCall, PhoneOff,
  Search, SlidersHorizontal, Bell, BellOff, Zap,
  Camera, Image as ImageIcon, SwitchCamera, Focus, Maximize2
} from 'lucide-react';

interface DevicePreset {
  name: string;
  width: number;
  height: number;
  label: string;
}

const DEVICE_PRESETS: DevicePreset[] = [
  { name: 'iphone-16-pro', label: 'iPhone 16 Pro', width: 393, height: 852 },
  { name: 'iphone-16-max', label: 'iPhone 16 Pro Max', width: 430, height: 932 },
  { name: 'pixel-9', label: 'Pixel 9 Pro', width: 412, height: 915 },
  { name: 'galaxy-s25', label: 'Galaxy S25', width: 384, height: 840 },
];

const QUICK_ROUTES = [
  { label: 'Home', path: '/', icon: Flag },
  { label: 'Coffee Menu', path: '/menu', icon: Coffee },
  { label: 'VIP Dining', path: '/restaurant', icon: Utensils },
  { label: 'Merch Gear', path: '/merch', icon: ShoppingBag },
  { label: 'Pit Stop', path: '/pit-stop/simulator', icon: Flag },
];

// F1 Radio Audio Clips (Real Formula 1 Pit Wall quotes)
const RADIO_QUOTES = [
  { driver: 'Lewis Hamilton', engineer: 'Bono', text: 'Lewis, it is Hammer time. Let us pick up the pace.', freq: 'CH-44' },
  { driver: 'Max Verstappen', engineer: 'GP', text: 'Box box, box box! Hard compound is standing by.', freq: 'CH-01' },
  { driver: 'Charles Leclerc', engineer: 'Xavi', text: 'We are checking. Plan B is currently optimal.', freq: 'CH-16' },
  { driver: 'Carlos Sainz', engineer: 'Riccardo', text: 'Smooth operator... car balance feels fantastic.', freq: 'CH-55' },
  { driver: 'Fernando Alonso', engineer: 'Mike', text: 'All the time you have to leave a space! Full attack mode.', freq: 'CH-14' },
];

// Paddock Contacts for Phone App
const PADDOCK_CONTACTS = [
  { name: 'Toto Wolff', role: 'Team Principal', number: '+44 1327 850000', avatar: '🏎️' },
  { name: 'Fred Vasseur', role: 'Scuderia Ferrari', number: '+39 0536 949111', avatar: '🔴' },
  { name: 'Apex Master Barista', role: 'Roastery Lab', number: '+1 800 273 9311', avatar: '☕' },
  { name: 'Paddock VIP Concierge', role: 'Hospitality Suite', number: '+377 93 15 28 00', avatar: '🍾' },
];

// Audio disabled
const playBeep = (_freq1 = 800, _freq2 = 0, _duration = 0.12) => {};

const speakRadioMessage = (_text: string) => {};

export default function PhoneScreenPage() {
  const [selectedDevice, setSelectedDevice] = useState<DevicePreset>(DEVICE_PRESETS[0]);
  const [isLandscape, setIsLandscape] = useState(false);
  const [currentPath, setCurrentPath] = useState('/');
  const [isAppOpen, setIsAppOpen] = useState(true);
  const [currentTime, setCurrentTime] = useState('09:41');
  const [currentDate, setCurrentDate] = useState('Sunday, October 25');
  const [batteryLevel] = useState(98);
  const [isReloading, setIsReloading] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Interactive Phone OS Hardware & Software State
  const [isScreenLocked, setIsScreenLocked] = useState(false);
  const [isSilentMode, setIsSilentMode] = useState(false);
  const [volume, setVolume] = useState(70);
  const [brightness, setBrightness] = useState(95);
  const [showVolumeHud, setShowVolumeHud] = useState(false);
  const [showActionHud, setShowActionHud] = useState<string | null>(null);
  const [dynamicIslandExpanded, setDynamicIslandExpanded] = useState(false);
  const [activeModal, setActiveModal] = useState<null | 'radio' | 'settings' | 'phone' | 'messages' | 'browser' | 'timer' | 'controlCenter' | 'camera'>(null);
  const [wallpaper, setWallpaper] = useState<'scuderia' | 'monza' | 'neon' | 'titanium'>('scuderia');
  const [zoomScale, setZoomScale] = useState<number>(0.85);
  
  // Camera Viewfinder & Live Snapshot State
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<ClientImageAnalysis | null>(null);
  const [isCameraFlashing, setIsCameraFlashing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  
  // Stopwatch State
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [isStopwatchRunning, setIsStopwatchRunning] = useState(false);
  const [laps, setLaps] = useState<string[]>([]);
  
  // Phone Dialer State
  const [dialNumber, setDialNumber] = useState('');
  const [isInCall, setIsInCall] = useState(false);
  const [activeCallContact, setActiveCallContact] = useState<string>('Paddock Line');
  const [callDuration, setCallDuration] = useState(0);

  // Messages App State
  const [messages, setMessages] = useState<Array<{
    id: number;
    sender: string;
    text: string;
    time: string;
    isMe: boolean;
    image?: string;
    telemetry?: { trackTemp?: string; tireWear?: string; delta?: string; stratMode?: string };
  }>>([
    { 
      id: 1, 
      sender: 'Bono-AI (Race Engineer)', 
      text: 'Driver telemetry online. Green flag at Monza. Track temp 36.4°C, tire degradation at 4%. How is car balance?', 
      time: '09:35', 
      isMe: false,
      telemetry: { trackTemp: '36.4°C', tireWear: '96%', delta: 'LEADER', stratMode: 'Mode 7 • Green Flag' }
    },
    { 
      id: 2, 
      sender: 'Barista-AI (Roastery Lab)', 
      text: 'Cold Brew Nitro is resting at 4°C for your Lap 35 pit window.', 
      time: '09:38', 
      isMe: false,
      telemetry: { trackTemp: '36.4°C', tireWear: '95%', delta: '+0.140s', stratMode: 'Nitro Pre-Chill' }
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [selectedPersona, setSelectedPersona] = useState<AIPersona>('bono');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<number | null>(null);
  const [attachedImage, setAttachedImage] = useState<ClientImageAnalysis | null>(null);
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Browser App State
  const [browserInput, setBrowserInput] = useState(() => `${getRuntimeOrigin()}/menu`);

  // Currently playing radio quote
  const [activeRadioIndex, setActiveRadioIndex] = useState<number | null>(null);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const volumeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const actionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Update clock & date
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const availH = window.innerHeight - 150;
      const targetH = (isLandscape ? selectedDevice.width : selectedDevice.height) + 50;
      const fit = Math.min(1, Math.max(0.65, availH / targetH));
      setZoomScale(Number(fit.toFixed(2)));
    }
  }, [selectedDevice, isLandscape]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, '0');
      const minutes = now.getMinutes().toString().padStart(2, '0');
      setCurrentTime(`${hours}:${minutes}`);

      const options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' };
      setCurrentDate(now.toLocaleDateString('en-US', options));
    };
    updateClock();
    const interval = setInterval(updateClock, 5000);
    return () => clearInterval(interval);
  }, []);

  // Listen for EXIT_APP message posted from inside the iframe app
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'EXIT_APP') {
        setIsAppOpen(false);
        setActiveModal(null);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Stopwatch timer interval
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isStopwatchRunning) {
      interval = setInterval(() => {
        setStopwatchTime((t) => t + 10);
      }, 10);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isStopwatchRunning]);

  // Phone Call timer interval
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isInCall) {
      interval = setInterval(() => {
        setCallDuration((d) => d + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isInCall]);

  const handleExitApp = () => {
    playBeep(900, 600, 0.08);
    setIsAppOpen(false);
    setActiveModal(null);
  };

  const handleLaunchApp = (path = '/') => {
    playBeep(700, 1100, 0.1);
    setCurrentPath(path);
    setIsAppOpen(true);
    setActiveModal(null);
    if (iframeRef.current) {
      iframeRef.current.src = path;
    }
  };

  const handleReload = () => {
    playBeep(800, 0, 0.06);
    setIsReloading(true);
    if (iframeRef.current) {
      iframeRef.current.src = currentPath;
    }
    setTimeout(() => setIsReloading(false), 500);
  };

  const navigateTo = (path: string) => {
    playBeep(650, 1000, 0.08);
    setCurrentPath(path);
    setIsAppOpen(true);
    setActiveModal(null);
    if (iframeRef.current) {
      iframeRef.current.src = path;
    }
  };

  // Hardware Button Handlers
  const handleVolumeChange = (delta: number) => {
    const newVol = Math.max(0, Math.min(100, volume + delta));
    setVolume(newVol);
    playBeep(newVol === 0 ? 300 : 700 + newVol * 5, 0, 0.04);
    setShowVolumeHud(true);
    if (volumeTimeoutRef.current) clearTimeout(volumeTimeoutRef.current);
    volumeTimeoutRef.current = setTimeout(() => setShowVolumeHud(false), 1500);
  };

  const handleActionToggle = () => {
    const newSilent = !isSilentMode;
    setIsSilentMode(newSilent);
    playBeep(newSilent ? 450 : 900, 0, 0.1);
    setShowActionHud(newSilent ? 'Silent Mode On' : 'Ringer Mode On');
    if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
    actionTimeoutRef.current = setTimeout(() => setShowActionHud(null), 2000);
  };

  const handlePowerButton = () => {
    playBeep(600, 400, 0.08);
    setIsScreenLocked((prev) => !prev);
  };

  const handleDialPress = (char: string) => {
    // DTMF dial tones
    const tones: Record<string, [number, number]> = {
      '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
      '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
      '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
      '*': [941, 1209], '0': [941, 1336], '#': [941, 1477],
    };
    const [f1, f2] = tones[char] || [800, 1200];
    playBeep(f1, f2, 0.1);
    setDialNumber((prev) => prev + char);
  };

  const handleStartCall = (name = 'Paddock Line', num = dialNumber) => {
    if (!num) return;
    playBeep(440, 480, 0.5); // US dial tone simulation
    setActiveCallContact(name);
    setIsInCall(true);
  };

  const handleEndCall = () => {
    playBeep(425, 0, 0.25);
    setIsInCall(false);
  };

  const handleSpeakVoice = (_messageId: number, _text: string) => {
    stopHumanVoice();
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  };

  const startCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    stopCamera();
    setCameraError(null);
    setCapturedPhoto(null);
    try {
      if (typeof window === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      setCameraError(err.message || 'Camera permission denied or camera not found.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
  };

  const handleSwitchCameraFacing = () => {
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(nextFacing);
    startCamera(nextFacing);
    playBeep(900, 1100, 0.05);
  };

  const handleOpenLiveCamera = () => {
    setActiveModal('camera');
    setShowPhotoPicker(false);
    startCamera();
    playBeep(1200, 1500, 0.06);
  };

  const handleCloseCamera = () => {
    stopCamera();
    setCapturedPhoto(null);
    setActiveModal('messages');
  };

  const handleTakeSnapshot = () => {
    if (!videoRef.current) return;
    playBeep(1800, 2400, 0.08); // Authentic mechanical shutter sound
    setIsCameraFlashing(true);
    setTimeout(() => setIsCameraFlashing(false), 180);

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const base64 = canvas.toDataURL('image/jpeg', 0.88);

    const aspect = canvas.width > canvas.height ? 'Landscape' : 'Portrait';
    const analysis: ClientImageAnalysis = {
      base64,
      width: canvas.width,
      height: canvas.height,
      aspectRatio: aspect,
      dominantColor: '#E10600',
      brightness: 128,
      edgeDensity: 0.25,
      detectedCategory: 'camera-snap',
      fileName: `live-snap-${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
    };

    setCapturedPhoto(analysis);
  };

  const handleUseCapturedPhoto = () => {
    if (!capturedPhoto) return;
    setAttachedImage(capturedPhoto);
    stopCamera();
    setCapturedPhoto(null);
    setActiveModal('messages');
    playBeep(1000, 1400, 0.06);
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processClientImage(file);
      setAttachedImage(processed);
      setShowPhotoPicker(false);
      playBeep(1000, 1400, 0.05);
    } catch (err) {
      console.error('Error processing image:', err);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSelectPresetPhoto = (preset: PresetPhoto) => {
    setAttachedImage({
      base64: preset.dataUri,
      width: preset.meta.width,
      height: preset.meta.height,
      aspectRatio: preset.meta.aspectRatio,
      dominantColor: preset.meta.dominantColor,
      brightness: preset.meta.brightness,
      edgeDensity: preset.meta.edgeDensity,
      detectedCategory: preset.meta.detectedCategory,
      fileName: preset.meta.fileName,
      mimeType: preset.meta.mimeType,
    });
    if (!inputMessage) {
      setInputMessage(preset.prompt);
    }
    setShowPhotoPicker(false);
    playBeep(1100, 1500, 0.05);
  };

  const handleSendMessage = async (customText?: string, imageOverride?: ClientImageAnalysis | null) => {
    const currentImg = imageOverride !== undefined ? imageOverride : attachedImage;
    const textToSend = customText !== undefined ? customText : inputMessage;
    if ((!textToSend.trim() && !currentImg) || isAiThinking) return;

    playBeep(1200, 1600, 0.06);
    const userMsg = {
      id: Date.now(),
      sender: 'You (Driver)',
      text: textToSend.trim() || 'Analyze this photo: what can you see here?',
      image: currentImg ? currentImg.base64 : undefined,
      time: currentTime,
      isMe: true,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (customText === undefined) setInputMessage('');
    setAttachedImage(null);
    setIsAiThinking(true);

    const personaInfo = AI_PERSONAS.find((p) => p.id === selectedPersona) || AI_PERSONAS[0];

    try {
      const res = await fetch('/api/ai/paddock-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          query: textToSend.trim() || 'What can you see in this photo?', 
          persona: selectedPersona,
          image: currentImg ? currentImg.base64 : undefined,
          meta: currentImg ? {
            width: currentImg.width,
            height: currentImg.height,
            aspectRatio: currentImg.aspectRatio,
            dominantColor: currentImg.dominantColor,
            brightness: currentImg.brightness,
            edgeDensity: currentImg.edgeDensity,
            detectedCategory: currentImg.detectedCategory,
            fileName: currentImg.fileName,
            mimeType: currentImg.mimeType,
          } : undefined,
        }),
      });

      let response;
      if (res.ok) {
        response = await res.json();
      } else {
        response = generatePaddockAIResponse(textToSend, selectedPersona, messages as any);
      }

      playBeep(850, 1150, 0.1);

      const aiMsg = {
        id: Date.now() + 1,
        sender: `${personaInfo.name} (${personaInfo.title})`,
        text: response.text,
        time: currentTime,
        isMe: false,
        telemetry: response.telemetry,
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsAiThinking(false);

      if (!isSilentMode) {
        handleSpeakVoice(aiMsg.id, response.text);
      }
    } catch {
      const response = generatePaddockAIResponse(textToSend, selectedPersona, messages as any);
      playBeep(850, 1150, 0.1);

      const aiMsg = {
        id: Date.now() + 1,
        sender: `${personaInfo.name} (${personaInfo.title})`,
        text: response.text,
        time: currentTime,
        isMe: false,
        telemetry: response.telemetry,
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsAiThinking(false);

      if (!isSilentMode) {
        handleSpeakVoice(aiMsg.id, response.text);
      }
    }
  };

  const formatStopwatch = (ms: number) => {
    const minutes = Math.floor(ms / 60000).toString().padStart(2, '0');
    const seconds = Math.floor((ms % 60000) / 1000).toString().padStart(2, '0');
    const centis = Math.floor((ms % 1000) / 10).toString().padStart(2, '0');
    return `${minutes}:${seconds}.${centis}`;
  };

  const copyShareLink = () => {
    navigator.clipboard?.writeText(window.location.origin + currentPath);
    setCopied(true);
    playBeep(900, 1200, 0.1);
    setTimeout(() => setCopied(false), 2000);
  };

  const phoneWidth = isLandscape ? selectedDevice.height : selectedDevice.width;
  const phoneHeight = isLandscape ? selectedDevice.width : selectedDevice.height;

  // Dynamic Wallpaper backgrounds
  const wallpaperStyles = {
    scuderia: 'bg-gradient-to-b from-[#250303] via-[#0e0714] to-[#040406]',
    monza: 'bg-gradient-to-b from-[#0a1811] via-[#071114] to-[#040406]',
    neon: 'bg-gradient-to-b from-[#190a2a] via-[#0f091f] to-[#030206]',
    titanium: 'bg-gradient-to-b from-[#1b1c20] via-[#111215] to-[#050507]',
  };

  return (
    <div className="min-h-screen bg-[#050508] text-white flex flex-col items-center justify-start relative overflow-x-hidden selection:bg-racing-red selection:text-white pb-12">
      
      {/* Background Ambient Motorsport Glow */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-[radial-gradient(ellipse_at_top,rgba(225,6,0,0.15),transparent_70%)]" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[400px] bg-[radial-gradient(circle_at_bottom_right,rgba(255,215,0,0.05),transparent_60%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />
      </div>

      {/* Top Simulator Control Bar */}
      <header className="relative z-20 w-full border-b border-white/10 bg-black/60 backdrop-blur-xl px-4 md:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        
        {/* Left: Desktop return */}
        <div className="flex items-center gap-3">
          <Link 
            href="/"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-xs font-orbitron uppercase tracking-wider text-white/90 hover:text-white transition-all cursor-pointer group"
          >
            <ArrowLeft size={14} className="text-white/60 group-hover:-translate-x-1 transition-transform" />
            <span>Desktop Site</span>
          </Link>

          <div className="h-5 w-[1px] bg-white/15 hidden sm:block" />

          {/* Interactive Phone Status Indicator Button */}
          <button 
            onClick={() => isAppOpen ? handleExitApp() : handleLaunchApp('/')}
            className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer transition-all"
            title="Click to toggle App vs Home Screen"
          >
            <div className={`w-2.5 h-2.5 rounded-full ${isAppOpen ? 'bg-racing-red animate-pulse' : 'bg-emerald-400'}`} />
            <span className="font-orbitron text-xs font-black tracking-widest text-white uppercase hidden md:inline">
              STATUS: <span className={isAppOpen ? 'text-racing-red' : 'text-emerald-400'}>{isAppOpen ? 'APP ACTIVE' : 'HOME SCREEN'}</span>
            </span>
          </button>
        </div>

        {/* Center: Device & Orientation Controls */}
        <div className="flex items-center gap-2">
          {/* Device Model Selector */}
          <div className="flex items-center bg-black/50 border border-white/10 rounded-lg p-1 text-xs font-orbitron">
            {DEVICE_PRESETS.map((d) => (
              <button
                key={d.name}
                onClick={() => {
                  playBeep(700, 0, 0.05);
                  setSelectedDevice(d);
                }}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  selectedDevice.name === d.name
                    ? 'bg-racing-red text-white font-bold shadow-[0_0_12px_rgba(225,6,0,0.5)]'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {d.label.replace('iPhone ', '').replace('Pro', '').trim() || d.label}
              </button>
            ))}
          </div>

          {/* Orientation Toggle */}
          <button
            onClick={() => {
              playBeep(800, 0, 0.05);
              setIsLandscape(!isLandscape);
            }}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white transition-all cursor-pointer"
            title="Rotate Orientation"
          >
            <RotateCw size={15} className={`transition-transform duration-300 ${isLandscape ? 'rotate-90 text-racing-red' : ''}`} />
          </button>

          {/* Zoom Scale Selector */}
          <div className="hidden lg:flex items-center bg-black/50 border border-white/10 rounded-lg p-0.5 text-xs font-orbitron">
            {[0.75, 0.85, 1].map((s) => (
              <button
                key={s}
                onClick={() => {
                  playBeep(700, 0, 0.04);
                  setZoomScale(s);
                }}
                className={`px-2 py-0.5 rounded text-[10px] transition-all cursor-pointer ${
                  zoomScale === s 
                    ? 'bg-racing-red text-white font-bold' 
                    : 'text-white/50 hover:text-white'
                }`}
              >
                {Math.round(s * 100)}%
              </button>
            ))}
          </div>

          {/* Reload Phone */}
          <button
            onClick={handleReload}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white transition-all cursor-pointer"
            title="Reload Phone Screen"
          >
            <RefreshCw size={15} className={`${isReloading ? 'animate-spin text-racing-red' : ''}`} />
          </button>
        </div>

        {/* Right: Primary Controls */}
        <div className="flex items-center gap-2.5">
          {/* PRIMARY BUTTON TO EXIT APP */}
          {isAppOpen ? (
            <button
              onClick={handleExitApp}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs font-orbitron font-black uppercase tracking-wider transition-all flex items-center gap-2 shadow-[0_0_25px_rgba(225,6,0,0.7)] cursor-pointer active:scale-95 animate-pulse"
              title="Exit Apex Brews app and return to phone home screen"
            >
              <X size={15} className="text-white" />
              <span>EXIT APP</span>
            </button>
          ) : (
            <button
              onClick={() => handleLaunchApp('/')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-orbitron font-black uppercase tracking-wider transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.5)] cursor-pointer active:scale-95"
              title="Launch Apex Brews app"
            >
              <Play size={14} className="fill-white" />
              <span>LAUNCH APP</span>
            </button>
          )}

          {/* Share / Copy URL button */}
          <button
            onClick={copyShareLink}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-xs font-orbitron uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
            title="Copy app link"
          >
            {copied ? <Check size={12} className="text-emerald-400" /> : <ExternalLink size={12} />}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>
        </div>
      </header>

      {/* Quick Navigation Switcher (when app is open) */}
      {isAppOpen && (
        <nav className="relative z-10 w-full max-w-4xl px-4 py-2 flex items-center justify-center gap-1.5 overflow-x-auto scrollbar-none text-xs font-orbitron my-2">
          <span className="text-[10px] text-white/40 uppercase tracking-widest mr-1 hidden sm:inline">Screen:</span>
          {QUICK_ROUTES.map((route) => {
            const Icon = route.icon;
            const isActive = currentPath === route.path;
            return (
              <button
                key={route.path}
                onClick={() => navigateTo(route.path)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all cursor-pointer whitespace-nowrap ${
                  isActive 
                    ? 'bg-racing-red/20 border-racing-red text-white shadow-[0_0_15px_rgba(225,6,0,0.3)]' 
                    : 'bg-white/5 border-white/10 text-white/70 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon size={12} className={isActive ? 'text-racing-red' : 'text-white/50'} />
                <span>{route.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Main Interactive Phone Chassis Area */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-4 px-4 w-full">
        
        {/* Smartphone Chassis Device */}
        <div 
          className="relative transition-all duration-300 ease-out flex flex-col items-center origin-top"
          style={{
            width: `${phoneWidth}px`,
            transform: `scale(${zoomScale})`,
            marginBottom: `${(zoomScale - 1) * (phoneHeight + 40)}px`,
            maxWidth: '95vw',
          }}
        >
          {/* Phone Shell Exterior (Titanium Bezel + Glass Shadow) */}
          <div 
            className="w-full relative rounded-[50px] p-[10px] bg-gradient-to-b from-[#2E2E33] via-[#1C1C1F] to-[#0E0E10] shadow-[0_25px_80px_rgba(0,0,0,0.9),0_0_50px_rgba(225,6,0,0.2),inset_0_1px_2px_rgba(255,255,255,0.3),inset_0_-1px_2px_rgba(0,0,0,0.8)] border border-white/20"
          >
            {/* Outer Hardware Buttons - ALL FULLY FUNCTIONAL */}
            {/* 1. Action Button (Left Top): Toggles Silent / Race Sound Mode */}
            <button 
              onClick={handleActionToggle}
              className={`absolute -left-[14px] top-[110px] w-[5px] h-[28px] rounded-l-sm cursor-pointer transition-all active:scale-95 ${
                isSilentMode ? 'bg-amber-500 shadow-[0_0_10px_#f59e0b]' : 'bg-[#3A3A40] hover:bg-racing-red'
              }`}
              title="Action Button: Toggle Silent / Ringer Mode"
            />

            {/* 2. Volume Up (Left Middle) */}
            <button 
              onClick={() => handleVolumeChange(10)}
              className="absolute -left-[14px] top-[155px] w-[5px] h-[50px] bg-[#3A3A40] hover:bg-white/60 rounded-l-sm cursor-pointer transition-all active:scale-95 shadow-sm"
              title="Volume Up (+10%)"
            />

            {/* 3. Volume Down (Left Lower) */}
            <button 
              onClick={() => handleVolumeChange(-10)}
              className="absolute -left-[14px] top-[220px] w-[5px] h-[50px] bg-[#3A3A40] hover:bg-white/60 rounded-l-sm cursor-pointer transition-all active:scale-95 shadow-sm"
              title="Volume Down (-10%)"
            />
            
            {/* 4. Power / Sleep Button (Right Side) */}
            <button 
              onClick={handlePowerButton}
              className="absolute -right-[14px] top-[170px] w-[5px] h-[75px] bg-racing-red hover:bg-red-400 rounded-r-sm cursor-pointer shadow-[0_0_12px_#E10600] active:scale-95 transition-all"
              title="Power Button: Lock / Wake Screen"
            />

            {/* Inner Display Border / Screen Frame */}
            <div 
              className="relative w-full overflow-hidden rounded-[40px] bg-black border-[3px] border-black shadow-inner flex flex-col"
              style={{
                height: `${phoneHeight}px`,
                filter: `brightness(${brightness}%)`,
              }}
            >
              
              {/* Phone Status Bar (Top) */}
              <div className="relative z-40 w-full h-11 bg-black/85 backdrop-blur-md px-5 flex items-center justify-between text-white text-[11px] font-semibold select-none shrink-0 border-b border-white/5">
                
                {/* Time & On-Phone Exit Pill */}
                <div className="flex items-center gap-2 pl-1">
                  <button 
                    onClick={() => setActiveModal('timer')}
                    className="tracking-tight font-medium hover:text-racing-red cursor-pointer transition-colors"
                    title="Open Lap Timer / Stopwatch"
                  >
                    {currentTime}
                  </button>
                  {isAppOpen && (
                    <button
                      onClick={handleExitApp}
                      className="px-2 py-0.5 rounded-full bg-red-600/40 hover:bg-racing-red border border-red-500/50 text-[9px] font-orbitron font-black text-white transition-all flex items-center gap-1 cursor-pointer active:scale-95 shadow-sm"
                      title="Tap to Exit App"
                    >
                      <X size={9} />
                      <span>EXIT</span>
                    </button>
                  )}
                </div>

                {/* Dynamic Island / Camera Notch (Interactive!) */}
                <button
                  onClick={() => {
                    playBeep(900, 1100, 0.08);
                    setDynamicIslandExpanded(!dynamicIslandExpanded);
                  }}
                  className={`absolute left-1/2 -translate-x-1/2 top-2 h-[24px] bg-black rounded-full flex items-center justify-between px-2.5 shadow-sm border border-white/15 group cursor-pointer hover:border-racing-red/60 transition-all ${
                    dynamicIslandExpanded ? 'w-[200px] border-racing-red shadow-[0_0_15px_rgba(225,6,0,0.4)]' : 'w-[105px]'
                  }`}
                  title="Dynamic Island: Click to toggle Telemetry & Quick HUD"
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-[#121215] flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#050510] border border-blue-900/60" />
                  </div>
                  
                  {dynamicIslandExpanded ? (
                    <div className="flex items-center gap-2 text-[9px] font-orbitron font-bold">
                      <span className="text-racing-red">P1 • 334 km/h</span>
                      <span className="text-emerald-400">PIT OPEN</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-racing-red animate-ping" />
                      <span className="text-[9px] font-orbitron font-bold text-racing-red">F1 APEX</span>
                    </div>
                  )}
                </button>

                {/* Cellular, Wifi & Battery Icons (Clickable to open Control Center) */}
                <button 
                  onClick={() => {
                    playBeep(800, 0, 0.05);
                    setActiveModal('controlCenter');
                  }}
                  className="flex items-center gap-1.5 pr-1 hover:text-racing-red cursor-pointer transition-colors"
                  title="Open Control Center"
                >
                  <Signal size={12} className="text-white" />
                  <Wifi size={12} className="text-white" />
                  <div className="flex items-center gap-1 font-mono text-[10px]">
                    <span>{batteryLevel}%</span>
                    <Battery size={13} className="text-emerald-400 fill-emerald-400" />
                  </div>
                </button>
              </div>

              {/* ACTION HUD NOTIFICATION POPUP (Dynamic Island banner) */}
              {showActionHud && (
                <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 bg-black/90 border border-white/20 rounded-full backdrop-blur-xl flex items-center gap-2 shadow-2xl animate-bounce">
                  {isSilentMode ? <BellOff size={12} className="text-amber-400" /> : <Bell size={12} className="text-emerald-400" />}
                  <span className="text-[10px] font-orbitron font-bold text-white uppercase">{showActionHud}</span>
                </div>
              )}

              {/* VOLUME HUD SLIDER (Appears when volume buttons pressed) */}
              {showVolumeHud && (
                <div className="absolute left-2 top-24 z-50 flex items-center gap-1.5 px-2.5 py-3 bg-black/85 border border-white/20 rounded-2xl backdrop-blur-xl shadow-2xl animate-fadeIn">
                  {volume === 0 ? <VolumeX size={14} className="text-red-400" /> : volume < 50 ? <Volume1 size={14} className="text-white" /> : <Volume2 size={14} className="text-white" />}
                  <div className="w-1.5 h-16 bg-white/20 rounded-full overflow-hidden flex flex-col justify-end">
                    <div 
                      className="w-full bg-white transition-all duration-150"
                      style={{ height: `${volume}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-mono text-white/80">{volume}%</span>
                </div>
              )}

              {/* SCREEN OFF / LOCK SCREEN OVERLAY (When power button pressed) */}
              {isScreenLocked ? (
                <div 
                  onClick={handlePowerButton}
                  className="relative w-full flex-1 bg-black flex flex-col items-center justify-center p-6 cursor-pointer select-none z-50 text-center"
                >
                  <Power size={32} className="text-white/20 mb-3 animate-pulse" />
                  <span className="font-orbitron text-xs font-bold text-white/40 uppercase tracking-widest">Phone Display Asleep</span>
                  <span className="text-[10px] text-white/30 mt-1">Tap screen or click Power Button to wake</span>
                </div>
              ) : (
                /* SCREEN CONTENT: APP VIEW vs HOME SCREEN vs MODAL APPS */
                <div className="relative w-full flex-1 overflow-hidden flex flex-col">
                  
                  {/* MODAL APPLICATION OVERLAYS */}
                  
                  {/* 1. F1 TEAM RADIO MODAL APP */}
                  {activeModal === 'radio' && (
                    <div className="absolute inset-0 z-50 bg-[#0a0a0f] flex flex-col p-4 animate-fadeIn">
                      <div className="flex items-center justify-between pb-3 border-b border-white/10">
                        <div className="flex items-center gap-2">
                          <Radio size={16} className="text-racing-red" />
                          <span className="font-orbitron text-xs font-black uppercase text-white">Pit Wall Radio</span>
                        </div>
                        <button 
                          onClick={() => setActiveModal(null)}
                          className="p-1 rounded-full bg-white/10 hover:bg-racing-red text-white transition-all cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                        <p className="text-[10px] text-white/50">Tap any channel to transmit live driver audio:</p>
                        {RADIO_QUOTES.map((item, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              setActiveRadioIndex(idx);
                              speakRadioMessage(`${item.engineer} to ${item.driver}: ${item.text}`);
                            }}
                            className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                              activeRadioIndex === idx 
                                ? 'bg-racing-red/20 border-racing-red text-white shadow-[0_0_15px_rgba(225,6,0,0.3)]' 
                                : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10'
                            }`}
                          >
                            <div className="flex flex-col">
                              <span className="font-orbitron text-[11px] font-bold text-white flex items-center gap-1.5">
                                <span className="px-1.5 py-0.2 rounded bg-white/10 text-[8px] font-mono">{item.freq}</span>
                                {item.driver}
                              </span>
                              <span className="text-[10px] text-white/60 mt-0.5 line-clamp-1">&ldquo;{item.text}&rdquo;</span>
                            </div>
                            <Play size={14} className={activeRadioIndex === idx ? 'fill-racing-red text-racing-red' : 'text-white/40'} />
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => {
                          speakRadioMessage('Pit confirm, optimal strategy locked.');
                        }}
                        className="w-full py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[10px] font-bold uppercase transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95"
                      >
                        <Radio size={12} />
                        <span>Transmit Voice Check</span>
                      </button>
                    </div>
                  )}

                  {/* 2. PADDOCK PHONE / DIALER MODAL APP */}
                  {activeModal === 'phone' && (
                    <div className="absolute inset-0 z-50 bg-[#07070a] flex flex-col p-4 animate-fadeIn">
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <div className="flex items-center gap-2">
                          <PhoneIcon size={16} className="text-emerald-400" />
                          <span className="font-orbitron text-xs font-black uppercase text-white">Paddock Speed Dial</span>
                        </div>
                        <button 
                          onClick={() => {
                            handleEndCall();
                            setActiveModal(null);
                          }}
                          className="p-1 rounded-full bg-white/10 hover:bg-racing-red text-white transition-all cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {isInCall ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
                          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-3xl shadow-[0_0_30px_rgba(16,185,129,0.5)] animate-pulse mb-4">
                            📞
                          </div>
                          <h3 className="font-orbitron text-base font-bold text-white">{activeCallContact}</h3>
                          <span className="text-xs text-emerald-400 font-mono mt-1">Connected • {Math.floor(callDuration / 60)}:{(callDuration % 60).toString().padStart(2, '0')}</span>
                          <span className="text-[10px] text-white/50 mt-3 max-w-xs">&ldquo;Team radio is clear. We are listening on encrypted line.&rdquo;</span>

                          <button
                            onClick={handleEndCall}
                            className="mt-8 px-6 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase transition-all flex items-center gap-2 shadow-lg cursor-pointer active:scale-95"
                          >
                            <PhoneOff size={16} />
                            <span>End Call</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex-1 flex flex-col justify-between py-2">
                          {/* Dial Number Screen */}
                          <div className="h-12 bg-white/5 rounded-xl border border-white/10 px-3 flex items-center justify-between">
                            <span className="font-mono text-base font-bold text-white tracking-wider">{dialNumber || 'Enter digits...'}</span>
                            {dialNumber && (
                              <button 
                                onClick={() => setDialNumber((prev) => prev.slice(0, -1))}
                                className="text-white/50 hover:text-white text-xs px-2 py-1 cursor-pointer"
                              >
                                ⌫
                              </button>
                            )}
                          </div>

                          {/* Speed dial quick contacts */}
                          <div className="grid grid-cols-2 gap-1.5 my-2">
                            {PADDOCK_CONTACTS.map((c, i) => (
                              <button
                                key={i}
                                onClick={() => handleStartCall(c.name, c.number)}
                                className="p-2 rounded-xl bg-white/5 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-500/40 text-left transition-all cursor-pointer flex items-center gap-2"
                              >
                                <span className="text-base">{c.avatar}</span>
                                <div className="flex flex-col truncate">
                                  <span className="text-[10px] font-bold text-white truncate">{c.name}</span>
                                  <span className="text-[8px] text-white/50 truncate">{c.role}</span>
                                </div>
                              </button>
                            ))}
                          </div>

                          {/* Dial Pad Grid */}
                          <div className="grid grid-cols-3 gap-2 px-4">
                            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((digit) => (
                              <button
                                key={digit}
                                onClick={() => handleDialPress(digit)}
                                className="h-11 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-90 font-orbitron font-bold text-sm text-white flex items-center justify-center transition-all cursor-pointer shadow-sm"
                              >
                                {digit}
                              </button>
                            ))}
                          </div>

                          {/* Call Button */}
                          <div className="flex justify-center mt-2">
                            <button
                              onClick={() => handleStartCall('Direct Dial', dialNumber || '911')}
                              className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center text-white shadow-[0_0_20px_rgba(16,185,129,0.5)] active:scale-90 transition-transform cursor-pointer"
                            >
                              <PhoneCall size={22} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 3. PIT WALL MESSAGES MODAL APP - AUTONOMOUS F1 AI */}
                  {activeModal === 'messages' && (
                    <div className="absolute inset-0 z-50 bg-[#08080c] flex flex-col p-3 animate-fadeIn">
                      
                      {/* App Header & Persona Switcher */}
                      <div className="pb-2 border-b border-white/10 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MessageSquare size={15} className="text-racing-red" />
                            <span className="font-orbitron text-xs font-black uppercase text-white">Pit Wall AI Dispatch</span>
                          </div>
                          <button 
                            onClick={() => setActiveModal(null)}
                            className="p-1 rounded-full bg-white/10 hover:bg-racing-red text-white transition-all cursor-pointer"
                          >
                            <X size={14} />
                          </button>
                        </div>

                        {/* AI Persona Selector Pills */}
                        <div className="flex items-center gap-1 bg-black/60 p-1 rounded-xl border border-white/10">
                          {AI_PERSONAS.map((p) => (
                            <button
                              key={p.id}
                              onClick={() => {
                                playBeep(800, 0, 0.04);
                                setSelectedPersona(p.id as AIPersona);
                              }}
                              className={`flex-1 py-1 px-1.5 rounded-lg text-[9px] font-orbitron font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                                selectedPersona === p.id 
                                  ? 'bg-racing-red text-white shadow-md' 
                                  : 'text-white/50 hover:text-white hover:bg-white/5'
                              }`}
                            >
                              <span>{p.avatar}</span>
                              <span className="truncate">{p.name.replace('-AI', '')}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Live Human Voice HUD Bar */}
                      {isSpeaking && (
                        <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-racing-red/20 border border-racing-red/40 text-xs font-orbitron font-bold text-white mb-1.5 animate-fadeIn">
                          <div className="flex items-center gap-2">
                            <span className="flex items-center gap-0.5">
                              <span className="w-1 h-3.5 bg-racing-red rounded-full animate-pulse" />
                              <span className="w-1 h-5 bg-racing-red rounded-full animate-bounce" />
                              <span className="w-1 h-2.5 bg-racing-red rounded-full animate-pulse" />
                              <span className="w-1 h-4 bg-racing-red rounded-full animate-bounce" />
                            </span>
                            <span className="text-[9px] uppercase tracking-wider">
                              {AI_PERSONAS.find(p => p.id === selectedPersona)?.name} Speaking
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              stopHumanVoice();
                              setIsSpeaking(false);
                              setSpeakingMessageId(null);
                            }}
                            className="text-[9px] text-white/70 hover:text-white px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer"
                          >
                            Stop
                          </button>
                        </div>
                      )}

                      {/* Messages Thread */}
                      <div className="flex-1 overflow-y-auto py-2.5 space-y-2.5">
                        {messages.map((m) => (
                          <div
                            key={m.id}
                            className={`flex flex-col max-w-[88%] ${m.isMe ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                          >
                            <div className="flex items-center gap-1.5 text-[8px] text-white/40 mb-0.5">
                              <span>{m.sender}</span>
                              <span>•</span>
                              <span>{m.time}</span>
                            </div>
                            
                            {m.image && (
                              <div className="mb-1.5 rounded-xl overflow-hidden border border-white/20 shadow-md max-w-[200px]">
                                <img src={m.image} alt="Uploaded visual telemetry" className="w-full max-h-[130px] object-cover rounded-lg" />
                              </div>
                            )}
                            
                            <div className={`p-2.5 rounded-2xl text-[11px] leading-relaxed shadow-sm whitespace-pre-wrap break-words ${
                              m.isMe 
                                ? 'bg-racing-red text-white rounded-br-none shadow-[0_0_12px_rgba(225,6,0,0.3)]' 
                                : 'bg-[#12131a] text-white/90 rounded-bl-none border border-white/10'
                            }`}>
                              {m.text}
                            </div>

                            {/* Telemetry Snapshot Badge on AI response */}
                            {m.telemetry && (
                              <div className="flex flex-wrap items-center gap-1 mt-1 text-[7px] font-mono">
                                {m.telemetry.trackTemp && (
                                  <span className="px-1.5 py-0.2 rounded bg-white/5 border border-white/10 text-white/60">
                                    Track {m.telemetry.trackTemp}
                                  </span>
                                )}
                                {m.telemetry.delta && (
                                  <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                                    Delta {m.telemetry.delta}
                                  </span>
                                )}
                                {m.telemetry.stratMode && (
                                  <span className="px-1.5 py-0.2 rounded bg-racing-red/10 border border-racing-red/20 text-racing-red font-bold">
                                    {m.telemetry.stratMode}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        ))}

                        {/* AI Real-time Thinking Indicator */}
                        {isAiThinking && (
                          <div className="flex items-center gap-2 p-2 rounded-xl bg-white/5 border border-white/10 max-w-[85%] text-[9px] text-racing-red font-mono animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-racing-red animate-ping" />
                            <span>Telemetry link calculating telemetry strategy...</span>
                          </div>
                        )}
                      </div>

                      {/* Hidden File Input for Image Upload */}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />

                      {/* Hidden Native Camera Input for Direct Mobile Capture */}
                      <input
                        ref={cameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />

                      {/* Photo Attachment Preview Banner */}
                      {attachedImage && (
                        <div className="flex items-center gap-2 p-1.5 rounded-xl bg-white/10 border border-racing-red/50 mb-1 animate-fadeIn">
                          <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-white/20 flex-shrink-0 bg-black">
                            <img src={attachedImage.base64} alt="Attached" className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0 text-[9px]">
                            <div className="text-white font-bold truncate flex items-center gap-1">
                              <Camera size={10} className="text-racing-red flex-shrink-0" />
                              <span className="truncate">{attachedImage.fileName || 'Attached Photo'}</span>
                            </div>
                            <div className="text-white/50 text-[8px] flex items-center gap-2 mt-0.5">
                              <span>{attachedImage.width}×{attachedImage.height}px</span>
                              <span className="px-1 py-0.2 rounded bg-racing-red/20 text-racing-red uppercase font-mono font-bold text-[7px]">
                                {attachedImage.detectedCategory}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setAttachedImage(null)}
                            className="p-1 rounded-full bg-white/10 hover:bg-racing-red text-white transition-colors cursor-pointer"
                            title="Remove photo"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      )}

                      {/* Photo Preset Selector Tray (When Open) */}
                      {showPhotoPicker && (
                        <div className="p-2 mb-1.5 rounded-xl bg-[#12131a] border border-white/15 space-y-1.5 animate-fadeIn">
                          <div className="flex items-center justify-between text-[9px] font-orbitron text-white/80 pb-1 border-b border-white/10">
                            <span className="flex items-center gap-1">
                              <Camera size={11} className="text-racing-red" />
                              <span>Select Photo for AI Vision</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowPhotoPicker(false)}
                              className="text-white/40 hover:text-white"
                            >
                              <X size={11} />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                            {/* Live Camera Button */}
                            <button
                              type="button"
                              onClick={handleOpenLiveCamera}
                              className="col-span-2 p-2 rounded-lg bg-racing-red/20 hover:bg-racing-red/30 border border-racing-red text-left text-white transition-all cursor-pointer flex items-center gap-2 shadow-[0_0_12px_rgba(225,6,0,0.3)] active:scale-95"
                            >
                              <div className="w-7 h-7 rounded-lg bg-racing-red flex items-center justify-center flex-shrink-0 text-white shadow-md">
                                <Camera size={14} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold flex items-center gap-1 text-white">
                                  <span>Take Live Photo</span>
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                </div>
                                <div className="text-[7px] text-white/70">Snap with Webcam / Device Camera</div>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="p-2 rounded-lg bg-white/5 hover:bg-racing-red/20 border border-white/10 hover:border-racing-red text-left text-white transition-all cursor-pointer flex items-center gap-2"
                            >
                              <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center flex-shrink-0">
                                <ImageIcon size={12} className="text-white/80" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[9px] font-bold">Upload File</div>
                                <div className="text-[7px] text-white/50">PNG, JPG, WebP</div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => cameraInputRef.current?.click()}
                              className="p-2 rounded-lg bg-white/5 hover:bg-racing-red/20 border border-white/10 hover:border-racing-red text-left text-white transition-all cursor-pointer flex items-center gap-2"
                            >
                              <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center flex-shrink-0">
                                <Camera size={12} className="text-racing-red" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[9px] font-bold">Mobile Camera</div>
                                <div className="text-[7px] text-white/50">OS Native Cam</div>
                              </div>
                            </button>
                            {SAMPLE_PRESET_PHOTOS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleSelectPresetPhoto(preset)}
                                className="p-2 rounded-lg bg-white/5 hover:bg-racing-red/20 border border-white/10 hover:border-racing-red text-left text-white transition-all cursor-pointer flex items-center gap-2"
                              >
                                <div className="w-6 h-6 rounded bg-black/40 overflow-hidden flex-shrink-0 border border-white/10">
                                  <img src={preset.dataUri} alt={preset.name} className="w-full h-full object-cover" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[9px] font-bold truncate">{preset.name}</div>
                                  <div className="text-[7px] text-white/50 capitalize truncate">{preset.category}</div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Quick Prompt & Photo Action Chips */}
                      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1 border-t border-white/5 text-[8px] font-orbitron">
                        <button
                          type="button"
                          onClick={handleOpenLiveCamera}
                          className="px-2 py-1 rounded-full bg-racing-red/20 border border-racing-red/60 text-white hover:bg-racing-red whitespace-nowrap cursor-pointer transition-all active:scale-95 flex items-center gap-1 shadow-sm"
                          title="Take live photo with camera"
                        >
                          <Camera size={10} className="text-racing-red" />
                          <span>Take Photo</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowPhotoPicker(!showPhotoPicker)}
                          className={`px-2 py-1 rounded-full border text-white whitespace-nowrap cursor-pointer transition-all active:scale-95 flex items-center gap-1 ${
                            showPhotoPicker 
                              ? 'bg-racing-red border-racing-red shadow-[0_0_10px_rgba(225,6,0,0.5)]' 
                              : 'bg-white/10 border-white/15 hover:bg-white/20 text-white/80'
                          }`}
                          title="Pick sample or upload file"
                        >
                          <ImageIcon size={10} />
                          <span>{attachedImage ? 'Change Photo' : 'Gallery'}</span>
                        </button>

                        {[
                          'What do you see here?',
                          'Box this lap?',
                          'Max engine strat?',
                          'Order Nitro Coffee',
                          'Delta to P1?',
                        ].map((prompt, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSendMessage(prompt)}
                            disabled={isAiThinking}
                            className="px-2 py-1 rounded-full bg-white/5 hover:bg-racing-red/20 border border-white/10 hover:border-racing-red text-white/70 hover:text-white whitespace-nowrap cursor-pointer transition-all active:scale-95 disabled:opacity-40"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>

                      {/* Send Box */}
                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSendMessage();
                        }}
                        className="flex items-center gap-1.5 pt-1.5 border-t border-white/10"
                      >
                        <button
                          type="button"
                          onClick={() => setShowPhotoPicker(!showPhotoPicker)}
                          className={`p-2 rounded-xl transition-all cursor-pointer active:scale-95 ${
                            attachedImage 
                              ? 'bg-racing-red text-white shadow-[0_0_10px_rgba(225,6,0,0.6)]' 
                              : 'bg-white/10 hover:bg-white/20 text-white/70 hover:text-white border border-white/15'
                          }`}
                          title="Attach photo"
                        >
                          <Camera size={14} />
                        </button>
                        <input
                          type="text"
                          value={inputMessage}
                          onChange={(e) => setInputMessage(e.target.value)}
                          placeholder={attachedImage ? "Ask what the AI sees..." : "Transmit telemetry or strategy..."}
                          disabled={isAiThinking}
                          className="flex-1 bg-white/10 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-white/40 focus:outline-none focus:border-racing-red disabled:opacity-50"
                        />
                        <button
                          type="submit"
                          disabled={isAiThinking || (!inputMessage.trim() && !attachedImage)}
                          className="p-2 rounded-xl bg-racing-red hover:bg-red-700 text-white transition-all cursor-pointer disabled:opacity-40 active:scale-95 shadow-[0_0_10px_rgba(225,6,0,0.4)]"
                          title="Send message or photo"
                        >
                          <Send size={14} />
                        </button>
                      </form>
                    </div>
                  )}

                  {/* 4. SETTINGS MODAL APP */}
                  {activeModal === 'settings' && (
                    <div className="absolute inset-0 z-50 bg-[#09090e] flex flex-col p-4 animate-fadeIn">
                      <div className="flex items-center justify-between pb-3 border-b border-white/10">
                        <div className="flex items-center gap-2">
                          <Sliders size={16} className="text-slate-300" />
                          <span className="font-orbitron text-xs font-black uppercase text-white">Phone Settings</span>
                        </div>
                        <button 
                          onClick={() => setActiveModal(null)}
                          className="p-1 rounded-full bg-white/10 hover:bg-racing-red text-white transition-all cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto py-3 space-y-4 text-xs">
                        {/* Wallpaper Choice */}
                        <div>
                          <label className="text-[10px] font-orbitron uppercase text-white/60 mb-2 block">Wallpaper Style</label>
                          <div className="grid grid-cols-2 gap-2">
                            {(['scuderia', 'monza', 'neon', 'titanium'] as const).map((w) => (
                              <button
                                key={w}
                                onClick={() => {
                                  playBeep(700, 0, 0.05);
                                  setWallpaper(w);
                                }}
                                className={`p-2.5 rounded-xl border text-left capitalize transition-all cursor-pointer ${
                                  wallpaper === w 
                                    ? 'bg-racing-red/20 border-racing-red text-white font-bold' 
                                    : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'
                                }`}
                              >
                                {w} GP
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Display Brightness Slider */}
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-orbitron uppercase text-white/60 flex items-center gap-1">
                              <Sun size={12} /> Brightness
                            </span>
                            <span className="font-mono text-[10px]">{brightness}%</span>
                          </div>
                          <input
                            type="range"
                            min="40"
                            max="100"
                            value={brightness}
                            onChange={(e) => setBrightness(Number(e.target.value))}
                            className="w-full accent-racing-red cursor-pointer"
                          />
                        </div>

                        {/* Audio Volume Slider */}
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-orbitron uppercase text-white/60 flex items-center gap-1">
                              <Volume2 size={12} /> Sound Volume
                            </span>
                            <span className="font-mono text-[10px]">{volume}%</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={volume}
                            onChange={(e) => setVolume(Number(e.target.value))}
                            className="w-full accent-racing-red cursor-pointer"
                          />
                        </div>

                        {/* Silent Mode Switch */}
                        <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
                          <span className="font-orbitron text-[10px] uppercase text-white">Silent Mode</span>
                          <button
                            onClick={handleActionToggle}
                            className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
                              isSilentMode ? 'bg-amber-500 justify-end' : 'bg-white/20 justify-start'
                            }`}
                          >
                            <div className="w-5 h-5 rounded-full bg-white shadow-md" />
                          </button>
                        </div>

                        {/* Reset / Clear */}
                        <button
                          onClick={() => {
                            playBeep(400, 200, 0.15);
                            setVolume(70);
                            setBrightness(95);
                            setIsSilentMode(false);
                            setWallpaper('scuderia');
                          }}
                          className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-orbitron text-[10px] uppercase transition-all cursor-pointer"
                        >
                          Reset Settings to Default
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 5. STOPWATCH / LAP TIMER MODAL APP */}
                  {activeModal === 'timer' && (
                    <div className="absolute inset-0 z-50 bg-[#050508] flex flex-col p-4 animate-fadeIn">
                      <div className="flex items-center justify-between pb-3 border-b border-white/10">
                        <div className="flex items-center gap-2">
                          <Timer size={16} className="text-racing-red" />
                          <span className="font-orbitron text-xs font-black uppercase text-white">F1 Lap Timer</span>
                        </div>
                        <button 
                          onClick={() => setActiveModal(null)}
                          className="p-1 rounded-full bg-white/10 hover:bg-racing-red text-white transition-all cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <div className="flex-1 flex flex-col items-center justify-center">
                        <span className="font-mono text-4xl font-extrabold text-white tracking-wider my-4">
                          {formatStopwatch(stopwatchTime)}
                        </span>

                        {/* Control buttons */}
                        <div className="flex items-center gap-4 my-2">
                          <button
                            onClick={() => {
                              playBeep(isStopwatchRunning ? 500 : 1000, 0, 0.08);
                              setIsStopwatchRunning(!isStopwatchRunning);
                            }}
                            className={`w-16 h-16 rounded-full font-orbitron font-bold text-xs uppercase flex items-center justify-center transition-all cursor-pointer shadow-lg active:scale-90 ${
                              isStopwatchRunning 
                                ? 'bg-red-600 text-white shadow-[0_0_20px_rgba(225,6,0,0.5)]' 
                                : 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.5)]'
                            }`}
                          >
                            {isStopwatchRunning ? 'Stop' : 'Start'}
                          </button>

                          <button
                            onClick={() => {
                              if (isStopwatchRunning) {
                                playBeep(900, 0, 0.05);
                                setLaps((prev) => [formatStopwatch(stopwatchTime), ...prev]);
                              } else {
                                playBeep(400, 0, 0.08);
                                setStopwatchTime(0);
                                setLaps([]);
                              }
                            }}
                            className="w-16 h-16 rounded-full bg-white/15 hover:bg-white/25 text-white font-orbitron font-bold text-xs uppercase flex items-center justify-center transition-all cursor-pointer active:scale-90"
                          >
                            {isStopwatchRunning ? 'Lap' : 'Reset'}
                          </button>
                        </div>

                        {/* Recorded Laps */}
                        <div className="w-full flex-1 overflow-y-auto mt-4 space-y-1.5 border-t border-white/10 pt-2">
                          {laps.map((lap, idx) => (
                            <div key={idx} className="flex justify-between items-center text-xs font-mono px-3 py-1 bg-white/5 rounded-lg">
                              <span className="text-white/60">Lap {laps.length - idx}</span>
                              <span className="text-racing-red font-bold">{lap}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 6. CONTROL CENTER OVERLAY */}
                  {activeModal === 'controlCenter' && (
                    <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-2xl p-5 flex flex-col justify-between animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <span className="font-orbitron text-xs font-black uppercase text-white tracking-widest">Control Center</span>
                        <button 
                          onClick={() => setActiveModal(null)}
                          className="p-1 rounded-full bg-white/10 hover:bg-racing-red text-white transition-all cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {/* Quick Toggles */}
                      <div className="grid grid-cols-2 gap-3 my-auto">
                        <button 
                          onClick={() => {
                            playBeep(800, 0, 0.05);
                            handleActionToggle();
                          }}
                          className={`p-4 rounded-2xl border flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
                            isSilentMode ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'bg-white/5 border-white/10 text-white'
                          }`}
                        >
                          {isSilentMode ? <BellOff size={24} /> : <Bell size={24} />}
                          <span className="text-[10px] font-orbitron font-bold uppercase">{isSilentMode ? 'Silent ON' : 'Ringer ON'}</span>
                        </button>

                        <button 
                          onClick={() => {
                            playBeep(700, 1000, 0.06);
                            setBrightness((prev) => prev === 100 ? 50 : 100);
                          }}
                          className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all text-white"
                        >
                          <Sun size={24} className="text-yellow-400" />
                          <span className="text-[10px] font-orbitron font-bold uppercase">Bright: {brightness}%</span>
                        </button>

                        <button 
                          onClick={() => {
                            playBeep(600, 900, 0.06);
                            handleVolumeChange(volume === 100 ? -50 : 30);
                          }}
                          className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all text-white"
                        >
                          <Volume2 size={24} className="text-cyan-400" />
                          <span className="text-[10px] font-orbitron font-bold uppercase">Vol: {volume}%</span>
                        </button>

                        <button 
                          onClick={() => {
                            playBeep(900, 1200, 0.08);
                            handleLaunchApp('/pit-stop/simulator');
                          }}
                          className="p-4 rounded-2xl bg-racing-red/20 hover:bg-racing-red/30 border border-racing-red flex flex-col items-center justify-center gap-2 cursor-pointer transition-all text-white shadow-[0_0_15px_rgba(225,6,0,0.3)]"
                        >
                          <Zap size={24} className="text-racing-red" />
                          <span className="text-[10px] font-orbitron font-bold uppercase">Race Mode</span>
                        </button>
                      </div>

                      <span className="text-[9px] font-mono text-center text-white/40 uppercase">APEX OS v2.5.0 • Supercharged</span>
                    </div>
                  )}

                  {/* 7. MINI BROWSER MODAL (Compass App) */}
                  {activeModal === 'browser' && (
                    <div className="absolute inset-0 z-50 bg-[#0c0c12] flex flex-col animate-fadeIn">
                      <div className="p-3 bg-black/80 border-b border-white/10 flex items-center justify-between gap-2">
                        <div className="flex-1 bg-white/10 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 text-xs">
                          <Compass size={13} className="text-sky-400" />
                          <span className="text-white font-mono text-[10px] truncate">{browserInput}</span>
                        </div>
                        <button 
                          onClick={() => setActiveModal(null)}
                          className="p-1 rounded-full bg-white/10 hover:bg-racing-red text-white transition-all cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {/* Quick Bookmarks */}
                      <div className="p-4 flex-1 overflow-y-auto space-y-2">
                        <span className="text-[10px] font-orbitron uppercase text-white/50 block mb-2">Paddock Bookmarks</span>
                        {QUICK_ROUTES.map((route) => {
                          const origin = getRuntimeOrigin();
                          const displayHost = origin.replace(/^https?:\/\//, '');
                          return (
                            <button
                              key={route.path}
                              onClick={() => {
                                setBrowserInput(`${origin}${route.path}`);
                                handleLaunchApp(route.path);
                              }}
                              className="w-full p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-white transition-all cursor-pointer"
                            >
                              <span className="font-orbitron text-xs font-bold">{route.label}</span>
                              <span className="text-[10px] text-white/40 font-mono">{displayHost}{route.path}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 8. LIVE CAMERA & VIEWFINDER MODAL */}
                  {activeModal === 'camera' && (
                    <div className="absolute inset-0 z-50 bg-black flex flex-col animate-fadeIn select-none overflow-hidden">
                      {/* Camera Flash Overlay */}
                      {isCameraFlashing && (
                        <div className="absolute inset-0 z-50 bg-white transition-opacity duration-150 pointer-events-none" />
                      )}

                      {/* Top Camera Controls Bar */}
                      <div className="relative z-20 flex items-center justify-between p-3 bg-gradient-to-b from-black/90 via-black/50 to-transparent">
                        <button
                          onClick={handleCloseCamera}
                          className="p-2 rounded-full bg-black/50 backdrop-blur-md text-white/80 hover:text-white border border-white/10 active:scale-95 transition-all cursor-pointer"
                          title="Close camera"
                        >
                          <X size={15} />
                        </button>

                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-[8px] font-orbitron font-bold text-white tracking-widest uppercase shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                          <span>4K 60FPS OPTICS</span>
                        </div>

                        <button
                          onClick={handleSwitchCameraFacing}
                          className="p-2 rounded-full bg-black/50 backdrop-blur-md text-white/80 hover:text-white border border-white/10 active:scale-95 transition-all cursor-pointer"
                          title="Switch front / rear camera"
                        >
                          <SwitchCamera size={15} />
                        </button>
                      </div>

                      {/* Main Viewfinder Area */}
                      <div className="relative flex-1 bg-zinc-950 flex items-center justify-center overflow-hidden">
                        {capturedPhoto ? (
                          /* Captured Snapshot Preview */
                          <div className="relative w-full h-full flex flex-col items-center justify-center bg-black">
                            <img
                              src={capturedPhoto.base64}
                              alt="Captured snapshot"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/20 text-[8px] font-orbitron text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1">
                              <Check size={10} />
                              <span>SNAPSHOT READY</span>
                            </div>
                          </div>
                        ) : cameraError ? (
                          /* Fallback Screen if Webcam Permission Denied or Not Present */
                          <div className="p-6 text-center space-y-3 max-w-[280px]">
                            <div className="w-14 h-14 rounded-full bg-racing-red/20 border border-racing-red flex items-center justify-center mx-auto text-racing-red shadow-lg">
                              <Camera size={26} />
                            </div>
                            <div className="font-orbitron text-xs font-bold text-white uppercase tracking-wider">
                              Camera Standby
                            </div>
                            <p className="text-[10px] text-white/60 leading-relaxed">
                              {cameraError}
                            </p>
                            <div className="pt-2 flex flex-col gap-2">
                              <button
                                onClick={() => cameraInputRef.current?.click()}
                                className="w-full py-2.5 px-4 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-lg active:scale-95 flex items-center justify-center gap-1.5"
                              >
                                <Camera size={13} />
                                <span>Use Native Camera</span>
                              </button>
                              <button
                                onClick={() => startCamera()}
                                className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 text-[10px] font-orbitron transition-all cursor-pointer"
                              >
                                Retry Live Stream
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Live Real-time Camera Viewfinder */
                          <div className="relative w-full h-full flex items-center justify-center bg-black">
                            <video
                              ref={videoRef}
                              autoPlay
                              playsInline
                              muted
                              className="w-full h-full object-cover"
                            />
                            {/* Realistic Smartphone Viewfinder Reticle & HUD Overlays */}
                            <div className="absolute inset-4 pointer-events-none border border-white/10 rounded-2xl flex items-center justify-center">
                              {/* Viewfinder Corner Brackets */}
                              <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-white/70" />
                              <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-white/70" />
                              <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-white/70" />
                              <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-white/70" />

                              {/* Center Focus Reticle */}
                              <div className="w-16 h-16 border border-yellow-400/80 rounded-sm flex items-center justify-center animate-pulse">
                                <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full" />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Bottom Shutter & Controls Dock */}
                      <div className="relative z-20 p-4 bg-gradient-to-t from-black via-black/90 to-transparent flex items-center justify-around">
                        {capturedPhoto ? (
                          /* Post-Capture Buttons */
                          <div className="w-full flex items-center justify-between gap-3 px-2">
                            <button
                              onClick={() => setCapturedPhoto(null)}
                              className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-orbitron text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer active:scale-95 text-center"
                            >
                              Retake
                            </button>
                            <button
                              onClick={handleUseCapturedPhoto}
                              className="flex-1 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer active:scale-95 shadow-[0_0_15px_rgba(225,6,0,0.6)] text-center flex items-center justify-center gap-1.5"
                            >
                              <Check size={13} />
                              <span>Analyze with AI</span>
                            </button>
                          </div>
                        ) : (
                          /* Live Camera Controls */
                          <>
                            {/* Gallery Fallback */}
                            <button
                              onClick={() => fileInputRef.current?.click()}
                              className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white cursor-pointer active:scale-90 transition-transform"
                              title="Pick from gallery"
                            >
                              <ImageIcon size={18} />
                            </button>

                            {/* Shutter Button */}
                            <button
                              onClick={handleTakeSnapshot}
                              disabled={!cameraStream}
                              className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center bg-transparent hover:scale-105 active:scale-90 transition-all cursor-pointer shadow-[0_0_25px_rgba(255,255,255,0.4)] disabled:opacity-40 disabled:cursor-not-allowed group"
                              title="Take Photo"
                            >
                              <div className="w-12 h-12 rounded-full bg-racing-red group-hover:bg-red-500 transition-colors shadow-inner" />
                            </button>

                            {/* Native Mobile Camera Trigger */}
                            <button
                              onClick={() => cameraInputRef.current?.click()}
                              className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white cursor-pointer active:scale-90 transition-transform"
                              title="Native camera"
                            >
                              <Camera size={18} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* MAIN VIEW: 1. APEX BREWS APP VIEW vs 2. PHONE HOME SCREEN */}
                  {isAppOpen ? (
                    /* 1. APEX BREWS APP VIEW */
                    <div className="relative w-full flex-1 overflow-hidden bg-[#050508] flex flex-col">
                      <iframe
                        ref={iframeRef}
                        src={currentPath}
                        title="Apex Brews Mobile Experience"
                        className="w-full flex-1 border-none select-auto"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      />

                      {/* Bottom Home Indicator Bar (Swipe/Tap to Exit App) */}
                      <div className="relative z-30 w-full h-8 bg-black/95 flex items-center justify-between px-5 shrink-0 border-t border-white/5">
                        <button
                          onClick={handleExitApp}
                          className="flex items-center gap-1 text-[9px] font-orbitron font-bold text-racing-red hover:text-white transition-all cursor-pointer group"
                          title="Tap to Exit App"
                        >
                          <X size={11} className="group-hover:rotate-90 transition-transform" />
                          <span>EXIT APP</span>
                        </button>

                        <button 
                          onClick={handleExitApp}
                          className="w-24 h-1.5 bg-white/70 hover:bg-racing-red rounded-full transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95"
                          title="Home Gesture Bar: Click to Exit App"
                        />

                        <button 
                          onClick={() => setActiveModal('controlCenter')}
                          className="text-[9px] font-mono text-white/40 hover:text-white uppercase transition-colors cursor-pointer"
                          title="Control Center"
                        >
                          APEX v2.5
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* 2. SMARTPHONE HOME SCREEN (APP CLOSED / EXITED) */
                    <div className={`relative w-full flex-1 overflow-hidden ${wallpaperStyles[wallpaper]} flex flex-col justify-between p-5 select-none animate-fadeIn`}>
                      
                      {/* Subtle Grid Wallpaper Effect */}
                      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:2rem_2rem] pointer-events-none" />
                      <div className="absolute -top-20 -left-20 w-60 h-60 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
                      
                      {/* Top Widgets (Clock & F1 Track Status) */}
                      <div className="relative z-10 pt-2 flex flex-col gap-3">
                        
                        {/* Big Lockscreen / Home Clock (Clickable to open Lap Timer / Stopwatch) */}
                        <button 
                          onClick={() => {
                            playBeep(800, 0, 0.05);
                            setActiveModal('timer');
                          }}
                          className="flex flex-col items-center text-center cursor-pointer group"
                          title="Click to open Lap Timer"
                        >
                          <span className="text-[12px] font-medium text-white/70 tracking-wide group-hover:text-white transition-colors">{currentDate}</span>
                          <h2 className="text-5xl font-extrabold tracking-tight text-white font-mono drop-shadow-md mt-1 group-hover:text-racing-red transition-colors">{currentTime}</h2>
                        </button>

                        {/* F1 Circuit Status Widget */}
                        <button
                          onClick={() => {
                            playBeep(900, 1200, 0.08);
                            handleLaunchApp('/pit-stop/simulator');
                          }}
                          className="w-full p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-racing-red/50 backdrop-blur-md flex items-center justify-between shadow-lg cursor-pointer transition-all active:scale-95 group text-left"
                          title="Click to launch Pit Stop & Telemetry"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-racing-red/20 border border-racing-red/40 flex items-center justify-center text-racing-red group-hover:scale-105 transition-transform">
                              <Activity size={16} />
                            </div>
                            <div className="flex flex-col text-left">
                              <span className="text-[9px] font-orbitron font-bold text-white uppercase tracking-wider">Monza GP Live</span>
                              <span className="text-[8px] text-emerald-400 font-mono">Track Temp 36°C • Green Flag</span>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-racing-red/20 text-racing-red border border-racing-red/40 text-[8px] font-orbitron font-black uppercase group-hover:bg-racing-red group-hover:text-white transition-colors">
                            LAUNCH
                          </span>
                        </button>

                      </div>

                      {/* App Grid on Phone Home Screen - ALL BUTTONS 100% INTERACTIVE */}
                      <div className="relative z-10 grid grid-cols-4 gap-y-4 gap-x-2 my-auto px-1">
                        
                        {/* 1. PRIMARY APP: APEX BREWS */}
                        <button
                          onClick={() => handleLaunchApp('/')}
                          className="flex flex-col items-center gap-1 group cursor-pointer active:scale-90 transition-transform"
                        >
                          <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-racing-red to-red-800 p-0.5 shadow-[0_8px_20px_rgba(225,6,0,0.5)] border border-white/20 group-hover:scale-105 transition-transform flex items-center justify-center">
                            <div className="w-full h-full rounded-[14px] bg-[#0A0A0F] flex flex-col items-center justify-center">
                              <span className="font-orbitron font-black text-xs text-white tracking-tighter">APEX</span>
                              <span className="text-[7px] font-orbitron text-racing-red font-bold -mt-0.5 tracking-widest">BREWS</span>
                            </div>
                            {/* Notification Badge */}
                            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center shadow-md animate-pulse">
                              1
                            </span>
                          </div>
                          <span className="text-[10px] text-white/90 font-medium tracking-tight">Apex Brews</span>
                        </button>

                        {/* 2. Roastery Menu App */}
                        <button
                          onClick={() => handleLaunchApp('/menu')}
                          className="flex flex-col items-center gap-1 group cursor-pointer active:scale-90 transition-transform"
                        >
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-600 to-amber-900 p-0.5 shadow-lg border border-white/20 group-hover:scale-105 transition-transform flex items-center justify-center">
                            <div className="w-full h-full rounded-[14px] bg-[#140f0a] flex items-center justify-center text-amber-400">
                              <Coffee size={22} />
                            </div>
                          </div>
                          <span className="text-[10px] text-white/90 font-medium tracking-tight">Roastery</span>
                        </button>

                        {/* 3. VIP Dining App */}
                        <button
                          onClick={() => handleLaunchApp('/restaurant')}
                          className="flex flex-col items-center gap-1 group cursor-pointer active:scale-90 transition-transform"
                        >
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-yellow-500 to-amber-700 p-0.5 shadow-lg border border-white/20 group-hover:scale-105 transition-transform flex items-center justify-center">
                            <div className="w-full h-full rounded-[14px] bg-[#14120a] flex items-center justify-center text-yellow-400">
                              <Utensils size={22} />
                            </div>
                          </div>
                          <span className="text-[10px] text-white/90 font-medium tracking-tight">Paddock VIP</span>
                        </button>

                        {/* 5. Pit Stop Reaction App */}
                        <button
                          onClick={() => handleLaunchApp('/pit-stop/simulator')}
                          className="flex flex-col items-center gap-1 group cursor-pointer active:scale-90 transition-transform"
                        >
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-900 p-0.5 shadow-lg border border-white/20 group-hover:scale-105 transition-transform flex items-center justify-center">
                            <div className="w-full h-full rounded-[14px] bg-[#120a14] flex items-center justify-center text-purple-400">
                              <Flag size={22} />
                            </div>
                          </div>
                          <span className="text-[10px] text-white/90 font-medium tracking-tight">Pit Stop</span>
                        </button>

                        {/* 6. Live Camera App */}
                        <button
                          onClick={handleOpenLiveCamera}
                          className="flex flex-col items-center gap-1 group cursor-pointer active:scale-90 transition-transform"
                        >
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-zinc-700 via-zinc-800 to-black p-0.5 shadow-lg border border-white/20 group-hover:scale-105 transition-transform flex items-center justify-center">
                            <div className="w-full h-full rounded-[14px] bg-[#121215] flex items-center justify-center text-white">
                              <Camera size={22} className="text-zinc-200" />
                            </div>
                          </div>
                          <span className="text-[10px] text-white/90 font-medium tracking-tight">Camera</span>
                        </button>

                        {/* 7. Gear / Merch App */}
                        <button
                          onClick={() => handleLaunchApp('/merch')}
                          className="flex flex-col items-center gap-1 group cursor-pointer active:scale-90 transition-transform"
                        >
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-zinc-700 to-zinc-900 p-0.5 shadow-lg border border-white/20 group-hover:scale-105 transition-transform flex items-center justify-center">
                            <div className="w-full h-full rounded-[14px] bg-[#121215] flex items-center justify-center text-zinc-300">
                              <ShoppingBag size={22} />
                            </div>
                          </div>
                          <span className="text-[10px] text-white/90 font-medium tracking-tight">Gear</span>
                        </button>

                        {/* 8. Team Radio App - FULLY FUNCTIONAL MODAL */}
                        <button 
                          onClick={() => {
                            playBeep(900, 1100, 0.08);
                            setActiveModal('radio');
                          }}
                          className="flex flex-col items-center gap-1 group cursor-pointer active:scale-90 transition-transform"
                        >
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-900 p-0.5 shadow-lg border border-white/20 group-hover:scale-105 transition-transform flex items-center justify-center">
                            <div className="w-full h-full rounded-[14px] bg-[#0a1410] flex items-center justify-center text-emerald-400">
                              <Radio size={22} />
                            </div>
                          </div>
                          <span className="text-[10px] text-white/90 font-medium tracking-tight">Team Radio</span>
                        </button>

                        {/* 9. Settings App - FULLY FUNCTIONAL MODAL */}
                        <button 
                          onClick={() => {
                            playBeep(700, 0, 0.05);
                            setActiveModal('settings');
                          }}
                          className="flex flex-col items-center gap-1 group cursor-pointer active:scale-90 transition-transform"
                        >
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-600 to-slate-900 p-0.5 shadow-lg border border-white/20 group-hover:scale-105 transition-transform flex items-center justify-center">
                            <div className="w-full h-full rounded-[14px] bg-[#121417] flex items-center justify-center text-slate-300">
                              <Sliders size={22} />
                            </div>
                          </div>
                          <span className="text-[10px] text-white/90 font-medium tracking-tight">Settings</span>
                        </button>

                      </div>

                      {/* Bottom App Dock - ALL 4 ICONS 100% INTERACTIVE */}
                      <div className="relative z-10 w-full p-2.5 rounded-[26px] bg-white/10 backdrop-blur-2xl border border-white/20 flex items-center justify-around shadow-2xl">
                        
                        {/* Dock 1: Phone App */}
                        <button 
                          onClick={() => {
                            playBeep(800, 1000, 0.08);
                            setActiveModal('phone');
                          }}
                          className="w-11 h-11 rounded-2xl bg-emerald-500/90 hover:bg-emerald-400 flex items-center justify-center text-white shadow-md cursor-pointer active:scale-90 transition-transform"
                          title="Phone Dialer"
                        >
                          <PhoneIcon size={20} />
                        </button>

                        {/* Dock 2: Messages App */}
                        <button 
                          onClick={() => {
                            playBeep(900, 1100, 0.08);
                            setActiveModal('messages');
                          }}
                          className="w-11 h-11 rounded-2xl bg-blue-500/90 hover:bg-blue-400 flex items-center justify-center text-white shadow-md cursor-pointer active:scale-90 transition-transform relative"
                          title="Pit Wall Messages"
                        >
                          <MessageSquare size={20} />
                          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[8px] font-black flex items-center justify-center">
                            3
                          </span>
                        </button>

                        {/* Dock 3: Apex Brews Quick Launch */}
                        <button 
                          onClick={() => handleLaunchApp('/')}
                          className="w-11 h-11 rounded-2xl bg-gradient-to-br from-racing-red to-red-800 flex items-center justify-center text-white shadow-[0_0_15px_rgba(225,6,0,0.6)] border border-white/30 cursor-pointer active:scale-90 transition-transform"
                          title="Launch Apex Brews"
                        >
                          <span className="font-orbitron font-black text-[10px]">APEX</span>
                        </button>

                        {/* Dock 4: Safari / Compass Web Browser */}
                        <button 
                          onClick={() => {
                            playBeep(750, 950, 0.08);
                            setActiveModal('browser');
                          }}
                          className="w-11 h-11 rounded-2xl bg-sky-500/90 hover:bg-sky-400 flex items-center justify-center text-white shadow-md cursor-pointer active:scale-90 transition-transform"
                          title="Mobile Browser"
                        >
                          <Compass size={20} />
                        </button>
                      </div>

                    </div>
                  )}

                </div>
              )}

            </div>
          </div>

          {/* Device Model Label Tag */}
          <div className="mt-3 flex items-center gap-2 text-[11px] font-orbitron text-white/40 tracking-wider">
            <Smartphone size={13} className="text-racing-red" />
            <span>{selectedDevice.label} • {phoneWidth} × {phoneHeight}px</span>
          </div>

        </div>

      </main>

    </div>
  );
}
