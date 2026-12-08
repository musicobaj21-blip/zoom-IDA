import {
  Headphones,
  Mic,
  MicOff,
  Music2,
  Radio,
  ShieldAlert,
  Sliders,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AudioMeterData, MixerState } from '../types/studio';
import { MediaDeviceOption } from '../hooks/useStudioMedia';
import { VIRTUAL_CH2_DEVICES } from '../data/studioData';
import { StereoVUMeter } from './StereoVUMeter';

interface DualAudioMixerModalProps {
  isOpen: boolean;
  onClose: () => void;
  mixer: MixerState;
  onUpdateMixer: (patch: Partial<MixerState>) => void;
  meter: AudioMeterData;
  audioInputs: MediaDeviceOption[];
  isMicLive: boolean;
  onActivateRealMic: () => void;
  testSignalActive: boolean;
  onToggleTestSignal: () => void;
}

function gainToDbLabel(gainPct: number): string {
  if (gainPct <= 0) return '-∞ dB';
  const db = 20 * Math.log10(gainPct / 100);
  return `${db >= 0 ? '+' : ''}${db.toFixed(1)} dB`;
}

export function DualAudioMixerModal({
  isOpen,
  onClose,
  mixer,
  onUpdateMixer,
  meter,
  audioInputs,
  isMicLive,
  onActivateRealMic,
  testSignalActive,
  onToggleTestSignal,
}: DualAudioMixerModalProps) {
  if (!isOpen) return null;

  const ch2Devices = [
    ...VIRTUAL_CH2_DEVICES,
    ...audioInputs.map((d) => ({
      deviceId: d.deviceId,
      label: `${d.label} (Hardware)`,
    })),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cabina de Sonido — Consola de Audio Dual"
    >
      <div className="w-full max-w-3xl rounded-xl bg-[#111215] border border-[#27272a] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#16181d] border-b border-[#27272a] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--brand-tint-strong)' }}
            >
              <Sliders
                className="w-4 h-4"
                style={{ color: 'var(--brand-primary)' }}
              />
            </div>
            <div>
              <h2 className="font-display font-bold text-[15px] text-[#f4f4f5]">
                Cabina de Sonido · Consola de Audio Dual
              </h2>
              <p className="text-xs text-[#a1a1aa]">
                Mezclador independiente para Micrófono de Voz + Línea Estéreo DAW / Instrumento
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#a1a1aa] hover:text-white hover:bg-[#27272a] transition-colors cursor-pointer"
            aria-label="Cerrar cabina de audio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Channel Console Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* CHANNEL 1: VOICE MICROPHONE */}
            <div className="rounded-xl bg-[#0b0c0e] border border-[#27272a] p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-[11px] font-bold px-2 py-0.5 rounded bg-[#16181d] border border-[#27272a] text-[#d4d4d8]">
                      CH 1
                    </span>
                    <div>
                      <h3 className="font-display font-semibold text-sm text-[#f4f4f5]">
                        Micrófono Voz
                      </h3>
                      <p className="text-[11px] text-[#71717a]">
                        Cátedra y comentarios del docente
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onUpdateMixer({ ch1Muted: !mixer.ch1Muted })}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      mixer.ch1Muted
                        ? 'bg-[#ef4444]/15 border-[#ef4444]/40 text-[#fca5a5]'
                        : 'bg-[#16181d] border-[#27272a] text-[#d4d4d8] hover:text-white'
                    }`}
                  >
                    {mixer.ch1Muted ? (
                      <MicOff className="w-3.5 h-3.5" />
                    ) : (
                      <Mic className="w-3.5 h-3.5 text-[#10b981]" />
                    )}
                    <span>{mixer.ch1Muted ? 'MUTE' : 'ON'}</span>
                  </button>
                </div>

                {/* Device Selector */}
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#a1a1aa]">
                    Dispositivo de Entrada (Canal 1)
                  </span>
                  <select
                    value={mixer.ch1DeviceId}
                    onChange={(e) => onUpdateMixer({ ch1DeviceId: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#16181d] border border-[#27272a] text-xs text-[#f4f4f5] focus:outline-none focus:border-[#52525b]"
                  >
                    <option value="default">Micrófono Predeterminado / Broadcast</option>
                    {audioInputs.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Gain Fader */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#a1a1aa]">Ganancia de Entrada</span>
                    <span className="font-mono-tech font-semibold text-[#f4f4f5]">
                      {gainToDbLabel(mixer.ch1Muted ? 0 : mixer.ch1Gain)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={150}
                    value={mixer.ch1Gain}
                    onChange={(e) =>
                      onUpdateMixer({ ch1Gain: Number(e.target.value) })
                    }
                    className="w-full studio-fader"
                    aria-label="Ganancia Canal 1 Micrófono Voz"
                  />
                  {/* Live single-channel bar */}
                  <div className="h-2 rounded-full bg-[#16181d] overflow-hidden border border-[#27272a]">
                    <div
                      className="h-full transition-all duration-75"
                      style={{
                        width: `${Math.round(meter.ch1Norm * 100)}%`,
                        backgroundColor:
                          meter.ch1Norm > 0.85
                            ? '#ef4444'
                            : meter.ch1Norm > 0.65
                              ? '#f59e0b'
                              : '#10b981',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Voice Filter Toggle */}
              <div className="pt-3 border-t border-[#27272a] space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[#f4f4f5]">
                      Filtro de Voz (HPF 85 Hz)
                    </div>
                    <div className="text-[11px] text-[#71717a]">
                      Reduce golpes de mesa y frecuencias subgraves en el micrófono
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={mixer.ch1VoiceFilter}
                    onClick={() =>
                      onUpdateMixer({ ch1VoiceFilter: !mixer.ch1VoiceFilter })
                    }
                    className={`w-10 h-5.5 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                      mixer.ch1VoiceFilter ? '' : 'bg-[#27272a]'
                    }`}
                    style={
                      mixer.ch1VoiceFilter
                        ? { backgroundColor: 'var(--brand-primary)' }
                        : undefined
                    }
                  >
                    <span
                      className={`block w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                        mixer.ch1VoiceFilter ? 'translate-x-4.5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {!isMicLive && (
                  <button
                    type="button"
                    onClick={onActivateRealMic}
                    className="w-full py-1.5 rounded-lg bg-[#16181d] border border-[#27272a] text-[11px] font-medium text-[#d4d4d8] hover:text-white hover:border-[#3f3f46] transition-colors cursor-pointer"
                  >
                    Conectar Micrófono Real del Navegador
                  </button>
                )}
              </div>
            </div>

            {/* CHANNEL 2: STEREO LINE DAW / INSTRUMENT / LOOPBACK / USB */}
            <div className="rounded-xl bg-[#0b0c0e] border border-[#27272a] p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono-tech text-[11px] font-bold px-2 py-0.5 rounded border"
                      style={{
                        backgroundColor: 'var(--brand-tint)',
                        borderColor: 'var(--brand-border)',
                        color: 'var(--brand-soft)',
                      }}
                    >
                      CH 2
                    </span>
                    <div>
                      <h3 className="font-display font-semibold text-sm text-[#f4f4f5]">
                        Línea Estéreo DAW / Instrumento
                      </h3>
                      <p className="text-[11px] text-[#71717a]">
                        Loopback · Interfaz USB · Pro Tools / Ableton
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onUpdateMixer({ ch2Muted: !mixer.ch2Muted })}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      mixer.ch2Muted
                        ? 'bg-[#ef4444]/15 border-[#ef4444]/40 text-[#fca5a5]'
                        : 'bg-[#16181d] border-[#27272a] text-[#d4d4d8] hover:text-white'
                    }`}
                  >
                    {mixer.ch2Muted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Music2 className="w-3.5 h-3.5 text-[#10b981]" />
                    )}
                    <span>{mixer.ch2Muted ? 'MUTE' : 'ON'}</span>
                  </button>
                </div>

                {/* Second Input Device Selector */}
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#a1a1aa]">
                    Segundo Dispositivo de Entrada (Estéreo L/R)
                  </span>
                  <select
                    value={mixer.ch2DeviceId}
                    onChange={(e) => onUpdateMixer({ ch2DeviceId: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#16181d] border border-[#27272a] text-xs text-[#f4f4f5] focus:outline-none focus:border-[#52525b]"
                  >
                    {ch2Devices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Independent Stereo Gain Fader */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#a1a1aa]">Fader de Envío Estéreo</span>
                    <span className="font-mono-tech font-semibold text-[#f4f4f5]">
                      {gainToDbLabel(mixer.ch2Muted ? 0 : mixer.ch2Gain)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={150}
                    value={mixer.ch2Gain}
                    onChange={(e) =>
                      onUpdateMixer({ ch2Gain: Number(e.target.value) })
                    }
                    className="w-full studio-fader"
                    aria-label="Fader Canal 2 Línea Estéreo DAW"
                  />
                  {/* Dual mini L/R bar */}
                  <div className="space-y-1">
                    <div className="h-1.5 rounded-full bg-[#16181d] overflow-hidden">
                      <div
                        className="h-full bg-[#10b981] transition-all duration-75"
                        style={{ width: `${Math.round(meter.ch2LeftNorm * 100)}%` }}
                      />
                    </div>
                    <div className="h-1.5 rounded-full bg-[#16181d] overflow-hidden">
                      <div
                        className="h-full bg-[#10b981] transition-all duration-75"
                        style={{ width: `${Math.round(meter.ch2RightNorm * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Pure Stereo 256 kbps + Local Monitor Off */}
              <div className="pt-3 border-t border-[#27272a] space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[#f4f4f5]">
                      Estéreo Puro 256 kbps (Sin Supresión de Ruido)
                    </div>
                    <div className="font-mono-tech text-[10px] text-[#10b981]">
                      AEC: OFF · NS: OFF · AGC: OFF · Opus Stereo
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={mixer.ch2PureStereo256}
                    onClick={() =>
                      onUpdateMixer({ ch2PureStereo256: !mixer.ch2PureStereo256 })
                    }
                    className={`w-10 h-5.5 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                      mixer.ch2PureStereo256 ? 'bg-[#10b981]' : 'bg-[#27272a]'
                    }`}
                  >
                    <span
                      className={`block w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                        mixer.ch2PureStereo256 ? 'translate-x-4.5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateMixer({
                      ch2LocalMonitorOff: !mixer.ch2LocalMonitorOff,
                    })
                  }
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    mixer.ch2LocalMonitorOff
                      ? 'bg-[#10b981]/10 border-[#10b981]/35 text-[#34d399]'
                      : 'bg-[#f59e0b]/12 border-[#f59e0b]/40 text-[#fcd34d]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {mixer.ch2LocalMonitorOff ? (
                      <Headphones className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {mixer.ch2LocalMonitorOff
                        ? 'Monitoreo Local Off (Evitar Eco)'
                        : 'Monitoreo Local Activo (Escucha directa)'}
                    </span>
                  </span>
                  <span className="font-mono-tech text-[10px]">
                    {mixer.ch2LocalMonitorOff ? 'SEGURO' : 'ON'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Master Stereo Output Bus */}
          <div className="rounded-xl bg-[#0b0c0e] border border-[#27272a] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Volume2
                  className="w-4 h-4"
                  style={{ color: 'var(--brand-primary)' }}
                />
                <span className="font-display font-semibold text-sm text-[#f4f4f5]">
                  Bus Maestro Estéreo (Envío Sala + BunnyCDN)
                </span>
              </div>

              <button
                type="button"
                onClick={onToggleTestSignal}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  testSignalActive
                    ? 'bg-[#10b981]/15 border-[#10b981]/40 text-[#34d399]'
                    : 'bg-[#16181d] border-[#27272a] text-[#d4d4d8] hover:text-white'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>
                  {testSignalActive
                    ? 'Detener Señal DAW (Dm9)'
                    : 'Inyectar Señal DAW en Canal 2'}
                </span>
              </button>
            </div>

            <StereoVUMeter meter={meter} variant="full" />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#16181d] border-t border-[#27272a] flex items-center justify-between">
          <span className="font-mono-tech text-[11px] text-[#a1a1aa]">
            Master Sync: 48.0 kHz · Opus 256 kbps · 0 dropouts
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            Guardar Mezcla
          </button>
        </div>
      </div>
    </div>
  );
}
