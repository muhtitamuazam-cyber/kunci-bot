# Migrasi KUNCI BOT dari HOKAS ke VPS

Status dokumen: **opsional / ditunda — bukan rencana aktif**.
Keputusan hosting per 2026-12-18: KUNCI BOT tetap berjalan di **HOKAS free plan ($0)** dengan Application ID existing `1545636382318272552`. VPS tidak dibeli, tidak ada migrasi, dan tidak ada bot/server baru. Runbook ini disimpan hanya sebagai fallback bila pemilik nanti memilih pindah ke VPS tanpa timer free tier.

Build live terakhir yang diverifikasi saat keputusan diambil: `3c275e3` (68 slash command global, smoke live lulus, 120/120 test lulus sebelum penambahan tes build berikutnya).

## Mengapa tetap di HOKAS free

- Biaya $0/bulan dan bot existing sudah berjalan stabil di sana; database PostgreSQL existing bersifat remote sehingga tidak bergantung pada disk HOKAS.
- Tradeoff yang diterima: paket free memiliki timer yang harus diperpanjang pemilik secara berkala melalui verifikasi di dashboard HOKAS (opsi +12/+24 jam, masing-masing sekali per 24 jam). Jika timer habis, container berhenti; ketentuan HOKAS menyebut container yang berhenti 3 hari dapat dihapus otomatis.
- Kebutuhan uptime tanpa interaksi manual adalah alasan satu-satunya untuk pindah ke VPS atau upgrade berbayar. Upgrade termurah HOKAS Starter ($1/bulan, RAM lebih besar dan selalu-on) belum bisa dibeli karena halaman checkout berbayar sebelumnya terblokir geo (`ACCESS TO THIS PAGE IS RESTRICTED`); pemilik dapat menghubungi support HOKAS bila ingin jalur itu.
- Selama tetap di HOKAS free, **pemilik** harus memperpanjang timer sebelum habis. Assistant tidak memiliki akses ke panel HOKAS dan tidak dapat melakukan verifikasi manusia tersebut.

## Tujuan dan prinsip (jika suatu saat VPS diaktifkan)

- Pindah hosting dari HOKAS free tier (timer renew berkala) ke VPS Ubuntu 24.04 LTS yang menyala 24/7 tanpa timer.
- **Tidak membuat bot/aplikasi baru.** Application ID tetap `1545636382318272552`, token tetap, Server ID Discord `+KUNCI+ OFFICIAL` tetap, PostgreSQL `DATABASE_URL` tetap.
- Dashboard pindah ke domain milik pemilik: `https://<DOMAIN>`.
- Data fitur (`economy`, `moderation`, `gaming`, `social`, `server-config`, `reminders`, `member-stats`, `ai-memory`) tersimpan sebagai snapshot di PostgreSQL existing (`jsonPersistence.backend=postgresql`). Saat bot start di VPS dengan `DATABASE_URL` yang sama, snapshot otomatis dipulihkan ke `data/`. Tidak perlu migrasi data manual.
- Cutover dilakukan dengan prinsip **satu bot aktif pada satu waktu**: HOKAS di-stop dulu, baru service VPS di-start. HOKAS tidak langsung dihapus, jadi rollback aman.

## Yang perlu disiapkan pemilik

1. **VPS**: Biznet Gio NEO Lite XS 1.1 (1 vCPU, 1 GB RAM, 60 GB SSD), region Jakarta, OS **Ubuntu 24.04 LTS 64-bit**. Saat membuat VPS, tempel public key SSH:
   ```text
   ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOB+TP/T5DC3SSWq8hJ8Q4J4RX51MfrIOsd5srS6nAcQ kunci-bot-vps
   ```
   Private key tetap di PC pemilik (`~/.ssh/kunci-bot-vps`), jangan dikirim ke chat.
2. **Domain**: satu subdomain/domain, misalnya `bot.domainanda.com` atau `kunci.domainanda.com`, dengan **A record → IP publik VPS**. Jika memakai Cloudflare, awalnya set DNS-only (awan abu-abu) sampai sertifikat HTTPS Caddy terbit, atau pastikan proxy mode tidak memblokir validasi TLS.
3. **Nilai environment HOKAS existing** (dari panel Environment HOKAS): `DISCORD_TOKEN`, `OPENROUTER_API_KEY`, `DATABASE_URL`, `DISCORD_OAUTH_CLIENT_SECRET`, dan nilai lain yang relevan. **Salin langsung ke `/opt/kunci-bot/.env` di VPS, jangan dikirim lewat chat.**
4. **IP publik VPS + domain** dikirim ke assistant setelah VPS jadi. Assistant bisa lanjut SSH dari PC pemilik memakai private key yang sudah ada.

## 1. Verifikasi DNS (dari PC pemilik)

```powershell
Resolve-DnsName bot.domainanda.com -Type A
```

Harus mengembalikan IP publik VPS. Tunggu propagasi sebelum mengharapkan Caddy mendapat sertifikat HTTPS.

## 2. Install di VPS (sekali jalan)

