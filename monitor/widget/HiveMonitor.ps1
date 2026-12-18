#Requires -Version 5.1
<#
  Janelinha sempre no topo: IGSystem e Pipeline.
  Lê o state.json público; notifica no Windows ao abrir problema e a cada 60 min enquanto persistir.
#>
$ErrorActionPreference = 'Stop'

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

function Get-SystemLight($State, [string]$System) {
  $stale = Test-Stale $State
  $incidents = @(Get-OpenIncidents $State $System)
  $nodes = Get-SystemNodes $State $System
  $nodeProb = Test-NodeProblems $State $System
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
  }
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

function Show-ProblemPopup([string]$Title, [string[]]$Messages) {
  $text = if ($Messages.Count -eq 0) { 'Tudo normal.' } else { ($Messages | ForEach-Object { "• $_" }) -join "`n" }
  [System.Windows.MessageBox]::Show($text, $Title, 'OK', 'Warning') | Out-Null
}

Add-Type @"
using System;
using System.Runtime.InteropServices;
public class HiveWin32 {
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  public static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
  public const uint SWP_NOMOVE = 0x0002;
  public const uint SWP_NOSIZE = 0x0001;
  public const uint SWP_NOACTIVATE = 0x0010;
}
"@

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
        Title="Hive Monitor" Width="340" Height="56"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="False" ResizeMode="NoResize"
        Left="$left" Top="$top">
  <Border Background="#CC0F172A" CornerRadius="14" BorderBrush="#334155" BorderThickness="1" Padding="10,8" Name="RootBorder">
    <Grid>
      <Grid.ColumnDefinitions>
        <ColumnDefinition Width="*"/>
        <ColumnDefinition Width="Auto"/>
      </Grid.ColumnDefinitions>
      <StackPanel Orientation="Horizontal" HorizontalAlignment="Center" Grid.Column="0">
        <StackPanel Orientation="Horizontal" Margin="0,0,16,0" Cursor="Hand" Name="IgPanel" Tag="igsystem">
          <Ellipse Name="IgLight" Width="12" Height="12" Fill="#34D399" Margin="0,0,6,0"/>
          <TextBlock Name="IgLabel" Text="IGSystem" Foreground="#F8FAFC" FontFamily="Segoe UI" FontSize="13" FontWeight="SemiBold"/>
          <TextBlock Name="IgAlert" Text="!" Foreground="#FB7185" FontWeight="Bold" Margin="4,0,0,0" Visibility="Collapsed"/>
        </StackPanel>
        <StackPanel Orientation="Horizontal" Cursor="Hand" Name="CpPanel" Tag="content-pipeline">
          <Ellipse Name="CpLight" Width="12" Height="12" Fill="#34D399" Margin="0,0,6,0"/>
          <TextBlock Name="CpLabel" Text="Pipeline" Foreground="#F8FAFC" FontFamily="Segoe UI" FontSize="13" FontWeight="SemiBold"/>
          <TextBlock Name="CpAlert" Text="!" Foreground="#FB7185" FontWeight="Bold" Margin="4,0,0,0" Visibility="Collapsed"/>
        </StackPanel>
      </StackPanel>
      <Button Grid.Column="1" Content="×" Width="22" Height="22" Margin="8,0,0,0"
              Background="#1E293B" Foreground="#94A3B8" BorderThickness="0" Cursor="Hand"
              FontSize="14" Name="BtnClose"/>
    </Grid>
  </Border>
</Window>
"@

$reader = New-Object System.Xml.XmlNodeReader ([xml]$xaml)
$win = [Windows.Markup.XamlReader]::Load($reader)

$IgLight = $win.FindName('IgLight')
$CpLight = $win.FindName('CpLight')
$IgAlert = $win.FindName('IgAlert')
$CpAlert = $win.FindName('CpAlert')
$IgPanel = $win.FindName('IgPanel')
$CpPanel = $win.FindName('CpPanel')
$BtnClose = $win.FindName('BtnClose')

$script:dragging = $false
$script:dragStart = $null

$win.Add_MouseLeftButtonDown({
  if ($_.OriginalSource -is [System.Windows.Controls.Button]) { return }
})

$handlerDrag = {
  param($s, $e)
  if ($e.ButtonState -eq 'Pressed') {
    $script:dragging = $true
    $script:dragStart = $e.GetPosition($win)
    $win.CaptureMouse() | Out-Null
  }
}

# Wire drag on border via script block added in Loaded
$win.Add_Loaded({
  $border = $win.Content
  $border.Add_MouseLeftButtonDown({
    param($s, $e)
    $script:dragging = $true
    $script:dragStart = $e.GetPosition($win)
    $win.CaptureMouse() | Out-Null
  })
  $border.Add_MouseMove({
    if (-not $script:dragging) { return }
    $p = $win.PointToScreen($_.GetPosition($win))
    $win.Left = $p.X - $script:dragStart.X
    $win.Top = $p.Y - $script:dragStart.Y
  })
  $border.Add_MouseLeftButtonUp({
    $script:dragging = $false
    $win.ReleaseMouseCapture() | Out-Null
    Write-JsonFile $PosFile @{ left = $win.Left; top = $win.Top }
  })
})

$BtnClose.Add_Click({ $win.Close() })

$script:lights = @{}

function Set-Light($ellipse, $alert, $light) {
  if ($light.red) {
    $ellipse.Fill = '#FB7185'
    $alert.Visibility = 'Visible'
  } else {
    $ellipse.Fill = '#34D399'
    $alert.Visibility = 'Collapsed'
  }
}

function Apply-State($State) {
  $script:lights['igsystem'] = Get-SystemLight $State 'igsystem'
  $script:lights['content-pipeline'] = Get-SystemLight $State 'content-pipeline'
  Set-Light $IgLight $IgAlert $script:lights['igsystem']
  Set-Light $CpLight $CpAlert $script:lights['content-pipeline']

  $last = Read-NotifyMap
  $planned = Plan-Notifications $State $last
  $toasts = $planned[0]
  $newMap = $planned[1]
  foreach ($t in $toasts) { Show-HiveToast $t.title $t.body }
  if ($toasts.Count -gt 0) { Write-JsonFile $NotifyFile $newMap }
}

$IgPanel.Add_MouseLeftButtonDown({
  param($s, $e)
  $e.Handled = $true
  $l = $script:lights['igsystem']
  if ($l) { Show-ProblemPopup $l.label $l.messages }
})
$CpPanel.Add_MouseLeftButtonDown({
  param($s, $e)
  $e.Handled = $true
  $l = $script:lights['content-pipeline']
  if ($l) { Show-ProblemPopup $l.label $l.messages }
})

$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromSeconds($PollSec)
$timer.Add_Tick({
  try {
    $st = Get-MonitorState
    Apply-State $st
    $h = (New-Object System.Windows.Interop.WindowInteropHelper($win)).Handle
    if ($h -ne [IntPtr]::Zero) {
      [HiveWin32]::SetWindowPos($h, [HiveWin32]::HWND_TOPMOST, 0, 0, 0, 0, [HiveWin32]::SWP_NOMOVE -bor [HiveWin32]::SWP_NOSIZE -bor [HiveWin32]::SWP_NOACTIVATE) | Out-Null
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