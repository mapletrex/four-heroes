# Installs the package on this Windows machine and starts it: does the shell work, does the page come up, does it get several threads?
param($o, $cer)
$ErrorActionPreference = 'Continue'; $log = "$o\try.txt"; function L($t) { "$((Get-Date).ToString('HH:mm:ss')) $t" | Tee-Object -Append $log }
Import-Certificate -FilePath $cer -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null; Import-Certificate -FilePath $cer -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
L "windows $([Environment]::OSVersion.Version) session $((Get-Process -Id $PID).SessionId)"
reg add HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock /t REG_DWORD /f /v AllowDevelopmentWithoutDevLicense /d 1 | Out-Null
L "webview $((Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}' -ErrorAction SilentlyContinue).pv)"
try { Add-AppxPackage -Path "$o\PortalPlayer.msix" -DependencyPath (Get-ChildItem $o\dep | % FullName) -ErrorAction Stop; L 'installed' } catch { L "install: $_" }
$p = Get-AppxPackage mapletrex.PortalPlayer; L "package $($p.PackageFullName)"
$ls = "$env:LOCALAPPDATA\Packages\$($p.PackageFamilyName)\LocalState"; New-Item -ItemType Directory -Force $ls | Out-Null
New-Item -ItemType Directory -Force "$ls\games" | Out-Null; $r = [byte[]]::new(50MB); [Random]::new(1).NextBytes($r); [IO.File]::WriteAllBytes("$ls\games\random.rvz", $r) # not a game: only to see whether such a file is found and read
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Shot($n) { try { $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = [Drawing.Bitmap]::new($b.Width, $b.Height); $g = [Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$o\$n.png"); L "picture $n $($b.Width)x$($b.Height)" } catch { L "picture: $_" } }
$k = 0; foreach ($q in @('?xbtest=1', '?xbtest=2&card=1')) {
  $k++; Set-Content "$ls\test.txt" $q -NoNewline
  Start-Process "shell:AppsFolder\$($p.PackageFamilyName)!App"; Start-Sleep 45; Shot "shot$k"
  Get-Process | ? { $_.ProcessName -match 'PortalPlayer|webview' } | % { L "$($_.ProcessName) $([int]($_.WorkingSet64/1MB)) MB cpu $([int]$_.CPU)" }
  Get-Process PortalPlayer -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 3
}
Copy-Item "$ls\logs" "$o\logs" -Recurse -ErrorAction SilentlyContinue
Get-WinEvent -LogName Application -MaxEvents 60 -ErrorAction SilentlyContinue | ? { $_.Message -match 'PortalPlayer' } | select -First 6 | % { L ($_.Message -replace '\s+', ' ').Substring(0, [Math]::Min(600, $_.Message.Length)) }
exit 0
