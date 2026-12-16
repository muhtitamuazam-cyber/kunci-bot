$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $project
$userToken = [Environment]::GetEnvironmentVariable('DISCORD_TOKEN', 'User')
$userOpenRouterKey = [Environment]::GetEnvironmentVariable('OPENROUTER_API_KEY', 'User')
if (-not [string]::IsNullOrWhiteSpace($userToken)) { $env:DISCORD_TOKEN = $userToken }
if (-not [string]::IsNullOrWhiteSpace($userOpenRouterKey)) { $env:OPENROUTER_API_KEY = $userOpenRouterKey }
if ([string]::IsNullOrWhiteSpace($env:DISCORD_TOKEN)) {
  Write-Host 'Discord bot token belum ada di Windows User Environment.'
  Write-Host 'Set DISCORD_TOKEN di Windows User Environment menggunakan token bot existing. Jangan reset token tanpa rencana migrasi.'
  Write-Host 'Jangan kirim token lewat chat. Setelah diset, jalankan start-bot.ps1 lagi.'
  exit 1
}
if ([string]::IsNullOrWhiteSpace($env:OPENROUTER_API_KEY)) {
  Write-Host 'OPENROUTER_API_KEY belum diset; command bot tetap berjalan, fitur AI akan menampilkan status belum dikonfigurasi.'
}
$headers = @{ Authorization = "Bot $($env:DISCORD_TOKEN)" }
try {
  $null = Invoke-RestMethod -Uri 'https://discord.com/api/v10/users/@me' -Headers $headers -TimeoutSec 10
} catch {
  if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 401) {
    throw 'Discord menolak token tersimpan (HTTP 401). Periksa token di Discord Developer Portal; token tidak ditampilkan.'
  }
  throw 'Tidak dapat memvalidasi token ke Discord API. Periksa koneksi internet lalu jalankan kembali.'
} finally {
  $headers = $null
}
node src/index.js
