# Undangan Digital (statis)

HTML + Tailwind + JavaScript. Data undangan ada di `config.js`, RSVP & ucapan masuk ke Google Sheet.
Tanpa server: cukup GitHub Pages.

```
index.html          halaman undangan (+ judul & preview WhatsApp)
config.js           ← EDIT INI: nama, acara, rekening, foto, musik, URL Sheet
app.js              logika halaman
assets/style.css    hasil build Tailwind (ikut di-commit)
assets/img/         taruh foto di sini
src/input.css       sumber Tailwind & tema warna
apps-script/Code.gs kode untuk Google Sheet
```

## 1. Isi data
1. Edit `config.js`.
2. Taruh foto di `assets/img/` (perkecil dulu ke ±1600px, ±200–400 KB per foto), musik di `assets/`.
3. Edit `<title>` dan 3 tag `og:` di `index.html`. WhatsApp membaca preview dari sini.
   Untuk `og:image` pakai URL lengkap, contoh `https://username.github.io/undangan/assets/img/cover.jpg`.

## 2. Sambungkan Google Sheet (RSVP & ucapan)
1. Buat Google Sheet baru → **Extensions → Apps Script**.
2. Hapus isinya, tempel seluruh `apps-script/Code.gs`, simpan.
3. Pilih fungsi `setup` → **Run** → izinkan akses (sekali saja). Sheet "RSVP" akan dibuat.
4. **Deploy → New deployment** → jenis **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Salin URL yang berakhiran `/exec` → tempel ke `sheetUrl` di `config.js`.

Sheet inilah "dashboard"-nya: lihat siapa yang hadir, filter, hitung jumlah, download Excel.

| Tab | Isi |
|---|---|
| **RSVP** | Waktu, Nama, Kehadiran (`hadir` / `tidak` / `ragu`), Jumlah (0 jika tidak hadir), Ucapan, **Tampil**, Kode tamu |
| **Tamu** | Daftar tamu + link personal + status dibuka & RSVP |
| **Pengaturan** | URL undangan, nama mempelai (untuk pesan WA), centang **Ucapan perlu disetujui** |

**Moderasi ucapan**
- Ucapan berisi link atau kata spam (judi, slot, dsb.) otomatis **tidak dicentang** di kolom Tampil.
- Centang **Ucapan perlu disetujui** di tab Pengaturan → semua ucapan baru menunggu Anda mencentang "Tampil".
- Hapus/centang "Tampil" kapan saja; berlaku ±1 menit kemudian.

**Link personal per tamu**
1. Di tab **Tamu**, isi kolom **Nama** (wajib), **WhatsApp**, **Grup**, **Maks orang** (kosong = 2). Boleh tempel dari Excel.
2. Menu **Undangin → Buat kode & link tamu** → kolom Kode, Link, dan tombol **Kirim WA** terisi otomatis.
3. Kirim link `…/?u=KODE` ke tamu (atau klik **Kirim WA**). Nama tamu tampil otomatis, jumlah orang dibatasi sesuai "Maks orang".
4. Kolom **Dibuka** & **Jumlah dibuka** terisi saat tamu membuka link; kolom **RSVP** terisi saat tamu konfirmasi.

Nomor WhatsApp tidak pernah dikirim ke halaman undangan. Satu menit maksimal 30 RSVP untuk seluruh undangan (perlindungan banjir spam).

> Jika `Code.gs` diubah, buka **Deploy → Manage deployments → Edit → Version: New version**.
> Tanpa ini URL tetap menjalankan kode lama.

## 3. Deploy ke GitHub Pages
```
git init && git add . && git commit -m "Undangan"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```
Di GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root)** → Save.
Undangan tersedia di `https://USERNAME.github.io/NAMA-REPO/` dalam ±1 menit.

Link untuk tamu:
- Personal (disarankan): `https://USERNAME.github.io/NAMA-REPO/?u=KODE` — dari tab Tamu.
- Nama bebas: `https://USERNAME.github.io/NAMA-REPO/?to=Bapak%20Joko` (spasi = `%20`).

Domain sendiri: Settings → Pages → Custom domain, lalu buat CNAME di DNS domain ke `USERNAME.github.io`.

## Ubah tampilan
Jika mengubah class Tailwind di `index.html`/`app.js` atau `src/input.css`:
```
npm install      # sekali
npm run build    # lalu commit assets/style.css
```
Mengubah `config.js` saja **tidak** perlu build.

Tema warna: `classic`, `sage`, `night` (atur di `config.js`, warnanya di `src/input.css`).

## Banyak pasangan
Salin seluruh folder ke subfolder per pasangan (`/raka-nadia/`, `/budi-ani/`), masing-masing dengan `config.js` dan Google Sheet sendiri.

## Test
`npm test` menguji validasi & filter ucapan di `Code.gs`.
