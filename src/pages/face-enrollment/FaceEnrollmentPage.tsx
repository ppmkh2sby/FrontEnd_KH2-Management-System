import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/app/providers/AuthProvider";
import { enrollFace, facePoses, validateFaceCapture } from "@/shared/lib/face-enrollment";
import { ApiError } from "@/shared/lib/http";
import { SantriPageShell } from "@/widgets/app-shell/SantriPageShell";

export function FaceEnrollmentPage() {
  return (
    <SantriPageShell>
      {() => <FaceEnrollmentContent />}
    </SantriPageShell>
  );
}

function FaceEnrollmentContent() {
  const { token } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [captures, setCaptures] = useState<Blob[]>([]);
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => setCameraError("Kamera tidak dapat diputar."));
        }
      })
      .catch(() => setCameraError("Kamera tidak dapat diakses. Izinkan akses kamera dan gunakan HTTPS atau localhost."));
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Browser ini tidak mendukung akses kamera pada alamat ini.");
    }
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const capture = async () => {
    const video = videoRef.current;
    if (!video || !token || !video.videoWidth || busy || captures.length >= facePoses.length) return;
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(video.videoWidth, 1280);
    canvas.height = Math.round(canvas.width * video.videoHeight / video.videoWidth);
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!image) {
      setMessage("Foto tidak dapat dibuat. Coba kembali.");
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const result = await validateFaceCapture(token, image, facePoses[captures.length].value);
      if (!result.isValid) {
        setMessage(result.reason || "Pose wajah belum sesuai. Coba kembali.");
        return;
      }
      setCaptures((current) => [...current, image]);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Foto belum dapat diperiksa.");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!token || captures.length !== facePoses.length || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await enrollFace(token, captures);
      if (!result.isAccepted) {
        setMessage(result.reason || "Pendaftaran wajah ditolak. Ulangi pengambilan foto.");
        return;
      }
      setComplete(true);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Pendaftaran wajah gagal.");
    } finally {
      setBusy(false);
    }
  };

  const pose = facePoses[captures.length];

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      <div>
        <Link to="/dashboard" className="text-sm text-emerald-700 hover:underline">Kembali ke dashboard</Link>
        <h1 className="mt-3 text-2xl font-semibold text-gray-900">Pendaftaran Wajah</h1>
        <p className="mt-1 text-sm text-gray-600">Ambil lima foto wajah Anda sesuai arahan. Setiap foto diperiksa sebelum melanjutkan.</p>
      </div>

      {complete ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800" role="status">
          Wajah Anda berhasil didaftarkan.
        </div>
      ) : (
        <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap gap-2" aria-label="Kemajuan pengambilan foto">
            {facePoses.map((item, index) => (
              <span key={item.value} className={`rounded-full px-3 py-1 text-xs font-medium ${index < captures.length ? "bg-emerald-100 text-emerald-800" : index === captures.length ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-500"}`}>
                {index + 1}. {item.label}
              </span>
            ))}
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-gray-900">
            <video ref={videoRef} autoPlay muted playsInline className="h-full w-full scale-x-[-1] object-cover" aria-label="Pratinjau kamera" />
          </div>

          {cameraError ? <p className="text-sm text-red-700" role="alert">{cameraError}</p> : null}
          {message ? <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800" role="alert">{message}</p> : null}

          {pose ? (
            <div>
              <p className="font-semibold text-gray-900">Foto {captures.length + 1} dari 5: {pose.label}</p>
              <p className="text-sm text-gray-600">{pose.instruction} Pastikan hanya wajah Anda terlihat dan pencahayaan cukup.</p>
            </div>
          ) : <p className="font-semibold text-gray-900">Lima foto siap dikirim.</p>}

          <div className="flex flex-wrap gap-3">
            {pose ? (
              <button type="button" onClick={() => void capture()} disabled={busy || !!cameraError} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {busy ? "Memeriksa foto..." : "Ambil foto"}
              </button>
            ) : (
              <button type="button" onClick={() => void submit()} disabled={busy} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {busy ? "Mendaftarkan..." : "Daftarkan wajah"}
              </button>
            )}
            {captures.length > 0 ? (
              <button type="button" onClick={() => { setCaptures([]); setMessage(null); }} disabled={busy} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 disabled:opacity-50">
                Ulangi dari awal
              </button>
            ) : null}
          </div>
        </div>
      )}
    </main>
  );
}
