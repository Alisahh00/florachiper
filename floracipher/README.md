# FloraCipher (Modular Static Web Starter)

Aplikasi web kriptografi berbasis susunan buket bunga interaktif dengan struktur folder modular (siap di-host di GitHub Pages).

## Struktur Folder
- `index.html` — Antarmuka tab Kirim Pesan, Buka Pesan, & Inspect Kriptografi
- `css/tokens.css`, `css/layout.css`, `css/animations.css` — Tema scrapbook, split-screen, animasi flight/settle/sway/tie
- `js/catalog.js` — Katalog 6 jenis bunga + anchor titik ikat + warna pita
- `js/crypto-floral.js` — Normalisasi susunan bunga -> Web Crypto API (PBKDF2 + AES-GCM)
- `js/payload.js` — Encode/decode format `FLORA1:` & URL hash
- `js/animator.js` — Lintasan terbang melengkung, partikel burst, & animasi ikat pita
- `js/exporter.js` — Render buket ke Canvas 2D untuk ekspor PNG
- `js/main.js` — State aplikasi, drag/click slot, & orkestrasi UI
- `assets/stems/` — Tempat opsional file PNG/WebP transparan (fallback otomatis ke SVG/Canvas bawaan jika file belum ada)

## Cara Menjalankan
Jalankan server lokal (karena Web Crypto API & ES modules lebih aman lewat HTTP/HTTPS):
```bash
npx serve .
# atau
python -m http.server 8080
```
