import type { GuideArticle } from "../types";

/** Remote access (docs/build-2.3): cloud agents reach the Windows app through a Cloudflare tunnel. */
export const REMOTE: GuideArticle[] = [
  {
    slug: "remote-access",
    chapter: "agents",
    order: 6,
    title: { en: "Remote access for cloud agents", vi: "Truy cập từ xa cho agent trên đám mây" },
    summary: {
      en: "Let Claude.ai, ChatGPT, n8n cloud and other remote agents call the app through Cloudflare, without opening a port on your PC.",
      vi: "Cho Claude.ai, ChatGPT, n8n cloud và agent ở nơi khác gọi app qua Cloudflare, không mở cổng nào trên máy.",
    },
    before: [
      { en: "GFlow4AI running on Windows with Internet access; the web preview only simulates the screen.", vi: "GFlow4AI đang chạy trên Windows và có Internet; bản xem trước web chỉ mô phỏng màn hình." },
      { en: "The local API server turned on ([Connect an AI agent](/docs/connect-overview)).", vi: "Máy chủ API trên máy đã bật ([Kết nối AI agent](/docs/connect-overview))." },
    ],
    steps: [
      {
        title: { en: "Know when you need it", vi: "Biết khi nào cần" },
        body: {
          en: "Agents on this PC (Claude Desktop, Cursor, Claude Code, local n8n) keep using `http://127.0.0.1:47831` — no remote access needed.\n\nTurn on remote access when the agent runs somewhere else: Claude.ai or ChatGPT in the browser, hosted n8n, Make, Zapier, a VPS, or another computer. The app opens an outgoing connection to Cloudflare; nothing on your PC listens on the Internet and all work still runs here, with your Google accounts and credits.",
          vi: "Agent trên chính máy này (Claude Desktop, Cursor, Claude Code, n8n cài trên máy) vẫn dùng `http://127.0.0.1:47831` — không cần truy cập từ xa.\n\nBật truy cập từ xa khi agent chạy ở nơi khác: Claude.ai hay ChatGPT trên trình duyệt, n8n cloud, Make, Zapier, VPS hoặc máy khác. App mở một kết nối đi ra Cloudflare; máy không nghe gì từ Internet và mọi việc vẫn chạy tại đây, bằng tài khoản Google và credit của bạn.",
        },
      },
      {
        title: { en: "Turn on a connection", vi: "Bật đường kết nối" },
        body: {
          en: "Open **Settings** → **API & agent** → **Remote access** and pick a mode:\n\n- **Cloudflare quick link**: no account, ready in about 10 seconds. The address is random (`*.trycloudflare.com`) and changes every time it restarts or the app reopens.\n- **Your own domain**: a fixed address such as `flow.yourdomain.com` through a free Cloudflare Tunnel — best for everyday use ([set it up](/docs/remote-domain)).\n\nThe first time, the app downloads the official `cloudflared` (about 55 MB) and checks its SHA-256 before running it. Wait for **Running · reachable remotely**: the app only shows it after its public address answered the app's own check.",
          vi: "Mở **Cài đặt** → **API & agent** → **Truy cập từ xa** rồi chọn chế độ:\n\n- **Đường tạm Cloudflare**: không cần tài khoản, chạy sau khoảng 10 giây. Địa chỉ ngẫu nhiên (`*.trycloudflare.com`) và đổi mỗi lần bật lại hoặc mở lại app.\n- **Tên miền riêng**: địa chỉ cố định như `flow.tenmien.com` qua Cloudflare Tunnel miễn phí — hợp để dùng hằng ngày ([cách thiết lập](/docs/remote-domain)).\n\nLần đầu, app tải bản `cloudflared` chính thức (khoảng 55 MB) và kiểm mã SHA-256 trước khi chạy. Chờ trạng thái **Đang chạy · truy cập được từ xa**: app chỉ báo vậy khi địa chỉ công khai đã trả lời đúng lần kiểm của chính app.",
        },
        tip: { en: "Copy the **MCP address** shown under the status — it ends in `/mcp`.", vi: "Chép **Địa chỉ MCP** hiện dưới trạng thái — địa chỉ kết thúc bằng `/mcp`." },
        shot: "settings-api-remote",
      },
      {
        title: { en: "Create a key with Remote use", vi: "Tạo khoá có bật Dùng từ xa" },
        body: {
          en: "Keys are local-only unless you allow them. Choose **Create key**, give it a name such as `Claude.ai`, keep only the permissions it needs, set a **Daily credits cap**, and tick **Remote use**. For an existing key, switch it on in the **Remote** column.\n\nA local-only key called through the remote address gets 403 `remote_not_allowed`; it keeps working on this PC.",
          vi: "Khoá chỉ dùng trên máy trừ khi bạn cho phép. Bấm **Tạo khoá**, đặt tên như `Claude.ai`, chỉ giữ quyền cần thiết, đặt **Trần credit mỗi ngày** và đánh dấu **Dùng từ xa**. Với khoá có sẵn, bật ở cột **Từ xa**.\n\nKhoá chỉ dùng trên máy mà gọi qua địa chỉ từ xa sẽ nhận 403 `remote_not_allowed`; trên máy này khoá vẫn chạy bình thường.",
        },
        shot: "settings-api-key",
      },
      {
        title: { en: "Connect Claude.ai, ChatGPT and other OAuth apps", vi: "Kết nối Claude.ai, ChatGPT và app dùng OAuth" },
        body: {
          en: "In the agent, add a custom connector (remote MCP server) and paste the **MCP address**. Leave client ID and secret empty — the app registers itself.\n\nYour browser opens **GFlow4AI · Connect agent**. Check the app name and where it returns, paste a key with **Remote use**, then choose **Allow**. The connection gets exactly that key's permissions and daily cap; only allow it when you started the connection yourself.",
          vi: "Trong agent, thêm custom connector (máy chủ MCP từ xa) và dán **Địa chỉ MCP**. Để trống client ID và secret — app tự đăng ký.\n\nTrình duyệt mở trang **GFlow4AI · Kết nối agent**. Kiểm tra tên ứng dụng và nơi quay về, dán khoá có bật **Dùng từ xa**, rồi bấm **Cho phép**. Kết nối nhận đúng quyền và trần ngày của khoá đó; chỉ cho phép khi chính bạn vừa bấm kết nối.",
        },
        warning: {
          en: "Never paste a key into a connect page someone sent you. The page always lives on your own remote address.",
          vi: "Đừng dán khoá vào trang kết nối do người khác gửi. Trang này luôn nằm trên chính địa chỉ từ xa của bạn.",
        },
        code: { lang: "text", text: "https://flow.yourdomain.com/mcp", caption: { en: "MCP address to paste (yours is shown in the app)", vi: "Địa chỉ MCP để dán (địa chỉ của bạn hiện trong app)" } },
      },
      {
        title: { en: "Connect agents that send a key", vi: "Kết nối agent gửi khoá trực tiếp" },
        body: {
          en: "Claude Code, Cursor, Codex, hosted n8n, Make and scripts can send the key as a header instead of signing in. **Connect an agent** in the app has ready-to-copy versions; replace `fsk_…` with a key that has **Remote use**.",
          vi: "Claude Code, Cursor, Codex, n8n cloud, Make và script có thể gửi khoá qua header thay vì đăng nhập. Mục **Kết nối agent** trong app có sẵn bản để chép; thay `fsk_…` bằng khoá có bật **Dùng từ xa**.",
        },
        code: { lang: "bash", text: 'claude mcp add --transport http gflow4ai https://flow.yourdomain.com/mcp --header "Authorization: Bearer fsk_…"', caption: { en: "Claude Code", vi: "Claude Code" } },
      },
      {
        title: { en: "Send files and get results remotely", vi: "Gửi tệp và nhận kết quả từ xa" },
        body: {
          en: "A remote agent cannot read paths on your PC, so `file_path` is refused with `remote_file_path`. Send reference images as `data_base64` (MCP) or upload them with `POST /v1/references` (REST).\n\nFinished outputs include `downloadUrl`: a signed link on your remote address that works for 1 hour without a header — handy for agents that only fetch URLs. It stops working at once when the key is revoked or loses **Remote use**; ask the job again for a fresh link.",
          vi: "Agent ở xa không đọc được đường dẫn trên máy bạn, nên `file_path` bị từ chối với `remote_file_path`. Gửi ảnh tham chiếu bằng `data_base64` (MCP) hoặc tải lên bằng `POST /v1/references` (REST).\n\nKết quả đã xong có `downloadUrl`: link ký trên địa chỉ từ xa, dùng được 1 giờ không cần header — tiện cho agent chỉ biết tải URL. Link ngừng ngay khi khoá bị thu hồi hoặc tắt **Dùng từ xa**; hỏi lại việc để lấy link mới.",
        },
      },
      {
        title: { en: "Watch and disconnect", vi: "Theo dõi và ngắt kết nối" },
        body: {
          en: "**Connected apps** lists every app that signed in, with its key and last use; **Disconnect** stops it on its next call. Revoking the key or turning off its **Remote use** disconnects all its apps too.\n\n**Recent calls** marks remote calls with **remote** and a partly hidden IP. Turn the mode to **Off** when you no longer need access from outside.",
          vi: "**Ứng dụng đã kết nối** liệt kê mọi app đã đăng nhập, kèm khoá và lần dùng cuối; **Ngắt kết nối** chặn app ở lần gọi kế tiếp. Thu hồi khoá hoặc tắt **Dùng từ xa** của khoá cũng ngắt mọi app dùng khoá đó.\n\n**Nhật ký gọi gần đây** đánh dấu cuộc gọi từ xa bằng nhãn **từ xa** và IP đã che một phần. Chuyển chế độ về **Tắt** khi không cần truy cập từ bên ngoài nữa.",
        },
        shot: "settings-api-apps",
      },
    ],
    success: {
      en: "Your cloud agent lists the 14 GFlow4AI tools and can create through this PC while the app is open.",
      vi: "Agent trên đám mây thấy 14 công cụ GFlow4AI và tạo được qua máy này khi app đang mở.",
    },
    troubleshoot: [
      {
        q: { en: "The status stays on Retrying or Could not start", vi: "Trạng thái cứ Đang thử lại hoặc Chưa chạy được" },
        a: {
          en: "Read the message under the status. Most often the network blocks outgoing port 7844 to Cloudflare (try another network), Cloudflare limited quick links (wait a few minutes or use your own domain), or the token was deleted in Cloudflare (paste it again). Then choose **Try again**.",
          vi: "Đọc thông báo dưới trạng thái. Thường gặp nhất: mạng chặn kết nối ra cổng 7844 tới Cloudflare (thử mạng khác), Cloudflare giới hạn đường tạm (đợi vài phút hoặc dùng tên miền riêng), hoặc token đã bị xoá trong Cloudflare (dán lại). Sau đó bấm **Thử lại**.",
        },
      },
      {
        q: { en: "The agent worked yesterday and now cannot connect", vi: "Hôm qua agent chạy, nay không kết nối được" },
        a: {
          en: "A quick link gets a new address every time it restarts. Copy the new **MCP address** into the agent, or switch to your own domain for a fixed address. The app must also be open: when the PC sleeps or the app is closed, remote calls fail.",
          vi: "Đường tạm có địa chỉ mới mỗi lần bật lại. Chép **Địa chỉ MCP** mới vào agent, hoặc chuyển sang tên miền riêng để địa chỉ cố định. App cũng phải đang mở: khi máy ngủ hay tắt app, cuộc gọi từ xa sẽ lỗi.",
        },
      },
      {
        q: { en: "The connect page says the key cannot be used", vi: "Trang kết nối báo khoá không dùng được" },
        a: {
          en: "The key must be active and have **Remote use** on. After 5 wrong tries the page closes; start the connection again from the agent.",
          vi: "Khoá phải đang dùng và bật **Dùng từ xa**. Sai 5 lần thì trang đóng; bắt đầu kết nối lại từ agent.",
        },
      },
      {
        q: { en: "Is this safe to leave on?", vi: "Để bật thường xuyên có an toàn không?" },
        a: {
          en: "Anyone who knows the address still needs a key with Remote use. Read [Remote access security](/docs/remote-security) for what is protected and what stays your responsibility.",
          vi: "Ai biết địa chỉ vẫn cần khoá có bật Dùng từ xa. Đọc [Bảo mật truy cập từ xa](/docs/remote-security) để biết phần nào được bảo vệ và phần nào bạn cần giữ.",
        },
      },
    ],
    related: ["remote-domain", "remote-security", "api-keys", "mcp-setup", "agent-limits"],
    appScreen: "settings:api",
    updated: "2026-11-12",
  },
  {
    slug: "remote-domain",
    chapter: "agents",
    order: 7,
    title: { en: "Use your own domain with Cloudflare Tunnel", vi: "Dùng tên miền riêng qua Cloudflare Tunnel" },
    summary: {
      en: "Give remote agents a fixed address such as flow.yourdomain.com with a free Cloudflare Tunnel that the app runs for you.",
      vi: "Cho agent ở xa một địa chỉ cố định như flow.tenmien.com bằng Cloudflare Tunnel miễn phí, app tự chạy giúp bạn.",
    },
    before: [
      { en: "A free Cloudflare account with a domain added to it (its nameservers point to Cloudflare).", vi: "Tài khoản Cloudflare miễn phí đã thêm tên miền (nameserver trỏ về Cloudflare)." },
      { en: "Remote access understood ([Remote access for cloud agents](/docs/remote-access)).", vi: "Đã nắm cách truy cập từ xa ([Truy cập từ xa cho agent trên đám mây](/docs/remote-access))." },
    ],
    steps: [
      {
        title: { en: "Create a tunnel in Cloudflare", vi: "Tạo đường hầm trong Cloudflare" },
        body: {
          en: "In the Cloudflare dashboard open **Zero Trust** → **Networks** → **Tunnels** → **Create a tunnel**, choose **Cloudflared** and name it, for example `gflow4ai`.\n\nOn the install page, copy the token (or the whole command that contains `--token`). You do not need to run that command or install anything — the app runs its own pinned `cloudflared`.",
          vi: "Trong bảng điều khiển Cloudflare, mở **Zero Trust** → **Networks** → **Tunnels** → **Create a tunnel**, chọn **Cloudflared** và đặt tên, ví dụ `gflow4ai`.\n\nỞ trang cài đặt, chép token (hoặc cả lệnh có chứa `--token`). Không cần chạy lệnh đó hay cài gì — app tự chạy bản `cloudflared` đã ghim.",
        },
      },
      {
        title: { en: "Point a hostname at the app", vi: "Trỏ tên miền về app" },
        body: {
          en: "In the tunnel, add a **Public Hostname**: pick a subdomain (for example `flow`) on your domain, then set **Service** to type **HTTP** and URL `127.0.0.1:47832`.\n\n`47832` is the app's remote receiving port (shown under **Advanced**). If you changed it, use the number the app shows. Do not point it at the API port 47831.",
          vi: "Trong tunnel, thêm **Public Hostname**: chọn tên miền con (ví dụ `flow`) trên tên miền của bạn, rồi đặt **Service** kiểu **HTTP**, URL `127.0.0.1:47832`.\n\n`47832` là cổng nhận từ xa của app (xem ở mục **Nâng cao**). Nếu đã đổi, dùng số app hiển thị. Không trỏ vào cổng API 47831.",
        },
        code: { lang: "text", text: "HTTP  127.0.0.1:47832", caption: { en: "Service of the Public Hostname", vi: "Service của Public Hostname" } },
      },
      {
        title: { en: "Paste it into the app", vi: "Dán vào app" },
        body: {
          en: "In **Settings** → **API & agent** → **Remote access**, choose **Your own domain**, type the hostname (for example `flow.yourdomain.com`), paste the token and choose **Save and connect**.\n\nThe token is stored encrypted by Windows on this PC only and is never shown again; the app shows only the first characters of the tunnel id.",
          vi: "Trong **Cài đặt** → **API & agent** → **Truy cập từ xa**, chọn **Tên miền riêng**, gõ tên miền (ví dụ `flow.tenmien.com`), dán token rồi bấm **Lưu và kết nối**.\n\nToken được Windows mã hoá và chỉ lưu trên máy này, không hiện lại; app chỉ hiện vài ký tự đầu của mã đường hầm.",
        },
        shot: "settings-api-remote-named",
      },
      {
        title: { en: "Check it from outside", vi: "Kiểm tra từ bên ngoài" },
        body: {
          en: "When the status shows **Running · reachable remotely**, open the health address from a phone on mobile data or any other machine. It answers without a key and shows the app version.",
          vi: "Khi trạng thái là **Đang chạy · truy cập được từ xa**, mở địa chỉ kiểm tra từ điện thoại dùng 4G hoặc máy khác. Địa chỉ trả lời không cần khoá và hiện phiên bản app.",
        },
        code: { lang: "bash", text: "curl https://flow.yourdomain.com/v1/health" },
      },
      {
        title: { en: "Replace or remove the token", vi: "Thay hoặc xoá token" },
        body: {
          en: "**Replace token** stores a new one (for example after you rotated it in Cloudflare). **Remove token** deletes it from this PC and turns remote access off. Deleting the tunnel in Cloudflare also stops it; the app then reports that the token is no longer valid.",
          vi: "**Thay token** lưu token mới (ví dụ sau khi bạn đổi trong Cloudflare). **Xoá token** xoá khỏi máy và tắt truy cập từ xa. Xoá tunnel trong Cloudflare cũng làm đường kết nối dừng; app sẽ báo token không còn đúng.",
        },
      },
    ],
    success: {
      en: "Your agents keep one fixed MCP address, even after the app or PC restarts.",
      vi: "Agent dùng một địa chỉ MCP cố định, kể cả sau khi mở lại app hay khởi động lại máy.",
    },
    troubleshoot: [
      {
        q: { en: "The status says the public address does not answer as this app", vi: "Trạng thái báo địa chỉ công khai chưa trả lời đúng app" },
        a: {
          en: "The tunnel runs, but the hostname points somewhere else. Check that the Public Hostname is exactly the one typed in the app and its Service is HTTP `127.0.0.1:<receiving port>`.",
          vi: "Đường hầm đã chạy nhưng tên miền trỏ chỗ khác. Kiểm tra Public Hostname đúng như đã gõ trong app và Service là HTTP `127.0.0.1:<cổng nhận>`.",
        },
      },
      {
        q: { en: "Cloudflare shows error 1033", vi: "Cloudflare báo lỗi 1033" },
        a: {
          en: "No connector is online for that tunnel: the app is closed, remote access is off, or the PC has no Internet. Open the app and wait for the running status.",
          vi: "Tunnel chưa có kết nối nào: app đang tắt, truy cập từ xa đang tắt, hoặc máy mất mạng. Mở app và chờ trạng thái đang chạy.",
        },
      },
      {
        q: { en: "Can I run the same token on two PCs?", vi: "Dùng cùng token trên hai máy được không?" },
        a: {
          en: "Do not. Cloudflare would spread calls between both PCs, and each has its own keys and jobs. Create one tunnel and hostname per PC.",
          vi: "Không nên. Cloudflare sẽ chia cuộc gọi cho cả hai máy, trong khi mỗi máy có khoá và việc riêng. Tạo một tunnel và tên miền cho mỗi máy.",
        },
      },
    ],
    related: ["remote-access", "remote-security"],
    appScreen: "settings:api",
    updated: "2026-11-12",
  },
  {
    slug: "remote-security",
    chapter: "agents",
    order: 8,
    advanced: true,
    title: { en: "Remote access security", vi: "Bảo mật truy cập từ xa" },
    summary: {
      en: "What the remote address protects, the limits it applies, and what stays your responsibility.",
      vi: "Địa chỉ từ xa bảo vệ những gì, áp giới hạn nào và phần nào bạn cần tự giữ.",
    },
    before: [{ en: "Remote access set up ([Remote access for cloud agents](/docs/remote-access)).", vi: "Đã thiết lập truy cập từ xa ([Truy cập từ xa cho agent trên đám mây](/docs/remote-access))." }],
    steps: [
      {
        title: { en: "What reaches your PC", vi: "Những gì tới được máy bạn" },
        body: {
          en: "- No inbound port: `cloudflared` dials out to Cloudflare and forwards to a separate listener on `127.0.0.1:47832`.\n- That listener answers only the current public hostname (others get 421) and refuses browser `Origin` on API routes (403).\n- Every API and MCP call needs a key with **Remote use** or an OAuth token made from one; only `/v1/health`, the OpenAPI file, OAuth metadata and the connect page are public.\n- HTTPS ends at Cloudflare, which carries the traffic to your PC; prompts and results pass through Cloudflare like any website behind it.",
          vi: "- Không mở cổng vào: `cloudflared` gọi ra Cloudflare rồi chuyển vào một cổng riêng `127.0.0.1:47832`.\n- Cổng đó chỉ trả lời đúng tên miền công khai hiện tại (sai thì 421) và từ chối header `Origin` của trình duyệt ở route API (403).\n- Mọi lệnh API và MCP cần khoá bật **Dùng từ xa** hoặc token OAuth tạo từ khoá đó; chỉ `/v1/health`, tệp OpenAPI, metadata OAuth và trang kết nối là công khai.\n- HTTPS kết thúc ở Cloudflare rồi Cloudflare chuyển tới máy bạn; câu lệnh và kết quả đi qua Cloudflare như mọi website đặt sau Cloudflare.",
        },
        shot: "settings-api-remote",
      },
      {
        title: { en: "How OAuth sign-in is limited", vi: "Đăng nhập OAuth bị giới hạn ra sao" },
        body: {
          en: "- Apps register themselves (public clients, up to 200; https redirects, or http only back to this PC).\n- PKCE S256 is required; codes are single-use and expire in 5 minutes — reusing one revokes what it produced.\n- The connect page lasts 10 minutes and closes after 5 wrong keys; it only accepts its own form.\n- Access tokens last 1 hour; refresh tokens 30 days and rotate on every use. The app stores only SHA-256 hashes of keys, codes and tokens.\n- A connection never gets more than its key: same permissions, same daily cap, same jobs.",
          vi: "- App tự đăng ký (client công khai, tối đa 200; redirect https, hoặc http chỉ về chính máy này).\n- Bắt buộc PKCE S256; mã đăng nhập dùng một lần, hết hạn sau 5 phút — dùng lại sẽ thu hồi những gì mã đó đã tạo.\n- Trang kết nối sống 10 phút và đóng sau 5 lần sai khoá; chỉ nhận biểu mẫu của chính nó.\n- Token truy cập sống 1 giờ; token làm mới 30 ngày và đổi mới mỗi lần dùng. App chỉ lưu mã băm SHA-256 của khoá, mã và token.\n- Kết nối không bao giờ có hơn khoá của nó: cùng quyền, cùng trần ngày, cùng việc.",
        },
        shot: "settings-api-apps",
      },
      {
        title: { en: "Limits for remote callers", vi: "Giới hạn với người gọi từ xa" },
        body: {
          en: "Remote calls share the key limits of [agent limits](/docs/agent-limits) (60 requests a minute, 8 at once per key). OAuth endpoints allow 60 requests a minute per IP. `file_path` is refused; files arrive as base64 or uploads. Result links are signed per key and expire after 1 hour.",
          vi: "Cuộc gọi từ xa dùng chung giới hạn khoá trong [giới hạn agent](/docs/agent-limits) (60 lệnh mỗi phút, 8 lệnh cùng lúc mỗi khoá). Các địa chỉ OAuth cho 60 lệnh mỗi phút mỗi IP. `file_path` bị từ chối; tệp gửi bằng base64 hoặc tải lên. Link kết quả ký theo khoá và hết hạn sau 1 giờ.",
        },
      },
      {
        title: { en: "What you keep safe", vi: "Phần bạn cần tự giữ" },
        body: {
          en: "- Give each remote app its own key with the smallest permissions and a daily cap; revoke it if it leaks.\n- Quick-link addresses are random but public: treat them as shareable, never as a password.\n- Keep the tunnel token private; anyone with it can run a connector for your hostname. Rotate it in Cloudflare if exposed, then **Replace token**.\n- Turn remote access **Off** when you are not using it.",
          vi: "- Mỗi app ở xa một khoá riêng, quyền tối thiểu và có trần ngày; lộ thì thu hồi ngay.\n- Địa chỉ đường tạm ngẫu nhiên nhưng công khai: coi như có thể bị biết, không phải mật khẩu.\n- Giữ kín token đường hầm; ai có token có thể chạy connector cho tên miền của bạn. Lộ thì đổi trong Cloudflare rồi bấm **Thay token**.\n- Chuyển truy cập từ xa về **Tắt** khi không dùng.",
        },
      },
    ],
    success: {
      en: "You know which parts are enforced by the app and which settings to keep tight.",
      vi: "Bạn biết phần nào app tự chặn và cần giữ chặt thiết lập nào.",
    },
    troubleshoot: [
      {
        q: { en: "Can Cloudflare see my prompts?", vi: "Cloudflare có thấy câu lệnh của tôi không?" },
        a: {
          en: "Traffic is encrypted between the agent and Cloudflare and between Cloudflare and your PC, but Cloudflare terminates HTTPS in the middle, as for any site it serves. Do not send content you would not put through a Cloudflare-hosted website.",
          vi: "Dữ liệu được mã hoá giữa agent và Cloudflare, và giữa Cloudflare với máy bạn, nhưng Cloudflare giải mã HTTPS ở giữa như với mọi website nó phục vụ. Đừng gửi nội dung bạn không muốn đi qua một website dùng Cloudflare.",
        },
      },
      {
        q: { en: "Does turning it off stop running jobs?", vi: "Tắt có dừng các việc đang chạy không?" },
        a: {
          en: "No. Jobs already accepted keep running in the Queue; only new remote calls stop. Cancel jobs in the app if needed.",
          vi: "Không. Việc đã nhận vẫn chạy trong Hàng chờ; chỉ các cuộc gọi từ xa mới bị chặn. Huỷ việc trong app nếu cần.",
        },
      },
    ],
    related: ["remote-access", "remote-domain", "agent-limits", "api-keys"],
    appScreen: "settings:api",
    updated: "2026-11-12",
  },
];
