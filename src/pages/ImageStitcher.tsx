import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { uploadImageToStorage } from '../lib/backend';
import { compressCanvas, CompressionResult } from '../lib/imageCompression';

interface LoadedImage {
  file: File;
  img: HTMLImageElement;
  dataUrl: string;
  name: string;
  width: number;
  height: number;
}

export const ImageStitcher: React.FC = () => {
  const { packages, updateQuestion } = useApp();

  const [sourceA, setSourceA] = useState<LoadedImage | null>(null);
  const [sourceB, setSourceB] = useState<LoadedImage | null>(null);

  // Controls
  const [overlapY, setOverlapY] = useState<number>(0);
  const [cropTopA, setCropTopA] = useState<number>(0);
  const [cropBottomA, setCropBottomA] = useState<number>(0);
  const [cropTopB, setCropTopB] = useState<number>(0);
  const [cropBottomB, setCropBottomB] = useState<number>(0);
  const [exportQuality, setExportQuality] = useState<number>(0.85);

  // Output & Upload State
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [compressionResult, setCompressionResult] = useState<CompressionResult | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Question selection for direct attachment
  const [selectedPkgId, setSelectedPkgId] = useState<string>('');
  const [selectedQId, setSelectedQId] = useState<string>('');
  const [attachTarget, setAttachTarget] = useState<'image_url' | 'discussion_image_url'>('discussion_image_url');
  const [attachSuccessMsg, setAttachSuccessMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputARef = useRef<HTMLInputElement | null>(null);
  const fileInputBRef = useRef<HTMLInputElement | null>(null);

  // Load an image file into state
  const handleFileLoad = (file: File, target: 'A' | 'B') => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const loaded: LoadedImage = {
          file,
          img,
          dataUrl,
          name: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
        };
        if (target === 'A') setSourceA(loaded);
        else setSourceB(loaded);
        setUploadedUrl(null);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Perform Canvas Stitching
  const renderStitchedCanvas = useCallback(async () => {
    if (!sourceA && !sourceB) {
      setCompressionResult(null);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Single source fallback
    if (sourceA && !sourceB) {
      const effH = Math.max(1, sourceA.height - cropTopA - cropBottomA);
      canvas.width = sourceA.width;
      canvas.height = effH;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        sourceA.img,
        0, cropTopA, sourceA.width, effH,
        0, 0, sourceA.width, effH
      );
      const res = await compressCanvas(canvas, { quality: exportQuality });
      setCompressionResult(res);
      return;
    }

    if (!sourceA && sourceB) {
      const effH = Math.max(1, sourceB.height - cropTopB - cropBottomB);
      canvas.width = sourceB.width;
      canvas.height = effH;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        sourceB.img,
        0, cropTopB, sourceB.width, effH,
        0, 0, sourceB.width, effH
      );
      const res = await compressCanvas(canvas, { quality: exportQuality });
      setCompressionResult(res);
      return;
    }

    if (sourceA && sourceB) {
      // Scale sourceB width to match sourceA width if different
      const targetWidth = sourceA.width;
      const scaleB = targetWidth / sourceB.width;

      const effHeightA = Math.max(1, sourceA.height - cropTopA - cropBottomA);
      const effHeightB = Math.max(1, (sourceB.height - cropTopB - cropBottomB) * scaleB);

      const totalHeight = Math.max(1, Math.round(effHeightA + effHeightB - overlapY));

      canvas.width = targetWidth;
      canvas.height = totalHeight;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Top Image (Source A)
      ctx.drawImage(
        sourceA.img,
        0, cropTopA, sourceA.width, effHeightA,
        0, 0, targetWidth, effHeightA
      );

      // Draw Bottom Image (Source B) with overlap offset
      const destY_B = Math.round(effHeightA - overlapY);
      ctx.drawImage(
        sourceB.img,
        0, cropTopB, sourceB.width, (sourceB.height - cropTopB - cropBottomB),
        0, destY_B, targetWidth, effHeightB
      );

      const res = await compressCanvas(canvas, { quality: exportQuality });
      setCompressionResult(res);
    }
  }, [sourceA, sourceB, overlapY, cropTopA, cropBottomA, cropTopB, cropBottomB, exportQuality]);

  useEffect(() => {
    renderStitchedCanvas();
  }, [renderStitchedCanvas]);

  // Upload to Cloud Storage
  const handleUploadToStorage = async () => {
    if (!compressionResult) return;

    setIsUploading(true);
    try {
      const fileName = `stitched_${Date.now()}.webp`;
      const res = await uploadImageToStorage(compressionResult.blob, fileName);
      if (res.error) throw new Error(res.error);
      setUploadedUrl(res.url);
    } catch (err: any) {
      alert(`Gagal mengunggah gambar: ${err?.message || err}`);
    } finally {
      setIsUploading(false);
    }
  };

  // Copy Markdown Link
  const handleCopyMarkdown = () => {
    if (!uploadedUrl) return;
    const md = `![Ilustrasi Pembahasan](${uploadedUrl})`;
    navigator.clipboard.writeText(md);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Direct Attach to Question in Bank Soal
  const handleAttachToQuestion = async () => {
    if (!uploadedUrl || !selectedQId) {
      alert('Pilih butir soal yang ingin dilampirkan gambar.');
      return;
    }

    try {
      if (attachTarget === 'image_url') {
        await updateQuestion(selectedQId, { image_url: uploadedUrl });
      } else {
        await updateQuestion(selectedQId, { discussion_image_url: uploadedUrl });
      }
      setAttachSuccessMsg('Gambar berhasil disematkan ke dalam butir soal!');
      setTimeout(() => setAttachSuccessMsg(null), 3000);
    } catch (err: any) {
      alert('Gagal menyematkan gambar ke soal: ' + err?.message);
    }
  };

  // Get question list for selected package
  const activePkg = packages.find((p) => p.id === selectedPkgId);
  const questionsInPkg = activePkg?.questions || [];

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-6">
      {/* Header */}
      <div className="card-util p-6 bg-surface-container-lowest border border-surface-border rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-2xl text-sky-brand">image</span>
            <h1 className="font-display-lg text-xl sm:text-2xl font-extrabold text-on-surface">
              Penggabung Gambar &amp; Kompresor WebP (Image Stitcher)
            </h1>
          </div>
          <p className="text-xs text-secondary leading-relaxed max-w-2xl">
            Gabungkan tangkapan layar soal / pembahasan panjang yang terpotong menjadi 1 gambar utuh beresolusi tinggi, dioptimasi otomatis ke WebP &lt;200KB untuk Bank Soal!
          </p>
        </div>

        <div className="flex items-center gap-2 text-status-success font-bold text-xs bg-green-50 dark:bg-green-950/30 px-3.5 py-2 rounded-xl border border-green-200 dark:border-green-800 shrink-0">
          <span className="material-symbols-outlined text-[18px]">verified</span>
          <span>WebP Auto-Optimizer</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Input Slots & Controls (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Source A (Top) */}
          <div className="card-util p-4 bg-surface-container-lowest border border-surface-border rounded-2xl space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-primary" />
                Gambar 1 (Bagian Atas / Soal)
              </span>
              {sourceA && (
                <button
                  type="button"
                  onClick={() => setSourceA(null)}
                  className="text-secondary hover:text-status-danger text-xs font-bold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">delete</span>
                  <span>Hapus</span>
                </button>
              )}
            </div>

            {sourceA ? (
              <div className="space-y-3">
                <div className="relative max-h-36 overflow-hidden rounded-xl border border-surface-border bg-black/5 flex items-center justify-center p-1">
                  <img src={sourceA.dataUrl} alt="Source A" className="max-h-32 object-contain" />
                </div>
                <div className="flex justify-between text-[11px] font-data-mono text-secondary">
                  <span className="truncate max-w-[180px]">{sourceA.name}</span>
                  <span>{sourceA.width} x {sourceA.height} px</span>
                </div>

                {/* Crop A Sliders */}
                <div className="grid grid-cols-2 gap-2 text-xs border-t border-surface-border pt-2">
                  <div>
                    <label className="text-[10px] text-secondary font-bold block mb-1">Pangkas Atas ({cropTopA}px)</label>
                    <input
                      type="range"
                      min={0}
                      max={Math.min(300, sourceA.height / 2)}
                      value={cropTopA}
                      onChange={(e) => setCropTopA(Number(e.target.value))}
                      className="w-full h-1 bg-surface-container rounded cursor-pointer accent-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-secondary font-bold block mb-1">Pangkas Bawah ({cropBottomA}px)</label>
                    <input
                      type="range"
                      min={0}
                      max={Math.min(300, sourceA.height / 2)}
                      value={cropBottomA}
                      onChange={(e) => setCropBottomA(Number(e.target.value))}
                      className="w-full h-1 bg-surface-container rounded cursor-pointer accent-primary"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputARef.current?.click()}
                className="border-2 border-dashed border-outline-variant hover:border-primary rounded-xl p-6 text-center cursor-pointer transition-colors space-y-1.5"
              >
                <span className="material-symbols-outlined text-3xl text-secondary">upload_file</span>
                <p className="text-xs font-bold text-on-surface">Pilih atau Drag Gambar Atas</p>
                <p className="text-[10px] text-secondary">PNG, JPG, WebP</p>
              </div>
            )}
            <input
              ref={fileInputARef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileLoad(e.target.files[0], 'A')}
            />
          </div>

          {/* Source B (Bottom) */}
          <div className="card-util p-4 bg-surface-container-lowest border border-surface-border rounded-2xl space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-secondary" />
                Gambar 2 (Bagian Bawah / Pilihan / Pembahasan)
              </span>
              {sourceB && (
                <button
                  type="button"
                  onClick={() => setSourceB(null)}
                  className="text-secondary hover:text-status-danger text-xs font-bold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">delete</span>
                  <span>Hapus</span>
                </button>
              )}
            </div>

            {sourceB ? (
              <div className="space-y-3">
                <div className="relative max-h-36 overflow-hidden rounded-xl border border-surface-border bg-black/5 flex items-center justify-center p-1">
                  <img src={sourceB.dataUrl} alt="Source B" className="max-h-32 object-contain" />
                </div>
                <div className="flex justify-between text-[11px] font-data-mono text-secondary">
                  <span className="truncate max-w-[180px]">{sourceB.name}</span>
                  <span>{sourceB.width} x {sourceB.height} px</span>
                </div>

                {/* Crop B Sliders */}
                <div className="grid grid-cols-2 gap-2 text-xs border-t border-surface-border pt-2">
                  <div>
                    <label className="text-[10px] text-secondary font-bold block mb-1">Pangkas Atas ({cropTopB}px)</label>
                    <input
                      type="range"
                      min={0}
                      max={Math.min(300, sourceB.height / 2)}
                      value={cropTopB}
                      onChange={(e) => setCropTopB(Number(e.target.value))}
                      className="w-full h-1 bg-surface-container rounded cursor-pointer accent-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-secondary font-bold block mb-1">Pangkas Bawah ({cropBottomB}px)</label>
                    <input
                      type="range"
                      min={0}
                      max={Math.min(300, sourceB.height / 2)}
                      value={cropBottomB}
                      onChange={(e) => setCropBottomB(Number(e.target.value))}
                      className="w-full h-1 bg-surface-container rounded cursor-pointer accent-primary"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputBRef.current?.click()}
                className="border-2 border-dashed border-outline-variant hover:border-primary rounded-xl p-6 text-center cursor-pointer transition-colors space-y-1.5"
              >
                <span className="material-symbols-outlined text-3xl text-secondary">upload_file</span>
                <p className="text-xs font-bold text-on-surface">Pilih atau Drag Gambar Bawah</p>
                <p className="text-[10px] text-secondary">PNG, JPG, WebP</p>
              </div>
            )}
            <input
              ref={fileInputBRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileLoad(e.target.files[0], 'B')}
            />
          </div>

          {/* Alignment & Overlap Sliders */}
          <div className="card-util p-4 bg-surface-container-lowest border border-surface-border rounded-2xl space-y-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface border-b border-surface-border pb-2">
              Pengaturan Sambungan &amp; Kualitas
            </h3>

            {/* Overlap Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-bold text-on-surface">Koreksi Tumpang Tindih (Overlap)</span>
                <span className="font-data-mono font-bold text-primary">{overlapY} px</span>
              </div>
              <input
                type="range"
                min={-50}
                max={150}
                value={overlapY}
                onChange={(e) => setOverlapY(Number(e.target.value))}
                className="w-full h-1.5 bg-surface-container rounded-lg cursor-pointer accent-primary"
              />
              <p className="text-[10px] text-secondary mt-1">
                Geser ke kanan jika terdapat teks yang berulang di sambungan gambar.
              </p>
            </div>

            {/* Quality Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-bold text-on-surface">Kualitas Kompresi WebP</span>
                <span className="font-data-mono font-bold text-primary">{Math.round(exportQuality * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.0}
                step={0.05}
                value={exportQuality}
                onChange={(e) => setExportQuality(Number(e.target.value))}
                className="w-full h-1.5 bg-surface-container rounded-lg cursor-pointer accent-primary"
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Stitched Preview & Export/Storage Actions (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="card-util p-6 bg-surface-container-lowest border border-surface-border rounded-2xl space-y-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">visibility</span>
                <h3 className="font-bold text-xs sm:text-sm uppercase tracking-wider text-on-surface">
                  Hasil Sambungan Gambar
                </h3>
              </div>

              {compressionResult && (
                <div className="flex items-center gap-2 text-xs font-data-mono font-bold">
                  <span className="text-secondary">{compressionResult.width}x{compressionResult.height}px</span>
                  <span className="px-2 py-0.5 rounded bg-surface-container border border-surface-border text-primary">
                    {compressionResult.sizeKB} KB (WebP)
                  </span>
                </div>
              )}
            </div>

            {/* Canvas Preview Area */}
            <div className="min-h-[360px] max-h-[500px] overflow-y-auto rounded-xl border border-surface-border bg-surface-container-low p-4 flex items-center justify-center relative">
              {/* Checkerboard backdrop for alpha */}
              <canvas
                ref={canvasRef}
                className="max-w-full h-auto shadow-md rounded-lg bg-white"
              />
              {!sourceA && !sourceB && (
                <div className="text-center space-y-2 p-6 text-secondary">
                  <span className="material-symbols-outlined text-4xl">photo_library</span>
                  <p className="text-xs">Unggah gambar di panel kiri untuk melihat pratinjau sambungan.</p>
                </div>
              )}
            </div>

            {/* Action Bar: Download & Upload to Cloud Storage */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <a
                href={compressionResult?.dataUrl || '#'}
                download={`stitched_${Date.now()}.webp`}
                className={`py-3 px-4 rounded-xl border border-surface-border text-center font-bold text-xs hover:bg-surface-container transition-colors flex items-center justify-center gap-2 ${
                  !compressionResult ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>Unduh WebP</span>
              </a>

              <button
                type="button"
                disabled={!compressionResult || isUploading}
                onClick={handleUploadToStorage}
                className="flex-1 py-3 px-5 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-surface-tint transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {isUploading ? 'sync' : 'cloud_upload'}
                </span>
                <span>{isUploading ? 'Mengunggah ke Storage...' : 'Simpan ke Cloud Storage'}</span>
              </button>
            </div>

            {/* Uploaded Output & Link Copier */}
            {uploadedUrl && (
              <div className="p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-xl space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-status-success flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    <span>Tersimpan di Cloud Storage!</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="px-3 py-1 bg-surface-container rounded-lg text-[11px] font-bold text-on-surface hover:bg-surface-container-high transition-colors flex items-center gap-1 border border-surface-border"
                  >
                    <span className="material-symbols-outlined text-[14px]">content_copy</span>
                    <span>{copiedLink ? 'Tersalin!' : 'Salin Markdown Link'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  readOnly
                  value={uploadedUrl}
                  className="w-full px-3 py-2 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface font-data-mono font-medium select-all"
                />

                {/* Direct Attach to Question in Bank Soal */}
                <div className="border-t border-green-200 dark:border-green-800/50 pt-3 space-y-2.5">
                  <span className="text-[11px] font-bold text-on-surface uppercase tracking-wider block">
                    Sempatkan Langsung ke Soal Bank Soal:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={selectedPkgId}
                      onChange={(e) => {
                        setSelectedPkgId(e.target.value);
                        setSelectedQId('');
                      }}
                      className="px-2.5 py-1.5 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface"
                    >
                      <option value="">-- Pilih Paket Soal --</option>
                      {packages.map((p) => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </select>

                    <select
                      value={selectedQId}
                      onChange={(e) => setSelectedQId(e.target.value)}
                      disabled={!selectedPkgId}
                      className="px-2.5 py-1.5 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface disabled:opacity-50"
                    >
                      <option value="">-- Pilih No. Soal --</option>
                      {questionsInPkg.map((q) => (
                        <option key={q.id} value={q.id}>
                          Soal #{q.question_number}: {q.text.substring(0, 30)}...
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={!selectedQId}
                      onClick={handleAttachToQuestion}
                      className="px-3 py-1.5 bg-primary text-on-primary rounded-lg font-bold text-xs hover:bg-surface-tint transition-colors disabled:opacity-50"
                    >
                      Sematkan Gambar
                    </button>
                  </div>
                  {attachSuccessMsg && (
                    <p className="text-xs font-bold text-status-success">{attachSuccessMsg}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
