import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  FileCheck2,
  HardDrive,
  Loader2,
  LogOut,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { StudentParticipant } from '../types/studio';
import { COURSE_META } from '../data/studioData';

interface EndClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReturnToLobby: () => void;
  recordingSeconds: number;
  students: StudentParticipant[];
  onExportAttendanceCsv: () => void;
}

const CLOSING_STEPS = [
  {
    id: 1,
    title:
      'Empaquetando grabación MP4 con pista de audio Estéreo AAC 256 kbps...',
    detail: 'Muxing H.264 1080p + AAC-LC 48 kHz Estéreo sin pérdida de fase',
    targetProgress: 26,
  },
  {
    id: 2,
    title: 'Subiendo directo a Bunny Stream CDN (API SGA -> ReservaAula)...',
    detail: 'Transferencia cifrada TLS 1.3 · Nodo Santiago SCL-01 (412 Mbps)',
    targetProgress: 64,
  },
  {
    id: 3,
    title:
      'Publicando reproductor automáticamente en el Portal Estudiantil y marcando salida docente en Calendario de Aulas...',
    detail: 'Webhook SGA confirmado · Registro de asistencia oficial sellado',
    targetProgress: 88,
  },
  {
    id: 4,
    title:
      'Eliminando archivo temporal del VPS (0 MB ocupados en disco local)...',
    detail: 'Checksum SHA-256 validado en CDN · Limpieza de disco completada',
    targetProgress: 100,
  },
];

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function EndClassModal({
  isOpen,
  onClose,
  onReturnToLobby,
  recordingSeconds,
  students,
  onExportAttendanceCsv,
}: EndClassModalProps) {
  const [phase, setPhase] = useState<'confirm' | 'processing' | 'done'>('confirm');
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setPhase('confirm');
      setActiveStepIndex(0);
      setProgress(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (phase !== 'processing') return;

    let currentStep = 0;
    let currentProgress = 4;
    setActiveStepIndex(0);
    setProgress(4);

    const timer = window.setInterval(() => {
      const target = CLOSING_STEPS[currentStep].targetProgress;
      const increment = currentStep === 1 ? 3 : 4;
      currentProgress = Math.min(target, currentProgress + increment);
      setProgress(currentProgress);

      if (currentProgress >= target) {
        if (currentStep < CLOSING_STEPS.length - 1) {
          currentStep += 1;
          setActiveStepIndex(currentStep);
        } else {
          window.clearInterval(timer);
          window.setTimeout(() => {
            setPhase('done');
          }, 420);
        }
      }
    }, 170);

    return () => window.clearInterval(timer);
  }, [phase]);

  if (!isOpen) return null;

  const avgPermanence = Math.round(
    students.reduce((acc, s) => acc + s.permanencePct, 0) / students.length
  );
  const estimatedMb = Math.max(124, Math.round((recordingSeconds / 60) * 14.8));
  const nowStr = new Date().toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cierre de Cátedra y Publicación BunnyCDN"
    >
      <div className="w-full max-w-xl rounded-xl bg-[#111215] border border-[#27272a] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#16181d] border-b border-[#27272a] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{
                backgroundColor:
                  phase === 'done'
                    ? 'rgba(16, 185, 129, 0.16)'
                    : 'var(--brand-tint-strong)',
              }}
            >
              {phase === 'done' ? (
                <ShieldCheck className="w-4 h-4 text-[#10b981]" />
              ) : (
                <CloudUpload
                  className="w-4 h-4"
                  style={{ color: 'var(--brand-primary)' }}
                />
              )}
            </div>
            <div>
              <h2 className="font-display font-bold text-[15px] text-[#f4f4f5]">
                {phase === 'confirm' && 'Finalizar Cátedra y Publicar Grabación'}
                {phase === 'processing' && 'Procesando Cierre Automático · BunnyCDN'}
                {phase === 'done' && 'Cátedra Cerrada y Firmada en Libro Oficial'}
              </h2>
              <p className="text-xs text-[#a1a1aa]">{COURSE_META.courseName}</p>
            </div>
          </div>

          {phase === 'confirm' && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#a1a1aa] hover:text-white hover:bg-[#27272a] transition-colors cursor-pointer"
              aria-label="Cancelar cierre"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* PHASE 1: CONFIRMATION */}
        {phase === 'confirm' && (
          <div className="p-5 space-y-5">
            <p className="text-sm text-[#d4d4d8] leading-relaxed">
              Al finalizar la clase, la grabación estéreo de{' '}
              <span className="font-mono-tech font-semibold text-[#f4f4f5]">
                {formatDuration(recordingSeconds)}
              </span>{' '}
              ({estimatedMb} MB aprox.) se transferirá automáticamente a{' '}
              <strong className="text-[#f4f4f5]">Bunny Stream CDN</strong>, se publicará en
              el Portal Estudiantil y el temporal del VPS será eliminado.
            </p>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-[#0b0c0e] border border-[#27272a] p-3">
                <div className="text-[11px] text-[#a1a1aa]">Asistencia SGA</div>
                <div className="font-mono-tech text-base font-bold text-[#10b981] mt-1">
                  {students.length}/{students.length} alumnos
                </div>
              </div>
              <div className="rounded-lg bg-[#0b0c0e] border border-[#27272a] p-3">
                <div className="text-[11px] text-[#a1a1aa]">Audio Grabado</div>
                <div className="font-mono-tech text-sm font-bold text-[#f4f4f5] mt-1">
                  AAC 256 kbps
                </div>
              </div>
              <div className="rounded-lg bg-[#0b0c0e] border border-[#27272a] p-3">
                <div className="text-[11px] text-[#a1a1aa]">Disco Local Post-Cierre</div>
                <div className="font-mono-tech text-base font-bold text-[#f4f4f5] mt-1">
                  0 MB
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#27272a]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-[#16181d] border border-[#27272a] text-[#d4d4d8] hover:text-white transition-colors cursor-pointer"
              >
                Volver a la Sala
              </button>
              <button
                type="button"
                onClick={() => setPhase('processing')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#ef4444] hover:bg-[#dc2626] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Finalizar Clase y Subir a BunnyCDN</span>
              </button>
            </div>
          </div>
        )}

        {/* PHASE 2: ANIMATED 4-STEP PIPELINE */}
        {phase === 'processing' && (
          <div className="p-5 space-y-5">
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#a1a1aa]">
                  Pipeline automático SGA ↔ Bunny Stream
                </span>
                <span className="font-mono-tech font-bold text-[#f4f4f5]">
                  {progress}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#0b0c0e] border border-[#27272a] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${progress}%`,
                    background:
                      'linear-gradient(90deg, var(--brand-primary), #10b981)',
                  }}
                />
              </div>
            </div>

            {/* 4 Steps List */}
            <div className="space-y-2.5">
              {CLOSING_STEPS.map((step, idx) => {
                const isDone = idx < activeStepIndex || progress === 100;
                const isActive = idx === activeStepIndex && progress < 100;

                return (
                  <div
                    key={step.id}
                    className={`p-3 rounded-lg border flex items-start gap-3 transition-colors ${
                      isActive
                        ? 'bg-[#16181d] border-[#3f3f46]'
                        : isDone
                          ? 'bg-[#0b0c0e] border-[#10b981]/30'
                          : 'bg-[#0b0c0e]/60 border-[#27272a]/70 opacity-55'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-[#10b981]" />
                      ) : isActive ? (
                        <Loader2
                          className="w-4 h-4 animate-spin"
                          style={{ color: 'var(--brand-primary)' }}
                        />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-[#3f3f46] block" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#f4f4f5] leading-snug">
                        {step.title}
                      </div>
                      <div className="font-mono-tech text-[10px] text-[#a1a1aa] mt-1">
                        {step.detail}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PHASE 3: FINAL SUCCESS & OFFICIAL DIGITAL SIGNATURE */}
        {phase === 'done' && (
          <div className="p-5 space-y-5">
            <div className="rounded-xl bg-[#10b981]/10 border border-[#10b981]/30 p-4 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-[#10b981] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display font-semibold text-sm text-[#f4f4f5]">
                  Grabación publicada y disco temporal purgado con éxito
                </h3>
                <p className="text-xs text-[#d4d4d8] mt-1 leading-relaxed">
                  El reproductor Estéreo 256 kbps ya está disponible en el Portal
                  Estudiantil y tu salida docente quedó registrada en el Calendario de Aulas.
                </p>
              </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-lg bg-[#0b0c0e] border border-[#27272a] p-3">
                <div className="text-[10px] text-[#a1a1aa]">Presentes SGA</div>
                <div className="font-mono-tech text-sm font-bold text-[#10b981] mt-0.5">
                  {students.length} / {students.length}
                </div>
              </div>
              <div className="rounded-lg bg-[#0b0c0e] border border-[#27272a] p-3">
                <div className="text-[10px] text-[#a1a1aa]">Permanencia</div>
                <div className="font-mono-tech text-sm font-bold text-[#f4f4f5] mt-0.5">
                  {avgPermanence}% prom.
                </div>
              </div>
              <div className="rounded-lg bg-[#0b0c0e] border border-[#27272a] p-3">
                <div className="text-[10px] text-[#a1a1aa]">Duración Final</div>
                <div className="font-mono-tech text-sm font-bold text-[#f4f4f5] mt-0.5">
                  {formatDuration(recordingSeconds)}
                </div>
              </div>
              <div className="rounded-lg bg-[#0b0c0e] border border-[#27272a] p-3">
                <div className="text-[10px] text-[#a1a1aa]">VPS Local</div>
                <div className="font-mono-tech text-sm font-bold text-[#10b981] mt-0.5 flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>0 MB</span>
                </div>
              </div>
            </div>

            {/* Official Digital Signature Card */}
            <div className="rounded-xl bg-[#0b0c0e] border border-[#27272a] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCheck2
                    className="w-4 h-4"
                    style={{ color: 'var(--brand-primary)' }}
                  />
                  <span className="font-display font-semibold text-xs text-[#f4f4f5]">
                    Firma Digital · Libro Oficial de Clases ({COURSE_META.nchCode})
                  </span>
                </div>
                <span className="font-mono-tech text-[10px] text-[#10b981]">
                  VALIDADO
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-4 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[#71717a]">Docente Firmante:</span>
                  <span className="text-[#f4f4f5] font-medium">
                    {COURSE_META.teacherName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71717a]">Folio SGA:</span>
                  <span className="font-mono-tech text-[#f4f4f5]">
                    {COURSE_META.sgaBookCode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71717a]">Hora de Cierre:</span>
                  <span className="font-mono-tech text-[#f4f4f5]">{nowStr} CLT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71717a]">Bunny Stream ID:</span>
                  <span className="font-mono-tech text-[#f4f4f5]">
                    bny-94f2-88c1
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#27272a] font-mono-tech text-[10px] text-[#71717a] truncate">
                SHA-256: 7f8a9c41b2e6d045f12a8e99c3b1047d66e5a2c0f8139b4e11d7c0a9
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={onExportAttendanceCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#16181d] border border-[#27272a] text-[#e4e4e7] hover:border-[#3f3f46] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Acta de Asistencia (CSV)</span>
              </button>

              <button
                type="button"
                onClick={onReturnToLobby}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Volver a la Pre-sala
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
