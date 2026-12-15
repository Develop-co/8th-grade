"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CameraOff, Check, Flashlight, FlashlightOff, ImageUp, Loader2 } from "lucide-react";

type CameraState = "starting" | "on" | "denied" | "missing" | "blocked";

interface DetectedBarcode {
  rawValue: string;
}
interface NativeDetector {
  detect(source: HTMLVideoElement | ImageBitmap): Promise<DetectedBarcode[]>;
}
interface NativeDetectorClass {
  new (options: { formats: string[] }): NativeDetector;
  getSupportedFormats(): Promise<string[]>;
}

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"];
const BARCODE = /^\d{8,14}$/;

const CAMERA_HELP: Record<Exclude<CameraState, "on" | "starting">, { title: string; body: string }> = {
  denied: {
    title: "Camera access is off",
    body: "Allow camera access for this site in your browser settings, then reload. Until then, upload a photo of the barcode or type the number below.",
  },
  missing: {
    title: "No camera found",
    body: "This device doesn't seem to have a camera. Upload a photo of the barcode or type the number below.",
  },
  blocked: {
    title: "Camera isn't available here",
    body: "Your browser is blocking the camera on this page (this happens inside embedded previews). Open the app in its own tab, upload a photo of the barcode, or type the number below.",
  },
};

