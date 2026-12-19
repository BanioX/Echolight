Unicode true
RequestExecutionLevel user
ManifestSupportedOS all
ManifestDPIAware true
!include "MUI2.nsh"
!include "x64.nsh"
!include "LogicLib.nsh"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Echolight"
Name "Echolight"
Caption "Echolight 2.0 · Windows ARM64"
OutFile "build/Echolight-Setup-ARM64.exe"
InstallDir "$LOCALAPPDATA\Programs\Echolight"
SetCompressor /SOLID lzma
SetCompressorDictSize 16
VIProductVersion "2.0.0.0"
VIAddVersionKey "ProductName" "Echolight"
VIAddVersionKey "ProductVersion" "2.0.0"
VIAddVersionKey "FileDescription" "Echolight für Windows ARM64 installieren"
VIAddVersionKey "FileVersion" "2.0.0.0"
VIAddVersionKey "LegalCopyright" "Echolight"
!define MUI_ICON "build\Echolight.ico"
!define MUI_UNICON "build\Echolight.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Echolight für Windows ARM64"
!define MUI_WELCOMEPAGE_TEXT "LUX erwartet dich am Mondkai.$\r$\n$\r$\nDieses Setup installiert das Spiel für dein Benutzerkonto und legt Verknüpfungen im Startmenü und auf dem Desktop an.$\r$\n$\r$\nDu kannst Echolight später in den Windows-Einstellungen unter Apps deinstallieren. Deine Spielstände bleiben dabei erhalten."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Echolight.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Echolight jetzt spielen"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"

!macro checkClosed
  IfFileExists "$INSTDIR\Echolight.exe" 0 done
  retry:
    ClearErrors
    FileOpen $0 "$INSTDIR\Echolight.exe" a
    IfErrors busy
    FileClose $0
    Goto done
  busy:
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Bitte schließe Echolight und klicke auf Wiederholen." /SD IDCANCEL IDRETRY retry
    Abort
  done:
!macroend

Function .onInit
  ${IfNot} ${IsNativeARM64}
    MessageBox MB_ICONSTOP "Diese Version benötigt einen Windows-PC mit ARM64-Prozessor, zum Beispiel Qualcomm Snapdragon." /SD IDOK
    Abort
  ${EndIf}
  SetShellVarContext current
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Echolight"
  SetRegView 64
  !insertmacro checkClosed
FunctionEnd

Function un.onInit
  SetShellVarContext current
  SetRegView 64
  StrCmp $INSTDIR "$LOCALAPPDATA\Programs\Echolight" +2
    Abort
  !insertmacro checkClosed
FunctionEnd

Section "Spiel"
  SetOutPath "$INSTDIR"
  File /r "${PAYLOAD}/*"
  WriteUninstaller "$INSTDIR\Deinstallieren.exe"
  CreateShortcut "$SMPROGRAMS\Echolight.lnk" "$INSTDIR\Echolight.exe"
  CreateShortcut "$DESKTOP\Echolight.lnk" "$INSTDIR\Echolight.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "Echolight"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "2.0.0"
  WriteRegStr HKCU "${KEY}" "Publisher" "Echolight"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Echolight.exe,0"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Deinstallieren.exe"'
  WriteRegStr HKCU "${KEY}" "QuietUninstallString" '"$INSTDIR\Deinstallieren.exe" /S'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${KEY}" "EstimatedSize" ${SIZE_KB}
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\Echolight.lnk"
  Delete "$SMPROGRAMS\Echolight.lnk"
  !include "build/remove.nsh"
  Delete "$INSTDIR\Deinstallieren.exe"
  RMDir "$INSTDIR\locales"
  RMDir "$INSTDIR\resources"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
