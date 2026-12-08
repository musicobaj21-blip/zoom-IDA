import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Eye,
  EyeOff,
  Hand,
  Headphones,
  LayoutGrid,
  LogOut,
  Mic,
  MicOff,
  MonitorOff,
  MonitorPlay,
  Music2,
  PenTool,
  Sliders,
  Sparkles,
  Tv,
  Volume2,
} from 'lucide-react';
import {
  AcousticProfile,
  AudioMeterData,
  CameraMode,
  ChatMaterial,
  ChatMessage,
  HudCategory,
  InstituteTheme,
  MixerState,
  StageMode,
  StudentParticipant,
  UserRole,
  WhiteboardElement,
  WhiteboardTemplate,
} from '../types/studio';
import {
  COURSE_META,
  HUD_PRESETS,
  INITIAL_MESSAGES,
  INITIAL_STUDENTS,
  STUDIO_ASSETS,
} from '../data/studioData';
import { MediaDeviceOption } from '../hooks/useStudioMedia';
import { StudioTopBar } from './StudioTopBar';
import { HudItem, PedagogicalHUD } from './PedagogicalHUD';
import { DualAudioMixerModal } from './DualAudioMixerModal';
import { SgaSidebar } from './SgaSidebar';
import { EndClassModal } from './EndClassModal';
import { StudioWhiteboard } from './StudioWhiteboard';

interface LiveStudioRoomProps {
  theme: InstituteTheme;
  role: UserRole;
  acousticProfile: AcousticProfile;
  onChangeAcousticProfile: (profile: AcousticProfile) => void;
  cameraMode: CameraMode;
  onChangeCameraMode: (mode: CameraMode) => void;
  cameraStream: MediaStream | null;
  screenStream: MediaStream | null;
  screenError: string | null;
  onStartScreenShare: () => Promise<boolean>;
  onStopScreenShare: () => void;
  micEnabled: boolean;
  onToggleMic: () => void;
  isMicLive: boolean;
  onActivateRealMic: () => void;
  testSignalActive: boolean;
  onToggleTestSignal: () => void;
  audioInputs: MediaDeviceOption[];
  mixer: MixerState;
  onUpdateMixer: (patch: Partial<MixerState>) => void;
  meter: AudioMeterData;
  onOpenSettings: () => void;
  onLeaveToLobby: () => void;
}