function nativeDetectorClass(): NativeDetectorClass | undefined {
  return (window as unknown as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
}

export default function Scanner({ examples }: { examples: { code: string; label: string }[] }) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const busyRef = useRef(false);
  const cooldownRef = useRef(0);

  const [camera, setCamera] = useState<CameraState>("starting");
  const [torch, setTorch] = useState<"unsupported" | "off" | "on">("unsupported");
  const [scanned, setScanned] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");

  /** Sends a barcode for analysis and moves on to the result. */
  const submit = useCallback(
    async (raw: string, fromCamera = false) => {
      const code = raw.replace(/[\s-]/g, "");
      if (!BARCODE.test(code)) {
        if (!fromCamera) setError("That doesn't look like a product barcode. It should be the 8 to 14 digits printed under the bars.");
        return;
      }
      if (busyRef.current || (fromCamera && Date.now() < cooldownRef.current)) return;
      busyRef.current = true;
      setError(null);
      if (fromCamera) {
        setScanned(true);
        navigator.vibrate?.(60);
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
      setAnalyzing(true);

      let failure = "We couldn't reach the product database. Check your connection and try again.";
      try {
        const response = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ barcode: code }),
        });
        const data = (await response.json().catch(() => null)) as
          | { status?: string; barcode?: string; saved?: boolean }
          | null;
        if (data?.status === "found" && data.barcode) {
          router.push(`/product/${data.barcode}${data.saved ? "" : "?saved=0"}`);
          return;
        }
        if (data?.status === "not_found") {
          router.push(`/add?barcode=${code}`);
          return;
        }
        if (data?.status === "invalid") {
          failure = "That barcode number isn't valid. Check the digits and try again.";
        }
      } catch {
        // network error: keep the default message
      }
      cooldownRef.current = Date.now() + 5000;
      setError(failure);
      setAnalyzing(false);
      setScanned(false);
      busyRef.current = false;
    },
    [router],
  );

  useEffect(() => {
    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | undefined;
    let zxingControls: { stop: () => void } | undefined;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamera("blocked");
        return;
      }
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        if (cancelled) return;
        setCamera(
          name === "NotAllowedError" || name === "SecurityError"
            ? window.self !== window.top
              ? "blocked"
              : "denied"
            : name === "NotFoundError" || name === "OverconstrainedError"
              ? "missing"
              : "blocked",
        );
        return;
      }
      if (cancelled) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;

      const capabilities = stream.getVideoTracks()[0]?.getCapabilities?.() as { torch?: boolean } | undefined;
      if (capabilities?.torch) setTorch("off");

      // Prefer the browser's built-in detector; fall back to ZXing elsewhere.
      let native: NativeDetector | null = null;
      const Native = nativeDetectorClass();
      if (Native) {
        try {
          const supported = await Native.getSupportedFormats();
          const formats = FORMATS.filter((format) => supported.includes(format));
          if (formats.length > 0) native = new Native({ formats });
        } catch {
          native = null;
        }
      }

      if (native) {
        const detector = native;
        video.srcObject = stream;
        await video.play().catch(() => undefined);
        if (cancelled) return;
        let running = false;
        interval = setInterval(async () => {
          if (running || busyRef.current || video.readyState < 2) return;
          running = true;
          try {
            const code = (await detector.detect(video))[0]?.rawValue;
            if (code) void submit(code, true);
          } catch {
            // a frame that can't be read is not an error worth surfacing
          } finally {
            running = false;
          }
        }, 180);
      } else {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import("@zxing/browser"),
          import("@zxing/library"),
        ]);
        if (cancelled) return;
        const hints = new Map<number, unknown>([
          [
            DecodeHintType.POSSIBLE_FORMATS,
            [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E],
          ],
        ]);
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 });
        const controls = await reader.decodeFromStream(stream, video, (result) => {
          if (result && !busyRef.current) void submit(result.getText(), true);
        });
        if (cancelled) {
          controls.stop();
          return;
        }
        zxingControls = controls;
      }
      setCamera("on");
    }

    start().catch(() => {
      if (!cancelled) setCamera("blocked");
    });

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      zxingControls?.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [submit]);

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = torch !== "on";
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setTorch(next ? "on" : "off");
    } catch {
      setTorch("unsupported");
    }
  }

  async function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    let code: string | undefined;

    const Native = nativeDetectorClass();
    if (Native) {
      try {
        const bitmap = await createImageBitmap(file);
        code = (await new Native({ formats: FORMATS }).detect(bitmap))[0]?.rawValue;
        bitmap.close();
      } catch {
        code = undefined;
      }
    }
    if (!code) {
      const url = URL.createObjectURL(file);
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        code = (await new BrowserMultiFormatReader().decodeFromImageUrl(url)).getText();
      } catch {
        code = undefined;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    if (code) void submit(code);
    else setError("We couldn't find a barcode in that photo. Try a closer, sharper shot with the bars filling the frame — or type the number.");
  }

  function onManual(event: FormEvent) {
    event.preventDefault();
    void submit(manual);
  }

  const help = camera === "on" || camera === "starting" ? null : CAMERA_HELP[camera];

  return (
    <div className="flex flex-1 flex-col">
      {/* Camera viewport */}
      <div className={`relative mx-4 overflow-hidden rounded-3xl bg-black ${help ? "min-h-56" : "aspect-[4/5] max-h-[52dvh]"}`}>
        <video ref={videoRef} playsInline muted aria-hidden="true" className={`absolute inset-0 h-full w-full object-cover ${camera === "on" ? "" : "invisible"}`} />

        {camera === "on" ? (
          <>
            <p className="absolute inset-x-0 top-4 m-0 text-center text-[0.8rem] font-semibold text-white drop-shadow">
              Align the barcode within the frame
            </p>
            <div className="absolute left-1/2 top-1/2 h-[46%] w-[76%] -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
              <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-[3px] border-t-[3px] border-white" />
              <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-[3px] border-t-[3px] border-white" />
              <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-[3px] border-l-[3px] border-white" />
              <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-[3px] border-r-[3px] border-white" />
              {!scanned ? <span className="scan-line absolute inset-x-[8%] h-0.5 bg-[#4ade80] shadow-[0_0_8px_#4ade80]" /> : null}
            </div>
          </>
        ) : null}

        {camera === "starting" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/80">
            <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
            <p className="m-0 text-[0.82rem]">Starting camera…</p>
          </div>
        ) : null}

        {help ? (
          <div className="flex min-h-56 flex-col items-center justify-center gap-2 px-7 py-8 text-center text-white">
            <CameraOff className="h-8 w-8 text-white/70" aria-hidden="true" />
            <h2 className="m-0 text-[0.98rem] font-bold">{help.title}</h2>
            <p className="m-0 text-[0.8rem] leading-relaxed text-white/80">{help.body}</p>
          </div>
        ) : null}

        <p
          role="status"
          className={`absolute bottom-[12%] left-1/2 m-0 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#15803d] px-4 py-2 text-[0.82rem] font-extrabold text-white shadow-lg transition-all ${scanned ? "scale-100 opacity-100" : "pointer-events-none scale-90 opacity-0"}`}
        >
          {scanned ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" /> Scan Done
            </>
          ) : null}
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3 px-4 pt-4">
        {torch !== "unsupported" ? (
          <button
            type="button"
            onClick={toggleTorch}
            aria-pressed={torch === "on"}
            className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-[0.8rem] font-semibold text-white hover:bg-white/20"
          >
            {torch === "on" ? <FlashlightOff className="h-4 w-4" aria-hidden="true" /> : <Flashlight className="h-4 w-4" aria-hidden="true" />}
            {torch === "on" ? "Flash off" : "Flash on"}
          </button>
        ) : null}
        <label className="flex cursor-pointer items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-[0.8rem] font-semibold text-white hover:bg-white/20 focus-within:outline focus-within:outline-2 focus-within:outline-white">
          <ImageUp className="h-4 w-4" aria-hidden="true" />
          Scan from a photo
          <input type="file" accept="image/*" onChange={onPhoto} className="sr-only" />
        </label>
      </div>

      {/* Manual entry */}
      <form onSubmit={onManual} className="mx-4 mt-5 rounded-2xl bg-white/[0.07] p-4" noValidate>
        <label htmlFor="barcode-input" className="block text-[0.8rem] font-semibold text-white">
          Or type the number under the barcode
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="barcode-input"
            value={manual}
            onChange={(event) => setManual(event.target.value.replace(/[^\d\s-]/g, "").slice(0, 20))}
            inputMode="numeric"
            autoComplete="off"
            placeholder="e.g. 5410076651627"
            aria-describedby={error ? "scan-error" : undefined}
            aria-invalid={error ? true : undefined}
            className="min-w-0 flex-1 rounded-xl border border-white/20 bg-white px-3.5 py-3 text-[0.95rem] font-semibold tracking-wide text-ink placeholder:font-normal placeholder:tracking-normal placeholder:text-muted/70"
          />
          <button
            type="submit"
            disabled={analyzing || manual.trim() === ""}
            className="rounded-xl bg-[#4ade80] px-5 text-[0.9rem] font-extrabold text-dark hover:bg-[#6ee7a0] disabled:opacity-50"
          >
            Check
          </button>
        </div>
        {error ? (
          <p id="scan-error" role="alert" className="mb-0 mt-3 rounded-xl bg-high-bg px-3.5 py-2.5 text-[0.8rem] font-semibold leading-relaxed text-high-ink">
            {error}
          </p>
        ) : null}
        <div className="mt-4 border-t border-white/10 pt-3">
          <p className="m-0 text-[0.74rem] text-white/70">No product to hand? Try a real barcode from the catalogue:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {examples.map((example) => (
              <button
                key={example.code}
                type="button"
                disabled={analyzing}
                onClick={() => {
                  setManual(example.code);
                  void submit(example.code);
                }}
                className="rounded-full border border-white/25 px-3.5 py-2 text-[0.76rem] font-semibold text-white hover:bg-white/10 disabled:opacity-50"
              >
                {example.label}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* Analyzing overlay */}
      {analyzing ? (
        <div role="status" className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col items-center justify-center gap-5 bg-bg px-8 text-center text-ink">
          <span className="h-16 w-16 animate-spin rounded-full border-[5px] border-green-light border-t-green" aria-hidden="true" />
          <p className="m-0 text-base font-bold">Analyzing product…</p>
          <p className="m-0 text-[0.8rem] leading-loose text-muted">
            <span className="font-bold text-green">✓ Reading barcode</span>
            <br />
            Matching database, checking ingredients &amp; marketing claims…
          </p>
        </div>
      ) : null}
    </div>
  );
}
