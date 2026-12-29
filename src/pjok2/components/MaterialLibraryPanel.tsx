import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FileUp,
  Film,
  Image as ImageIcon,
  Link2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { SportId } from '../types/pjok';
import {
  addMaterialItem,
  deleteMaterialItem,
  detectMaterialKind,
  formatFileSize,
  listMaterialsBySport,
  type MaterialFileKind,
  type StoredMaterialItem,
} from '../lib/materialLibraryStorage';

interface MaterialLibraryPanelProps {
  sportId: SportId;
  sportName: string;
  topicOptions: string[];
  defaultTopic?: string;
  onCountChange?: () => void;
}

const ACCEPT_ATTR =
  'image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.odt,.odp,.rtf';

function getKindMeta(kind: MaterialFileKind) {
  if (kind === 'image') {
    return { label: 'Foto', badge: 'bg-sky-100 text-sky-800', Icon: ImageIcon };
  }
  if (kind === 'video') {
    return { label: 'Video', badge: 'bg-purple-100 text-purple-800', Icon: Film };
  }
  if (kind === 'pdf') {
    return { label: 'PDF', badge: 'bg-rose-100 text-rose-800', Icon: FileText };
  }
  if (kind === 'doc') {
    return { label: 'Dokumen', badge: 'bg-blue-100 text-blue-800', Icon: FileSpreadsheet };
  }
  if (kind === 'note') {
    return { label: 'Catatan / Tautan', badge: 'bg-amber-100 text-amber-800', Icon: Link2 };
  }
  return { label: 'Berkas', badge: 'bg-slate-200 text-slate-800', Icon: FileUp };
}