Dari PC pemilik:

```powershell
ssh -i "$env:USERPROFILE\.ssh\kunci-bot-vps" root@IP_VPS
```

Di VPS sebagai root:

```bash
export KUNCI_DOMAIN="bot.domainanda.com"
curl -fsSL "https://raw.githubusercontent.com/muhtitamuazam-cyber/kunci-bot/codex/kunci-bot-upgrade-20261216/deploy/install-vps.sh" -o /root/install-vps.sh
bash /root/install-vps.sh
```

Install pertama akan:

- install Node.js 22, Caddy, git, dan paket dasar;
- clone repo branch `codex/kunci-bot-upgrade-20261216` ke `/opt/kunci-bot`;
- `npm ci`;
- membuat `/opt/kunci-bot/.env` dari template lalu berhenti.

## 3. Isi `/opt/kunci-bot/.env`

```bash
nano /opt/kunci-bot/.env
chmod 600 /opt/kunci-bot/.env
```

Nilai wajib (lihat `deploy/.env.vps.example`):

| Key | Nilai |
|---|---|
| `DISCORD_TOKEN` | token bot existing (sama dengan HOKAS) |
| `DISCORD_CLIENT_ID` | `1545636382318272552` |
| `OPENROUTER_API_KEY` | key existing |
| `OPENROUTER_MODEL` | `openrouter/free` |
| `REGISTER_COMMANDS_ON_START` | `true` |
| `ENABLE_MESSAGE_CONTENT_INTENT` | `true` |
| `DATABASE_URL` | PostgreSQL existing (sama persis dengan HOKAS) |
| `DISCORD_OAUTH_CLIENT_ID` | `1545636382318272552` |
| `DISCORD_OAUTH_CLIENT_SECRET` | secret OAuth existing (jangan reset) |
| `DISCORD_OAUTH_REDIRECT_URI` | `https://bot.domainanda.com/auth/discord/callback` |
| `DASHBOARD_SESSION_SECRET` | pakai nilai lama atau `openssl rand -hex 32` |
| `DASHBOARD_GUILD_ID` | `1507017917324333137` |
| `DASHBOARD_HOST` | `127.0.0.1` |
| `DASHBOARD_PORT` | `8787` |

Aturan penting:

- **Jangan tulis baris `PORT=...`** di `.env`. Kode dashboard memprioritaskan `PORT`; jika diisi, dashboard tidak lagi bind ke `127.0.0.1:8787`.
- Jangan pakai tanda kutip pada nilai.
- Jangan upload `.env` dari Windows dengan CRLF; ketik langsung di VPS atau konversi dengan `sed -i 's/\r$//' /opt/kunci-bot/.env`.
- `TENOR_API_KEY` opsional; `BOT_TIMEZONE=Asia/Jakarta` opsional (default sudah Jakarta).

## 4. Jalankan ulang installer (pre-cutover)

```bash
bash /root/install-vps.sh
```

Installer akan:

1. memvalidasi `.env` (ID aplikasi, redirect URI, host/port dashboard, tidak ada `PORT`);
2. menjalankan test suite **di salinan terisolasi** (`/tmp`), bukan di `/opt/kunci-bot/data`;
3. menulis `/etc/caddy/Caddyfile` untuk domain dan mengaktifkan Caddy (HTTPS otomatis);
4. memasang systemd unit `kunci-bot`, `enable`, dan **belum menjalankan bot** kecuali `KUNCI_START_NOW=1`;
5. mengaktifkan UFW untuk OpenSSH, 80/tcp, 443/tcp. Jika SSH memakai port selain 22, jalankan `ufw allow <port>/tcp` dulu atau set `KUNCI_CONFIGURE_UFW=0`.

Cek Caddy dan sertifikat (dari PC pemilik):

```powershell
curl.exe -sS -I https://bot.domainanda.com/
```

Selama bot belum di-start, Caddy boleh mengembalikan `502`, yang penting handshake TLS berhasil dan tidak ada error sertifikat. Cek log jika perlu:

```bash
journalctl -u caddy -n 50 --no-pager
systemctl status kunci-bot caddy --no-pager
```

## 5. Tambahkan Redirect URI baru di Discord Developer Portal

1. Buka Discord Developer Portal → application `1545636382318272552` → **OAuth2**.
2. Tambahkan `https://bot.domainanda.com/auth/discord/callback` ke **Redirects**.
3. Simpan. **Biarkan redirect HOKAS lama tetap ada** sampai migrasi terbukti stabil (untuk rollback).
4. Jangan reset token bot atau client secret.

## 6. Cutover

1. Di panel HOKAS, **Stop** server bot (jangan delete dulu). Pastikan tidak ada instance lain yang berjalan.
2. Di VPS:
   ```bash
   systemctl start kunci-bot
   journalctl -u kunci-bot -f
   ```
   Log yang diharapkan:
   - `JSON snapshot persistence: waiting for database` (atau langsung connected)
   - `KUNCI BOT ready as ...`
   - `Database: connected`
   - `PostgreSQL JSON snapshots: connected (7 found, 7 restored, 0 uploaded, ...)` — jumlah bisa sedikit berbeda.
