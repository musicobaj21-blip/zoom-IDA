export type UserRole = 'host' | 'student';

export type InstituteTheme = 'ida' | 'inc';

export type AcousticProfile = 'studio-stereo' | 'voice-lecture';

export type CameraMode = 'live' | 'simulated' | 'off';

export type StageMode =
  | 'daw-demo'
  | 'photo-demo'
  | 'whiteboard'
  | 'screen-share'
  | 'host-camera'
  | 'student-spotlight';

export type WhiteboardTool =
  | 'pen'
  | 'highlighter'
  | 'arrow'
  | 'text'
  | 'laser'
  | 'eraser';

export type WhiteboardTemplate = 'dark-grid' | 'staff' | 'fretboard-piano' | 'paper';

export interface WhiteboardPoint {
  x: number;
  y: number;
}

export type WhiteboardElement =
  | {
      id: string;
      kind: 'stroke';
      tool: 'pen' | 'highlighter' | 'eraser';
      color: string;
      size: number;
      points: WhiteboardPoint[];
    }
  | {
      id: string;
      kind: 'arrow';
      color: string;
      size: number;
      start: WhiteboardPoint;
      end: WhiteboardPoint;
    }
  | {
      id: string;
      kind: 'text';
      color: string;
      size: number;
      x: number;
      y: number;
      text: string;
    };

export type HudCategory = 'music' | 'photo' | 'mix';

export interface HudPreset {
  id: HudCategory;
  label: string;
  items: { label: string; value: string }[];
}

export interface StudentParticipant {
  id: string;
  name: string;
  initials: string;
  rut: string;
  specialty: string;
  entryTime: string;
  permanencePct: number;
  status: 'presente' | 'atraso';
  isMuted: boolean;
  handRaised: boolean;
  audioLevel: number; // 0..1 simulated activity
  hasStereoInterface: boolean;
  instrumentTag: string;
}

export interface ChatMaterial {
  fileName: string;
  fileType: 'preset' | 'pdf' | 'wav' | 'midi' | 'png';
  sizeLabel: string;
  description: string;
  dataUrl?: string;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderRole: UserRole;
  timestamp: string;
  text: string;
  material?: ChatMaterial;
  pinned?: boolean;
}

export interface AudioMeterData {
  leftDb: number;
  rightDb: number;
  leftNorm: number; // 0..1
  rightNorm: number; // 0..1
  peakLeftNorm: number;
  peakRightNorm: number;
  ch1Norm: number;
  ch2LeftNorm: number;
  ch2RightNorm: number;
}

export interface MixerState {
  // Channel 1: Voice Microphone
  ch1DeviceId: string;
  ch1Gain: number; // 0..150 (100 = 0 dB)
  ch1Muted: boolean;
  ch1VoiceFilter: boolean;
  // Channel 2: Stereo Line / DAW / Loopback / USB Interface
  ch2DeviceId: string;
  ch2Gain: number; // 0..150 (100 = 0 dB)
  ch2Muted: boolean;
  ch2PureStereo256: boolean;
  ch2LocalMonitorOff: boolean;
}
