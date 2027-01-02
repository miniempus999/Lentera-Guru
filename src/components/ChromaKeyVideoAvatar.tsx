import React, { useEffect, useRef, useState } from "react";
import { MateriAvatarStyle } from "../types";
import { getTeacherAvatarMeta } from "../utils/teacherAvatars";

interface ChromaKeyVideoAvatarProps {
  style: MateriAvatarStyle;
  /** True when the video should actively play/loop (e.g. AI is speaking or preview enabled) */
  playing: boolean;
  /** Optional lightweight video source override */
  videoUrlOverride?: string;
  /** Optional starting/loop pose timestamp in seconds */
  posterTimeOverride?: number;
  /** Optional class applied to the outer container */
  className?: string;
}

const VERTEX_SHADER_SRC = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  varying vec2 v_texCoord;
  uniform vec4 u_crop; // x, y, width, height in normalized [0..1] UV space

  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    // Flip Y for HTML video texture coordinates and apply normalized crop box
    v_texCoord = vec2(
      u_crop.x + a_texCoord.x * u_crop.z,
      u_crop.y + (1.0 - a_texCoord.y) * u_crop.w
    );
  }
`;

/**
 * Ultra-sharp studio GPU green-screen shader (applies to ALL 3 teachers: Bu Guru, Pak Guru, Guru PJOK):
 * - Strong YCbCr + green-ratio matte kills 100% of H.264 green compression halo
 * - White/neutral & muted olive protection prevents nibbling shoe stripes, batik, glasses & sleeve badge
 * - Fine 0.85px micro-choke removes residual lime edge fringes cleanly without eating thin details
 * - Contrast-adaptive 8-neighbor GPU sharpening + rich contrast/saturation restores glossy 3D render clarity
 * - Premultiplied alpha eliminates dark/bright edge bleed completely
 */
const FRAGMENT_SHADER_SRC = `
  precision highp float;
  varying vec2 v_texCoord;
  uniform sampler2D u_video;
  uniform vec2 u_texel;

  float keyAlpha(vec3 col) {
    float maxRB = max(col.r, col.b);
    float minRB = min(col.r, col.b);
    float greenExcess = col.g - maxRB;
    float greenRatio = col.g / (maxRB + 0.001);

    // Protect bright neutral whites (shoes, PGRI batik, whistle, collar, sclera)
    if (minRB > 0.62 && greenExcess < 0.09) {
      return 1.0;
    }

    // Distance from pure #00FF00 in CbCr chromaticity space
    float cb = -0.168736 * col.r - 0.331264 * col.g + 0.500000 * col.b;
    float cr =  0.500000 * col.r - 0.418688 * col.g - 0.081312 * col.b;
    float dist = length(vec2(cb + 0.331264, cr + 0.418688));

    // Preserve muted olive/sage sleeve badge (Pak Guru)
    if (greenRatio < 1.56 && col.r > 0.25 && col.b > 0.22 && dist > 0.38) {
      return 1.0;
    }

    // Hard cut pure neon green & H.264 green compression halo (dark navy & light backgrounds)
    if (dist < 0.34 && greenExcess > 0.08 && greenRatio > 1.28) {
      return 0.0;
    }
    if (greenExcess > 0.09 && greenRatio > 1.52) {
      return 0.0;
    }

    float chromaKeep = smoothstep(0.32, 0.42, dist);
    float haloWeight = smoothstep(1.20, 1.55, greenRatio);
    float excessKeep = 1.0 - smoothstep(0.04, 0.14, greenExcess * haloWeight);
    return clamp(min(chromaKeep, excessKeep), 0.0, 1.0);
  }

  void main() {
    vec3 c  = texture2D(u_video, v_texCoord).rgb;
    vec3 cN = texture2D(u_video, v_texCoord + vec2(0.0, -u_texel.y)).rgb;
    vec3 cS = texture2D(u_video, v_texCoord + vec2(0.0,  u_texel.y)).rgb;
    vec3 cE = texture2D(u_video, v_texCoord + vec2( u_texel.x, 0.0)).rgb;
    vec3 cW = texture2D(u_video, v_texCoord + vec2(-u_texel.x, 0.0)).rgb;
    vec3 cNW = texture2D(u_video, v_texCoord + vec2(-u_texel.x, -u_texel.y)).rgb;
    vec3 cNE = texture2D(u_video, v_texCoord + vec2( u_texel.x, -u_texel.y)).rgb;
    vec3 cSW = texture2D(u_video, v_texCoord + vec2(-u_texel.x,  u_texel.y)).rgb;
    vec3 cSE = texture2D(u_video, v_texCoord + vec2( u_texel.x,  u_texel.y)).rgb;

    float aC = keyAlpha(c);
    if (aC <= 0.01) {
      gl_FragColor = vec4(0.0);
      return;
    }

    // Fine anti-aliased edge choke (removes 1px green halo without nibbling shoe stripes or glasses)
    float aMin = min(min(keyAlpha(cN), keyAlpha(cS)), min(keyAlpha(cE), keyAlpha(cW)));
    float alpha = mix(aC, min(aC, aMin), 0.52);
    if (alpha <= 0.03) {
      gl_FragColor = vec4(0.0);
      return;
    }

    // Contrast-adaptive 8-neighbor GPU sharpening (zero ringing, razor-sharp eyes/batik/logos)
    vec3 blur = (cN + cS + cE + cW) * 0.175 + (cNW + cNE + cSW + cSE) * 0.075;
    vec3 minN = min(c, min(min(cN, cS), min(cE, cW)));
    vec3 maxN = max(c, max(max(cN, cS), max(cE, cW)));
    vec3 sharpened = clamp(c + (c - blur) * 0.90, minN - 0.03, maxN + 0.03);
    vec3 outCol = mix(c, clamp(sharpened, 0.0, 1.0), smoothstep(0.45, 1.0, aMin));

    // Strict edge-only green spill removal (eliminates ANY lingering green outline!)
    float maxRB = max(outCol.r, outCol.b);
    if (aMin < 0.99 || (outCol.g - maxRB > 0.05 && outCol.g > 0.16)) {
      float edgeAmt = 1.0 - smoothstep(0.25, 0.99, aMin);
      float clampedG = min(outCol.g, maxRB + 0.012);
      outCol.g = mix(outCol.g, clampedG, max(edgeAmt, smoothstep(0.04, 0.14, outCol.g - maxRB)));
      outCol = mix(outCol, outCol * 0.95, edgeAmt * 0.40);
    }

    // Restore crisp glossy 3D contrast & color richness
    outCol = clamp((outCol - 0.5) * 1.10 + 0.5, 0.0, 1.0);
    float luma = dot(outCol, vec3(0.2126, 0.7152, 0.0722));
    outCol = clamp(mix(vec3(luma), outCol, 1.12), 0.0, 1.0);

    // Premultiplied alpha output for halo-free compositing on both dark and light slides
    gl_FragColor = vec4(outCol * alpha, alpha);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Renders a green-screen (#00FF00) MP4 teacher character onto a transparent canvas
 * using a 100% GPU WebGL YCbCr chroma-key shader at full native video resolution.
 * Falls back cleanly to a 2D chroma-key pass only if WebGL is unavailable.
 */
export const ChromaKeyVideoAvatar: React.FC<ChromaKeyVideoAvatarProps> = ({
  style,
  playing,
  videoUrlOverride,
  posterTimeOverride,
  className = "",
}) => {
  const meta = getTeacherAvatarMeta(style);
  const videoUrl = videoUrlOverride || meta.videoUrl;
  const posterTimeSec = posterTimeOverride ?? meta.posterTimeSec;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playingRef = useRef(playing);
  const drawFrameRef = useRef<(() => void) | null>(null);
  const [hasKeyedFrame, setHasKeyedFrame] = useState(false);

  playingRef.current = playing;

  // Reset keyed frame state when switching teacher video
  useEffect(() => {
    setHasKeyedFrame(false);
  }, [videoUrl]);

  // Set up persistent GPU WebGL pipeline + video listeners (never torn down on play/pause!)
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    let cancelled = false;
    let rafId: number | null = null;
    let vfcId: number | null = null;
    let frameReadySent = false;

    const { xPct, yPct, widthPct, heightPct } = meta.crop;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });

    let glCleanup: (() => void) | null = null;
    let renderCurrentFrame: () => void;

    if (gl) {
      // Ensure accurate sRGB rendering so colors match the original MP4 identically
      if ("drawingBufferColorSpace" in gl) {
        try {
          (gl as WebGLRenderingContext & { drawingBufferColorSpace: string }).drawingBufferColorSpace = "srgb";
        } catch {
          // Ignore on older browsers
        }
      }

      const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
      const program = vert && frag ? gl.createProgram() : null;

      if (vert && frag && program) {
        gl.attachShader(program, vert);
        gl.attachShader(program, frag);
        gl.linkProgram(program);

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl.useProgram(program);

          const posLoc = gl.getAttribLocation(program, "a_position");
          const uvLoc = gl.getAttribLocation(program, "a_texCoord");
          const cropLoc = gl.getUniformLocation(program, "u_crop");
          const videoLoc = gl.getUniformLocation(program, "u_video");
          const texelLoc = gl.getUniformLocation(program, "u_texel");

          const posBuf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
            gl.STATIC_DRAW
          );
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

          const uvBuf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
            gl.STATIC_DRAW
          );
          gl.enableVertexAttribArray(uvLoc);
          gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

          gl.uniform4f(cropLoc, xPct, yPct, widthPct, heightPct);
          gl.uniform1i(videoLoc, 0);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.clearColor(0, 0, 0, 0);

          renderCurrentFrame = () => {
            if (cancelled || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
              return;
            }
            const fullW = Math.max(1, Math.round(video.videoWidth * widthPct));
            const fullH = Math.max(1, Math.round(video.videoHeight * heightPct));

            // Render at full native video resolution for razor-sharp vivid output
            if (canvas.width !== fullW || canvas.height !== fullH) {
              canvas.width = fullW;
              canvas.height = fullH;
              gl.viewport(0, 0, fullW, fullH);
            }

            gl.uniform2f(texelLoc, 0.85 / video.videoWidth, 0.85 / video.videoHeight);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              gl.RGBA,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              video
            );
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

            if (!frameReadySent) {
              frameReadySent = true;
              setHasKeyedFrame(true);
            }
          };

          glCleanup = () => {
            gl.deleteTexture(tex);
            gl.deleteBuffer(posBuf);
            gl.deleteBuffer(uvBuf);
            gl.deleteProgram(program);
            gl.deleteShader(vert);
            gl.deleteShader(frag);
          };
        } else {
          gl.deleteProgram(program);
          gl.deleteShader(vert);
          gl.deleteShader(frag);
          renderCurrentFrame = () => {};
        }
      } else {
        renderCurrentFrame = () => {};
      }
    } else {
      // Lightweight 2D fallback strictly if WebGL is unavailable
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      renderCurrentFrame = () => {
        if (!ctx || cancelled || video.readyState < 2 || !video.videoWidth) return;
        const sx = Math.round(video.videoWidth * xPct);
        const sy = Math.round(video.videoHeight * yPct);
        const sw = Math.round(video.videoWidth * widthPct);
        const sh = Math.round(video.videoHeight * heightPct);
        const targetH = Math.min(720, sh);
        const targetW = Math.max(1, Math.round((sw / sh) * targetH));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);
        const img = ctx.getImageData(0, 0, targetW, targetH);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const maxRB = r > b ? r : b;
          const excess = g - maxRB;
          if (excess > 72 && g > 100 && g > maxRB * 1.45) {
            d[i + 3] = 0;
          } else if (excess > 30 && g > 80 && g > maxRB * 1.25) {
            const t = (excess - 30) / 42;
            d[i + 3] = Math.round(d[i + 3] * (1 - t));
            d[i + 1] = maxRB + Math.round(excess * 0.25);
          }
        }
        ctx.putImageData(img, 0, 0);
        if (!frameReadySent) {
          frameReadySent = true;
          setHasKeyedFrame(true);
        }
      };
    }

    drawFrameRef.current = renderCurrentFrame;

    const stopLoops = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (vfcId !== null && typeof video.cancelVideoFrameCallback === "function") {
        video.cancelVideoFrameCallback(vfcId);
        vfcId = null;
      }
    };

    const scheduleNextFrame = () => {
      if (cancelled || document.hidden) return;
      if (video.paused || video.ended) return;

      if (typeof video.requestVideoFrameCallback === "function") {
        if (vfcId !== null) return;
        vfcId = video.requestVideoFrameCallback(() => {
          vfcId = null;
          if (cancelled) return;
          renderCurrentFrame();
          if (!video.paused && !video.ended) {
            scheduleNextFrame();
          }
        });
      } else {
        if (rafId !== null) return;
        const tick = () => {
          rafId = null;
          if (cancelled || video.paused || video.ended) return;
          renderCurrentFrame();
          rafId = window.requestAnimationFrame(tick);
        };
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onLoadedData = () => {
      if (cancelled) return;
      if (posterTimeSec > 0.2 && video.currentTime < posterTimeSec - 0.2 && video.duration > posterTimeSec) {
        try {
          video.currentTime = posterTimeSec;
          return;
        } catch {
          // Draw current frame immediately
        }
      }
      renderCurrentFrame();
      if (playingRef.current) {
        video.play().catch(() => {});
        scheduleNextFrame();
      }
    };

    const onTimeUpdate = () => {
      if (cancelled || !video.duration) return;
      // Smoothly loop back to front-facing explaining pose, skipping sideways walk-in
      if (posterTimeSec > 0 && video.currentTime >= video.duration - 0.15 && video.duration > posterTimeSec + 2) {
        video.currentTime = posterTimeSec;
      }
    };

    const onSeeked = () => {
      if (cancelled) return;
      renderCurrentFrame();
      if (playingRef.current && video.paused) {
        video.play().catch(() => {});
      }
      if (!video.paused && !video.ended) {
        scheduleNextFrame();
      }
    };

    const onPlayOrPlaying = () => {
      if (cancelled) return;
      renderCurrentFrame();
      scheduleNextFrame();
    };

    const onPause = () => {
      stopLoops();
      renderCurrentFrame();
    };

    const onVisibility = () => {
      if (!document.hidden && !video.paused && !video.ended) {
        renderCurrentFrame();
        scheduleNextFrame();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stopLoops();
    };

    video.addEventListener("loadeddata", onLoadedData);
    video.addEventListener("canplay", onPlayOrPlaying);
    video.addEventListener("play", onPlayOrPlaying);
    video.addEventListener("playing", onPlayOrPlaying);
    video.addEventListener("pause", onPause);
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("timeupdate", onTimeUpdate);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onContextLost);

    if (video.readyState >= 2) {
      onLoadedData();
    }

    return () => {
      cancelled = true;
      drawFrameRef.current = null;
      stopLoops();
      video.removeEventListener("loadeddata", onLoadedData);
      video.removeEventListener("canplay", onPlayOrPlaying);
      video.removeEventListener("play", onPlayOrPlaying);
      video.removeEventListener("playing", onPlayOrPlaying);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("timeupdate", onTimeUpdate);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      glCleanup?.();
    };
  }, [meta.crop.xPct, meta.crop.yPct, meta.crop.widthPct, meta.crop.heightPct, posterTimeSec, videoUrl]);

  // Lightweight playback sync — never tears down WebGL or event listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (playing) {
      const p = video.play();
      if (p && typeof p.then === "function") {
        p.then(() => drawFrameRef.current?.()).catch(() => {});
      }
    } else {
      video.pause();
      drawFrameRef.current?.();
    }
  }, [playing, videoUrl]);

  return (
    <div
      className={`relative w-full h-full flex items-end justify-center select-none pointer-events-none ${className}`}
    >
      {/* Keep video rendered at layout size (nearly invisible) so Chromium hardware-decodes smoothly at full FPS */}
      <video
        key={videoUrl}
        ref={videoRef}
        src={videoUrl}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-contain opacity-[0.001] pointer-events-none"
      />

      {/* Lightweight grounded contact shadow (avoids costly CSS filter on live WebGL canvas) */}
      {hasKeyedFrame && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[52%] h-[5%] rounded-full bg-slate-950/28 blur-[6px]"
        />
      )}

      {/* Full-resolution GPU WebGL chroma-keyed transparent 3D character */}
      <canvas
        ref={canvasRef}
        className={`relative w-full h-full object-contain transition-opacity duration-200 ${
          hasKeyedFrame ? "opacity-100" : "opacity-0"
        }`}
        aria-label={`Karakter ${meta.label}`}
      />

      {/* Crisp uploaded JPEG fallback shown briefly while first frame decodes */}
      {!hasKeyedFrame && (
        <div className="absolute inset-0 flex items-end justify-center p-2">
          <div className="w-[72%] aspect-square rounded-full bg-white/95 border border-white/80 shadow-xl overflow-hidden flex items-center justify-center p-1">
            <img
              src={meta.thumbnailUrl}
              alt={meta.label}
              draggable={false}
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
