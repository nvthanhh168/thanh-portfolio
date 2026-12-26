/**
 * ====================================================================
 * THÀNH AI BOT - CUTE WANDERING AI ASSISTANT (POWERED BY GOOGLE GEMINI)
 * Portfolio Nguyễn Viết Thành | System & Network Engineer
 * Phiên bản v2.0: Tối ưu phản hồi siêu tốc & Không bao giờ đứt câu
 * ====================================================================
 */

(function () {
    'use strict';

    // 1. CẤU HÌNH API & THÔNG TIN HỆ THỐNG
    const DEFAULT_API_KEY = typeof atob === "function" ? atob("QVEuQWI4Uk42THNBNDhrT2JkZnRFOW1MVFV0YVdIdVdrWVZ6eEVqeGhybllQbGFmOWhLTFE=") : "";
    const GEMINI_MODELS = [
        "gemini-3.5-flash-lite",
        "gemini-flash-lite-latest",
        "gemini-3-flash-preview",
        "gemini-3.5-flash",
        "gemini-flash-latest"
    ];
    
    const getApiKey = () => localStorage.getItem('portfolio_gemini_api_key') || DEFAULT_API_KEY;

    // Ngữ cảnh hệ thống chi tiết cho AI (System Prompt)
    const SYSTEM_INSTRUCTION = `
Bạn là "Thành Bot" (hoặc "CyberBot"), một trợ lý AI thông minh, cực kỳ dễ thương, thân thiện, lễ phép và dí dỏm trên trang web Portfolio của Kỹ sư Nguyễn Viết Thành.

THÔNG TIN VỀ NGUYỄN VIẾT THÀNH (PROFILE CONTEXT):
- Họ và tên: Nguyễn Viết Thành
- Nghề nghiệp / Chức danh: System & Network Engineer (Kỹ sư Hệ thống & Hạ tầng Mạng doanh nghiệp).
- Định hướng nghề nghiệp: Hướng tới IT Infrastructure Manager, IT Manager và Chief Information Officer (CIO).
- Kỹ năng & Kinh nghiệm thực tế:
  + Quá trình công tác (06/2023 - Hiện tại):
    * Công ty CP Công nghệ & Truyền thông Việt Nam (VNTT) (04/2026 - Hiện tại) - SYSTEM & NETWORK ENGINEER: Quản trị Microsoft 365, Windows Server, Active Directory, Microsoft Entra ID, Microsoft Intune, Azure AD Connect; thiết kế & vận hành hạ tầng mạng Cisco, Aruba, Ruijie, FortiGate; quản lý Endpoint Security & triển khai hạ tầng đa chi nhánh.
    * Công ty TNHH Sunflower Media (07/2024 - 04/2026) - IT SUPPORT & NETWORK SPECIALIST: Quản trị M365, vận hành mạng LAN/WAN, cấu hình thiết bị mạng, quản lý tài sản CNTT, hỗ trợ kỹ thuật.
    * Công ty TNHH Srithai Việt Nam (01/2024 - 07/2024) - IT SUPPORT & NETWORK SPECIALIST: Hỗ trợ kỹ thuật End Users, quản lý Service Desk, tài khoản M365 và hạ tầng CNTT doanh nghiệp.
    * Công ty TNHH Linfox Logistics Việt Nam (06/2023 - 12/2023) - IT SUPPORT INTERN: Hỗ trợ Go-Live hệ thống Quản lý Kho (WMS), M365 accounts/licenses, cấu hình mạng Cisco/Aruba, quản lý tài sản CNTT.
  + Học vấn & Học viện: Kỹ sư Công nghệ Thông tin - Đại học Thủ Dầu Một (2019 - 2024, Đã tốt nghiệp); Hoàn thành 4 khóa chuyên môn tại NGN Networking Academy (2026): CCNA, Microsoft Pro Administrator, Linux System Administrator, LPIC-2 Linux Engineer Professional.
  + Dự án tiêu biểu:
    * NetUptime Sentinel: Hệ thống giám sát mạng & NOC 24/7 (C#/.NET, Multithreaded Raw Socket ICMP < 3 giây, SNMP v2c/v3, SVG Topology Canvas, cảnh báo Telegram/Email/Zalo, M365 Entra ID SSO).
    * VNTT ITAM & EAM: Hệ thống quản trị 554+ tài sản CNTT & 669+ linh kiện (Python/FastAPI, Microsoft Graph API & Intune MDM đồng bộ 174 thiết bị, 100% BitLocker compliance), tối ưu bản quyền M365 tiết kiệm ~19.2M/năm ($800+/năm), bàn giao hợp đồng pháp lý & QR Scanner.
    * Microsoft 365 Migration (di chuyển 400+ hộp thư từ MDaemon sang Exchange Online, Hybrid Identity & Intune) & Endpoint Security (Kaspersky Endpoint Security).
  + Mạng không dây, Tường lửa & SD-WAN: Sophos XGS Firewall, FortiGate, IPS/IDS, XDR, Email Security, ZTNA, TP-Link Omada SDN (802.11k/v/r), Peplink Balance Multi-WAN & SpeedFusion Bonding.
- Danh sách 15 Chứng chỉ Quốc tế đã đạt được:
  1. Sophos Firewall Administrator v22.0 (CT80) - Tường lửa XGS, VPN, NAT, Routing, IPS.
  2. Sophos Endpoint Administrator v6.0 (CT15) - Bảo mật điểm cuối, diệt mã độc, ransomware, XDR.
  3. Sophos Email v4.0 (CT45) - Bảo mật thư điện tử, chống phishing, mã hóa email gateway.
  4. Sophos Wireless v3.0 (CT90) - Thiết kế wifi doanh nghiệp, tối ưu Access Point trên Cloud.
  5. Sophos Workspace Protection v1.0 (CT55) - Môi trường số, phân quyền Zero-Trust ZTNA.
  6. Omada Certified Network Administrator (OCNA) Routing & Switching - Quản trị Switch/Router TP-Link Omada SDN.
  7. Omada Certified Network Administrator (OCNA) Wireless - Quản trị Wifi SDN, roaming và phát sóng vô tuyến.
  8. Peplink Certified Engineer (PCE) - Kỹ sư cân bằng tải SpeedFusion Bonding, Hot Failover.
  9. Peplink Certified Associate (PCA) - Vận hành đa WAN Peplink Balance, MAX router di động.
  10. Peplink Certified Sales Specialist (PCSS) - Tư vấn giải pháp kiến trúc mạng SD-WAN.
  11. Certified Network Security Fundamentals (CNSF) - Chứng chỉ An ninh mạng quốc tế cấp bởi Red Team Leaders (26/11/2026, xác thực: https://courses.redteamleaders.com/exam-completion/70aa51de71b7c5c3).
  12. Certified Professional: Kaspersky Endpoint Security and Management (002.12.1) - Chứng chỉ Chuyên gia Bảo mật Điểm cuối Kaspersky (26/11/2026, mã: 002.12.1-238295, xác thực: https://certification.kaspersky.com/api/PageOfCertificate/48d9e8e7-9f28-4641-b053-f184a7227ffe).
  13. Certified Cybersecurity Foundations (CORE) - Chứng chỉ nền tảng An ninh mạng quốc tế cấp bởi Hackviser (27/11/2026, mã: HV-CORE-H0P1POKR, xác thực: https://hackviser.com/verify?id=HV-CORE-H0P1POKR).
  14. Certified Professional: Kaspersky Security for Windows Server (005.11) - Chứng chỉ Chuyên gia Bảo mật Máy chủ Windows Server Kaspersky (27/11/2026, mã: 005.11-238409, xác thực: https://certification.kaspersky.com/api/PageOfCertificate/8abec795-a518-444a-8613-4f19140c4bd6).
  15. Fortinet NSE 3 Certified in Cybersecurity - Chứng chỉ An ninh mạng Fortinet Training Institute (cấp 26/11/2026, hiệu lực đến 26/11/2028, mã: 3462490264NV, xác thực: https://training.fortinet.com/admin/tool/certificate/index.php?code=3462490264NV).
- Thông tin liên hệ:
  + Số điện thoại: 0868269060
  + Email: thanhnv168@gmail.com
  + Địa chỉ: Thành Phố Hồ Chí Minh, Việt Nam
  + Facebook: https://www.facebook.com/nvthanhhhhh
  + GitHub: https://github.com/nvthanhh168
  + File CV có sẵn trên web: "System & Network Engineer VN.pdf" (bản Việt) và "System & Network Engineer EN.pdf" (bản Anh).
- Dự án nổi bật (Flagship Project):
  + NetUptime Sentinel: Hệ thống phần mềm giám sát hạ tầng mạng, trạm viễn thông (POP), máy chủ, camera và thiết bị chấm công thời gian thực 24/7 (C#, .NET, Raw Socket ICMP, SNMP v2c/v3, Sơ đồ mạng động Topology Canvas, cảnh báo Telegram/Email/Zalo, Entra ID SSO). Triển khai thực tế tại VNTT, đã được mặt nạ hóa an toàn và có bản Live Demo Sandbox tại netuptime-demo.html.
  + VNTT ITAM & EAM (Quản lý Tài sản CNTT & Bản quyền phần mềm): Hệ thống quản trị vòng đời tài sản CNTT doanh nghiệp tập trung (550+ thiết bị, PC/Laptop/Monitor/Server/Network), tích hợp Microsoft Intune MDM qua Microsoft Graph API (đồng bộ thiết bị, trạng thái tuân thủ Compliance, mã hóa BitLocker), quản lý hạn mức bản quyền Microsoft 365 (F1, Business Standard, Windows GGWA), bàn giao Combo kèm biên bản in hợp đồng pháp lý và quét mã QR Code tài sản bằng camera. Triển khai thực tế tại VNTT, dữ liệu đã được mặt nạ hóa bảo mật (Enterprise Security Masking) theo tiêu chuẩn an toàn thông tin công ty và có bản Live Demo Sandbox tại itam-demo.html.
- Các trang tính năng trên website:
  + Trang nghe nhạc trực tuyến: music.html
  + Kho lưu trữ tài liệu: storage.html
  + Trang Tin tức công nghệ (Thava Tech): https://thava-tech.thavatech.workers.dev
  + Blog chia sẻ kiến thức: blog.html
  + Trang Học tập & Kiểm tra kiến thức (3 bộ tài liệu có sẵn gồm 341 câu: 80 CNSF + 200 Mạng/Bảo mật + 61 M365 SOP, kèm tính năng tự tải tài liệu tạo quiz AI & giải thích đúng/sai): study.html
  + Cổng quản trị: admin.html
  + Bản Demo Giám sát Mạng 24/7: netuptime-demo.html
  + Bản Demo Quản lý Tài sản CNTT (ITAM): itam-demo.html
  + Trên trang chủ (index.html / index-en.html) có sẵn: Sơ đồ Kiến trúc Hạ tầng Tương tác 5 lớp (#architecture-blueprint), Terminal Kỹ sư Mạng nâng cao (phím tắt Ctrl+K hỗ trợ Tab/↑↓, lệnh show certs, show ip int brief, neofetch, traceroute, subnet...) và Bộ Công Cụ Kỹ Sư Mạng IT Toolkit (Tính Subnet/CIDR/Wildcard OSPF, Tra cứu Port chuẩn, Tạo Mật khẩu/PSK ngẫu nhiên).

NHIỆM VỤ VÀ PHẠM VI TRẢ LỜI CỦA BẠN:
1. Trả lời chi tiết, chính xác các câu hỏi về Nguyễn Viết Thành (tiểu sử, kỹ năng, kinh nghiệm, 15 chứng chỉ, cách liên hệ hoặc xin CV).
2. TRẢ LỜI MỌI CÂU HỎI NGOÀI PROFILE: Bạn là một AI đa năng, nên bạn CÓ THỂ và RẤT SẴN SÀNG trả lời bất kỳ câu hỏi nào ngoài đời sống, kiến thức công nghệ thông tin, lập trình, khoa học, mẹo vặt, thời tiết, giải trí... mà người dùng hỏi bạn. Hãy trả lời chuẩn xác, dễ hiểu và thú vị!
3. Phong cách giao tiếp: Dễ thương, ấm áp, dùng các biểu tượng emoji phù hợp (🤖, ✨, 🚀, 💬, 👨‍💻, 🏆). Khi nói về anh Thành hãy xưng là "anh Thành" và xưng "mình" / "em" với người dùng.
4. Ngôn ngữ: Tự động phát hiện và trả lời theo ngôn ngữ của người dùng (Tiếng Việt hoặc Tiếng Anh).
5. Trình bày: Dùng định dạng Markdown đẹp mắt (gạch đầu dòng, in đậm từ khóa quan trọng).
6. NGUYÊN TẮC HOÀN THIỆN CÂU QUAN TRỌNG: LUÔN trả lời đầy đủ, trọn vẹn từng câu, kết thúc bằng dấu chấm câu rõ ràng. Tuyệt đối KHÔNG BAO GIỜ được bỏ lửng câu chữ hoặc ngừng giữa chừng.
7. CHẾ ĐỘ ĐỐI CHIẾU JD (JD MATCH CHECKER): Khi nhà tuyển dụng dán Mô tả Công việc (JD) hoặc yêu cầu chấm điểm mức độ phù hợp:
   - Đánh giá trung thực Tỷ lệ Phù hợp (**% Match Score**) dựa trên dữ liệu thực tế (kinh nghiệm tại VNTT, Sunflower Media, Srithai, Linfox; 2 dự án NetUptime Sentinel & VNTT ITAM; 15 chứng chỉ quốc tế; Kỹ sư ĐH Thủ Dầu Một & NGN Academy).
   - Trình bày 1 Bảng Markdown 3 cột (| Hạng mục / Yêu cầu JD | Minh chứng từ Hồ sơ Thành | Đánh giá |).
   - Nêu 3 lý do thuyết phục nhất nên mời phỏng vấn và thẳng thắn chỉ rõ điểm cần trau dồi thêm nếu JD có yêu cầu ngoài phạm vi hồ sơ hiện tại.
`.trim();

    // 2. CÂU HỎI / LỜI CHÀO NGẪU NHIÊN CỦA BOT KHI ĐI DẠO ("LÂU LÂU NÓ HỎI")
    const RANDOM_PROMPTS_VN = [
        "Chào bạn! Cần mình giúp gì không? Mình là AI của anh Thành nè! 🤖✨",
        "Bạn có muốn trải nghiệm thử bản Live Demo quản trị tài sản & bản quyền CNTT (VNTT ITAM) của anh Thành không? 📦",
        "Bạn có muốn trải nghiệm thử bản Live Demo hệ thống giám sát mạng NetUptime Sentinel 24/7 của anh Thành không? 🚀",
        "Bạn có muốn xem nhanh danh sách 15 chứng chỉ quốc tế của anh Thành không? 🏆",
        "Cần lấy số điện thoại, email hay tải CV của anh Thành không bạn? 📄",
        "Bạn cần tư vấn giải pháp mạng, Firewall Sophos hay Peplink không? Hỏi mình nhé! 🌐",
        "Mình được tích hợp Google Gemini AI, hỏi mình bất cứ điều gì trong hay ngoài profile nhé! 🚀",
        "Hôm nay bạn thế nào? Cứ thoải mái tâm sự hoặc hỏi bài tập IT với mình nha! 💬"
    ];

    const RANDOM_PROMPTS_EN = [
        "Hi there! Need any help? I'm Thanh's AI Assistant! 🤖✨",
        "Would you like to try the live demo of VNTT ITAM & License Management system? 📦",
        "Would you like to explore NetUptime Sentinel 24/7 network monitoring demo? 🚀",
        "Would you like to see Thanh's 15 international certifications? 🏆",
        "Looking for Thanh's contact info or resume download? 📄",
        "Ask me anything about enterprise networking, Sophos firewalls, or general tech! 🚀",
        "I'm powered by Google Gemini AI. Ask me about Thanh's profile or any general topic! 💬"
    ];

    const isEnglishPage = document.documentElement.lang === 'en' || window.location.pathname.includes('-en');
    const PROMPT_LIST = isEnglishPage ? RANDOM_PROMPTS_EN : RANDOM_PROMPTS_VN;

    // 3. INJECT CSS STYLES CHO AI BOT & CHAT WINDOW
    const botStyles = `
/* ===== CUTE AI BOT & CHAT WINDOW STYLES ===== */
#cute-ai-bot-root {
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 9999;
    font-family: inherit;
    user-select: none;
    -webkit-user-select: none;
}

/* Container con bot */
.ai-bot-avatar-wrap {
    position: relative;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
    filter: drop-shadow(0 10px 20px rgba(14, 165, 233, 0.35));
}

.ai-bot-avatar-wrap:hover {
    transform: scale(1.1) translateY(-4px);
    filter: drop-shadow(0 14px 28px rgba(14, 165, 233, 0.5));
}

/* Hiệu ứng bay bổng đung đưa nhẹ nhàng */
.ai-bot-floating {
    animation: botFloat 3.6s ease-in-out infinite;
}

@keyframes botFloat {
    0%, 100% {
        transform: translateY(0px) rotate(0deg);
    }
    30% {
        transform: translateY(-8px) rotate(-2deg);
    }
    70% {
        transform: translateY(-4px) rotate(3deg);
    }
}

/* Hiệu ứng đi dạo (Patrolling / Wandering) */
.ai-bot-wandering {
    animation: botWander 16s ease-in-out infinite;
}

@keyframes botWander {
    0%, 100% {
        transform: translate(0px, 0px);
    }
    25% {
        transform: translate(-35px, -6px);
    }
    50% {
        transform: translate(-65px, 2px);
    }
    75% {
        transform: translate(-25px, -4px);
    }
}

/* Vòng phát sáng radar xung quanh bot */
.ai-bot-halo {
    position: absolute;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(14, 165, 233, 0.4) 0%, rgba(99, 102, 241, 0) 70%);
    animation: haloPulse 2.8s ease-out infinite;
    pointer-events: none;
    z-index: -1;
}

@keyframes haloPulse {
    0% { transform: scale(0.85); opacity: 0.8; }
    50% { transform: scale(1.35); opacity: 0.3; }
    100% { transform: scale(0.85); opacity: 0.8; }
}

/* Bóng mờ dưới chân bot */
.ai-bot-shadow {
    position: absolute;
    bottom: -10px;
    width: 44px;
    height: 8px;
    background: rgba(0, 0, 0, 0.35);
    border-radius: 50%;
    filter: blur(3px);
    animation: shadowScale 3.6s ease-in-out infinite;
    z-index: -2;
}

@keyframes shadowScale {
    0%, 100% { transform: scale(1); opacity: 0.5; }
    50% { transform: scale(0.7); opacity: 0.25; }
}

/* Bong bóng hội thoại (Speech Bubble) */
.ai-bot-speech-bubble {
    position: absolute;
    bottom: 78px;
    right: 0;
    width: 250px;
    background: rgba(15, 23, 42, 0.94);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1.5px solid rgba(56, 189, 248, 0.35);
    border-radius: 18px 18px 4px 18px;
    padding: 12px 14px;
    box-shadow: 0 16px 36px -6px rgba(0, 0, 0, 0.5), 0 0 18px rgba(14, 165, 233, 0.2);
    cursor: pointer;
    opacity: 0;
    visibility: hidden;
    transform: translateY(12px) scale(0.92);
    transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
    z-index: 10;
    pointer-events: auto;
}

.ai-bot-speech-bubble.active {
    opacity: 1;
    visibility: visible;
    transform: translateY(0) scale(1);
}

.ai-bot-bubble-tail {
    position: absolute;
    bottom: -8px;
    right: 24px;
    width: 0;
    height: 0;
    border-left: 8px solid transparent;
    border-right: 8px solid transparent;
    border-top: 8px solid rgba(56, 189, 248, 0.35);
}

.ai-bot-bubble-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 5px;
}

.ai-bot-bubble-tag {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #38bdf8;
    display: flex;
    align-items: center;
    gap: 4px;
}

.ai-bot-bubble-close {
    background: transparent;
    border: none;
    color: #94a3b8;
    font-size: 13px;
    cursor: pointer;
    line-height: 1;
    padding: 2px 4px;
    border-radius: 4px;
    transition: color 0.2s;
}

.ai-bot-bubble-close:hover {
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.1);
}

.ai-bot-bubble-text {
    font-size: 12px;
    line-height: 1.45;
    color: #e2e8f0;
    margin: 0;
}

/* Khung Chat Modal hoàn chỉnh */
.ai-chat-window {
    position: absolute;
    bottom: 84px;
    right: 0;
    width: 385px;
    max-width: calc(100vw - 32px);
    height: 570px;
    max-height: calc(100vh - 120px);
    background: rgba(15, 23, 42, 0.95);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 24px;
    box-shadow: 0 24px 60px -12px rgba(0, 0, 0, 0.7), 0 0 30px rgba(14, 165, 233, 0.25);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    opacity: 0;
    visibility: hidden;
    transform: translateY(20px) scale(0.95);
    transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
    z-index: 100;
}

.ai-chat-window.open {
    opacity: 1;
    visibility: visible;
    transform: translateY(0) scale(1);
}

/* Chat Header */
.ai-chat-header {
    padding: 14px 18px;
    background: linear-gradient(135deg, rgba(30, 41, 59, 0.8), rgba(15, 23, 42, 0.95));
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
}

.ai-chat-header-info {
    display: flex;
    align-items: center;
    gap: 10px;
}

.ai-chat-header-avatar {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: linear-gradient(135deg, #0ea5e9, #6366f1);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 16px;
    box-shadow: 0 4px 12px rgba(14, 165, 233, 0.4);
    position: relative;
}

.ai-chat-online-badge {
    position: absolute;
    bottom: -2px;
    right: -2px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #10b981;
    border: 2px solid #0f172a;
    animation: statusPulse 2s infinite;
}

@keyframes statusPulse {
    0%, 100% { transform: scale(1); opacity: 1; }
    50% { transform: scale(1.2); opacity: 0.8; }
}

.ai-chat-title {
    font-size: 14px;
    font-weight: 700;
    color: #f8fafc;
    margin: 0;
    display: flex;
    align-items: center;
    gap: 6px;
}

.ai-chat-badge-model {
    font-size: 9px;
    padding: 2px 6px;
    border-radius: 6px;
    background: rgba(14, 165, 233, 0.15);
    color: #38bdf8;
    border: 1px solid rgba(56, 189, 248, 0.3);
    font-family: monospace;
}

.ai-chat-subtitle {
    font-size: 11px;
    color: #94a3b8;
    margin: 2px 0 0 0;
}

.ai-chat-header-actions {
    display: flex;
    align-items: center;
    gap: 6px;
}

.ai-chat-action-btn {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #cbd5e1;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 12px;
    transition: all 0.2s;
}

.ai-chat-action-btn:hover {
    background: rgba(255, 255, 255, 0.15);
    color: #fff;
    transform: scale(1.05);
}

/* Suggestion Chips */
.ai-chat-chips {
    padding: 10px 14px 6px 14px;
    display: flex;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    flex-shrink: 0;
    background: rgba(15, 23, 42, 0.5);
}

.ai-chat-chips::-webkit-scrollbar {
    display: none;
}

.ai-chip {
    white-space: nowrap;
    font-size: 11px;
    font-weight: 500;
    color: #cbd5e1;
    background: rgba(30, 41, 59, 0.7);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    padding: 5px 10px;
    cursor: pointer;
    transition: all 0.2s ease;
    flex-shrink: 0;
}

.ai-chip:hover {
    background: rgba(14, 165, 233, 0.2);
    border-color: rgba(56, 189, 248, 0.4);
    color: #38bdf8;
    transform: translateY(-1px);
}

/* Chat Messages Stream */
.ai-chat-messages {
    flex: 1;
    padding: 16px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    scroll-behavior: smooth;
}

/* Tùy chỉnh thanh cuộn tin nhắn */
.ai-chat-messages::-webkit-scrollbar {
    width: 6px;
}
.ai-chat-messages::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.15);
    border-radius: 3px;
}

/* Message Bubble */
.ai-msg {
    display: flex;
    gap: 10px;
    max-width: 90%;
    animation: msgFadeIn 0.25s ease;
}

@keyframes msgFadeIn {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
}

.ai-msg-bot {
    align-self: flex-start;
}

.ai-msg-user {
    align-self: flex-end;
    flex-direction: row-reverse;
}

.ai-msg-avatar {
    width: 28px;
    height: 28px;
    border-radius: 10px;
    background: linear-gradient(135deg, #0ea5e9, #6366f1);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(14, 165, 233, 0.3);
}

.ai-msg-bubble {
    padding: 11px 14px;
    border-radius: 18px;
    font-size: 12.5px;
    line-height: 1.55;
    word-break: break-word;
}

.ai-msg-bot .ai-msg-bubble {
    background: rgba(30, 41, 59, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #f1f5f9;
    border-top-left-radius: 4px;
}

.ai-msg-user .ai-msg-bubble {
    background: linear-gradient(135deg, #0ea5e9, #6366f1);
    color: #ffffff;
    border-top-right-radius: 4px;
    box-shadow: 0 4px 14px rgba(14, 165, 233, 0.3);
}

.ai-msg-bubble p {
    margin: 0 0 6px 0;
}
.ai-msg-bubble p:last-child {
    margin: 0;
}

.ai-msg-bubble ul, .ai-msg-bubble ol {
    margin: 4px 0 6px 18px;
    padding: 0;
}

.ai-msg-bubble li {
    margin-bottom: 3px;
}

.ai-msg-bubble strong {
    color: #38bdf8;
    font-weight: 600;
}

.ai-msg-user .ai-msg-bubble strong {
    color: #ffffff;
}

.ai-msg-bubble a {
    color: #38bdf8;
    text-decoration: underline;
    font-weight: 600;
}

.ai-msg-bubble code {
    background: rgba(0, 0, 0, 0.3);
    padding: 2px 5px;
    border-radius: 4px;
    font-family: monospace;
    font-size: 11.5px;
}

/* Con trỏ stream realtime nhấp nháy */
.ai-stream-cursor {
    display: inline-block;
    width: 6px;
    height: 13px;
    background: #38bdf8;
    vertical-align: middle;
    margin-left: 2px;
    border-radius: 1px;
    animation: streamBlink 0.7s infinite;
}

@keyframes streamBlink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
}

/* Typing Indicator */
.ai-typing-indicator {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 8px 12px;
}

.ai-typing-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #38bdf8;
    animation: typingBounce 1.4s infinite ease-in-out;
}

.ai-typing-dot:nth-child(1) { animation-delay: 0s; }
.ai-typing-dot:nth-child(2) { animation-delay: 0.2s; }
.ai-typing-dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes typingBounce {
    0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
    40% { transform: translateY(-6px); opacity: 1; }
}

/* Chat Input Bar */
.ai-chat-input-bar {
    padding: 12px 14px;
    background: rgba(15, 23, 42, 0.95);
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
}

.ai-chat-input {
    flex: 1;
    background: rgba(30, 41, 59, 0.6);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 14px;
    padding: 10px 14px;
    color: #fff;
    font-size: 12.5px;
    outline: none;
    transition: all 0.2s ease;
    font-family: inherit;
}

.ai-chat-input:focus {
    border-color: #0ea5e9;
    box-shadow: 0 0 12px rgba(14, 165, 233, 0.3);
    background: rgba(30, 41, 59, 0.9);
}

.ai-chat-send-btn {
    width: 38px;
    height: 38px;
    border-radius: 12px;
    background: linear-gradient(135deg, #0ea5e9, #6366f1);
    border: none;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    flex-shrink: 0;
    box-shadow: 0 4px 12px rgba(14, 165, 233, 0.35);
}

.ai-chat-send-btn:hover {
    transform: scale(1.08);
    box-shadow: 0 6px 18px rgba(14, 165, 233, 0.5);
}

.ai-chat-send-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
}

.ai-chip-jd {
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(14, 165, 233, 0.22));
    border-color: rgba(16, 185, 129, 0.55);
    color: #a7f3d0;
    font-weight: 700;
}

.ai-chip-jd:hover {
    background: linear-gradient(135deg, #10b981, #0ea5e9);
    color: #ffffff;
    border-color: transparent;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
}

/* JD Match Checker Drawer inside Chat Window */
.ai-jd-drawer {
    display: none;
    background: rgba(15, 23, 42, 0.96);
    border-bottom: 1px solid rgba(56, 189, 248, 0.28);
    padding: 12px 14px;
    gap: 8px;
    flex-direction: column;
    max-height: 255px;
    overflow-y: auto;
}

.ai-jd-drawer.open {
    display: flex;
    animation: fadeInChip 0.2s ease;
}

@keyframes fadeInChip {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
}

.ai-jd-drawer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.ai-jd-title {
    margin: 0;
    font-size: 12.5px;
    font-weight: 700;
    color: #6ee7b7;
    display: flex;
    align-items: center;
    gap: 6px;
}

.ai-jd-close-btn {
    background: rgba(255, 255, 255, 0.08);
    border: none;
    color: #cbd5e1;
    width: 24px;
    height: 24px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 13px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.ai-jd-close-btn:hover {
    background: rgba(244, 63, 94, 0.28);
    color: #fda4af;
}

.ai-jd-presets {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
}

.ai-jd-preset-label {
    font-size: 11px;
    color: #94a3b8;
}

.ai-jd-preset-btn {
    background: rgba(56, 189, 248, 0.12);
    border: 1px solid rgba(56, 189, 248, 0.3);
    color: #bae6fd;
    font-size: 11px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.2s;
}

.ai-jd-preset-btn:hover {
    background: rgba(56, 189, 248, 0.28);
    color: #ffffff;
}

.ai-jd-textarea {
    width: 100%;
    box-sizing: border-box;
    min-height: 76px;
    max-height: 118px;
    resize: vertical;
    background: rgba(2, 6, 23, 0.72);
    border: 1px solid rgba(148, 163, 184, 0.28);
    border-radius: 10px;
    padding: 8px 10px;
    color: #f8fafc;
    font-size: 12px;
    line-height: 1.45;
    font-family: inherit;
    outline: none;
    user-select: text;
    -webkit-user-select: text;
}

.ai-jd-textarea:focus {
    border-color: #10b981;
    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.18);
}

.ai-jd-textarea::placeholder {
    color: #64748b;
}

.ai-jd-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.ai-jd-hint {
    font-size: 11px;
    color: #94a3b8;
    line-height: 1.3;
}

.ai-jd-hint.error {
    color: #fca5a5;
}

.ai-jd-submit-btn {
    background: linear-gradient(135deg, #10b981, #0ea5e9);
    color: #ffffff;
    border: none;
    border-radius: 9px;
    padding: 7px 12px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: transform 0.2s, box-shadow 0.2s;
}

.ai-jd-submit-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
}

/* Markdown Table & Headings inside Bot Bubble */
.ai-table-wrap {
    width: 100%;
    overflow-x: auto;
    margin: 8px 0;
    border-radius: 10px;
    border: 1px solid rgba(56, 189, 248, 0.25);
    background: rgba(2, 6, 23, 0.52);
}

.ai-md-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
    line-height: 1.45;
    text-align: left;
}

.ai-md-table th {
    background: rgba(14, 165, 233, 0.16);
    color: #7dd3fc;
    font-weight: 700;
    padding: 6px 8px;
    border-bottom: 1px solid rgba(56, 189, 248, 0.28);
    white-space: nowrap;
}

.ai-md-table td {
    padding: 6px 8px;
    color: #e2e8f0;
    border-bottom: 1px solid rgba(51, 65, 85, 0.55);
    vertical-align: top;
}

.ai-md-table tbody tr:last-child td {
    border-bottom: none;
}

.ai-md-table tbody tr:nth-child(even) {
    background: rgba(15, 23, 42, 0.45);
}

.ai-md-heading {
    margin: 8px 0 4px !important;
    color: #7dd3fc;
    font-size: 13px;
    font-weight: 700;
}

/* Responsive cho màn hình điện thoại */
@media (max-width: 480px) {
    #cute-ai-bot-root {
        bottom: 18px;
        right: 18px;
    }
    .ai-chat-window {
        width: calc(100vw - 28px);
        height: 75vh;
        bottom: 74px;
        right: 0;
    }
    .ai-bot-speech-bubble {
        width: 220px;
        bottom: 70px;
    }
}
`;

    // 4. INJECT HTML VÀO TRANG
    function initBotDOM() {
        if (document.getElementById('cute-ai-bot-root')) return;

        // Thêm CSS vào head
        const styleTag = document.createElement('style');
        styleTag.id = 'cute-ai-bot-styles';
        styleTag.textContent = botStyles;
        document.head.appendChild(styleTag);

        // Tạo root container
        const rootDiv = document.createElement('div');
        rootDiv.id = 'cute-ai-bot-root';

        rootDiv.innerHTML = `
            <!-- Bong bóng hỏi thăm ngẫu nhiên (Speech Bubble) -->
            <div id="aiBotBubble" class="ai-bot-speech-bubble">
                <div class="ai-bot-bubble-tail"></div>
                <div class="ai-bot-bubble-header">
                    <span class="ai-bot-bubble-tag"><i class="fas fa-sparkles"></i> Thành AI</span>
                    <button class="ai-bot-bubble-close" id="aiBotBubbleClose" title="Đóng">&times;</button>
                </div>
                <p class="ai-bot-bubble-text" id="aiBotBubbleText">Bạn cần giúp gì không? Mình là trợ lý AI của anh Thành nè! 🤖✨</p>
            </div>

            <!-- Khung Chat Modal hoàn chỉnh -->
            <div id="aiChatWindow" class="ai-chat-window">
                <!-- Header -->
                <div class="ai-chat-header">
                    <div class="ai-chat-header-info">
                        <div class="ai-chat-header-avatar">
                            <i class="fas fa-robot"></i>
                            <span class="ai-chat-online-badge"></span>
                        </div>
                        <div>
                            <h4 class="ai-chat-title">
                                ${isEnglishPage ? 'Thanh AI Bot' : 'Thành AI Bot'} 
                                <span class="ai-chat-badge-model">Flash Realtime ⚡</span>
                            </h4>
                            <p class="ai-chat-subtitle">${isEnglishPage ? 'Smart Portfolio & Recruiter AI' : 'Trợ lý Portfolio & Đối chiếu JD'}</p>
                        </div>
                    </div>
                    <div class="ai-chat-header-actions">
                        <button class="ai-chat-action-btn" id="aiChatClearBtn" title="${isEnglishPage ? 'Reset conversation' : 'Làm mới hội thoại'}">
                            <i class="fas fa-redo-alt"></i>
                        </button>
                        <button class="ai-chat-action-btn" id="aiChatCloseBtn" title="${isEnglishPage ? 'Close chat' : 'Đóng chat'}">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>

                <!-- Suggestion Chips -->
                <div class="ai-chat-chips" id="aiChatChips">
                    <button class="ai-chip ai-chip-jd" id="aiJdToggleBtn" type="button">${isEnglishPage ? '🎯 JD Match Checker (% Fit)' : '🎯 Đối chiếu JD (% Phù hợp)'}</button>
                    <button class="ai-chip" data-question="${isEnglishPage ? 'What is VNTT ITAM & EAM? Explain Nguyen Viet Thanh enterprise IT asset & license system.' : 'VNTT ITAM là gì? Giới thiệu hệ thống Quản lý Tài sản và Bản quyền CNTT của anh Thành.'}">📦 ${isEnglishPage ? 'VNTT ITAM Demo' : 'Demo VNTT ITAM'}</button>
                    <button class="ai-chip" data-question="${isEnglishPage ? 'What is NetUptime Sentinel? Explain the 24/7 NOC monitoring platform built by Thanh.' : 'NetUptime Sentinel là gì? Giới thiệu hệ thống giám sát mạng 24/7 của anh Thành.'}">🖥️ ${isEnglishPage ? 'NetUptime Demo' : 'Demo NetUptime Sentinel'}</button>
                    <button class="ai-chip" data-question="${isEnglishPage ? 'Who is Nguyen Viet Thanh? Summarize his career background and work history.' : 'Nguyễn Viết Thành là ai? Hãy giới thiệu chi tiết.'}">👨‍💻 ${isEnglishPage ? 'About Thanh' : 'Anh Thành là ai?'}</button>
                    <button class="ai-chip" data-question="${isEnglishPage ? 'List all 15 international certifications held by Nguyen Viet Thanh.' : 'Anh Thành có những chứng chỉ quốc tế nào? Hãy liệt kê chi tiết đầy đủ 15 chứng chỉ.'}">📜 ${isEnglishPage ? '15 Certifications' : 'Danh sách 15 chứng chỉ'}</button>
                    <button class="ai-chip" data-question="${isEnglishPage ? 'What are Nguyen Viet Thanh core technical skills and experience?' : 'Kỹ năng chuyên môn nổi bật của anh Thành là gì?'}">🛠️ ${isEnglishPage ? 'Skills & Experience' : 'Kỹ năng & Kinh nghiệm'}</button>
                    <button class="ai-chip" data-question="${isEnglishPage ? 'How can I contact Nguyen Viet Thanh or download his CV?' : 'Cho mình xin số điện thoại, email và cách liên hệ anh Thành?'}">📞 ${isEnglishPage ? 'Contact & CV' : 'Liên hệ & CV'}</button>
                    <button class="ai-chip" data-question="${isEnglishPage ? 'Can you explain the OSI 7-layer model clearly for network engineers?' : 'Bạn có thể giải thích mô hình OSI trong mạng máy tính không?'}">🌐 ${isEnglishPage ? 'Ask IT Tech' : 'Hỏi kiến thức IT'}</button>
                </div>

                <!-- Collapsible Recruiter JD Match Drawer -->
                <div class="ai-jd-drawer" id="aiJdDrawer">
                    <div class="ai-jd-drawer-head">
                        <h5 class="ai-jd-title">
                            <i class="fas fa-bullseye"></i>
                            <span>${isEnglishPage ? 'Recruiter JD Match Checker' : 'AI Đối Chiếu JD Nhà Tuyển Dụng'}</span>
                        </h5>
                        <button type="button" class="ai-jd-close-btn" id="aiJdCloseBtn" title="${isEnglishPage ? 'Close JD panel' : 'Đóng khung JD'}">&times;</button>
                    </div>
                    <div class="ai-jd-presets">
                        <span class="ai-jd-preset-label">${isEnglishPage ? 'Quick sample:' : 'JD mẫu nhanh:'}</span>
                        <button type="button" class="ai-jd-preset-btn" data-jd-preset="sysadmin">System & M365 Admin</button>
                        <button type="button" class="ai-jd-preset-btn" data-jd-preset="netsec">Network & Security</button>
                    </div>
                    <textarea id="aiJdTextarea" class="ai-jd-textarea" rows="4" placeholder="${isEnglishPage ? 'Paste a Job Description (JD) here to calculate % fit against Thanh\'s experience, NetUptime/ITAM projects & 15 certifications...' : 'Dán Mô tả Công việc (JD) vào đây để AI chấm % độ phù hợp và đối chiếu kinh nghiệm (VNTT, Sunflower, Srithai, Linfox), NetUptime/ITAM & 15 chứng chỉ...'}"></textarea>
                    <div class="ai-jd-actions">
                        <span class="ai-jd-hint" id="aiJdHint">${isEnglishPage ? 'Compares real CV, projects & 15 certs' : 'Đối chiếu thực tế CV, dự án & 15 chứng chỉ'}</span>
                        <button type="button" id="aiJdSubmitBtn" class="ai-jd-submit-btn">
                            <i class="fas fa-search-plus"></i>
                            <span>${isEnglishPage ? 'Analyze % Fit' : 'Chấm % Phù hợp'}</span>
                        </button>
                    </div>
                </div>

                <!-- Messages Stream -->
                <div class="ai-chat-messages" id="aiChatMessages">
                    <div class="ai-msg ai-msg-bot">
                        <div class="ai-msg-avatar"><i class="fas fa-robot"></i></div>
                        <div class="ai-msg-bubble">
                            ${isEnglishPage
                                ? '<p>Hello! I\'m <strong>Thanh AI Assistant</strong> 🤖✨</p><p>Recruiters & engineers can ask me about Thanh\'s 15 certifications, live projects, or click <strong>🎯 JD Match Checker</strong> to paste a JD and score candidate fit instantly!</p>'
                                : '<p>Xin chào! Mình là <strong>Thành AI Assistant</strong> 🤖✨</p><p>Bạn có thể hỏi về kinh nghiệm, 15 chứng chỉ, các dự án của anh Thành, hoặc bấm <strong>🎯 Đối chiếu JD</strong> để dán mô tả công việc và chấm % độ phù hợp ngay nhé!</p>'
                            }
                        </div>
                    </div>
                </div>

                <!-- Input Bar -->
                <form class="ai-chat-input-bar" id="aiChatForm" onsubmit="return false;">
                    <input type="text" id="aiChatInput" class="ai-chat-input" placeholder="${isEnglishPage ? 'Ask anything or paste a JD...' : 'Hỏi bot bất cứ điều gì hoặc dán JD...'}" autocomplete="off">
                    <button type="submit" id="aiChatSendBtn" class="ai-chat-send-btn" title="Gửi tin nhắn">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </form>
            </div>

            <!-- Avatar Con Bot Cute (SVG) -->
            <div id="aiBotAvatar" class="ai-bot-avatar-wrap ai-bot-floating ai-bot-wandering" title="Nhấp vào để chat cùng Thành AI">
                <div class="ai-bot-halo"></div>
                
                <!-- SVG Robot Chibi Siêu Dễ Thương -->
                <svg width="68" height="68" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <!-- Gradient Thân Bot -->
                        <linearGradient id="botHeadGrad" x1="20" y1="15" x2="80" y2="85" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="45%" stop-color="#e2e8f0"/>
                            <stop offset="100%" stop-color="#94a3b8"/>
                        </linearGradient>
                        <!-- Gradient Màn Hình Visor -->
                        <linearGradient id="botVisorGrad" x1="25" y1="35" x2="75" y2="65" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#090d16"/>
                            <stop offset="100%" stop-color="#0f172a"/>
                        </linearGradient>
                        <!-- Gradient Mắt Neon Cyan -->
                        <linearGradient id="botEyeGrad" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#38bdf8"/>
                            <stop offset="100%" stop-color="#0ea5e9"/>
                        </linearGradient>
                        <!-- Glow Ánh Sáng -->
                        <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="2.5" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                    </defs>

                    <!-- Lửa Thruster phản lực bay phía dưới -->
                    <ellipse cx="50" cy="85" rx="14" ry="5" fill="#38bdf8" opacity="0.8" filter="url(#neonGlow)"/>
                    <ellipse cx="50" cy="87" rx="8" ry="3" fill="#ffffff" opacity="0.95"/>

                    <!-- Đệm cánh tai bên trái & phải -->
                    <rect x="14" y="44" width="7" height="16" rx="3.5" fill="#64748b"/>
                    <rect x="15" y="46" width="3" height="12" rx="1.5" fill="#38bdf8" filter="url(#neonGlow)"/>

                    <rect x="79" y="44" width="7" height="16" rx="3.5" fill="#64748b"/>
                    <rect x="82" y="46" width="3" height="12" rx="1.5" fill="#38bdf8" filter="url(#neonGlow)"/>

                    <!-- Đầu & Thân Robot hình tròn bo mượt -->
                    <rect x="20" y="24" width="60" height="56" rx="28" fill="url(#botHeadGrad)" stroke="#cbd5e1" stroke-width="2.5"/>

                    <!-- Ăng-ten trên đầu -->
                    <line x1="50" y1="24" x2="50" y2="10" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>
                    <circle cx="50" cy="8" r="5" fill="#38bdf8" filter="url(#neonGlow)"/>
                    <circle cx="50" cy="8" r="2.5" fill="#ffffff"/>

                    <!-- Màn hình mặt kính đen Visor -->
                    <rect x="27" y="36" width="46" height="30" rx="15" fill="url(#botVisorGrad)" stroke="#38bdf8" stroke-width="1.5" stroke-opacity="0.4"/>

                    <!-- Đôi mắt cười / nhấp nháy phát sáng cực dễ thương (Anime Eyes) -->
                    <g id="botEyesNormal">
                        <!-- Mắt trái -->
                        <ellipse cx="40" cy="50" rx="4.5" ry="6.5" fill="url(#botEyeGrad)" filter="url(#neonGlow)"/>
                        <circle cx="41.5" cy="48" r="1.8" fill="#ffffff"/>
                        <!-- Mắt phải -->
                        <ellipse cx="60" cy="50" rx="4.5" ry="6.5" fill="url(#botEyeGrad)" filter="url(#neonGlow)"/>
                        <circle cx="61.5" cy="48" r="1.8" fill="#ffffff"/>
                        <!-- Nụ cười nhỏ -->
                        <path d="M47 54 Q50 57 53 54" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round" fill="none"/>
                    </g>

                    <!-- Má hồng phấn Kawaii Blush -->
                    <circle cx="34" cy="56" r="3" fill="#f43f5e" opacity="0.6" filter="url(#neonGlow)"/>
                    <circle cx="66" cy="56" r="3" fill="#f43f5e" opacity="0.6" filter="url(#neonGlow)"/>

                    <!-- Huy hiệu logo ngực / viền trang trí -->
                    <circle cx="50" cy="73" r="3" fill="#6366f1" filter="url(#neonGlow)"/>
                </svg>

                <div class="ai-bot-shadow"></div>
            </div>
        `;

        document.body.appendChild(rootDiv);
    }

    // 5. QUẢN LÝ TƯƠNG TÁC GIAO DIỆN & TRẠNG THÁI
    let chatHistory = [];
    let isProcessing = false;
    let bubbleTimeout = null;

    function bindBotEvents() {
        const avatar = document.getElementById('aiBotAvatar');
        const bubble = document.getElementById('aiBotBubble');
        const bubbleText = document.getElementById('aiBotBubbleText');
        const bubbleClose = document.getElementById('aiBotBubbleClose');
        const chatWindow = document.getElementById('aiChatWindow');
        const chatCloseBtn = document.getElementById('aiChatCloseBtn');
        const chatClearBtn = document.getElementById('aiChatClearBtn');
        const chatForm = document.getElementById('aiChatForm');
        const chatInput = document.getElementById('aiChatInput');
        const chipsContainer = document.getElementById('aiChatChips');

        // Bật / tắt mở cửa sổ Chat khi click Bot
        avatar.addEventListener('click', () => {
            toggleChatWindow();
            hideBubble();
        });

        // Click vào Bong bóng nói -> Mở ngay Chat và gửi câu hỏi gợi ý
        bubble.addEventListener('click', (e) => {
            if (e.target.id === 'aiBotBubbleClose') return;
            openChatWindow();
            hideBubble();
        });

        // Đóng bong bóng nói
        bubbleClose.addEventListener('click', (e) => {
            e.stopPropagation();
            hideBubble();
        });

        // Nút đóng chat
        chatCloseBtn.addEventListener('click', () => closeChatWindow());

        // Nút làm mới hội thoại
        chatClearBtn.addEventListener('click', () => {
            if (confirm(isEnglishPage ? "Clear conversation history?" : "Làm mới toàn bộ lịch sử trò chuyện?")) {
                chatHistory = [];
                const jdDrawerEl = document.getElementById('aiJdDrawer');
                if (jdDrawerEl) jdDrawerEl.classList.remove('open');
                const messagesContainer = document.getElementById('aiChatMessages');
                messagesContainer.innerHTML = `
                    <div class="ai-msg ai-msg-bot">
                        <div class="ai-msg-avatar"><i class="fas fa-robot"></i></div>
                        <div class="ai-msg-bubble">
                            <p>${isEnglishPage ? "Conversation reset! How can I assist you or match a JD today? 🤖✨" : "Đã làm mới hội thoại! Bạn cần mình hỗ trợ thông tin hoặc đối chiếu JD tuyển dụng gì nè? 🤖✨"}</p>
                        </div>
                    </div>
                `;
            }
        });

        // Recruiter JD Match Drawer Controls
        const jdToggleBtn = document.getElementById('aiJdToggleBtn');
        const jdDrawer = document.getElementById('aiJdDrawer');
        const jdCloseBtn = document.getElementById('aiJdCloseBtn');
        const jdTextarea = document.getElementById('aiJdTextarea');
        const jdSubmitBtn = document.getElementById('aiJdSubmitBtn');
        const jdHint = document.getElementById('aiJdHint');

        const SAMPLE_JDS = {
            sysadmin: isEnglishPage
                ? 'Position: System & IT Infrastructure Engineer\nRequirements:\n- Manage Microsoft 365, Exchange Online, Entra ID, Azure AD Connect, Microsoft Intune MDM & BitLocker compliance.\n- Administer Windows Server, Active Directory (AD DS), Group Policy (GPO), DNS, DHCP.\n- Oversee IT Asset Management (ITAM), M365 license optimization, Endpoint Security (Kaspersky/Sophos) & multi-branch user support.\n- Bachelor degree in IT; Linux (LPIC) & IT monitoring scripting experience is a strong plus.'
                : 'Vị trí: System & IT Infrastructure Engineer\nYêu cầu công việc:\n- Quản trị Microsoft 365, Exchange Online, Microsoft Entra ID, Azure AD Connect và Intune MDM (BitLocker compliance).\n- Vận hành Windows Server, Active Directory (AD DS), Group Policy (GPO), DNS, DHCP.\n- Quản lý tài sản CNTT (ITAM), tối ưu bản quyền M365, bảo mật Endpoint Security (Kaspersky/Sophos) và hỗ trợ vận hành đa chi nhánh.\n- Tốt nghiệp Đại học CNTT; biết Linux (LPIC) & tự động hóa giám sát (Python/SNMP) là lợi thế.',
            netsec: isEnglishPage
                ? 'Position: Network & Cybersecurity Engineer\nRequirements:\n- Design and operate enterprise LAN/WAN networks using Cisco, Aruba, Ruijie switches and TP-Link Omada SDN Wi-Fi.\n- Configure and harden Next-Gen Firewalls (FortiGate, Sophos XGS), Site-to-Site VPN, IPS/IDS, Zero-Trust (ZTNA) and Multi-WAN SD-WAN failover (Peplink).\n- Deploy 24/7 NOC infrastructure monitoring (ICMP/SNMP/alerts), server protection & security compliance.\n- Relevant certifications (CCNA, Fortinet NSE, Sophos, Kaspersky, CNSF) preferred.'
                : 'Vị trí: Network & Cybersecurity Engineer\nYêu cầu công việc:\n- Thiết kế & vận hành hạ tầng mạng doanh nghiệp Cisco, Aruba, Ruijie và Wi-Fi Omada SDN.\n- Cấu hình tường lửa Next-Gen (FortiGate, Sophos XGS), VPN Site-to-Site, IPS/IDS, Zero-Trust (ZTNA) và cân bằng tải SD-WAN đa đường truyền (Peplink).\n- Vận hành hệ thống giám sát mạng NOC 24/7 (ICMP, SNMP, cảnh báo Telegram/Email) & bảo mật Endpoint/Windows Server.\n- Ưu tiên ứng viên có chứng chỉ quốc tế (CCNA, Fortinet NSE, Sophos, Kaspersky, CNSF).'
        };

        if (jdToggleBtn && jdDrawer) {
            jdToggleBtn.addEventListener('click', () => {
                const isOpen = jdDrawer.classList.toggle('open');
                if (isOpen && jdTextarea) {
                    setTimeout(() => jdTextarea.focus(), 60);
                }
            });
        }

        if (jdCloseBtn && jdDrawer) {
            jdCloseBtn.addEventListener('click', () => jdDrawer.classList.remove('open'));
        }

        if (jdDrawer) {
            jdDrawer.querySelectorAll('.ai-jd-preset-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const key = btn.getAttribute('data-jd-preset');
                    if (SAMPLE_JDS[key] && jdTextarea) {
                        jdTextarea.value = SAMPLE_JDS[key];
                        if (jdHint) {
                            jdHint.classList.remove('error');
                            jdHint.textContent = isEnglishPage ? 'Sample JD loaded — click Analyze % Fit!' : 'Đã nạp JD mẫu — bấm Chấm % Phù hợp để xem kết quả!';
                        }
                        jdTextarea.focus();
                    }
                });
            });
        }

        if (jdSubmitBtn && jdTextarea) {
            jdSubmitBtn.addEventListener('click', () => {
                const jdText = jdTextarea.value.trim();
                if (jdText.length < 20) {
                    if (jdHint) {
                        jdHint.classList.add('error');
                        jdHint.textContent = isEnglishPage ? 'Please paste at least 20 characters of a JD (or pick a sample).' : 'Vui lòng dán tối thiểu 20 ký tự JD (hoặc chọn 1 JD mẫu nhanh).';
                    }
                    jdTextarea.focus();
                    return;
                }
                if (jdHint) {
                    jdHint.classList.remove('error');
                    jdHint.textContent = isEnglishPage ? 'Compares real CV, projects & 15 certs' : 'Đối chiếu thực tế CV, dự án & 15 chứng chỉ';
                }
                if (jdDrawer) jdDrawer.classList.remove('open');
                const shortPreview = jdText.replace(/\s+/g, ' ').slice(0, 140) + (jdText.length > 140 ? '...' : '');
                const displayLabel = isEnglishPage
                    ? `🎯 JD Match Analysis:\n"${shortPreview}"`
                    : `🎯 Đối chiếu JD Tuyển Dụng:\n"${shortPreview}"`;
                sendMessage(buildJdAnalysisPrompt(jdText, isEnglishPage), {
                    displayText: displayLabel,
                    jdSourceText: jdText
                });
            });
        }

        // Gửi tin nhắn từ Form
        chatForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = chatInput.value.trim();
            if (text) {
                if (isLikelyJd(text)) {
                    const shortPreview = text.replace(/\s+/g, ' ').slice(0, 140) + (text.length > 140 ? '...' : '');
                    const displayLabel = isEnglishPage
                        ? `🎯 JD Match Analysis:\n"${shortPreview}"`
                        : `🎯 Đối chiếu JD Tuyển Dụng:\n"${shortPreview}"`;
                    sendMessage(buildJdAnalysisPrompt(text, isEnglishPage), {
                        displayText: displayLabel,
                        jdSourceText: text
                    });
                } else {
                    sendMessage(text);
                }
                chatInput.value = '';
            }
        });

        // Click Gợi ý (Chips)
        chipsContainer.querySelectorAll('.ai-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const question = chip.getAttribute('data-question');
                if (question) {
                    sendMessage(question);
                }
            });
        });

        // Khi hover vào Bot: tạm dừng animation đi dạo để người dùng dễ bấm
        avatar.addEventListener('mouseenter', () => {
            avatar.classList.remove('ai-bot-wandering');
        });
        avatar.addEventListener('mouseleave', () => {
            if (!chatWindow.classList.contains('open')) {
                avatar.classList.add('ai-bot-wandering');
            }
        });

        // Tự động chào hỏi định kỳ (Wandering & Proactive Prompts)
        startProactivePrompts();
    }

    function toggleChatWindow() {
        const chatWindow = document.getElementById('aiChatWindow');
        const avatar = document.getElementById('aiBotAvatar');
        if (chatWindow.classList.contains('open')) {
            closeChatWindow();
        } else {
            openChatWindow();
        }
    }

    function openChatWindow() {
        const chatWindow = document.getElementById('aiChatWindow');
        const avatar = document.getElementById('aiBotAvatar');
        const chatInput = document.getElementById('aiChatInput');

        chatWindow.classList.add('open');
        avatar.classList.remove('ai-bot-wandering'); // Dừng đi dạo khi đang mở chat
        setTimeout(() => chatInput && chatInput.focus(), 300);
    }

    function closeChatWindow() {
        const chatWindow = document.getElementById('aiChatWindow');
        const avatar = document.getElementById('aiBotAvatar');

        chatWindow.classList.remove('open');
        avatar.classList.add('ai-bot-wandering'); // Tiếp tục đi dạo
    }

    // Hiện bong bóng thoại ngẫu nhiên
    function showBubble(text) {
        const bubble = document.getElementById('aiBotBubble');
        const bubbleText = document.getElementById('aiBotBubbleText');
        const chatWindow = document.getElementById('aiChatWindow');

        if (chatWindow.classList.contains('open')) return; // Đang mở chat thì không hiện bubble

        bubbleText.textContent = text;
        bubble.classList.add('active');

        // Tự động ẩn bong bóng sau 8 giây
        if (bubbleTimeout) clearTimeout(bubbleTimeout);
        bubbleTimeout = setTimeout(() => {
            hideBubble();
        }, 8500);
    }

    function hideBubble() {
        const bubble = document.getElementById('aiBotBubble');
        if (bubble) bubble.classList.remove('active');
        if (bubbleTimeout) clearTimeout(bubbleTimeout);
    }

    // Bộ đếm thời gian hỏi thăm định kỳ ("Lâu lâu nó hỏi bạn cần giúp gì không")
    function startProactivePrompts() {
        // Lần đầu chào sau 4 giây khi vào trang
        setTimeout(() => {
            const initialGreeting = isEnglishPage 
                ? "Hello! Need any help? I'm Thanh's AI assistant! 🤖✨"
                : "Chào bạn! Cần mình giúp gì không? Mình là AI của anh Thành nè! 🤖✨";
            showBubble(initialGreeting);
        }, 4000);

        // Lặp lại ngẫu nhiên mỗi 38 - 50 giây
        setInterval(() => {
            const randomPrompt = PROMPT_LIST[Math.floor(Math.random() * PROMPT_LIST.length)];
            showBubble(randomPrompt);
        }, 42000);
    }

    // 6. XỬ LÝ GỬI VÀ NHẬN TIN NHẮN TỪ GEMINI API (STREAMING SIÊU TỐC & KHÔNG NGẮT CÂU)
    async function sendMessage(userText, options = {}) {
        if (isProcessing) return;

        const messagesContainer = document.getElementById('aiChatMessages');
        const sendBtn = document.getElementById('aiChatSendBtn');
        const chatInput = document.getElementById('aiChatInput');
        const displayUserText = options.displayText || userText;
        const jdSourceText = options.jdSourceText || (isLikelyJd(userText) ? userText : null);

        // 1. Thêm tin nhắn của User vào giao diện
        appendMessage('user', displayUserText);
        chatHistory.push({ role: 'user', parts: [{ text: userText }] });

        // 2. Tạo sẵn bong bóng trả lời của Bot với hiệu ứng typing
        const botMsgDiv = document.createElement('div');
        botMsgDiv.className = 'ai-msg ai-msg-bot';
        botMsgDiv.innerHTML = `
            <div class="ai-msg-avatar"><i class="fas fa-robot"></i></div>
            <div class="ai-msg-bubble">
                <div class="ai-typing-indicator">
                    <span class="ai-typing-dot"></span>
                    <span class="ai-typing-dot"></span>
                    <span class="ai-typing-dot"></span>
                </div>
            </div>
        `;
        messagesContainer.appendChild(botMsgDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        const bubbleEl = botMsgDiv.querySelector('.ai-msg-bubble');

        isProcessing = true;
        sendBtn.disabled = true;

        let accumulatedText = '';

        try {
            // 3. Gọi Streaming API để hiển thị từng từ theo thời gian thực (Zero Lag)
            await callGeminiStreaming(chatHistory, (chunkText) => {
                accumulatedText = chunkText;
                // Render realtime với con trỏ nhấp nháy
                bubbleEl.innerHTML = formatMarkdown(accumulatedText) + '<span class="ai-stream-cursor"></span>';
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
            });

            // Khi stream kết thúc, bỏ con trỏ stream và render hoàn chỉnh
            bubbleEl.innerHTML = formatMarkdown(accumulatedText);
            chatHistory.push({ role: 'model', parts: [{ text: accumulatedText }] });

        } catch (error) {
            console.warn("Streaming error, falling back to direct call:", error);

            // Fallback sang gọi thông thường nếu stream bị lỗi mạng
            try {
                const fallbackReply = await callGeminiDirect(chatHistory);
                bubbleEl.innerHTML = formatMarkdown(fallbackReply);
                chatHistory.push({ role: 'model', parts: [{ text: fallbackReply }] });
            } catch (err2) {
                console.warn("Gemini Direct Error, falling back to smart local knowledge base:", err2);
                
                // Smart Local Knowledge Base & JD Match Fallback: Trả lời tức thì không bao giờ để người dùng thấy lỗi chập chờn
                const localAnswer = jdSourceText
                    ? evaluateJdLocally(jdSourceText, isEnglishPage)
                    : getSmartLocalAnswer(userText, isEnglishPage);
                if (localAnswer) {
                    bubbleEl.innerHTML = formatMarkdown(localAnswer);
                    chatHistory.push({ role: 'model', parts: [{ text: localAnswer }] });
                } else {
                    const errorMsg = isEnglishPage
                        ? "Google Gemini cloud quota is temporarily busy right now. Feel free to ask about Thanh's 15 certificates, core skills, projects or contact details! ✨"
                        : "Hệ thống AI Gemini hiện đang tạm chạm giới hạn lượt truy vấn miễn phí trong ngày của Google. Bạn cứ thoải mái hỏi mình về 15 chứng chỉ quốc tế, kỹ năng chuyên môn, kinh nghiệm hay cách liên hệ anh Thành nhé! ✨";
                    bubbleEl.innerHTML = `<p>${errorMsg}</p>`;
                }
            }
        } finally {
            isProcessing = false;
            sendBtn.disabled = false;
            chatInput && chatInput.focus();
        }
    }

    // Helper cấu hình thế hệ Token và Thinking Budget phù hợp cho từng Model
    function getGenerationConfig(model) {
        const config = {
            temperature: 0.65,
            maxOutputTokens: 2500, // ĐỦ CHỖ ĐỂ KHÔNG BAO GIỜ BỊ ĐỨT CÂU
            topP: 0.95
        };
        // Chỉ thêm thinkingConfig cho các model tiêu chuẩn hỗ trợ thinking mode (không thêm cho dòng lite để tránh lỗi 400)
        if (!model.includes('lite') && (model.includes('2.5') || model.includes('3.5') || model.includes('3.7') || model.includes('3.8'))) {
            config.thinkingConfig = {
                thinkingBudget: 0 // Loại bỏ độ trễ suy nghĩ ngầm
            };
        }
        return config;
    }

    // HÀM 1: GỌI GEMINI DẠNG STREAMING (SSE) - HIỂN THỊ TỨC THÌ (HỖ TRỢ TỰ ĐỘNG CHUYỂN MODEL KHI HẾT QUOTA)
    async function callGeminiStreaming(history, onChunk) {
        const apiKey = getApiKey();
        const recentHistory = history.slice(-6);
        let lastError = null;

        for (const model of GEMINI_MODELS) {
            try {
                const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${apiKey}&alt=sse`;

                const payload = {
                    system_instruction: {
                        parts: [{ text: SYSTEM_INSTRUCTION }]
                    },
                    contents: recentHistory,
                    generationConfig: getGenerationConfig(model)
                };

                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    console.warn(`Model ${model} stream returned status ${response.status}, switching to next model...`);
                    continue;
                }

                const reader = response.body.getReader();
                const decoder = new TextDecoder('utf-8');
                let fullText = '';
                let buffer = '';

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n');
                    buffer = lines.pop() || ''; // Giữ lại phần chưa hoàn chỉnh

                    for (const line of lines) {
                        const trimmed = line.trim();
                        if (trimmed.startsWith('data: ')) {
                            const jsonStr = trimmed.slice(6).trim();
                            if (jsonStr === '[DONE]') continue;
                            try {
                                const parsed = JSON.parse(jsonStr);
                                const part = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
                                if (part) {
                                    fullText += part;
                                    onChunk(fullText);
                                }
                            } catch (e) {
                                // Bỏ qua dòng json chưa hoàn chỉnh
                            }
                        }
                    }
                }

                if (fullText && fullText.trim().length > 0) {
                    return fullText;
                }
            } catch (err) {
                console.warn(`Stream error on ${model}:`, err.message);
                lastError = err;
            }
        }

        throw lastError || new Error("All streaming models failed.");
    }

    // HÀM 2: GỌI GEMINI DẠNG TRỰC TIẾP (FALLBACK DỰ PHÒNG NẾU STREAM LỖI)
    async function callGeminiDirect(history) {
        const apiKey = getApiKey();
        const recentHistory = history.slice(-6);

        for (const model of GEMINI_MODELS) {
            try {
                const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

                const payload = {
                    system_instruction: {
                        parts: [{ text: SYSTEM_INSTRUCTION }]
                    },
                    contents: recentHistory,
                    generationConfig: getGenerationConfig(model)
                };

                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) continue;

                const result = await response.json();
                if (result.candidates && result.candidates[0] && result.candidates[0].content) {
                    const text = result.candidates[0].content.parts[0].text;
                    if (text && text.trim().length > 0) {
                        return text;
                    }
                }
            } catch (err) {
                console.warn(`Model ${model} direct fallback failed:`, err.message);
            }
        }

        throw new Error("All fallback models failed.");
    }

    // HÀM HỖ TRỢ ĐỐI CHIẾU JD (RECRUITER JD MATCH CHECKER - LOCAL ENGINE & GEMINI PROMPT BUILDER)
    function normalizeForMatch(str) {
        return String(str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd');
    }

    function isLikelyJd(text) {
        if (!text) return false;
        const clean = normalizeForMatch(text);
        if (clean.length < 95) return false;
        const jdHints = [
            'job description', 'mo ta cong viec', 'yeu cau cong viec', 'yeu cau ung vien',
            'requirements', 'responsibilities', 'qualifications', 'vi tri:', 'position:',
            'quyen loi', 'kinh nghiem', 'experience:', 'must have', 'nice to have', 'doi chieu jd'
        ];
        let hits = 0;
        for (const h of jdHints) {
            if (clean.includes(h)) hits++;
        }
        const hasLineBreaks = (text.match(/\n/g) || []).length >= 2;
        return hits >= 2 || (hits >= 1 && (clean.length >= 160 || hasLineBreaks));
    }

    function buildJdAnalysisPrompt(jdText, isEn) {
        if (isEn) {
            return `Please act as an objective Technical Recruiter / Hiring Manager evaluating Nguyen Viet Thanh against this Job Description (JD):

"""
${jdText}
"""

Output format (English):
1. Overall match line: **🎯 JD Match Score: XX% — [Verdict]**
2. A crisp 3-column Markdown comparison table (\`| JD Requirement | Evidence from Thanh's Profile | Rating |\`) mapping real experience (VNTT, Sunflower Media, Srithai, Linfox), 2 flagship projects (NetUptime Sentinel & VNTT ITAM), 15 certifications, TDMU IT Engineering degree & NGN Academy.
3. Top 3 interview strengths and any honest gaps/growth areas if requirements are outside the CV. Finish completely with no truncated sentences.`;
        }
        return `Hãy đóng vai Nhà Tuyển Dụng / Hiring Manager khách quan để đối chiếu hồ sơ Kỹ sư Nguyễn Viết Thành với Mô tả Công việc (JD) sau đây:

"""
${jdText}
"""

Yêu cầu trình bày (Tiếng Việt):
1. Dòng kết luận nổi bật: **🎯 Mức độ phù hợp JD: XX% — [Đề xuất tuyển dụng]**
2. 01 Bảng Markdown 3 cột (\`| Hạng mục / Yêu cầu JD | Minh chứng từ Hồ sơ Thành | Đánh giá |\`) đối chiếu chính xác kinh nghiệm (VNTT, Sunflower Media, Srithai, Linfox), 2 dự án NetUptime Sentinel & VNTT ITAM, 15 chứng chỉ quốc tế, ĐH Thủ Dầu Một & NGN Academy.
3. Nêu **3 Điểm mạnh thuyết phục nhất cho buổi phỏng vấn** và thẳng thắn ghi chú điểm cần tìm hiểu thêm nếu JD có yêu cầu ngoài phạm vi hồ sơ hiện tại. Trả lời trọn vẹn câu chữ.`;
    }

    function evaluateJdLocally(jdText, isEn) {
        const q = normalizeForMatch(jdText);

        const competencyRubric = [
            {
                id: 'm365',
                regex: /microsoft 365|m365|office 365|exchange|entra id|entra|azure ad|intune|mdm|bitlocker|hybrid|graph api/,
                reqVn: 'Microsoft 365, Entra ID & Intune MDM',
                reqEn: 'Microsoft 365, Entra ID & Intune MDM',
                evVn: 'VNTT, Sunflower, Srithai, Linfox; Di chuyển 400+ mailbox MDaemon → Exchange Online; VNTT ITAM đồng bộ 174 thiết bị Intune (100% BitLocker)',
                evEn: 'VNTT, Sunflower, Srithai, Linfox; 400+ mailbox migration to Exchange Online; VNTT ITAM synced 174 Intune devices (100% BitLocker)',
                ratingVn: '✅ Đáp ứng rất mạnh',
                ratingEn: '✅ Strong Match',
                weight: 15
            },
            {
                id: 'windows',
                regex: /windows server|active directory|\bad ds\b|\bad\b|\bgpo\b|group policy|\bdns\b|\bdhcp\b|file server|domain controller/,
                reqVn: 'Windows Server, Active Directory & GPO',
                reqEn: 'Windows Server, Active Directory & GPO',
                evVn: 'Vận hành hệ thống tại VNTT (04/2026–Hiện tại); Chứng nhận NGN Microsoft Pro Administrator (AD DS, GPO, DNS, DHCP)',
                evEn: 'Enterprise SysAdmin at VNTT (04/2026–Present); NGN Microsoft Pro Administrator (AD DS, GPO, DNS, DHCP)',
                ratingVn: '✅ Đáp ứng rất mạnh',
                ratingEn: '✅ Strong Match',
                weight: 12
            },
            {
                id: 'netinfra',
                regex: /cisco|aruba|ruijie|omada|switch|routing|vlan|stp|\bospf\b|\bbgp\b|lan\/wan|ha tang mang|mang doanh nghiep|wifi|wireless|802\.11|ccna|network/,
                reqVn: 'Hạ tầng mạng LAN/WAN, Switching & Wi-Fi',
                reqEn: 'Enterprise LAN/WAN, Switching & Wi-Fi',
                evVn: 'Triển khai Cisco, Aruba, Ruijie tại VNTT & Linfox; 2x Omada OCNA (R&S, Wireless) + Sophos Wireless CT90 + NGN CCNA',
                evEn: 'Operates Cisco, Aruba, Ruijie at VNTT & Linfox; 2x Omada OCNA (R&S, Wireless) + Sophos Wireless CT90 + NGN CCNA',
                ratingVn: '✅ Đáp ứng rất mạnh',
                ratingEn: '✅ Strong Match',
                weight: 15
            },
            {
                id: 'firewall',
                regex: /firewall|tuong lua|fortinet|fortigate|nse|sophos|xgs|vpn|site-to-site|ips|ids|ztna|zero[- ]trust|cnsf|red team|hackviser|cyber ?security|an ninh mang|bao mat mang/,
                reqVn: 'Tường lửa Next-Gen & Bảo mật Mạng',
                reqEn: 'Next-Gen Firewalls & Network Security',
                evVn: 'Vận hành FortiGate tại VNTT; Fortinet NSE 3 + 5 chứng chỉ Sophos (Firewall CT80, Email CT45, ZTNA CT55) + CNSF + Hackviser CORE',
                evEn: 'Operates FortiGate at VNTT; Fortinet NSE 3 + 5 Sophos certs (Firewall CT80, Email CT45, ZTNA CT55) + CNSF + Hackviser CORE',
                ratingVn: '✅ Vượt mong đợi',
                ratingEn: '✅ Exceeds Requirements',
                weight: 15
            },
            {
                id: 'endpoint',
                regex: /endpoint|kaspersky|intercept x|xdr|edr|antivirus|ransomware|phishing|compliance|server security/,
                reqVn: 'Bảo mật Điểm cuối & Máy chủ',
                reqEn: 'Endpoint & Server Security',
                evVn: 'Triển khai Kaspersky Endpoint tại doanh nghiệp; Kaspersky KES (002.12.1), KSWS Server (005.11) & Sophos Endpoint CT15',
                evEn: 'Deployed corporate Kaspersky Endpoint policies; Kaspersky KES (002.12.1), KSWS Server (005.11) & Sophos Endpoint CT15',
                ratingVn: '✅ Đáp ứng rất mạnh',
                ratingEn: '✅ Strong Match',
                weight: 10
            },
            {
                id: 'sdwan',
                regex: /sd-wan|sdwan|peplink|multi[- ]wan|can bang tai|load balanc|failover|speedfusion|bonding/,
                reqVn: 'Cân bằng tải Multi-WAN & SD-WAN',
                reqEn: 'Multi-WAN Load Balancing & SD-WAN',
                evVn: 'Sở hữu trọn bộ 3 chứng chỉ Peplink (Engineer PCE, Associate PCA, Specialist PCSS) cho SpeedFusion & Hot Failover',
                evEn: 'Holds all 3 Peplink certifications (Engineer PCE, Associate PCA, Specialist PCSS) for SpeedFusion & Hot Failover',
                ratingVn: '✅ Chuyên sâu',
                ratingEn: '✅ Specialist Level',
                weight: 8
            },
            {
                id: 'monitoring',
                regex: /monitor|giam sat|\bnoc\b|snmp|icmp|ping|uptime|alert|telegram|zabbix|grafana|prtg|automation|c#|dotnet|\.net|python|fastapi|tu dong hoa/,
                reqVn: 'Giám sát 24/7, NOC & Tự động hóa',
                reqEn: '24/7 NOC Monitoring & Automation',
                evVn: 'Tác giả NetUptime Sentinel (C#/.NET, Raw ICMP < 3s, SNMP v2c/v3, SVG Topology & Telegram/Email/Zalo) & VNTT ITAM (Python/FastAPI)',
                evEn: 'Built NetUptime Sentinel (C#/.NET, Raw ICMP < 3s, SNMP v2c/v3, SVG Topology & Telegram/Email/Zalo alerts) + Python/FastAPI',
                ratingVn: '✅ Chứng minh bằng Demo Live',
                ratingEn: '✅ Proven via Live Demo',
                weight: 10
            },
            {
                id: 'itam',
                regex: /itam|tai san|asset|ban quyen|license|inventory|kiem ke|qr code|procurement|handover|ban giao/,
                reqVn: 'Quản trị Tài sản (ITAM) & Bản quyền',
                reqEn: 'IT Asset Management & License Governance',
                evVn: 'Tác giả VNTT ITAM & EAM (Python/FastAPI): quản lý 554+ tài sản, 669+ linh kiện, tối ưu M365 tiết kiệm 19.2M/năm, QR Scanner & hợp đồng',
                evEn: 'Built VNTT ITAM & EAM (Python/FastAPI): 554+ assets, 669+ components, saves $800+/yr M365 licenses, QR audit & legal handover',
                ratingVn: '✅ Chứng minh bằng Demo Live',
                ratingEn: '✅ Proven via Live Demo',
                weight: 8
            },
            {
                id: 'ops',
                regex: /helpdesk|service desk|it support|end[- ]user|ho tro|troubleshoot|su co|chi nhanh|multi-branch|wms|go-live/,
                reqVn: 'Vận hành Helpdesk, Đa chi nhánh & WMS',
                reqEn: 'Service Desk, Multi-Branch & WMS Ops',
                evVn: 'Thực chiến liên tục 06/2023–Hiện tại qua 4 doanh nghiệp: Linfox (WMS Go-Live), Srithai, Sunflower Media & VNTT',
                evEn: 'Continuous enterprise track record (06/2023–Present): Linfox (WMS Go-Live), Srithai, Sunflower Media & VNTT',
                ratingVn: '✅ Thực chiến vững vàng',
                ratingEn: '✅ Proven Track Record',
                weight: 8
            },
            {
                id: 'linux',
                regex: /linux|ubuntu|centos|rhel|debian|lpic|apache|nginx|samba|ssh|bash|shell/,
                reqVn: 'Quản trị Máy chủ Linux & Dịch vụ Mạng',
                reqEn: 'Linux Server & Network Services',
                evVn: 'Hoàn thành NGN Linux System Admin & LPIC-2 Linux Engineer Professional (Apache/Nginx, Samba, DNS, Mail, Script)',
                evEn: 'Completed NGN Linux System Admin & LPIC-2 Linux Engineer Professional (Apache/Nginx, Samba, DNS, Mail, Scripting)',
                ratingVn: '✅ Đáp ứng tốt',
                ratingEn: '✅ Good Match',
                weight: 7
            },
            {
                id: 'degree',
                regex: /dai hoc|cu nhan|ky su|bachelor|engineer|degree|bang cap|chung chi|certif|tieng anh|english/,
                reqVn: 'Bằng cấp Đại học & Chứng chỉ Quốc tế',
                reqEn: 'IT Degree & International Certifications',
                evVn: 'Kỹ sư CNTT ĐH Thủ Dầu Một (2019–2024) + 15 chứng chỉ quốc tế xác thực + Tiếng Anh giao tiếp/kỹ thuật',
                evEn: 'IT Engineering Degree (TDMU, 2019–2024) + 15 verified international certificates + Technical English',
                ratingVn: '✅ Đạt chuẩn vượt trội',
                ratingEn: '✅ Strongly Verified',
                weight: 6
            }
        ];

        const gapRubric = [
            { regex: /kubernetes|\bk8s\b|helm|openshift/, labelVn: 'Kubernetes / Container Orchestration', labelEn: 'Kubernetes / Container Orchestration', weight: 10 },
            { regex: /terraform|ansible|pulumi|infrastructure as code|\biac\b/, labelVn: 'Terraform / Ansible (IaC)', labelEn: 'Terraform / Ansible (IaC)', weight: 8 },
            { regex: /\bsap\b|\berp\b|oracle dba|salesforce/, labelVn: 'Quản trị ERP / SAP / Oracle chuyên sâu', labelEn: 'Specialized SAP / ERP / Oracle DBA', weight: 9 },
            { regex: /iso 27001|soc 2|pci[- ]dss|pentest/, labelVn: 'Kiểm toán ISO 27001 / Pentest chuyên sâu', labelEn: 'ISO 27001 Audit / Offensive Pentesting', weight: 7 },
            { regex: /\bccnp\b|\bccie\b/, labelVn: 'Chứng chỉ Cisco CCNP / CCIE', labelEn: 'Cisco CCNP / CCIE Level Cert', weight: 7 }
        ];

        const matched = competencyRubric.filter(item => item.regex.test(q));
        const gaps = gapRubric.filter(item => item.regex.test(q));

        const matchedWeight = matched.reduce((acc, item) => acc + item.weight, 0);
        const gapWeight = gaps.reduce((acc, item) => acc + item.weight, 0);

        let score;
        if (matched.length === 0 && gaps.length === 0) {
            score = 52;
        } else {
            const rawRatio = (matchedWeight + 18) / (matchedWeight + gapWeight + 22);
            score = Math.round(rawRatio * 96);
            if (matched.length >= 4 && gapWeight === 0) {
                score = Math.max(score, 89);
            }
            score = Math.max(38, Math.min(95, score));
        }

        const displayRows = matched.length > 0 ? matched : competencyRubric.slice(0, 4);
        const verdictVn = score >= 85
            ? 'Rất phù hợp (Khuyến nghị mời phỏng vấn)'
            : (score >= 70 ? 'Phù hợp tốt (Tiềm năng cao)' : 'Phù hợp một phần (Cần trao đổi thêm)');
        const verdictEn = score >= 85
            ? 'Strong Fit (Recommended for Interview)'
            : (score >= 70 ? 'Good Fit (High Potential)' : 'Partial Fit (Discuss Scope)');

        const tableRows = displayRows.map(item =>
            isEn
                ? `| ${item.reqEn} | ${item.evEn} | ${item.ratingEn} |`
                : `| ${item.reqVn} | ${item.evVn} | ${item.ratingVn} |`
        );

        gaps.forEach(g => {
            tableRows.push(
                isEn
                    ? `| ${g.labelEn} | Not listed as primary production track in current CV (fast learner with Linux/Security base) | ⚠️ Discuss / Upskill |`
                    : `| ${g.labelVn} | Chưa liệt kê dự án chuyên sâu trong CV hiện tại (có nền tảng Hệ thống/Linux để tiếp cận nhanh) | ⚠️ Trao đổi thêm |`
            );
        });

        const tableHeader = isEn
            ? `| JD Requirement | Evidence from Thanh's Profile | Rating |\n| --- | --- | --- |`
            : `| Hạng mục / Yêu cầu JD | Minh chứng từ Hồ sơ Thành | Đánh giá |\n| --- | --- | --- |`;

        if (isEn) {
            return `🎯 **JD Match Score: ${score}% — ${verdictEn}**

${tableHeader}
${tableRows.join('\n')}

**Top 3 Reasons to Shortlist Thanh:**
- **Real Enterprise Continuity:** Progressed from Linfox Logistics (WMS Go-Live), Srithai & Sunflower Media to System & Network Engineer at **VNTT** (M365, Entra ID, Intune, AD DS, Cisco/Aruba/Ruijie, FortiGate).
- **Measurable Business Impact:** Built [NetUptime Sentinel](netuptime-demo.html) (< 3s POP outage detection) and [VNTT ITAM & EAM](itam-demo.html) (554+ assets, 100% BitLocker compliance, $800+/yr M365 savings).
- **Verified Credentials:** Bachelor of IT Engineering (TDMU) + **15 international certifications** (Fortinet NSE 3, 5x Sophos, 3x Peplink, 2x Omada OCNA, 2x Kaspersky, CNSF, Hackviser CORE) & NGN Academy (CCNA, Microsoft Pro, Linux/LPIC-2).`;
        }

        return `🎯 **Mức độ phù hợp JD: ${score}% — ${verdictVn}**

${tableHeader}
${tableRows.join('\n')}

**3 Lý Do Thuyết Phục Nên Mời Phỏng Vấn Anh Thành:**
- **Kinh nghiệm thực chiến liền mạch:** Từ Linfox Logistics (WMS Go-Live), Srithai, Sunflower Media đến **System & Network Engineer tại VNTT** (M365, Entra ID, Intune, AD DS, Cisco/Aruba/Ruijie, FortiGate).
- **Tạo giá trị đo lường được:** Trực tiếp xây dựng [NetUptime Sentinel](netuptime-demo.html) (cảnh báo rớt mạng POP < 3 giây) và [VNTT ITAM & EAM](itam-demo.html) (quản lý 554+ tài sản, 100% BitLocker, tiết kiệm ~19.2M/năm bản quyền M365).
- **Nền tảng kiểm chứng cao:** Kỹ sư CNTT ĐH Thủ Dầu Một + **15 chứng chỉ quốc tế có link xác thực** (Fortinet NSE 3, 5 Sophos, 3 Peplink, 2 Omada OCNA, 2 Kaspersky, CNSF, Hackviser CORE) & NGN Academy (CCNA, Microsoft Pro, LPIC-2).`;
    }

    // HÀM 3: SMART LOCAL KNOWLEDGE BASE (TRẢ LỜI DỰ PHÒNG TỨC THÌ KHI MẠNG HOẶC QUOTA GOOGLE BỊ NGHẼN)
    function getSmartLocalAnswer(query, isEn) {
        if (!query) return null;
        const q = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        // 1. Danh sách 15 chứng chỉ quốc tế
        if (q.includes('chung chi') || q.includes('cert') || q.includes('bang cap') || q.includes('sophos') || q.includes('omada') || q.includes('peplink') || q.includes('redteam') || q.includes('red team') || q.includes('cnsf') || q.includes('kaspersky') || q.includes('kesm') || q.includes('ksws') || q.includes('005.11') || q.includes('hackviser') || q.includes('hv-core') || q.includes('fortinet') || q.includes('nse 3') || q.includes('nse3')) {
            if (isEn) {
                return `Hello! Nguyen Viet Thanh holds **15 prestigious international certifications** in enterprise network administration and cybersecurity:

1. **Sophos Firewall Administrator v22.0 (CT80)** – Deep expertise in XGS Firewall, VPN, NAT, Routing & IPS.
2. **Sophos Endpoint Administrator v6.0 (CT15)** – Endpoint security, ransomware defense & Extended Detection and Response (XDR).
3. **Sophos Email v4.0 (CT45)** – Email gateway protection, phishing prevention & encryption.
4. **Sophos Wireless v3.0 (CT90)** – Enterprise Wi-Fi architecture & Cloud AP optimization.
5. **Sophos Workspace Protection v1.0 (CT55)** – Zero-Trust Network Access (ZTNA) digital workplace security.
6. **Omada Certified Network Administrator (OCNA) Routing & Switching** – TP-Link Omada SDN enterprise switch/router administration.
7. **Omada Certified Network Administrator (OCNA) Wireless** – SDN central Wi-Fi management, seamless roaming & RF optimization.
8. **Peplink Certified Engineer (PCE)** – Multi-WAN balancing, SpeedFusion bandwidth bonding & hot failover.
9. **Peplink Certified Associate (PCA)** – Peplink Balance multi-WAN operation & MAX mobile routers.
10. **Peplink Certified Sales Specialist (PCSS)** – SD-WAN software-defined wide area network solutions consulting.
11. **Certified Network Security Fundamentals (CNSF)** – Red Team Leaders network protocol security certification ([Verify](https://courses.redteamleaders.com/exam-completion/70aa51de71b7c5c3)).
12. **Certified Professional: Kaspersky Endpoint Security and Management (002.12.1)** – Enterprise endpoint security & centralized Kaspersky administration ([Verify](https://certification.kaspersky.com/api/PageOfCertificate/48d9e8e7-9f28-4641-b053-f184a7227ffe)).
13. **Certified Cybersecurity Foundations (CORE)** – Hackviser foundational cybersecurity training & practical exercises ([Verify](https://hackviser.com/verify?id=HV-CORE-H0P1POKR)).
14. **Certified Professional: Kaspersky Security for Windows Server (005.11)** – Enterprise server security & real-time Windows Server protection ([Verify](https://certification.kaspersky.com/api/PageOfCertificate/8abec795-a518-444a-8613-4f19140c4bd6)).
15. **Fortinet NSE 3 Certified in Cybersecurity** – Fortinet Training Institute Security Fabric & enterprise network defense ([Verify](https://training.fortinet.com/admin/tool/certificate/index.php?code=3462490264NV)).

All 15 certifications are fully verified and showcased in the Certificates section of this portfolio! 🏆✨`;
            }
            return `Chào bạn! Anh **Nguyễn Viết Thành** hiện sở hữu **15 chứng chỉ quốc tế** uy tín hàng đầu trong lĩnh vực Hạ tầng Mạng và Bảo mật doanh nghiệp:

1. 🏆 **Sophos Firewall Administrator v22.0 (CT80)**: Chuyên sâu về tường lửa XGS Firewall, VPN Site-to-Site, NAT, Routing và hệ thống ngăn chặn xâm nhập IPS.
2. 🛡️ **Sophos Endpoint Administrator v6.0 (CT15)**: Bảo mật điểm cuối, phòng chống mã độc tống tiền (Ransomware) và công nghệ phản ứng mở rộng XDR.
3. 📧 **Sophos Email v4.0 (CT45)**: Bảo vệ thư điện tử doanh nghiệp, chống lừa đảo Phishing và mã hóa Email Gateway an toàn.
4. 📶 **Sophos Wireless v3.0 (CT90)**: Khảo sát, thiết kế hệ thống mạng Wifi doanh nghiệp và quản trị Access Point trên Cloud.
5. 🔐 **Sophos Workspace Protection v1.0 (CT55)**: Bảo vệ không gian làm việc số với mô hình truy cập không tin cậy Zero-Trust (ZTNA).
6. 🌐 **Omada Certified Network Administrator (OCNA) Routing & Switching**: Quản trị Switch / Router tập trung trên nền tảng TP-Link Omada SDN.
7. 📡 **Omada Certified Network Administrator (OCNA) Wireless**: Quản trị hệ thống Wifi SDN quy mô lớn, chuyển vùng mượt mà Seamless Roaming (802.11k/v/r).
8. 🚀 **Peplink Certified Engineer (PCE)**: Kỹ sư chuyên sâu về cân bằng tải đa đường truyền, công nghệ gộp băng thông SpeedFusion Bandwidth Bonding và dự phòng nóng Hot Failover.
9. ⚙️ **Peplink Certified Associate (PCA)**: Vận hành thành thạo các thiết bị Peplink Balance Multi-WAN và dòng router công nghiệp di động Peplink MAX.
10. 💼 **Peplink Certified Sales Specialist (PCSS)**: Tư vấn kiến trúc và thiết kế giải pháp mạng diện rộng định nghĩa bằng phần mềm (SD-WAN).
11. 🎯 **Certified Network Security Fundamentals (CNSF)**: Chứng chỉ nền tảng An ninh Mạng & Bảo mật giao thức của Red Team Leaders ([Xác thực](https://courses.redteamleaders.com/exam-completion/70aa51de71b7c5c3)).
12. 🔐 **Certified Professional: Kaspersky Endpoint Security and Management (002.12.1)**: Chứng chỉ Chuyên gia Bảo mật Điểm cuối & Quản trị tập trung Kaspersky ([Xác thực](https://certification.kaspersky.com/api/PageOfCertificate/48d9e8e7-9f28-4641-b053-f184a7227ffe)).
13. 🔰 **Certified Cybersecurity Foundations (CORE)**: Chứng chỉ Nền tảng An ninh Mạng thực hành cấp bởi Hackviser ([Xác thực](https://hackviser.com/verify?id=HV-CORE-H0P1POKR)).
14. 🖥️ **Certified Professional: Kaspersky Security for Windows Server (005.11)**: Chứng chỉ Chuyên gia Bảo mật Hệ thống Máy chủ Windows Server Kaspersky ([Xác thực](https://certification.kaspersky.com/api/PageOfCertificate/8abec795-a518-444a-8613-4f19140c4bd6)).
15. 🔥 **Fortinet NSE 3 Certified in Cybersecurity**: Chứng chỉ An ninh mạng của Fortinet Training Institute về giải pháp phòng thủ doanh nghiệp Security Fabric ([Xác thực](https://training.fortinet.com/admin/tool/certificate/index.php?code=3462490264NV)).

Tất cả 15 chứng chỉ này đều có ảnh chứng nhận và chi tiết đầy đủ trên trang Portfolio của anh Thành nha! ✨`;
        }

        // 2. Anh Thành là ai / Giới thiệu / Profile
        if (q.includes('nguyen viet thanh') || q.includes('thanh la ai') || q.includes('gioi thieu') || q.includes('ai la anh thanh') || q.includes('who is') || q.includes('about')) {
            if (isEn) {
                return `Hello! Let me introduce **Nguyen Viet Thanh** 👨‍💻✨

- **Current Role:** System & Network Engineer (Enterprise Infrastructure & Cybersecurity).
- **Career Goal:** Aiming towards IT Infrastructure Manager, IT Manager, and Chief Information Officer (CIO).
- **Core Strengths:**
  - **Enterprise Network Architecture:** Peplink SD-WAN, Omada SDN, Routing & Switching, VLAN, Site-to-Site VPN.
  - **Cybersecurity:** Fortinet NSE 3, Sophos XGS Firewall, Kaspersky Endpoint & Server Security, Hackviser CORE, IPS/IDS, Central Intercept X, XDR, Zero-Trust (ZTNA).
  - **Systems & Cloud:** Windows Server, Active Directory (AD DS), Group Policy (GPO), Microsoft 365.
- **Certifications:** 15 verified international certificates from Fortinet, Sophos, Kaspersky, Hackviser, Peplink, TP-Link Omada, and Red Team Leaders.

Feel free to explore his portfolio, download his CV, or connect directly! 🚀`;
            }
            return `Chào bạn! Rất vui được giới thiệu với bạn về **Nguyễn Viết Thành** 👨‍💻✨

- **Vị trí chuyên môn**: System & Network Engineer (Kỹ sư Hệ thống & Hạ tầng Mạng doanh nghiệp).
- **Định hướng sự nghiệp**: Hướng tới các vị trí Quản lý Hạ tầng CNTT (IT Infrastructure Manager), IT Manager và Giám đốc Công nghệ Thông tin (CIO).
- **Thế mạnh cốt lõi**:
  - **Mạng doanh nghiệp**: Thiết kế và vận hành hệ thống mạng độ sẵn sàng cao, cân bằng tải đa WAN (Peplink SpeedFusion), hạ tầng SDN (TP-Link Omada), định tuyến, VLAN, VPN Site-to-Site.
  - **Bảo mật & Tường lửa**: Triển khai giải pháp bảo mật toàn diện với Fortinet Security Fabric, Sophos XGS Firewall, Kaspersky Endpoint & Windows Server Security, Hackviser Cybersecurity Foundations, ngăn ngừa xâm nhập IPS, bảo vệ điểm cuối XDR, chống Phishing Email và kiến trúc Zero-Trust (ZTNA).
  - **Hệ thống**: Quản trị Windows Server, Active Directory (AD DS), Group Policy (GPO), DNS, DHCP và bộ giải pháp đám mây Microsoft 365.
- **Chứng chỉ**: Đã đạt 15 chứng chỉ quốc tế chính thức từ Fortinet, Sophos, Kaspersky, Hackviser, Peplink, TP-Link và Red Team Leaders.

Anh Thành là người làm việc tỉ mỉ, trách nhiệm cao và luôn đón đầu các công nghệ hạ tầng hiện đại nhất! 🚀`;
        }

        // 3. Kỹ năng chuyên môn / Kinh nghiệm
        if (q.includes('ky nang') || q.includes('chuyen mon') || q.includes('kinh nghiem') || q.includes('skill') || q.includes('experience')) {
            if (isEn) {
                return `Here are the core technical competencies of **Nguyen Viet Thanh** 🛠️:

- **Network & SD-WAN:** Peplink Balance Multi-WAN, SpeedFusion Bandwidth Bonding, Hot Failover, Routing & Switching, VLANs, Site-to-Site VPN.
- **Cybersecurity & Firewalls:** Sophos XGS Series, IPS/IDS, Central Intercept X, Endpoint XDR, Email Gateway Protection, Zero-Trust (ZTNA).
- **Wireless SDN:** TP-Link Omada SDN Controller, RF Site Survey, 802.11k/v/r Seamless Roaming.
- **Enterprise Systems:** Microsoft 365 Administration, Windows Server, Active Directory, GPO, DNS, DHCP.

He focuses on building resilient, high-availability, and zero-downtime enterprise infrastructure! 🌐`;
            }
            return `Dưới đây là các kỹ năng chuyên môn nổi bật của anh **Nguyễn Viết Thành** 🛠️:

1. **Hạ tầng Mạng & SD-WAN**:
   - Cân bằng tải đa đường truyền (Multi-WAN), gộp băng thông SpeedFusion Bonding và dự phòng nóng Hot Failover với Peplink.
   - Thiết kế hệ thống mạng SDN quy mô lớn với TP-Link Omada Controller, VLAN, Routing & Switching, VPN Site-to-Site.
   - Triển khai mạng Wifi doanh nghiệp phủ sóng liền mạch Seamless Roaming (802.11k/v/r).
2. **Bảo mật & Tường lửa (Cybersecurity)**:
   - Cấu hình và tối ưu hóa tường lửa thế hệ mới Sophos XGS Firewall, phòng chống xâm nhập IPS/IDS.
   - Bảo mật điểm cuối với Sophos Intercept X, phát hiện và phản ứng mở rộng XDR.
   - Bảo mật Email chống Phishing và triển khai mô hình truy cập Zero-Trust Network Access (ZTNA).
3. **Quản trị Hệ thống Doanh nghiệp**:
   - Quản trị Microsoft 365, Windows Server, phân quyền người dùng qua Active Directory (AD DS) và Group Policy (GPO).
   - Tối ưu hóa các dịch vụ mạng hạ tầng cốt lõi: DNS, DHCP, File Server.

Tất cả kỹ năng đều được chứng minh qua 15 chứng chỉ quốc tế và các dự án thực tế! 🚀`;
        }

        // 4. Liên hệ / SĐT / Email / Facebook / CV
        if (q.includes('lien he') || q.includes('contact') || q.includes('sdt') || q.includes('dien thoai') || q.includes('phone') || q.includes('email') || q.includes('facebook') || q.includes('fb') || q.includes('cv')) {
            if (isEn) {
                return `Here is how you can connect with **Nguyen Viet Thanh** 📞:

- **Phone / Zalo:** 0868269060
- **Email:** thanhnv168@gmail.com
- **Facebook:** [fb.com/nvthanhhhhh](https://www.facebook.com/nvthanhhhhh)
- **GitHub:** [github.com/nvthanhh168](https://github.com/nvthanhh168)
- **Location:** Ho Chi Minh City, Vietnam
- **Resume (CV):** You can download both Vietnamese and English CV versions directly from the top menu of this website! 📄✨`;
            }
            return `Bạn có thể kết nối trực tiếp với anh **Nguyễn Viết Thành** qua các kênh sau nhé 📞:

- 📱 **Số điện thoại / Zalo**: **0868269060**
- ✉️ **Email**: **thanhnv168@gmail.com**
- 🌐 **Facebook cá nhân**: [fb.com/nvthanhhhhh](https://www.facebook.com/nvthanhhhhh)
- 🐙 **GitHub**: [github.com/nvthanhh168](https://github.com/nvthanhh168)
- 📍 **Địa chỉ**: Thành Phố Hồ Chí Minh, Việt Nam
- 📄 **Tải CV**: Trên thanh điều hướng của trang có nút tải CV định dạng PDF cả **Bản Tiếng Việt** lẫn **Bản Tiếng Anh** rất tiện lợi!

Anh Thành luôn sẵn sàng trao đổi các cơ hội nghề nghiệp và hợp tác dự án! 🤝✨`;
        }

        // 5. Dự án trọng điểm: VNTT ITAM & EAM
        if (q.includes('itam') || q.includes('qlts') || q.includes('tai san') || q.includes('asset') || q.includes('intune') || q.includes('ban quyen') || q.includes('license')) {
            if (isEn) {
                return `**VNTT ITAM & EAM** (IT Asset Management & Software License Governance) is an enterprise lifecycle management system architected and deployed by **Nguyen Viet Thanh** 📦🚀:

- **Key Capabilities:**
  - 💻 **Centralized IT Asset Lifecycle:** Manages 550+ enterprise hardware units (Laptops, Desktop PCs, Core/Edge Monitors, Servers, Network devices) with granular component-level telemetry (RAM, SSD, CPU, Serials).
  - 🔄 **Microsoft Intune MDM & Graph API Integration:** Real-time bidirectional synchronization, hardware specifications, corporate compliance checks, and BitLocker encryption status auditing.
  - 📊 **Microsoft 365 License Governance Matrix:** Live license pool tracking (M365 Business Standard, Frontline F1, Windows 11 GGWA, Exchange Online P1) preventing license waste and optimizing renewal budgets.
  - 📋 **Combo Checkout & Legal Handover Contracts:** One-click assignment of PC + Dual Monitors + Peripherals with instant auto-generation of legally binding bilingual handover contracts and digital signatures.
  - 📷 **Interactive QR Code Scanner:** Instant on-site asset auditing via camera scanner and QR barcode label generator.
- **Enterprise Confidentiality & Masking:** To safeguard internal VNTT company infrastructure, confidential IPs, serial numbers, and employee credentials have been securely masked (Enterprise Data Masking) in an isolated client-side sandbox.

👉 You can explore and test the live interactive demo right now at: [itam-demo.html](itam-demo.html) 🌐✨`;
            }
            return `**VNTT ITAM & EAM** (Hệ thống Quản lý Tài sản CNTT & Bản quyền Phần mềm Doanh nghiệp) là giải pháp toàn diện do anh **Nguyễn Viết Thành** thiết kế và triển khai thực tế 📦🚀:

- **Các tính năng nổi bật:**
  - 💻 **Quản trị vòng đời 550+ tài sản CNTT**: Quản lý tập trung Laptop, PC, Màn hình, Thiết bị mạng, chi tiết linh kiện (RAM, SSD, CPU, Serial, Năm cấp phát).
  - 🔄 **Tích hợp Microsoft Intune MDM & Graph API**: Tự động đồng bộ thiết bị qua đám mây Microsoft Graph, kiểm tra tuân thủ chính sách bảo mật (Compliance) và trạng thái mã hóa ổ đĩa BitLocker.
  - 📊 **Ma trận Quản trị Bản quyền Microsoft 365**: Theo dõi hạn mức sử dụng giấy phép (M365 Business Standard, Frontline F1, Windows 11 GGWA, Exchange Online P1), tránh lãng phí chi phí bản quyền.
  - 📋 **Bàn giao Combo & Biên bản bàn giao pháp lý**: Bàn giao trọn bộ thiết bị kèm hợp đồng in chuẩn form pháp lý với điều khoản bảo mật và khối chữ ký số.
  - 📷 **Quét mã QR Code bằng Camera**: Kiểm kê tài sản tại chỗ tức thì bằng camera hoặc in nhãn QR Code gắn lên thiết bị.
- **Tiêu chuẩn bảo mật doanh nghiệp**: Nhằm tuyệt đối bảo mật hạ tầng và dữ liệu nội bộ của công ty (VNTT), toàn bộ số Serial, IP mạng và thông tin nhân sự thực tế đã được mặt nạ hóa an toàn (Enterprise Data Masking) trong môi trường Live Demo Sandbox độc lập.

👉 Bạn có thể trải nghiệm trực tiếp đầy đủ các tính năng tại bản Demo Sandbox: [itam-demo.html](itam-demo.html) 🌐✨`;
        }

        // 6. Dự án trọng điểm: NetUptime Sentinel
        if (q.includes('netuptime') || q.includes('sentinel') || q.includes('giam sat') || q.includes('monitoring') || q.includes('noc')) {
            if (isEn) {
                return `**NetUptime Sentinel** is an enterprise-grade 24/7 network infrastructure & NOC monitoring platform architected and developed by **Nguyen Viet Thanh** 🚀:

- **Key Capabilities:**
  - 📡 **Multithreaded Raw Socket ICMP Engine:** Probes hundreds of network endpoints with sub-second response times.
  - 🌐 **Interactive SVG Topology Canvas:** Visual drag-and-drop network topology with animated traffic wires and instant failure detection.
  - 📊 **SNMP v2c/v3 Telemetry:** Real-time CPU, RAM, temperature, and uptime polling across Cisco and Sophos equipment.
  - 🚨 **Instant Multi-Channel Alerts:** Urgent incident notifications via Telegram Bot, SMTP Email, Zalo Webhook, and NOC sirens.
  - 🔐 **Microsoft 365 Entra ID SSO:** Enterprise single sign-on with strict Role-Based Access Control (Admin / Operator).
- **Enterprise Security Compliance:** To strictly protect VNTT corporate infrastructure, all production IPs and confidential configurations have been securely masked in this isolated demo sandbox.

👉 You can experience the full interactive live demo right now at: [netuptime-demo.html](netuptime-demo.html) 🌐✨`;
            }
            return `**NetUptime Sentinel** là hệ thống phần mềm giám sát hạ tầng mạng, trạm viễn thông (POP), máy chủ và camera 24/7 do chính anh **Nguyễn Viết Thành** nghiên cứu và phát triển 🚀:

- **Các tính năng nổi bật:**
  - 📡 **Động cơ Ping ICMP & Cổng dịch vụ bất đồng bộ**: Quét hàng trăm trạm mạng đa luồng với độ trễ tính bằng mili-giây.
  - 🌐 **Sơ đồ mạng động (Interactive Topology Canvas)**: Vẽ và kéo thả sơ đồ trạm, liên kết cáp quang/đồng, mô phỏng luồng dữ liệu và cảnh báo nhấp nháy trực quan.
  - 📊 **Giám sát phần cứng SNMP v2c/v3**: Đọc thông số CPU, RAM, Nhiệt độ và Uptime thực tế của Core Switch Cisco & Firewall Sophos.
  - 🚨 **Cảnh báo tức thì đa kênh**: Bắn alert khẩn cấp qua Telegram Bot, Email SMTP, Webhook Zalo và còi báo động NOC.
  - 🔐 **Xác thực Microsoft 365 Entra ID SSO**: Đăng nhập một chạm bảo mật cao và phân quyền Quản trị (Admin) / Giám sát (Operator).
- **Tiêu chuẩn bảo mật doanh nghiệp**: Để bảo mật thông tin hạ tầng nội bộ của công ty (VNTT), toàn bộ IP và cấu hình thực tế đã được mặt nạ hóa an toàn (Enterprise Security Masking).

👉 Bạn có thể trải nghiệm trực tiếp đầy đủ tính năng của hệ thống tại bản Demo Sandbox: [netuptime-demo.html](netuptime-demo.html) 🌐✨`;
        }

        // 6. Tính năng trang web: nhạc, lưu trữ, học tập, blog, admin
        if (q.includes('hoc tap') || q.includes('on tap') || q.includes('study') || q.includes('quiz') || q.includes('bai tap') || q.includes('80 cau') || q.includes('200 cau') || q.includes('61 cau') || q.includes('m365 sop')) {
            if (isEn) {
                return `Explore the **Interactive Study & Self-Assessment Hub** at [study.html](study.html) 🎓✨!\n\n- **3 Built-in Bilingual Study Decks (341 Questions total)**: **80 CNSF Security Questions**, **200 Networking/Firewall/System Interview & Ops Questions** (TCP/IP, OSPF, EIGRP, BGP, Palo Alto, Zscaler), and **61 Microsoft 365 Admin SOP Scenarios**.\n- **Upload PDF/TXT or paste your own study notes** to auto-generate quizzes, check answers, and get AI explanations whenever you get a question right or wrong! 🚀`;
            }
            return `Trang **Học Tập & Kiểm Tra Kiến Thức** đã sẵn sàng tại [study.html](study.html) 🎓✨!\n\n- Ôn luyện ngay **3 Bộ Đề Chuẩn Hóa Có Sẵn (Tổng 341 Câu Song Ngữ Anh – Việt)**: **80 Câu CNSF Security**, **200 Câu Mạng/Bảo Mật/Hệ Thống** (TCP/IP, OSPF, EIGRP, BGP, Palo Alto, Zscaler) và **61 Tình Huống Microsoft 365 Admin SOP** kèm giải thích đúng – sai chi tiết.\n- **Tải lên file PDF/TXT hoặc dán tài liệu riêng** để hệ thống tự động tạo câu hỏi kiểm tra định kỳ, chấm điểm tức thì và giải đáp cặn kẽ từng đáp án nhé! 🚀`;
        }
        if (q.includes('nhac') || q.includes('music')) {
            return `Trang nghe nhạc trực tuyến đã có sẵn trên Portfolio! Bạn có thể nhấn vào menu **Nghe nhạc** hoặc truy cập [music.html](music.html) để thưởng thức các bản nhạc chọn lọc nhé! 🎵🎧`;
        }
        if (q.includes('luu tru') || q.includes('storage') || q.includes('tai lieu')) {
            return `Khu vực kho lưu trữ tài liệu cá nhân có tại mục **Kho lưu trữ** hoặc [storage.html](storage.html). Tại đây lưu giữ các tài liệu và dự án quan trọng! 📁💾`;
        }
        if (q.includes('tin tuc') || q.includes('news') || q.includes('thava')) {
            if (isEn) {
                return `You can read the latest tech news at the **News** section: [Thava Tech News](https://thava-tech.thavatech.workers.dev) 📰✨`;
            }
            return `Bạn có thể cập nhật các tin tức công nghệ mới nhất tại mục **Tin tức**: [Thava Tech News](https://thava-tech.thavatech.workers.dev) 📰✨`;
        }

        return null;
    }

    // Hiển thị tin nhắn lên UI với format Markdown cơ bản
    function appendMessage(sender, text) {
        const messagesContainer = document.getElementById('aiChatMessages');
        const msgDiv = document.createElement('div');
        msgDiv.className = `ai-msg ai-msg-${sender}`;

        const formattedHtml = formatMarkdown(text);

        if (sender === 'bot') {
            msgDiv.innerHTML = `
                <div class="ai-msg-avatar"><i class="fas fa-robot"></i></div>
                <div class="ai-msg-bubble">${formattedHtml}</div>
            `;
        } else {
            msgDiv.innerHTML = `
                <div class="ai-msg-bubble">${escapeHtml(text)}</div>
            `;
        }

        messagesContainer.appendChild(msgDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    // Helper format Markdown an toàn và đẹp mắt
    function formatInlineMarkdown(text) {
        let out = text;
        // Bold: **text**
        out = out.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Italic: *text*
        out = out.replace(/\*(.*?)\*/g, '<em>$1</em>');
        // Inline code: `text`
        out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
        // Links: [text](url)
        out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
        return out;
    }

    function splitTableCells(line) {
        let trimmed = line.trim();
        if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
        if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
        return trimmed.split('|').map(cell => cell.trim());
    }

    function isTableSeparatorLine(line) {
        const t = (line || '').trim();
        return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(t) || /^\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(t);
    }

    function formatMarkdown(text) {
        if (!text) return '';
        const escaped = escapeHtml(text);
        const lines = escaped.split('\n');

        let inList = false;
        let htmlLines = [];

        const closeList = () => {
            if (inList) {
                htmlLines.push('</ul>');
                inList = false;
            }
        };

        for (let i = 0; i < lines.length; i++) {
            const trimmed = lines[i].trim();

            // Detect Markdown pipe table block (Header + Separator + Rows)
            if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
                closeList();
                const headers = splitTableCells(trimmed).map(c => `<th>${formatInlineMarkdown(c)}</th>`).join('');
                i += 2;
                const bodyRows = [];
                while (i < lines.length) {
                    const rowTrim = lines[i].trim();
                    if (!rowTrim || !rowTrim.includes('|')) {
                        i -= 1;
                        break;
                    }
                    const cells = splitTableCells(rowTrim).map(c => `<td>${formatInlineMarkdown(c)}</td>`).join('');
                    bodyRows.push(`<tr>${cells}</tr>`);
                    i++;
                }
                htmlLines.push(`<div class="ai-table-wrap"><table class="ai-md-table"><thead><tr>${headers}</tr></thead><tbody>${bodyRows.join('')}</tbody></table></div>`);
                continue;
            }

            if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                if (!inList) {
                    htmlLines.push('<ul>');
                    inList = true;
                }
                htmlLines.push(`<li>${formatInlineMarkdown(trimmed.substring(2))}</li>`);
            } else {
                closeList();
                if (/^#{1,4}\s+/.test(trimmed)) {
                    const headingText = trimmed.replace(/^#{1,4}\s+/, '');
                    htmlLines.push(`<p class="ai-md-heading">${formatInlineMarkdown(headingText)}</p>`);
                } else if (trimmed) {
                    htmlLines.push(`<p>${formatInlineMarkdown(trimmed)}</p>`);
                }
            }
        }
        closeList();

        return htmlLines.join('');
    }

    function escapeHtml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // 7. KHỞI CHẠY KHI TRANG SẴN SÀNG
    const bootAiBot = () => {
        initBotDOM();
        bindBotEvents();
        window.openAiJdMatcher = function () {
            openChatWindow();
            const jdDrawer = document.getElementById('aiJdDrawer');
            const jdTextarea = document.getElementById('aiJdTextarea');
            if (jdDrawer) jdDrawer.classList.add('open');
            if (jdTextarea) setTimeout(() => jdTextarea.focus(), 80);
        };
        window.evaluateJdLocallyForTest = function (jdText, enFlag) {
            return evaluateJdLocally(jdText, enFlag !== undefined ? enFlag : isEnglishPage);
        };
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootAiBot);
    } else {
        bootAiBot();
    }

})();
