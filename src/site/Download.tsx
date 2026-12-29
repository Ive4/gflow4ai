import { useState } from 'react';
import { Download, Copy, Check, ShieldAlert, Package, HardDrive, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import setupAsset from '@/assets/gflow-windows-0.5.14-setup.exe.asset.json';
import zipAsset from '@/assets/gflow-windows-0.5.14.zip.asset.json';
import { type Locale } from './content';
import { SiteLink } from './links';

/** Public download artifacts. Each entry must match an uploaded, hash-verified file. */
export const downloads = {
  version: '0.5.14',
  date: '2026-12-29',
  setup: { url: setupAsset.url, file: setupAsset.original_filename, bytes: 123718028, sha256: '05296e5ab86b0974bc37f5d7c6b5cb8d3669614c1e2d8a6ca543ef01fa0498ed' },
  zip: { url: zipAsset.url, file: zipAsset.original_filename, bytes: 173479899, sha256: '9a4256786d4a55b253153d89f8696355395ad770b3b7fea53d2bffdef238667e' },
  signed: false,
};

const mb = (b: number) => `${(b / 1048576).toFixed(0)} MB`;

function Hash({ value, locale }: { value: string; locale: Locale }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="dl-hash">
      <code>{value}</code>
      <button type="button" aria-label={locale === 'vi' ? 'Sao chép mã SHA-256' : 'Copy SHA-256'} onClick={async () => { try { await navigator.clipboard.writeText(value); setCopied(true); } catch { /* select manually */ } }}>
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </button>
    </div>
  );
}

