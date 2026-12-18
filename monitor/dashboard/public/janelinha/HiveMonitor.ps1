#Requires -Version 5.1
<#
  Janelinha sempre no topo: IGSystem e Pipeline.
  Lê o state.json público; notifica no Windows ao abrir problema e a cada 60 min enquanto persistir.
#>
$ErrorActionPreference = 'Stop'
$DataDirEarly = Join-Path $env:LOCALAPPDATA 'HiveMonitor'

trap {
  if (-not (Test-Path $DataDirEarly)) {
    New-Item -ItemType Directory -Path $DataDirEarly -Force | Out-Null
  }
  $log = Join-Path $DataDirEarly 'widget.log'
  "$(Get-Date -Format o) $_" | Out-File -Append -Encoding UTF8 $log
  try {
    Add-Type -AssemblyName PresentationFramework -ErrorAction SilentlyContinue | Out-Null
    [System.Windows.MessageBox]::Show("Não foi possível abrir a janelinha.`nDetalhe em: $log", 'Hive Monitor', 'OK', 'Error') | Out-Null
  } catch {}
  exit 1
}

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Get-ChildItem -LiteralPath $ScriptDir -File -ErrorAction SilentlyContinue |
  ForEach-Object { Unblock-File -LiteralPath $_.FullName -ErrorAction SilentlyContinue }

$StateUrl = $env:HIVE_MONITOR_STATE_URL
if (-not $StateUrl) {
  $StateUrl = 'https://raw.githubusercontent.com/andresantoscivil/systemmigration/cursor/monitor-data-136a/monitor/data/state.json'
}
$PollSec = 60
$StaleMin = 40
$RepeatMin = 60
$DataDir = Join-Path $env:LOCALAPPDATA 'HiveMonitor'
$NotifyFile = Join-Path $DataDir 'notify-state.json'
$PosFile = Join-Path $DataDir 'window-pos.json'

$Labels = @{
  'igsystem' = 'IGSystem'
  'content-pipeline' = 'Pipeline'
}
$mapBase = 'https://spam-checker.apps.grok.bot'
if ($env:HIVE_MONITOR_MAP_BASE) { $mapBase = [string]$env:HIVE_MONITOR_MAP_BASE }
$mapBase = $mapBase.TrimEnd('/')
$SystemUrls = @{
  'igsystem' = "$mapBase/?system=igsystem"
  'content-pipeline' = "$mapBase/?system=content-pipeline"
}

$urlsJsonPath = Join-Path $ScriptDir 'system-urls.json'
if (Test-Path -LiteralPath $urlsJsonPath) {
  try {
    $fromFile = Get-Content -Raw -LiteralPath $urlsJsonPath | ConvertFrom-Json
    if ($fromFile.igsystem) { $SystemUrls['igsystem'] = [string]$fromFile.igsystem }
    if ($fromFile.'content-pipeline') { $SystemUrls['content-pipeline'] = [string]$fromFile.'content-pipeline' }
  } catch {}
}
$ColorOk = '#22C55E'
$ColorWarn = '#F59E0B'
$ColorBad = '#EF4444'

function Ensure-DataDir {
  if (-not (Test-Path $DataDir)) { New-Item -ItemType Directory -Path $DataDir -Force | Out-Null }
}

function Read-JsonFile([string]$Path) {
  if (-not (Test-Path $Path)) { return $null }
  try { return (Get-Content -Raw -Path $Path | ConvertFrom-Json) } catch { return $null }
}

function Read-NotifyMap {
  $raw = Read-JsonFile $NotifyFile
  $h = @{}
  if ($raw) {
    $raw.PSObject.Properties | ForEach-Object { $h[$_.Name] = $_.Value }
  }
  return $h
}

function Write-JsonFile([string]$Path, $Obj) {
  Ensure-DataDir
  $Obj | ConvertTo-Json -Depth 8 | Set-Content -Path $Path -Encoding UTF8
}

function Parse-Iso([string]$Iso) {
  if (-not $Iso) { return $null }
  try { return [datetimeoffset]::Parse($Iso) } catch { return $null }
}

function Minutes-Since([string]$Iso) {
  $dt = Parse-Iso $Iso
  if (-not $dt) { return [double]::PositiveInfinity }
  return ([datetimeoffset]::UtcNow - $dt.ToUniversalTime()).TotalMinutes
}

function Test-Stale($State) {
  return (Minutes-Since ([string]$State.updatedAt)) -gt $StaleMin
}

