import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  GraduationCap,
  Headphones,
  Mic,
  MicOff,
  Music2,
  Radio,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Volume2,
} from 'lucide-react';
import {
  AcousticProfile,
  AudioMeterData,
  CameraMode,
  InstituteTheme,
  UserRole,
} from '../types/studio';
import { COURSE_META, STUDIO_ASSETS } from '../data/studioData';
import { MediaDeviceOption } from '../hooks/useStudioMedia';
import { BrandLogo } from './BrandLogo';
import { StereoVUMeter } from './StereoVUMeter';

interface SoundcheckLobbyProps {
  theme: InstituteTheme;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  acousticProfile: AcousticProfile;
  onChangeAcousticProfile: (profile: AcousticProfile) => void;
  cameraMode: CameraMode;
  onChangeCameraMode: (mode: CameraMode) => void;
  cameraStream: MediaStream | null;
  cameraError: string | null;
  audioError: string | null;
  micEnabled: boolean;
  onToggleMic: () => void;
  isMicLive: boolean;
  onActivateRealMic: () => void;
  testSignalActive: boolean;
  onToggleTestSignal: () => void;
  meter: AudioMeterData;
  audioInputs: MediaDeviceOption[];
  videoInputs: MediaDeviceOption[];
  selectedAudioDeviceId: string;
  onSelectAudioDevice: (id: string) => void;
  selectedVideoDeviceId: string;
  onSelectVideoDevice: (id: string) => void;
  onOpenSettings: () => void;
  onEnterRoom: () => void;
}

