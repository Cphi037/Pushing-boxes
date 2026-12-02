// 《缚阵》M1 灰盒 · 可调参数
// 修改后保存、刷新 HTML 即生效，无需构建。
// 注意：本文件需与「缚阵_M1_灰盒.html」放在同一目录。
window.FZ_CONFIG = {

  // ── 关卡 ────────────────────────────────────────────────
  // 若同目录存在 fuzhen_levels.js，本段只作为缺省回退；测试关卡以该文件为准。
  // rows: '.'=地面  'N'=符石  'B'=妖兽  'P'=玩家  '#'=岩壁
  level: {
    rows: [
      '.........',
      '.........',
      '.........',
      '...N.N...',
      '....B....',
      '...N.N...',
      '.........',
      '.........',
      '....P....',
    ],
    threshold: 24,     // 法阵有效面积阈值
    escapeLimit: 40,   // 妖兽挣脱上限（玩家步数）
    pullEvery: 10,     // 每 N 步扯回一枚节点
  },

  // ── 画面尺寸 ────────────────────────────────────────────
  view: {
    cellPx: 58,
    pad: 18,
  },

  // ── 时间（毫秒）─────────────────────────────────────────
  timing: {
    moveTweenMs: 96,       // 玩家单步补间
    pushTweenMs: 108,      // 推动补间
    pullTweenMs: 380,      // 妖兽扯回补间
    pullFxMs: 520,         // 扯回残影/轨迹时长
    noticeMs: 1400,        // 底部提示停留
    floaterMs: 900,        // 面积增减浮动字
    winEndDelayMs: 900,    // 成阵后多久弹结算
    blockedSoundMs: 260,   // 连续撞墙时音效冷却
    holdDelayMs: 160,      // 长按方向键的首次延迟
    holdRepeatMs: 88,      // 长按方向键的重复间隔
    holdBlockedMs: 220,    // 撞墙后的重复间隔
  },

  // ── 挣脱压力 ────────────────────────────────────────────
  escape: {
    curveExponent: 2.6,    // 前缓后急：e = (步数/上限)^该值
    strainWindow: 2,       // 扯回前最后 N 步叠加挣扎脉冲
    strainFarRamp: 0.55,   // 窗口内非最后一步的脉冲倍率
    strainMin: 0.55,       // 脉冲正弦下限（0~1）
    strainAmplitude: 0.45, // 脉冲正弦振幅
    strainWeight: 0.14,    // 脉冲对整体强度的附加比例
    strainFreq: 0.019,     // 脉冲振荡频率（rad/ms）
    intensityCap: 1.15,    // 整体强度上限

    hudHotSteps: 6,        // 剩余步数 ≤ N：HUD 强红
    hudCritSteps: 10,      // 剩余步数 ≤ N：HUD 呼吸闪烁

    screenShakeFrom: 0.75, // 全局进度超过该比例才抖整屏
    screenShakeAmp: 1.9,   // 整屏最大位移（px）
    screenShakeFreq: [0.00975, 0.01575, 0.00825, 0.0135], // x1,x2,y1,y2（rad/ms）

    tremorBase: 0.35,      // 妖兽本体基础震颤（px）
    tremorGain: 3.2,       // 随强度增加的震颤
    tremorFreq: [0.0072, 0.0129, 0.0061, 0.0113],     // x1,x2,y1,y2

    spinBase: 0.0009,      // 基础转速（rad/ms）
    spinGain: 0.006,       // 随强度增加的转速
    reducedMotionScale: 0.25, // 系统“减少动态效果”时转速倍率

    scaleGain: 0.36,       // 体积随进度增长比例
    scaleStrain: 0.06,     // 体积随扯回脉冲增长比例
    outerGlowAt: 0.72,     // 超过该强度时外沿透出赤光

    pullRingRadius: 0.47,  // 扯回充能环半径（格）
    pullRingWidth: 3.5,    // 扯回充能环线宽
    pullRingHotSteps: 2,   // 剩余 ≤ N 步时充能环变亮
    telegraphGhostSteps: 3,// 距扯回 ≤ N 步时显示残影轮廓
  },

  // ── 妖兽本体 ────────────────────────────────────────────
  boss: {
    baseRadius: 0.3,       // 基础半径（格）
    auraBase: 0.7,         // 光晕基础半径（格）
    auraGrow: 0.14,        // 光晕随进度增长
    pulseFreq: 0.005,      // 呼吸频率（rad/ms）
    pulseAmp: 0.06,        // 呼吸幅度
    sealRingRadius: 0.5,   // 封印环半径（格）
    sealSpinBase: 0.02,    // 封印环基础转速（rad/ms）
    sealSpinGain: 0.09,    // 封印环随进度的额外转速
  },

  // ── 挣脱爆炸 ────────────────────────────────────────────
  burst: {
    durationMs: 950,       // 爆炸时长（失败结算也等这么久）
    baseRadius: 0.41,      // 起始半径（格）
    growEase: 0.58,        // 膨胀曲线：e = k^该值（越小越快）
    bodyGrow: 4.6,         // 本体轮廓最大膨胀倍率
    bodyFadePower: 1.4,    // 轮廓淡出曲线
    flashGrow: 5.2,        // 中心爆闪最大半径倍率
    flashCoreFade: 0.55,   // 白热核心淡出进度
    flashWarmFade: 0.7,    // 暖色核心淡出进度
    ringGrow: 9.5,         // 外冲击波膨胀倍率
    ring2Grow: 6.4,        // 内冲击波膨胀倍率
    rays: 12,              // 放射线数量
  },

  // ── 法阵面积反馈 ────────────────────────────────────────
  feedback: {
    // 颜色转金的曲线指数：越大，紫色保持得越久、后期变金越突然
    goldCurve: 2.0,
  },

  // ── 音频 ────────────────────────────────────────────────
  audio: {
    master: 1,             // 全局音量倍率（0 = 静音，1 = 默认）
  },
};