function Get-SystemNodes($State, [string]$System) {
  if (-not $State.nodes) { return $null }
  $prop = $State.nodes.PSObject.Properties[$System]
  if ($prop) { return $prop.Value }
  return $null
}

function Get-OpenIncidents($State, [string]$System) {
  $list = @()
  foreach ($inc in @($State.incidents)) {
    if (-not $inc.open) { continue }
    if ([string]$inc.system -ne $System) { continue }
    $list += $inc
  }
  return ,$list
}

function Test-NodeProblems($State, [string]$System) {
  $nodes = Get-SystemNodes $State $System
  if (-not $nodes) { return $false }
  foreach ($p in $nodes.PSObject.Properties) {
    $st = [string]$p.Value.status
    if ($st -eq 'falha' -or $st -eq 'atencao') { return $true }
  }
  return $false
}

function Get-SystemProblemCounts($State, [string]$System) {
  $falhas = 0
  $atencoes = 0
  $nodes = Get-SystemNodes $State $System
  if ($nodes) {
    foreach ($p in $nodes.PSObject.Properties) {
      $st = [string]$p.Value.status
      if ($st -eq 'falha') { $falhas++ }
      elseif ($st -eq 'atencao') { $atencoes++ }
    }
  }
  return @{ falhas = $falhas; atencoes = $atencoes; total = ($falhas + $atencoes) }
}

function Get-SystemLight($State, [string]$System) {
  $stale = Test-Stale $State
  $incidents = @(Get-OpenIncidents $State $System)
  $nodes = Get-SystemNodes $State $System
  $nodeProb = Test-NodeProblems $State $System
  $counts = Get-SystemProblemCounts $State $System
  $red = $stale -or ($incidents.Count -gt 0) -or $nodeProb
  $messages = New-Object System.Collections.Generic.List[string]
  if ($stale) { $messages.Add('A monitoração parou de atualizar (sem varredura recente).') | Out-Null }
  foreach ($inc in $incidents) {
    if ($inc.summary) { $messages.Add([string]$inc.summary) | Out-Null }
  }
  if ($red -and $messages.Count -eq 0 -and $nodeProb) {
    foreach ($p in $nodes.PSObject.Properties) {
      $v = $p.Value
      $st = [string]$v.status
      if ($st -eq 'falha' -or $st -eq 'atencao') {
        if ($v.msg) { $messages.Add([string]$v.msg) | Out-Null }
      }
    }
  }
  if ($red -and $messages.Count -eq 0) { $messages.Add('Há um problema aberto neste sistema.') | Out-Null }
  $problemCount = 0
  if ($nodeProb -and $nodes) {
    foreach ($p in $nodes.PSObject.Properties) {
      $st = [string]$p.Value.status
      if ($st -eq 'falha' -or $st -eq 'atencao') { $problemCount++ }
    }
  }
  $msgArr = $messages.ToArray()
  if ($problemCount -gt 0 -and $msgArr.Count -gt 0) {
    $allGeneric = $true
    foreach ($m in $msgArr) {
      if ($m -notlike 'Há um alerta neste componente*') { $allGeneric = $false }
    }
    if ($allGeneric) {
      if ($problemCount -eq 1) {
        $msgArr = @('1 componente em alerta (detalhe no mapa com senha de visitante).')
      } else {
        $msgArr = @("$problemCount componentes em alerta (detalhe no mapa com senha de visitante).")
      }
    } else {
      $msgArr = $msgArr | Select-Object -Unique
    }
  }
  return @{
    label = $Labels[$System]
    red = $red
    stale = $stale
    messages = $msgArr
    falhas = $counts.falhas
    atencoes = $counts.atencoes
    problemCount = $counts.total
    url = $SystemUrls[$System]
  }
}

function Open-SystemUrl([string]$Url) {
  if (-not $Url) { return }
  Start-Process $Url
}

function Get-MonitorState {
  $wc = New-Object System.Net.WebClient
  $wc.Headers.Add('User-Agent', 'hive-monitor-widget/1')
  $json = $wc.DownloadString($StateUrl)
  return ($json | ConvertFrom-Json)
}

function Show-HiveToast([string]$Title, [string]$Body) {
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName System.Drawing
  $icon = New-Object System.Windows.Forms.NotifyIcon
  $icon.Icon = [System.Drawing.SystemIcons]::Warning
  $icon.Visible = $true
  $icon.ShowBalloonTip(10000, $Title, $Body, [System.Windows.Forms.ToolTipIcon]::Warning)
  Start-Sleep -Milliseconds 800
  $icon.Visible = $false
  $icon.Dispose()
}

