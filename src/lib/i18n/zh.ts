import type { Translations } from "./types"

export const zh: Translations = {
  // ── App ──
  "app.title": "量化M15工作台",
  "app.subtitle": "XAU/USD · 基于证据的挂单系统",
  "app.footer": "量化M15工作台 · XAU/USD · Twelve Data 合成中间价",
  "app.footer.disclaimer": "不构成交易建议",

  // ── Header ──
  "header.refresh": "刷新全部数据",
  "header.badge.live": "实时行情",
  "header.badge.db": "15分钟数据库",
  "header.badge.trading": "交易中",
  "header.badge.closed": "休市",

  // ── KPI Cards ──
  "kpi.livePrice": "实时价格",
  "kpi.lastClose": "最新收盘价",
  "kpi.realtimeTick": "实时报价",
  "kpi.regime": "市场状态",
  "kpi.regime.uptrend": "上升趋势",
  "kpi.regime.downtrend": "下降趋势",
  "kpi.regime.range": "横盘震荡",
  "kpi.regime.calculating": "计算中",
  "kpi.regime.strength": "强度",
  "kpi.dataHealth": "数据健康度",
  "kpi.dataHealth.pass": "正常",
  "kpi.dataHealth.warning": "需关注",
  "kpi.dataHealth.fail": "异常",
  "kpi.dataHealth.bars": "根K线已标准化",
  "kpi.lastBar": "最后一根K线",
  "kpi.lastBar.timezone": "越南时间",

  // ── Decision Hero ──
  "decision.directive": "交易指令",
  "decision.noTradeTitle": "观望等待",
  "decision.noTradeBadge": "无操作指令",
  "decision.mainTitle": "核心交易决策",
  "decision.totalScore": "综合评分",
  "decision.buyLimit": "建议限价买入 (BUY LIMIT)",
  "decision.sellLimit": "建议限价卖出 (SELL LIMIT)",
  "decision.expiresAt": "过期时间",
  "decision.entryZone": "入场区间",
  "decision.stopLoss": "止损位 (SL)",
  "decision.takeProfit": "目标位 (TP)",
  "decision.rewardRisk": "盈亏比 (R:R)",
  "decision.cancelCondition": "计划取消条件",
  "decision.reasonsTitle": "依据与风险评估",
  "decision.scoreZone": "区间质量评分",
  "decision.scoreFill": "触及与成交概率",
  "decision.scoreAdverse": "逆向选择风险",
  "decision.evidenceTitle": "支持证据与依据",
  "decision.risksTitle": "风险因素注意事项",

  // ── Limit Plan Panel ──
  "plan.title": "挂单计划详情",
  "plan.buyTab": "Buy Limit M15",
  "plan.sellTab": "Sell Limit M15",
  "plan.stateArmed": "就绪",
  "plan.stateInvalid": "无效",
  "plan.stateObserve": "观望",
  "plan.distanceAtr": "距入场位距离",

  // ── Chart ──
  "chart.title": "M15价格地形 & EMA/RSI指标",
  "chart.subtitle": "来自Supabase的清洁数据 · 越南时间",
  "chart.source": "合成中间价（非XM买卖价）",
  "chart.updating": "更新中",
  "chart.closed": "休市",

  // ── Indicators ──
  "indicators.title": "量化特征追踪",
  "indicators.bars": "根K线",
  "indicators.volatility": "波动率百分位",
  "indicators.error": "无法读取量化数据。",

  // ── Health Panel ──
  "health.title": "数据链健康状态",
  "health.status": "状态",
  "health.usable": "达到分析标准",
  "health.unusable": "未达分析标准",

  // ── Backtest Panel ──
  "backtest.title": "历史回测验证",
  "backtest.run": "运行回测",

  // ── Risk Calculator ──
  "risk.title": "风险管理 & XM仓位计算",

  // ── Journal ──
  "journal.title": "挂单日志 & 交易笔记",

  // ── Error states ──
  "error.noData": "无法获取市场数据",
  "error.unknown": "发生未知错误。",
  "error.retry": "重试",

  // ── Bottom nav ──
  "nav.overview": "概览",
  "nav.plan": "计划",
  "nav.backtest": "回测",
  "nav.journal": "日志",
  "nav.settings": "设置",

  // ── Biometric auth ──
  "auth.unlock": "解锁",
  "auth.unlockFaceId": "使用面容ID解锁",
  "auth.unlockFingerprint": "使用指纹解锁",
  "auth.unlockBiometric": "使用生物识别解锁",
  "auth.setup": "设置生物识别安全",
  "auth.setupDesc": "使用面容ID或指纹保护您的应用",
  "auth.skip": "跳过",
  "auth.locked": "应用已锁定",

  // ── Notifications ──
  "notify.permission": "允许通知",
  "notify.permissionDesc": "在市场剧烈波动时接收警报",
  "notify.enable": "开启通知",
  "notify.disable": "关闭通知",
  "notify.volatility": "高波动率",
  "notify.priceChange": "大幅价格变动",
  "notify.regimeChange": "市场状态变化",
  "notify.rsiExtreme": "RSI极端区域",
  "notify.settings": "通知设置",
  "notify.alertTitle": "⚡ 市场警报",
  "notify.testPushDelay": "⚡ 6秒后发送Push（用于锁屏测试）",
  "notify.testPushInstant": "立即发送Push",

  // ── Install PWA ──
  "install.title": "安装应用",
  "install.desc": "将量化M15添加到主屏幕，获得原生应用体验",
  "install.button": "立即安装",
  "install.iosGuide": '点击分享按钮 ⬆ 然后选择"添加到主屏幕"',
  "install.dismiss": "稍后再说",

  // ── Offline ──
  "offline.message": "网络连接已断开",

  // ── Language ──
  "lang.switch": "切换语言",
  "lang.vi": "Tiếng Việt",
  "lang.zh": "中文",
}
