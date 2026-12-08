import { useState } from 'react';
import { InstituteTheme, UserRole } from './types/studio';
import { useStudioMedia } from './hooks/useStudioMedia';
import { SoundcheckLobby } from './components/SoundcheckLobby';
import { LiveStudioRoom } from './components/LiveStudioRoom';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [inRoom, setInRoom] = useState(false);
  const [role, setRole] = useState<UserRole>('host');
  const [theme, setTheme] = useState<InstituteTheme>('ida');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const media = useStudioMedia();

  const handleActivateRealMic = () => {
    media.initAudioInput(media.acousticProfile, media.mixer.ch1DeviceId);
  };

  const handleSelectAudioDevice = (deviceId: string) => {
    media.updateMixer({ ch1DeviceId: deviceId });
    if (media.isMicLive) {
      media.initAudioInput(media.acousticProfile, deviceId);
    }
  };

  const handleSelectVideoDevice = (deviceId: string) => {
    media.setSelectedVideoDeviceId(deviceId);
    if (media.cameraMode === 'live') {
      media.startLiveCamera(deviceId);
    }
  };

  return (
    <div data-institute={theme} className="min-h-screen bg-[#0b0c0e] text-[#f4f4f5]">
      {!inRoom ? (
        <SoundcheckLobby
          theme={theme}
          role={role}
          onChangeRole={setRole}
          acousticProfile={media.acousticProfile}
          onChangeAcousticProfile={media.changeAcousticProfile}
          cameraMode={media.cameraMode}
          onChangeCameraMode={media.setCameraModeSafe}
          cameraStream={media.cameraStream}
          cameraError={media.cameraError}
          audioError={media.audioError}
          micEnabled={media.micEnabled}
          onToggleMic={() => media.setMicEnabled((v) => !v)}
          isMicLive={media.isMicLive}
          onActivateRealMic={handleActivateRealMic}
          testSignalActive={media.testSignalActive}
          onToggleTestSignal={media.toggleTestSignal}
          meter={media.meter}
          audioInputs={media.audioInputs}
          videoInputs={media.videoInputs}
          selectedAudioDeviceId={media.mixer.ch1DeviceId}
          onSelectAudioDevice={handleSelectAudioDevice}
          selectedVideoDeviceId={media.selectedVideoDeviceId}
          onSelectVideoDevice={handleSelectVideoDevice}
          onOpenSettings={() => setSettingsOpen(true)}
          onEnterRoom={() => setInRoom(true)}
        />
      ) : (
        <LiveStudioRoom
          theme={theme}
          role={role}
          acousticProfile={media.acousticProfile}
          onChangeAcousticProfile={media.changeAcousticProfile}
          cameraMode={media.cameraMode}
          onChangeCameraMode={media.setCameraModeSafe}
          cameraStream={media.cameraStream}
          screenStream={media.screenStream}
          screenError={media.screenError}
          onStartScreenShare={media.startScreenShare}
          onStopScreenShare={media.stopScreenShare}
          micEnabled={media.micEnabled}
          onToggleMic={() => media.setMicEnabled((v) => !v)}
          isMicLive={media.isMicLive}
          onActivateRealMic={handleActivateRealMic}
          testSignalActive={media.testSignalActive}
          onToggleTestSignal={media.toggleTestSignal}
          audioInputs={media.audioInputs}
          mixer={media.mixer}
          onUpdateMixer={media.updateMixer}
          meter={media.meter}
          onOpenSettings={() => setSettingsOpen(true)}
          onLeaveToLobby={() => {
            media.stopScreenShare();
            setInRoom(false);
          }}
        />
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onChangeTheme={setTheme}
        acousticProfile={media.acousticProfile}
        onChangeAcousticProfile={media.changeAcousticProfile}
      />
    </div>
  );
}
