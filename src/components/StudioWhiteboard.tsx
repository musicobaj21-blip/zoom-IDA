import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Eraser,
  FileText,
  Grid,
  Guitar,
  Highlighter,
  Lock,
  Music,
  PenTool,
  Save,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Users,
} from 'lucide-react';
import {
  UserRole,
  WhiteboardElement,
  WhiteboardPoint,
  WhiteboardTemplate,
  WhiteboardTool,
} from '../types/studio';

interface StudioWhiteboardProps {
  role: UserRole;
  elements: WhiteboardElement[];
  onChangeElements: React.Dispatch<React.SetStateAction<WhiteboardElement[]>>;
  template: WhiteboardTemplate;
  onChangeTemplate: (template: WhiteboardTemplate) => void;
  collaborativeEnabled: boolean;
  onToggleCollaborative: () => void;
  onSaveToSga: (dataUrl: string, fileName: string, sizeKb: number) => void;
}

interface LaserPoint {
  x: number;
  y: number;
  timestamp: number;
}

const SWATCHES = [
  { id: 'white', label: 'Blanco tiza', hex: '#f4f4f5' },
  { id: 'orange', label: 'Naranjo IDA', hex: '#f97316' },
  { id: 'green', label: 'Verde Estudio', hex: '#10b981' },
  { id: 'sky', label: 'Celeste', hex: '#38bdf8' },
  { id: 'yellow', label: 'Amarillo', hex: '#facc15' },
  { id: 'ink', label: 'Grafito (Papel)', hex: '#18181b' },
] as const;

const STROKE_SIZES = [
  { id: 'sm', label: 'Fino', value: 2.5, dotSize: 6 },
  { id: 'md', label: 'Medio', value: 5, dotSize: 9 },
  { id: 'lg', label: 'Grueso', value: 9, dotSize: 13 },
] as const;

const TEMPLATES: {
  id: WhiteboardTemplate;
  label: string;
  shortLabel: string;
  icon: 'grid' | 'music' | 'guitar' | 'paper';
}[] = [
  { id: 'dark-grid', label: 'Pizarra Oscura Estudio', shortLabel: 'Oscura', icon: 'grid' },
  { id: 'staff', label: 'Pentagrama Musical', shortLabel: 'Pentagrama', icon: 'music' },
  {
    id: 'fretboard-piano',
    label: 'Mástil / Teclado',
    shortLabel: 'Mástil / Piano',
    icon: 'guitar',
  },
  { id: 'paper', label: 'Blanco Papel', shortLabel: 'Papel', icon: 'paper' },
];

