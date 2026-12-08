import { AudioMeterData } from '../types/studio';

interface StereoVUMeterProps {
  meter: AudioMeterData;
  variant?: 'full' | 'compact';
  showScale?: boolean;
}

function getSegmentColor(index: number, total: number): string {
  const ratio = index / total;
  if (ratio >= 0.85) return '#ef4444'; // Red clipping zone (-3 dB to 0 dB)
  if (ratio >= 0.65) return '#f59e0b'; // Amber nominal/warm zone (-12 dB to -3 dB)
  return '#10b981'; // Studio green OK zone
}

function formatDb(db: number): string {
  if (db <= -59.5) return '-∞ dB';
  return `${db > 0 ? '+' : ''}${db.toFixed(1)} dB`;
}

export function StereoVUMeter({
  meter,
  variant = 'full',
  showScale = true,
}: StereoVUMeterProps) {
  const segments = variant === 'compact' ? 14 : 24;

  const renderBar = (label: 'L' | 'R', norm: number, peakNorm: number, db: number) => {
    const litCount = Math.round(norm * segments);
    const peakIdx = Math.min(segments - 1, Math.floor(peakNorm * segments));

    return (
      <div className="flex items-center gap-2">
        <span className="font-mono-tech text-[10px] font-semibold text-[#a1a1aa] w-2.5 shrink-0">
          {label}
        </span>

        <div
          className={`flex items-center gap-[2px] flex-1 ${
            variant === 'compact' ? 'h-2.5' : 'h-3.5'
          }`}
          role="meter"
          aria-label={`Nivel canal ${label}`}
          aria-valuemin={-60}
          aria-valuemax={0}
          aria-valuenow={db}
        >
          {Array.from({ length: segments }).map((_, i) => {
            const isLit = i < litCount;
            const isPeak = peakNorm > 0.08 && i === peakIdx;
            const color = getSegmentColor(i, segments);
            return (
              <span
                key={i}
                className="flex-1 h-full rounded-[1.5px] transition-opacity duration-75"
                style={{
                  backgroundColor: isLit || isPeak ? color : '#202229',
                  opacity: isLit ? 1 : isPeak ? 0.9 : 1,
                }}
              />
            );
          })}
        </div>

        {variant === 'full' && (
          <span
            className={`font-mono-tech text-[11px] w-14 text-right shrink-0 ${
              db > -3
                ? 'text-[#ef4444]'
                : db > -14
                  ? 'text-[#f4f4f5]'
                  : 'text-[#a1a1aa]'
            }`}
          >
            {formatDb(db)}
          </span>
        )}
      </div>
    );
  };

  if (variant === 'compact') {
    const maxDb = Math.max(meter.leftDb, meter.rightDb);
    return (
      <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-[#16181d] border border-[#27272a] w-[168px] shrink-0">
        <div className="flex flex-col gap-1 flex-1 min-w-0">
          {renderBar('L', meter.leftNorm, meter.peakLeftNorm, meter.leftDb)}
          {renderBar('R', meter.rightNorm, meter.peakRightNorm, meter.rightDb)}
        </div>
        <span className="font-mono-tech text-[10px] text-[#a1a1aa] w-9 text-right shrink-0">
          {maxDb <= -59 ? '-∞' : `${Math.round(maxDb)}dB`}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {renderBar('L', meter.leftNorm, meter.peakLeftNorm, meter.leftDb)}
      {renderBar('R', meter.rightNorm, meter.peakRightNorm, meter.rightDb)}
      {showScale && (
        <div className="flex items-center justify-between pl-4 pr-16 font-mono-tech text-[9px] text-[#71717a] select-none">
          <span>-60</span>
          <span>-36</span>
          <span>-24</span>
          <span>-12</span>
          <span>-6</span>
          <span className="text-[#ef4444]">0 dB</span>
        </div>
      )}
    </div>
  );
}
