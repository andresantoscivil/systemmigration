Option Explicit
Dim sh, fso, baseDir, ps1, ico, lnk, logDir, logPath
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
ps1 = fso.BuildPath(baseDir, "HiveMonitor.ps1")
ico = fso.BuildPath(baseDir, "hive-monitor.ico")
lnk = fso.BuildPath(baseDir, "HiveMonitor.lnk")

logDir = fso.BuildPath(sh.ExpandEnvironmentStrings("%LOCALAPPDATA%"), "HiveMonitor")
If Not fso.FolderExists(logDir) Then fso.CreateFolder logDir
logPath = fso.BuildPath(logDir, "launcher.log")
On Error Resume Next
Dim ts
Set ts = fso.OpenTextFile(logPath, 8, True)
ts.WriteLine Now & " launch " & ps1
ts.Close
On Error GoTo 0

If Not fso.FileExists(ps1) Then
  MsgBox "Não achei HiveMonitor.ps1 em:" & vbCrLf & baseDir, vbCritical, "Hive Monitor"
  WScript.Quit 1
End If

Dim sc, psExe, args
psExe = sh.ExpandEnvironmentStrings("%SystemRoot%") & "\System32\WindowsPowerShell\v1.0\powershell.exe"
args = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -STA -File """ & ps1 & """"

Set sc = sh.CreateShortcut(lnk)
sc.TargetPath = psExe
sc.Arguments = args
sc.WorkingDirectory = baseDir
sc.WindowStyle = 7
sc.Description = "Hive Monitor"
If fso.FileExists(ico) Then sc.IconLocation = ico & ",0"
sc.Save

sh.Run Chr(34) & lnk & Chr(34), 1, False