// Draw the selected arts & music background template cleanly onto any 2D canvas context
function drawTemplateBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  template: WhiteboardTemplate
) {
  ctx.save();

  if (template === 'paper') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, width, height);

    // Subtle blueprint/paper dot grid
    ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
    const step = 28;
    for (let x = step; x < width; x += step) {
      for (let y = step; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // Dark Studio Base (#0e1015)
  ctx.fillStyle = '#0e1015';
  ctx.fillRect(0, 0, width, height);

  if (template === 'dark-grid') {
    ctx.fillStyle = 'rgba(161, 161, 170, 0.22)';
    const step = 26;
    for (let x = step; x < width; x += step) {
      for (let y = step; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (template === 'staff') {
    // 3 clean musical staves centered vertically with generous top/bottom margin for toolbar & HUD
    const marginX = Math.max(44, width * 0.06);
    const staffWidth = width - marginX * 2;
    const topStart = Math.max(88, height * 0.18);
    const bottomEnd = height - Math.max(82, height * 0.17);
    const usableH = Math.max(180, bottomEnd - topStart);
    const staffCount = usableH > 320 ? 3 : 2;
    const staffSpacing = usableH / staffCount;
    const lineGap = Math.max(10, Math.min(14, staffSpacing * 0.12));

    for (let s = 0; s < staffCount; s++) {
      const y0 = topStart + s * staffSpacing + 12;
      const staffHeight = lineGap * 4;

      // Left barline & right double barline
      ctx.strokeStyle = 'rgba(244, 244, 245, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(marginX, y0);
      ctx.lineTo(marginX, y0 + staffHeight);
      ctx.moveTo(marginX + staffWidth - 5, y0);
      ctx.lineTo(marginX + staffWidth - 5, y0 + staffHeight);
      ctx.stroke();

      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(marginX + staffWidth, y0);
      ctx.lineTo(marginX + staffWidth, y0 + staffHeight);
      ctx.stroke();

      // Measure dividers (4 bars per staff)
      ctx.strokeStyle = 'rgba(161, 161, 170, 0.22)';
      ctx.lineWidth = 1;
      for (let m = 1; m <= 3; m++) {
        const mx = marginX + (staffWidth / 4) * m;
        ctx.beginPath();
        ctx.moveTo(mx, y0);
        ctx.lineTo(mx, y0 + staffHeight);
        ctx.stroke();
      }

      // 5 horizontal staff lines
      ctx.strokeStyle = 'rgba(244, 244, 245, 0.32)';
      ctx.lineWidth = 1.1;
      for (let l = 0; l < 5; l++) {
        const ly = y0 + l * lineGap;
        ctx.beginPath();
        ctx.moveTo(marginX, ly);
        ctx.lineTo(marginX + staffWidth, ly);
        ctx.stroke();
      }

      // Subtle treble/bass clef glyph indicator
      ctx.fillStyle = 'rgba(249, 115, 22, 0.65)';
      ctx.font = `600 ${Math.round(lineGap * 3.1)}px "Plus Jakarta Sans", serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText(s === staffCount - 1 && staffCount > 1 ? '𝄢' : '𝄞', marginX + 10, y0 + staffHeight * 0.52);

      // Subtle bar number label
      ctx.fillStyle = 'rgba(161, 161, 170, 0.45)';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillText(`Compás ${s * 4 + 1}`, marginX, y0 - 12);
    }

    ctx.restore();
    return;
  }

  if (template === 'fretboard-piano') {
    const padX = Math.max(46, width * 0.06);
    const diagramW = width - padX * 2;
    const topMargin = Math.max(82, height * 0.16);
    const bottomMargin = Math.max(76, height * 0.15);
    const availH = Math.max(200, height - topMargin - bottomMargin);

    // --- TOP HALF: 12-FRET GUITAR FRETBOARD ---
    const fbY = topMargin + 14;
    const fbH = Math.min(148, availH * 0.42);
    const frets = 12;
    const strings = 6;
    const fretW = diagramW / frets;
    const stringGap = fbH / (strings - 1);

    // Label
    ctx.fillStyle = 'rgba(253, 186, 116, 0.78)';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('DIAPASÓN GUITARRA · 12 TRASTES (E A D G B e)', padX, fbY - 12);

    // Fretboard wood-tint slate box
    ctx.fillStyle = '#15171e';
    ctx.fillRect(padX, fbY, diagramW, fbH);
    ctx.strokeStyle = 'rgba(244, 244, 245, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(padX, fbY, diagramW, fbH);

    // Nut (Cejilla)
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(padX - 3, fbY, 5, fbH);

    // Frets + Fret numbers
    const inlayFrets = new Set([3, 5, 7, 9, 12]);
    for (let f = 1; f <= frets; f++) {
      const fx = padX + f * fretW;
      ctx.strokeStyle = 'rgba(244, 244, 245, 0.25)';
      ctx.lineWidth = f === 12 ? 2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(fx, fbY);
      ctx.lineTo(fx, fbY + fbH);
      ctx.stroke();

      // Inlay dots
      if (inlayFrets.has(f)) {
        const cx = fx - fretW / 2;
        ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
        if (f === 12) {
          ctx.beginPath();
          ctx.arc(cx, fbY + fbH * 0.3, 4.5, 0, Math.PI * 2);
          ctx.arc(cx, fbY + fbH * 0.7, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(cx, fbY + fbH * 0.5, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Fret number below
      ctx.fillStyle = 'rgba(161, 161, 170, 0.65)';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(f), fx - fretW / 2, fbY + fbH + 14);
    }

    // 6 Guitar strings (high e top -> low E bottom)
    const stringNames = ['e', 'B', 'G', 'D', 'A', 'E'];
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let s = 0; s < strings; s++) {
      const sy = fbY + s * stringGap;
      ctx.strokeStyle = 'rgba(244, 244, 245, 0.45)';
      ctx.lineWidth = 0.9 + s * 0.28;
      ctx.beginPath();
      ctx.moveTo(padX, sy);
      ctx.lineTo(padX + diagramW, sy);
      ctx.stroke();

      ctx.fillStyle = 'rgba(244, 244, 245, 0.75)';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(stringNames[s], padX - 10, sy);
    }

    // --- BOTTOM HALF: 2-OCTAVE PIANO KEYBOARD (C3 – B4 + C5) ---
    const pianoY = fbY + fbH + Math.max(38, availH * 0.13);
    const pianoH = Math.min(138, height - bottomMargin - pianoY);
    if (pianoH > 50) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(253, 186, 116, 0.78)';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText('TECLADO PIANO · 2 OCTAVAS (C3 – C5)', padX, pianoY - 10);

      const whiteNotes = [
        'C3', 'D', 'E', 'F', 'G', 'A', 'B',
        'C4', 'D', 'E', 'F', 'G', 'A', 'B',
        'C5',
      ];
      const whiteCount = whiteNotes.length;
      const whiteW = diagramW / whiteCount;

      // White keys
      for (let i = 0; i < whiteCount; i++) {
        const kx = padX + i * whiteW;
        ctx.fillStyle = '#e4e4e7';
        ctx.fillRect(kx, pianoY, whiteW - 1.5, pianoH);
        ctx.strokeStyle = '#27272a';
        ctx.lineWidth = 1;
        ctx.strokeRect(kx, pianoY, whiteW - 1.5, pianoH);

        // Key label at bottom
        ctx.fillStyle = whiteNotes[i].startsWith('C') ? '#ea580c' : '#52525b';
        ctx.font = whiteNotes[i].startsWith('C')
          ? '700 10px "JetBrains Mono", monospace'
          : '500 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(whiteNotes[i], kx + whiteW / 2, pianoY + pianoH - 8);
      }

      // Black keys (after C, D, F, G, A in each octave)
      const blackOffsets = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12];
      const blackW = whiteW * 0.62;
      const blackH = pianoH * 0.62;

      for (const idx of blackOffsets) {
        const bx = padX + (idx + 1) * whiteW - blackW / 2 - 0.75;
        ctx.fillStyle = '#14151a';
        ctx.fillRect(bx, pianoY, blackW, blackH);
        ctx.strokeStyle = '#3f3f46';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, pianoY, blackW, blackH);
      }
    }

    ctx.restore();
  }
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  start: WhiteboardPoint,
  end: WhiteboardPoint,
  color: string,
  size: number
) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return;

  const angle = Math.atan2(dy, dx);
  const headLen = Math.max(12, size * 3.4);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(end.x, end.y);
  ctx.lineTo(
    end.x - headLen * Math.cos(angle - Math.PI / 6.5),
    end.y - headLen * Math.sin(angle - Math.PI / 6.5)
  );
  ctx.lineTo(
    end.x - headLen * Math.cos(angle + Math.PI / 6.5),
    end.y - headLen * Math.sin(angle + Math.PI / 6.5)
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  el: Extract<WhiteboardElement, { kind: 'stroke' }>
) {
  if (el.points.length === 0) return;

  ctx.save();
  if (el.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.lineWidth = el.size * 4.5;
  } else if (el.tool === 'highlighter') {
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = el.color;
    ctx.lineWidth = el.size * 3.6;
  } else {
    ctx.strokeStyle = el.color;
    ctx.lineWidth = el.size;
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (el.points.length === 1) {
    ctx.beginPath();
    ctx.arc(el.points[0].x, el.points[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(el.points[0].x, el.points[0].y);

  for (let i = 1; i < el.points.length - 1; i++) {
    const midX = (el.points[i].x + el.points[i + 1].x) / 2;
    const midY = (el.points[i].y + el.points[i + 1].y) / 2;
    ctx.quadraticCurveTo(el.points[i].x, el.points[i].y, midX, midY);
  }
  const last = el.points[el.points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

function drawElement(ctx: CanvasRenderingContext2D, el: WhiteboardElement) {
  if (el.kind === 'stroke') {
    drawStroke(ctx, el);
  } else if (el.kind === 'arrow') {
    drawArrow(ctx, el.start, el.end, el.color, el.size);
  } else if (el.kind === 'text') {
    ctx.save();
    const fontSize = Math.round(14 + el.size * 1.9);
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", "Inter", sans-serif`;
    ctx.fillStyle = el.color;
    ctx.textBaseline = 'top';
    const lines = el.text.split('\n');
    lines.forEach((line, idx) => {
      ctx.fillText(line, el.x, el.y + idx * (fontSize * 1.25));
    });
    ctx.restore();
  }
}

export function StudioWhiteboard({
  role,
  elements,
  onChangeElements,
  template,
  onChangeTemplate,
  collaborativeEnabled,
  onToggleCollaborative,
  onSaveToSga,
}: StudioWhiteboardProps) {
  const [tool, setTool] = useState<WhiteboardTool>('pen');
  const [color, setColor] = useState<string>('#f97316');
  const [strokeSize, setStrokeSize] = useState<number>(5);

  // Direct text placement overlay
  const [pendingText, setPendingText] = useState<{
    x: number;
    y: number;
    value: string;
  } | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const laserCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);

  const [canvasDims, setCanvasDims] = useState({ width: 960, height: 540 });

  // Active interaction refs
  const isDrawingRef = useRef(false);
  const draftElementRef = useRef<WhiteboardElement | null>(null);
  const laserTrailRef = useRef<LaserPoint[]>([]);
  const laserRafRef = useRef<number | null>(null);

  const canDraw = role === 'host' || collaborativeEnabled;

  // Automatically pick high-contrast color when toggling White Paper if user is still on White Chalk
  const handleSelectTemplate = (next: WhiteboardTemplate) => {
    onChangeTemplate(next);
    if (next === 'paper' && color === '#f4f4f5') {
      setColor('#18181b');
    } else if (next !== 'paper' && color === '#18181b') {
      setColor('#f4f4f5');
    }
  };

  // Observe container size for crisp HiDPI rendering
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasDims({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Render background template layer
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvasDims.width * dpr;
    canvas.height = canvasDims.height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTemplateBackground(ctx, canvasDims.width, canvasDims.height, template);
  }, [canvasDims, template]);

  // Render committed + draft ink layer (isolated so eraser never affects template!)
  const renderInkLayer = useCallback(() => {
    const canvas = inkCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (
      canvas.width !== canvasDims.width * dpr ||
      canvas.height !== canvasDims.height * dpr
    ) {
      canvas.width = canvasDims.width * dpr;
      canvas.height = canvasDims.height * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvasDims.width, canvasDims.height);

    for (const el of elements) {
      drawElement(ctx, el);
    }
    if (draftElementRef.current) {
      drawElement(ctx, draftElementRef.current);
    }
  }, [canvasDims, elements]);

  useEffect(() => {
    renderInkLayer();
  }, [renderInkLayer]);

  // Focus text input automatically when clicking with Text tool
  useEffect(() => {
    if (pendingText && textInputRef.current) {
      textInputRef.current.focus();
    }
  }, [pendingText]);

  // Live fading orange laser pointer animation loop
  const ensureLaserLoop = useCallback(() => {
    if (laserRafRef.current !== null) return;

    const renderLaser = () => {
      const canvas = laserCanvasRef.current;
      if (!canvas) {
        laserRafRef.current = null;
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (
        canvas.width !== canvasDims.width * dpr ||
        canvas.height !== canvasDims.height * dpr
      ) {
        canvas.width = canvasDims.width * dpr;
        canvas.height = canvasDims.height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        laserRafRef.current = null;
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvasDims.width, canvasDims.height);

      const now = performance.now();
      const lifetimeMs = 850;
      const activePoints = laserTrailRef.current.filter(
        (p) => now - p.timestamp < lifetimeMs
      );
      laserTrailRef.current = activePoints;

      if (activePoints.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 1; i < activePoints.length; i++) {
          const p0 = activePoints[i - 1];
          const p1 = activePoints[i];
          const ageRatio = 1 - (now - p1.timestamp) / lifetimeMs;
          const alpha = Math.max(0, ageRatio);

          // Outer orange glow
          ctx.strokeStyle = `rgba(249, 115, 22, ${alpha * 0.45})`;
          ctx.lineWidth = 10 * alpha + 2;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Inner bright core
          ctx.strokeStyle = `rgba(255, 237, 213, ${alpha * 0.95})`;
          ctx.lineWidth = 3.5 * alpha + 1;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }

        // Tip beacon
        const head = activePoints[activePoints.length - 1];
        const headAlpha = Math.max(0, 1 - (now - head.timestamp) / lifetimeMs);
        ctx.beginPath();
        ctx.arc(head.x, head.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(249, 115, 22, ${headAlpha})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(head.x, head.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${headAlpha})`;
        ctx.fill();
      }

      if (activePoints.length > 0) {
        laserRafRef.current = requestAnimationFrame(renderLaser);
      } else {
        laserRafRef.current = null;
      }
    };

    laserRafRef.current = requestAnimationFrame(renderLaser);
  }, [canvasDims]);

  useEffect(() => {
    return () => {
      if (laserRafRef.current !== null) {
        cancelAnimationFrame(laserRafRef.current);
      }
    };
  }, []);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): WhiteboardPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const commitPendingText = () => {
    if (!pendingText) return;
    const trimmed = pendingText.value.trim();
    if (trimmed) {
      onChangeElements((prev) => [
        ...prev,
        {
          id: `txt-${Date.now()}`,
          kind: 'text',
          color,
          size: strokeSize,
          x: pendingText.x,
          y: pendingText.y,
          text: trimmed,
        },
      ]);
    }
    setPendingText(null);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw) return;
    const pt = getLocalPoint(e);

    if (tool === 'text') {
      if (pendingText) {
        commitPendingText();
      } else {
        setPendingText({ x: pt.x, y: pt.y, value: '' });
      }
      return;
    }

    if (pendingText) {
      commitPendingText();
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;

    if (tool === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, timestamp: performance.now() });
      ensureLaserLoop();
      return;
    }

    if (tool === 'arrow') {
      draftElementRef.current = {
        id: `arr-${Date.now()}`,
        kind: 'arrow',
        color,
        size: strokeSize,
        start: pt,
        end: pt,
      };
      renderInkLayer();
      return;
    }

    // Pen, Highlighter, or Eraser
    const pressureFactor =
      e.pointerType === 'pen' && e.pressure > 0 ? 0.65 + e.pressure * 0.7 : 1;
    draftElementRef.current = {
      id: `stk-${Date.now()}`,
      kind: 'stroke',
      tool,
      color,
      size: Number((strokeSize * pressureFactor).toFixed(2)),
      points: [pt],
    };
    renderInkLayer();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || !isDrawingRef.current) return;
    const pt = getLocalPoint(e);

    if (tool === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, timestamp: performance.now() });
      ensureLaserLoop();
      return;
    }

    const draft = draftElementRef.current;
    if (!draft) return;

    if (draft.kind === 'arrow') {
      draft.end = pt;
      renderInkLayer();
    } else if (draft.kind === 'stroke') {
      const prevPt = draft.points[draft.points.length - 1];
      if (!prevPt || Math.hypot(pt.x - prevPt.x, pt.y - prevPt.y) >= 1.8) {
        draft.points.push(pt);
        renderInkLayer();
      }
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const draft = draftElementRef.current;
    if (draft) {
      draftElementRef.current = null;
      onChangeElements((prev) => [...prev, draft]);
    }
  };

  const handleUndo = () => {
    onChangeElements((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    draftElementRef.current = null;
    setPendingText(null);
    onChangeElements([]);
  };

  // Export composite PNG (Template + Drawings) and push to SGA Class Material
  const handleSavePngToSga = () => {
    const out = document.createElement('canvas');
    const exportScale = 2;
    out.width = canvasDims.width * exportScale;
    out.height = canvasDims.height * exportScale;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(exportScale, 0, 0, exportScale, 0, 0);
    drawTemplateBackground(ctx, canvasDims.width, canvasDims.height, template);
    for (const el of elements) {
      drawElement(ctx, el);
    }

    // Subtle IDA footer stamp in exported PNG
    ctx.save();
    ctx.fillStyle =
      template === 'paper' ? 'rgba(24,24,27,0.45)' : 'rgba(244,244,245,0.45)';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      'IDA Live Studio · Clase 08 · Instituto de las Artes de Chile',
      canvasDims.width - 14,
      canvasDims.height - 12
    );
    ctx.restore();

    const dataUrl = out.toDataURL('image/png');
    const now = new Date();
    const stamp = `${String(now.getHours()).padStart(2, '0')}${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const fileName = `Pizarra_Estudio_Clase08_${stamp}.png`;
    const approxBytes = Math.round((dataUrl.length * 3) / 4);
    const sizeKb = Math.max(42, Math.round(approxBytes / 1024));

    // Trigger direct browser PNG download as well
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Attach to SGA Chat & Material sidebar
    onSaveToSga(dataUrl, fileName, sizeKb);

    setSavedNotice(
      `Pizarra exportada (${fileName}) y adjunta como material descargable de la Clase 08 en SGA.`
    );
    window.setTimeout(() => {
      setSavedNotice(null);
    }, 4200);
  };

  const renderTemplateIcon = (icon: 'grid' | 'music' | 'guitar' | 'paper') => {
    switch (icon) {
      case 'grid':
        return <Grid className="w-3.5 h-3.5" />;
      case 'music':
        return <Music className="w-3.5 h-3.5" />;
      case 'guitar':
        return <Guitar className="w-3.5 h-3.5" />;
      case 'paper':
        return <FileText className="w-3.5 h-3.5" />;
    }
  };

  const cursorClass = !canDraw
    ? 'cursor-not-allowed'
    : tool === 'text'
      ? 'cursor-text'
      : tool === 'eraser'
        ? 'cursor-cell'
        : 'cursor-crosshair';

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none overflow-hidden bg-[#0e1015]"
    >
      {/* Layer 1: Background Template Canvas */}
      <canvas
        ref={bgCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Layer 2: Persistent Ink Drawings Canvas */}
      <canvas
        ref={inkCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`absolute inset-0 w-full h-full touch-none ${cursorClass}`}
      />

      {/* Layer 3: Live Fading Orange Laser Trail Canvas */}
      <canvas
        ref={laserCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Direct On-Canvas Text Input Overlay */}
      {pendingText && canDraw && (
        <div
          className="absolute z-30 flex items-center gap-1.5"
          style={{
            left: Math.min(pendingText.x, Math.max(12, canvasDims.width - 230)),
            top: Math.min(pendingText.y, Math.max(12, canvasDims.height - 54)),
          }}
        >
          <input
            ref={textInputRef}
            type="text"
            value={pendingText.value}
            onChange={(e) =>
              setPendingText((prev) =>
                prev ? { ...prev, value: e.target.value } : null
              )
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitPendingText();
              } else if (e.key === 'Escape') {
                setPendingText(null);
              }
            }}
            onBlur={commitPendingText}
            placeholder="Ej: Dm9 → G13 · 112 BPM"
            className="px-2.5 py-1 rounded-md bg-[#111215]/95 border text-sm font-semibold shadow-xl focus:outline-none min-w-[190px]"
            style={{
              borderColor: 'var(--brand-primary)',
              color: template === 'paper' && color === '#f4f4f5' ? '#18181b' : color,
            }}
          />
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              commitPendingText();
            }}
            className="h-7 w-7 rounded-md flex items-center justify-center text-white shrink-0 cursor-pointer"
            style={{ backgroundColor: 'var(--brand-primary)' }}
            aria-label="Insertar texto"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TOP-CENTER / RIGHT FLOATING TEMPLATE & COLLABORATION BAR */}
      <div className="absolute top-14 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* 1-Click Arts & Music Templates */}
        <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-lg bg-[#111215]/92 backdrop-blur-md border border-[#27272a] shadow-lg">
          {TEMPLATES.map((tpl) => {
            const active = template === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                disabled={role !== 'host'}
                onClick={() => handleSelectTemplate(tpl.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                  role === 'host' ? 'cursor-pointer' : 'cursor-default opacity-80'
                } ${
                  active
                    ? 'text-white'
                    : 'text-[#a1a1aa] hover:text-white hover:bg-[#16181d]'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--brand-primary)' }
                    : undefined
                }
                title={tpl.label}
              >
                {renderTemplateIcon(tpl.icon)}
                <span className="hidden sm:inline">{tpl.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Right Actions: Collaborative Switch (Host) + Save to SGA Material */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {role === 'host' ? (
            <button
              type="button"
              onClick={onToggleCollaborative}
              className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap ${
                collaborativeEnabled
                  ? 'bg-[#10b981]/15 border-[#10b981]/45 text-[#34d399]'
                  : 'bg-[#111215]/92 border-[#27272a] text-[#d4d4d8] hover:border-[#3f3f46]'
              }`}
              title="Permitir que los estudiantes dibujen en la pizarra en vivo"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                Permitir dibujar a Estudiantes
              </span>
              <span className="font-mono-tech text-[10px] font-bold">
                {collaborativeEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          ) : (
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium backdrop-blur-md ${
                collaborativeEnabled
                  ? 'bg-[#10b981]/15 border-[#10b981]/40 text-[#34d399]'
                  : 'bg-[#111215]/92 border-[#27272a] text-[#a1a1aa]'
              }`}
            >
              {collaborativeEnabled ? (
                <Users className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span>
                {collaborativeEnabled
                  ? 'Modo Colaborativo Activo · Puedes dibujar'
                  : 'Solo lectura · El profesor controla la pizarra'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSavePngToSga}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold text-white shadow-lg transition-colors cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--brand-primary)',
              borderColor: 'var(--brand-primary)',
            }}
            title="Exportar lienzo como PNG y adjuntar automáticamente en Chat & Material SGA"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Guardar Pizarra en Material SGA</span>
          </button>
        </div>
      </div>

      {/* FLOATING LEFT STUDIO DRAWING TOOLBAR (#111215, border #27272a, active #f97316) */}
      <div className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-2 p-1.5 rounded-xl bg-[#111215]/95 backdrop-blur-md border border-[#27272a] shadow-2xl">
        {/* Tools */}
        <div className="flex flex-col gap-1">
          {[
            { id: 'pen' as WhiteboardTool, icon: PenTool, label: 'Lápiz libre suave' },
            {
              id: 'highlighter' as WhiteboardTool,
              icon: Highlighter,
              label: 'Destacador translúcido',
            },
            {
              id: 'arrow' as WhiteboardTool,
              icon: ArrowUpRight,
              label: 'Línea / Flecha',
            },
            {
              id: 'text' as WhiteboardTool,
              icon: Type,
              label: 'Texto directo en lienzo (acordes, fórmulas)',
            },
            {
              id: 'laser' as WhiteboardTool,
              icon: Sparkles,
              label: 'Puntero Láser en vivo (estela naranja)',
            },
            { id: 'eraser' as WhiteboardTool, icon: Eraser, label: 'Borrador' },
          ].map(({ id, icon: Icon, label }) => {
            const active = tool === id;
            return (
              <button
                key={id}
                type="button"
                disabled={!canDraw}
                onClick={() => setTool(id)}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                  canDraw ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'
                } ${
                  active
                    ? 'text-white shadow-sm'
                    : 'text-[#a1a1aa] hover:text-white hover:bg-[#16181d]'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--brand-primary)' }
                    : undefined
                }
                title={label}
                aria-label={label}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        <div className="w-6 h-px bg-[#27272a]" />

        {/* Quick Color Swatches */}
        <div className="flex flex-col items-center gap-1.5 py-0.5">
          {SWATCHES.map((swatch) => {
            const selected = color === swatch.hex;
            return (
              <button
                key={swatch.id}
                type="button"
                disabled={!canDraw}
                onClick={() => {
                  setColor(swatch.hex);
                  if (tool === 'eraser' || tool === 'laser') {
                    setTool('pen');
                  }
                }}
                className={`w-5 h-5 rounded-full border transition-transform ${
                  canDraw ? 'cursor-pointer hover:scale-110' : 'opacity-40'
                } ${selected ? 'scale-115 ring-2 ring-white/80' : 'border-[#3f3f46]'}`}
                style={{ backgroundColor: swatch.hex }}
                title={swatch.label}
                aria-label={`Color ${swatch.label}`}
              />
            );
          })}
        </div>

        <div className="w-6 h-px bg-[#27272a]" />

        {/* 3 Stroke Thicknesses */}
        <div className="flex flex-col items-center gap-1">
          {STROKE_SIZES.map((sz) => {
            const selected = strokeSize === sz.value;
            return (
              <button
                key={sz.id}
                type="button"
                disabled={!canDraw}
                onClick={() => setStrokeSize(sz.value)}
                className={`w-8 h-7 rounded-md flex items-center justify-center transition-colors ${
                  canDraw ? 'cursor-pointer' : 'opacity-40'
                } ${
                  selected
                    ? 'bg-[#27272a] text-white'
                    : 'text-[#a1a1aa] hover:bg-[#16181d]'
                }`}
                title={`Grosor ${sz.label}`}
                aria-label={`Grosor ${sz.label}`}
              >
                <span
                  className="rounded-full"
                  style={{
                    width: sz.dotSize,
                    height: sz.dotSize,
                    backgroundColor: selected ? 'var(--brand-primary)' : '#a1a1aa',
                  }}
                />
              </button>
            );
          })}
        </div>

        <div className="w-6 h-px bg-[#27272a]" />

        {/* Undo & Clear */}
        <div className="flex flex-col gap-1">
          <button
            type="button"
            disabled={!canDraw || elements.length === 0}
            onClick={handleUndo}
            className="w-9 h-8 rounded-lg flex items-center justify-center text-[#a1a1aa] hover:text-white hover:bg-[#16181d] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Deshacer último trazo"
            aria-label="Deshacer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canDraw || elements.length === 0}
            onClick={handleClear}
            className="w-9 h-8 rounded-lg flex items-center justify-center text-[#a1a1aa] hover:text-[#fca5a5] hover:bg-[#ef4444]/15 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Limpiar todo el lienzo"
            aria-label="Limpiar todo"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* SGA SAVE CONFIRMATION TOAST */}
      {savedNotice && (
        <div className="absolute bottom-16 right-4 z-30 max-w-sm rounded-xl bg-[#111215]/96 backdrop-blur-md border border-[#10b981]/45 px-3.5 py-2.5 shadow-2xl flex items-start gap-2.5">
          <Check className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
          <div className="text-xs text-[#f4f4f5] leading-snug">{savedNotice}</div>
        </div>
      )}
    </div>
  );
}
