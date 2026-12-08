import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AcousticProfile,
  AudioMeterData,
  CameraMode,
  MixerState,
} from '../types/studio';
import { VIRTUAL_CH2_DEVICES } from '../data/studioData';

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
}

const INITIAL_METER: AudioMeterData = {
  leftDb: -60,
  rightDb: -60,
  leftNorm: 0,
  rightNorm: 0,
  peakLeftNorm: 0,
  peakRightNorm: 0,
  ch1Norm: 0,
  ch2LeftNorm: 0,
  ch2RightNorm: 0,
};

const INITIAL_MIXER: MixerState = {
  ch1DeviceId: 'default',
  ch1Gain: 100,
  ch1Muted: false,
  ch1VoiceFilter: true,
  ch2DeviceId: VIRTUAL_CH2_DEVICES[0].deviceId,
  ch2Gain: 92,
  ch2Muted: false,
  ch2PureStereo256: true,
  ch2LocalMonitorOff: true,
};

function rmsToDb(rms: number): number {
  if (rms <= 0.0001) return -60;
  const db = 20 * Math.log10(rms);
  return Math.max(-60, Math.min(0, db));
}

function dbToNorm(db: number): number {
  return Math.max(0, Math.min(1, (db + 60) / 60));
}

export function useStudioMedia() {
  const [cameraMode, setCameraMode] = useState<CameraMode>('simulated');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);

  const [acousticProfile, setAcousticProfile] =
    useState<AcousticProfile>('studio-stereo');
  const [micEnabled, setMicEnabled] = useState(true);
  const [testSignalActive, setTestSignalActive] = useState(false);

  const [audioInputs, setAudioInputs] = useState<MediaDeviceOption[]>([]);
  const [videoInputs, setVideoInputs] = useState<MediaDeviceOption[]>([]);
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState<string>('default');

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [screenError, setScreenError] = useState<string | null>(null);
  const [isMicLive, setIsMicLive] = useState(false);

  const [mixer, setMixer] = useState<MixerState>(INITIAL_MIXER);
  const [meter, setMeter] = useState<AudioMeterData>(INITIAL_METER);

  // Refs for WebAudio graph
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const ch1FilterRef = useRef<BiquadFilterNode | null>(null);
  const ch1GainNodeRef = useRef<GainNode | null>(null);
  const ch2GainNodeRef = useRef<GainNode | null>(null);
  const ch2MonitorGainRef = useRef<GainNode | null>(null);
  const masterBusRef = useRef<GainNode | null>(null);
  const analyserLRef = useRef<AnalyserNode | null>(null);
  const analyserRRef = useRef<AnalyserNode | null>(null);
  const analyserCh1Ref = useRef<AnalyserNode | null>(null);
  const testOscNodesRef = useRef<AudioNode[]>([]);

  const mixerRef = useRef<MixerState>(mixer);
  const micEnabledRef = useRef(micEnabled);
  const testSignalRef = useRef(testSignalActive);
  const peakRef = useRef({ l: 0, r: 0, lTime: 0, rTime: 0 });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    mixerRef.current = mixer;
  }, [mixer]);

  useEffect(() => {
    micEnabledRef.current = micEnabled;
  }, [micEnabled]);

  useEffect(() => {
    testSignalRef.current = testSignalActive;
  }, [testSignalActive]);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audios = devices
        .filter((d) => d.kind === 'audioinput')
        .map((d, i) => ({
          deviceId: d.deviceId || `audio-${i}`,
          label: d.label || `Entrada de Audio ${i + 1}`,
        }));
      const videos = devices
        .filter((d) => d.kind === 'videoinput')
        .map((d, i) => ({
          deviceId: d.deviceId || `video-${i}`,
          label: d.label || `Cámara ${i + 1}`,
        }));
      setAudioInputs(audios);
      setVideoInputs(videos);
    } catch {
      // Ignore enumeration errors in restricted environments
    }
  }, []);

  const ensureAudioContext = useCallback(() => {
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx({ sampleRate: 48000 });
    audioCtxRef.current = ctx;

    // Channel 1 Voice Filter & Gain
    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = mixerRef.current.ch1VoiceFilter ? 85 : 20;
    ch1FilterRef.current = hpf;

    const ch1Gain = ctx.createGain();
    ch1Gain.gain.value =
      mixerRef.current.ch1Muted || !micEnabledRef.current
        ? 0
        : mixerRef.current.ch1Gain / 100;
    ch1GainNodeRef.current = ch1Gain;

    const analyserCh1 = ctx.createAnalyser();
    analyserCh1.fftSize = 512;
    analyserCh1.smoothingTimeConstant = 0.72;
    analyserCh1Ref.current = analyserCh1;

    // Channel 2 Stereo Gain & Local Monitor Gate
    const ch2Gain = ctx.createGain();
    ch2Gain.gain.value = mixerRef.current.ch2Muted ? 0 : mixerRef.current.ch2Gain / 100;
    ch2GainNodeRef.current = ch2Gain;

    const ch2MonitorGain = ctx.createGain();
    ch2MonitorGain.gain.value = mixerRef.current.ch2LocalMonitorOff ? 0 : 0.25;
    ch2MonitorGainRef.current = ch2MonitorGain;

    // Master stereo bus -> ChannelSplitter(2) -> Analyser L & R
    const masterBus = ctx.createGain();
    masterBus.channelCount = 2;
    masterBus.channelCountMode = 'explicit';
    masterBusRef.current = masterBus;

    const splitter = ctx.createChannelSplitter(2);
    const analyserL = ctx.createAnalyser();
    const analyserR = ctx.createAnalyser();
    analyserL.fftSize = 512;
    analyserR.fftSize = 512;
    analyserL.smoothingTimeConstant = 0.7;
    analyserR.smoothingTimeConstant = 0.7;
    analyserLRef.current = analyserL;
    analyserRRef.current = analyserR;

    hpf.connect(ch1Gain);
    ch1Gain.connect(analyserCh1);
    ch1Gain.connect(masterBus);

    ch2Gain.connect(masterBus);
    ch2Gain.connect(ch2MonitorGain);
    ch2MonitorGain.connect(ctx.destination);

    masterBus.connect(splitter);
    splitter.connect(analyserL, 0);
    splitter.connect(analyserR, 1);

    return ctx;
  }, []);

  // Sync mixer parameters to WebAudio nodes smoothly
  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;

    if (ch1FilterRef.current) {
      ch1FilterRef.current.frequency.setTargetAtTime(
        mixer.ch1VoiceFilter ? 85 : 20,
        now,
        0.02
      );
    }
    if (ch1GainNodeRef.current) {
      const target = mixer.ch1Muted || !micEnabled ? 0 : mixer.ch1Gain / 100;
      ch1GainNodeRef.current.gain.setTargetAtTime(target, now, 0.02);
    }
    if (ch2GainNodeRef.current) {
      const target = mixer.ch2Muted ? 0 : mixer.ch2Gain / 100;
      ch2GainNodeRef.current.gain.setTargetAtTime(target, now, 0.02);
    }
    if (ch2MonitorGainRef.current) {
      // Only monitor locally if user explicitly enabled local monitoring
      const target = mixer.ch2LocalMonitorOff || mixer.ch2Muted ? 0 : 0.22;
      ch2MonitorGainRef.current.gain.setTargetAtTime(target, now, 0.03);
    }
  }, [mixer, micEnabled]);

  // Start / restart real microphone with exact acoustic profile constraints
  const initAudioInput = useCallback(
    async (profile: AcousticProfile, deviceId?: string) => {
      setAudioError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setAudioError('API de micrófono no disponible en este navegador.');
        setIsMicLive(false);
        return false;
      }

      try {
        // Stop old mic tracks
        setAudioStream((prev) => {
          prev?.getTracks().forEach((t) => t.stop());
          return null;
        });

        const isStudio = profile === 'studio-stereo';
        const audioConstraints: MediaTrackConstraints = {
          echoCancellation: !isStudio,
          noiseSuppression: !isStudio,
          autoGainControl: !isStudio,
          ...(isStudio ? { channelCount: 2, sampleRate: 48000 } : {}),
          ...(deviceId && deviceId !== 'default'
            ? { deviceId: { ideal: deviceId } }
            : {}),
        };

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: audioConstraints,
          video: false,
        });

        const ctx = ensureAudioContext();
        if (micSourceRef.current) {
          try {
            micSourceRef.current.disconnect();
          } catch {
            // ignore
          }
        }
        const source = ctx.createMediaStreamSource(stream);
        micSourceRef.current = source;
        if (ch1FilterRef.current) {
          source.connect(ch1FilterRef.current);
        }

        setAudioStream(stream);
        setIsMicLive(true);
        refreshDevices();
        return true;
      } catch {
        setIsMicLive(false);
        setAudioError(
          'Micrófono no detectado o permiso denegado. Puedes usar el Generador Estéreo de Prueba para verificar el vúmetro.'
        );
        return false;
      }
    },
    [ensureAudioContext, refreshDevices]
  );

  // Switch acoustic profile & re-apply real WebRTC constraints if mic is live
  const changeAcousticProfile = useCallback(
    async (profile: AcousticProfile) => {
      setAcousticProfile(profile);
      setMixer((prev) => ({
        ...prev,
        ch2PureStereo256: profile === 'studio-stereo',
        ch1VoiceFilter: profile === 'voice-lecture',
      }));
      if (isMicLive) {
        await initAudioInput(profile, mixerRef.current.ch1DeviceId);
      }
    },
    [initAudioInput, isMicLive]
  );

  // Real Camera activation
  const startLiveCamera = useCallback(
    async (deviceId?: string) => {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Cámara no disponible en este navegador. Usando vista de Estudio Simulado.');
        setCameraMode('simulated');
        return;
      }
      try {
        setCameraStream((prev) => {
          prev?.getTracks().forEach((t) => t.stop());
          return null;
        });

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 },
            ...(deviceId && deviceId !== 'default'
              ? { deviceId: { ideal: deviceId } }
              : {}),
          },
          audio: false,
        });

        setCameraStream(stream);
        setCameraMode('live');
        refreshDevices();
      } catch {
        setCameraError(
          'No se pudo acceder a la cámara web. Modo Estudio Simulado activado automáticamente.'
        );
        setCameraMode('simulated');
      }
    },
    [refreshDevices]
  );

  const setCameraModeSafe = useCallback(
    async (mode: CameraMode) => {
      if (mode === 'live') {
        await startLiveCamera(selectedVideoDeviceId);
      } else {
        setCameraStream((prev) => {
          prev?.getTracks().forEach((t) => t.stop());
          return null;
        });
        setCameraMode(mode);
        setCameraError(null);
      }
    },
    [selectedVideoDeviceId, startLiveCamera]
  );

  // Real Screen Share (`getDisplayMedia`)
  const startScreenShare = useCallback(async () => {
    setScreenError(null);
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setScreenError(
        'Tu navegador bloqueó getDisplayMedia en este entorno. Usa la vista DAW o Fotografía de demostración.'
      );
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 30 },
        },
        audio: true,
      });

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => {
          setScreenStream(null);
        };
      }

      setScreenStream(stream);
      return true;
    } catch {
      setScreenError(
        'Compartir pantalla cancelado o bloqueado por permisos del navegador.'
      );
      return false;
    }
  }, []);

  const stopScreenShare = useCallback(() => {
    setScreenStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
  }, []);

  // Built-in WebAudio Stereo Dm9 Test Tone / Instrument Signal (feeds real Ch2 Stereo Analyser!)
  const stopTestSignal = useCallback(() => {
    testOscNodesRef.current.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore
      }
    });
    testOscNodesRef.current = [];
    setTestSignalActive(false);
  }, []);

  const toggleTestSignal = useCallback(() => {
    if (testSignalRef.current) {
      stopTestSignal();
      return;
    }

    const ctx = ensureAudioContext();
    if (!ch2GainNodeRef.current) return;

    // Warm Dm9 stereo pad chord (D3, F3, A3, C4, E4) with subtle L/R stereo spread and gentle LFO swell
    const notes = [
      { freq: 146.83, pan: -0.55, vol: 0.16, lfoRate: 0.45 },
      { freq: 174.61, pan: 0.45, vol: 0.13, lfoRate: 0.62 },
      { freq: 220.0, pan: -0.25, vol: 0.12, lfoRate: 0.38 },
      { freq: 261.63, pan: 0.65, vol: 0.11, lfoRate: 0.74 },
      { freq: 329.63, pan: -0.7, vol: 0.09, lfoRate: 0.51 },
    ];

    const created: AudioNode[] = [];
    notes.forEach(({ freq, pan, vol, lfoRate }) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;

      const amp = ctx.createGain();
      amp.gain.value = vol;

      // Subtle breathing LFO so VU meters dance naturally L vs R
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = lfoRate;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = vol * 0.65;

      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;

      lfo.connect(lfoGain);
      lfoGain.connect(amp.gain);

      osc.connect(amp);
      amp.connect(panner);
      panner.connect(ch2GainNodeRef.current!);

      osc.start();
      lfo.start();
      created.push(osc, lfo, amp, lfoGain, panner);
    });

    testOscNodesRef.current = created;
    setTestSignalActive(true);
  }, [ensureAudioContext, stopTestSignal]);

  // Real-time 60fps AnalyserNode sampling loop (throttled state update ~30fps for buttery UI)
  useEffect(() => {
    let active = true;
    let lastPush = 0;
    const bufL = new Float32Array(512);
    const bufR = new Float32Array(512);
    const bufCh1 = new Float32Array(512);

    const tick = (now: number) => {
      if (!active) return;

      if (now - lastPush >= 36) {
        lastPush = now;
        const aL = analyserLRef.current;
        const aR = analyserRRef.current;
        const aCh1 = analyserCh1Ref.current;

        let leftDb = -60;
        let rightDb = -60;
        let ch1Norm = 0;
        let ch2LeftNorm = 0;
        let ch2RightNorm = 0;

        if (aL && aR && (isMicLive || testSignalRef.current)) {
          aL.getFloatTimeDomainData(bufL);
          aR.getFloatTimeDomainData(bufR);

          let sumL = 0;
          let sumR = 0;
          for (let i = 0; i < bufL.length; i++) {
            sumL += bufL[i] * bufL[i];
            sumR += bufR[i] * bufR[i];
          }
          const rmsL = Math.sqrt(sumL / bufL.length);
          const rmsR = Math.sqrt(sumR / bufR.length);

          leftDb = rmsToDb(rmsL * 1.8);
          rightDb = rmsToDb(rmsR * 1.8);

          if (aCh1 && isMicLive && micEnabledRef.current && !mixerRef.current.ch1Muted) {
            aCh1.getFloatTimeDomainData(bufCh1);
            let sum1 = 0;
            for (let i = 0; i < bufCh1.length; i++) {
              sum1 += bufCh1[i] * bufCh1[i];
            }
            ch1Norm = dbToNorm(rmsToDb(Math.sqrt(sum1 / bufCh1.length) * 1.8));
          }

          if (testSignalRef.current && !mixerRef.current.ch2Muted) {
            ch2LeftNorm = dbToNorm(leftDb);
            ch2RightNorm = dbToNorm(rightDb);
          }
        } else {
          // Very subtle noise floor when idle so meters look alive and studio-calibrated
          const idleNoise =
            micEnabledRef.current && !mixerRef.current.ch1Muted
              ? -55 + Math.sin(now * 0.004) * 1.8
              : -60;
          leftDb = idleNoise;
          rightDb = idleNoise - 0.6;
        }

        const leftNorm = dbToNorm(leftDb);
        const rightNorm = dbToNorm(rightDb);

        // Peak hold decay (1.2s hold)
        if (leftNorm >= peakRef.current.l || now - peakRef.current.lTime > 1100) {
          peakRef.current.l = leftNorm;
          peakRef.current.lTime = now;
        } else {
          peakRef.current.l = Math.max(leftNorm, peakRef.current.l - 0.015);
        }

        if (rightNorm >= peakRef.current.r || now - peakRef.current.rTime > 1100) {
          peakRef.current.r = rightNorm;
          peakRef.current.rTime = now;
        } else {
          peakRef.current.r = Math.max(rightNorm, peakRef.current.r - 0.015);
        }

        setMeter({
          leftDb: Number(leftDb.toFixed(1)),
          rightDb: Number(rightDb.toFixed(1)),
          leftNorm,
          rightNorm,
          peakLeftNorm: peakRef.current.l,
          peakRightNorm: peakRef.current.r,
          ch1Norm,
          ch2LeftNorm,
          ch2RightNorm,
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isMicLive]);

  // Initial device check
  useEffect(() => {
    refreshDevices();
  }, [refreshDevices]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTestSignal();
      cameraStream?.getTracks().forEach((t) => t.stop());
      screenStream?.getTracks().forEach((t) => t.stop());
      audioStream?.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateMixer = useCallback((patch: Partial<MixerState>) => {
    setMixer((prev) => ({ ...prev, ...patch }));
  }, []);

  return {
    cameraMode,
    cameraStream,
    screenStream,
    audioStream,
    acousticProfile,
    micEnabled,
    setMicEnabled,
    isMicLive,
    testSignalActive,
    audioInputs,
    videoInputs,
    selectedVideoDeviceId,
    setSelectedVideoDeviceId,
    cameraError,
    audioError,
    screenError,
    mixer,
    updateMixer,
    meter,
    initAudioInput,
    changeAcousticProfile,
    setCameraModeSafe,
    startLiveCamera,
    startScreenShare,
    stopScreenShare,
    toggleTestSignal,
    stopTestSignal,
  };
}
