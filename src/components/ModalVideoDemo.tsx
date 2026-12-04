import { X, PlayCircle } from 'lucide-react';

const YOUTUBE_VIDEO_ID = 'oHAMxC_BOU0';

interface ModalVideoDemoProps {
  abierto: boolean;
  onCerrar: () => void;
}

export function ModalVideoDemo({ abierto, onCerrar }: ModalVideoDemoProps) {
  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 p-4 backdrop-blur-sm"
      onClick={onCerrar}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-xl border border-[#E5E2DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#F8F7F4] px-4 py-3">
          <div className="flex items-center gap-2">
            <PlayCircle className="h-4 w-4 text-[#166534]" />
            <h3 className="text-sm font-semibold text-zinc-900">
              Cómo funciona Facturas a Excel
            </h3>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="rounded-md p-1 text-[#636059] transition hover:bg-[#E5E2DC]/60 hover:text-zinc-900"
            aria-label="Cerrar video"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="aspect-video w-full bg-zinc-950">
          <iframe
            src={`https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&rel=0`}
            title="Demo de Facturas a Excel"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
