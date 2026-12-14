import { http } from "@/shared/lib/http";

export type FacePose = "lurus" | "sedikit-kiri" | "sedikit-kanan" | "menengadah" | "menunduk";

export const facePoses: Array<{ value: FacePose; label: string; instruction: string }> = [
  { value: "lurus", label: "Lurus", instruction: "Hadapkan wajah lurus ke kamera." },
  { value: "sedikit-kiri", label: "Sedikit kiri", instruction: "Menoleh sedikit ke kiri Anda." },
  { value: "sedikit-kanan", label: "Sedikit kanan", instruction: "Menoleh sedikit ke kanan Anda." },
  { value: "menengadah", label: "Menengadah", instruction: "Angkat dagu sedikit." },
  { value: "menunduk", label: "Menunduk", instruction: "Turunkan dagu sedikit." },
];

export async function validateFaceCapture(token: string, image: Blob, expectedPose: FacePose) {
  const form = new FormData();
  form.append("image", image, "capture.jpg");
  form.append("expectedPose", expectedPose);
  return http<{ isValid: boolean; reason: string | null }>("/api/v1/face-enrollment/validate-capture", {
    method: "POST", accessToken: token, body: form,
  });
}

export async function enrollFace(token: string, images: Blob[]) {
  const form = new FormData();
  images.forEach((image) => form.append("images", image, "capture.jpg"));
  return http<{ isAccepted: boolean; providerProfileId: string | null; reason: string | null }>(
    "/api/v1/face-enrollment", { method: "POST", accessToken: token, body: form }
  );
}
