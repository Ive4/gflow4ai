; GFlow4AI Windows installer (Inno Setup 7). Compiled on Windows by desktop/scripts/package-setup.mjs.
; Per-user install, no admin. App data (%APPDATA%\Flow Studio) and the library are never touched,
; so installing, upgrading and uninstalling keep profiles, queue and outputs.
#ifndef AppVersion
  #error AppVersion must be supplied
#endif
#ifndef SourceDir
  #error SourceDir (packaged FlowStudio-win32-x64 folder) must be supplied
#endif
#ifndef OutputPath
  #error OutputPath must be supplied
#endif

[Setup]
AppId={{6A1F4C2E-9B3D-4E57-A0C8-5F2B7D1E4A90}
AppName=GFlow4AI
AppVersion={#AppVersion}
AppVerName=GFlow4AI {#AppVersion}
AppPublisher=GFlow4AI
AppPublisherURL=https://gflow4ai.andrewbabo.com
AppSupportURL=https://gflow4ai.andrewbabo.com/docs
DefaultDirName={localappdata}\Programs\GFlow4AI
DefaultGroupName=GFlow4AI
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir={#OutputPath}
OutputBaseFilename=GFlow4AI-{#AppVersion}-Setup-win-x64
SetupIconFile=..\assets\icon.ico
UninstallDisplayIcon={app}\FlowStudio.exe
UninstallDisplayName=GFlow4AI
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
CloseApplications=yes
RestartApplications=no
ShowLanguageDialog=auto

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"; InfoBeforeFile: "notice-en.txt"
Name: "vi"; MessagesFile: "Vietnamese.isl"; InfoBeforeFile: "notice-vi.txt"

[CustomMessages]
en.LaunchApp=Open GFlow4AI
vi.LaunchApp=Mở GFlow4AI
en.DesktopIcon=Create a desktop shortcut
vi.DesktopIcon=Tạo lối tắt ngoài màn hình

[Tasks]
Name: "desktopicon"; Description: "{cm:DesktopIcon}"

[Files]
Source: "{#SourceDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\GFlow4AI"; Filename: "{app}\FlowStudio.exe"
Name: "{userdesktop}\GFlow4AI"; Filename: "{app}\FlowStudio.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\FlowStudio.exe"; Description: "{cm:LaunchApp}"; Flags: postinstall nowait skipifsilent
