# FrontEnd_KH2-Management-System

Starter frontend dengan React + TypeScript + Vite dan struktur folder yang
rapi untuk dikembangkan menjadi aplikasi manajemen.

## Menjalankan project

Di laptop, ambil branch terbaru lalu jalankan:

```bash
git pull origin main
npm ci
npm run dev
```

Buka URL lokal yang dicetak Vite (biasanya `http://localhost:5173`). Saat
development, Vite meneruskan request `/api/...` ke
`https://ppmkh2surabaya.web.id`. Frontend lokal memakai akun dan data pada
database server yang sama dengan situs publik. Karena request browser tetap ke
`localhost`, pengaturan CORS backend tidak perlu diubah untuk alur ini.

Jika perlu mengarah ke server lain, buat `.env.local` dengan
`KH2_DEV_API_ORIGIN=https://alamat-server`. Jangan isi `VITE_API_BASE_URL`
untuk alur proxy ini. Restart `npm run dev` setelah mengubah file environment.
Gunakan akun pengujian karena penambahan atau perubahan data dari laptop akan
langsung tersimpan di database server.

## Pendaftaran wajah santri

Halaman `/dashboard/pendaftaran-wajah` tersedia untuk akun Santri. Browser mengambil
lima foto berurutan (lurus, sedikit kiri, sedikit kanan, menengadah, menunduk).
Frontend mengirim foto ke endpoint backend `/api/v1/face-enrollment`; backend
meneruskannya ke service `Face_Recognition_KH2`. Kunci service hanya disimpan di
backend dan container face recognition, tidak di frontend.

Untuk deployment Compose, clone `Face_Recognition_KH2` di sebelah repository
frontend dan backend, isi `FACE_SERVICE_API_KEY` dalam `.env.azure` dengan
nilai acak minimal 32 karakter, lalu build ulang Compose. Container face
recognition membutuhkan GPU NVIDIA dan akses CUDA. Data profil disimpan di
volume `face_recognition_data`. Bila service belum berjalan, endpoint backend
mengembalikan 503 dan halaman menampilkan pesan kegagalan.

Saat development lokal, proxy Vite harus diarahkan ke backend yang sudah
memiliki endpoint ini. Akses kamera browser memerlukan HTTPS atau localhost.

## Build production

Frontend ini ditujukan untuk dibuild menjadi static files lalu dilayani oleh
Nginx.

```bash
npm install
npm run typecheck
npm run build
```

Hasil build ada di folder `dist/`.

## Konfigurasi API

`VITE_API_BASE_URL` bersifat opsional dan sebaiknya kosong untuk pengembangan
melalui proxy Vite maupun deployment server saat ini.

- Jika diisi, frontend akan memakai origin tersebut, misalnya untuk development
  lokal: `http://localhost:5132`.
- Jika tidak diisi atau dikosongkan, frontend akan memakai same-origin sehingga
  request menjadi `/api/...`. Vite mem-proxy path ini saat development;
  Nginx mem-proxy path yang sama pada deployment server.

Perubahan frontend tetap perlu dibuild dan dideploy ke server agar pengunjung
situs melihat versi baru. Backend hanya perlu dideploy jika kode atau kontrak
API berubah. Frontend di laptop dan frontend terbit sama-sama membaca data
langsung dari backend server; tidak ada sinkronisasi database lokal.

File `.env.production` sudah disiapkan dengan nilai kosong agar build production
default ke same-origin.

## Asumsi deployment

Production diasumsikan berjalan di belakang Nginx dengan pola:

- file hasil `npm run build` diserve sebagai static files
- request `/api/` diproxy ke backend
- route SPA diarahkan kembali ke `index.html`

Contoh blok Nginx:

```nginx
server {
    listen 80;
    server_name your-domain.example;

    root /var/www/kh2-frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:5132;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## Deploy ke Azure VM

Konfigurasi Docker Compose di root project menjalankan frontend, backend, dan
PostgreSQL dalam satu VM. Clone repository backend sebagai folder sibling,
salin template environment, isi nilai production, lalu jalankan container:

```bash
cd ~
git clone https://github.com/ppmkh2sby/Backend_KH2-Management-System.git
cd ~/FrontEnd_KH2-Management-System
cp .env.azure.example .env.azure
# edit password database, JWT, dan public URL di .env.azure
docker compose --env-file .env.azure up --build -d
```

Panduan lengkap, termasuk pengaturan NSG Azure, verifikasi proxy API, dan HTTPS,
ada di [docs/azure-vm-deployment.md](docs/azure-vm-deployment.md).

## Struktur folder

```text
src
|- app
|  |- providers
|  |- styles
|  \- App.tsx
|- pages
|  \- home
|- widgets
|  |- app-shell
|  \- dashboard-overview
|- shared
|  |- config
|  |- lib
|  |- types
|  \- ui
\- main.tsx
```

## Aturan penempatan file

- `app`: konfigurasi global, provider, styles, bootstrap aplikasi.
- `pages`: halaman penuh yang menyusun widget dan flow bisnis.
- `widgets`: blok UI level menengah yang dipakai di halaman.
- `shared`: utilitas, tipe, config, dan komponen kecil reusable.

## Catatan

- Alias import `@/` sudah diarahkan ke folder `src`.
- Baseline ini cocok untuk mulai menambahkan routing, state management, atau
  API layer saat modul bisnis mulai bertambah.
