import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  CloudUpload,
  Download,
  FileAudio,
  FileCode2,
  FileText,
  HardDrive,
  Image as ImageIcon,
  MessageSquare,
  Paperclip,
  Pin,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  ChatMaterial,
  ChatMessage,
  StudentParticipant,
  UserRole,
} from '../types/studio';
import { COURSE_META } from '../data/studioData';

type SidebarTab = 'sga' | 'chat' | 'bunny';

interface SgaSidebarProps {
  isOpen: boolean;
  role: UserRole;
  students: StudentParticipant[];
  messages: ChatMessage[];
  recordingSeconds: number;
  onSendMessage: (text: string, material?: ChatMaterial) => void;
  onExportAttendanceCsv: () => void;
}

const QUICK_MATERIALS: ChatMaterial[] = [
  {
    fileName: 'Guia_Armonia_Dorica_Dm7_G7.pdf',
    fileType: 'pdf',
    sizeLabel: '1.8 MB · PDF',
    description: 'Partitura y cifrado de referencia para la sesión práctica',
  },
  {
    fileName: 'Chain_Vocal_IDA_Studio.adg',
    fileType: 'preset',
    sizeLabel: '640 KB · Ableton Preset',
    description: 'Rack de EQ sustractiva + compresión óptica 1176',
  },
  {
    fileName: 'Progresion_Base_112BPM.mid',
    fileType: 'midi',
    sizeLabel: '48 KB · MIDI',
    description: 'Secuencia MIDI cuantizada para práctica en casa',
  },
];

