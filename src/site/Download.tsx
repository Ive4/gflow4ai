import { useState } from 'react';
import { Download, Copy, Check, ShieldAlert, Package, HardDrive, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import setupAsset from '@/assets/gflow-windows-0.5.15-setup.exe.asset.json';
import zipAsset from '@/assets/gflow-windows-0.5.15.zip.asset.json';
import { type Locale } from './content';
import { SiteLink } from './links';

/** Public download artifacts. Each entry must match an uploaded, hash-verified file. */
export const downloads = {
  version: '0.5.15',
  date: '2026-12-29',
  setup: { url: setupAsset.url, file: setupAsset.original_filename, bytes: 124104513, sha256: '5c9373f22ee04e121a933540070140163365babb77db056a59c9acc61cb1ea82' },
  zip: { url: zipAsset.url, file: zipAsset.original_filename, bytes: 173969025, sha256: 'bf5375dc2e55d63219a236f486fa1f3bccc517f12689b5c9514b1626c9fe4756' },
  signed: false,
};

const mb = (b: number) => `${(b / 1048576).toFixed(0)} MB`;

function Hash({ value, locale }: { value: string; locale: Locale }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="dl-hash">
      <code>{value}</code>
      <button type="button" aria-label={locale === 'zh' ? '复制 SHA-256 校验值' : 'Copy SHA-256'} onClick={async () => { try { await navigator.clipboard.writeText(value); setCopied(true); } catch { /* select manually */ } }}>
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </button>
    </div>
  );
}

