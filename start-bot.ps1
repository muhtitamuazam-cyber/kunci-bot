$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $project
$env:DISCORD_TOKEN = [Environment]::GetEnvironmentVariable('DISCORD_TOKEN', 'User')
$env:OPENROUTER_API_KEY = [Environment]::GetEnvironmentVariable('OPENROUTER_API_KEY', 'User')
if ([string]::IsNullOrWhiteSpace($env:DISCORD_TOKEN)) { throw 'DISCORD_TOKEN is not configured.' }
node src/index.js
