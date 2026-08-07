import type { Translations } from "./types"

export const vi: Translations = {
  // ── App ──
  "app.title": "Bàn phân tích Quant M15",
  "app.subtitle": "XAU/USD · lệnh chờ theo bằng chứng",
  "app.footer":
    "Bàn phân tích Quant M15 · XAU/USD · Twelve Data composite-mid",
  "app.footer.disclaimer": "Không phải khuyến nghị giao dịch",

  // ── Header ──
  "header.refresh": "Làm mới toàn bộ dữ liệu",
  "header.badge.live": "LIVE STREAM",
  "header.badge.db": "Lưu 15m DB",
  "header.badge.trading": "Đang giao dịch",
  "header.badge.closed": "Ngoài phiên",

  // ── KPI Cards ──
  "kpi.livePrice": "Giá Live Stream",
  "kpi.lastClose": "Giá đóng cửa gần nhất",
  "kpi.realtimeTick": "Realtime Tick",
  "kpi.regime": "Chế độ thị trường",
  "kpi.regime.uptrend": "Xu hướng tăng",
  "kpi.regime.downtrend": "Xu hướng giảm",
  "kpi.regime.range": "Đi ngang",
  "kpi.regime.calculating": "Đang tính",
  "kpi.regime.strength": "Sức mạnh",
  "kpi.dataHealth": "Sức khỏe dữ liệu",
  "kpi.dataHealth.pass": "Đạt",
  "kpi.dataHealth.warning": "Cần chú ý",
  "kpi.dataHealth.fail": "Không đạt",
  "kpi.dataHealth.bars": "nến đã chuẩn hóa",
  "kpi.lastBar": "Nến cuối cùng",
  "kpi.lastBar.timezone": "Giờ Việt Nam",

  // ── Chart ──
  "chart.title": "Địa hình giá M15 & Chỉ báo EMA / RSI",
  "chart.subtitle": "Dữ liệu sạch từ Supabase · giờ Việt Nam",
  "chart.source": "composite mid (không phải bid/ask XM)",
  "chart.updating": "Đang cập nhật",
  "chart.closed": "Ngoài phiên",

  // ── Indicators ──
  "indicators.title": "Dấu vết định lượng",
  "indicators.bars": "nến",
  "indicators.volatility": "Phân vị biến động",
  "indicators.error": "Không đọc được dấu vết Quant.",

  // ── Error states ──
  "error.noData": "Không đọc được dữ liệu thị trường",
  "error.unknown": "Đã xảy ra lỗi không xác định.",
  "error.retry": "Thử lại",

  // ── Bottom nav ──
  "nav.overview": "Tổng quan",
  "nav.plan": "Kế hoạch",
  "nav.backtest": "Kiểm định",
  "nav.journal": "Nhật ký",
  "nav.settings": "Cài đặt",

  // ── Biometric auth ──
  "auth.unlock": "Mở khóa",
  "auth.unlockFaceId": "Mở khóa bằng Face ID",
  "auth.unlockFingerprint": "Mở khóa bằng Vân tay",
  "auth.unlockBiometric": "Mở khóa bằng Sinh trắc học",
  "auth.setup": "Thiết lập bảo mật sinh trắc",
  "auth.setupDesc":
    "Bảo vệ ứng dụng bằng Face ID hoặc vân tay của bạn",
  "auth.skip": "Bỏ qua",
  "auth.locked": "Ứng dụng đã khóa",

  // ── Notifications ──
  "notify.permission": "Cho phép thông báo",
  "notify.permissionDesc":
    "Nhận cảnh báo khi thị trường biến động mạnh",
  "notify.enable": "Bật thông báo",
  "notify.disable": "Tắt thông báo",
  "notify.volatility": "Biến động cao",
  "notify.priceChange": "Biến động giá lớn",
  "notify.regimeChange": "Thay đổi chế độ thị trường",
  "notify.rsiExtreme": "RSI vùng cực đoan",
  "notify.settings": "Cài đặt thông báo",
  "notify.alertTitle": "⚡ Cảnh báo thị trường",

  // ── Install PWA ──
  "install.title": "Cài đặt ứng dụng",
  "install.desc":
    "Thêm Quant M15 vào màn hình chính để trải nghiệm như app native",
  "install.button": "Cài đặt ngay",
  "install.iosGuide":
    'Nhấn nút Chia sẻ ⬆ rồi chọn "Thêm vào MH chính"',
  "install.dismiss": "Để sau",

  // ── Offline ──
  "offline.message": "Mất kết nối mạng",

  // ── Language ──
  "lang.switch": "Chuyển ngôn ngữ",
  "lang.vi": "Tiếng Việt",
  "lang.zh": "中文",
}
