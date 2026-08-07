export type Locale = "vi" | "zh-CN"

export type TranslationKeys = {
  // ── App ──
  "app.title": string
  "app.subtitle": string
  "app.footer": string
  "app.footer.disclaimer": string

  // ── Header ──
  "header.refresh": string
  "header.badge.live": string
  "header.badge.db": string
  "header.badge.trading": string
  "header.badge.closed": string

  // ── KPI Cards ──
  "kpi.livePrice": string
  "kpi.lastClose": string
  "kpi.realtimeTick": string
  "kpi.regime": string
  "kpi.regime.uptrend": string
  "kpi.regime.downtrend": string
  "kpi.regime.range": string
  "kpi.regime.calculating": string
  "kpi.regime.strength": string
  "kpi.dataHealth": string
  "kpi.dataHealth.pass": string
  "kpi.dataHealth.warning": string
  "kpi.dataHealth.fail": string
  "kpi.dataHealth.bars": string
  "kpi.lastBar": string
  "kpi.lastBar.timezone": string

  // ── Decision Hero ──
  "decision.directive": string
  "decision.noTradeTitle": string
  "decision.noTradeBadge": string
  "decision.mainTitle": string
  "decision.totalScore": string
  "decision.buyLimit": string
  "decision.sellLimit": string
  "decision.expiresAt": string
  "decision.entryZone": string
  "decision.stopLoss": string
  "decision.takeProfit": string
  "decision.rewardRisk": string
  "decision.cancelCondition": string
  "decision.reasonsTitle": string
  "decision.scoreZone": string
  "decision.scoreFill": string
  "decision.scoreAdverse": string
  "decision.evidenceTitle": string
  "decision.risksTitle": string

  // ── Limit Plan Panel ──
  "plan.title": string
  "plan.buyTab": string
  "plan.sellTab": string
  "plan.stateArmed": string
  "plan.stateInvalid": string
  "plan.stateObserve": string
  "plan.distanceAtr": string

  // ── Chart ──
  "chart.title": string
  "chart.subtitle": string
  "chart.source": string
  "chart.updating": string
  "chart.closed": string

  // ── Indicators ──
  "indicators.title": string
  "indicators.bars": string
  "indicators.volatility": string
  "indicators.error": string

  // ── Health Panel ──
  "health.title": string
  "health.status": string
  "health.usable": string
  "health.unusable": string

  // ── Backtest Panel ──
  "backtest.title": string
  "backtest.run": string

  // ── Risk Calculator ──
  "risk.title": string

  // ── Journal ──
  "journal.title": string

  // ── Error states ──
  "error.noData": string
  "error.unknown": string
  "error.retry": string

  // ── Bottom nav ──
  "nav.overview": string
  "nav.plan": string
  "nav.backtest": string
  "nav.journal": string
  "nav.settings": string

  // ── Biometric auth ──
  "auth.unlock": string
  "auth.unlockFaceId": string
  "auth.unlockFingerprint": string
  "auth.unlockBiometric": string
  "auth.setup": string
  "auth.setupDesc": string
  "auth.skip": string
  "auth.locked": string

  // ── Notifications ──
  "notify.permission": string
  "notify.permissionDesc": string
  "notify.enable": string
  "notify.disable": string
  "notify.volatility": string
  "notify.priceChange": string
  "notify.regimeChange": string
  "notify.rsiExtreme": string
  "notify.settings": string
  "notify.alertTitle": string
  "notify.testPushDelay": string
  "notify.testPushInstant": string

  // ── Install PWA ──
  "install.title": string
  "install.desc": string
  "install.button": string
  "install.iosGuide": string
  "install.dismiss": string

  // ── Offline ──
  "offline.message": string

  // ── Language ──
  "lang.switch": string
  "lang.vi": string
  "lang.zh": string
}

export type Translations = Record<keyof TranslationKeys, string>
