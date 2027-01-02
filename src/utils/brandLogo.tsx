import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export const DEFAULT_BRAND_LOGO_URL = "/assets/aistudio/logo-lentera-persegi-ukir_82680b5e.png";
export const DEFAULT_BOOT_LOGO_URL = "/assets/lentera-logo-boot.webp";
export const DEFAULT_LOADING_VIDEO_URL = "/assets/aistudio/loading-kucing_dabe81b8.mp4";
export const DEFAULT_SPLASH_VIDEO_URL = "/assets/lentera-splash-default.mp4";
export const MAX_BRAND_LOGO_BYTES = 2 * 1024 * 1024;
export const MAX_LOADING_VIDEO_BYTES = 5 * 1024 * 1024;

export const ALLOWED_BRAND_LOGO_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export const ALLOWED_LOADING_VIDEO_MIMES = new Set(["video/mp4"]);

export interface BrandLogoState {
  logoUrl: string;
  hasCustomLogo: boolean;
  updatedAt: string;
  updatedBy: string;
  loadingVideoUrl: string;
  hasCustomLoadingVideo: boolean;
  loadingVideoUpdatedAt: string;
  loadingVideoUpdatedBy: string;
  splashVideoUrl: string;
  hasCustomSplashVideo: boolean;
  splashVideoUpdatedAt: string;
  splashVideoUpdatedBy: string;
  splashVideoLoaded: boolean;
  loading: boolean;
  refreshLogo: () => Promise<void>;
  refreshLoadingVideo: () => Promise<void>;
  refreshSplashVideo: () => Promise<void>;
  uploadLogo: (authToken: string, file: File) => Promise<string>;
  resetLogo: (authToken: string) => Promise<string>;
  uploadLoadingVideo: (authToken: string, file: File) => Promise<string>;
  resetLoadingVideo: (authToken: string) => Promise<string>;
  uploadSplashVideo: (authToken: string, file: File) => Promise<string>;
  resetSplashVideo: (authToken: string) => Promise<string>;
}

/**
 * Only permit same-origin bundled asset paths or our dedicated logo image route.
 */
export function safeBrandLogoUrl(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_BRAND_LOGO_URL;
  const trimmed = raw.trim();
  if (trimmed === DEFAULT_BRAND_LOGO_URL) return DEFAULT_BRAND_LOGO_URL;
  if (/^\/api\/brand\/logo\/image(\?v=\d{1,16})?$/.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_BRAND_LOGO_URL;
}

/**
 * Only permit the bundled MP4 asset or our dedicated loading video streaming route.
 */
export function safeLoadingVideoUrl(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_LOADING_VIDEO_URL;
  const trimmed = raw.trim();
  if (trimmed === DEFAULT_LOADING_VIDEO_URL) return DEFAULT_LOADING_VIDEO_URL;
  if (/^\/api\/brand\/loading-video\/file(\?v=\d{1,16})?$/.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_LOADING_VIDEO_URL;
}

/**
 * Only permit the bundled default splash MP4 or our dedicated first-time splash video streaming route.
 */
export function safeSplashVideoUrl(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_SPLASH_VIDEO_URL;
  const trimmed = raw.trim();
  if (trimmed === DEFAULT_SPLASH_VIDEO_URL) return DEFAULT_SPLASH_VIDEO_URL;
  if (/^\/api\/brand\/splash-video\/file(\?v=\d{1,16})?$/.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_SPLASH_VIDEO_URL;
}

function syncFaviconLinks(href: string): void {
  if (typeof document === "undefined") return;
  const safeHref = safeBrandLogoUrl(href);
  const ensureLink = (rel: string) => {
    let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (!el) {
      el = document.createElement("link");
      el.rel = rel;
      document.head.appendChild(el);
    }
    el.href = safeHref;
    if (safeHref === DEFAULT_BRAND_LOGO_URL) {
      el.type = "image/png";
    } else {
      el.removeAttribute("type");
    }
  };
  ensureLink("icon");
  ensureLink("apple-touch-icon");
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Gagal membaca file media."));
    };
    reader.onerror = () => reject(new Error("Gagal membaca file media."));
    reader.readAsDataURL(file);
  });
}

const BrandLogoContext = createContext<BrandLogoState>({
  logoUrl: DEFAULT_BRAND_LOGO_URL,
  hasCustomLogo: false,
  updatedAt: "",
  updatedBy: "",
  loadingVideoUrl: DEFAULT_LOADING_VIDEO_URL,
  hasCustomLoadingVideo: false,
  loadingVideoUpdatedAt: "",
  loadingVideoUpdatedBy: "",
  splashVideoUrl: DEFAULT_SPLASH_VIDEO_URL,
  hasCustomSplashVideo: false,
  splashVideoUpdatedAt: "",
  splashVideoUpdatedBy: "",
  splashVideoLoaded: false,
  loading: false,
  refreshLogo: async () => {},
  refreshLoadingVideo: async () => {},
  refreshSplashVideo: async () => {},
  uploadLogo: async () => "Logo berhasil diperbarui.",
  resetLogo: async () => "Logo dikembalikan ke bawaan.",
  uploadLoadingVideo: async () => "Video loading berhasil diperbarui.",
  resetLoadingVideo: async () => "Video loading dikembalikan ke bawaan.",
  uploadSplashVideo: async () => "Video pembuka awal berhasil diperbarui.",
  resetSplashVideo: async () => "Video pembuka awal dikembalikan ke bawaan Lentera Guru.",
});

