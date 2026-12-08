import { useState } from 'react';
import { InstituteTheme } from '../types/studio';
import { STUDIO_ASSETS } from '../data/studioData';

interface BrandLogoProps {
  theme: InstituteTheme;
  compact?: boolean;
}

export function BrandLogo({ theme, compact = false }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const isIda = theme === 'ida';
  const showExternalLogo = isIda && !imgFailed;

  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      {showExternalLogo ? (
        <div className="h-8 w-8 rounded-lg bg-[#16181d] border border-[#27272a] flex items-center justify-center overflow-hidden p-1 shrink-0">
          <img
            src={STUDIO_ASSETS.idaLogoUrl}
            alt="Instituto de las Artes de Chile"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain"
          />
        </div>
      ) : (
        <div
          className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm"
          style={{
            background:
              'linear-gradient(135deg, var(--brand-gradient-from), var(--brand-gradient-to))',
          }}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="w-5 h-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Stylized eye / acoustic aperture representing "Con arte abrimos tus ojos" */}
            <path
              d="M4.5 16C7.5 10.6 11.6 8 16 8C20.4 8 24.5 10.6 27.5 16C24.5 21.4 20.4 24 16 24C11.6 24 7.5 21.4 4.5 16Z"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="16" cy="16" r="3.4" fill="currentColor" />
            <path
              d="M16 10.5V12M16 20V21.5M10.5 16H12M20 16H21.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>
        </div>
      )}

      <div className="flex flex-col leading-none min-w-0">
        <span className="font-display font-bold tracking-tight text-[#f4f4f5] text-[13px] whitespace-nowrap">
          {isIda ? 'INSTITUTO DE LAS ARTES' : 'INSTITUTO NACIONAL CREATIVO'}
        </span>
        {!compact && (
          <span className="text-[11px] text-[#a1a1aa] mt-0.5 whitespace-nowrap">
            {isIda ? 'Aula Virtual · NCh 2728' : 'INC Studio · Aula Virtual'}
          </span>
        )}
      </div>
    </div>
  );
}
