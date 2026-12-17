Option Explicit
Dim fso, sh, dir, ps1, logDir, logPath, unblockCmd, runCmd, errFile
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
ps1 = dir & "\HiveMonitor.ps1"
logDir = sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\HiveMonitor"
logPath = logDir & "\widget.log"

If Not fso.FileExists(ps1) Then
  MsgBox "Arquivo HiveMonitor.ps1 não encontrado em:" & vbCrLf & dir, vbCritical, "Hive Monitor"
  WScript.Quit 1
End If

unblockCmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ""Get-ChildItem -LiteralPath '" & dir & "' -File | ForEach-Object { Unblock-File -LiteralPath $_.FullName -ErrorAction SilentlyContinue }"""
sh.Run unblockCmd, 0, True

errFile = logDir & "\launch-err.txt"
If Not fso.FolderExists(logDir) Then
  On Error Resume Next
  fso.CreateFolder logDir
  On Error GoTo 0
End If

runCmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -STA -File """ & ps1 & """ 2> """ & errFile & """"
sh.Run runCmd, 0, False