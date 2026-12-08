import {
  PanelRightClose,
  PanelRightOpen,
  Settings,
  Sliders,
  Users,
} from 'lucide-react';
import {
  AcousticProfile,
  AudioMeterData,
  InstituteTheme,
  UserRole,
} from '../types/studio';
import { COURSE_META } from '../data/studioData';
import { BrandLogo } from './BrandLogo';
import { StereoVUMeter } from './StereoVUMeter';

interface StudioTopBarProps {
  theme: InstituteTheme;
  role: UserRole;
  recordingSeconds: number;
  acousticProfile: AcousticProfile;
  meter: AudioMeterData;
  connectedStudentsCount: number;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenMixer: () => void;
  onOpenSettings: () => void;
}

function formatClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function StudioTopBar({
  theme,
  role,
  recordingSeconds,
  acousticProfile,
  meter,
  connectedStudentsCount,
  sidebarOpen,
  onToggleSidebar,
  onOpenMixer,
  onOpenSettings,
}: StudioTopBarProps) {
  const isStereo = acousticProfile === 'studio-stereo';

  return (
    <header className="h-[54px] px-3.5 sm:px-4 bg-[#111215] border-b border-[#27272a] flex items-center justify-between gap-3 shrink-0 z-20">
      {/* Left Zone: Brand Logo + Course & Teacher */}
      <div className="flex items-center gap-3 min-w-0">
        <BrandLogo theme={theme} compact />
        <div className="hidden xl:block h-6 w-px bg-[#27272a] shrink-0" />
        <div className="hidden md:flex flex-col min-w-0 leading-tight">
          <span className="font-display font-semibold text-[13px] text-[#f4f4f5] truncate max-w-[300px] 2xl:max-w-[400px]">
            {COURSE_META.courseName}
          </span>
          <span className="text-[11px] text-[#a1a1aa] truncate">
            {COURSE_META.teacherName}
            {role === 'student' ? ' · Vista Estudiante' : ' · Cabina Docente'}
          </span>
        </div>
      </div>

      {/* Center Zone: Recording Pill (BunnyCDN) + Technical Stereo Badge */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#ef4444]/12 border border-[#ef4444]/35 text-[#fca5a5]"
          title="Grabación estéreo continua vinculada a Bunny Stream CDN"
        >
          <span className="w-2 h-2 rounded-full bg-[#ef4444] shrink-0 animate-pulse" />
          <span className="font-mono-tech text-[11px] font-semibold tracking-tight whitespace-nowrap">
            GRABANDO EN ESTÉREO · {formatClock(recordingSeconds)}
          </span>
        </div>

        <div
          className={`hidden lg:inline-flex items-center px-2.5 py-1 rounded-full border font-mono-tech text-[11px] font-medium whitespace-nowrap ${
            isStereo
              ? 'bg-[#10b981]/12 border-[#10b981]/35 text-[#34d399]'
              : 'bg-[#16181d] border-[#27272a] text-[#a1a1aa]'
          }`}
        >
          {isStereo
            ? 'STEREO 48kHz · 256 kbps · 18 ms'
            : 'VOZ 48kHz · 96 kbps · 21 ms'}
        </div>
      </div>

      {/* Right Zone: Compact Master L/R VU + Dual Mixer Button + Students + Controls */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden xl:block">
          <StereoVUMeter meter={meter} variant="compact" />
        </div>

        <button
          type="button"
          onClick={onOpenMixer}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--brand-tint)',
            borderColor: 'var(--brand-border)',
            color: 'var(--brand-soft)',
          }}
          title="Abrir Consola de Audio Dual (Micrófono Voz + Línea Estéreo DAW)"
        >
          <Sliders className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Cabina de Audio Dual</span>
        </button>

        <div
          className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#16181d] border border-[#27272a] text-xs text-[#d4d4d8] whitespace-nowrap shrink-0"
          title="Estudiantes conectados en sala"
        >
          <Users className="w-3.5 h-3.5 text-[#10b981]" />
          <span className="font-mono-tech font-medium">
            {connectedStudentsCount}
          </span>
          <span className="text-[#a1a1aa] hidden 2xl:inline">alumnos</span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="h-8 w-8 rounded-lg bg-[#16181d] border border-[#27272a] flex items-center justify-center text-[#a1a1aa] hover:text-white hover:border-[#3f3f46] transition-colors shrink-0 cursor-pointer"
          title="Configuración y selector Multi-Instituto (IDA / INC)"
          aria-label="Abrir configuración"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          className="h-8 w-8 rounded-lg bg-[#16181d] border border-[#27272a] flex items-center justify-center text-[#a1a1aa] hover:text-white hover:border-[#3f3f46] transition-colors shrink-0 cursor-pointer"
          title={sidebarOpen ? 'Ocultar panel lateral SGA' : 'Mostrar panel lateral SGA'}
          aria-label={sidebarOpen ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
        >
          {sidebarOpen ? (
            <PanelRightClose className="w-4 h-4" />
          ) : (
            <PanelRightOpen className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
}
