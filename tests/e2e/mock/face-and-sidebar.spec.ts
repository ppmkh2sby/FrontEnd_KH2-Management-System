import { expect, test, type Page } from "@playwright/test";
import { mockApi } from "./mock-api";

async function signIn(page: Page, identity = "Santri") {
  await page.goto("/login");
  await page.getByLabel("Identitas Akun").fill(identity);
  await page.getByLabel("Password", { exact: true }).fill("mock-only");
  await page.getByRole("button", { name: /masuk/i }).last().click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function syntheticPng(page: Page, color: string) {
  return Buffer.from(
    await page.evaluate((fill) => {
      const canvas = document.createElement("canvas");
      canvas.width = 96; canvas.height = 128;
      const context = canvas.getContext("2d")!;
      context.fillStyle = fill; context.fillRect(0, 0, 96, 128);
      return canvas.toDataURL("image/png").split(",")[1];
    }, color),
    "base64"
  );
}

test("enrollment lima foto tersimpan di backend mock dan status bertahan setelah refresh", async ({ page }) => {
  const api = await mockApi(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { configurable: true, value: async () => { throw new DOMException("Denied", "NotAllowedError"); } });
  });
  await signIn(page);
  await page.goto("/dashboard/daftarkan-wajah");
  await page.getByRole("button", { name: "Mulai ambil foto" }).click();
  await expect(page.getByText(/izin kamera ditolak/i)).toBeVisible();
  const image = await syntheticPng(page, "#157d44");
  for (let index = 0; index < 5; index++) {
    await page.locator('input[type="file"]').setInputFiles({ name: `synthetic-${index}.png`, mimeType: "image/png", buffer: image });
    if (index < 4) {
      await expect(page.getByText(`Foto diambil: ${index + 1}/5`)).toBeVisible();
      await expect(page.getByText(`Foto diambil: ${index + 1}/5`)).toHaveCount(0);
      await expect(page.getByText(`${index + 2} / 5`)).toBeVisible();
    }
  }
  await expect(page.getByRole("heading", { name: "5 foto siap" })).toBeVisible();
  await page.getByRole("button", { name: "Daftarkan wajah", exact: true }).click();
  await expect(page.getByText("Wajah berhasil terdaftar.")).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/daftarkan-wajah$/);
  expect(api.state.lastEnrollmentBody?.match(/name="photos"/g)).toHaveLength(5);
  await page.getByRole("button", { name: "Lihat status pendaftaran" }).click();
  await expect(page.getByRole("heading", { name: "Wajah sudah terdaftar" })).toBeVisible();
  await expect(page.getByText("Jika perlu mendaftarkan ulang wajah, hubungi admin.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Daftarkan Ulang Wajah" })).toHaveCount(0);
  await expect(page).toHaveURL(/\/dashboard\/daftarkan-wajah$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Wajah sudah terdaftar" })).toBeVisible();
});

test("face recognition internal mengirim foto dan menampilkan Santri yang dikenali", async ({ page }) => {
  const api = await mockApi(page);
  await signIn(page, "Admin");
  await page.goto("/dashboard/uji-deteksi-wajah");
  const image = await syntheticPng(page, "#1557a0");
  await page.locator('input[type="file"]').setInputFiles({ name: "probe.png", mimeType: "image/png", buffer: image });
  await expect(page.getByRole("heading", { name: "Wajah terdaftar terdeteksi" })).toBeVisible();
  await expect(page.getByText("Nama Santri: Anak Alfa")).toBeVisible();
  expect(api.state.recognitionCalls).toBe(1);
  expect(api.state.lastRecognitionBody).toContain('name="photo"');
});

test("status pendaftaran dapat diambil ulang tanpa meninggalkan halaman", async ({ page }) => {
  const api = await mockApi(page);
  api.state.failPath = "/api/v1/face-profiles/me/enrollment";
  api.state.failStatus = 503;
  await signIn(page);
  await page.goto("/dashboard/daftarkan-wajah");
  await expect(page.getByRole("heading", { name: "Status belum tersedia" })).toBeVisible();
  api.state.failPath = undefined;
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByRole("heading", { name: "Daftarkan wajah Anda" })).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/daftarkan-wajah$/);
});

test("sidebar mempertahankan scroll/submenu saat navigasi dan mobile Escape menutup drawer", async ({ page, isMobile }) => {
  await mockApi(page);
  await signIn(page);
  if (isMobile) await page.getByRole("button", { name: "Buka menu", exact: true }).click();
  await page.getByRole("button", { name: /Data Santri/ }).click();
  const nav = page.locator("nav.sidebar-scroll");
  await nav.evaluate((node) => { node.scrollTop = node.scrollHeight; });
  const before = await nav.evaluate((node) => node.scrollTop);
  await nav.getByRole("button", { name: /Kehadiran Saya/ }).click();
  await expect(page).toHaveURL(/\/dashboard\/kehadiran-saya$/);
  if (isMobile) await page.getByRole("button", { name: "Buka menu", exact: true }).click();
  await expect(page.getByRole("button", { name: /Data Santri/ })).toBeVisible();
  const after = await nav.evaluate((node) => node.scrollTop);
  expect(after).toBeGreaterThanOrEqual(Math.max(0, before - 5));
  if (isMobile) {
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Tutup menu" })).toHaveCount(0);
  } else {
    await expect.poll(() => page.locator("aside").first().evaluate((node) => getComputedStyle(node).position)).toBe("fixed");
  }
  await page.goBack();
  await expect(page).toHaveURL(/\/dashboard$/);
});