export const BrandLogoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [logoUrl, setLogoUrl] = useState<string>(DEFAULT_BRAND_LOGO_URL);
  const [hasCustomLogo, setHasCustomLogo] = useState(false);
  const [updatedAt, setUpdatedAt] = useState("");
  const [updatedBy, setUpdatedBy] = useState("");

  const [loadingVideoUrl, setLoadingVideoUrl] = useState<string>(DEFAULT_LOADING_VIDEO_URL);
  const [hasCustomLoadingVideo, setHasCustomLoadingVideo] = useState(false);
  const [loadingVideoUpdatedAt, setLoadingVideoUpdatedAt] = useState("");
  const [loadingVideoUpdatedBy, setLoadingVideoUpdatedBy] = useState("");

  const [splashVideoUrl, setSplashVideoUrl] = useState<string>(DEFAULT_SPLASH_VIDEO_URL);
  const [hasCustomSplashVideo, setHasCustomSplashVideo] = useState(false);
  const [splashVideoUpdatedAt, setSplashVideoUpdatedAt] = useState("");
  const [splashVideoUpdatedBy, setSplashVideoUpdatedBy] = useState("");
  const [splashVideoLoaded, setSplashVideoLoaded] = useState(false);

  const [loading, setLoading] = useState(true);

  const applyLogoMeta = useCallback(
    (meta: { logoUrl?: unknown; hasCustomLogo?: unknown; updatedAt?: unknown; updatedBy?: unknown }) => {
      const nextUrl = safeBrandLogoUrl(meta.logoUrl);
      const custom = Boolean(meta.hasCustomLogo) && nextUrl !== DEFAULT_BRAND_LOGO_URL;
      setLogoUrl(nextUrl);
      setHasCustomLogo(custom);
      setUpdatedAt(typeof meta.updatedAt === "string" ? meta.updatedAt : "");
      setUpdatedBy(typeof meta.updatedBy === "string" ? meta.updatedBy : "");
      syncFaviconLinks(nextUrl);
    },
    []
  );

  const applyVideoMeta = useCallback(
    (meta: { videoUrl?: unknown; hasCustomVideo?: unknown; updatedAt?: unknown; updatedBy?: unknown }) => {
      const nextUrl = safeLoadingVideoUrl(meta.videoUrl);
      const custom = Boolean(meta.hasCustomVideo) && nextUrl !== DEFAULT_LOADING_VIDEO_URL;
      setLoadingVideoUrl(nextUrl);
      setHasCustomLoadingVideo(custom);
      setLoadingVideoUpdatedAt(typeof meta.updatedAt === "string" ? meta.updatedAt : "");
      setLoadingVideoUpdatedBy(typeof meta.updatedBy === "string" ? meta.updatedBy : "");
    },
    []
  );

  const applySplashMeta = useCallback(
    (meta: { videoUrl?: unknown; hasCustomVideo?: unknown; updatedAt?: unknown; updatedBy?: unknown }) => {
      const nextUrl = safeSplashVideoUrl(meta.videoUrl);
      const custom = Boolean(meta.hasCustomVideo) && nextUrl !== DEFAULT_SPLASH_VIDEO_URL;
      setSplashVideoUrl(nextUrl);
      setHasCustomSplashVideo(custom);
      setSplashVideoUpdatedAt(typeof meta.updatedAt === "string" ? meta.updatedAt : "");
      setSplashVideoUpdatedBy(typeof meta.updatedBy === "string" ? meta.updatedBy : "");
    },
    []
  );

  const refreshLogo = useCallback(async () => {
    try {
      const res = await fetch("/api/brand/logo", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        applyLogoMeta(data);
      }
    } catch {
      // Keep default logo quietly if server metadata cannot be fetched
    } finally {
      setLoading(false);
    }
  }, [applyLogoMeta]);

  const refreshLoadingVideo = useCallback(async () => {
    try {
      const res = await fetch("/api/brand/loading-video", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        applyVideoMeta(data);
      }
    } catch {
      // Keep default video quietly if server metadata cannot be fetched
    }
  }, [applyVideoMeta]);

  const refreshSplashVideo = useCallback(async () => {
    try {
      const res = await fetch("/api/brand/splash-video", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        applySplashMeta(data);
      }
    } catch {
      // Keep default lightweight logo splash if metadata cannot be fetched
    } finally {
      setSplashVideoLoaded(true);
    }
  }, [applySplashMeta]);

  useEffect(() => {
    syncFaviconLinks(DEFAULT_BRAND_LOGO_URL);
    void Promise.all([refreshLogo(), refreshLoadingVideo(), refreshSplashVideo()]);
  }, [refreshLogo, refreshLoadingVideo, refreshSplashVideo]);

  const uploadLogo = useCallback(
    async (authToken: string, file: File): Promise<string> => {
      if (!ALLOWED_BRAND_LOGO_MIMES.has(file.type)) {
        throw new Error("Format file tidak didukung. Gunakan gambar PNG, JPG, atau WebP.");
      }
      if (file.size <= 0 || file.size > MAX_BRAND_LOGO_BYTES) {
        throw new Error("Ukuran file logo maksimal 2 MB.");
      }
      const dataUrl = await readFileAsDataUrl(file);
      const res = await fetch("/api/admin/brand/logo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Gagal mengunggah logo aplikasi.");
      }
      applyLogoMeta(data);
      return typeof data.message === "string" ? data.message : "Logo aplikasi berhasil diperbarui.";
    },
    [applyLogoMeta]
  );

  const resetLogo = useCallback(
    async (authToken: string): Promise<string> => {
      const res = await fetch("/api/admin/brand/logo", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Gagal mengembalikan logo bawaan.");
      }
      applyLogoMeta(data);
      return typeof data.message === "string"
        ? data.message
        : "Logo dikembalikan ke logo bawaan.";
    },
    [applyLogoMeta]
  );

  const uploadLoadingVideo = useCallback(
    async (authToken: string, file: File): Promise<string> => {
      if (!ALLOWED_LOADING_VIDEO_MIMES.has(file.type)) {
        throw new Error("Format file tidak didukung. Gunakan video MP4.");
      }
      if (file.size <= 0 || file.size > MAX_LOADING_VIDEO_BYTES) {
        throw new Error("Ukuran video MP4 maksimal 5 MB.");
      }
      const dataUrl = await readFileAsDataUrl(file);
      const res = await fetch("/api/admin/brand/loading-video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Gagal mengunggah video loading.");
      }
      applyVideoMeta(data);
      return typeof data.message === "string"
        ? data.message
        : "Video loading berhasil diperbarui.";
    },
    [applyVideoMeta]
  );

  const resetLoadingVideo = useCallback(
    async (authToken: string): Promise<string> => {
      const res = await fetch("/api/admin/brand/loading-video", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Gagal mengembalikan video loading bawaan.");
      }
      applyVideoMeta(data);
      return typeof data.message === "string"
        ? data.message
        : "Video loading dikembalikan ke bawaan.";
    },
    [applyVideoMeta]
  );

  const uploadSplashVideo = useCallback(
    async (authToken: string, file: File): Promise<string> => {
      if (!ALLOWED_LOADING_VIDEO_MIMES.has(file.type)) {
        throw new Error("Format file tidak didukung. Gunakan video MP4.");
      }
      if (file.size <= 0 || file.size > MAX_LOADING_VIDEO_BYTES) {
        throw new Error("Ukuran video MP4 maksimal 5 MB.");
      }
      const dataUrl = await readFileAsDataUrl(file);
      const res = await fetch("/api/admin/brand/splash-video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Gagal mengunggah video pembuka awal.");
      }
      applySplashMeta(data);
      return typeof data.message === "string"
        ? data.message
        : "Video pembuka awal berhasil diperbarui.";
    },
    [applySplashMeta]
  );

  const resetSplashVideo = useCallback(
    async (authToken: string): Promise<string> => {
      const res = await fetch("/api/admin/brand/splash-video", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Gagal menghapus video pembuka awal.");
      }
      applySplashMeta(data);
      return typeof data.message === "string"
        ? data.message
        : "Video pembuka awal dikembalikan ke bawaan Lentera Guru.";
    },
    [applySplashMeta]
  );

  return (
    <BrandLogoContext.Provider
      value={{
        logoUrl,
        hasCustomLogo,
        updatedAt,
        updatedBy,
        loadingVideoUrl,
        hasCustomLoadingVideo,
        loadingVideoUpdatedAt,
        loadingVideoUpdatedBy,
        splashVideoUrl,
        hasCustomSplashVideo,
        splashVideoUpdatedAt,
        splashVideoUpdatedBy,
        splashVideoLoaded,
        loading,
        refreshLogo,
        refreshLoadingVideo,
        refreshSplashVideo,
        uploadLogo,
        resetLogo,
        uploadLoadingVideo,
        resetLoadingVideo,
        uploadSplashVideo,
        resetSplashVideo,
      }}
    >
      {children}
    </BrandLogoContext.Provider>
  );
};

export function useBrandLogo(): BrandLogoState {
  return useContext(BrandLogoContext);
}
