import { Check, Palette, Sliders, X } from 'lucide-react';
import { AcousticProfile, InstituteTheme } from '../types/studio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: InstituteTheme;
  onChangeTheme: (theme: InstituteTheme) => void;
  acousticProfile: AcousticProfile;
  onChangeAcousticProfile: (profile: AcousticProfile) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  theme,
  onChangeTheme,
  acousticProfile,
  onChangeAcousticProfile,
}: SettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configuración del Estudio"
    >
      <div className="w-full max-w-lg rounded-xl bg-[#111215] border border-[#27272a] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#27272a] bg-[#16181d]">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-4 h-4" style={{ color: 'var(--brand-primary)' }} />
            <h2 className="font-display font-semibold text-[15px] text-[#f4f4f5]">
              Configuración del Estudio y Multi-Instituto
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#a1a1aa] hover:text-white hover:bg-[#27272a] transition-colors"
            aria-label="Cerrar configuración"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Multi-Institute Theme Switcher */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#a1a1aa]" />
              <h3 className="text-sm font-medium text-[#f4f4f5]">
                Previsualización de Identidad Multi-Instituto
              </h3>
            </div>
            <p className="text-xs text-[#a1a1aa] leading-relaxed">
              Cambia en tiempo real los tokens institucionales de la sala manteniendo la
              arquitectura acústica oscura de estudio.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onChangeTheme('ida')}
                className={`text-left p-3.5 rounded-lg border transition-all ${
                  theme === 'ida'
                    ? 'bg-[#16181d] border-[#f97316]'
                    : 'bg-[#0b0c0e] border-[#27272a] hover:border-[#3f3f46]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#f97316]" />
                    <span className="font-display font-semibold text-sm text-[#f4f4f5]">
                      IDA · Naranjo
                    </span>
                  </div>
                  {theme === 'ida' && <Check className="w-4 h-4 text-[#f97316]" />}
                </div>
                <p className="font-mono-tech text-[11px] text-[#a1a1aa]">
                  #f97316 · Por defecto
                </p>
                <p className="text-[11px] text-[#71717a] mt-1">
                  Instituto de las Artes de Chile
                </p>
              </button>

              <button
                type="button"
                onClick={() => onChangeTheme('inc')}
                className={`text-left p-3.5 rounded-lg border transition-all ${
                  theme === 'inc'
                    ? 'bg-[#16181d] border-[#4f46e5]'
                    : 'bg-[#0b0c0e] border-[#27272a] hover:border-[#3f3f46]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#4f46e5]" />
                    <span className="font-display font-semibold text-sm text-[#f4f4f5]">
                      INC · Índigo
                    </span>
                  </div>
                  {theme === 'inc' && <Check className="w-4 h-4 text-[#6366f1]" />}
                </div>
                <p className="font-mono-tech text-[11px] text-[#a1a1aa]">
                  #4f46e5 · Vista previa
                </p>
                <p className="text-[11px] text-[#71717a] mt-1">
                  Instituto Nacional Creativo
                </p>
              </button>
            </div>
          </section>

          <div className="h-px bg-[#27272a]" />

          {/* Acoustic profile quick check */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-medium text-[#f4f4f5]">
              Perfil de Motor WebRTC / Opus Activo
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeAcousticProfile('studio-stereo')}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  acousticProfile === 'studio-stereo'
                    ? 'bg-[#16181d]'
                    : 'bg-[#0b0c0e] border-[#27272a] hover:border-[#3f3f46]'
                }`}
                style={
                  acousticProfile === 'studio-stereo'
                    ? { borderColor: 'var(--brand-primary)' }
                    : undefined
                }
              >
                <div className="text-xs font-semibold text-[#f4f4f5]">
                  Estudio Musical Estéreo
                </div>
                <div className="font-mono-tech text-[11px] text-[#10b981] mt-1">
                  Opus 256 kbps · 48 kHz
                </div>
                <div className="text-[11px] text-[#71717a] mt-0.5">
                  AEC/NS/AGC desactivados
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChangeAcousticProfile('voice-lecture')}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  acousticProfile === 'voice-lecture'
                    ? 'bg-[#16181d]'
                    : 'bg-[#0b0c0e] border-[#27272a] hover:border-[#3f3f46]'
                }`}
                style={
                  acousticProfile === 'voice-lecture'
                    ? { borderColor: 'var(--brand-primary)' }
                    : undefined
                }
              >
                <div className="text-xs font-semibold text-[#f4f4f5]">
                  Voz / Cátedra
                </div>
                <div className="font-mono-tech text-[11px] text-[#a1a1aa] mt-1">
                  Opus 96 kbps · Filtros ON
                </div>
                <div className="text-[11px] text-[#71717a] mt-0.5">
                  Cancelación de eco y ruido
                </div>
              </button>
            </div>
          </section>
        </div>

        <div className="px-5 py-3.5 border-t border-[#27272a] bg-[#16181d] flex items-center justify-between">
          <span className="text-[11px] text-[#71717a]">
            Norma de Calidad NCh 2728 · Con arte abrimos tus ojos
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
