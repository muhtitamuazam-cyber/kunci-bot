import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { emojiCategories } from './emoji-center.js';

const emojiCategoryChoices = emojiCategories.map(value => ({ name: value === 'amk+69' ? 'AMK+69' : value.toUpperCase(), value }));

export const commands = [
  new SlashCommandBuilder()
    .setName('help')
    .setDescription('Menampilkan bantuan KUNCI BOT.'),
  new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Memeriksa koneksi KUNCI BOT.'),
  new SlashCommandBuilder()
    .setName('ask')
    .setDescription('Ajukan pertanyaan kepada asisten AI KUNCI.')
    .addStringOption(option => option
      .setName('question')
      .setDescription('Pertanyaan kamu')
      .setRequired(true)),
  new SlashCommandBuilder().setName('chat').setDescription('Chat dengan AI KUNCI.').addStringOption(o => o.setName('message').setDescription('Pesan').setRequired(true)),
  new SlashCommandBuilder().setName('translate').setDescription('Terjemahkan teks.').addStringOption(o => o.setName('text').setDescription('Teks').setRequired(true)).addStringOption(o => o.setName('language').setDescription('Bahasa tujuan').setRequired(true)),
  new SlashCommandBuilder().setName('summarize').setDescription('Ringkas teks.').addStringOption(o => o.setName('text').setDescription('Teks').setRequired(true)),
  new SlashCommandBuilder().setName('explain').setDescription('Jelaskan topik.').addStringOption(o => o.setName('topic').setDescription('Topik').setRequired(true)),
  new SlashCommandBuilder().setName('forgetme').setDescription('Hapus memory AI pribadi kamu.'),
  new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Menampilkan informasi server saat ini.'),
  new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Menampilkan informasi member.')
    .addUserOption(option => option
      .setName('member')
      .setDescription('Member yang ingin dilihat')),
  new SlashCommandBuilder().setName('invites').setDescription('Melihat statistik invite kamu.'),
  new SlashCommandBuilder().setName('profile').setDescription('Melihat profil lengkap member.').addUserOption(o => o.setName('member').setDescription('Member')),
  new SlashCommandBuilder().setName('memberstats').setDescription('Melihat statistik member server.').addUserOption(o => o.setName('member').setDescription('Member')),
  new SlashCommandBuilder().setName('serverstats').setDescription('Melihat statistik server.'),
  new SlashCommandBuilder().setName('achievements').setDescription('Melihat achievement kamu.'),
  new SlashCommandBuilder().setName('mission').setDescription('Lihat atau klaim mission.').addSubcommand(s => s.setName('status').setDescription('Lihat daily mission')).addSubcommand(s => s.setName('claim').setDescription('Klaim daily mission')).addSubcommand(s => s.setName('weekly').setDescription('Lihat weekly mission')).addSubcommand(s => s.setName('weeklyclaim').setDescription('Klaim weekly mission')),
  new SlashCommandBuilder()
    .setName('avatar')
    .setDescription('Menampilkan avatar member.')
    .addUserOption(option => option
      .setName('member')
      .setDescription('Member yang avatarnya ingin dilihat')),
  new SlashCommandBuilder().setName('banner').setDescription('Menampilkan banner profil member.').addUserOption(o => o.setName('member').setDescription('Member')),
  new SlashCommandBuilder().setName('meme').setDescription('Mengambil meme dari provider gratis.'),
  new SlashCommandBuilder().setName('gif').setDescription('Cari GIF gratis tanpa API key.').addStringOption(o => o.setName('query').setDescription('Kata kunci GIF').setMaxLength(120).setRequired(true)),
  new SlashCommandBuilder().setName('balance').setDescription('Melihat saldo KUNCI Coin.'),
  new SlashCommandBuilder().setName('daily').setDescription('Mengambil bonus harian.'),
  new SlashCommandBuilder().setName('work').setDescription('Bekerja untuk mendapatkan KUNCI Coin.'),
  new SlashCommandBuilder().setName('inventory').setDescription('Melihat inventory kamu.'),
  new SlashCommandBuilder().setName('shop').setDescription('Melihat toko KUNCI Coin.'),
  new SlashCommandBuilder().setName('buy').setDescription('Membeli item dari toko.').addStringOption(o => o.setName('item').setDescription('ID item dari /shop').setRequired(true)),
  new SlashCommandBuilder().setName('use').setDescription('Menggunakan item dari inventory.').addStringOption(o => o.setName('item').setDescription('Item yang ingin digunakan').setRequired(true).addChoices({ name: 'XP Scroll', value: 'xp-scroll' }, { name: 'Legacy Role Color Voucher', value: 'role-color' }, { name: 'Legacy Lucky Box', value: 'lucky-box' })),
  new SlashCommandBuilder().setName('transfer').setDescription('Mengirim KUNCI Coin ke member lain.').addUserOption(o => o.setName('member').setDescription('Penerima').setRequired(true)).addIntegerOption(o => o.setName('amount').setDescription('Jumlah coin').setMinValue(1).setRequired(true)),
  new SlashCommandBuilder().setName('claim').setDescription('Klaim bonus komunitas sekali sehari.'),
  new SlashCommandBuilder().setName('emojilist').setDescription('Melihat emoji custom server berdasarkan kategori nama.').addStringOption(o => o.setName('category').setDescription('Kategori yang ditandai pada nama emoji').addChoices(...emojiCategoryChoices)),
  new SlashCommandBuilder().setName('emoji').setDescription('Membuka emoji center server berdasarkan kategori nama.').addStringOption(o => o.setName('category').setDescription('Kategori yang ditandai pada nama emoji').addChoices(...emojiCategoryChoices)),
  new SlashCommandBuilder().setName('sticker').setDescription('Mengirim sticker server acak berdasarkan kategori nama.').addStringOption(o => o.setName('category').setDescription('Kategori yang ditandai pada nama sticker').addChoices(...emojiCategoryChoices)),
  new SlashCommandBuilder().setName('randomemoji').setDescription('Mengirim emoji custom acak berdasarkan kategori nama.').addStringOption(o => o.setName('category').setDescription('Kategori yang ditandai pada nama emoji').addChoices(...emojiCategoryChoices)),
  new SlashCommandBuilder().setName('randomsticker').setDescription('Mengirim sticker server acak berdasarkan kategori nama.').addStringOption(o => o.setName('category').setDescription('Kategori yang ditandai pada nama sticker').addChoices(...emojiCategoryChoices)),
  new SlashCommandBuilder().setName('addemoji').setDescription('Menambahkan emoji dari URL (butuh Manage Expressions).').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions).addStringOption(o => o.setName('name').setDescription('Nama emoji').setRequired(true)).addStringOption(o => o.setName('url').setDescription('URL gambar PNG/JPG/GIF').setRequired(true)),
  new SlashCommandBuilder().setName('role').setDescription('Mengatur role member.').setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles).addSubcommand(s => s.setName('add').setDescription('Menambahkan role').addUserOption(o => o.setName('member').setDescription('Member').setRequired(true)).addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true))).addSubcommand(s => s.setName('remove').setDescription('Menghapus role').addUserOption(o => o.setName('member').setDescription('Member').setRequired(true)).addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true))),
  new SlashCommandBuilder().setName('selfrole').setDescription('Tambah/hapus role komunitas yang ditandai self-.').addRoleOption(o => o.setName('role').setDescription('Role self- atau self:').setRequired(true)),
  new SlashCommandBuilder().setName('rolepanel').setDescription('Buat panel role self-service dengan tombol.').setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles).addRoleOption(o => o.setName('role1').setDescription('Role self- atau self: pertama').setRequired(true)).addRoleOption(o => o.setName('role2').setDescription('Role kedua (opsional)')).addRoleOption(o => o.setName('role3').setDescription('Role ketiga (opsional)')).addRoleOption(o => o.setName('role4').setDescription('Role keempat (opsional)')).addRoleOption(o => o.setName('role5').setDescription('Role kelima (opsional)')),
  new SlashCommandBuilder().setName('autorole').setDescription('Konfigurasi role otomatis member baru.').setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles).addSubcommand(s => s.setName('set').setDescription('Atur auto-role').addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true))).addSubcommand(s => s.setName('disable').setDescription('Matikan auto-role')).addSubcommand(s => s.setName('status').setDescription('Lihat auto-role')), 
  new SlashCommandBuilder().setName('levelrole').setDescription('Atur role reward berdasarkan level.').setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles).addSubcommand(s => s.setName('set').setDescription('Atur role untuk level').addIntegerOption(o => o.setName('level').setDescription('Level minimum').setMinValue(1).setMaxValue(1000).setRequired(true)).addRoleOption(o => o.setName('role').setDescription('Role reward').setRequired(true))).addSubcommand(s => s.setName('remove').setDescription('Hapus reward pada level').addIntegerOption(o => o.setName('level').setDescription('Level').setMinValue(1).setMaxValue(1000).setRequired(true))).addSubcommand(s => s.setName('list').setDescription('Lihat semua role reward')),
  new SlashCommandBuilder().setName('verification').setDescription('Konfigurasi role verifikasi member.').setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles).addSubcommand(s => s.setName('set').setDescription('Atur role verifikasi').addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true))).addSubcommand(s => s.setName('disable').setDescription('Matikan verifikasi')).addSubcommand(s => s.setName('status').setDescription('Lihat konfigurasi verifikasi')),
  new SlashCommandBuilder().setName('verify').setDescription('Verifikasi akunmu di server.'),
  new SlashCommandBuilder().setName('starboard').setDescription('Konfigurasi kanal starboard.').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels).addSubcommand(s => s.setName('set').setDescription('Atur kanal starboard').addChannelOption(o => o.setName('channel').setDescription('Kanal tujuan').setRequired(true))).addSubcommand(s => s.setName('disable').setDescription('Matikan starboard')).addSubcommand(s => s.setName('status').setDescription('Lihat konfigurasi starboard')),
  new SlashCommandBuilder().setName('lfg').setDescription('Cari squad untuk mabar.').addSubcommand(s => s.setName('create').setDescription('Buat posting LFG').addStringOption(o => o.setName('game').setDescription('Game').setMaxLength(60).setRequired(true)).addStringOption(o => o.setName('details').setDescription('Detail kebutuhan').setMaxLength(500).setRequired(true))).addSubcommand(s => s.setName('list').setDescription('Lihat posting LFG aktif.')).addSubcommand(s => s.setName('join').setDescription('Tunjukkan minat pada posting LFG').addStringOption(o => o.setName('id').setDescription('ID dari /lfg list').setRequired(true))).addSubcommand(s => s.setName('leave').setDescription('Batalkan minat dari posting LFG').addStringOption(o => o.setName('id').setDescription('ID posting LFG').setRequired(true))).addSubcommand(s => s.setName('close').setDescription('Tutup posting LFG milikmu').addStringOption(o => o.setName('id').setDescription('ID posting LFG').setRequired(true))),
  new SlashCommandBuilder().setName('squad').setDescription('Buat dan kelola squad game komunitas.').addSubcommand(s => s.setName('create').setDescription('Buat squad').addStringOption(o => o.setName('name').setDescription('Nama squad').setMaxLength(60).setRequired(true)).addStringOption(o => o.setName('game').setDescription('Game').setMaxLength(40).setRequired(true)).addIntegerOption(o => o.setName('capacity').setDescription('Kapasitas 2-20 member').setMinValue(2).setMaxValue(20))).addSubcommand(s => s.setName('list').setDescription('Lihat squad yang masih terbuka')).addSubcommand(s => s.setName('join').setDescription('Gabung squad').addStringOption(o => o.setName('id').setDescription('ID squad').setRequired(true))).addSubcommand(s => s.setName('leave').setDescription('Keluar atau tutup squad milikmu').addStringOption(o => o.setName('id').setDescription('ID squad').setRequired(true))),
  new SlashCommandBuilder().setName('event').setDescription('Kelola event komunitas.').addSubcommand(s => s.setName('create').setDescription('Buat event').addStringOption(o => o.setName('name').setDescription('Nama event').setRequired(true)).addStringOption(o => o.setName('time').setDescription('ISO 8601 dengan zona waktu').setRequired(true))).addSubcommand(s => s.setName('list').setDescription('Lihat event.')),
  new SlashCommandBuilder().setName('randomteam').setDescription('Membagi member menjadi tim acak.').addStringOption(o => o.setName('members').setDescription('Mention atau ID dipisahkan spasi').setRequired(true)).addIntegerOption(o => o.setName('size').setDescription('Ukuran tim').setMinValue(1).setMaxValue(10).setRequired(true)),
  new SlashCommandBuilder().setName('tournament').setDescription('Kelola turnamen dan scrim komunitas.').addSubcommand(s => s.setName('create').setDescription('Buat turnamen').addStringOption(o => o.setName('name').setDescription('Nama turnamen').setRequired(true)).addStringOption(o => o.setName('game').setDescription('Game').setRequired(true)).addStringOption(o => o.setName('time').setDescription('Waktu event').setRequired(true))).addSubcommand(s => s.setName('list').setDescription('Lihat turnamen')).addSubcommand(s => s.setName('register').setDescription('Daftar turnamen').addStringOption(o => o.setName('id').setDescription('ID turnamen').setRequired(true))),
  new SlashCommandBuilder().setName('giveaway').setDescription('Buat giveaway hadiah non-uang.').setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents).addIntegerOption(o => o.setName('minutes').setDescription('Durasi 1-10080 menit').setMinValue(1).setMaxValue(10080).setRequired(true)).addStringOption(o => o.setName('prize').setDescription('Nama hadiah').setMaxLength(200).setRequired(true)),
  new SlashCommandBuilder().setName('timeout').setDescription('Memberi timeout pada member.').setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers).addUserOption(o => o.setName('member').setDescription('Member target').setRequired(true)).addIntegerOption(o => o.setName('minutes').setDescription('Durasi menit (1-40320)').setMinValue(1).setMaxValue(40320).setRequired(true)),
  new SlashCommandBuilder().setName('kick').setDescription('Mengeluarkan member.').setDefaultMemberPermissions(PermissionFlagsBits.KickMembers).addUserOption(o => o.setName('member').setDescription('Member target').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('Alasan')),
  new SlashCommandBuilder().setName('ban').setDescription('Ban member.').setDefaultMemberPermissions(PermissionFlagsBits.BanMembers).addUserOption(o => o.setName('member').setDescription('Member target').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('Alasan')),
  new SlashCommandBuilder().setName('poll').setDescription('Membuat polling ya/tidak.').addStringOption(o => o.setName('question').setDescription('Pertanyaan polling').setRequired(true)),
  new SlashCommandBuilder().setName('suggest').setDescription('Mengirim saran ke channel ini.').addStringOption(o => o.setName('idea').setDescription('Saran kamu').setRequired(true)),
  new SlashCommandBuilder().setName('quote').setDescription('Membuat quote singkat.').addStringOption(o => o.setName('text').setDescription('Isi quote').setRequired(true)),
  new SlashCommandBuilder().setName('birthday').setDescription('Atur atau lihat ulang tahun.').addSubcommand(s => s.setName('set').setDescription('Simpan tanggal MM-DD').addStringOption(o => o.setName('date').setDescription('MM-DD').setRequired(true))).addSubcommand(s => s.setName('list').setDescription('Lihat daftar ulang tahun.')),
  new SlashCommandBuilder().setName('report').setDescription('Laporkan member ke staff.').addUserOption(o => o.setName('member').setDescription('Member').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('Alasan').setMaxLength(500).setRequired(true)),
  new SlashCommandBuilder().setName('reports').setDescription('Tinjau dan selesaikan laporan member.').setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers).addSubcommand(s => s.setName('list').setDescription('Lihat laporan terbuka')).addSubcommand(s => s.setName('resolve').setDescription('Tandai laporan selesai').addStringOption(o => o.setName('id').setDescription('ID laporan').setRequired(true)).addStringOption(o => o.setName('note').setDescription('Catatan penyelesaian').setMaxLength(500))),
  new SlashCommandBuilder().setName('ticket').setDescription('Buat atau tutup ticket support.').addSubcommand(s => s.setName('create').setDescription('Buat ticket pribadi').addStringOption(o => o.setName('subject').setDescription('Subjek ticket').setRequired(true))).addSubcommand(s => s.setName('close').setDescription('Tutup ticket channel ini.')),
  new SlashCommandBuilder().setName('remind').setDescription('Buat, lihat, atau batalkan pengingat pribadi.').addIntegerOption(o => o.setName('minutes').setDescription('Menit dari sekarang (1-1440)').setMinValue(1).setMaxValue(1440)).addStringOption(o => o.setName('message').setDescription('Isi pengingat')).addStringOption(o => o.setName('id').setDescription('ID pengingat milikmu yang akan dibatalkan')),
  new SlashCommandBuilder().setName('rank').setDescription('Melihat level dan XP kamu.'),
  new SlashCommandBuilder().setName('leaderboard').setDescription('Melihat peringkat member berdasarkan XP atau coin.').addStringOption(o => o.setName('category').setDescription('Kategori peringkat').addChoices({ name: 'XP', value: 'xp' }, { name: 'KUNCI Coin', value: 'coins' })),
  new SlashCommandBuilder().setName('warn').setDescription('Memberi peringatan kepada member.').setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers).addUserOption(o => o.setName('member').setDescription('Member target').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('Alasan').setRequired(true)),
  new SlashCommandBuilder().setName('warnings').setDescription('Melihat peringatan member.').setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers).addUserOption(o => o.setName('member').setDescription('Member target').setRequired(true)),
  new SlashCommandBuilder().setName('auditlog').setDescription('Melihat audit log moderasi terbaru.').setDefaultMemberPermissions(PermissionFlagsBits.ViewAuditLog),
].map(command => command.toJSON());
