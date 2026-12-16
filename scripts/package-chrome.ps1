param(
  [ValidateSet('chrome', 'firefox')]
  [string]$Browser = 'chrome'
)

$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot -Parent
$dist = Join-Path $project 'dist'
$build = Join-Path $dist $Browser
$browserLabel = if ($Browser -eq 'firefox') { 'Firefox' } else { 'Chrome' }
$manifest = Get-Content (Join-Path $build 'manifest.json') -Raw | ConvertFrom-Json
if ($manifest.manifest_version -ne 3 -or $manifest.version -notmatch '^\d+(\.\d+){0,3}$') {
  throw "An invalid $browserLabel manifest was built."
}
if ($manifest.content_security_policy.extension_pages -match "'unsafe-eval'") {
  throw "The $browserLabel extension CSP permits unsafe evaluation."
}

$required = @($manifest.action.default_popup, 'LICENSE.txt', 'THIRD-PARTY-NOTICES.txt')
if ($Browser -eq 'firefox') {
  $required += $manifest.options_ui.page
  $required += @($manifest.background.scripts)
} else {
  $required += $manifest.options_page, $manifest.background.service_worker
}
$required += $manifest.icons.PSObject.Properties.Value
$required += $manifest.action.default_icon.PSObject.Properties.Value
$required += $manifest.content_scripts | ForEach-Object { $_.js + $_.css | Where-Object { $_ } }
$required += $manifest.web_accessible_resources | ForEach-Object { $_.resources }
foreach ($entry in ($required | Sort-Object -Unique)) {
  if (!$entry -or !(Test-Path (Join-Path $build $entry) -PathType Leaf)) {
    throw "The $browserLabel package is missing: $entry"
  }
}

foreach ($file in (Get-ChildItem -LiteralPath $build -File -Recurse -Force)) {
  if ($file.Name -match '(^\.env|\.(map|pem|key|pfx)$)') {
    throw "The package contains a prohibited file: $($file.Name)"
  }
  if ($file.Extension -eq '.js' -and (Get-Content -LiteralPath $file.FullName -Raw) -match '\beval\s*\(|\bnew\s+Function\s*\(') {
    throw "Dynamic JavaScript execution found in $($file.Name)"
  }
  if ($file.Extension -eq '.html' -and (Get-Content -LiteralPath $file.FullName -Raw) -match '<script\b[^>]*\bsrc\s*=\s*["''](?:https?:)?//') {
    throw "Remote script found in $($file.Name)"
  }
}

$zip = Join-Path $dist "Aqua-$browserLabel-$($manifest.version).zip"
$tempZip = Join-Path $dist "Aqua-$browserLabel-$([guid]::NewGuid()).tmp"
try {
  [System.IO.Compression.ZipFile]::CreateFromDirectory($build, $tempZip)
  $archive = [System.IO.Compression.ZipFile]::OpenRead($tempZip)
  try {
    if (!$archive.GetEntry('manifest.json')) { throw 'The ZIP must have manifest.json at its root.' }
  } finally {
    $archive.Dispose()
  }
  Move-Item -LiteralPath $tempZip -Destination $zip -Force
} finally {
  if (Test-Path -LiteralPath $tempZip) { Remove-Item -LiteralPath $tempZip }
}
$hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
Set-Content -LiteralPath "$zip.sha256" -Value "$hash  $(Split-Path $zip -Leaf)" -Encoding ascii
Write-Output $zip
Write-Output "SHA256 $hash"