function Plan-Notifications($State, [hashtable]$LastMap) {
  $now = [datetimeoffset]::UtcNow
  $nowIso = $now.ToString('o')
  $out = New-Object System.Collections.Generic.List[hashtable]
  $newMap = @{}
  foreach ($k in $LastMap.Keys) { $newMap[$k] = $LastMap[$k] }

  $maybe = {
    param($Key, $Title, $Body)
    $prev = $LastMap[$Key]
    if (-not $prev) {
      $out.Add(@{ key = $Key; title = $Title; body = $Body }) | Out-Null
      $newMap[$Key] = $nowIso
      return
    }
    $prevDt = Parse-Iso $prev
    if (-not $prevDt) {
      $out.Add(@{ key = $Key; title = $Title; body = $Body }) | Out-Null
      $newMap[$Key] = $nowIso
      return
    }
    $mins = ($now - $prevDt.ToUniversalTime()).TotalMinutes
    if ($mins -ge $RepeatMin) {
      $out.Add(@{ key = $Key; title = $Title; body = $Body }) | Out-Null
      $newMap[$Key] = $nowIso
    }
  }

  if (Test-Stale $State) {
    & $maybe 'stale:monitor' 'Hive Monitor' 'Sem varredura recente: o mapa pode estar desatualizado.'
  }

  $openKeys = New-Object 'System.Collections.Generic.HashSet[string]'
  foreach ($inc in @($State.incidents)) {
    if (-not $inc.open) { continue }
    $id = [string]$inc.id
    if (-not $id) { continue }
    [void]$openKeys.Add($id)
    $sys = $Labels[[string]$inc.system]
    if (-not $sys) { $sys = 'Hive' }
    $body = [string]$inc.summary
    if (-not $body) { $body = 'Problema aberto.' }
    & $maybe $id "$sys — atenção" $body
  }

  foreach ($k in @($newMap.Keys)) {
    if ($k -like 'stale:*') {
      if (-not (Test-Stale $State)) { $newMap.Remove($k) }
      continue
    }
    if (-not $openKeys.Contains($k)) { $newMap.Remove($k) }
  }

  return ,@($out.ToArray(), $newMap)
}