export function MaterialLibraryPanel({
  sportId,
  sportName,
  topicOptions,
  defaultTopic,
  onCountChange,
}: MaterialLibraryPanelProps) {
  const [items, setItems] = useState<StoredMaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [filterTopic, setFilterTopic] = useState<string>('ALL');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Upload form state
  const [title, setTitle] = useState('');
  const [topicTag, setTopicTag] = useState(defaultTopic || 'Umum');
  const [description, setDescription] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Preview lightbox modal
  const [previewItem, setPreviewItem] = useState<StoredMaterialItem | null>(null);

  // Object URLs map (revoked cleanly on change/unmount)
  const blobUrls = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (item.blob) {
        map.set(item.id, URL.createObjectURL(item.blob));
      }
    }
    return map;
  }, [items]);

  useEffect(() => {
    return () => {
      blobUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [blobUrls]);

  const reload = async () => {
    setLoading(true);
    const list = await listMaterialsBySport(sportId);
    setItems(list);
    setLoading(false);
  };

  useEffect(() => {
    setFilterTopic('ALL');
    setTopicTag(defaultTopic || 'Umum');
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sportId]);

  const filteredItems = useMemo(() => {
    if (filterTopic === 'ALL') return items;
    return items.filter((it) => it.topicTag === filterTopic);
  }, [items, filterTopic]);

  const handleFileChange = (file: File | null) => {
    setSelectedFile(file);
    setErrorMsg(null);
    if (file && !title.trim()) {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      setTitle(cleanName);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setExternalUrl('');
    setSelectedFile(null);
    setTopicTag(defaultTopic || 'Umum');
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !description.trim() && !externalUrl.trim()) {
      setErrorMsg('Pilih berkas (foto/video/PDF/DOC), isi catatan, atau masukkan tautan.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Judul materi wajib diisi.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const kind = detectMaterialKind(selectedFile);
      const item: StoredMaterialItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        sportId,
        topicTag: topicTag || 'Umum',
        title: title.trim(),
        description: description.trim(),
        kind,
        fileName: selectedFile?.name,
        mimeType: selectedFile?.type,
        fileSize: selectedFile?.size,
        blob: selectedFile ?? undefined,
        externalUrl: externalUrl.trim() || undefined,
        createdAt: Date.now(),
      };
      await addMaterialItem(item);
      await reload();
      onCountChange?.();
      resetForm();
      setFormOpen(false);
    } catch {
      setErrorMsg('Gagal menyimpan berkas. Pastikan ukuran berkas tidak melebihi ruang penyimpanan perangkat.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteMaterialItem(id);
    if (previewItem?.id === id) setPreviewItem(null);
    await reload();
    onCountChange?.();
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#131A4D]">
            Pustaka Berkas &amp; Media Guru · {sportName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Unggah foto, video, PDF, Word (DOC/DOCX), PPT, atau catatan tambahan. Tersimpan permanen di perangkat ini.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormOpen((v) => !v);
            setErrorMsg(null);
          }}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#131A4D] hover:bg-[#1E2B7A] text-white text-xs sm:text-sm font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          {formOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4 text-[#FACC15]" />}
          <span>{formOpen ? 'Tutup Form' : 'Upload Berkas / Materi'}</span>
        </button>
      </div>

      {/* Upload / Add Form */}
      {formOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white border-2 border-[#131A4D]/20 rounded-2xl p-5 space-y-4 shadow-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-700">Judul Materi *</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Video Teknik Lari F1 SD"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#131A4D] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-700">Kelompok Materi</span>
              <select
                value={topicTag}
                onChange={(e) => setTopicTag(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900 bg-white focus:border-[#131A4D] focus:outline-none"
              >
                <option value="Umum">Umum ({sportName})</option>
                {topicOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700">
              Pilih Berkas (Foto, Video, PDF, DOC/DOCX, PPT, XLS, TXT)
            </span>
            <label className="flex flex-col sm:flex-row items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#131A4D] bg-slate-50 px-4 py-5 cursor-pointer transition-colors">
              <Upload className="w-6 h-6 text-[#131A4D] shrink-0" />
              <div className="text-center sm:text-left min-w-0">
                <p className="text-sm font-bold text-[#131A4D] truncate">
                  {selectedFile ? selectedFile.name : 'Klik untuk memilih foto, video, PDF, atau dokumen'}
                </p>
                <p className="text-xs text-slate-500">
                  {selectedFile
                    ? `${getKindMeta(detectMaterialKind(selectedFile)).label} · ${formatFileSize(selectedFile.size)}`
                    : 'Mendukung JPG, PNG, MP4, WebM, PDF, DOC, DOCX, PPT, PPTX, dll.'}
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPT_ATTR}
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-700">Catatan / Ringkasan Guru</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tambahkan penjelasan singkat atau langkah pembelajaran..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-[#131A4D] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-700">Tautan Eksternal (Opsional)</span>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://youtube.com/... atau Google Drive"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#131A4D] focus:outline-none"
              />
              <span className="text-[11px] text-slate-500 block">
                Cocok untuk menautkan video YouTube/Drive berukuran sangat besar.
              </span>
            </label>
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setFormOpen(false);
              }}
              className="min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] text-xs font-extrabold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan ke Pustaka'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      {items.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterTopic('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
              filterTopic === 'ALL'
                ? 'bg-[#131A4D] text-[#FACC15]'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Semua ({items.length})
          </button>
          {['Umum', ...topicOptions].map((tag) => {
            const count = items.filter((i) => i.topicTag === tag).length;
            if (count === 0) return null;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setFilterTopic(tag)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                  filterTopic === tag
                    ? 'bg-[#131A4D] text-[#FACC15]'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tag} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Grid of Uploaded Cards */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Memuat pustaka materi...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
          <Upload className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            Belum ada berkas guru yang diunggah untuk {sportName}
          </p>
          <p className="text-xs text-slate-500">
            Klik tombol <strong>Upload Berkas / Materi</strong> di atas untuk menambahkan foto, video, PDF, DOC, atau tautan pembelajaran.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const meta = getKindMeta(item.kind);
            const url = blobUrls.get(item.id);
            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm"
              >
                {/* Media Preview */}
                {item.kind === 'image' && url ? (
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="block w-full aspect-video bg-slate-100 overflow-hidden cursor-pointer"
                  >
                    <img
                      src={url}
                      alt={item.title}
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform"
                    />
                  </button>
                ) : item.kind === 'video' && url ? (
                  <div className="w-full aspect-video bg-slate-950">
                    <video
                      src={url}
                      controls
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-full h-24 bg-slate-50 border-b border-slate-100 flex items-center justify-center gap-3 px-4">
                    <meta.Icon className="w-8 h-8 text-[#131A4D] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#131A4D] truncate">
                        {item.fileName || meta.label}
                      </p>
                      {item.fileSize ? (
                        <p className="text-[11px] text-slate-500">{formatFileSize(item.fileSize)}</p>
                      ) : null}
                    </div>
                  </div>
                )}

                <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${meta.badge}`}>
                        {meta.label}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 truncate">
                        {item.topicTag}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 line-clamp-2">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(item.kind === 'image' || item.kind === 'pdf' || item.kind === 'video') && url && (
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#131A4D] text-white text-[11px] font-bold hover:bg-[#1E2B7A] cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Buka</span>
                        </button>
                      )}
                      {url && (
                        <a
                          href={url}
                          download={item.fileName || item.title}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-bold hover:bg-slate-200"
                        >
                          <Download className="w-3 h-3" />
                          <span>Unduh</span>
                        </a>
                      )}
                      {item.externalUrl && (
                        <a
                          href={item.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-[11px] font-bold hover:bg-amber-200"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Tautan</span>
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      title="Hapus materi"
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Fullscreen Preview Lightbox for Image / Video / PDF */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative w-full max-w-5xl max-h-[90vh] bg-white rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#131A4D] text-white">
              <div className="min-w-0">
                <h3 className="font-display text-sm sm:text-base font-bold truncate">
                  {previewItem.title}
                </h3>
                <p className="text-[11px] text-slate-300 truncate">
                  {previewItem.topicTag}
                  {previewItem.fileName ? ` · ${previewItem.fileName}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 bg-slate-900 flex items-center justify-center overflow-auto">
              {previewItem.kind === 'image' && blobUrls.get(previewItem.id) && (
                <img
                  src={blobUrls.get(previewItem.id)}
                  alt={previewItem.title}
                  className="max-w-full max-h-[78vh] object-contain"
                />
              )}
              {previewItem.kind === 'video' && blobUrls.get(previewItem.id) && (
                <video
                  src={blobUrls.get(previewItem.id)}
                  controls
                  autoPlay
                  className="max-w-full max-h-[78vh] w-full"
                />
              )}
              {previewItem.kind === 'pdf' && blobUrls.get(previewItem.id) && (
                <iframe
                  src={blobUrls.get(previewItem.id)}
                  title={previewItem.title}
                  className="w-full h-[78vh] bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