export function DownloadPage({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const d = downloads;
  const steps = zh
    ? [
        ['下载安装程序', `点击“下载安装程序”获取 ${d.setup.file}（${mb(d.setup.bytes)}）。`],
        ['打开安装包', '如果 Windows 弹出“Windows 已保护你的电脑”，请点击“更多信息”，再点击“仍要运行”。出现此提示是因为测试版尚未进行代码签名。'],
        ['按向导完成安装', '选择语言、阅读提示并点击“安装”。无需管理员权限，应用会安装到你的用户目录下。'],
        ['打开 GFlow4AI', '通过桌面或开始菜单快捷方式启动应用，然后按使用指南添加你的第一个 Google 配置文件。'],
      ]
    : [
        ['Download the installer', `Click "Download installer" to get ${d.setup.file} (${mb(d.setup.bytes)}).`],
        ['Open the file', 'If Windows shows "Windows protected your PC", click "More info" then "Run anyway". This appears because the beta is not code-signed.'],
        ['Follow the setup', 'Pick a language, read the notes and click Install. No admin rights needed; it installs into your own user folder.'],
        ['Open GFlow4AI', 'Launch it from the desktop or Start menu shortcut, then follow the guide to add your first Google profile.'],
      ];
  const faq = zh
    ? [
        ['从旧版本升级会丢失配置文件吗？', '不会。退出应用后运行新安装程序即可。配置文件、代理、队列、设置和素材库都保存在程序目录之外，升级后会自动保留。'],
        ['如何卸载？', '打开 Windows 设置 › 应用 › GFlow4AI › 卸载。卸载应用不会删除你的本地数据和素材库。'],
        ['我现在用的是便携 ZIP 版，需要切换吗？', '不必强制切换。安装版与便携 ZIP 版共享同一份数据目录，切换到安装版后原有配置文件会自动显示。请勿同时运行两个版本。'],
        ['为什么没有代码签名？安全吗？', '当前测试版尚未购买代码签名证书，因此 Windows 会弹出提示。你可以核对下方 SHA-256 校验值以确认文件未被篡改。请勿关闭 Windows Defender。'],
        ['运行需要什么条件？', 'Windows 10/11 64 位系统、Google Chrome、网络连接，以及具备 Flow 使用权限和积分的 Google 账号。'],
      ]
    : [
        ['Will upgrading lose my profiles?', 'No. Quit the app and run the new installer. Profiles, proxies, queue, settings and library live outside the program folder and are kept.'],
        ['How do I uninstall?', 'Windows Settings › Apps › GFlow4AI › Uninstall. Uninstalling does not delete your data or library.'],
        ['I use the portable ZIP. Do I need to switch?', 'No. The installer shares data with the ZIP build, so your profiles appear after switching. Do not run both at the same time.'],
        ['Why is it unsigned? Is it safe?', 'This beta has no code-signing certificate yet, so Windows warns. Compare the SHA-256 below to confirm the file is unchanged. Do not disable Windows Defender.'],
        ['What do I need?', 'Windows 10/11 64-bit, Google Chrome, an internet connection and a Google account with Flow access and credits.'],
      ];
  return (
    <div className="dl">
      <div className="dl-cards">
        <article className="dl-card primary">
          <span className="dl-badge">{zh ? '推荐' : 'Recommended'}</span>
          <Package className="dl-icon" />
          <h2>{zh ? 'Windows 安装程序 (.exe)' : 'Windows installer (.exe)'}</h2>
          <p>{zh ? '一键安装，自带开始菜单和桌面快捷方式，可在 Windows 设置中卸载。' : 'One-click setup with Start menu and desktop shortcuts, removable from Windows Settings.'}</p>
          <Button asChild className="site-cta site-cta-lg"><a href={d.setup.url} download={d.setup.file}><Download />{zh ? '下载安装程序' : 'Download installer'}</a></Button>
          <dl className="dl-meta"><div><dt>{zh ? '版本' : 'Version'}</dt><dd>{d.version} · {d.date}</dd></div><div><dt>{zh ? '大小' : 'Size'}</dt><dd>{mb(d.setup.bytes)}</dd></div><div><dt>{zh ? '平台' : 'Platform'}</dt><dd>Windows 10/11 x64</dd></div></dl>
        </article>
        <article className="dl-card">
          <HardDrive className="dl-icon" />
          <h2>{zh ? '便携 ZIP 包' : 'Portable ZIP'}</h2>
          <p>{zh ? '免安装：解压到可写目录后直接运行 FlowStudio.exe。' : 'No setup: extract to a writable folder and open FlowStudio.exe.'}</p>
          <Button asChild variant="outline" className="site-cta site-cta-lg"><a href={d.zip.url} download={d.zip.file}><Download />{zh ? '下载 ZIP' : 'Download ZIP'}</a></Button>
          <dl className="dl-meta"><div><dt>{zh ? '版本' : 'Version'}</dt><dd>{d.version}</dd></div><div><dt>{zh ? '大小' : 'Size'}</dt><dd>{mb(d.zip.bytes)}</dd></div></dl>
        </article>
      </div>

      <div className="dl-warn"><ShieldAlert /><p><strong>{zh ? '未签名测试版。' : 'Unsigned beta.'}</strong> {zh ? '首次启动时 Windows SmartScreen 会弹出提示：点击“更多信息” → “仍要运行”。有新版本时应用会主动提醒，由你决定立即更新或稍后再说。' : 'Windows SmartScreen warns on first launch: click "More info" → "Run anyway". The app tells you when a new version is out; you choose to update or later.'}</p></div>

      <h2>{zh ? '4 步完成安装' : 'Install in 4 steps'}</h2>
      <ol className="dl-steps">{steps.map(([title, text], i) => <li key={i}><span>{i + 1}</span><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol>
      <p><SiteLink path="/docs/install" locale={locale} className="text-primary">{zh ? '查看图文安装指南 →' : 'Read the illustrated install guide →'}</SiteLink></p>

      <h2>{zh ? '校验下载文件 (SHA-256)' : 'Verify your download (SHA-256)'}</h2>
      <p>{zh ? '在 PowerShell 中运行 Get-FileHash <文件名>，并与下方校验值比对。' : 'In PowerShell run Get-FileHash <file name> and compare with the value below.'}</p>
      <p className="dl-file">{d.setup.file}</p><Hash value={d.setup.sha256} locale={locale} />
      <p className="dl-file">{d.zip.file}</p><Hash value={d.zip.sha256} locale={locale} />

      <h2>{zh ? '常见问题' : 'Frequently asked questions'}</h2>
      <div className="dl-faq">{faq.map(([q, a], i) => <details key={i}><summary>{q}<ChevronDown size={16} /></summary><p>{a}</p></details>)}</div>
      <p><SiteLink path="/changelog" locale={locale} className="text-primary">{zh ? '查看更新日志 →' : 'Read release notes →'}</SiteLink></p>
    </div>
  );
}