# Windows PowerShell 5.1 treats a line that starts with the using keyword as a
# parse-time directive (even inside a here-string), which aborts this overlay.
# -MemberDefinition already adds InteropServices, so C# usings are not needed.
if (-not ('HiveNative.Win32' -as [type])) {
  Add-Type -Namespace HiveNative -Name Win32 -MemberDefinition @'
[DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
[DllImport("shell32.dll", CharSet = CharSet.Unicode)] public static extern void SetCurrentProcessExplicitAppUserModelID(string AppID);
'@
}
$script:HwndTopmost = [IntPtr](-1)
$script:SwpKeepPlace = [uint32](0x0001 -bor 0x0002 -bor 0x0010) # NOSIZE | NOMOVE | NOACTIVATE

[void][System.Reflection.Assembly]::LoadWithPartialName('PresentationFramework')
[void][System.Reflection.Assembly]::LoadWithPartialName('PresentationCore')
[void][System.Reflection.Assembly]::LoadWithPartialName('WindowsBase')

Ensure-DataDir
$pos = Read-JsonFile $PosFile
$left = if ($pos -and $pos.left) { [double]$pos.left } else { 40.0 }
$top = if ($pos -and $pos.top) { [double]$pos.top } else { 40.0 }

$xaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Hive Monitor" SizeToContent="WidthAndHeight"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="True" ResizeMode="NoResize" Focusable="True"
        Left="$left" Top="$top">
  <Grid Name="RootGrid">
    <Border Name="DragChrome" Background="#01FFFFFF" Padding="10,8" Visibility="Collapsed">
      <Border Name="StatusStrip" CornerRadius="12" Padding="14,9"
              Background="#F0161618" BorderBrush="#40FFFFFF" BorderThickness="1">
        <Border.Effect>
          <DropShadowEffect Color="Black" BlurRadius="14" ShadowDepth="2" Opacity="0.38"/>
        </Border.Effect>
        <StackPanel Orientation="Horizontal" Name="StatusPanel">
          <StackPanel Orientation="Horizontal" VerticalAlignment="Center" Margin="0,0,14,0" Name="IgRow">
            <Ellipse Name="IgLight" Width="12" Height="12" Fill="#22C55E" Margin="0,0,6,0" VerticalAlignment="Center"/>
            <Border Name="IgCountBadge" CornerRadius="8" Background="#FF0D0D0D" Padding="7,2" Margin="0,0,6,0"
                    VerticalAlignment="Center" Visibility="Collapsed">
              <TextBlock Name="IgCount" Text="" Foreground="#FF5252" FontFamily="Segoe UI" FontSize="14" FontWeight="Bold"/>
            </Border>
            <TextBlock Name="IgLabel" Text="IGSystem" Foreground="#F8FAFC" FontFamily="Segoe UI" FontSize="13"
                       FontWeight="SemiBold" Cursor="Hand" VerticalAlignment="Center"/>
            <Button Name="IgLink" Content="↗" Width="22" Height="22" Padding="0" Margin="4,0,0,0" FontSize="11"
                    FontWeight="Bold" Foreground="#94A3B8" Background="Transparent" BorderThickness="0" Cursor="Hand"
                    ToolTip="Abrir mapa vivo — IGSystem" VerticalAlignment="Center"/>
          </StackPanel>
          <Border Width="1" Height="18" Background="#33FFFFFF" Margin="0,0,14,0" VerticalAlignment="Center"/>
          <StackPanel Orientation="Horizontal" VerticalAlignment="Center" Margin="0,0,10,0" Name="CpRow">
            <Ellipse Name="CpLight" Width="12" Height="12" Fill="#22C55E" Margin="0,0,6,0" VerticalAlignment="Center"/>
            <Border Name="CpCountBadge" CornerRadius="8" Background="#FF0D0D0D" Padding="7,2" Margin="0,0,6,0"
                    VerticalAlignment="Center" Visibility="Collapsed">
              <TextBlock Name="CpCount" Text="" Foreground="#FF5252" FontFamily="Segoe UI" FontSize="14" FontWeight="Bold"/>
            </Border>
            <TextBlock Name="CpLabel" Text="Pipeline" Foreground="#F8FAFC" FontFamily="Segoe UI" FontSize="13"
                       FontWeight="SemiBold" Cursor="Hand" VerticalAlignment="Center"/>
            <Button Name="CpLink" Content="↗" Width="22" Height="22" Padding="0" Margin="4,0,0,0" FontSize="11"
                    FontWeight="Bold" Foreground="#94A3B8" Background="Transparent" BorderThickness="0" Cursor="Hand"
                    ToolTip="Abrir mapa vivo — Pipeline" VerticalAlignment="Center"/>
          </StackPanel>
          <Button Name="BtnClose" Content="×" Width="22" Height="22" Padding="0" Margin="2,0,0,0"
                  Background="Transparent" Foreground="#94A3B8" BorderThickness="0" Cursor="Hand"
                  FontSize="15" FontWeight="Bold" ToolTip="Fechar" VerticalAlignment="Center"/>
        </StackPanel>
      </Border>
    </Border>
    <Border Name="StartupPanel" CornerRadius="12" Padding="18,12,14,12"
            Background="#F0161618" BorderBrush="#40FFFFFF" BorderThickness="1"
            HorizontalAlignment="Center" VerticalAlignment="Center">
      <Border.Effect>
        <DropShadowEffect Color="Black" BlurRadius="14" ShadowDepth="2" Opacity="0.38"/>
      </Border.Effect>
      <StackPanel Orientation="Horizontal">
        <TextBlock Name="StartupText" Text="Iniciando…" FontFamily="Segoe UI" FontSize="13"
                   Foreground="#F8FAFC" FontWeight="SemiBold" VerticalAlignment="Center" Margin="0,0,12,0"/>
        <Button Name="StartupClose" Content="×" Width="22" Height="22" Padding="0"
                Background="Transparent" Foreground="#94A3B8" BorderThickness="0" Cursor="Hand"
                FontSize="15" FontWeight="Bold" ToolTip="Fechar" VerticalAlignment="Center"/>
      </StackPanel>
    </Border>
    <Popup Name="SummaryPopup" AllowsTransparency="True" Placement="Top" StaysOpen="True"
           HorizontalOffset="0" VerticalOffset="-6" PopupAnimation="Fade">
      <Border CornerRadius="12" Padding="12,10" MaxWidth="280"
              Background="#F0161618" BorderBrush="#40FFFFFF" BorderThickness="1">
        <Border.Effect>
          <DropShadowEffect Color="Black" BlurRadius="14" ShadowDepth="2" Opacity="0.38"/>
        </Border.Effect>
        <StackPanel>
          <TextBlock Name="SummaryTitle" FontFamily="Segoe UI" FontSize="13" FontWeight="SemiBold"
                     Foreground="#F8FAFC" Margin="0,0,0,4"/>
          <TextBlock Name="SummaryStatus" FontFamily="Segoe UI" FontSize="11" FontWeight="SemiBold"
                     Foreground="#94A3B8" Margin="0,0,0,6"/>
          <TextBlock Name="SummaryBody" FontFamily="Segoe UI" FontSize="11" Foreground="#E2E8F0"
                     TextWrapping="Wrap" LineHeight="16"/>
        </StackPanel>
      </Border>
    </Popup>
  </Grid>
</Window>
"@

$reader = New-Object System.Xml.XmlNodeReader ([xml]$xaml)
$win = [Windows.Markup.XamlReader]::Load($reader)

$IgLight = $win.FindName('IgLight')
$CpLight = $win.FindName('CpLight')
$IgCount = $win.FindName('IgCount')
$CpCount = $win.FindName('CpCount')
$IgCountBadge = $win.FindName('IgCountBadge')
$CpCountBadge = $win.FindName('CpCountBadge')
$IgLabel = $win.FindName('IgLabel')
$CpLabel = $win.FindName('CpLabel')
$IgLink = $win.FindName('IgLink')
$CpLink = $win.FindName('CpLink')
$BtnClose = $win.FindName('BtnClose')
$StartupClose = $win.FindName('StartupClose')
$StartupPanel = $win.FindName('StartupPanel')
$DragChrome = $win.FindName('DragChrome')
$IgRow = $win.FindName('IgRow')
$CpRow = $win.FindName('CpRow')
$SummaryPopup = $win.FindName('SummaryPopup')
$SummaryTitle = $win.FindName('SummaryTitle')
$SummaryStatus = $win.FindName('SummaryStatus')
$SummaryBody = $win.FindName('SummaryBody')

$icoPath = Join-Path $ScriptDir 'hive-monitor.ico'
if (Test-Path $icoPath) {
  try {
    $win.Icon = [Windows.Media.Imaging.BitmapFrame]::Create((New-Object Uri((Resolve-Path -LiteralPath $icoPath).Path)))
  } catch {}
}
try {
  [HiveNative.Win32]::SetCurrentProcessExplicitAppUserModelID('HiveMarketing.HiveMonitor')
} catch {}

$script:startupDone = $false
function Complete-Startup {
  if ($script:startupDone) { return }
  $script:startupDone = $true
  $StartupPanel.Visibility = 'Collapsed'
  $DragChrome.Visibility = 'Visible'
}

$startupFallback = New-Object System.Windows.Threading.DispatcherTimer
$startupFallback.Interval = [TimeSpan]::FromSeconds(2)
$startupFallback.Add_Tick({
  $startupFallback.Stop()
  Complete-Startup
})
$startupFallback.Start()

function Test-IsUnder($elem, $ancestor) {
  while ($elem) {
    if ($elem -eq $ancestor) { return $true }
    if ($elem -is [System.Windows.DependencyObject]) {
      $elem = [System.Windows.Media.VisualTreeHelper]::GetParent($elem)
    } else {
      $elem = $elem.Parent
    }
  }
  return $false
}

function Test-IsInteractiveChild($elem) {
  foreach ($ctl in @($BtnClose, $StartupClose, $IgLink, $CpLink, $IgLabel, $CpLabel, $IgRow, $CpRow)) {
    if (Test-IsUnder $elem $ctl) { return $true }
  }
  return $false
}

function Get-HoverStatusLine($light) {
  if ($light.stale) { return 'Sem varredura recente' }
  $f = [int]$light.falhas
  $a = [int]$light.atencoes
  if ($f -gt 0) {
    $s = "$f falha(s)"
    if ($a -gt 0) { $s += ", $a atenção(ões)" }
    return $s
  }
  if ($a -gt 0) { return "$a atenção(ões)" }
  return 'Tudo normal'
}

function Show-RowSummary($row, $light) {
  if (-not $light -or -not $row) { return }
  $SummaryTitle.Text = [string]$light.label
  $SummaryStatus.Text = Get-HoverStatusLine $light
  $msgs = @($light.messages)
  if ($msgs.Count -gt 0) {
    $SummaryBody.Text = ($msgs | ForEach-Object { "• $_" }) -join "`n"
  } else {
    $SummaryBody.Text = 'Tudo normal.'
  }
  if ($light.falhas -gt 0) {
    $SummaryStatus.Foreground = '#FF5252'
  } elseif ($light.atencoes -gt 0 -or $light.stale) {
    $SummaryStatus.Foreground = '#FFCA28'
  } else {
    $SummaryStatus.Foreground = '#94A3B8'
  }
  $SummaryPopup.PlacementTarget = $row
  $SummaryPopup.IsOpen = $true
}

function Hide-RowSummary {
  $SummaryPopup.IsOpen = $false
}

$DragChrome.Add_PreviewMouseLeftButtonDown({
  param($s, $e)
  if (Test-IsInteractiveChild $e.OriginalSource) { return }
  try {
    $win.DragMove()
  } catch {
    # ignore micro-movements
  }
})

$win.Add_MouseLeftButtonUp({
  Write-JsonFile $PosFile @{ left = $win.Left; top = $win.Top }
})

$BtnClose.Add_Click({ $win.Close() })
$StartupClose.Add_Click({ $win.Close() })
$IgLink.Add_Click({
  $u = $SystemUrls['igsystem']
  if ($script:lights['igsystem'] -and $script:lights['igsystem'].url) { $u = [string]$script:lights['igsystem'].url }
  Open-SystemUrl $u
})
$CpLink.Add_Click({
  $u = $SystemUrls['content-pipeline']
  if ($script:lights['content-pipeline'] -and $script:lights['content-pipeline'].url) { $u = [string]$script:lights['content-pipeline'].url }
  Open-SystemUrl $u
})

$script:lights = @{}

function Set-SystemRow($ellipse, $countBlock, $countBadge, $light) {
  $dot = $ColorOk
  if ($light.stale -or $light.falhas -gt 0) {
    $dot = $ColorBad
  } elseif ($light.atencoes -gt 0) {
    $dot = $ColorWarn
  }
  $ellipse.Fill = $dot
  $n = [int]$light.problemCount
  if ($n -gt 0) {
    $countBlock.Text = [string]$n
    $countBadge.Visibility = 'Visible'
    if ($light.falhas -gt 0) {
      $countBlock.Foreground = '#FF5252'
    } else {
      $countBlock.Foreground = '#FFCA28'
    }
  } else {
    $countBlock.Text = ''
    $countBadge.Visibility = 'Collapsed'
  }
}

function Apply-State($State) {
  $script:lights['igsystem'] = Get-SystemLight $State 'igsystem'
  $script:lights['content-pipeline'] = Get-SystemLight $State 'content-pipeline'
  Set-SystemRow $IgLight $IgCount $IgCountBadge $script:lights['igsystem']
  Set-SystemRow $CpLight $CpCount $CpCountBadge $script:lights['content-pipeline']
  Complete-Startup

  $last = Read-NotifyMap
  $planned = Plan-Notifications $State $last
  $toasts = $planned[0]
  $newMap = $planned[1]
  foreach ($t in $toasts) { Show-HiveToast $t.title $t.body }
  if ($toasts.Count -gt 0) { Write-JsonFile $NotifyFile $newMap }
}

$IgRow.Add_MouseEnter({
  Show-RowSummary $IgRow $script:lights['igsystem']
})
$IgRow.Add_MouseLeave({ Hide-RowSummary })
$CpRow.Add_MouseEnter({
  Show-RowSummary $CpRow $script:lights['content-pipeline']
})
$CpRow.Add_MouseLeave({ Hide-RowSummary })

$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromSeconds($PollSec)
$timer.Add_Tick({
  try {
    $st = Get-MonitorState
    Apply-State $st
    $h = (New-Object System.Windows.Interop.WindowInteropHelper($win)).Handle
    if ($h -ne [IntPtr]::Zero) {
      [HiveNative.Win32]::SetWindowPos($h, $script:HwndTopmost, 0, 0, 0, 0, $script:SwpKeepPlace) | Out-Null
    }
  } catch {
    # mantém último estado na tela
  }
})
$timer.Start()

try {
  $initial = Get-MonitorState
  Apply-State $initial
} catch {
  Show-HiveToast 'Hive Monitor' 'Não foi possível ler o estado ao vivo; tentando de novo em 1 min.'
}

$win.ShowDialog() | Out-Null
$timer.Stop()