function formatDurationShort(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function SgaSidebar({
  isOpen,
  role,
  students,
  messages,
  recordingSeconds,
  onSendMessage,
  onExportAttendanceCsv,
}: SgaSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('sga');
  const [searchQuery, setSearchQuery] = useState('');
  const [chatFilter, setChatFilter] = useState<'all' | 'materials'>('all');
  const [draftMsg, setDraftMsg] = useState('');
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.specialty.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const avgPermanence = Math.round(
    students.reduce((acc, s) => acc + s.permanencePct, 0) / students.length
  );

  const visibleMessages =
    chatFilter === 'materials'
      ? messages.filter((m) => Boolean(m.material))
      : messages;

  const estimatedMb = Math.round((recordingSeconds / 60) * 14.8);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draftMsg.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraftMsg('');
  };

  const handleShareQuickMaterial = (material: ChatMaterial) => {
    onSendMessage(`Material compartido en clase: ${material.fileName}`, material);
    setAttachMenuOpen(false);
  };

  const handleDownloadMaterial = (material: ChatMaterial) => {
    if (material.dataUrl) {
      const link = document.createElement('a');
      link.href = material.dataUrl;
      link.download = material.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setDownloadedFile(material.fileName);
    setTimeout(() => {
      setDownloadedFile((prev) => (prev === material.fileName ? null : prev));
    }, 2200);
  };

  const getMaterialIcon = (type: ChatMaterial['fileType']) => {
    switch (type) {
      case 'wav':
        return <FileAudio className="w-4 h-4 text-[#10b981]" />;
      case 'pdf':
        return <FileText className="w-4 h-4 text-[#f59e0b]" />;
      case 'png':
        return <ImageIcon className="w-4 h-4 text-[#38bdf8]" />;
      default:
        return (
          <FileCode2
            className="w-4 h-4"
            style={{ color: 'var(--brand-primary)' }}
          />
        );
    }
  };

  return (
    <aside className="w-full lg:w-[348px] xl:w-[368px] shrink-0 bg-[#111215] border-l border-[#27272a] flex flex-col h-full overflow-hidden">
      {/* 3 SGA-connected Tabs */}
      <div className="grid grid-cols-3 p-1.5 gap-1 bg-[#16181d] border-b border-[#27272a] shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('sga')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'sga'
              ? 'bg-[#111215] text-[#f4f4f5] border border-[#27272a]'
              : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
          }`}
        >
          <ClipboardCheck
            className="w-3.5 h-3.5 shrink-0"
            style={
              activeTab === 'sga' ? { color: 'var(--brand-primary)' } : undefined
            }
          />
          <span>Asistencia SGA</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'chat'
              ? 'bg-[#111215] text-[#f4f4f5] border border-[#27272a]'
              : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
          }`}
        >
          <MessageSquare
            className="w-3.5 h-3.5 shrink-0"
            style={
              activeTab === 'chat' ? { color: 'var(--brand-primary)' } : undefined
            }
          />
          <span>Chat &amp; Material</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bunny')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'bunny'
              ? 'bg-[#111215] text-[#f4f4f5] border border-[#27272a]'
              : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
          }`}
        >
          <CloudUpload
            className="w-3.5 h-3.5 shrink-0"
            style={
              activeTab === 'bunny' ? { color: 'var(--brand-primary)' } : undefined
            }
          />
          <span>BunnyCDN</span>
        </button>
      </div>

      {/* TAB 1: ASISTENCIA SGA */}
      {activeTab === 'sga' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* SGA Sync Status Banner */}
          <div className="p-3.5 border-b border-[#27272a] space-y-3 bg-[#111215]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#10b981]/12 border border-[#10b981]/30 text-[11px] font-medium text-[#34d399]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Sincronizado con Libro Digital SGA</span>
              </span>
              <span className="font-mono-tech text-[10px] text-[#71717a]">
                {COURSE_META.nchCode}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <div className="rounded-lg bg-[#16181d] border border-[#27272a] px-2.5 py-2">
                <div className="text-[10px] text-[#a1a1aa]">Matriculados</div>
                <div className="font-mono-tech text-sm font-bold text-[#f4f4f5] mt-0.5">
                  {students.length}/{students.length}
                </div>
              </div>
              <div className="rounded-lg bg-[#16181d] border border-[#27272a] px-2.5 py-2">
                <div className="text-[10px] text-[#a1a1aa]">Permanencia</div>
                <div className="font-mono-tech text-sm font-bold text-[#10b981] mt-0.5">
                  {avgPermanence}%
                </div>
              </div>
              <div className="rounded-lg bg-[#16181d] border border-[#27272a] px-2.5 py-2">
                <div className="text-[10px] text-[#a1a1aa]">Folio SGA</div>
                <div className="font-mono-tech text-[11px] font-semibold text-[#d4d4d8] mt-1 truncate">
                  PMM-008
                </div>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#71717a] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar alumno en nómina..."
                className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#0b0c0e] border border-[#27272a] text-xs text-[#f4f4f5] placeholder-[#71717a] focus:outline-none focus:border-[#52525b]"
              />
            </div>
          </div>

          {/* Official Roster List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#27272a]/70">
            {filteredStudents.map((student) => (
              <div
                key={student.id}
                className="px-3.5 py-3 flex items-center justify-between gap-2.5 hover:bg-[#16181d]/60 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs shrink-0"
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
                    <div className="text-[11px] text-[#a1a1aa] truncate">
                      Ingreso{' '}
                      <span className="font-mono-tech text-[#d4d4d8]">
                        {student.entryTime}
                      </span>{' '}
                      · {student.specialty}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`font-mono-tech text-xs font-semibold ${
                      student.permanencePct >= 95
                        ? 'text-[#10b981]'
                        : 'text-[#f59e0b]'
                    }`}
                  >
                    {student.permanencePct}%
                  </div>
                  <div className="text-[10px] text-[#71717a]">
                    {student.status === 'presente' ? 'Presente' : 'Atraso 4m'}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Roster Footer */}
          <div className="p-3 border-t border-[#27272a] bg-[#16181d] flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#a1a1aa]">
              Registro automático cada 60s
            </span>
            <button
              type="button"
              onClick={onExportAttendanceCsv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#111215] border border-[#27272a] text-[11px] font-medium text-[#e4e4e7] hover:border-[#3f3f46] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: CHAT & MATERIAL */}
      {activeTab === 'chat' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Sub-filter All vs Material */}
          <div className="px-3.5 py-2.5 border-b border-[#27272a] flex items-center justify-between gap-2 bg-[#111215]">
            <div className="flex items-center gap-1 bg-[#16181d] p-0.5 rounded-lg border border-[#27272a]">
              <button
                type="button"
                onClick={() => setChatFilter('all')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  chatFilter === 'all'
                    ? 'bg-[#27272a] text-white'
                    : 'text-[#a1a1aa] hover:text-white'
                }`}
              >
                Todo ({messages.length})
              </button>
              <button
                type="button"
                onClick={() => setChatFilter('materials')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  chatFilter === 'materials'
                    ? 'bg-[#27272a] text-white'
                    : 'text-[#a1a1aa] hover:text-white'
                }`}
              >
                Material ({messages.filter((m) => m.material).length})
              </button>
            </div>
            <span className="text-[10px] text-[#71717a]">Presets · PDF · WAV</span>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
            {visibleMessages.map((msg) => (
              <div key={msg.id} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="text-xs font-semibold truncate"
                      style={{
                        color:
                          msg.senderRole === 'host'
                            ? 'var(--brand-soft)'
                            : '#f4f4f5',
                      }}
                    >
                      {msg.senderName}
                    </span>
                    {msg.senderRole === 'host' && (
                      <span className="text-[10px] text-[#71717a]">Docente</span>
                    )}
                  </div>
                  <span className="font-mono-tech text-[10px] text-[#71717a] shrink-0">
                    {msg.timestamp}
                  </span>
                </div>

                <p className="text-xs text-[#d4d4d8] leading-relaxed">{msg.text}</p>

                {msg.material && (
                  <div
                    className="rounded-lg p-2.5 border bg-[#16181d] space-y-1.5"
                    style={{ borderColor: 'var(--brand-border)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {getMaterialIcon(msg.material.fileType)}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f4f4f5] truncate">
                            {msg.material.fileName}
                          </div>
                          <div className="font-mono-tech text-[10px] text-[#a1a1aa]">
                            {msg.material.sizeLabel}
                          </div>
                        </div>
                      </div>
                      {msg.pinned && (
                        <Pin
                          className="w-3 h-3 shrink-0 mt-0.5"
                          style={{ color: 'var(--brand-primary)' }}
                        />
                      )}
                    </div>
                    {msg.material.dataUrl && (
                      <div className="rounded-md overflow-hidden border border-[#27272a] bg-[#0b0c0e]">
                        <img
                          src={msg.material.dataUrl}
                          alt={msg.material.fileName}
                          className="w-full h-28 object-cover"
                        />
                      </div>
                    )}
                    <p className="text-[11px] text-[#a1a1aa]">
                      {msg.material.description}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDownloadMaterial(msg.material!)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--brand-soft)' }}
                    >
                      <Download className="w-3 h-3" />
                      <span>
                        {downloadedFile === msg.material.fileName
                          ? 'Descargado en tu equipo ✓'
                          : 'Descargar recurso'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Quick Material Picker */}
          {attachMenuOpen && (
            <div className="mx-3 mb-2 p-2.5 rounded-lg bg-[#16181d] border border-[#27272a] space-y-1.5">
              <div className="text-[11px] font-medium text-[#a1a1aa] flex items-center justify-between">
                <span>Adjuntar recurso rápido a la clase</span>
                <button
                  type="button"
                  onClick={() => setAttachMenuOpen(false)}
                  className="text-[#71717a] hover:text-white text-[10px]"
                >
                  Cerrar
                </button>
              </div>
              {QUICK_MATERIALS.map((mat) => (
                <button
                  key={mat.fileName}
                  type="button"
                  onClick={() => handleShareQuickMaterial(mat)}
                  className="w-full text-left px-2.5 py-2 rounded-md bg-[#0b0c0e] border border-[#27272a] hover:border-[#3f3f46] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {getMaterialIcon(mat.fileType)}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#f4f4f5] truncate">
                      {mat.fileName}
                    </div>
                    <div className="font-mono-tech text-[10px] text-[#71717a]">
                      {mat.sizeLabel}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Message Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-[#27272a] bg-[#16181d] flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setAttachMenuOpen((v) => !v)}
              className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                attachMenuOpen
                  ? 'text-white'
                  : 'bg-[#111215] border-[#27272a] text-[#a1a1aa] hover:text-white'
              }`}
              style={
                attachMenuOpen
                  ? {
                      backgroundColor: 'var(--brand-tint-strong)',
                      borderColor: 'var(--brand-border)',
                    }
                  : undefined
              }
              title="Adjuntar preset, PDF, WAV o MIDI"
              aria-label="Adjuntar archivo"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={draftMsg}
              onChange={(e) => setDraftMsg(e.target.value)}
              placeholder={
                role === 'host'
                  ? 'Escribe a la clase o pega un enlace...'
                  : 'Escribe tu consulta al profesor...'
              }
              className="flex-1 h-9 px-3 rounded-lg bg-[#0b0c0e] border border-[#27272a] text-xs text-[#f4f4f5] placeholder-[#71717a] focus:outline-none focus:border-[#52525b]"
            />

            <button
              type="submit"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-white transition-colors shrink-0 cursor-pointer"
              style={{ backgroundColor: 'var(--brand-primary)' }}
              aria-label="Enviar mensaje"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: ESTADO BUNNYCDN */}
      {activeTab === 'bunny' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="rounded-xl bg-[#16181d] border border-[#27272a] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444] animate-pulse" />
                <span className="font-display font-semibold text-sm text-[#f4f4f5]">
                  Grabación Estéreo Activa
                </span>
              </div>
              <span className="font-mono-tech text-xs text-[#fca5a5]">
                {formatDurationShort(recordingSeconds)}
              </span>
            </div>

            <p className="text-xs text-[#a1a1aa] leading-relaxed">
              Esta sesión se captura en formato <strong className="text-[#f4f4f5]">MP4 1080p + Audio Estéreo AAC 256 kbps</strong>. Al presionar{' '}
              <strong className="text-[#f4f4f5]">“Finalizar Clase”</strong>, el video se subirá automáticamente a{' '}
              <strong className="text-[#f4f4f5]">Bunny Stream CDN</strong> y quedará publicado en el{' '}
              <strong className="text-[#f4f4f5]">Portal Estudiantil</strong> sin intervención manual.
            </p>
          </div>

          <div className="rounded-xl bg-[#0b0c0e] border border-[#27272a] divide-y divide-[#27272a] text-xs">
            <div className="px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-[#a1a1aa]">Destino Bunny Stream</span>
              <span className="font-mono-tech text-[11px] text-[#f4f4f5] truncate max-w-[175px]">
                {COURSE_META.bunnyFolder}
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-[#a1a1aa]">Codec de Audio</span>
              <span className="font-mono-tech text-[11px] text-[#10b981]">
                AAC Stereo 48 kHz · 256 kbps
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-[#a1a1aa]">Peso Estimado Actual</span>
              <span className="font-mono-tech text-[11px] text-[#f4f4f5]">
                {estimatedMb} MB (Buffer temporal)
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-[#a1a1aa]">Vinculación SGA</span>
              <span className="font-mono-tech text-[11px] text-[#f4f4f5]">
                API ReservaAula · Activa
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <h3 className="text-xs font-semibold text-[#f4f4f5]">
              Flujo Automatizado al Cierre de Cátedra
            </h3>

            <div className="space-y-2 text-xs text-[#a1a1aa]">
              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#16181d]/70 border border-[#27272a]">
                <CloudUpload
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: 'var(--brand-primary)' }}
                />
                <span>
                  <strong className="text-[#f4f4f5]">1. Subida directa a BunnyCDN:</strong>{' '}
                  Transcodificación adaptativa HLS para reproducción instantánea en móvil y escritorio.
                </span>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#16181d]/70 border border-[#27272a]">
                <Sparkles className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#f4f4f5]">2. Portal Estudiantil &amp; SGA:</strong>{' '}
                  Publicación automática en la ficha del curso y firma de salida docente en Calendario de Aulas.
                </span>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#16181d]/70 border border-[#27272a]">
                <HardDrive className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#f4f4f5]">3. Autodestrucción Local VPS:</strong>{' '}
                  Una vez verificado el checksum en CDN, el archivo temporal se purga del servidor (0 MB retenidos).
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#10b981] pt-1">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Respaldo institucional conforme a norma NCh 2728</span>
          </div>
        </div>
      )}
    </aside>
  );
}
