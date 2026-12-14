$ErrorActionPreference = 'Stop'
$siteRoot = Split-Path -Parent $PSScriptRoot
$fonts = Join-Path $siteRoot 'src/fonts'

# Run after the site build. The generated dictionary also contains guide and catalog messages.
# Send only the deduplicated Han characters and punctuation, never the source text or file paths.
$subset = @'
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.resolve(process.argv[1], name), 'utf8');
const messages = JSON.parse(read('dist/assets/zh-CN.json'));
const copy = JSON.stringify(messages) + read('src/site-v2.js') + '\u7b80\u4f53\u4e2d\u6587';
const chars = new Set(copy.match(/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/gu));
process.stdout.write(encodeURIComponent([...chars].sort().join('')));
'@
$escaped = & node -e $subset $siteRoot
if ($LASTEXITCODE -ne 0 -or $escaped -notmatch '^(%[0-9A-F]{2})+$') { throw 'Build the website before updating the font subset.' }
$characters = [Uri]::UnescapeDataString($escaped)
$requestUrl = 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400..700&display=swap&text=' + $escaped
$request = @{
    UseBasicParsing = $true
    MaximumRedirection = 0
    TimeoutSec = 30
    UserAgent = 'Mozilla/5.0 AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36'
}
$css = (Invoke-WebRequest -Uri $requestUrl @request).Content
$source = [regex]::Match($css, "src:\s*url\((https://fonts\.gstatic\.com/[^)]+)\)\s*format\('woff2'\)")
if (-not $source.Success -or [regex]::Matches($css, '@font-face').Count -ne 1 -or
    $css -notmatch "font-family:\s*'Noto Sans SC'" -or $css -notmatch 'font-weight:\s*400\s+700;') {
    throw 'Expected a single Noto Sans SC variable WOFF2 subset.'
}
$fontUrl = [Uri]$source.Groups[1].Value
if ($fontUrl.Host -ne 'fonts.gstatic.com') { throw 'Unexpected font host.' }

# Verify the upstream license without rewriting the tracked copy or its line endings.
$licenseUrl = 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/OFL.txt'
$license = (Invoke-WebRequest -Uri $licenseUrl @request).Content
$localLicense = [IO.File]::ReadAllText((Join-Path $fonts 'noto-sans-sc-OFL.txt'))
if ($license -notmatch 'SIL OPEN FONT LICENSE Version 1\.1' -or
    $license.Replace([string][char]13, '') -cne $localLicense.Replace([string][char]13, '')) {
    throw 'Noto Sans SC license changed. Review the upstream license first.'
}

$font = (Invoke-WebRequest -Uri $fontUrl @request).RawContentStream.ToArray()
if ($font.Length -lt 48 -or [Text.Encoding]::ASCII.GetString($font, 0, 4) -cne 'wOF2') {
    throw 'Invalid WOFF2 signature.'
}
$length = 16777216 * $font[8] + 65536 * $font[9] + 256 * $font[10] + $font[11]
if ($length -ne $font.Length) { throw 'Truncated WOFF2 response.' }
[IO.File]::WriteAllBytes((Join-Path $fonts 'noto-sans-sc-subset.woff2'), $font)
[IO.File]::WriteAllText((Join-Path $fonts 'noto-sans-sc-characters.txt'), $characters)
Write-Output ('Updated Chinese subset: ' + $characters.Length + ' characters.')