export function LiveStudioRoom({
  theme,
  role,
  acousticProfile,
  onChangeAcousticProfile,
  cameraMode,
  onChangeCameraMode,
  cameraStream,
  screenStream,
  screenError,
  onStartScreenShare,
  onStopScreenShare,
  micEnabled,
  onToggleMic,
  isMicLive,
  onActivateRealMic,
  testSignalActive,
  onToggleTestSignal,
  audioInputs,
  mixer,
  onUpdateMixer,
  meter,
  onOpenSettings,
  onLeaveToLobby,
}: LiveStudioRoomProps) {
  const [recordingSeconds, setRecordingSeconds] = useState<number>(
    COURSE_META.initialRecordingSeconds
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [endClassOpen, setEndClassOpen] = useState(false);

  // Stage & Layout state
  const [stageMode, setStageMode] = useState<StageMode>('daw-demo');
  const [layoutMode, setLayoutMode] = useState<'stage' | 'grid'>('stage');
  const [pipVisible, setPipVisible] = useState(true);

  // Pedagogical HUD state
  const [hudVisible, setHudVisible] = useState(true);
  const [hudCategory, setHudCategory] = useState<HudCategory>('music');
  const [hudItems, setHudItems] = useState<HudItem[]>(
    HUD_PRESETS.music.items.map((i) => ({ ...i }))
  );

  // Students & Spotlight
  const [students, setStudents] = useState<StudentParticipant[]>(INITIAL_STUDENTS);
  const [spotlightStudentId, setSpotlightStudentId] = useState<string | null>(null);
  const [selfHandRaised, setSelfHandRaised] = useState(false);

  // Chat messages
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);

  // Interactive Studio Whiteboard state (persists when switching stage tabs)
  const [wbElements, setWbElements] = useState<WhiteboardElement[]>([]);
  const [wbTemplate, setWbTemplate] = useState<WhiteboardTemplate>('dark-grid');
  const [wbCollaborative, setWbCollaborative] = useState(false);

  // Video DOM refs
  const mainScreenVideoRef = useRef<HTMLVideoElement | null>(null);
  const mainCamVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipCamVideoRef = useRef<HTMLVideoElement | null>(null);

  // Ticking recording clock (1s)
  useEffect(() => {
    const id = window.setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Subtle realistic student audio activity simulation
  useEffect(() => {
    const id = window.setInterval(() => {
      setStudents((prev) =>
        prev.map((stu) => {
          const isSpotlight = stu.id === spotlightStudentId;
          if (isSpotlight) {
            return {
              ...stu,
              isMuted: false,
              audioLevel: 0.45 + Math.random() * 0.48,
            };
          }
          if (stu.isMuted) {
            return { ...stu, audioLevel: 0.02 };
          }
          return {
            ...stu,
            audioLevel: 0.18 + Math.random() * 0.45,
          };
        })
      );
    }, 340);
    return () => window.clearInterval(id);
  }, [spotlightStudentId]);

  // Attach real screenStream to <video>
  useEffect(() => {
    const el = mainScreenVideoRef.current;
    if (!el) return;
    if (screenStream && stageMode === 'screen-share') {
      el.srcObject = screenStream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [screenStream, stageMode]);

  // Auto-switch stage when screen share starts/stops
  useEffect(() => {
    if (screenStream) {
      setStageMode('screen-share');
      setSpotlightStudentId(null);
    } else if (stageMode === 'screen-share') {
      setStageMode('daw-demo');
    }
  }, [screenStream, stageMode]);

  // Attach real cameraStream to mainCam or PiP
  useEffect(() => {
    if (mainCamVideoRef.current) {
      if (cameraMode === 'live' && cameraStream && stageMode === 'host-camera') {
        mainCamVideoRef.current.srcObject = cameraStream;
        mainCamVideoRef.current.play().catch(() => {});
      } else {
        mainCamVideoRef.current.srcObject = null;
      }
    }
    if (pipCamVideoRef.current) {
      if (cameraMode === 'live' && cameraStream && stageMode !== 'host-camera') {
        pipCamVideoRef.current.srcObject = cameraStream;
        pipCamVideoRef.current.play().catch(() => {});
      } else {
        pipCamVideoRef.current.srcObject = null;
      }
    }
  }, [cameraMode, cameraStream, stageMode, pipVisible, layoutMode]);

  const spotlightStudent =
    students.find((s) => s.id === spotlightStudentId) || null;

  const handleToggleScreenShare = async () => {
    if (screenStream) {
      onStopScreenShare();
      setStageMode('daw-demo');
    } else {
      const ok = await onStartScreenShare();
      if (ok) {
        setLayoutMode('stage');
        setStageMode('screen-share');
        setSpotlightStudentId(null);
      }
    }
  };

  const handleGiveStereoStage = (studentId: string) => {
    if (spotlightStudentId === studentId) {
      setSpotlightStudentId(null);
      setStageMode(screenStream ? 'screen-share' : 'daw-demo');
    } else {
      setSpotlightStudentId(studentId);
      setStageMode('student-spotlight');
      setLayoutMode('stage');
      // Lower raised hand once given stage
      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentId ? { ...s, handRaised: false, isMuted: false } : s
        )
      );
    }
  };

  const handleSelectHudCategory = (cat: HudCategory) => {
    setHudCategory(cat);
    if (cat === 'photo' && !screenStream && !spotlightStudentId) {
      setStageMode('photo-demo');
    } else if (
      (cat === 'music' || cat === 'mix') &&
      !screenStream &&
      !spotlightStudentId
    ) {
      setStageMode('daw-demo');
    }
  };

  const handleSendMessage = (text: string, material?: ChatMaterial) => {
    const now = new Date().toLocaleTimeString('es-CL', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderName:
        role === 'host' ? COURSE_META.teacherName : 'Estudiante (Tú)',
      senderRole: role,
      timestamp: now,
      text,
      material,
      pinned: Boolean(material),
    };
    setMessages((prev) => [...prev, newMsg]);
  };

  const handleSaveWhiteboardToSga = (
    dataUrl: string,
    fileName: string,
    sizeKb: number
  ) => {
    handleSendMessage(
      'Pizarra Interactiva de Estudio guardada automáticamente como material descargable de la Clase 08.',
      {
        fileName,
        fileType: 'png',
        sizeLabel: `${sizeKb} KB · PNG HD`,
        description:
          'Captura de pizarra interactiva · Adjunta en Material SGA para los alumnos',
        dataUrl,
      }
    );
  };

  const handleToggleWhiteboard = () => {
    setLayoutMode('stage');
    if (stageMode === 'whiteboard') {
      setStageMode(screenStream ? 'screen-share' : 'daw-demo');
    } else {
      setSpotlightStudentId(null);
      setStageMode('whiteboard');
    }
  };

  const handleExportAttendanceCsv = () => {
    const header = 'Nombre,RUT,Especialidad,Hora Ingreso,Permanencia %,Estado SGA';
    const rows = students.map(
      (s) =>
        `"${s.name}","${s.rut}","${s.specialty}","${s.entryTime}",${s.permanencePct}%,"${s.status}"`
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Asistencia_SGA_${COURSE_META.sgaBookCode}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const cycleCamera = () => {
    if (cameraMode === 'live') {
      onChangeCameraMode('off');
    } else if (cameraMode === 'simulated') {
      onChangeCameraMode('off');
    } else {
      onChangeCameraMode('simulated');
    }
  };

  return (
    <div className="h-screen w-screen bg-[#0b0c0e] text-[#f4f4f5] flex flex-col overflow-hidden">
      {/* TOP BAR (54px) */}
      <StudioTopBar
        theme={theme}
        role={role}
        recordingSeconds={recordingSeconds}
        acousticProfile={acousticProfile}
        meter={meter}
        connectedStudentsCount={students.length}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onOpenMixer={() => setMixerOpen(true)}
        onOpenSettings={onOpenSettings}
      />

      {/* MAIN STUDIO WORKSPACE */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT + CENTER: SMART STAGE + STUDENT STRIP + BOTTOM DOCK */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* STAGE + STUDENT AREA */}
          <div className="flex-1 min-h-0 flex flex-col p-3 sm:p-4 gap-3 overflow-y-auto">
            {layoutMode === 'stage' ? (
              <>
                {/* SMART CENTRAL STAGE */}
                <div className="relative flex-1 min-h-[300px] rounded-xl bg-[#111215] border border-[#27272a] overflow-hidden flex flex-col">
                  {/* Stage Source Selector Overlay Bar (Top-Left) */}
                  <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
                    {stageMode === 'student-spotlight' && spotlightStudent ? (
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/80 backdrop-blur-md border border-[#10b981]/50 text-xs">
                        <Music2 className="w-3.5 h-3.5 text-[#10b981]" />
                        <span className="font-semibold text-[#f4f4f5]">
                          Escenario Estéreo: {spotlightStudent.name}
                        </span>
                        <span className="font-mono-tech text-[10px] text-[#34d399]">
                          256 kbps
                        </span>
                        {role === 'host' && (
                          <button
                            type="button"
                            onClick={() => handleGiveStereoStage(spotlightStudent.id)}
                            className="ml-1 px-2 py-0.5 rounded bg-[#27272a] hover:bg-[#3f3f46] text-[11px] text-white transition-colors cursor-pointer"
                          >
                            Volver a DAW
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-black/75 backdrop-blur-md border border-white/10">
                        <button
                          type="button"
                          onClick={() => setStageMode('daw-demo')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                            stageMode === 'daw-demo'
                              ? 'bg-[#27272a] text-white'
                              : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          DAW · Pro Tools / Ableton
                        </button>
                        <button
                          type="button"
                          onClick={() => setStageMode('photo-demo')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                            stageMode === 'photo-demo'
                              ? 'bg-[#27272a] text-white'
                              : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          Estudio Fotografía
                        </button>
                        <button
                          type="button"
                          onClick={() => setStageMode('host-camera')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                            stageMode === 'host-camera'
                              ? 'bg-[#27272a] text-white'
                              : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          Cámara Docente
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSpotlightStudentId(null);
                            setStageMode('whiteboard');
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                            stageMode === 'whiteboard'
                              ? 'text-white'
                              : 'text-[#d4d4d8] hover:text-white'
                          }`}
                          style={
                            stageMode === 'whiteboard'
                              ? { backgroundColor: 'var(--brand-primary)' }
                              : undefined
                          }
                        >
                          <PenTool className="w-3 h-3" />
                          <span>Pizarra</span>
                        </button>
                        {screenStream && (
                          <button
                            type="button"
                            onClick={() => setStageMode('screen-share')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                              stageMode === 'screen-share'
                                ? 'text-white'
                                : 'text-[#34d399]'
                            }`}
                            style={
                              stageMode === 'screen-share'
                                ? { backgroundColor: 'var(--brand-primary)' }
                                : undefined
                            }
                          >
                            Pantalla Real En Vivo
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* MAIN STAGE VIEWPORT CONTENT */}
                  <div className="relative flex-1 w-full h-full bg-[#0b0c0e] flex items-center justify-center overflow-hidden">
                    {/* 1) REAL SCREEN SHARE */}
                    {stageMode === 'screen-share' && screenStream && (
                      <video
                        ref={mainScreenVideoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-contain bg-black"
                      />
                    )}

                    {/* 2) DAW SESSION DEMO */}
                    {stageMode === 'daw-demo' && (
                      <img
                        src={STUDIO_ASSETS.dawSessionDemo}
                        alt="Sesión de Producción Musical en DAW"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}

                    {/* 3) PHOTOGRAPHY STUDIO DEMO */}
                    {stageMode === 'photo-demo' && (
                      <img
                        src={STUDIO_ASSETS.photoStudioDemo}
                        alt="Sesión de Iluminación y Fotografía en Estudio"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}

                    {/* 3B) INTERACTIVE STUDIO WHITEBOARD */}
                    {stageMode === 'whiteboard' && (
                      <StudioWhiteboard
                        role={role}
                        elements={wbElements}
                        onChangeElements={setWbElements}
                        template={wbTemplate}
                        onChangeTemplate={setWbTemplate}
                        collaborativeEnabled={wbCollaborative}
                        onToggleCollaborative={() =>
                          setWbCollaborative((prev) => !prev)
                        }
                        onSaveToSga={handleSaveWhiteboardToSga}
                      />
                    )}

                    {/* 4) HOST CAMERA FULL STAGE */}
                    {stageMode === 'host-camera' && (
                      <>
                        {cameraMode === 'live' && cameraStream ? (
                          <video
                            ref={mainCamVideoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover scale-x-[-1]"
                          />
                        ) : cameraMode === 'simulated' ? (
                          <img
                            src={STUDIO_ASSETS.hostCamSimulated}
                            alt="Cámara principal del docente en estudio"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-center p-6">
                            <div
                              className="w-24 h-24 rounded-full flex items-center justify-center font-display font-bold text-3xl mb-3"
                              style={{
                                backgroundColor: 'var(--brand-avatar-bg)',
                                color: 'var(--brand-avatar-fg)',
                              }}
                            >
                              FR
                            </div>
                            <p className="font-display font-semibold text-base text-[#f4f4f5]">
                              {COURSE_META.teacherName}
                            </p>
                            <p className="text-xs text-[#a1a1aa] mt-1">
                              Cámara apagada · Audio Estéreo 256 kbps activo
                            </p>
                          </div>
                        )}
                      </>
                    )}

                    {/* 5) STUDENT STEREO PERFORMANCE SPOTLIGHT */}
                    {stageMode === 'student-spotlight' && spotlightStudent && (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-b from-[#111215] via-[#0b0c0e] to-[#111215] relative">
                        <div
                          className="w-28 h-28 rounded-full flex items-center justify-center font-display font-bold text-4xl shadow-2xl border-2 transition-transform"
                          style={{
                            backgroundColor: 'var(--brand-avatar-bg)',
                            color: 'var(--brand-avatar-fg)',
                            borderColor: 'var(--brand-primary)',
                            transform: `scale(${1 + spotlightStudent.audioLevel * 0.06})`,
                          }}
                        >
                          {spotlightStudent.initials}
                        </div>

                        <h3 className="font-display font-bold text-xl text-[#f4f4f5] mt-4">
                          {spotlightStudent.name}
                        </h3>
                        <p className="text-xs text-[#a1a1aa] mt-1">
                          {spotlightStudent.specialty} · {spotlightStudent.instrumentTag}
                        </p>

                        {/* Live stereo instrument bars */}
                        <div className="mt-6 flex items-end justify-center gap-1.5 h-16 w-full max-w-md px-4">
                          {Array.from({ length: 24 }).map((_, i) => {
                            const wave =
                              Math.abs(Math.sin(i * 0.55 + recordingSeconds)) *
                                0.55 +
                              spotlightStudent.audioLevel * 0.45;
                            const heightPct = Math.max(12, Math.min(100, Math.round(wave * 100)));
                            return (
                              <span
                                key={i}
                                className="flex-1 rounded-t-sm transition-all duration-200"
                                style={{
                                  height: `${heightPct}%`,
                                  backgroundColor:
                                    heightPct > 84
                                      ? '#ef4444'
                                      : heightPct > 64
                                        ? '#f59e0b'
                                        : '#10b981',
                                }}
                              />
                            );
                          })}
                        </div>
                        <div className="mt-2 font-mono-tech text-[11px] text-[#34d399]">
                          SEÑAL ESTÉREO EN VIVO · OPUS 256 KBPS · SIN SUPRESIÓN DE RUIDO
                        </div>
                      </div>
                    )}

                    {/* FLOATING PICTURE-IN-PICTURE TEACHER CAMERA */}
                    {stageMode !== 'host-camera' &&
                      stageMode !== 'whiteboard' &&
                      pipVisible && (
                        <div className="absolute top-3 right-3 z-20 w-44 sm:w-52 aspect-video rounded-lg overflow-hidden bg-[#111215] border border-[#3f3f46] shadow-2xl group">
                          {cameraMode === 'live' && cameraStream ? (
                            <video
                              ref={pipCamVideoRef}
                              autoPlay
                              playsInline
                              muted
                              className="w-full h-full object-cover scale-x-[-1]"
                            />
                          ) : cameraMode === 'simulated' ? (
                            <img
                              src={STUDIO_ASSETS.hostCamSimulated}
                              alt="Cámara flotante del docente"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-[#16181d]">
                              <div
                                className="w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm"
                                style={{
                                  backgroundColor: 'var(--brand-avatar-bg)',
                                  color: 'var(--brand-avatar-fg)',
                                }}
                              >
                                FR
                              </div>
                            </div>
                          )}

                          <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-gradient-to-t from-black/85 to-transparent flex items-center justify-between gap-1">
                            <span className="text-[10px] font-medium text-white truncate">
                              {COURSE_META.teacherName}
                            </span>
                            <span className="font-mono-tech text-[9px] text-[#34d399] shrink-0">
                              HOST
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setPipVisible(false)}
                            className="absolute top-1.5 right-1.5 p-1 rounded bg-black/65 text-[#d4d4d8] hover:text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Minimizar cámara docente"
                            aria-label="Minimizar cámara flotante"
                          >
                            <EyeOff className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                    {stageMode !== 'host-camera' &&
                      stageMode !== 'whiteboard' &&
                      !pipVisible && (
                        <button
                          type="button"
                          onClick={() => setPipVisible(true)}
                          className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/75 border border-[#27272a] text-[11px] text-[#d4d4d8] hover:text-white cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Mostrar Cámara Docente</span>
                        </button>
                      )}

                    {/* EXCLUSIVE ARTS SCHOOL PEDAGOGICAL HUD (Bottom overlay, non-obstructive) */}
                    <div className="absolute inset-x-0 bottom-3 z-20 px-3 pointer-events-none">
                      <PedagogicalHUD
                        visible={hudVisible}
                        role={role}
                        category={hudCategory}
                        items={hudItems}
                        onSelectCategory={handleSelectHudCategory}
                        onUpdateItems={setHudItems}
                        onClose={() => setHudVisible(false)}
                      />
                    </div>
                  </div>
                </div>

                {screenError && (
                  <div className="px-3.5 py-2 rounded-lg bg-[#16181d] border border-[#27272a] text-xs text-[#fbbf24]">
                    {screenError}
                  </div>
                )}

                {/* ADAPTIVE STRIP OF 6 CONNECTED CHILEAN STUDENTS */}
                <div className="shrink-0">
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
                    {students.map((student) => {
                      const isSpotlight = spotlightStudentId === student.id;
                      const isSpeaking = !student.isMuted && student.audioLevel > 0.25;

                      return (
                        <div
                          key={student.id}
                          className={`rounded-xl bg-[#111215] border p-2.5 flex flex-col justify-between gap-2 transition-colors ${
                            isSpotlight
                              ? 'bg-[#16181d]'
                              : isSpeaking
                                ? 'border-[#10b981]/50'
                                : 'border-[#27272a] hover:border-[#3f3f46]'
                          }`}
                          style={
                            isSpotlight
                              ? {
                                  borderColor: 'var(--brand-primary)',
                                  backgroundColor: 'var(--brand-tint)',
                                }
                              : undefined
                          }
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className="w-9 h-9 rounded-full flex items-center justify-center font-display font-bold text-xs shrink-0"
                                style={{
                                  backgroundColor: 'var(--brand-avatar-bg)',
                                  color: 'var(--brand-avatar-fg)',
                                }}
                              >
                                {student.initials}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#f4f4f5] truncate">
                                  {student.name}
                                </div>
                                <div className="text-[10px] text-[#a1a1aa] truncate">
                                  {student.instrumentTag}
                                </div>
                              </div>
                            </div>

                            {student.handRaised && (
                              <span
                                className="p-1 rounded-md bg-[#f59e0b]/15 border border-[#f59e0b]/40 text-[#fbbf24] shrink-0"
                                title="Mano levantada"
                              >
                                <Hand className="w-3 h-3" />
                              </span>
                            )}
                          </div>

                          {/* Audio indicator + Give Stereo Stage Button */}
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#27272a]/70">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {student.isMuted ? (
                                <MicOff className="w-3 h-3 text-[#71717a] shrink-0" />
                              ) : (
                                <Volume2 className="w-3 h-3 text-[#10b981] shrink-0" />
                              )}
                              <div className="w-10 h-1.5 rounded-full bg-[#16181d] overflow-hidden">
                                <div
                                  className="h-full bg-[#10b981] transition-all duration-200"
                                  style={{
                                    width: `${Math.round(student.audioLevel * 100)}%`,
                                  }}
                                />
                              </div>
                            </div>

                            {role === 'host' ? (
                              <button
                                type="button"
                                onClick={() => handleGiveStereoStage(student.id)}
                                className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                  isSpotlight
                                    ? 'bg-[#ef4444]/15 text-[#fca5a5] border border-[#ef4444]/35'
                                    : 'bg-[#16181d] text-[#e4e4e7] border border-[#27272a] hover:border-[#52525b]'
                                }`}
                                title="Otorgar audio estéreo prioritario en el escenario central"
                              >
                                {isSpotlight ? 'En Escenario' : 'Dar Escenario Estéreo'}
                              </button>
                            ) : (
                              <span className="font-mono-tech text-[10px] text-[#71717a]">
                                {isSpotlight ? 'EN VIVO' : 'Conectado'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              /* EXPANDED GALLERY GRID VIEW */
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 auto-rows-fr">
                {/* Host Tile */}
                <div className="relative rounded-xl overflow-hidden bg-[#111215] border border-[#27272a] min-h-[180px]">
                  <img
                    src={STUDIO_ASSETS.hostCamSimulated}
                    alt={COURSE_META.teacherName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 to-transparent flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      {COURSE_META.teacherName} (Docente)
                    </span>
                    <span className="font-mono-tech text-[10px] text-[#34d399]">
                      STEREO 256k
                    </span>
                  </div>
                </div>

                {/* 6 Students Grid Tiles */}
                {students.map((student) => {
                  const isSpotlight = spotlightStudentId === student.id;
                  return (
                    <div
                      key={student.id}
                      className="rounded-xl bg-[#111215] border border-[#27272a] p-4 flex flex-col items-center justify-center relative min-h-[180px]"
                    >
                      {student.handRaised && (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#f59e0b]/15 border border-[#f59e0b]/35 text-[10px] text-[#fbbf24]">
                          <Hand className="w-3 h-3" />
                          <span>Mano</span>
                        </span>
                      )}
                      <div
                        className="w-16 h-16 rounded-full flex items-center justify-center font-display font-bold text-xl mb-2.5"
                        style={{
                          backgroundColor: 'var(--brand-avatar-bg)',
                          color: 'var(--brand-avatar-fg)',
                        }}
                      >
                        {student.initials}
                      </div>
                      <div className="font-display font-semibold text-sm text-[#f4f4f5]">
                        {student.name}
                      </div>
                      <div className="text-xs text-[#a1a1aa] mt-0.5">
                        {student.instrumentTag}
                      </div>
                      {role === 'host' && (
                        <button
                          type="button"
                          onClick={() => handleGiveStereoStage(student.id)}
                          className="mt-3 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#16181d] border border-[#27272a] text-[#f4f4f5] hover:border-[#52525b] transition-colors cursor-pointer"
                        >
                          {isSpotlight
                            ? 'Quitar de Escenario'
                            : 'Dar Escenario Estéreo'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* BOTTOM STUDIO CONTROL DOCK */}
          <footer className="h-[64px] px-3 sm:px-5 bg-[#111215] border-t border-[#27272a] flex items-center justify-between gap-2 shrink-0">
            {/* Left Dock Controls: Mic, Camera, Acoustic Profile */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!isMicLive) {
                    onActivateRealMic();
                  } else {
                    onToggleMic();
                  }
                }}
                className={`inline-flex items-center gap-2 h-10 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isMicLive && micEnabled
                    ? 'bg-[#16181d] border-[#27272a] text-[#f4f4f5] hover:border-[#3f3f46]'
                    : !isMicLive
                      ? 'bg-[#16181d] border-[#27272a] text-[#d4d4d8] hover:text-white'
                      : 'bg-[#ef4444]/15 border-[#ef4444]/40 text-[#fca5a5]'
                }`}
                title="Silenciar o activar micrófono"
              >
                {micEnabled ? (
                  <Mic className="w-4 h-4 text-[#10b981]" />
                ) : (
                  <MicOff className="w-4 h-4 text-[#ef4444]" />
                )}
                <span className="hidden sm:inline">
                  {!isMicLive ? 'Conectar Mic' : micEnabled ? 'Micrófono' : 'Silenciado'}
                </span>
              </button>

              <button
                type="button"
                onClick={cycleCamera}
                className={`inline-flex items-center gap-2 h-10 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  cameraMode !== 'off'
                    ? 'bg-[#16181d] border-[#27272a] text-[#f4f4f5] hover:border-[#3f3f46]'
                    : 'bg-[#ef4444]/15 border-[#ef4444]/40 text-[#fca5a5]'
                }`}
                title="Alternar cámara"
              >
                {cameraMode !== 'off' ? (
                  <Camera className="w-4 h-4 text-[#10b981]" />
                ) : (
                  <CameraOff className="w-4 h-4 text-[#ef4444]" />
                )}
                <span className="hidden sm:inline">
                  {cameraMode === 'live'
                    ? 'Cámara HD'
                    : cameraMode === 'simulated'
                      ? 'Cámara Estudio'
                      : 'Cámara Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onChangeAcousticProfile(
                    acousticProfile === 'studio-stereo'
                      ? 'voice-lecture'
                      : 'studio-stereo'
                  )
                }
                className="hidden md:inline-flex items-center gap-1.5 h-10 px-3 rounded-lg bg-[#16181d] border border-[#27272a] text-xs font-medium text-[#d4d4d8] hover:text-white hover:border-[#3f3f46] transition-colors whitespace-nowrap cursor-pointer"
                title="Cambiar perfil acústico WebRTC"
              >
                {acousticProfile === 'studio-stereo' ? (
                  <Music2 className="w-4 h-4 text-[#10b981]" />
                ) : (
                  <Headphones className="w-4 h-4 text-[#a1a1aa]" />
                )}
                <span>
                  {acousticProfile === 'studio-stereo'
                    ? 'Estudio 256k'
                    : 'Modo Voz'}
                </span>
              </button>
            </div>

            {/* Center Dock Controls: Screen Share, Pedagogical HUD, Mixer, Layout */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleScreenShare}
                className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  screenStream
                    ? 'text-white'
                    : 'bg-[#16181d] border-[#27272a] text-[#f4f4f5] hover:border-[#3f3f46]'
                }`}
                style={
                  screenStream
                    ? {
                        backgroundColor: 'var(--brand-primary)',
                        borderColor: 'var(--brand-primary)',
                      }
                    : undefined
                }
                title="Compartir pantalla real (DAW Ableton, Pro Tools, Lightroom)"
              >
                {screenStream ? (
                  <MonitorOff className="w-4 h-4" />
                ) : (
                  <MonitorPlay
                    className="w-4 h-4"
                    style={{ color: 'var(--brand-primary)' }}
                  />
                )}
                <span className="hidden sm:inline">
                  {screenStream ? 'Detener Pantalla' : 'Compartir Pantalla'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleWhiteboard}
                className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  stageMode === 'whiteboard' && layoutMode === 'stage'
                    ? 'text-white'
                    : 'bg-[#16181d] border-[#27272a] text-[#f4f4f5] hover:border-[#3f3f46]'
                }`}
                style={
                  stageMode === 'whiteboard' && layoutMode === 'stage'
                    ? {
                        backgroundColor: 'var(--brand-primary)',
                        borderColor: 'var(--brand-primary)',
                      }
                    : undefined
                }
                title="Abrir Pizarra Interactiva de Estudio"
              >
                <PenTool
                  className="w-4 h-4"
                  style={
                    stageMode === 'whiteboard' && layoutMode === 'stage'
                      ? undefined
                      : { color: 'var(--brand-primary)' }
                  }
                />
                <span className="hidden sm:inline">Pizarra</span>
              </button>

              {role === 'host' ? (
                <button
                  type="button"
                  onClick={() => setHudVisible((v) => !v)}
                  className={`inline-flex items-center gap-2 h-10 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    hudVisible
                      ? 'text-white'
                      : 'bg-[#16181d] border-[#27272a] text-[#d4d4d8] hover:text-white'
                  }`}
                  style={
                    hudVisible
                      ? {
                          backgroundColor: 'var(--brand-tint)',
                          borderColor: 'var(--brand-border)',
                          color: 'var(--brand-soft)',
                        }
                      : undefined
                  }
                  title="Mostrar u ocultar Cinta Pedagógica en Pantalla (HUD)"
                >
                  <Sparkles className="w-4 h-4" />
                  <span className="hidden lg:inline">Cinta HUD</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelfHandRaised((v) => !v)}
                  className={`inline-flex items-center gap-2 h-10 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    selfHandRaised
                      ? 'bg-[#f59e0b]/18 border-[#f59e0b]/45 text-[#fcd34d]'
                      : 'bg-[#16181d] border-[#27272a] text-[#d4d4d8] hover:text-white'
                  }`}
                >
                  <Hand className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {selfHandRaised ? 'Mano Levantada' : 'Levantar Mano'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMixerOpen(true)}
                className="inline-flex items-center gap-2 h-10 px-3 rounded-lg bg-[#16181d] border border-[#27272a] text-xs font-medium text-[#d4d4d8] hover:text-white hover:border-[#3f3f46] transition-colors whitespace-nowrap cursor-pointer"
                title="Abrir Consola de Audio Dual"
              >
                <Sliders className="w-4 h-4" />
                <span className="hidden xl:inline">Cabina Dual</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setLayoutMode((m) => (m === 'stage' ? 'grid' : 'stage'))
                }
                className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-lg bg-[#16181d] border border-[#27272a] text-xs font-medium text-[#d4d4d8] hover:text-white hover:border-[#3f3f46] transition-colors whitespace-nowrap cursor-pointer"
                title="Alternar vista Escenario / Grilla"
              >
                {layoutMode === 'stage' ? (
                  <LayoutGrid className="w-4 h-4" />
                ) : (
                  <Tv className="w-4 h-4" />
                )}
                <span className="hidden xl:inline">
                  {layoutMode === 'stage' ? 'Grilla' : 'Escenario'}
                </span>
              </button>
            </div>

            {/* Right Dock Action: End Class (Host -> BunnyCDN Flow) or Leave (Student) */}
            <div className="flex items-center gap-2">
              {role === 'host' ? (
                <button
                  type="button"
                  onClick={() => setEndClassOpen(true)}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Finalizar Clase</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onLeaveToLobby}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#16181d] border border-[#27272a] hover:border-[#ef4444]/60 hover:text-[#fca5a5] text-xs font-semibold text-[#f4f4f5] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Salir de Sala</span>
                </button>
              )}
            </div>
          </footer>
        </div>

        {/* COLLAPSIBLE RIGHT SIDEBAR (3 SGA TABS) */}
        <SgaSidebar
          isOpen={sidebarOpen}
          role={role}
          students={students}
          messages={messages}
          recordingSeconds={recordingSeconds}
          onSendMessage={handleSendMessage}
          onExportAttendanceCsv={handleExportAttendanceCsv}
        />
      </div>

      {/* DUAL AUDIO MIXER MODAL ("CABINA DE SONIDO") */}
      <DualAudioMixerModal
        isOpen={mixerOpen}
        onClose={() => setMixerOpen(false)}
        mixer={mixer}
        onUpdateMixer={onUpdateMixer}
        meter={meter}
        audioInputs={audioInputs}
        isMicLive={isMicLive}
        onActivateRealMic={onActivateRealMic}
        testSignalActive={testSignalActive}
        onToggleTestSignal={onToggleTestSignal}
      />

      {/* END CLASS -> BUNNYCDN + VPS AUTODESTRUCTION WORKFLOW */}
      <EndClassModal
        isOpen={endClassOpen}
        onClose={() => setEndClassOpen(false)}
        onReturnToLobby={() => {
          setEndClassOpen(false);
          onLeaveToLobby();
        }}
        recordingSeconds={recordingSeconds}
        students={students}
        onExportAttendanceCsv={handleExportAttendanceCsv}
      />

    </div>
  );
}
