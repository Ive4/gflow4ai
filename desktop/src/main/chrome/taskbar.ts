/**
 * Windows only: hides/shows the taskbar button of a parked Chrome window, so a Chrome kept inside the app does
 * not appear on the taskbar (or its hover thumbnail). Uses a short PowerShell + user32 call on the top-level
 * Chrome windows owned by the given browser process — no native addon. Best effort: failures are only logged.
 */
import { execFile } from "node:child_process";

const SCRIPT = (pid: number, mode: 0 | 1 | 2) => `
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System; using System.Text; using System.Runtime.InteropServices;
public static class FsTb {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr h, uint cmd);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr h, int i, int v);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  public static int Run(uint want, int mode) {
    bool hide = mode == 1;
    int n = 0;
    EnumWindows((h, l) => {
      uint p; GetWindowThreadProcessId(h, out p);
      if (p != want || !IsWindowVisible(h) || GetWindow(h, 4) != IntPtr.Zero) return true;
      var sb = new StringBuilder(64); GetClassName(h, sb, 64);
      if (sb.ToString() != "Chrome_WidgetWin_1") return true;
      int ex = GetWindowLong(h, -20);
      if (mode == 2) { if ((ex & 0x80) != 0) n++; return true; }
      int next = hide ? ((ex | 0x80) & ~0x40000) : ((ex & ~0x80) | 0x40000);
      if (next != ex) { ShowWindow(h, 0); SetWindowLong(h, -20, next); ShowWindow(h, 4); }
      n++; return true;
    }, IntPtr.Zero);
    return n;
  }
}
'@
[FsTb]::Run(${pid}, ${mode})
`;

export const setTaskbarHidden = (pid: number, hide: boolean) => run(pid, hide ? 1 : 0);
/** Self-test: how many of the process's Chrome windows currently have no taskbar button. */
export const hiddenTaskbarWindows = (pid: number) => run(pid, 2);

function run(pid: number, mode: 0 | 1 | 2): Promise<number> {
  if (process.platform !== "win32" || !Number.isInteger(pid) || pid <= 0) return Promise.resolve(0);
  return new Promise((resolve, reject) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", SCRIPT(pid, mode)],
      { windowsHide: true, timeout: 20_000 },
      (err, out) => (err ? reject(err) : resolve(Number(String(out).trim()) || 0)),
    );
  });
}
