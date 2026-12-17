Option Explicit
Dim sh, fso, baseDir, ps1, cmd, logDir, logPath
Set fso = CreateObject("Scripting.FileSystemObject")
baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
ps1 = fso.BuildPath(baseDir, "HiveMonitor.ps1")
logDir = fso.BuildPath(CreateObject("WScript.Shell").ExpandEnvironmentStrings("%LOCALAPPDATA%"), "HiveMonitor")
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
Set sh = CreateObject("WScript.Shell")
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -STA -File """ & ps1 & """"
sh.Run cmd, 0, False