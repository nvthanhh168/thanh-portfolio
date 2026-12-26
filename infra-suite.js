// Shared Enterprise Infrastructure Blueprint, Upgraded NetOps Terminal (Ctrl+K), and IT Engineer Toolkit
// Bilingual automatic support (VN / EN) for index.html & index-en.html
(function () {
    "use strict";

    const isEn = document.documentElement.lang === "en" || window.location.pathname.includes("-en");

    function escHtml(str) {
        return String(str == null ? "" : str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getCerts() {
        if (typeof window.getPortfolioCerts === "function") {
            const list = window.getPortfolioCerts();
            if (Array.isArray(list) && list.length > 0) return list;
        }
        try {
            const local = JSON.parse(localStorage.getItem("portfolio_certificates") || "[]");
            if (Array.isArray(local) && local.length > 0) return local;
        } catch (e) {}
        return [];
    }

    // =========================================================================
    // 1. SCOPED STYLES
    // =========================================================================
    const styleEl = document.createElement("style");
    styleEl.id = "infra-suite-styles";
    styleEl.textContent = `
        .bp-grid-bg {
            background-image:
                radial-gradient(rgba(56, 189, 248, 0.14) 1px, transparent 1px),
                linear-gradient(to right, rgba(30, 41, 59, 0.35) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(30, 41, 59, 0.35) 1px, transparent 1px);
            background-size: 24px 24px, 72px 72px, 72px 72px;
        }
        .bp-node {
            transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .bp-node:hover {
            transform: translateY(-3px);
        }
        .bp-node-active {
            border-color: rgba(56, 189, 248, 0.85) !important;
            box-shadow: 0 0 28px rgba(14, 165, 233, 0.22), inset 0 0 18px rgba(14, 165, 233, 0.08);
            background: rgba(15, 23, 42, 0.92) !important;
        }
        .bp-node-dim {
            opacity: 0.42;
            filter: saturate(0.6);
        }
        @keyframes bpPacketMove {
            0% { background-position: 0% 50%; opacity: 0.55; }
            50% { background-position: 100% 50%; opacity: 1; }
            100% { background-position: 0% 50%; opacity: 0.55; }
        }
        .bp-flow-line {
            background: linear-gradient(90deg, rgba(14,165,233,0.15), rgba(56,189,248,0.95), rgba(16,185,129,0.9), rgba(99,102,241,0.15));
            background-size: 200% 100%;
            animation: bpPacketMove 2.2s linear infinite;
        }
        #terminal-output::-webkit-scrollbar,
        #tkPortTableWrap::-webkit-scrollbar {
            width: 6px;
        }
        #terminal-output::-webkit-scrollbar-thumb,
        #tkPortTableWrap::-webkit-scrollbar-thumb {
            background: rgba(100, 116, 139, 0.45);
            border-radius: 9999px;
        }
    `;
    document.head.appendChild(styleEl);

    // =========================================================================
    // 2. IPV4 SUBNET CALCULATOR ENGINE (SHARED BETWEEN CLI & IT TOOLKIT)
    // =========================================================================
    function intToIp(num) {
        const n = num >>> 0;
        return [
            (n >>> 24) & 255,
            (n >>> 16) & 255,
            (n >>> 8) & 255,
            n & 255
        ].join(".");
    }

    function intToBinary(num) {
        const n = num >>> 0;
        return [24, 16, 8, 0]
            .map(s => ((n >>> s) & 255).toString(2).padStart(8, "0"))
            .join(".");
    }

    function classifyIp(ipInt) {
        const o1 = (ipInt >>> 24) & 255;
        const o2 = (ipInt >>> 16) & 255;
        const isPrivate =
            o1 === 10 ||
            (o1 === 172 && o2 >= 16 && o2 <= 31) ||
            (o1 === 192 && o2 === 168);
        const isCgnat = o1 === 100 && o2 >= 64 && o2 <= 127;
        const isLoopback = o1 === 127;

        let cls = "A";
        if (o1 >= 128 && o1 <= 191) cls = "B";
        else if (o1 >= 192 && o1 <= 223) cls = "C";
        else if (o1 >= 224 && o1 <= 239) cls = "D (Multicast)";
        else if (o1 >= 240) cls = "E (Reserved)";

        let scope = isEn ? "Public Internet" : "Public Internet";
        if (isPrivate) scope = "Private (RFC 1918)";
        else if (isLoopback) scope = "Loopback (127.0.0.0/8)";
        else if (isCgnat) scope = "Shared CGNAT (RFC 6598)";
        else if (o1 === 169 && o2 === 254) scope = "APIPA Link-Local";

        return { ipClass: cls, scope };
    }

    function calcSubnet(inputStr) {
        const clean = String(inputStr || "").trim();
        const m = clean.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*\/\s*(\d{1,2})$/);
        if (!m) {
            return { error: isEn ? "Invalid format. Example: 192.168.10.50/24" : "Sai định dạng. Ví dụ hợp lệ: 192.168.10.50/24" };
        }
        const octets = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
        const cidr = Number(m[5]);
        if (octets.some(o => o < 0 || o > 255) || cidr < 0 || cidr > 32) {
            return { error: isEn ? "IP octets (0-255) or CIDR (/0-/32) out of range." : "Giá trị IP (0-255) hoặc CIDR (/0-/32) không hợp lệ." };
        }

        const ipInt = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
        const maskInt = cidr === 0 ? 0 : ((0xffffffff << (32 - cidr)) >>> 0);
        const wildcardInt = (~maskInt) >>> 0;
        const netInt = (ipInt & maskInt) >>> 0;
        const bcastInt = (netInt | wildcardInt) >>> 0;
        const totalAddrs = Math.pow(2, 32 - cidr);

        let usableHosts, firstIp, lastIp;
        if (cidr === 32) {
            usableHosts = 1;
            firstIp = intToIp(netInt);
            lastIp = intToIp(netInt);
        } else if (cidr === 31) {
            usableHosts = 2;
            firstIp = intToIp(netInt);
            lastIp = intToIp(bcastInt);
        } else {
            usableHosts = Math.max(0, totalAddrs - 2);
            firstIp = intToIp((netInt + 1) >>> 0);
            lastIp = intToIp((bcastInt - 1) >>> 0);
        }

        const meta = classifyIp(ipInt);
        return {
            input: `${octets.join(".")}/${cidr}`,
            cidr,
            network: intToIp(netInt),
            broadcast: intToIp(bcastInt),
            netmask: intToIp(maskInt),
            wildcard: intToIp(wildcardInt),
            firstUsable: firstIp,
            lastUsable: lastIp,
            totalAddresses: totalAddrs,
            usableHosts,
            binaryMask: intToBinary(maskInt),
            ipClass: meta.ipClass,
            scope: meta.scope
        };
    }

    // =========================================================================
    // 3. INTERACTIVE INFRASTRUCTURE BLUEPRINT
    // =========================================================================
    const BLUEPRINT_NODES = [
        {
            id: "wan",
            step: "01",
            icon: "fa-globe",
            accent: "amber",
            shortVN: "Edge & Multi-WAN",
            shortEN: "Edge & Multi-WAN",
            titleVN: "Cân Bằng Tải Đa WAN & SD-WAN (Peplink)",
            titleEN: "Multi-WAN & SD-WAN Edge (Peplink)",
            layerVN: "Tầng Biên Internet · Unbreakable Connectivity",
            layerEN: "Edge Connectivity Layer · Multi-WAN Resilience",
            kpiVN: "Multi-ISP Bonding · < 1s Hot Failover",
            kpiEN: "Multi-ISP Bonding · < 1s Hot Failover",
            summaryVN: "Hợp nhất nhiều đường truyền FTTH / Leased Line cho trụ sở và chi nhánh. Đảm bảo VoIP, hệ thống ERP và kết nối cloud không bị gián đoạn khi 1 line ISP gặp sự cố.",
            summaryEN: "Aggregates multiple ISP uplinks and LTE/5G links with SpeedFusion VPN bonding so branch operations, VoIP, and cloud workloads survive single-carrier outages.",
            techs: ["Peplink Balance / MAX", "SpeedFusion Bonding", "WAN Smoothing", "Hot Failover", "InControl2 Cloud", "BGP / Policy Routing"],
            certIds: ["peplink-engineer", "peplink-associate", "peplink-sales"],
            expVN: [
                "Thiết kế cân bằng tải đa WAN và dự phòng nóng tự động chuyển mạch giữa các ISP doanh nghiệp.",
                "Tối ưu lưu lượng ưu tiên (QoS) cho họp trực tuyến, hệ thống Kho vận (WMS) và VPN về Datacenter."
            ],
            expEN: [
                "Engineered active-active multi-WAN load balancing and sub-second failover across branch offices.",
                "Configured traffic steering and QoS prioritization for ERP/WMS workloads and inter-branch voice."
            ]
        },
        {
            id: "firewall",
            step: "02",
            icon: "fa-fire",
            accent: "rose",
            shortVN: "NGFW & Zero-Trust",
            shortEN: "NGFW & Zero-Trust",
            titleVN: "Tường Lửa Thế Hệ Mới & Bảo Mật Biên (Fortinet / Sophos)",
            titleEN: "Next-Gen Firewall & Zero-Trust Security (Fortinet / Sophos)",
            layerVN: "Tầng Kiểm Soát An Ninh Mạng & VPN",
            layerEN: "Perimeter Defense, IPS & Zero-Trust Gateway",
            kpiVN: "DPI · IPS/IDS · Site-to-Site IPsec VPN",
            kpiEN: "DPI · IPS/IDS · Site-to-Site IPsec VPN",
            summaryVN: "Phân tách vùng mạng an toàn (LAN / DMZ / Server / Guest / IoT), lọc gói tin chuyên sâu (DPI), ngăn chặn xâm nhập IPS/IDS và kết nối VPN mã hóa về hệ thống lõi.",
            summaryEN: "Enforces zone segmentation (LAN / DMZ / Server / Guest), deep packet inspection, IPS/IDS threat mitigation, encrypted IPsec VPN tunnels, and Zero-Trust access.",
            techs: ["FortiGate Security Fabric", "Sophos XGS Firewall", "IPS / IDS & Web Filtering", "Sophos Email Anti-Phishing", "Zero-Trust ZTNA", "SSL/IPsec VPN"],
            certIds: ["fortinet-nse3", "sophos-ct80", "sophos-ct45", "sophos-ct55", "redteam-cnsf", "hackviser-core"],
            expVN: [
                "Cấu hình chính sách tường lửa theo nguyên tắc Đặc quyền tối thiểu (Least Privilege) và nhật ký audit truy cập.",
                "Triển khai đường hầm VPN Site-to-Site & Remote Access SSL-VPN kèm MFA bảo vệ tài nguyên nội bộ."
            ],
            expEN: [
                "Implemented least-privilege firewall rulebases with application control, IPS inspection, and DMZ isolation.",
                "Deployed resilient Site-to-Site IPsec tunnels and MFA-protected Remote SSL-VPN for distributed teams."
            ]
        },
        {
            id: "switching",
            step: "03",
            icon: "fa-network-wired",
            accent: "sky",
            shortVN: "Core Switch & Wi-Fi",
            shortEN: "Core Switch & Wi-Fi",
            titleVN: "Mạng Lõi L3, VLAN & Wi-Fi Doanh Nghiệp (Omada · Cisco · Aruba)",
            titleEN: "Core L3 Switching, VLAN & Enterprise Wi-Fi (Omada · Cisco · Aruba)",
            layerVN: "Tầng Phân Phối Nội Bộ & Không Dây SDN",
            layerEN: "Core Distribution & SDN Wireless Fabric",
            kpiVN: "OSPF / VLAN Trunking · 802.11k/v/r Roaming",
            kpiEN: "OSPF / VLAN Trunking · 802.11k/v/r Roaming",
            summaryVN: "Quy hoạch định tuyến L3, tách broadcast domain theo VLAN (Nhân sự, Kế toán, Server, Camera, Guest), chống loop STP/RSTP và quản trị Wi-Fi mật độ cao qua SDN.",
            summaryEN: "Architects L3 inter-VLAN routing, isolated broadcast domains for corporate/CCTV/IoT segments, spanning-tree loop protection, and high-density seamless roaming Wi-Fi.",
            techs: ["Cisco IOS / Aruba Switch", "TP-Link Omada SDN", "VLAN & 802.1Q Trunk", "OSPF / EIGRP / LACP", "802.11k/v/r Seamless Roaming", "DHCP Snooping & ACL"],
            certIds: ["omada-rs", "omada-wireless", "sophos-ct90"],
            expVN: [
                "Triển khai hạ tầng LAN/Wi-Fi đa chi nhánh tại VNTT, Sunflower Media, Srithai và dự án kho vận Linfox.",
                "Khảo sát phủ sóng RF kho hàng & văn phòng lớn, tối ưu chuyển vùng liền mạch cho thiết bị quét mã vạch WMS."
            ],
            expEN: [
                "Delivered multi-branch LAN/Wi-Fi deployments across VNTT, Sunflower Media, Srithai, and Linfox Logistics.",
                "Conducted warehouse/office RF tuning and seamless roaming for mission-critical handheld scanners."
            ]
        },
        {
            id: "identity",
            step: "04",
            icon: "fa-server",
            accent: "indigo",
            shortVN: "M365 · AD · Endpoint",
            shortEN: "M365 · AD · Endpoint",
            titleVN: "Định Danh Tập Trung, Cloud Microsoft 365 & Bảo Mật Máy Trạm",
            titleEN: "Identity, Microsoft 365 Cloud & Endpoint Protection",
            layerVN: "Tầng Máy Chủ, Định Danh & Điểm Cuối",
            layerEN: "Identity, Hybrid Cloud & Endpoint Layer",
            kpiVN: "Entra ID SSO · Intune MDM · Kaspersky XDR",
            kpiEN: "Entra ID SSO · Intune MDM · Kaspersky XDR",
            summaryVN: "Đồng bộ Active Directory (AD DS) lên Microsoft Entra ID, quản trị Microsoft 365 (Exchange, Teams, SharePoint, CA/MFA), đẩy policy qua Intune MDM và bảo vệ toàn bộ máy trạm/server.",
            summaryEN: "Unifies on-prem Active Directory with Microsoft Entra ID SSO, governs Microsoft 365 collaboration, enforces BitLocker/compliance via Intune MDM, and secures endpoints/servers.",
            techs: ["Active Directory & GPO", "Microsoft 365 & Entra ID", "Microsoft Intune MDM", "Conditional Access & MFA", "Kaspersky Endpoint & Server", "Sophos Intercept XDR"],
            certIds: ["kaspersky-kesm", "kaspersky-ksws", "sophos-ct15"],
            expVN: [
                "Vận hành chuẩn hóa 61 quy trình M365 Admin SOP (Onboarding/Offboarding, Exchange Mail Flow, DLP, RBAC).",
                "Triển khai Kaspersky Endpoint Security, Kaspersky Security for Windows Server và giám sát mã hóa BitLocker."
            ],
            expEN: [
                "Standardized 61 enterprise M365 Admin SOPs (Lifecycle governance, Exchange security, DLP, Entra RBAC).",
                "Deployed Kaspersky Endpoint & Windows Server protection alongside automated Intune BitLocker compliance."
            ]
        },
        {
            id: "monitoring",
            step: "05",
            icon: "fa-satellite-dish",
            accent: "emerald",
            shortVN: "NetUptime & ITAM",
            shortEN: "NetUptime & ITAM",
            titleVN: "Giám Sát Hạ Tầng 24/7 & Quản Trị Tài Sản (Flagship Projects)",
            titleEN: "24/7 NOC Monitoring & Enterprise Asset Governance (Flagship)",
            layerVN: "Tầng Quan Sát, Cảnh Báo Tức Thì & Quản Trị Tài Sản",
            layerEN: "Observability, Real-Time Alerting & Governance",
            kpiVN: "550+ Assets Tracked · < 3s Anomaly Detection",
            kpiEN: "550+ Assets Tracked · < 3s Anomaly Detection",
            summaryVN: "Tự phát triển 2 nền tảng vận hành thực tế: NetUptime Sentinel (giám sát Raw ICMP/SNMP, vẽ sơ đồ trạm động, cảnh báo Telegram/Zalo) và VNTT ITAM (đồng bộ Intune/M365 & quét QR tài sản).",
            summaryEN: "Built two in-house platforms: NetUptime Sentinel (real-time ICMP/SNMP monitoring, live topology canvas, Telegram/Zalo alerts) and VNTT ITAM (Intune sync, M365 license pool, QR audits).",
            techs: ["Raw Socket ICMP & SNMP v3", "Microsoft Graph API", "Live Topology Canvas", "Telegram / Email / Zalo Bot", "M365 License Matrix", "QR Code Handover"],
            certIds: [],
            demos: [
                { labelVN: "Mở Demo NetUptime Sentinel", labelEN: "Launch NetUptime Demo", href: "netuptime-demo.html", color: "sky" },
                { labelVN: "Mở Demo VNTT ITAM", labelEN: "Launch VNTT ITAM Demo", href: "itam-demo.html", color: "emerald" }
            ],
            expVN: [
                "Theo dõi liên tục các trạm POP, Switch, Firewall, Camera, máy chấm công 24/7 và phát hiện sự cố mất kết nối tức thời.",
                "Quản trị vòng đời tập trung 550+ thiết bị CNTT và kiểm soát hạn mức bản quyền M365 theo chuẩn doanh nghiệp."
            ],
            expEN: [
                "Continuously monitors POP sites, core switches, firewalls, cameras, and biometric terminals with instant multi-channel alerts.",
                "Governs 550+ IT hardware lifecycles and M365 license allocations with enterprise audit reporting."
            ]
        }
    ];

    const FLOW_SCENARIOS = [
        {
            id: "all",
            labelVN: "🌐 Toàn bộ kiến trúc (5 lớp)",
            labelEN: "🌐 Full 5-Layer Stack",
            activeNodes: ["wan", "firewall", "switching", "identity", "monitoring"],
            descVN: "Tổng thể hệ thống hạ tầng doanh nghiệp từ đường truyền đa WAN ngoài biên tới quản trị vận hành 24/7.",
            descEN: "End-to-end enterprise stack from multi-WAN internet edge to 24/7 observability & governance."
        },
        {
            id: "vpn",
            labelVN: "🔐 Luồng Chi nhánh → VPN Firewall",
            labelEN: "🔐 Branch → SD-WAN & VPN Flow",
            activeNodes: ["wan", "firewall", "switching"],
            descVN: "Gói tin từ chi nhánh đi qua Peplink SpeedFusion, được kiểm tra bởi Fortinet/Sophos IPS trước khi vào Core VLAN nội bộ.",
            descEN: "Branch traffic traverses Peplink SpeedFusion bonding, undergoes Fortinet/Sophos NGFW inspection, and enters isolated internal VLANs."
        },
        {
            id: "zerotrust",
            labelVN: "🛡️ Luồng Xác thực & Endpoint",
            labelEN: "🛡️ Identity & Endpoint Flow",
            activeNodes: ["switching", "firewall", "identity"],
            descVN: "Máy trạm kiểm tra trạng thái Compliance (Intune/Kaspersky) & Entra ID Conditional Access MFA trước khi truy cập dữ liệu M365/Server.",
            descEN: "Endpoints verify Intune/Kaspersky health & Entra ID Conditional Access MFA before unlocking M365 or AD Server resources."
        },
        {
            id: "ops",
            labelVN: "📡 Luồng Giám sát & Cảnh báo 24/7",
            labelEN: "📡 24/7 Telemetry & Alert Flow",
            activeNodes: ["wan", "switching", "identity", "monitoring"],
            descVN: "NetUptime & ITAM thu thập ICMP, SNMP v3 và Intune Graph API theo thời gian thực để bắn cảnh báo sự cố & đồng bộ tài sản.",
            descEN: "NetUptime & ITAM continuously poll ICMP, SNMP v3, and Microsoft Graph telemetry for instant alerting and lifecycle sync."
        }
    ];

    function mountBlueprint() {
        const root = document.getElementById("infraBlueprintRoot");
        if (!root) return;

        let selectedNodeId = "firewall";
        let selectedFlowId = "all";

        function accentClasses(accent) {
            const map = {
                amber: { text: "text-amber-400", bg: "bg-amber-500/15", border: "border-amber-500/35", pill: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
                rose: { text: "text-rose-400", bg: "bg-rose-500/15", border: "border-rose-500/35", pill: "bg-rose-500/15 text-rose-300 border-rose-500/30" },
                sky: { text: "text-sky-400", bg: "bg-sky-500/15", border: "border-sky-500/35", pill: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
                indigo: { text: "text-indigo-400", bg: "bg-indigo-500/15", border: "border-indigo-500/35", pill: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30" },
                emerald: { text: "text-emerald-400", bg: "bg-emerald-500/15", border: "border-emerald-500/35", pill: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" }
            };
            return map[accent] || map.sky;
        }

        function renderBlueprint() {
            const flow = FLOW_SCENARIOS.find(f => f.id === selectedFlowId) || FLOW_SCENARIOS[0];
            const activeNode = BLUEPRINT_NODES.find(n => n.id === selectedNodeId) || BLUEPRINT_NODES[0];
            const ac = accentClasses(activeNode.accent);
            const allCerts = getCerts();
            const linkedCerts = activeNode.certIds
                .map(cid => allCerts.find(c => c.id === cid))
                .filter(Boolean);

            root.innerHTML = `
                <div class="glass-card rounded-3xl p-5 sm:p-8 border border-sky-500/25 bp-grid-bg relative overflow-hidden">
                    <!-- Top Header & Flow Switcher -->
                    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 pb-5 border-b border-slate-800/80">
                        <div>
                            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-400 text-[11px] font-terminal uppercase tracking-widest mb-2">
                                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                                ${isEn ? "Interactive Architecture Blueprint" : "Sơ Đồ Kiến Trúc Hạ Tầng Tương Tác"}
                            </div>
                            <h3 class="text-xl sm:text-2xl font-bold text-white">
                                ${isEn ? "Enterprise Stack Map · Click any layer to inspect" : "Bản Đồ Hạ Tầng Doanh Nghiệp · Chạm từng lớp để xem chi tiết"}
                            </h3>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            ${FLOW_SCENARIOS.map(f => {
                                const isSel = f.id === selectedFlowId;
                                return `<button type="button" data-bp-flow="${f.id}" class="px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer border ${isSel ? "bg-sky-500 text-white border-sky-400 shadow-lg shadow-sky-500/25" : "bg-slate-900/80 text-slate-300 border-slate-700 hover:border-sky-500/50 hover:text-white"}">${isEn ? f.labelEN : f.labelVN}</button>`;
                            }).join("")}
                        </div>
                    </div>

                    <!-- Flow Narrative Strip -->
                    <div class="mb-6 px-4 py-2.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center gap-2.5 text-xs text-slate-300">
                        <i class="fas fa-route text-sky-400 shrink-0"></i>
                        <span>${isEn ? flow.descEN : flow.descVN}</span>
                    </div>

                    <!-- 5 Interactive Topology Nodes Pipeline -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-7 relative">
                        ${BLUEPRINT_NODES.map((node, i) => {
                            const nc = accentClasses(node.accent);
                            const isSelected = node.id === selectedNodeId;
                            const inFlow = flow.activeNodes.includes(node.id);
                            return `
                            <div class="relative flex flex-col">
                                <button type="button" data-bp-node="${node.id}" class="bp-node text-left w-full h-full rounded-2xl p-4 bg-slate-900/85 border ${isSelected ? "bp-node-active" : "border-slate-800 hover:border-slate-600"} ${!inFlow ? "bp-node-dim" : ""} cursor-pointer relative overflow-hidden">
                                    <div class="flex items-center justify-between gap-2 mb-3">
                                        <span class="w-10 h-10 rounded-xl ${nc.bg} ${nc.text} border ${nc.border} flex items-center justify-center text-base shrink-0">
                                            <i class="fas ${node.icon}"></i>
                                        </span>
                                        <span class="text-[11px] font-terminal px-2 py-0.5 rounded-md bg-slate-950/90 text-slate-400 border border-slate-800">LAYER ${node.step}</span>
                                    </div>
                                    <div class="text-sm font-bold text-white mb-1">${isEn ? node.shortEN : node.shortVN}</div>
                                    <div class="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">${isEn ? node.kpiEN : node.kpiVN}</div>
                                    ${isSelected ? `<div class="mt-2.5 text-[10px] font-terminal text-sky-400 flex items-center gap-1"><i class="fas fa-caret-right"></i> ${isEn ? "Inspecting" : "Đang xem"}</div>` : ""}
                                </button>
                                ${i < BLUEPRINT_NODES.length - 1 ? `
                                <div class="hidden lg:flex items-center justify-center absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                                    <span class="w-4 h-1 rounded-full ${inFlow && flow.activeNodes.includes(BLUEPRINT_NODES[i + 1].id) ? "bp-flow-line" : "bg-slate-800"}"></span>
                                </div>` : ""}
                            </div>`;
                        }).join("")}
                    </div>

                    <!-- Node Inspector Panel -->
                    <div class="rounded-2xl p-5 sm:p-6 bg-slate-950/85 border border-slate-800/90 shadow-inner">
                        <div class="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 mb-5 border-b border-slate-800">
                            <div class="flex items-start gap-4">
                                <div class="w-12 h-12 rounded-2xl ${ac.bg} ${ac.text} border ${ac.border} flex items-center justify-center text-xl shrink-0">
                                    <i class="fas ${activeNode.icon}"></i>
                                </div>
                                <div>
                                    <div class="text-[11px] font-terminal uppercase tracking-wider ${ac.text} mb-1">${isEn ? activeNode.layerEN : activeNode.layerVN}</div>
                                    <h4 class="text-lg sm:text-xl font-bold text-white">${isEn ? activeNode.titleEN : activeNode.titleVN}</h4>
                                </div>
                            </div>
                            <div class="flex flex-wrap gap-2 shrink-0">
                                <button type="button" data-open-toolkit="subnet" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-sky-500 text-sky-300 hover:text-white text-xs font-semibold border border-sky-500/30 transition cursor-pointer flex items-center gap-1.5">
                                    <i class="fas fa-tools"></i> ${isEn ? "Open IT Toolkit" : "Mở IT Toolkit"}
                                </button>
                                <button type="button" data-open-cli="show certs" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-500 text-emerald-400 hover:text-white text-xs font-semibold border border-emerald-500/30 transition cursor-pointer flex items-center gap-1.5">
                                    <i class="fas fa-terminal"></i> ${isEn ? "CLI (Ctrl+K)" : "Chạy CLI (Ctrl+K)"}
                                </button>
                            </div>
                        </div>

                        <p class="text-sm text-slate-300 leading-relaxed mb-5">${isEn ? activeNode.summaryEN : activeNode.summaryVN}</p>

                        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            <!-- Left: Technologies & Real-world Deployment -->
                            <div class="space-y-4">
                                <div>
                                    <div class="text-xs font-terminal uppercase tracking-wider text-slate-400 mb-2">
                                        <i class="fas fa-microchip text-sky-400 mr-1"></i> ${isEn ? "Technologies & Protocols" : "Công nghệ & Giao thức áp dụng"}
                                    </div>
                                    <div class="flex flex-wrap gap-1.5">
                                        ${activeNode.techs.map(t => `<span class="px-2.5 py-1 rounded-lg text-xs font-terminal bg-slate-900 border border-slate-700 text-slate-200">${escHtml(t)}</span>`).join("")}
                                    </div>
                                </div>
                                <div>
                                    <div class="text-xs font-terminal uppercase tracking-wider text-slate-400 mb-2">
                                        <i class="fas fa-briefcase text-emerald-400 mr-1"></i> ${isEn ? "Production Experience" : "Kinh nghiệm thực chiến"}
                                    </div>
                                    <ul class="space-y-2 text-xs sm:text-sm text-slate-300">
                                        ${(isEn ? activeNode.expEN : activeNode.expVN).map(item => `
                                        <li class="flex items-start gap-2">
                                            <i class="fas fa-check-circle text-emerald-400 mt-1 text-xs shrink-0"></i>
                                            <span>${escHtml(item)}</span>
                                        </li>`).join("")}
                                    </ul>
                                </div>
                            </div>

                            <!-- Right: Linked Certifications or Live Demos -->
                            <div class="space-y-3">
                                ${linkedCerts.length > 0 ? `
                                <div class="text-xs font-terminal uppercase tracking-wider text-slate-400">
                                    <i class="fas fa-certificate text-amber-400 mr-1"></i> ${isEn ? `Verified Certifications (${linkedCerts.length}) · Click to view` : `Chứng chỉ liên quan (${linkedCerts.length}) · Bấm để phóng to`}
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    ${linkedCerts.map(c => {
                                        const cTitle = isEn ? (c.titleEN || c.title) : (c.titleVN || c.title);
                                        return `
                                        <button type="button" data-bp-cert="${escHtml(c.id)}" class="text-left p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/45 transition flex items-center gap-2.5 cursor-pointer group">
                                            <img src="${escHtml(c.img)}" alt="" class="w-10 h-7 object-cover rounded border border-slate-700 shrink-0" />
                                            <div class="min-w-0">
                                                <div class="text-[11px] font-bold text-white group-hover:text-emerald-400 truncate">${escHtml(cTitle)}</div>
                                                <div class="text-[10px] font-terminal text-slate-400 truncate">${escHtml(c.issuer || "")}</div>
                                            </div>
                                        </button>`;
                                    }).join("")}
                                </div>` : ""}

                                ${activeNode.demos ? `
                                <div class="text-xs font-terminal uppercase tracking-wider text-slate-400">
                                    <i class="fas fa-rocket text-sky-400 mr-1"></i> ${isEn ? "Interactive Sandbox Demos" : "Trải Nghiệm Live Demo Sandbox"}
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    ${activeNode.demos.map(d => {
                                        const demoCls = d.color === "emerald"
                                            ? "bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-white border-emerald-500/35"
                                            : "bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-white border-sky-500/35";
                                        return `
                                    <a href="${escHtml(d.href)}" target="_blank" class="p-3.5 rounded-xl ${demoCls} border font-semibold text-xs flex items-center justify-between transition">
                                        <span>${isEn ? d.labelEN : d.labelVN}</span>
                                        <i class="fas fa-external-link-alt"></i>
                                    </a>`;
                                    }).join("")}
                                </div>` : ""}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        root.addEventListener("click", (e) => {
            const nodeBtn = e.target.closest("[data-bp-node]");
            if (nodeBtn) {
                selectedNodeId = nodeBtn.dataset.bpNode;
                renderBlueprint();
                return;
            }
            const flowBtn = e.target.closest("[data-bp-flow]");
            if (flowBtn) {
                selectedFlowId = flowBtn.dataset.bpFlow;
                const f = FLOW_SCENARIOS.find(x => x.id === selectedFlowId);
                if (f && f.activeNodes.length > 0 && !f.activeNodes.includes(selectedNodeId)) {
                    selectedNodeId = f.activeNodes[0];
                }
                renderBlueprint();
                return;
            }
            const certBtn = e.target.closest("[data-bp-cert]");
            if (certBtn && typeof window.openCertModal === "function") {
                window.openCertModal(certBtn.dataset.bpCert);
                return;
            }
            const tkBtn = e.target.closest("[data-open-toolkit]");
            if (tkBtn) {
                openToolkit(tkBtn.dataset.openToolkit || "subnet");
                return;
            }
            const cliBtn = e.target.closest("[data-open-cli]");
            if (cliBtn) {
                openTerminalWithCommand(cliBtn.dataset.openCli);
            }
        });

        renderBlueprint();
        window.refreshBlueprintCerts = renderBlueprint;
    }

    // =========================================================================
    // 4. IT ENGINEER TOOLKIT MODAL (SUBNET / PORTS / PASSWORD)
    // =========================================================================
    const PORTS_DATA = [
        { port: "20 / 21", proto: "TCP", service: "FTP", cat: "webmail", noteVN: "Truyền file không mã hóa (nên thay bằng SFTP 22).", noteEN: "Unencrypted file transfer (prefer SFTP over 22)." },
        { port: "22", proto: "TCP", service: "SSH / SCP / SFTP", cat: "security", noteVN: "Quản trị dòng lệnh Linux/Switch/Router bảo mật mã hóa.", noteEN: "Encrypted CLI administration & secure file copy." },
        { port: "23", proto: "TCP", service: "Telnet", cat: "security", noteVN: "Quản trị clear-text không an toàn — cần chặn trên Firewall.", noteEN: "Plaintext CLI (legacy/insecure — disable in production)." },
        { port: "25", proto: "TCP", service: "SMTP Relay", cat: "webmail", noteVN: "Chuyển tiếp Mail giữa các Mail Server / Exchange Edge.", noteEN: "Mail routing between SMTP servers / Exchange relays." },
        { port: "53", proto: "UDP / TCP", service: "DNS", cat: "infra", noteVN: "Phân giải tên miền (UDP cho truy vấn, TCP cho Zone Transfer).", noteEN: "Name resolution (UDP queries; TCP for zone transfers & large responses)." },
        { port: "67 / 68", proto: "UDP", service: "DHCP", cat: "infra", noteVN: "Cấp phát IP động tự động (67 Server, 68 Client).", noteEN: "Dynamic IP leasing (67 server listener, 68 client)." },
        { port: "80", proto: "TCP", service: "HTTP", cat: "webmail", noteVN: "Web không mã hóa (nên chuyển hướng sang HTTPS 443).", noteEN: "Unencrypted web traffic (redirect to HTTPS 443)." },
        { port: "88", proto: "TCP / UDP", service: "Kerberos", cat: "m365", noteVN: "Xác thực cốt lõi trong Microsoft Active Directory (AD DS).", noteEN: "Core Active Directory Domain authentication ticket service." },
        { port: "123", proto: "UDP", service: "NTP", cat: "infra", noteVN: "Đồng bộ thời gian cho DC, Firewall, Switch và log chứng chỉ.", noteEN: "Network clock synchronization (critical for AD/logs/TLS)." },
        { port: "135", proto: "TCP", service: "MS-RPC", cat: "m365", noteVN: "Remote Procedure Call của Windows Server / AD replication.", noteEN: "Microsoft RPC endpoint mapper for AD & WMI." },
        { port: "161 / 162", proto: "UDP", service: "SNMP v2c / v3", cat: "infra", noteVN: "Giám sát thiết bị mạng & gửi Trap cảnh báo về NetUptime.", noteEN: "Device polling (161) & asynchronous Alert Traps (162)." },
        { port: "179", proto: "TCP", service: "BGP", cat: "infra", noteVN: "Định tuyến liên vùng AS giữa ISP / Data Center / Multi-WAN.", noteEN: "Autonomous System routing protocol over TCP." },
        { port: "389", proto: "TCP / UDP", service: "LDAP", cat: "m365", noteVN: "Truy vấn danh bạ Active Directory (nên nâng cấp LDAPS 636).", noteEN: "Active Directory directory queries (prefer LDAPS 636)." },
        { port: "443", proto: "TCP / UDP", service: "HTTPS / Graph API / Teams", cat: "webmail", noteVN: "Web SSL/TLS, REST API, Microsoft Graph & Entra ID SSO.", noteEN: "TLS web traffic, M365 Graph API & SSL VPN portals." },
        { port: "445", proto: "TCP", service: "SMB / CIFS", cat: "m365", noteVN: "Chia sẻ File Server & SYSVOL GPO trong Windows (chặn ra Internet!).", noteEN: "Windows File Shares & GPO SYSVOL (block externally!)." },
        { port: "500 / 4500", proto: "UDP", service: "IPsec IKEv2 / NAT-T", cat: "security", noteVN: "Thiết lập đường hầm VPN Site-to-Site Fortinet / Sophos / Peplink.", noteEN: "IKE key exchange (500) & NAT-Traversal (4500) for IPsec VPN." },
        { port: "514", proto: "UDP", service: "Syslog", cat: "security", noteVN: "Gửi log tập trung từ Firewall / Switch về SIEM hoặc Syslog Server.", noteEN: "Centralized firewall, switch & server event logging." },
        { port: "587", proto: "TCP", service: "SMTP Submission (TLS)", cat: "webmail", noteVN: "Gửi Email từ Client / Ứng dụng qua Exchange Online (STARTTLS).", noteEN: "Authenticated encrypted mail submission (STARTTLS)." },
        { port: "636", proto: "TCP", service: "LDAPS (LDAP over TLS)", cat: "m365", noteVN: "Truy vấn Active Directory được mã hóa chứng chỉ SSL/TLS.", noteEN: "TLS-encrypted Active Directory LDAP authentication." },
        { port: "993", proto: "TCP", service: "IMAPS", cat: "webmail", noteVN: "Nhận thư điện tử đồng bộ hộp thư có mã hóa SSL/TLS.", noteEN: "Encrypted IMAP mailbox retrieval." },
        { port: "1812 / 1813", proto: "UDP", service: "RADIUS Auth / Acct", cat: "security", noteVN: "Xác thực Wi-Fi Enterprise 802.1X & VPN vào NPS / AD.", noteEN: "802.1X enterprise Wi-Fi & VPN user authentication." },
        { port: "3389", proto: "TCP / UDP", service: "RDP (Remote Desktop)", cat: "m365", noteVN: "Điều khiển máy chủ Windows từ xa (chỉ mở qua VPN/Zero-Trust).", noteEN: "Windows remote administration (restrict behind VPN/ZTNA)." },
        { port: "5985 / 5986", proto: "TCP", service: "WinRM (HTTP / HTTPS)", cat: "m365", noteVN: "PowerShell Remoting & Ansible quản trị tự động Windows Server.", noteEN: "PowerShell remote management & Windows Server automation." },
        { port: "10443", proto: "TCP", service: "FortiGate SSL-VPN", cat: "security", noteVN: "Cổng mặc định thường dùng cho FortiGate Remote SSL-VPN.", noteEN: "Common custom portal port for Fortinet SSL-VPN access." },
        { port: "51820", proto: "UDP", service: "WireGuard VPN", cat: "security", noteVN: "Giao thức VPN hiệu năng cao thế hệ mới gọn nhẹ.", noteEN: "Modern high-throughput kernel-space VPN tunnel." }
    ];

    let activeToolkitTab = "subnet";

    function mountToolkit() {
        if (document.getElementById("toolkitModal")) return;

        // Wrap Terminal + IT Toolkit in a single collision-free bottom-left flex dock
        const termBtn = document.getElementById("terminalBtn");
        if (termBtn) {
            const dock = document.createElement("div");
            dock.id = "infraBottomDock";
            dock.className = "fixed bottom-6 left-4 sm:left-6 z-40 flex items-center gap-2";
            termBtn.parentNode.insertBefore(dock, termBtn);

            termBtn.title = isEn ? "Open NetOps Terminal (Ctrl + K)" : "Mở Terminal Kỹ sư Mạng (Ctrl + K)";
            termBtn.className = "h-11 px-3.5 bg-slate-900/95 text-emerald-400 border border-emerald-500/40 rounded-xl shadow-lg shadow-emerald-500/10 flex items-center gap-2 text-sm hover:bg-slate-800 transition-all backdrop-blur-md cursor-pointer";
            termBtn.innerHTML = `<i class="fas fa-terminal"></i><span class="hidden sm:inline font-terminal text-xs font-semibold">CLI</span><kbd class="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-terminal rounded bg-slate-800 text-slate-300 border border-slate-700">Ctrl+K</kbd>`;
            dock.appendChild(termBtn);

            const tkFloat = document.createElement("button");
            tkFloat.id = "toolkitBtn";
            tkFloat.type = "button";
            tkFloat.title = isEn ? "Open IT Engineer Toolkit (Subnet / Ports / Password)" : "Mở Bộ Công Cụ Kỹ Sư Mạng (Subnet / Ports / Password)";
            tkFloat.className = "h-11 px-3.5 bg-slate-900/95 text-sky-400 border border-sky-500/40 rounded-xl shadow-lg shadow-sky-500/10 flex items-center gap-2 text-sm hover:bg-slate-800 transition-all backdrop-blur-md cursor-pointer";
            tkFloat.innerHTML = `<i class="fas fa-tools"></i><span class="hidden sm:inline font-terminal text-xs font-semibold">IT Toolkit</span>`;
            tkFloat.addEventListener("click", () => openToolkit("subnet"));
            dock.appendChild(tkFloat);
        }

        const modalHtml = `
        <div id="toolkitModal" class="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[105] hidden items-center justify-center p-4">
            <div class="w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <!-- Modal Header -->
                <div class="px-5 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center text-lg shadow-md">
                            <i class="fas fa-toolbox"></i>
                        </div>
                        <div>
                            <h3 class="text-base sm:text-lg font-bold text-white">${isEn ? "IT Engineer Quick Toolkit" : "Bộ Công Cụ Kỹ Sư Mạng & Hệ Thống"}</h3>
                            <p class="text-[11px] font-terminal text-slate-400">${isEn ? "Client-side instant utilities · 0 server latency" : "Xử lý trực tiếp trên trình duyệt · Nhanh gọn & Chính xác"}</p>
                        </div>
                    </div>
                    <button id="closeToolkitBtn" type="button" class="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <!-- Tab Switcher -->
                <div class="px-5 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap gap-2">
                    <button type="button" data-tk-tab="subnet" class="tk-tab px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer bg-sky-500 text-white">
                        <i class="fas fa-network-wired"></i> ${isEn ? "Subnet & Wildcard Mask" : "Tính Subnet / CIDR / OSPF"}
                    </button>
                    <button type="button" data-tk-tab="ports" class="tk-tab px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer bg-slate-800 text-slate-300 hover:text-white">
                        <i class="fas fa-plug"></i> ${isEn ? "Port & Protocol Lookup" : "Tra Cứu Port Chuẩn"}
                    </button>
                    <button type="button" data-tk-tab="pass" class="tk-tab px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer bg-slate-800 text-slate-300 hover:text-white">
                        <i class="fas fa-key"></i> ${isEn ? "Password & PSK Generator" : "Tạo Mật Khẩu & PSK"}
                    </button>
                </div>

                <!-- Modal Body -->
                <div class="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
                    <!-- TAB 1: SUBNET CALCULATOR -->
                    <div id="tkPaneSubnet" class="tk-pane space-y-5">
                        <div class="flex flex-col sm:flex-row gap-3">
                            <div class="flex-1">
                                <label class="block text-xs text-slate-400 font-semibold mb-1.5">${isEn ? "Enter IPv4 Address / CIDR Prefix" : "Nhập địa chỉ IPv4 / Tiền tố CIDR"}</label>
                                <input id="tkSubnetInput" type="text" value="192.168.10.50/24" placeholder="10.20.30.1/22" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm font-terminal text-sky-300 focus:outline-none focus:border-sky-500">
                            </div>
                            <div class="flex items-end flex-wrap gap-1.5">
                                ${["/16", "/22", "/24", "/25", "/26", "/28", "/30"].map(p => `<button type="button" data-tk-cidr="${p}" class="px-2.5 py-2.5 rounded-xl bg-slate-800 hover:bg-sky-500/25 text-slate-300 hover:text-sky-300 border border-slate-700 text-xs font-terminal cursor-pointer transition">${p}</button>`).join("")}
                            </div>
                        </div>
                        <div id="tkSubnetResult"></div>
                    </div>

                    <!-- TAB 2: PORT REFERENCE -->
                    <div id="tkPanePorts" class="tk-pane hidden space-y-4">
                        <div class="flex flex-col sm:flex-row gap-3">
                            <div class="relative flex-1">
                                <i class="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs"></i>
                                <input id="tkPortSearch" type="text" placeholder="${isEn ? "Search port or service (e.g. 443, OSPF, SNMP, RDP, LDAP)..." : "Tìm số port hoặc giao thức (VD: 443, SNMP, RDP, LDAP, BGP)..."}" class="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-sky-500">
                            </div>
                            <select id="tkPortCat" class="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500">
                                <option value="all">${isEn ? "All Categories" : "Tất cả nhóm"} (${PORTS_DATA.length})</option>
                                <option value="infra">${isEn ? "Network & Routing" : "Hạ tầng Mạng & Routing"}</option>
                                <option value="security">${isEn ? "Security & VPN" : "Bảo mật & VPN"}</option>
                                <option value="m365">${isEn ? "Windows / AD / M365" : "Windows / AD / M365"}</option>
                                <option value="webmail">${isEn ? "Web & Email" : "Web & Email"}</option>
                            </select>
                        </div>
                        <div id="tkPortTableWrap" class="max-h-[46vh] overflow-y-auto rounded-2xl border border-slate-800 divide-y divide-slate-800/80 bg-slate-950/60"></div>
                    </div>

                    <!-- TAB 3: PASSWORD & PSK GENERATOR -->
                    <div id="tkPanePass" class="tk-pane hidden space-y-5">
                        <div class="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <code id="tkPassOutput" class="font-terminal text-base sm:text-lg text-emerald-400 break-all select-all"></code>
                            <div class="flex items-center gap-2 shrink-0">
                                <button id="tkPassGenBtn" type="button" class="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-white text-xs font-bold border border-sky-500/30 transition cursor-pointer">
                                    <i class="fas fa-sync-alt mr-1"></i> ${isEn ? "Generate" : "Tạo mới"}
                                </button>
                                <button id="tkPassCopyBtn" type="button" class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition cursor-pointer">
                                    <i class="fas fa-copy mr-1"></i> Copy
                                </button>
                            </div>
                        </div>

                        <div>
                            <div class="flex items-center justify-between text-xs mb-1.5">
                                <span class="text-slate-400 font-semibold">${isEn ? "Strength & Cryptographic Entropy" : "Độ mạnh & Entropy mật mã"}</span>
                                <span id="tkPassStrengthText" class="font-terminal font-bold text-emerald-400"></span>
                            </div>
                            <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div id="tkPassStrengthBar" class="h-full bg-emerald-500 transition-all duration-300" style="width: 90%"></div>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                            <div class="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                                <div class="flex justify-between text-xs mb-2">
                                    <label class="font-semibold text-slate-300">${isEn ? "Password Length" : "Độ dài ký tự"}</label>
                                    <span id="tkPassLenLabel" class="font-terminal text-sky-400 font-bold">20</span>
                                </div>
                                <input id="tkPassLen" type="range" min="8" max="64" value="20" class="w-full accent-sky-500 cursor-pointer">
                            </div>
                            <div class="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 grid grid-cols-2 gap-2.5 text-xs text-slate-300">
                                <label class="flex items-center gap-2 cursor-pointer"><input id="tkOptUpper" type="checkbox" checked class="accent-sky-500"> A-Z</label>
                                <label class="flex items-center gap-2 cursor-pointer"><input id="tkOptLower" type="checkbox" checked class="accent-sky-500"> a-z</label>
                                <label class="flex items-center gap-2 cursor-pointer"><input id="tkOptNums" type="checkbox" checked class="accent-sky-500"> 0-9</label>
                                <label class="flex items-center gap-2 cursor-pointer"><input id="tkOptSyms" type="checkbox" checked class="accent-sky-500"> !@#$%&*</label>
                                <label class="col-span-2 flex items-center gap-2 cursor-pointer text-amber-300"><input id="tkOptNoAmbig" type="checkbox" class="accent-amber-500"> ${isEn ? "Exclude ambiguous (0, O, 1, l, I)" : "Bỏ ký tự dễ nhìn nhầm (0, O, 1, l, I)"}</label>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        `;
        document.body.insertAdjacentHTML("beforeend", modalHtml);

        const modal = document.getElementById("toolkitModal");
        document.getElementById("closeToolkitBtn").addEventListener("click", closeToolkit);
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeToolkit();
        });

        modal.querySelectorAll("[data-tk-tab]").forEach(btn => {
            btn.addEventListener("click", () => switchToolkitTab(btn.dataset.tkTab));
        });

        // Subnet events
        const subInput = document.getElementById("tkSubnetInput");
        subInput.addEventListener("input", renderSubnetResult);
        modal.querySelectorAll("[data-tk-cidr]").forEach(btn => {
            btn.addEventListener("click", () => {
                const ipOnly = (subInput.value.split("/")[0] || "192.168.10.0").trim();
                subInput.value = ipOnly + btn.dataset.tkCidr;
                renderSubnetResult();
            });
        });

        // Port events
        document.getElementById("tkPortSearch").addEventListener("input", renderPorts);
        document.getElementById("tkPortCat").addEventListener("change", renderPorts);

        // Password events
        ["tkPassLen", "tkOptUpper", "tkOptLower", "tkOptNums", "tkOptSyms", "tkOptNoAmbig"].forEach(id => {
            document.getElementById(id).addEventListener("input", generateAndRenderPassword);
        });
        document.getElementById("tkPassGenBtn").addEventListener("click", generateAndRenderPassword);
        document.getElementById("tkPassCopyBtn").addEventListener("click", () => {
            const val = document.getElementById("tkPassOutput").textContent;
            navigator.clipboard?.writeText(val).catch(() => {});
            const btn = document.getElementById("tkPassCopyBtn");
            btn.innerHTML = `<i class="fas fa-check mr-1"></i> ${isEn ? "Copied!" : "Đã copy!"}`;
            setTimeout(() => { btn.innerHTML = `<i class="fas fa-copy mr-1"></i> Copy`; }, 1500);
        });

        renderSubnetResult();
        renderPorts();
        generateAndRenderPassword();
    }

    function switchToolkitTab(tabName) {
        activeToolkitTab = tabName;
        const modal = document.getElementById("toolkitModal");
        if (!modal) return;
        modal.querySelectorAll("[data-tk-tab]").forEach(b => {
            const active = b.dataset.tkTab === tabName;
            b.className = `tk-tab px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${active ? "bg-sky-500 text-white shadow-md shadow-sky-500/20" : "bg-slate-800 text-slate-300 hover:text-white"}`;
        });
        document.getElementById("tkPaneSubnet").classList.toggle("hidden", tabName !== "subnet");
        document.getElementById("tkPanePorts").classList.toggle("hidden", tabName !== "ports");
        document.getElementById("tkPanePass").classList.toggle("hidden", tabName !== "pass");
    }

    function openToolkit(tab = "subnet") {
        mountToolkit();
        switchToolkitTab(tab);
        const modal = document.getElementById("toolkitModal");
        modal.classList.remove("hidden");
        modal.classList.add("flex");
    }

    function closeToolkit() {
        const modal = document.getElementById("toolkitModal");
        if (!modal) return;
        modal.classList.add("hidden");
        modal.classList.remove("flex");
    }

    function renderSubnetResult() {
        const box = document.getElementById("tkSubnetResult");
        const val = document.getElementById("tkSubnetInput")?.value || "";
        const res = calcSubnet(val);
        if (res.error) {
            box.innerHTML = `<div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-terminal"><i class="fas fa-exclamation-triangle mr-1.5"></i>${escHtml(res.error)}</div>`;
            return;
        }
        const cells = [
            [isEn ? "Network Address" : "Địa chỉ Mạng (Network)", `${res.network}/${res.cidr}`, "text-sky-400"],
            [isEn ? "Broadcast Address" : "Địa chỉ Broadcast", res.broadcast, "text-amber-400"],
            [isEn ? "Subnet Mask" : "Subnet Mask", res.netmask, "text-white"],
            [isEn ? "OSPF / ACL Wildcard" : "Wildcard Mask (OSPF/ACL)", res.wildcard, "text-emerald-400"],
            [isEn ? "Usable Host Range" : "Dải IP Khả Dụng (Hosts)", `${res.firstUsable} – ${res.lastUsable}`, "text-sky-300"],
            [isEn ? "Usable Hosts Count" : "Số IP Dùng Được", res.usableHosts.toLocaleString("en-US"), "text-emerald-300"],
            [isEn ? "IP Class & Scope" : "Phân Lớp & Phạm Vi", `Class ${res.ipClass} · ${res.scope}`, "text-violet-300"],
            [isEn ? "Binary Netmask" : "Netmask Nhị Phân", res.binaryMask, "text-slate-300 text-[11px]"]
        ];
        box.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                ${cells.map(([label, v, cls]) => `
                <div class="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                    <div class="text-[11px] text-slate-400 mb-1">${escHtml(label)}</div>
                    <div class="font-terminal font-bold text-xs sm:text-sm ${cls} break-all">${escHtml(v)}</div>
                </div>`).join("")}
            </div>
            <div class="mt-3 p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-terminal">
                <span class="text-slate-400">OSPF CLI: <code class="text-emerald-400">network ${escHtml(res.network)} ${escHtml(res.wildcard)} area 0</code></span>
                <button type="button" id="tkCopyOspfBtn" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-emerald-500 text-emerald-300 hover:text-white transition cursor-pointer">
                    <i class="fas fa-copy mr-1"></i> Copy OSPF Line
                </button>
            </div>
        `;
        document.getElementById("tkCopyOspfBtn")?.addEventListener("click", (e) => {
            navigator.clipboard?.writeText(`network ${res.network} ${res.wildcard} area 0`).catch(() => {});
            e.currentTarget.innerHTML = `<i class="fas fa-check mr-1"></i> Copied!`;
        });
    }

    function renderPorts() {
        const wrap = document.getElementById("tkPortTableWrap");
        const q = (document.getElementById("tkPortSearch")?.value || "").toLowerCase().trim();
        const cat = document.getElementById("tkPortCat")?.value || "all";
        const filtered = PORTS_DATA.filter(p => {
            if (cat !== "all" && p.cat !== cat) return false;
            if (!q) return true;
            return `${p.port} ${p.proto} ${p.service} ${p.noteVN} ${p.noteEN}`.toLowerCase().includes(q);
        });
        if (filtered.length === 0) {
            wrap.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">${isEn ? "No matching ports found." : "Không tìm thấy port nào khớp từ khóa."}</div>`;
            return;
        }
        wrap.innerHTML = filtered.map(p => `
            <div class="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-900/70 transition">
                <div class="flex items-center gap-3 min-w-[210px]">
                    <span class="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-500/30 font-terminal font-bold text-xs min-w-[82px] text-center">${escHtml(p.port)}</span>
                    <div>
                        <div class="text-xs sm:text-sm font-bold text-white">${escHtml(p.service)}</div>
                        <span class="text-[10px] font-terminal text-emerald-400">${escHtml(p.proto)}</span>
                    </div>
                </div>
                <p class="text-xs text-slate-400 sm:text-right">${escHtml(isEn ? p.noteEN : p.noteVN)}</p>
            </div>
        `).join("");
    }

    function cryptoRandInt(max) {
        const arr = new Uint32Array(1);
        const limit = Math.floor(0xffffffff / max) * max;
        let x;
        do {
            window.crypto.getRandomValues(arr);
            x = arr[0];
        } while (x >= limit);
        return x % max;
    }

    function generateAndRenderPassword() {
        const len = Number(document.getElementById("tkPassLen")?.value || 20);
        document.getElementById("tkPassLenLabel").textContent = len;
        const noAmbig = document.getElementById("tkOptNoAmbig")?.checked;

        let sets = [];
        const filterAmbig = s => (noAmbig ? s.replace(/[0O1lI]/g, "") : s);
        if (document.getElementById("tkOptUpper")?.checked) sets.push(filterAmbig("ABCDEFGHIJKLMNOPQRSTUVWXYZ"));
        if (document.getElementById("tkOptLower")?.checked) sets.push(filterAmbig("abcdefghijklmnopqrstuvwxyz"));
        if (document.getElementById("tkOptNums")?.checked) sets.push(filterAmbig("0123456789"));
        if (document.getElementById("tkOptSyms")?.checked) sets.push("!@#$%&*_-+=");

        if (sets.length === 0) sets = ["abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"];
        const allChars = sets.join("");
        const chars = [];
        // Ensure at least 1 character from each selected character class
        sets.forEach(set => {
            if (chars.length < len && set.length > 0) {
                chars.push(set[cryptoRandInt(set.length)]);
            }
        });
        while (chars.length < len) {
            chars.push(allChars[cryptoRandInt(allChars.length)]);
        }
        for (let i = chars.length - 1; i > 0; i--) {
            const j = cryptoRandInt(i + 1);
            [chars[i], chars[j]] = [chars[j], chars[i]];
        }
        const pwd = chars.join("");
        document.getElementById("tkPassOutput").textContent = pwd;

        const entropy = Math.round(len * Math.log2(Math.max(2, allChars.length)));
        const bar = document.getElementById("tkPassStrengthBar");
        const txt = document.getElementById("tkPassStrengthText");
        let label, barClass, pct;
        if (entropy >= 90) {
            label = `${isEn ? "Enterprise Strong" : "Siêu mạnh (Enterprise)"} · ${entropy} bits`;
            barClass = "bg-emerald-500";
            pct = 100;
        } else if (entropy >= 60) {
            label = `${isEn ? "Strong" : "Mạnh"} · ${entropy} bits`;
            barClass = "bg-sky-500";
            pct = 75;
        } else if (entropy >= 40) {
            label = `${isEn ? "Fair" : "Trung bình"} · ${entropy} bits`;
            barClass = "bg-amber-500";
            pct = 50;
        } else {
            label = `${isEn ? "Weak" : "Yếu"} · ${entropy} bits`;
            barClass = "bg-rose-500";
            pct = 25;
        }
        bar.className = `h-full transition-all duration-300 ${barClass}`;
        bar.style.width = `${pct}%`;
        txt.textContent = label;
    }

    // =========================================================================
    // 5. UPGRADED NETOPS CLI TERMINAL + CTRL+K + TAB + HISTORY
    // =========================================================================
    const CLI_COMMANDS = [
        "help",
        "whoami",
        "neofetch",
        "show run",
        "show ip int brief",
        "show certs",
        "show projects",
        "ping",
        "traceroute",
        "tracert",
        "nslookup",
        "subnet",
        "open study",
        "open netuptime",
        "open itam",
        "open blog",
        "open storage",
        "open music",
        "open news",
        "open blueprint",
        "open toolkit",
        "admin",
        "clear"
    ];

    const cmdHistory = [];
    let historyCursor = -1;

    function openTerminalWithCommand(cmdStr) {
        const termModal = document.getElementById("terminalModal");
        const termInput = document.getElementById("terminal-input");
        if (!termModal) return;
        if (termModal.classList.contains("hidden")) {
            termModal.classList.remove("hidden");
            setTimeout(() => {
                termModal.classList.remove("opacity-0");
                termInput && termInput.focus();
            }, 10);
        }
        if (cmdStr && typeof window.runInfraCliCommand === "function") {
            setTimeout(() => window.runInfraCliCommand(cmdStr), 60);
        }
    }

    function mountTerminal() {
        const termBtn = document.getElementById("terminalBtn");
        const termModal = document.getElementById("terminalModal");
        const termClose = document.getElementById("closeTerminal");
        const termOutput = document.getElementById("terminal-output");
        const oldInput = document.getElementById("terminal-input");
        if (!termBtn || !termModal || !termOutput || !oldInput) return;

        // Replace input node to drop legacy inline listeners cleanly
        const termInput = oldInput.cloneNode(true);
        termInput.placeholder = isEn
            ? "Type a command (Tab to autocomplete, ↑/↓ history)..."
            : "Nhập lệnh (nhấn Tab gợi ý lệnh, ↑/↓ xem lịch sử)...";
        oldInput.parentNode.replaceChild(termInput, oldInput);

        // Replace button & close handlers cleanly
        const newTermBtn = termBtn.cloneNode(true);
        termBtn.parentNode.replaceChild(newTermBtn, termBtn);

        const newClose = termClose ? termClose.cloneNode(true) : null;
        if (termClose && newClose) termClose.parentNode.replaceChild(newClose, termClose);

        // Upgrade welcome screen + Quick Command Bar inside Terminal
        const box = termModal.querySelector(".bg-black");
        if (box && !document.getElementById("cliQuickBar")) {
            const bar = document.createElement("div");
            bar.id = "cliQuickBar";
            bar.className = "px-3 py-2 bg-slate-950 border-b border-slate-800/80 flex flex-wrap gap-1.5 items-center";
            const quickCmds = ["neofetch", "show certs", "show ip int brief", "traceroute", "subnet 192.168.10.0/24", "open toolkit", "open study"];
            bar.innerHTML = `<span class="text-[10px] font-terminal text-slate-500 mr-1">${isEn ? "Quick:" : "Chạy nhanh:"}</span>` +
                quickCmds.map(c => `<button type="button" data-cli-chip="${escHtml(c)}" class="px-2 py-0.5 rounded bg-slate-900 hover:bg-emerald-500/20 text-emerald-400 border border-slate-800 hover:border-emerald-500/40 font-terminal text-[11px] transition cursor-pointer">${escHtml(c)}</button>`).join("");
            termOutput.insertAdjacentElement("beforebegin", bar);
            bar.addEventListener("click", (e) => {
                const b = e.target.closest("[data-cli-chip]");
                if (b) {
                    runCommand(b.dataset.cliChip);
                    termInput.focus();
                }
            });
        }

        termOutput.innerHTML = `
            <div class="text-sky-400 font-bold">NVThanhOS v2.5 · Enterprise NetOps & Security Console</div>
            <div class="text-slate-400 text-xs mb-2">${isEn ? "Type <span class='text-white'>help</span> · Press <span class='text-white'>Tab</span> to autocomplete · <span class='text-white'>↑/↓</span> history · <span class='text-white'>Ctrl+K</span> toggle." : "Gõ <span class='text-white'>help</span> xem lệnh · <span class='text-white'>Tab</span> tự điền · <span class='text-white'>↑/↓</span> lịch sử · <span class='text-white'>Ctrl+K</span> đóng/mở."}</div>
        `;

        const toggleTerminal = () => {
            if (termModal.classList.contains("hidden")) {
                termModal.classList.remove("hidden");
                setTimeout(() => {
                    termModal.classList.remove("opacity-0");
                    termInput.focus();
                }, 10);
            } else {
                termModal.classList.add("opacity-0");
                setTimeout(() => termModal.classList.add("hidden"), 250);
            }
        };

        newTermBtn.addEventListener("click", toggleTerminal);
        if (newClose) newClose.addEventListener("click", toggleTerminal);
        termModal.addEventListener("click", (e) => {
            if (e.target === termModal) toggleTerminal();
        });

        // Global Ctrl+K / Cmd+K and Escape shortcuts
        window.addEventListener("keydown", (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                toggleTerminal();
                return;
            }
            if (e.key === "Escape") {
                const vcModal = document.getElementById("vcardModal");
                if (vcModal && !vcModal.classList.contains("hidden")) {
                    closeVcardModal();
                    return;
                }
                const tkModal = document.getElementById("toolkitModal");
                if (tkModal && !tkModal.classList.contains("hidden")) {
                    closeToolkit();
                    return;
                }
                if (!termModal.classList.contains("hidden")) {
                    toggleTerminal();
                }
            }
        });

        function printHtml(html) {
            const div = document.createElement("div");
            div.className = "mb-1.5 leading-relaxed";
            div.innerHTML = html;
            termOutput.appendChild(div);
            termOutput.scrollTop = termOutput.scrollHeight;
        }

        function runCommand(rawCmd) {
            const trimmed = String(rawCmd || "").trim();
            if (!trimmed) return;
            printHtml(`<span class="text-emerald-500 font-bold">root@nvthanh:~$</span> <span class="text-white">${escHtml(trimmed)}</span>`);

            if (cmdHistory[cmdHistory.length - 1] !== trimmed) {
                cmdHistory.push(trimmed);
            }
            historyCursor = cmdHistory.length;

            const lower = trimmed.toLowerCase();
            const parts = lower.split(/\s+/);
            const base = parts[0];

            if (lower === "clear" || lower === "cls") {
                termOutput.innerHTML = "";
                return;
            }

            if (lower === "help" || lower === "?") {
                printHtml(`
                    <div class="text-sky-400 font-bold mb-1">${isEn ? "Available Commands:" : "Danh sách lệnh hỗ trợ:"}</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        <div><span class="text-white">whoami</span> — ${isEn ? "Profile & contact info" : "Thông tin kỹ sư & liên hệ"}</div>
                        <div><span class="text-white">neofetch</span> — ${isEn ? "System spec & cert stats" : "Thông số tổng quan hệ thống"}</div>
                        <div><span class="text-white">show certs</span> — ${isEn ? "List all 15 certificates" : "Liệt kê 15 chứng chỉ quốc tế"}</div>
                        <div><span class="text-white">show projects</span> — ${isEn ? "Flagship demos & study hub" : "Các dự án & Demo Live"}</div>
                        <div><span class="text-white">show ip int brief</span> — ${isEn ? "Interface status table" : "Bảng trạng thái interface"}</div>
                        <div><span class="text-white">show run</span> — ${isEn ? "Core Switch/NGFW config" : "Cấu hình thiết bị lõi"}</div>
                        <div><span class="text-white">ping [host]</span> — ${isEn ? "ICMP latency check" : "Kiểm tra ICMP latency"}</div>
                        <div><span class="text-white">traceroute [host]</span> — ${isEn ? "Trace SD-WAN hop path" : "Truy vết tuyến mạng SD-WAN"}</div>
                        <div><span class="text-white">nslookup [domain]</span> — ${isEn ? "DNS record lookup" : "Tra cứu bản ghi DNS"}</div>
                        <div><span class="text-white">subnet &lt;ip/cidr&gt;</span> — ${isEn ? "Calculate CIDR & OSPF mask" : "Tính Subnet & Wildcard OSPF"}</div>
                        <div><span class="text-white">open &lt;target&gt;</span> — <span class="text-slate-400">study, netuptime, itam, blog, storage, music, blueprint, toolkit</span></div>
                        <div><span class="text-white">admin / clear</span> — ${isEn ? "Portal redirect / Clear" : "Vào Admin / Xóa màn hình"}</div>
                    </div>
                `);
                return;
            }

            if (lower === "whoami") {
                printHtml(`Name: <span class="text-white font-bold">NGUYỄN VIẾT THÀNH</span><br>Role: System & Network Engineer (M365 · AD DS · Fortinet · Sophos · Peplink · Omada)<br>Phone/Zalo: <span class="text-sky-400">0868269060</span> | Email: <span class="text-sky-400">thanhnv168@gmail.com</span><br>Location: Ho Chi Minh City, Vietnam`);
                return;
            }

            if (lower === "neofetch") {
                const certTotal = getCerts().length || 15;
                printHtml(`
<pre class="text-xs leading-snug overflow-x-auto text-sky-400">   _   ___     _______ _                 _     
  | \\ | \\ \\   / /_   _| |__   __ _ _ __ | |__  
  |  \\| |\\ \\ / /  | | | '_ \\ / _\` | '_ \\| '_ \\ 
  | |\\  | \\ V /   | | | | | | (_| | | | | | | |
  |_| \\_|  \\_/    |_| |_| |_|\\__,_|_| |_|_| |_|</pre>
<div class="text-xs space-y-0.5 text-slate-300 mt-1">
  <div><span class="text-emerald-400 font-bold">OS:</span> NVThanh Infrastructure Stack v2026</div>
  <div><span class="text-emerald-400 font-bold">Certs:</span> <span class="text-white font-bold">${certTotal} Verified Global Certifications</span> (Fortinet NSE 3, Sophos, Kaspersky, Peplink, Omada, Hackviser, CNSF)</div>
  <div><span class="text-emerald-400 font-bold">Flagships:</span> NetUptime Sentinel · VNTT ITAM · AI Study Hub (341 MCQs)</div>
  <div><span class="text-emerald-400 font-bold">Contact:</span> 0868269060 · thanhnv168@gmail.com</div>
</div>`);
                return;
            }

            if (lower === "show run" || lower === "show running-config") {
                printHtml(`<pre class="text-xs text-emerald-300 overflow-x-auto">Building configuration...
!
hostname NVThanh_Core_NGFW
!
sdwan zone wan-uplink
 member 1 interface wan1 (Peplink SpeedFusion Bonding)
 member 2 interface wan2 (Hot Failover SLA &lt; 1000ms)
!
router ospf 10
 router-id 10.255.0.1
 network 10.10.0.0 0.0.255.255 area 0
!
security-fabric
 firewall Fortinet-NSE3 + Sophos-XGS-CT80 ips-policy strict
 endpoint Kaspersky-KESM-002.12.1 + Windows-Server-005.11
 identity Microsoft-Entra-ID mfa conditional-access
!
end</pre>`);
                return;
            }

            if (lower === "show ip int brief" || lower === "show int" || lower === "show interface") {
                printHtml(`<pre class="text-xs text-slate-200 overflow-x-auto">Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     103.x.x.12      YES DHCP   up                    <span class="text-emerald-400">up</span>   (Peplink WAN1)
GigabitEthernet0/1     118.x.x.45      YES DHCP   up                    <span class="text-emerald-400">up</span>   (Peplink WAN2)
Tunnel0 (SpeedFusion)  172.16.250.1    YES manual up                    <span class="text-emerald-400">up</span>   (Branch SD-WAN)
Vlan10 (Corp-Users)    10.10.10.1      YES manual up                    <span class="text-emerald-400">up</span>
Vlan20 (DMZ-Servers)   10.10.20.1      YES manual up                    <span class="text-emerald-400">up</span>
Loopback0              127.0.0.1       YES manual up                    <span class="text-emerald-400">up</span></pre>`);
                return;
            }

            if (lower === "show certs" || lower === "show certificates") {
                const certs = getCerts();
                const rows = certs.map((c, idx) => {
                    const title = isEn ? (c.titleEN || c.title) : (c.titleVN || c.title);
                    const vLink = c.verifyUrl ? ` <a href="${escHtml(c.verifyUrl)}" target="_blank" class="text-sky-400 underline hover:text-sky-300">[Verify]</a>` : "";
                    return `<div class="text-xs"><span class="text-amber-400">[${String(idx + 1).padStart(2, "0")}]</span> <span class="text-white">${escHtml(title)}</span> <span class="text-slate-400">(${escHtml(c.issuer || "")})</span>${vLink}</div>`;
                }).join("");
                printHtml(`<div class="text-emerald-300 font-bold mb-1">Total Verified Certifications: ${certs.length}</div>${rows}`);
                return;
            }

            if (lower === "show projects") {
                printHtml(`
                    <div class="text-sky-400 font-bold mb-1">${isEn ? "Featured Infrastructure Projects:" : "Các Dự Án Nổi Bật:"}</div>
                    <div class="text-xs space-y-1">
                        <div>1. <span class="text-white font-bold">NetUptime Sentinel</span> — 24/7 Raw ICMP &amp; SNMP Network Monitor · <a href="netuptime-demo.html" target="_blank" class="text-emerald-400 underline">netuptime-demo.html</a></div>
                        <div>2. <span class="text-white font-bold">VNTT ITAM &amp; EAM</span> — 550+ Devices + Intune Graph + M365 Pool · <a href="itam-demo.html" target="_blank" class="text-emerald-400 underline">itam-demo.html</a></div>
                        <div>3. <span class="text-white font-bold">AI Study Hub</span> — 341 Bilingual MCQs (CNSF + Net/Sec + M365 SOP) · <a href="study.html" target="_blank" class="text-amber-400 underline">study.html</a></div>
                    </div>
                `);
                return;
            }

            if (base === "ping") {
                const target = parts[1] || "8.8.8.8";
                const safeT = escHtml(target);
                printHtml(`Pinging <span class="text-white">${safeT}</span> with 32 bytes of data:<br>Reply from ${safeT}: bytes=32 time=11ms TTL=117<br>Reply from ${safeT}: bytes=32 time=12ms TTL=117<br>Reply from ${safeT}: bytes=32 time=10ms TTL=117<br><span class="text-slate-400">Packets: Sent = 3, Received = 3, Lost = 0 (0% loss)</span>`);
                return;
            }

            if (base === "traceroute" || base === "tracert") {
                const target = parts[1] || "1.1.1.1";
                const safeT = escHtml(target);
                printHtml(`<pre class="text-xs text-slate-300 overflow-x-auto">Tracing route to ${safeT} over a maximum of 30 hops:
  1    &lt;1 ms    &lt;1 ms    &lt;1 ms  core-sw.nvthanh.local [10.10.10.1]
  2     1 ms     1 ms     1 ms  ngfw-forti-sophos.local [172.16.0.1]
  3     2 ms     2 ms     2 ms  peplink-sdwan-wan1.edge [103.x.x.1]
  4     6 ms     7 ms     6 ms  isp-backbone-hcm.vn [203.162.x.1]
  5    11 ms    10 ms    11 ms  ${safeT}
Trace complete.</pre>`);
                return;
            }

            if (base === "nslookup") {
                const domain = parts[1] || "my-portfolio-nvthanh.vercel.app";
                const safeD = escHtml(domain);
                printHtml(`Server:  dns.google (8.8.8.8)<br>Non-authoritative answer:<br>Name:    <span class="text-white">${safeD}</span><br>Address: 76.76.21.21 (Vercel Global Edge Anycast)`);
                return;
            }

            if (base === "subnet") {
                const cidrArg = parts[1] || "192.168.10.0/24";
                const res = calcSubnet(cidrArg);
                if (res.error) {
                    printHtml(`<span class="text-rose-400">${escHtml(res.error)}</span>`);
                } else {
                    printHtml(`<pre class="text-xs text-sky-300 overflow-x-auto">CIDR Input : ${escHtml(res.input)} (Class ${escHtml(res.ipClass)} · ${escHtml(res.scope)})
Network    : ${escHtml(res.network)}
Netmask    : ${escHtml(res.netmask)}
Wildcard   : <span class="text-emerald-400">${escHtml(res.wildcard)}</span>  (OSPF: network ${escHtml(res.network)} ${escHtml(res.wildcard)} area 0)
Broadcast  : ${escHtml(res.broadcast)}
Host Range : ${escHtml(res.firstUsable)} - ${escHtml(res.lastUsable)} (${res.usableHosts.toLocaleString("en-US")} usable)</pre>`);
                }
                return;
            }

            if (lower === "admin") {
                printHtml(`<span class="text-sky-400">${isEn ? "Opening Admin Portal (admin.html)..." : "Đang mở Cổng Quản Trị (admin.html)..."}</span>`);
                setTimeout(() => { window.location.href = "admin.html"; }, 650);
                return;
            }

            if (base === "open") {
                const dest = parts[1] || "";
                const routes = {
                    study: "study.html",
                    netuptime: "netuptime-demo.html",
                    itam: "itam-demo.html",
                    blog: "blog.html",
                    storage: "storage.html",
                    music: "music.html",
                    admin: "admin.html"
                };
                if (dest === "toolkit") {
                    toggleTerminal();
                    openToolkit("subnet");
                    return;
                }
                if (dest === "blueprint" || dest === "arch") {
                    toggleTerminal();
                    document.getElementById("architecture-blueprint")?.scrollIntoView({ behavior: "smooth" });
                    return;
                }
                if (dest === "news" || dest === "tintuc") {
                    printHtml(`<span class="text-rose-400">${isEn ? "Opening Thava Tech News..." : "Đang mở trang Tin tức Thava Tech..."}</span>`);
                    window.open("https://thava-tech.thavatech.workers.dev", "_blank");
                    return;
                }
                if (routes[dest]) {
                    printHtml(`<span class="text-emerald-400">${isEn ? "Launching" : "Đang chuyển hướng tới"} ${routes[dest]}...</span>`);
                    setTimeout(() => { window.location.href = routes[dest]; }, 500);
                    return;
                }
                printHtml(`<span class="text-amber-400">Usage: open &lt;study | netuptime | itam | blog | storage | music | blueprint | toolkit | admin&gt;</span>`);
                return;
            }

            printHtml(`<span class="text-rose-400">Command '${escHtml(trimmed)}' not found.</span> Type <span class="text-white">'help'</span>.`);
        }

        window.runInfraCliCommand = runCommand;

        termInput.addEventListener("keydown", function (e) {
            if (e.key === "Enter") {
                e.preventDefault();
                const val = this.value;
                this.value = "";
                runCommand(val);
                return;
            }
            if (e.key === "ArrowUp") {
                e.preventDefault();
                if (cmdHistory.length > 0) {
                    historyCursor = Math.max(0, historyCursor - 1);
                    this.value = cmdHistory[historyCursor];
                }
                return;
            }
            if (e.key === "ArrowDown") {
                e.preventDefault();
                if (cmdHistory.length > 0) {
                    historyCursor = Math.min(cmdHistory.length, historyCursor + 1);
                    this.value = historyCursor === cmdHistory.length ? "" : cmdHistory[historyCursor];
                }
                return;
            }
            if (e.key === "Tab") {
                e.preventDefault();
                const cur = this.value.toLowerCase();
                if (!cur) return;
                const matches = CLI_COMMANDS.filter(c => c.startsWith(cur));
                if (matches.length === 1) {
                    this.value = matches[0] + (matches[0] === "ping" || matches[0] === "traceroute" || matches[0] === "subnet" || matches[0] === "nslookup" ? " " : "");
                } else if (matches.length > 1) {
                    printHtml(`<span class="text-slate-400 text-xs">Matches: ${matches.map(m => `<span class="text-sky-400">${escHtml(m)}</span>`).join("  ")}</span>`);
                }
            }
        });
    }

    // =========================================================================
    // 6. DIGITAL VCARD QR & INSTANT .VCF DOWNLOAD
    // =========================================================================
    function buildVcardPayload(asciiOnly) {
        let phone = "0868269060";
        let email = "nvthanhh168@gmail.com";
        try {
            const hero = JSON.parse(localStorage.getItem("portfolio_hero") || "{}");
            if (hero.phone) phone = hero.phone;
            if (hero.email) email = hero.email;
        } catch (e) {}

        const nameLine = asciiOnly ? "FN:Nguyen Viet Thanh\nN:Nguyen;Viet Thanh;;;" : "FN:Nguyễn Viết Thành\nN:Nguyễn;Viết Thành;;;";
        return [
            "BEGIN:VCARD",
            "VERSION:3.0",
            nameLine,
            "TITLE:System & Network Engineer",
            `TEL;TYPE=CELL,VOICE:${phone}`,
            `EMAIL;TYPE=INTERNET:${email}`,
            email !== "thanhnv168@gmail.com" ? "EMAIL;TYPE=INTERNET:thanhnv168@gmail.com" : "EMAIL;TYPE=INTERNET:nvthanhh168@gmail.com",
            "ADR;TYPE=WORK:;;Ho Chi Minh City;;;Vietnam",
            "URL:https://my-portfolio-nvthanh.vercel.app/",
            "NOTE:15 Global Security & Network Certs | NetUptime & VNTT ITAM",
            "END:VCARD"
        ].join("\r\n");
    }

    function downloadVcardFile() {
        const vcf = buildVcardPayload(false);
        const blob = new Blob([vcf], { type: "text/vcard;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "Nguyen_Viet_Thanh.vcf";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function ensureVcardModal() {
        if (document.getElementById("vcardModal")) return;
        let phone = "0868269060";
        let email = "nvthanhh168@gmail.com";
        try {
            const hero = JSON.parse(localStorage.getItem("portfolio_hero") || "{}");
            if (hero.phone) phone = hero.phone;
            if (hero.email) email = hero.email;
        } catch (e) {}

        const qrSrc = phone === "0868269060"
            ? "vcard-qr.png"
            : `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(buildVcardPayload(true))}`;

        const html = `
        <div id="vcardModal" class="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[106] hidden items-center justify-center p-4">
            <div class="w-full max-w-md bg-slate-900 border border-emerald-500/35 rounded-3xl shadow-2xl overflow-hidden">
                <div class="px-5 py-4 bg-slate-950/85 border-b border-slate-800 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-sky-500 text-white flex items-center justify-center text-lg shadow-md">
                            <i class="fas fa-address-card"></i>
                        </div>
                        <div>
                            <h3 class="text-base font-bold text-white">${isEn ? "Digital Business Card" : "Danh Thiếp Số vCard"}</h3>
                            <p class="text-[11px] font-terminal text-emerald-400">Nguyễn Viết Thành · System & Network Engineer</p>
                        </div>
                    </div>
                    <button id="closeVcardBtn" type="button" class="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div class="p-6 text-center space-y-4">
                    <div class="inline-block p-3 bg-white rounded-2xl shadow-lg border-4 border-emerald-500/20">
                        <img id="vcardQrImg" src="${escHtml(qrSrc)}" onerror="this.src='vcard-qr.png'" alt="vCard QR Code" class="w-52 h-52 object-contain mx-auto block" />
                    </div>
                    <p class="text-xs text-slate-300 leading-relaxed">
                        ${isEn ? "Scan this QR code with your smartphone camera to save phone, email & portfolio directly to your Contacts." : "Dùng camera điện thoại quét mã QR để lưu thẳng SĐT, Email và Portfolio vào danh bạ máy bạn."}
                    </p>
                    <div class="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-left text-xs space-y-1.5 font-terminal">
                        <div class="flex justify-between gap-2"><span class="text-slate-400">Phone/Zalo:</span><span class="text-emerald-400 font-bold">${escHtml(phone)}</span></div>
                        <div class="flex justify-between gap-2"><span class="text-slate-400">Email:</span><span class="text-sky-400">${escHtml(email)}</span></div>
                        <div class="flex justify-between gap-2"><span class="text-slate-400">Certs:</span><span class="text-white">15 Global Certifications</span></div>
                    </div>
                    <div class="flex gap-2.5 pt-1">
                        <button id="modalVcfDlBtn" type="button" class="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 hover:opacity-95 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer">
                            <i class="fas fa-download"></i> ${isEn ? "Download .VCF Contact" : "Tải File Danh Bạ (.VCF)"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
        `;
        document.body.insertAdjacentHTML("beforeend", html);
        const modal = document.getElementById("vcardModal");
        document.getElementById("closeVcardBtn").addEventListener("click", closeVcardModal);
        document.getElementById("modalVcfDlBtn").addEventListener("click", downloadVcardFile);
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeVcardModal();
        });
    }

    function openVcardModal() {
        ensureVcardModal();
        const modal = document.getElementById("vcardModal");
        modal.classList.remove("hidden");
        modal.classList.add("flex");
    }

    function closeVcardModal() {
        const modal = document.getElementById("vcardModal");
        if (!modal) return;
        modal.classList.add("hidden");
        modal.classList.remove("flex");
    }

    function mountVcardWidget() {
        const host = document.getElementById("vcardActionMount");
        if (!host) return;
        host.innerHTML = `
            <div class="p-4 rounded-2xl glass-card border border-emerald-500/30 bg-gradient-to-r from-emerald-950/35 to-sky-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                    <div class="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-lg shrink-0">
                        <i class="fas fa-qrcode"></i>
                    </div>
                    <div>
                        <div class="text-xs font-bold text-white">${isEn ? "Save Contact (QR / .VCF)" : "Lưu Danh Bạ (QR / .VCF)"}</div>
                        <div class="text-[11px] text-slate-400">${isEn ? "1-tap vCard download or mobile QR scan" : "Quét QR hoặc tải nhanh file .vcf về điện thoại"}</div>
                    </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <button id="openVcardQrBtn" type="button" class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/35 text-xs font-bold transition cursor-pointer flex items-center gap-1.5">
                        <i class="fas fa-qrcode"></i> ${isEn ? "Show QR" : "Mã QR"}
                    </button>
                    <button id="downloadVcardBtn" type="button" class="px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 hover:opacity-95 text-slate-950 text-xs font-bold transition cursor-pointer flex items-center gap-1.5">
                        <i class="fas fa-address-book"></i> .VCF
                    </button>
                </div>
            </div>
        `;
        document.getElementById("openVcardQrBtn").addEventListener("click", openVcardModal);
        document.getElementById("downloadVcardBtn").addEventListener("click", downloadVcardFile);
        window.openVcardModal = openVcardModal;
        window.downloadVcardFile = downloadVcardFile;
    }

    // Boot cleanly on DOM ready
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            mountBlueprint();
            mountToolkit();
            mountTerminal();
            mountVcardWidget();
        });
    } else {
        mountBlueprint();
        mountToolkit();
        mountTerminal();
        mountVcardWidget();
    }
})();