3. Di terminal lain, verifikasi:
   ```bash
   curl -fsS https://bot.domainanda.com/healthz
   curl -fsS https://bot.domainanda.com/api/status
   ```
   Pastikan `ok=true`, `botReady=true`, `database.connected=true`, `jsonPersistence.connected=true`, `jsonPersistence.backend="postgresql"`, `snapshots` minimal 7, `intents.messageContent=true`.
4. Dari PC pemilik, jalankan smoke live ke domain baru:
   ```powershell
   cd C:\path\ke\kunci-bot-starter
   $env:KUNCI_BASE_URL = "https://bot.domainanda.com"
   npm.cmd run smoke:live
   ```
   Hapus/ubah `KUNCI_BASE_URL` setelah selesai jika tidak ingin default berubah untuk shell itu.
5. Di Discord `+KUNCI+ OFFICIAL`, uji cepat: `/ping`, `/help`, `/balance`, `/rank`, `/zepetofeed status`, `/serverstats`.
6. Buka `https://bot.domainanda.com/auth/discord`, login dengan akun staff yang berhak; cek dashboard termuat dan `/api/dashboard` 200.

## 7. Rollback (jika VPS bermasalah)

1. Di VPS: `systemctl stop kunci-bot`.
2. Di panel HOKAS: start kembali bot, tunggu status Running.
3. Tidak ada data hilang: perubahan selama VPS hidup tersimpan di PostgreSQL existing dan akan dipulihkan HOKAS saat start. Jangan pernah menyalakan HOKAS dan VPS bersamaan.
4. Redirect URI lama HOKAS masih ada di Developer Portal sampai dibersihkan setelah stabil.

## 8. Setelah stabil (24–48 jam)

- Hapus redirect URI HOKAS lama dari Discord Developer Portal.
- Stop/hapus server HOKAS agar tidak ada tagihan atau kebingungan.
- Perbarui dokumentasi status live (domain, IP, bukti `/healthz` dan smoke).
- Opsional: aktifkan backup/point-in-time recovery di provider PostgreSQL (Supabase) dan simpan salinan `.env` di password manager pemilik.

## Update bot di VPS

Setelah perubahan di-push ke branch `codex/kunci-bot-upgrade-20261216`, jalankan ulang installer sebagai root:

```bash
KUNCI_DOMAIN="bot.domainanda.com" bash /root/install-vps.sh
```

Installer mengambil commit terbaru (`git reset --hard origin/<branch>`), menjalankan `npm ci`, test terisolasi, memperbarui Caddy/systemd, dan me-restart service yang sedang aktif. File `.env` dan `data/` tidak disentuh.

Untuk test manual tanpa menyentuh data produksi:

```bash
bash /opt/kunci-bot/deploy/test-isolated.sh
```

> **Peringatan:** jangan jalankan `npm test` langsung di `/opt/kunci-bot`. Test suite menulis file JSON ke `data/` relatif terhadap working directory; pada startup berikutnya file test yang lebih baru bisa diunggah ke PostgreSQL dan menimpa snapshot produksi. Gunakan `deploy/test-isolated.sh` atau installer.

## Troubleshooting

| Gejala | Periksa |
|---|---|
| Caddy tidak dapat sertifikat | DNS A record belum mengarah ke IP VPS / port 80 tertutup / proxy Cloudflare; lihat `journalctl -u caddy` |
| `healthz` 503 setelah start | Bot belum `ready`; lihat `journalctl -u kunci-bot -n 100`; cek token & koneksi Discord |
| `database.connected=false` | `DATABASE_URL` salah/terblokir; cek log `database_init_error`; pastikan PostgreSQL mengizinkan koneksi dari IP VPS |
| `jsonPersistence` tidak restored | Pastikan `DATABASE_URL` sama dengan HOKAS; tabel `kunci_json_snapshots` ada; cek log startup |
| Dashboard 503 `bot_not_in_dashboard_guild` | `DASHBOARD_GUILD_ID` salah atau bot belum siap |
| Login OAuth gagal `redirect_uri` | Redirect di Developer Portal harus persis `https://<DOMAIN>/auth/discord/callback`, sama dengan `.env` |
| Service restart terus | `journalctl -u kunci-bot -n 100`; cek `.env` (Node butuh `DISCORD_TOKEN`); cek `ProtectSystem` tidak memblokir path data |

## Keamanan

- `.env` mode `600`, milik user `kunci`; tidak pernah di-commit atau dikirim ke chat.
- Service berjalan sebagai user non-root `kunci` dengan `NoNewPrivileges`, `ProtectSystem=strict`, `PrivateTmp`, dan hanya `data/` yang writable.
- Dashboard bind ke `127.0.0.1:8787`; akses publik hanya lewat Caddy HTTPS.
- UFW hanya membuka OpenSSH, 80, dan 443. Matikan password SSH login bila perlu (`PasswordAuthentication no`) setelah yakin login key berhasil.