export function DownloadPage({ locale }: { locale: Locale }) {
  const vi = locale === 'vi';
  const d = downloads;
  const steps = vi
    ? [
        ['Tải bộ cài', `Bấm nút "Tải bộ cài" để tải ${d.setup.file} (${mb(d.setup.bytes)}).`],
        ['Mở tệp vừa tải', 'Nếu Windows hiện "Windows đã bảo vệ máy tính của bạn", bấm "Thông tin thêm" rồi "Vẫn chạy". Cảnh báo này xuất hiện vì bản thử nghiệm chưa ký số.'],
        ['Làm theo trình cài', 'Chọn ngôn ngữ, đọc lưu ý, bấm Cài đặt. Không cần quyền quản trị; app cài vào thư mục riêng của bạn.'],
        ['Mở GFlow4AI', 'Mở từ lối tắt ngoài màn hình hoặc menu Start, rồi làm theo hướng dẫn thêm hồ sơ Google đầu tiên.'],
      ]
    : [
        ['Download the installer', `Click "Download installer" to get ${d.setup.file} (${mb(d.setup.bytes)}).`],
        ['Open the file', 'If Windows shows "Windows protected your PC", click "More info" then "Run anyway". This appears because the beta is not code-signed.'],
        ['Follow the setup', 'Pick a language, read the notes and click Install. No admin rights needed; it installs into your own user folder.'],
        ['Open GFlow4AI', 'Launch it from the desktop or Start menu shortcut, then follow the guide to add your first Google profile.'],
      ];
  const faq = vi
    ? [
        ['Nâng cấp từ bản cũ có mất hồ sơ không?', 'Không. Thoát app rồi chạy bộ cài mới. Hồ sơ, proxy, hàng chờ, cài đặt và thư viện nằm ngoài thư mục chương trình nên được giữ nguyên.'],
        ['Gỡ cài thế nào?', 'Cài đặt Windows › Ứng dụng › GFlow4AI › Gỡ cài đặt. Gỡ app không xoá dữ liệu và thư viện của bạn.'],
        ['Tôi đang dùng bản ZIP portable, có cần đổi không?', 'Không bắt buộc. Bộ cài dùng chung dữ liệu với bản ZIP, nên chuyển sang bộ cài là thấy lại hồ sơ cũ. Đừng mở hai bản cùng lúc.'],
        ['Vì sao chưa ký số? Có an toàn không?', 'Bản thử nghiệm chưa mua chứng chỉ ký số nên Windows cảnh báo. Đối chiếu mã SHA-256 bên dưới để chắc tệp không bị sửa. Đừng tắt Windows Defender.'],
        ['Cần những gì để chạy?', 'Windows 10/11 64-bit, Google Chrome, kết nối mạng và tài khoản Google có quyền dùng Flow kèm credit.'],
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
          <span className="dl-badge">{vi ? 'Khuyên dùng' : 'Recommended'}</span>
          <Package className="dl-icon" />
          <h2>{vi ? 'Bộ cài Windows (.exe)' : 'Windows installer (.exe)'}</h2>
          <p>{vi ? 'Cài một lần bấm, có lối tắt Start/màn hình và gỡ được trong Cài đặt Windows.' : 'One-click setup with Start menu and desktop shortcuts, removable from Windows Settings.'}</p>
          <Button asChild className="site-cta site-cta-lg"><a href={d.setup.url} download={d.setup.file}><Download />{vi ? 'Tải bộ cài' : 'Download installer'}</a></Button>
          <dl className="dl-meta"><div><dt>{vi ? 'Phiên bản' : 'Version'}</dt><dd>{d.version} · {d.date}</dd></div><div><dt>{vi ? 'Dung lượng' : 'Size'}</dt><dd>{mb(d.setup.bytes)}</dd></div><div><dt>{vi ? 'Hệ máy' : 'Platform'}</dt><dd>Windows 10/11 x64</dd></div></dl>
        </article>
        <article className="dl-card">
          <HardDrive className="dl-icon" />
          <h2>{vi ? 'Bản ZIP portable' : 'Portable ZIP'}</h2>
          <p>{vi ? 'Không cần cài: giải nén vào thư mục có quyền ghi rồi mở FlowStudio.exe.' : 'No setup: extract to a writable folder and open FlowStudio.exe.'}</p>
          <Button asChild variant="outline" className="site-cta site-cta-lg"><a href={d.zip.url} download={d.zip.file}><Download />{vi ? 'Tải ZIP' : 'Download ZIP'}</a></Button>
          <dl className="dl-meta"><div><dt>{vi ? 'Phiên bản' : 'Version'}</dt><dd>{d.version}</dd></div><div><dt>{vi ? 'Dung lượng' : 'Size'}</dt><dd>{mb(d.zip.bytes)}</dd></div></dl>
        </article>
      </div>

      <div className="dl-warn"><ShieldAlert /><p><strong>{vi ? 'Bản thử nghiệm chưa ký số.' : 'Unsigned beta.'}</strong> {vi ? 'Windows SmartScreen sẽ cảnh báo khi mở lần đầu: bấm "Thông tin thêm" → "Vẫn chạy". App tự báo khi có phiên bản mới; bạn chọn tải hay để sau.' : 'Windows SmartScreen warns on first launch: click "More info" → "Run anyway". The app tells you when a new version is out; you choose to update or later.'}</p></div>

      <h2>{vi ? 'Cài trong 4 bước' : 'Install in 4 steps'}</h2>
      <ol className="dl-steps">{steps.map(([title, text], i) => <li key={i}><span>{i + 1}</span><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol>
      <p><SiteLink path="/docs/install" locale={locale} className="text-primary">{vi ? 'Xem hướng dẫn cài có ảnh chi tiết →' : 'Read the illustrated install guide →'}</SiteLink></p>

      <h2>{vi ? 'Kiểm tra tệp (SHA-256)' : 'Verify your download (SHA-256)'}</h2>
      <p>{vi ? 'Trong PowerShell chạy Get-FileHash <tên tệp> và so với mã dưới đây.' : 'In PowerShell run Get-FileHash <file name> and compare with the value below.'}</p>
      <p className="dl-file">{d.setup.file}</p><Hash value={d.setup.sha256} locale={locale} />
      <p className="dl-file">{d.zip.file}</p><Hash value={d.zip.sha256} locale={locale} />

      <h2>{vi ? 'Câu hỏi thường gặp' : 'Frequently asked questions'}</h2>
      <div className="dl-faq">{faq.map(([q, a], i) => <details key={i}><summary>{q}<ChevronDown size={16} /></summary><p>{a}</p></details>)}</div>
      <p><SiteLink path="/changelog" locale={locale} className="text-primary">{vi ? 'Xem ghi chú phiên bản →' : 'Read release notes →'}</SiteLink></p>
    </div>
  );
}
