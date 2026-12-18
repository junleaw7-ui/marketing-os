# Speaks each line of a JSON file [{id, text}] with a Windows OneCore voice
# and writes <id>.wav plus <id>.json (word start times in ms) to the out folder.
param([string]$lines, [string]$out, [string]$voice = 'Zira', [double]$rate = 0.95)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(-1) | Out-Null; $task.Result }

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$v = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like "*$voice*" } | Select-Object -First 1
if (-not $v) { throw "voice $voice not found" }
$synth.Voice = $v
$synth.Options.IncludeWordBoundaryMetadata = $true
$synth.Options.SpeakingRate = $rate
New-Item -ItemType Directory -Force $out | Out-Null
foreach ($l in (Get-Content $lines -Raw -Encoding UTF8 | ConvertFrom-Json)) {
  $stream = Wait-Op ($synth.SynthesizeTextToStreamAsync($l.text)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $size = [uint32]$stream.Size
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $null = Wait-Op ($reader.LoadAsync($size)) ([uint32])
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  [IO.File]::WriteAllBytes((Join-Path $out "$($l.id).wav"), $bytes)
  $words = @()
  foreach ($track in $stream.TimedMetadataTracks) {
    foreach ($c in $track.Cues) { $words += [pscustomobject]@{ text = $c.Text; ms = [int]$c.StartTime.TotalMilliseconds; dur = [int]$c.Duration.TotalMilliseconds } }
  }
  ($words | ConvertTo-Json -Compress) | Out-File -Encoding utf8 (Join-Path $out "$($l.id).json")
  Write-Output "$($l.id): $size bytes, $($words.Count) words"
}
