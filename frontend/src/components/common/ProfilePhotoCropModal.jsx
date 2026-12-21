import { useEffect, useRef, useState } from 'react';
import { GlassButton, GlassModal } from '../glass';

export function ProfilePhotoCropModal({ open, file, onClose, onConfirm, uploading = false }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  useEffect(() => {
    if (!open || !file) return undefined;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      drawCanvas(img, 1, { x: 0, y: 0 });
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [open, file]);

  const drawCanvas = (img, z, off) => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    const baseScale = Math.max(size / img.width, size / img.height);
    const scale = baseScale * z;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const x = (size - drawW) / 2 + off.x;
    const y = (size - drawH) / 2 + off.y;
    ctx.drawImage(img, x, y, drawW, drawH);
  };

  useEffect(() => {
    if (imgRef.current) drawCanvas(imgRef.current, zoom, offset);
  }, [zoom, offset]);

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (blob && onConfirm) onConfirm(blob);
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title="Crop Profile Picture"
      subtitle="Drag to reposition and use the slider to zoom."
      maxWidth="max-w-md"
      footer={
        <>
          <GlassButton variant="secondary" onClick={onClose}>Cancel</GlassButton>
          <GlassButton loading={uploading} onClick={handleSave}>Save Photo</GlassButton>
        </>
      }
    >
      <div className="flex flex-col items-center gap-4">
        <div
          className="relative w-64 h-64 rounded-full overflow-hidden border-2 cursor-move select-none shadow-lg"
          style={{ borderColor: 'var(--glass-border)' }}
          onPointerDown={(e) => {
            setDragging(true);
            dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            setOffset({
              x: dragStart.current.ox + (e.clientX - dragStart.current.x),
              y: dragStart.current.oy + (e.clientY - dragStart.current.y),
            });
          }}
          onPointerUp={() => setDragging(false)}
        >
          <canvas ref={canvasRef} width={320} height={320} className="w-full h-full" />
        </div>
        <div className="w-full px-4">
          <label className="text-xs font-semibold flex justify-between mb-1" style={{ color: 'var(--text-secondary)' }}>
            <span>Zoom</span>
            <span>{zoom.toFixed(1)}×</span>
          </label>
          <input
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>
      </div>
    </GlassModal>
  );
}
