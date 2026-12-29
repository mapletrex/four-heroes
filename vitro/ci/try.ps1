# Installs the package on this Windows machine, makes a folder full of difficult files, lets the app test itself with them, and visits its Wi-Fi drop like a phone would
param($o, $cer)
$ErrorActionPreference = 'Continue'; $log = "$o\try.txt"; $here = Split-Path $PSCommandPath; function L($t) { "$((Get-Date).ToString('HH:mm:ss')) $t" | Tee-Object -Append $log }
Import-Certificate -FilePath $cer -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null; Import-Certificate -FilePath $cer -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
reg add HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock /t REG_DWORD /f /v AllowDevelopmentWithoutDevLicense /d 1 | Out-Null
$test = Test-Path "$here\site\selftest.js"
# --- the files
$t = 'C:\vt'; New-Item -ItemType Directory -Force "$t\in\deep", "$t\arc", "$t\pack\in7" | Out-Null
[IO.File]::WriteAllText("$t\in\a.txt", 'hello glass'); [IO.File]::WriteAllText("$t\in\hidden.txt", 'h'); [IO.File]::WriteAllText("$t\in\readonly.txt", 'r'); [IO.File]::WriteAllText("$t\in\Ärger & Spaß %20 #1.txt", 'u')
for ($i = 0; $i -lt 40; $i++) { $d = "$t\in\deep\d$($i % 5)\e"; New-Item -ItemType Directory -Force $d | Out-Null; [IO.File]::WriteAllText("$d\f $i.txt", "file $i") }
$r = [Random]::new(3); $b = [byte[]]::new(1MB); $f = [IO.File]::Create("$t\in\big.bin"); for ($i = 0; $i -lt 300; $i++) { $r.NextBytes($b); $f.Write($b, 0, $b.Length) }; $f.Close()
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
function Pic($n, $w, $h, $fmt, $turn) { $i = [Drawing.Bitmap]::new($w, $h); $g = [Drawing.Graphics]::FromImage($i); if ($fmt -ne [Drawing.Imaging.ImageFormat]::Png) { $g.Clear([Drawing.Color]::Navy) }; $g.FillEllipse([Drawing.Brushes]::Orange, 10, 10, $w / 2, $h / 2); if ($turn) { $p = [Runtime.Serialization.FormatterServices]::GetUninitializedObject([Drawing.Imaging.PropertyItem]); $p.Id = 274; $p.Type = 3; $p.Len = 2; $p.Value = [byte[]](6, 0); $i.SetPropertyItem($p) }; $i.Save($n, $fmt); $g.Dispose(); $i.Dispose() }
Pic "$t\in\pic.jpg" 1600 900 ([Drawing.Imaging.ImageFormat]::Jpeg); Pic "$t\in\huge.jpg" 8000 6000 ([Drawing.Imaging.ImageFormat]::Jpeg); Pic "$t\in\turned.jpg" 1600 900 ([Drawing.Imaging.ImageFormat]::Jpeg) $true; Pic "$t\in\clear.png" 700 500 ([Drawing.Imaging.ImageFormat]::Png)
Copy-Item "$here\clip.mp4" "$t\in\"
@'
import wave, struct, zipfile, tarfile, gzip, os
w = wave.open(r'C:\vt\in\long.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); s = b''.join(struct.pack('<hh', *(int(9000 * ((i // 60) % 2 * 2 - 1)),) * 2) for i in range(48000)); [w.writeframes(s) for _ in range(240)]; w.close()
P = r'C:\vt\pack'; A = r'C:\vt\arc' + '\\'
import shutil; shutil.copy(r'C:\vt\in\pic.jpg', P + r'\in7'); shutil.copy(r'C:\vt\in\a.txt', P + r'\in7'); os.makedirs(P + r'\in7\empty', exist_ok=True)
for m, e in (('w', ''), ('w:gz', '.gz'), ('w:xz', '.xz'), ('w:bz2', '.bz2')):
    with tarfile.open(A + 't.tar' + e, m) as z: z.add(P + r'\in7', 'in7')
with gzip.open(A + 'a.txt.gz', 'wb') as z: z.write(b'hello glass')
with zipfile.ZipFile(A + 'evil.zip', 'w') as z: z.writestr('../../evil1.txt', 'x'); z.writestr('C:/vt/evil2.txt', 'x'); z.writestr('..\\evil3.txt', 'x'); z.writestr('ok/con.txt', 'x'); z.writestr('ok/a:b?.txt', 'x')
open(A + 'broken.zip', 'wb').write(b'PK\x03\x04' + b'rubbish' * 50)
'@ | python -
7z a -bso0 "$t\arc\t.7z" "$t\pack\in7"; 7z a -bso0 -psecret -mhe=on "$t\arc\pw.7z" "$t\pack\in7"; 7z a -bso0 -psecret "$t\arc\pw2.7z" "$t\pack\in7"; 7z a -bso0 -tzip -psecret "$t\arc\pw.zip" "$t\pack\in7"; 7z a -bso0 -tzip -psecret -mem=AES256 "$t\arc\pwaes.zip" "$t\pack\in7"
foreach ($a in 'Rar.rar', 'Rar5.rar') { curl.exe -sLf -o "$t\arc\$a" "https://raw.githubusercontent.com/adamhathcock/sharpcompress/0.32.2/tests/TestArchives/Archives/$a"; L "$a $((Get-Item "$t\arc\$a" -ErrorAction SilentlyContinue).Length)" }
(Get-Item "$t\in\hidden.txt").Attributes = 'Hidden'; (Get-Item "$t\in\readonly.txt").IsReadOnly = $true; (Get-Item "$t\in\hidden.txt" -Force).LastWriteTimeUtc = [DateTime]'2021-02-03T04:05:06Z'; (Get-Item "$t\in\a.txt").LastWriteTimeUtc = [DateTime]::SpecifyKind([DateTime]'2020-01-03T04:05:06', 'Utc')
icacls $t /grant '*S-1-15-2-1:(OI)(CI)F' '*S-1-5-11:(OI)(CI)F' /T /Q | Select-Object -Last 1 | % { L $_ }
# --- drives that do not let anybody in, like the Xbox's own parts: does the app leave them alone when nobody presses anything?
if ($test) {
  function Disk($n, $l) { "create vdisk file=C:\$n.vhd maximum=40 type=fixed`nselect vdisk file=C:\$n.vhd`nattach vdisk`ncreate partition primary`nformat fs=ntfs quick label=$n`nassign letter=$l" | Set-Content "$env:RUNNER_TEMP\dp.txt"; diskpart /s "$env:RUNNER_TEMP\dp.txt" | Out-Null; icacls "${l}:\" /inheritance:r /deny '*S-1-1-0:(OI)(CI)F' | Out-Null; L "drive ${l}: $(if (Test-Path "${l}:\") { 'there' } else { 'missing' }), closed: $(try { [IO.Directory]::GetFiles("${l}:\") | Out-Null; 'NO' } catch { 'yes' })" }
  Disk lock1 V; Disk lock2 W; Disk lock3 F
  curl.exe -sLf -m 60 -o "$env:RUNNER_TEMP\old.msix" "https://github.com/mapletrex/four-heroes/raw/vitro-out/Vitro.msix"; $oc = (Get-AuthenticodeSignature "$env:RUNNER_TEMP\old.msix").SignerCertificate; if ($oc) { [IO.File]::WriteAllBytes("$env:RUNNER_TEMP\old.cer", $oc.Export('Cert')); Import-Certificate -FilePath "$env:RUNNER_TEMP\old.cer" -CertStoreLocation Cert:\LocalMachine\Root | Out-Null; Import-Certificate -FilePath "$env:RUNNER_TEMP\old.cer" -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null }
  try { Add-AppxPackage -Path "$env:RUNNER_TEMP\old.msix" -DependencyPath (Get-ChildItem $o\dep | % FullName) -ErrorAction Stop; $q = Get-AppxPackage mapletrex.Vitro; L "old one: $($q.Version)"; foreach ($k in 'HKCU:\Software', 'HKLM:\SOFTWARE') { $c = "$k\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\broadFileSystemAccess"; New-Item -Force "$c\$($q.PackageFamilyName)" -ErrorAction SilentlyContinue | Out-Null; Set-ItemProperty $c Value Allow -ErrorAction SilentlyContinue; Set-ItemProperty "$c\$($q.PackageFamilyName)" Value Allow -ErrorAction SilentlyContinue }
    Start-Process "shell:AppsFolder\$($q.PackageFamilyName)!App"; Start-Sleep 70; Get-Process Vitro -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2; $z = Get-ChildItem "$env:LOCALAPPDATA\Packages\$($q.PackageFamilyName)\LocalState\logs" | sort Name | select -Last 1 | Get-Content; L "OLD VERSION ALONE FOR 70 s: 'drives changed' $(@($z -match 'drives changed').Count) times, locked drives asked again and again: $(@($z -match 'not even the slow way|places? [VWF]:').Count)"; $z | select -Last 12 | % { L "  old: $_" }; Copy-Item "$env:LOCALAPPDATA\Packages\$($q.PackageFamilyName)\LocalState\logs" "$o\oldlogs" -Recurse } catch { L "old one: $_" }
}
# --- the app
try { Add-AppxPackage -Path "$o\Vitro.msix" -DependencyPath (Get-ChildItem $o\dep | % FullName) -ErrorAction Stop; L 'installed' } catch { L "install: $_" }
$p = Get-AppxPackage mapletrex.Vitro; L "package $($p.PackageFullName)"; $ls = "$env:LOCALAPPDATA\Packages\$($p.PackageFamilyName)\LocalState"; New-Item -ItemType Directory -Force $ls | Out-Null
foreach ($k in 'HKCU:\Software', 'HKLM:\SOFTWARE') { $c = "$k\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\broadFileSystemAccess"; New-Item -Force "$c\$($p.PackageFamilyName)" -ErrorAction SilentlyContinue | Out-Null; Set-ItemProperty $c Value Allow -ErrorAction SilentlyContinue; Set-ItemProperty "$c\$($p.PackageFamilyName)" Value Allow -ErrorAction SilentlyContinue }
CheckNetIsolation LoopbackExempt -a "-n=$($p.PackageFamilyName)" | Out-Null; $iso = Start-Process CheckNetIsolation -ArgumentList 'LoopbackExempt', '-is', "-n=$($p.PackageFamilyName)" -PassThru -WindowStyle Hidden
New-NetFirewallRule -DisplayName vitro -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8484 -ErrorAction SilentlyContinue | Out-Null
function Shot($n) { try { $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = [Drawing.Bitmap]::new($b.Width, $b.Height); $g = [Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$o\$n.png"); L "picture $n" } catch { L "picture: $_" } }
function Text_() { (Get-ChildItem "$ls\logs" -ErrorAction SilentlyContinue | sort Name | select -Last 1 | Get-Content -Raw) }
if ($test) {
Set-Content "$ls\test.txt" '?look=1&test=1&open=C:\vt\in' -NoNewline; Start-Process "shell:AppsFolder\$($p.PackageFamilyName)!App"
for ($i = 0; $i -lt 260; $i++) { Start-Sleep 2; if ($i -eq 12) { Shot 'shot1' }; if ((Text_) -match 'SELFTEST \d+') { break } }; Shot 'shot2'; L "selftest: $([regex]::Match((Text_), 'SELFTEST.*').Value)"
$m = [regex]::Match((Text_), 'WIFI (\S+) (\d{6}) (\S+)'); if ($m.Success) {
  $u = $m.Groups[1].Value; $pin = $m.Groups[2].Value; $sh = $m.Groups[3].Value; $jar = "$env:RUNNER_TEMP\jar"; L "wifi drop at $u"; function C { $x = & curl.exe -s -m 60 -w ' [%{http_code}]' @args 2>&1 | Out-String; $x.Trim().Substring(0, [Math]::Min(420, $x.Trim().Length)) }
  L "page: $((C "$u/" -o NUL))"; L "without pin: $(C "$u/api/drives")"; L "wrong pin: $(C -X POST -H 'X-Vitro: 1' -d '000001' "$u/api/pin")"; L "strange name: $(C -H 'Host: evil.example:8484' "$u/")"; L "no mark: $(C -X POST -d $pin "$u/api/pin")"
  L "right pin: $(C -c $jar -X POST -H 'X-Vitro: 1' -d $pin "$u/api/pin")"; L "drives: $(C -b $jar "$u/api/drives")"; L "list: $(C -b $jar "$u/api/list?p=C:%5Cvt%5Cin")"
  L "piece: $(C -b $jar -r 6-10 "$u/f?p=C:%5Cvt%5Cin%5Ca.txt")"; L "small picture: $(C -b $jar -o NUL "$u/t?p=C:%5Cvt%5Cin%5Cpic.jpg&m=0")"; L "name: $(C -b $jar -I "$u/f?p=$([uri]::EscapeDataString('C:\vt\in\Ärger & Spaß %20 #1.txt'))")"
  C -b $jar -o "$env:RUNNER_TEMP\deep.zip" "$u/z?p=C:%5Cvt%5Cin%5Cdeep" | % { L "folder: $_" }; 7z t "$env:RUNNER_TEMP\deep.zip" | Select-String 'Everything|Files|ERR' | % { L "zip $_" }
  "import os; b = open(r'C:\vt\in\big.bin', 'rb').read(20000001); t = os.environ['RUNNER_TEMP'] + '\\'; open(t + 'p1', 'wb').write(b[:8388608]); open(t + 'p2', 'wb').write(b[8388608:]); open(t + 'pall', 'wb').write(b)" | python -; $q = "id=abcdefghij&s=20000001&t=1577934245000&p=&n=from%20phone.bin"
  L "up 1: $(C -b $jar -X POST -H 'X-Vitro: 1' -H 'Expect:' --data-binary "@$env:RUNNER_TEMP\p1" "$u/api/up?$q&o=0")"; L "up 1 again: $(C -b $jar -X POST -H 'X-Vitro: 1' --data-binary "@$env:RUNNER_TEMP\p1" "$u/api/up?$q&o=0")"; L "up 2: $(C -b $jar -X POST -H 'X-Vitro: 1' --data-binary "@$env:RUNNER_TEMP\p2" "$u/api/up?$q&o=8388608")"
  $got = "$ls\Files\Downloads\from phone.bin"; L "arrived whole: $((Get-FileHash $got).Hash -eq (Get-FileHash "$env:RUNNER_TEMP\pall").Hash) $((Get-Item $got).LastWriteTimeUtc)"
  L "empty file: $(C -b $jar -X POST -H 'X-Vitro: 1' -d '' "$u/api/up?id=emptyempty&s=0&t=0&p=&n=nothing.txt&o=0")"; L "bad name: $(C -b $jar -X POST -H 'X-Vitro: 1' -d 'x' "$u/api/up?id=badbadbad1&s=1&t=0&p=&n=..%5C..%5Cup.txt&o=0")"; L "downloads: $((Get-ChildItem "$ls\Files\Downloads").Name -join ', ')"
  L "text: $(C -b $jar -X POST -H 'X-Vitro: 1' -d 'typed on a phone' "$u/api/text")"; L "without mark: $(C -b $jar -X POST -d 'x' "$u/api/text")"; L "shared: $(C -o "$env:RUNNER_TEMP\sh" $sh) $((Get-FileHash "$env:RUNNER_TEMP\sh").Hash -eq (Get-FileHash "$t\in\pic.jpg").Hash)"; L "wrong link: $(C "$u/d/abcdefghijkmnpqr")"
  function Mem($t) { L "$t`: Vitro $([int]((Get-Process Vitro -ErrorAction SilentlyContinue).WorkingSet64/1MB)) MB" }; Mem 'before'
  fsutil file createnew "$t\in\mid.bin" 41943040 | Out-Null; L "40 MB: $(C -b $jar -o NUL "$u/f?p=C:%5Cvt%5Cin%5Cmid.bin")"; Mem 'after 40 MB'
  1..6 | % { $x = C -X POST -H 'X-Vitro: 1' -d '999999' "$u/api/pin" }; L "locked after wrong pins: $(C -X POST -H 'X-Vitro: 1' -d $pin "$u/api/pin")"
}
}
Copy-Item "$ls\logs" "$o\logs" -Recurse -ErrorAction SilentlyContinue
Get-Process | ? { $_.ProcessName -match '^Vitro|webview' } | % { L "$($_.ProcessName) $([int]($_.WorkingSet64/1MB)) MB cpu $([int]$_.CPU)" }
Get-Process Vitro -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 3
if ($test) {
  Set-Content "$ls\test.txt" '?look=1&xbox=1' -NoNewline; Start-Process "shell:AppsFolder\$($p.PackageFamilyName)!App"; Start-Sleep 110; Shot 'alone'
  $z = (Text_) -split "`r`n"; L "NEW VERSION ALONE FOR 110 s: 'drives changed' $(@($z -match 'drives changed').Count) times, drives asked: $(@($z -match ' asked ').Count)"; $z | ? { $_ -match 'asked|alive|gentle|ended' } | select -Last 16 | % { L "  new: $_" }
  "select vdisk file=C:\lock3.vhd`ndetach vdisk" | Set-Content "$env:RUNNER_TEMP\dp.txt"; diskpart /s "$env:RUNNER_TEMP\dp.txt" | Out-Null; Start-Sleep 9; "select vdisk file=C:\lock3.vhd`nattach vdisk" | Set-Content "$env:RUNNER_TEMP\dp.txt"; diskpart /s "$env:RUNNER_TEMP\dp.txt" | Out-Null; Start-Sleep 12; (Text_) -split "`r`n" | ? { $_ -match 'drives changed|asked' } | select -Last 4 | % { L "  pulled and plugged: $_" }
  Get-Process Vitro -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 3
}
foreach ($q in '?look=1&open=C:\vt\in') { Set-Content "$ls\test.txt" $q -NoNewline; Start-Process "shell:AppsFolder\$($p.PackageFamilyName)!App"; Start-Sleep 25; Shot 'shot3'; Get-Process Vitro -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2 }
$iso | Stop-Process -ErrorAction SilentlyContinue; Start-Sleep 1; Copy-Item "$ls\logs" "$o\logs" -Recurse -ErrorAction SilentlyContinue
Get-WinEvent -LogName Application -MaxEvents 80 -ErrorAction SilentlyContinue | ? { $_.Message -match 'Vitro' } | select -First 6 | % { L ($_.Message -replace '\s+', ' ').Substring(0, [Math]::Min(500, $_.Message.Length)) }
L 'END'
exit 0
