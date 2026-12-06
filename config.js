// ======================================================================
//  EDIT FILE INI untuk mengisi data undangan.
//  Foto & musik: taruh di folder assets/ lalu tulis path-nya di sini.
//  Kosongkan ('') jika tidak dipakai.
//  Jangan lupa juga ubah <title> dan meta og: di index.html (untuk preview WhatsApp).
// ======================================================================
window.UNDANGAN = {
  theme: 'golden',            // 'golden' (senja, cocok dgn foto taman) | 'classic' | 'sage' | 'night'
  timeZone: 'Asia/Jakarta',    // Asia/Jakarta (WIB) | Asia/Makassar (WITA) | Asia/Jayapura (WIT)
  timeZoneLabel: 'WIB',
  effect: 'leaves',            // animasi yang berjatuhan: 'leaves' (daun) | 'petals' (kelopak bunga) | 'none'

  cover: 'assets/img/cover.webp', // kosong ('') = visual dummy
  music: 'assets/music/janji-suci.mp3',

  // Subtitle lirik yang muncul sesuai lagu. Format LRC: [menit:detik.ratusan] teks
  // Tempel lirik lagu Anda di antara tanda ` ` dengan waktunya, contoh format:
  //   [00:14.20] (teks baris pertama)
  //   [00:18.90] (teks baris kedua)
  //   [00:23.50]              ← baris kosong = subtitle hilang (jeda musik)
  // Kosongkan ('') jika tidak ingin subtitle.
  lyrics: ``,
  weddingAt: '2027-02-06T08:00:00+07:00', // untuk hitung mundur

  groom: {
    nickname: 'Adam',
    name: 'Adam',
    parents: 'Bapak Hendra Pratama & Ibu Sari Wulandari',
    photo: 'assets/img/adam.webp',
    instagram: '@adam.contoh',   // kosong ('') = tidak tampil
    bio: 'Putra pertama yang gemar mendaki gunung dan menyeduh kopi.', // kosong = tidak tampil
  },
  bride: {
    nickname: 'Hawa',
    name: 'Hawa',
    parents: 'Bapak Agus Setiawan & Ibu Rina Marlina',
    photo: 'assets/img/hawa.webp',
    instagram: '@hawa.contoh',
    bio: 'Putri kedua yang suka membaca dan merangkai bunga.',
  },

  // Kisah cinta (timeline). Kosong ([]) = bagian tidak tampil. Semua di bawah ini CONTOH.
  loveStories: [
    { title: 'Pertama Bertemu', date: 'Maret 2021', photo: 'assets/img/galeri-02.webp',
      description: 'Kami pertama kali bertemu di sebuah acara komunitas. Obrolan singkat tentang buku berlanjut menjadi pertemanan.' },
    { title: 'Menjalin Hubungan', date: 'Agustus 2022', photo: '',
      description: 'Setelah lebih dari setahun saling mengenal, kami memutuskan untuk melangkah bersama.' },
    { title: 'Lamaran', date: 'Juni 2026', photo: 'assets/img/galeri-04.webp',
      description: 'Dengan restu kedua keluarga, lamaran berlangsung hangat dan sederhana.' },
    { title: 'Hari Pernikahan', date: 'Februari 2027', photo: '',
      description: 'Dan kini kami siap memulai babak baru. Doa restu Anda sangat berarti bagi kami.' },
  ],

  // Salam & kalimat pembuka/penutup. Kosongkan ('') untuk menyembunyikan.
  greeting: "Assalamu'alaikum Wr. Wb.",
  opening: 'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:',
  closing: 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
  closingGreeting: "Wassalamu'alaikum Wr. Wb.",

  quote:'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya.\n— QS. Ar-Rum: 21',

  events: [
    { name: 'Akad Nikah', start: '2027-02-06T08:00:00+07:00', end: '2027-02-06T10:00:00+07:00',
      venue: 'Masjid Al-Ikhlas', address: 'Jl. Melati No. 12, Bandung', maps: 'https://maps.google.com/?q=Masjid+Al-Ikhlas+Bandung' },
    { name: 'Resepsi', start: '2027-02-06T11:00:00+07:00', end: '', // '' = "s.d. selesai"
      venue: 'Gedung Serbaguna Mawar', address: 'Jl. Mawar No. 5, Bandung', maps: 'https://maps.google.com/?q=Bandung' },
  ],

  gifts: [
    { bank: 'BCA', number: '1234 5678 90', name: 'Adam' },
    { bank: 'DANA', number: '0812 3456 7890', name: 'Hawa' },
  ],
  // Alamat kirim kado fisik (boleh beberapa baris). Kosong = tidak tampil.
  giftAddress: 'Adam & Hawa (contoh)\nJl. Melati No. 12, Bandung 40123\n0812-0000-0000',

  // QRIS: gambar QR asli dari aplikasi bank/e-wallet Anda (screenshot/unduhan), taruh di assets/img/.
  // Kosong = tidak tampil. Jangan pakai QR buatan sendiri — tamu harus membayar ke akun Anda.
  // sample: true = QR contoh (berisi link undangan, BUKAN pembayaran); tampil dengan label "Contoh".
  // Ganti dengan QRIS asli: { image: 'assets/img/qris.png', name: 'Nama pemilik', sample: false }
  qris: { image: 'assets/img/qris-contoh.svg', name: 'Adam & Hawa', sample: true },

  // Urutan tampil: foto ke-1, 4, 7, ... lebar (landscape); lainnya tegak (portrait).
  // Foto terakhir yang sendirian di barisnya otomatis dibuat lebar. Kosong = 5 kotak foto dummy.
  gallery: [
    'assets/img/galeri-01.webp', // landscape
    'assets/img/galeri-02.webp', // portrait
    'assets/img/cover.webp',     // portrait
    'assets/img/galeri-03.webp', // landscape
    'assets/img/galeri-04.webp', // landscape (terakhir → lebar)
  ],

  // URL Web App dari Google Apps Script (lihat README). Kosong = form RSVP tampil tapi belum tersambung.
  sheetUrl: 'https://script.google.com/macros/s/AKfycbxkH5Lxm4fJuhkaaJs957p0VCUSzmkURWzW9I68wMIMjd_gSYo55HHpxeWcc9ysfWc0/exec',
};