export function SoundcheckLobby({
  theme,
  role,
  onChangeRole,
  acousticProfile,
  onChangeAcousticProfile,
  cameraMode,
  onChangeCameraMode,
  cameraStream,
  cameraError,
  audioError,
  micEnabled,
  onToggleMic,
  isMicLive,
  onActivateRealMic,
  testSignalActive,
  onToggleTestSignal,
  meter,
  audioInputs,
  videoInputs,
  selectedAudioDeviceId,
  onSelectAudioDevice,
  selectedVideoDeviceId,
  onSelectVideoDevice,
  onOpenSettings,
  onEnterRoom,
}: SoundcheckLobbyProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (cameraMode === 'live' && cameraStream) {
      el.srcObject = cameraStream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [cameraMode, cameraStream]);

  return (
    <div className="min-h-screen bg-[#0b0c0e] text-[#f4f4f5] flex flex-col">
      {/* Studio Lobby Top Header */}
      <header className="h-14 px-6 border-b border-[#27272a] bg-[#111215] flex items-center justify-between gap-6 shrink-0">
        <BrandLogo theme={theme} />

        <div className="hidden md:flex items-center gap-3 text-xs text-[#a1a1aa]">
          <span className="text-[#f4f4f5] font-medium">
            {theme === 'ida' ? 'Instituto de las Artes de Chile' : 'Instituto Nacional Creativo'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="italic">“Con arte abrimos tus ojos”</span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#16181d] border border-[#27272a] text-xs font-medium text-[#d4d4d8] hover:text-white hover:border-[#3f3f46] transition-colors whitespace-nowrap shrink-0"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Tema {theme.toUpperCase()}</span>
        </button>
      </header>

      {/* Main Lobby Content */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-5 sm:px-8 py-7 lg:py-10 flex flex-col justify-center">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p
              className="text-xs font-medium mb-1"
              style={{ color: 'var(--brand-soft)' }}
            >
              Pre-sala · Prueba de Sonido e Imagen
            </p>
            <h1 className="font-display font-bold text-2xl sm:text-[28px] tracking-tight text-[#f4f4f5] leading-tight">
              {COURSE_META.courseName}
            </h1>
            <p className="text-sm text-[#a1a1aa] mt-1">
              {COURSE_META.teacherName} · {COURSE_META.schedule} · {COURSE_META.roomCode}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#a1a1aa] shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#10b981]" />
            <span>Asistencia conectada a SGA · Grabación BunnyCDN Estéreo</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column (7 cols): Real Camera Preview + Stereo L/R VU Meter */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Camera Viewport */}
            <div className="relative rounded-xl overflow-hidden bg-[#111215] border border-[#27272a] aspect-video flex items-center justify-center">
              {cameraMode === 'live' && cameraStream ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : cameraMode === 'simulated' ? (
                <img
                  src={STUDIO_ASSETS.hostCamSimulated}
                  alt="Vista simulada de cabina de estudio"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-8">
                  <div
                    className="w-20 h-20 rounded-full flex items-center justify-center font-display font-bold text-2xl mb-3"
                    style={{
                      backgroundColor: 'var(--brand-avatar-bg)',
                      color: 'var(--brand-avatar-fg)',
                    }}
                  >
                    {role === 'host' ? 'FR' : 'ES'}
                  </div>
                  <p className="text-sm font-medium text-[#f4f4f5]">Cámara desactivada</p>
                  <p className="text-xs text-[#a1a1aa] mt-1">
                    Ingresarás solo con tu perfil y señal de audio de estudio.
                  </p>
                </div>
              )}

              {/* Subtle bottom scrim for controls legibility */}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />

              {/* Top-left subtle feed indicator */}
              <div className="absolute top-3 left-3 flex items-center gap-2 px-2.5 py-1 rounded-md bg-black/65 backdrop-blur-md border border-white/10 text-[11px] font-mono-tech text-[#e4e4e7]">
                <span
                  className={`w-2 h-2 rounded-full ${
                    cameraMode === 'live'
                      ? 'bg-[#10b981]'
                      : cameraMode === 'simulated'
                        ? 'bg-[#f59e0b]'
                        : 'bg-[#71717a]'
                  }`}
                />
                <span>
                  {cameraMode === 'live'
                    ? 'WEBRTC HD · CÁMARA REAL'
                    : cameraMode === 'simulated'
                      ? 'CABINA SIMULADA · 1080p'
                      : 'CÁMARA APAGADA'}
                </span>
              </div>

              {/* Bottom preview camera controls */}
              <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeCameraMode(cameraMode === 'live' ? 'off' : 'live')
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      cameraMode === 'live'
                        ? 'bg-[#16181d]/90 text-white border border-[#27272a] hover:bg-[#27272a]'
                        : 'bg-[#16181d]/90 text-[#d4d4d8] border border-[#27272a] hover:text-white'
                    }`}
                  >
                    {cameraMode === 'live' ? (
                      <Camera className="w-3.5 h-3.5 text-[#10b981]" />
                    ) : (
                      <CameraOff className="w-3.5 h-3.5 text-[#a1a1aa]" />
                    )}
                    <span>
                      {cameraMode === 'live' ? 'Cámara Real Activa' : 'Activar Cámara Real'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeCameraMode(
                        cameraMode === 'simulated' ? 'off' : 'simulated'
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      cameraMode === 'simulated'
                        ? 'text-white'
                        : 'bg-[#16181d]/90 text-[#d4d4d8] border-[#27272a] hover:text-white'
                    }`}
                    style={
                      cameraMode === 'simulated'
                        ? {
                            backgroundColor: 'var(--brand-tint-strong)',
                            borderColor: 'var(--brand-border)',
                          }
                        : undefined
                    }
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Simulación Estudio</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isMicLive) {
                        onActivateRealMic();
                      } else {
                        onToggleMic();
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      isMicLive && micEnabled
                        ? 'bg-[#10b981]/15 border-[#10b981]/40 text-[#34d399]'
                        : 'bg-[#16181d]/90 border-[#27272a] text-[#d4d4d8] hover:text-white'
                    }`}
                  >
                    {isMicLive && micEnabled ? (
                      <Mic className="w-3.5 h-3.5" />
                    ) : (
                      <MicOff className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {!isMicLive
                        ? 'Activar Micrófono Real'
                        : micEnabled
                          ? 'Micrófono Activo'
                          : 'Micrófono Silenciado'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {cameraError && (
              <p className="text-xs text-[#fbbf24] bg-[#16181d] border border-[#27272a] rounded-lg px-3.5 py-2">
                {cameraError}
              </p>
            )}

            {/* Real-Time WebAudio Stereo L/R VU Meter Card */}
            <div className="rounded-xl bg-[#111215] border border-[#27272a] p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Volume2
                    className="w-4 h-4"
                    style={{ color: 'var(--brand-primary)' }}
                  />
                  <h2 className="font-display font-semibold text-sm text-[#f4f4f5]">
                    Vúmetro Estéreo L / R en Tiempo Real
                  </h2>
                  <span className="font-mono-tech text-[11px] text-[#10b981]">
                    {isMicLive
                      ? 'AudioContext · Mic En Vivo'
                      : testSignalActive
                        ? 'AudioContext · Señal Dm9 Estéreo'
                        : 'En espera de entrada'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {!isMicLive && (
                    <button
                      type="button"
                      onClick={onActivateRealMic}
                      className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#16181d] border border-[#27272a] text-[#e4e4e7] hover:border-[#3f3f46] transition-colors"
                    >
                      Conectar Mic
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onToggleTestSignal}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                      testSignalActive
                        ? 'bg-[#10b981]/15 border-[#10b981]/40 text-[#34d399]'
                        : 'bg-[#16181d] border-[#27272a] text-[#d4d4d8] hover:text-white'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>
                      {testSignalActive ? 'Detener Prueba Dm9' : 'Probar Señal Estéreo'}
                    </span>
                  </button>
                </div>
              </div>

              <StereoVUMeter meter={meter} variant="full" />

              {audioError && (
                <p className="text-xs text-[#fbbf24] leading-relaxed">{audioError}</p>
              )}

              {/* Device Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#a1a1aa]">Entrada de Audio / Interfaz</span>
                  <select
                    value={selectedAudioDeviceId}
                    onChange={(e) => onSelectAudioDevice(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#16181d] border border-[#27272a] text-xs text-[#f4f4f5] focus:outline-none focus:border-[#52525b]"
                  >
                    <option value="default">Micrófono Predeterminado del Sistema</option>
                    {audioInputs.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-[#a1a1aa]">Cámara de Video</span>
                  <select
                    value={selectedVideoDeviceId}
                    onChange={(e) => onSelectVideoDevice(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#16181d] border border-[#27272a] text-xs text-[#f4f4f5] focus:outline-none focus:border-[#52525b]"
                  >
                    <option value="default">Cámara Predeterminada HD</option>
                    {videoInputs.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Role Selector + Acoustic Profile + Enter CTA */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl bg-[#111215] border border-[#27272a] p-5 sm:p-6 gap-6">
            <div className="space-y-6">
              {/* Role Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-[#a1a1aa]">
                  Selecciona tu Rol en la Sesión
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onChangeRole('host')}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      role === 'host'
                        ? 'bg-[#16181d]'
                        : 'bg-[#0b0c0e] border-[#27272a] hover:border-[#3f3f46]'
                    }`}
                    style={
                      role === 'host'
                        ? {
                            borderColor: 'var(--brand-primary)',
                            backgroundColor: 'var(--brand-tint)',
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <UserCheck
                        className="w-4 h-4"
                        style={{
                          color: role === 'host' ? 'var(--brand-primary)' : '#a1a1aa',
                        }}
                      />
                      {role === 'host' && (
                        <CheckCircle2
                          className="w-3.5 h-3.5"
                          style={{ color: 'var(--brand-primary)' }}
                        />
                      )}
                    </div>
                    <div className="font-display font-semibold text-xs text-[#f4f4f5]">
                      Profesor (Host)
                    </div>
                    <div className="text-[11px] text-[#a1a1aa] mt-0.5">
                      Cabina Estudio · HUD · SGA
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeRole('student')}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      role === 'student'
                        ? 'bg-[#16181d]'
                        : 'bg-[#0b0c0e] border-[#27272a] hover:border-[#3f3f46]'
                    }`}
                    style={
                      role === 'student'
                        ? {
                            borderColor: 'var(--brand-primary)',
                            backgroundColor: 'var(--brand-tint)',
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <GraduationCap
                        className="w-4 h-4"
                        style={{
                          color: role === 'student' ? 'var(--brand-primary)' : '#a1a1aa',
                        }}
                      />
                      {role === 'student' && (
                        <CheckCircle2
                          className="w-3.5 h-3.5"
                          style={{ color: 'var(--brand-primary)' }}
                        />
                      )}
                    </div>
                    <div className="font-display font-semibold text-xs text-[#f4f4f5]">
                      Estudiante
                    </div>
                    <div className="text-[11px] text-[#a1a1aa] mt-0.5">
                      Escucha Estéreo · Mano · Chat
                    </div>
                  </button>
                </div>
              </div>

              <div className="h-px bg-[#27272a]" />

              {/* Acoustic Profile Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#a1a1aa]">
                    Perfil Acústico WebRTC
                  </label>
                  <span className="font-mono-tech text-[11px] text-[#10b981]">
                    48 kHz · Baja Latencia
                  </span>
                </div>

                {/* Option 1: Studio Stereo */}
                <button
                  type="button"
                  onClick={() => onChangeAcousticProfile('studio-stereo')}
                  className={`w-full p-3.5 rounded-lg border text-left transition-all ${
                    acousticProfile === 'studio-stereo'
                      ? ''
                      : 'bg-[#0b0c0e] border-[#27272a] hover:border-[#3f3f46]'
                  }`}
                  style={
                    acousticProfile === 'studio-stereo'
                      ? {
                          borderColor: 'var(--brand-primary)',
                          backgroundColor: 'var(--brand-tint)',
                        }
                      : undefined
                  }
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Music2
                        className="w-4 h-4 shrink-0"
                        style={{
                          color:
                            acousticProfile === 'studio-stereo'
                              ? 'var(--brand-primary)'
                              : '#a1a1aa',
                        }}
                      />
                      <span className="font-display font-semibold text-sm text-[#f4f4f5]">
                        Modo Estudio Musical Estéreo
                      </span>
                    </div>
                    <span className="font-mono-tech text-[11px] text-[#10b981] shrink-0">
                      Opus 256 kbps
                    </span>
                  </div>
                  <p className="text-xs text-[#d4d4d8] mt-1.5 leading-relaxed">
                    Sin compresión ni filtros agresivos. Desactiva{' '}
                    <span className="font-mono-tech text-[11px] text-[#fdba74]">
                      echoCancellation
                    </span>
                    ,{' '}
                    <span className="font-mono-tech text-[11px] text-[#fdba74]">
                      noiseSuppression
                    </span>{' '}
                    y{' '}
                    <span className="font-mono-tech text-[11px] text-[#fdba74]">
                      autoGainControl
                    </span>
                    . Ideal para instrumentos, Pro Tools, Ableton y audífonos.
                  </p>
                </button>

                {/* Option 2: Voice / Lecture */}
                <button
                  type="button"
                  onClick={() => onChangeAcousticProfile('voice-lecture')}
                  className={`w-full p-3.5 rounded-lg border text-left transition-all ${
                    acousticProfile === 'voice-lecture'
                      ? ''
                      : 'bg-[#0b0c0e] border-[#27272a] hover:border-[#3f3f46]'
                  }`}
                  style={
                    acousticProfile === 'voice-lecture'
                      ? {
                          borderColor: 'var(--brand-primary)',
                          backgroundColor: 'var(--brand-tint)',
                        }
                      : undefined
                  }
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Headphones
                        className="w-4 h-4 shrink-0"
                        style={{
                          color:
                            acousticProfile === 'voice-lecture'
                              ? 'var(--brand-primary)'
                              : '#a1a1aa',
                        }}
                      />
                      <span className="font-display font-semibold text-sm text-[#f4f4f5]">
                        Modo Voz / Cátedra
                      </span>
                    </div>
                    <span className="font-mono-tech text-[11px] text-[#a1a1aa] shrink-0">
                      Filtros activos
                    </span>
                  </div>
                  <p className="text-xs text-[#a1a1aa] mt-1.5 leading-relaxed">
                    Cancelación de eco acústico, supresión de ruido ambiente y control
                    automático de ganancia. Recomendado para clases teóricas sin audífonos.
                  </p>
                </button>
              </div>
            </div>

            {/* Enter CTA */}
            <div className="space-y-3 pt-2 border-t border-[#27272a]">
              <button
                type="button"
                onClick={onEnterRoom}
                className="w-full h-11 px-5 rounded-lg font-display font-semibold text-sm text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                style={{ backgroundColor: 'var(--brand-primary)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--brand-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--brand-primary)';
                }}
              >
                <span>
                  {role === 'host'
                    ? 'Ingresar a Cabina del Profesor'
                    : 'Ingresar al Aula como Estudiante'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-[11px] text-[#71717a] text-center">
                Al entrar se registrará tu ingreso automático en el Libro Digital SGA (6
                estudiantes ya conectados en sala).
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
