Set WshShell = CreateObject("WScript.Shell")
ps = "C:\Users\MPEZ\.beast-workspace\chain\server\ops\start\BeastStart.ps1"
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File " & Chr(34) & ps & Chr(34)
WshShell.Run cmd, 0, False
Set WshShell = Nothing
