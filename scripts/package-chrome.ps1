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
$package = Get-Content (Join-Path $project 'package.json') -Raw | ConvertFrom-Json
if ($manifest.manifest_version -ne 3 -or $manifest.version -notmatch '^\d+(\.\d+){0,3}$') {
  throw "An invalid $browserLabel manifest was built."
}
if ($manifest.version -ne $package.version) { throw 'Package and manifest versions differ.' }
if ($manifest.name -ne 'Aqua by TechBoy - Auto Sync Code to GitHub' -or $manifest.short_name -ne 'Aqua') {
  throw 'Unexpected release branding.'
}
if ($manifest.homepage_url -ne 'https://techboy.bbroot.com/aqua/') { throw 'Unexpected official product URL.' }
if (@($manifest.permissions) | Where-Object { $_ -in @('clipboardRead', 'clipboardWrite', 'offscreen', '<all_urls>') }) {
  throw 'The package requests a prohibited permission.'
}
$permissionComparison = $null
if ($Browser -eq 'chrome') {
  $baselineText = & git -C $project show 'v1.4.4:manifest/manifest.chrome.json'
  if ($LASTEXITCODE -ne 0) { throw 'Cannot read the published v1.4.4 manifest baseline.' }
  $baseline = ($baselineText -join "`n") | ConvertFrom-Json
  if (Compare-Object @($baseline.permissions | Sort-Object) @($manifest.permissions | Sort-Object)) {
    throw 'The Chrome API permissions differ from the published v1.4.4 baseline. Review before packaging.'
  }
  $approvedPermissionsPath = Join-Path $project 'scripts/permission-baseline.chrome.json'
  if (!(Test-Path -LiteralPath $approvedPermissionsPath -PathType Leaf)) {
    throw 'The approved Chrome permission baseline is missing.'
  }
  $approvedPermissions = Get-Content $approvedPermissionsPath -Raw | ConvertFrom-Json
  foreach ($field in @('permissions', 'host_permissions')) {
    if (Compare-Object @($approvedPermissions.$field | Sort-Object) @($manifest.$field | Sort-Object)) {
      throw "The Chrome $field differ from the approved v2 permission baseline. Review before packaging."
    }
  }
  if ($manifest.key -ne $baseline.key -or $manifest.update_url -ne $baseline.update_url) {
    throw 'Extension identity or update configuration changed.'
  }
  $permissionComparison = 'Unchanged from v1.4.4 (API and host permissions)'
}
if ($manifest.content_security_policy.extension_pages -match "'unsafe-eval'") {
  throw "The $browserLabel extension CSP permits unsafe evaluation."
}

$required = @($manifest.action.default_popup, 'welcome.html', 'uninstall.html', 'content.js', 'LICENSE.txt', 'THIRD-PARTY-NOTICES.txt')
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
  if ($file.Name -match '(^\.env|\.(map|pem|key|pfx|log|ts|tsx|zip)$|^package(-lock)?\.json$)' -or
      $file.FullName -match '[\\/](node_modules|tests|\.git|\.github|artifacts)[\\/]') {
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
$archive = [System.IO.Compression.ZipFile]::OpenRead($zip)
try {
  $fileList = @($archive.Entries | ForEach-Object { $_.FullName } | Sort-Object)
  foreach ($entry in $archive.Entries) {
    if ($entry.FullName -match '(^/|(^|/)\.\.(/|$)|\\)') { throw 'Unsafe ZIP entry path.' }
  }
} finally { $archive.Dispose() }
@{
  version = $manifest.version
  name = $manifest.name
  sourceCommit = (& git -C $project rev-parse HEAD)
  sourceDirty = [bool]((& git -C $project status --porcelain --untracked-files=no) -join '')
  bytes = (Get-Item -LiteralPath $zip).Length
  sha256 = $hash
  permissionComparison = $permissionComparison
  permissions = @($manifest.permissions)
  hostPermissions = @($manifest.host_permissions)
  files = $fileList
} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath "$zip.audit.json" -Encoding utf8
Write-Output $zip
Write-Output "SHA256 $hash"
Write-Output "Files $($fileList.Count); bytes $((Get-Item -LiteralPath $zip).Length)"
