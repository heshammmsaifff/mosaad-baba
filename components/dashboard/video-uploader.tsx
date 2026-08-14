"use client";

import { useRef, useState } from "react";
import { Video, Trash2, Upload } from "lucide-react";

interface VideoUploaderProps {
  existingUrl?: string | null;
  locale?: string;
}

export function VideoUploader({
  existingUrl,
  locale = "ar",
}: VideoUploaderProps) {
  const isAr = locale === "ar";
  const [videoUrl, setVideoUrl] = useState<string | null>(existingUrl || null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    // Check file size (e.g. limit to 50MB)
    if (selected.size > 50 * 1024 * 1024) {
      alert(
        isAr
          ? "حجم الفيديو يجب ألا يتعدى 50 ميجابايت"
          : "Video size must not exceed 50MB",
      );
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const blobUrl = URL.createObjectURL(selected);
    setFile(selected);
    setPreviewUrl(blobUrl);

    // Sync file to hidden input via DataTransfer
    if (fileInputRef.current) {
      const dt = new DataTransfer();
      dt.items.add(selected);
      fileInputRef.current.files = dt.files;
    }
  };

  const handleRemove = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setVideoUrl(null);
    setPreviewUrl(null);
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const activeSrc = previewUrl || videoUrl;

  return (
    <div className="flex flex-col gap-3">
      {/* Hidden input for keeping existing uploaded video */}
      <input
        type="hidden"
        name="kept_video_url"
        value={!file && videoUrl ? videoUrl : ""}
      />

      {/* Hidden file input for newly selected video */}
      <input
        type="file"
        name="newVideo"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        className="hidden"
        ref={fileInputRef}
        readOnly
      />

      {activeSrc ? (
        <div className="relative overflow-hidden rounded-sharp border border-brand-secondary/20 bg-black/5 p-2 max-w-sm">
          <video
            src={activeSrc}
            controls
            className="w-full aspect-video rounded-sharp object-cover bg-black"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs text-brand-text/70 font-medium">
              <Video size={14} className="text-brand-primary" />
              {file
                ? isAr
                  ? `فيديو جديد (${(file.size / (1024 * 1024)).toFixed(1)} ميجا)`
                  : `New video (${(file.size / (1024 * 1024)).toFixed(1)} MB)`
                : isAr
                  ? "فيديو المنتج الحالي"
                  : "Current product video"}
            </span>
            <button
              type="button"
              onClick={handleRemove}
              className="flex items-center gap-1 rounded-sharp bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-500/20 transition-colors"
            >
              <Trash2 size={12} />
              {isAr ? "حذف الفيديو" : "Remove video"}
            </button>
          </div>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-2 self-start rounded-md border-2 border-dashed border-brand-secondary/30 px-4 py-2.5 text-sm font-medium text-brand-secondary transition-colors hover:border-brand-primary hover:text-brand-primary">
          <Upload size={16} />
          {isAr ? "رفع فيديو للمنتج (اختياري - 1 كحد أقصى)" : "Upload product video (Optional - 1 max)"}
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/*"
            className="sr-only"
            onChange={handleSelect}
          />
        </label>
      )}
    </div>
  );
}
