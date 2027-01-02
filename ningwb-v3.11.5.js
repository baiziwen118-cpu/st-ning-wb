(function () {
  'use strict';

  const VERSION = '3.11.5';
  const SUITE_PLUGIN_ID = 'nnwb';
  const SHARED_UFO_KEY = 'ning_shared_ufo_v1';
  const SHARED_SCENES_KEY = 'ning_shared_scenes_v1';
  const SHARED_SNIPPETS_KEY = 'ning_shared_snippets_v1';
  const SHARED_FONTS_MIGRATED_KEY = 'ning_shared_fonts_migrated_v1';
  const SUITE_BUNDLE_APP = 'ning-suite-bundle-v2';
  const SHARED_UFO_FAB_ID = 'ning-shared-ufo-fab';
  const SHARED_UFO_PANEL_ID = 'ning-shared-ufo-panel';
  const SHARED_UFO_MINI_ID = 'ning-shared-ufo-mini';
  const SHARED_UFO_STYLE_ID = 'nnwb-ufo-style';
  const COLOR_TAG_LIST = [
    { id: 'red', dot: '🔴', defaultLabel: '核心' },
    { id: 'yellow', dot: '🟡', defaultLabel: '剧情/事件' },
    { id: 'green', dot: '🟢', defaultLabel: '角色/NPC' },
    { id: 'purple', dot: '🟣', defaultLabel: '多人卡' },
    { id: 'blue', dot: '🔵', defaultLabel: '待整理' },
  ];
  const SHARED_FONT_DB_NAME = 'ning_shared_fonts_db';
  const SHARED_FONT_STORE_NAME = 'fonts';
  const SHARED_FONT_ACTIVE_KEY = 'ning_shared_font_active_v1';
  const SHARED_FONT_SYNC_EVENT = 'ning:shared-font-changed';
  const PLUGIN_SOURCE_ID = SUITE_PLUGIN_ID;
  const LEGACY_FONT_DB_NAME = 'nnwb_local_fonts_db';
  const SHARED_APIS_KEY = 'ning_shared_apis_v1';
  const SHARED_APPEARANCE_KEY = 'ning_shared_appearance_v1';
  const SHARED_BANNED_KEY = 'ning_shared_banned_v1';
  const SHARED_FAB_SLOTS_KEY = 'ning_shared_fab_slots_v1';
  const SHARED_SUITE_EVENT = 'ning:shared-suite-changed';
  const STORAGE_KEY = 'nnwb_manager_store_v2';
  const BACKUP_STORAGE_KEY = 'nnwb_manager_store_v2_autobak';
  const LEGACY_STORAGE_KEY = 'nnwb_manager_store_v1';
  const ROOT_ID = 'nnwb-root';
  const STYLE_ID = 'nnwb-style';
  const CUSTOM_FONT_STYLE_ID = 'nnwb-custom-font-style';
  const CUSTOM_FONT_LINK_ID = 'nnwb-custom-font-link';
  const CUSTOM_CSS_STYLE_ID = 'nnwb-custom-css-style';
  const ALL_THEMES = ['glass-dark', 'glass-ice', 'glass-ios26', 'dark', 'light'];
  const GLASS_THEMES = ['glass-dark', 'glass-ice', 'glass-ios26'];
  const WAND_BTN_ID = 'nnwb-wand-btn';
  const EXT_PANEL_ID = 'nnwb-ext-panel';
  const FLOAT_BTN_ID = 'nnwb-float-btn';
  const PAGE_SIZE = 30;

  const WIN = (function () {
    try {
      return window.parent && window.parent.document ? window.parent : window;
    } catch {
      return window;
    }
  })();
  const DOC = WIN.document;
  if (typeof WIN.__NNWB_CLEANUP__ === 'function') {
    try { WIN.__NNWB_CLEANUP__(); } catch {}
  }

  function getTH() {
    return window.TavernHelper || WIN.TavernHelper || window;
  }

  function getSTContext() {
    try {
      const st = WIN.SillyTavern || window.SillyTavern;
      if (st && typeof st.getContext === 'function') return st.getContext();
    } catch {
      // ignore
    }
    return null;
  }

  function notify(msg, type = 'info') {
    try {
      const t = WIN.toastr || window.toastr;
      if (t && typeof t[type] === 'function') {
        t[type](escapeHtml(String(msg ?? '')), '世界书管理');
        return;
      }
    } catch {
      // ignore
    }
    console.log(`[NNWB ${type}]`, msg);
  }

  const CHANGELOG = [
    {
      ver: 'v3.11.5',
      items: [
        '修复自绘下拉弹窗被主面板遮挡的问题：将 openCustomSelectSheet() 末尾挂载节点改为 (DOC.documentElement || DOC.body).appendChild(sheet)，与 #nnwb-root 同层挂载确保始终置顶',
      ],
    },
    {
      ver: 'v3.11.4',
      items: [
        '精准识别当前唯一生效的 {{user}} 人设世界书（按酒馆实时选中 DOM → ctx.userAvatar → chatMetadata.persona → name1 反查 → default_persona → 角色连接兜底的严格 6 级单选优先级，不再读取易残留的 window.user_avatar 或叠加同角色其他变体人设）',
        '同步收紧首页「当前 {{user}} 世界书」与聊天管家快照 captureChatStateSnapshot()：当前激活人设未绑定世界书时绝不抓别的人设顶包，彻底解决同一聊天抓出两本 {{user}} 世界书的问题',
      ],
    },
    {
      ver: 'v3.11.3',
      items: [
        '根治互斥（单选）文件夹切完新条目开关后退出再进回弹回原预设条目的 Bug：为 WB.updateEntries 新增按书串行写入队列（WB.writeQueues + waitForBookWrites / waitForAllWrites），openBook / refreshCurrentBook / openModal 读前先等落盘，toggleEntryEnabled 与 saveEditingFolder 统一 Number UID 并优先保留最近手动开启的新条目',
        '修复聊天管家与飞船场景卡抓世界书快照时漏掉 {{user}} 绑定世界书的问题：captureChatStateSnapshot 纳入 state.currentUserBooks 与 state.currentChatBooks 并回传 userBooks，抓取与还原前均先等写入队列落盘，还原后自动过一遍单选互斥校验',
      ],
    },
    {
      ver: 'v3.11.2',
      items: [
        '修复未选本地字体时点击「本地/共享字体」会瞬间弹回默认字体的 Bug：loadLocalFontFromDb() 找不到目标字体时仅清空 localFontId 与本地缓存并刷新样式，不再把 fontPreset 改回 default；applyCustomFontAndCss() 仅在 localFontId 非空时触发读库',
        '修复从其他字体切回刚才已缓存的同一本地字体时样式未重新生效的问题：loadSharedFontById() 命中已加载缓存时先调用 applyCustomFontAndCss() 再返回 true',
      ],
    },
    {
      ver: 'v3.11.1',
      items: [
        '全插件新增「通用原生 <select> 自动接管器」（upgradeAllSelects + MutationObserver + 顶层毛玻璃自绘选择弹窗，z-index 2147483600、>=8 项自动带中文 IME 保护搜索框、完整支持 optgroup 与禁用项），彻底消灭剩余 19 个原生下拉框，手机端零遮挡点选',
        '彻底根治「没选字体也会乱变」的共享字体串扰 Bug：syncSharedFont 默认改为关闭（各插件独立选字体，公共字体库仍共用）、严格校验 syncActive 禁止被动读取旧共享记录、禁止找不到字体时擅自拿 sharedFonts[0] 顶包、本地字体改用动态唯一 @font-face 名称杜绝手机缓存串字',
      ],
    },
    {
      ver: 'v3.11.0',
      items: [
        '手机端全面根治原生 <select> 弹到毛玻璃背后点不到：飞船总控舱场景卡选择全面改用一键点选胶囊、AI 绿灯补词副 API 选择升级为手机点选大卡片（显示通道名 + 模型名 + ✓），并对表单保留的少量 <select> 补齐 color-scheme 与实色 option 配色',
        '外星飞船升级「7px 极细边条模式」（fabStyle: strip | ufo，2.5 秒闲置深缩贴边 7×48px + 36×70px 隐形触控热区 + 14px 拖动防误触阈值）与「6 件套 2×3 网格入口」（新增 🪪 自设管家 nnus 与 💭 摸鱼小窗 nnbx）',
        '合体 0-Key 安全大备份（ning-suite-bundle-v2）升级纳入 6 件套：新增 nnus_manager_store_v1 与 nnbx_chatbox_store_v1（导出自动剥离 messages 聊天记录及全部 apiKey/token/secret，导入自动保留本地密钥与本地小窗记录）',
        '跨书复制（单条 / 批量）新增「📂 手动选择目标文件夹」胶囊栏（支持 🤖 智能自动匹配 / 不分组 / 指定文件夹），并严格遵守单选文件夹互斥铁律（落入 exclusive 单选组一律强制 enabled: false）',
        '新增「🩺 0-Token 本地世界书体检」：秒查绿灯漏填关键词、绿灯主触发词冲突、重复标题 / 空正文、蓝灯常驻 >3000 tok 预警，每条支持一键 📍 定位编辑 或 直接关闭',
      ],
    },
    {
      ver: 'v3.10.3',
      items: [
        '彻底修复「改正文 / 批量替换 / 跨书对比同步 / 同名覆盖」偶发误把已关闭条目重新打开的问题：所有正文与同名覆盖写入前均先冲刷待保存开关队列（flushEntryPatches），并显式锁定保留目标条目原有 enabled 开关状态',
        '新增全局统一单选互斥守卫 enforceExclusiveFolders(bookName, entries, preferredUids)：严格保证单选文件夹 0 条开启时绝不擅自打开、出现 ≥2 条开启时优先保留新选中/预设显式开启项并自动关闭同组其余条',
        '全入口接入单选互斥校验：编辑/新建单选文件夹立即收口；新建单条、批量新建、原地克隆、单条/批量跨书智能归类落入单选文件夹一律强制默认关闭（enabled: false）；全库搜开关、批量/色标全开自动互斥；单书预设与全局统一预设即使无规则变更也会强制收口旧冲突，并优先保留新预设显式开启项',
      ],
    },
    {
      ver: 'v3.10.2',
      items: [
        '单条条目开关（toggle-entry）与蓝/绿灯切换（cycle-strategy）升级为就地局部 DOM 更新：在非筛选消失视图下直接更新当前开关、灯态、顶部已开计数/Token 与所属文件夹计数，不再整页重建几百条 DOM，手机端连续点按零卡顿',
        '手机端滚动性能优化：.nnwb-body 启用 contain: layout style 与 will-change: scroll-position，并在 @media (max-width: 767px) 下保留主弹窗与子弹窗毛玻璃的同时关闭列表内部多余嵌套 backdrop-filter；主页折叠区未展开时跳过内部 HTML 字符串构建',
      ],
    },
    {
      ver: 'v3.10.1',
      items: [
        '补回手机端 @media (max-width: 767px) 防切顶与全屏贴合样式（.nnwb-backdrop align-items: stretch + overflow: hidden、.nnwb-modal margin: 0 + max-height: 100%、.nnwb-header --tt-inset-top 安全区）及 renderSharedUfoPanel 完整行内防切顶居中兜底样式',
        '修复 renderGlobalPresetModal 查看与联动编辑两个弹窗头部使用未定义 .nnwb-preview-head 的问题，改回 flex 左右对齐布局',
      ],
    },
    {
      ver: 'v3.10.0',
      items: [
        '单条与批量「复制到其他世界书」新增默认勾选的「📂 智能归入目标文件夹」：优先匹配目标书同名文件夹，其次匹配同名/相似条目（或共用≥2个主关键词）所在文件夹并紧跟其后插入，未命中则保持未分组整洁，完成提示同步汇报归位条数',
        '外星飞船「🎬 一键场景切换卡 → ➕ 管理」新增「🔄 覆盖」（用当前世界书+预设快照原位覆盖并清除旧冲突引用，含容量满保护）与「👁️ 看内容」（默认折叠 <details> 预览预设与各书开启条目或老卡绑定）',
      ],
    },
    {
      ver: 'v3.9.2',
      items: [
        '全家桶防切顶三铁律全面对齐：将主面板、外星飞船、极简4格气泡与悬浮球统一挂载到 documentElement 隔离主题 body 干扰；遮罩层改用 align-items: flex-start + 安全区变量与卡片 margin: auto 0 防短屏切顶，手机端主弹窗高度改为 100%，全局预设弹窗对齐标准子弹窗样式',
      ],
    },
    {
      ver: 'v3.9.1',
      items: [
        '紧急修复外星飞船总控舱样式冲突导致面板跑到屏幕最顶上被切掉的问题：独立样式表 ID 为 nnwb-ufo-style、所有面板选择器限定 [data-owner="nnwb"]，并为遮罩容器补齐行内安全区居中样式与 .ufo-card 安全区 max-height 滚动保护',
      ],
    },
    {
      ver: 'v3.9.0',
      items: [
        '主页「🌐 全局已启用」顶部新增「🌐 全局统一预设」：一键把此刻所有全局世界书及各自条目开关打包存为全局预设（只动全局书，不碰 Char 与 {{user}} 书），支持点击药丸秒切、当前生效高亮、🔄 覆盖更新、👁️ 看内容、✏️ 改名、删除与「保留后来新开的全局书」保护开关',
        '全局统一预设支持「🧩 联动编辑」搭积木：每本全局书可自由指定「📌 跟随某单书预设 / ⭕ 全关条目 / 📸 静态快照」，单书预设更新后全局预设自动同步用最新版',
        '单书预设新增「🔄 覆盖」原位更新按钮：用当前本书条目开关一键覆盖旧预设并保留原 ID 与绑定关系；单书预设与全局统一预设均新增「↩️ 撤销上次切换」一键无损回退',
        '外星飞船「🎬 一键场景切换卡」同步接入「🌐 全局统一预设」，可直接选用全局预设一键联动切换',
      ],
    },
    {
      ver: 'v3.8.9',
      items: [
        '外星飞船「🎬 一键场景切换卡 → ➕ 管理」新增「📸 一键抓取当前状态」：纯前端 0-Token 一步打包此刻开着的世界书与当前预设开关（不绑聊天，换卡/新开也能一键还原），支持单侧兜底提示与容量满保护',
        'applySharedSceneCard 优先恢复 wbSnap / presetSnap 快照并 100% 兼容旧版引用卡，同时友好处理已删除预设（missingPreset）提示，管理列表自动为快照卡附带「📸 快照」徽章',
      ],
    },
    {
      ver: 'v3.8.8',
      items: [
        '外星飞船新增「🧩 极简 4 格快开」与「🛸 完整总控舱」自由切换：clickMode 支持 menu / mini / quick 三档白名单，不再覆盖其他插件写入的 mini 模式',
        '新增极简 4 格快开气泡（renderSharedUfoMiniMenu）：紧贴飞船上方/旁侧防出屏弹出，2×2 大按钮网格直达四插件，底部一键展开完整总控舱或切回默认全面板，点击空白处自动关闭并清理监听',
        '完整总控舱新增「🧩 切极简 4 格模式」一键切换按钮，设置页「单击飞船行为」同步补齐第 3 档极简 4 格快开选项；极简模式下单击开 4 格气泡、长按 0.45s 直开完整总控舱',
      ],
    },
    {
      ver: 'v3.8.7',
      items: [
        '修复手机端外星飞船无法拖动的问题：改用 touchstart/mousedown 启动并在 WIN 动态挂载 touchmove（passive: false 防页面滚动）/touchend/mousemove/mouseup，拖动时关闭过渡实时跟手、松手恢复贴边吸附与 700ms 防触摸二次触发，同时保留单击与长按 450ms 功能',
        '修复 syncSharedUfo() 跨插件归属保护：若页面已有其他插件挂载的飞船（dataset.owner !== nnwb），直接跳过不覆盖其样式',
      ],
    },
    {
      ver: 'v3.8.6',
      items: [
        '修复点击绑定快照「👁️ 看内容」时因 getEntryLightMeta 拼写错误导致弹窗报错打不开的问题',
        '修复外星飞船 readUfoConfig 白名单漏掉 nnch 导致无法固定「💬 聊天管家」并会回弹覆盖的问题，设置页同步补齐四插件文案与第 4 格选项',
        '修复本书/跨书批量替换切换「🛡️ 跳过宏 / 🔤 英文整词」时旧预览未清空刷新与误执行风险',
        '修复命名预设绑定清空备注后残留旧文字、已删预设友好提示及 presetUnknownRule=keep 兼容',
        '加固 WIN.__NNWB_BRIDGE__ 聊天快照接口：跳过异常 enabledUids 绝不误关整书、按真实返回值设置 restoredGlobal、写前冲刷防抖队列并同步文件夹 muted 状态、补充 chatMeta.world_info 兜底',
      ],
    },
    {
      ver: 'v3.8.5',
      items: [
        '批量模式新增「批量标色」5 色快捷与清除；按色标筛选时右侧新增「⚡ 全开此色标 / ⚡ 全关此色标」（严格保护 🔒 锁定条目）',
        '聊天/角色绑定快照新增「✏️ 改名」备注与「👁️ 看内容」弹窗，一目了然查看已开启条目与 Token',
        '单条替换、本书批量替换与跨书批量替换全面升级安全引擎：默认开启「🛡️ 跳过已有宏 {{...}}」与「🔤 英文整词防误伤」，替换 u → {{user}} 绝不误伤 user / {{user}}',
        '精修正文框加大至 46–62dvh 并防滚动穿透，新增「⛶ 放大精修」沉浸模式（68–76dvh）',
        '新增全家桶共享「📌 常用语」快捷条（ning_shared_snippets_v1，支持 $| 光标占位符与弹窗管理），并彻底修复手机端 <> / </> / <></> 光标落点与失焦漂移',
        '外星飞船升级 4 格 2×2 入口对齐「💬 聊天管家」，合体 0-Key 备份新增 nnch 与常用语，桥接层扩展 captureChatStateSnapshot / applyChatStateSnapshot',
      ],
    },
    {
      ver: 'v3.8.4',
      items: [
        '条目操作栏优化：「📄 复制条目」一键直接克隆副本到当前条目正下方，原跨书面板按钮调整为「📤 跨书/文本」',
        '修复克隆条目（duplicateEntryBelow）：先冲刷待保存队列并加防连点锁，副本自动归入原条目所在文件夹紧后一位并同步继承彩色圆点色标',
      ],
    },
    {
      ver: 'v3.8.3',
      items: [
        '修复手机端「新建书」与「AI 绿灯词」弹窗在竖屏或弹出输入法时底部确认按钮被截断、无法滑动的问题（支持 86dvh 纵向滚动）',
        '修复副 API 地址拼接逻辑：兼容 Gemini（/v1beta/openai）、/beta、/openai 等带自定义路径接口，不再误补 /v1 导致 404',
        '修复 AI 绿灯词解析的 3 个问题：自动剥离推理模型 <think> 标签、正确解析 JSON 数组与带引号词条、取消勾选「过滤高频泛动词」时不再误杀看着/说道/觉得/知道',
        '加固 AI 生成与写回：主 API 停止时同步调用 stopGenerationById 并防未捕获异常，副 API 增加 45 秒超时保护与非 JSON/分片内容容错，修复停止后秒重开竞态；写回前先冲刷行内待保存队列并加防连点锁',
        '细节修补：新建书设全局独立异常保护、提交中防误关弹窗、切书自动清理残留批量新建面板、过滤无 URL 及已删除墓碑的共享副 API 并优先匹配当前激活副接口',
      ],
    },
    {
      ver: 'v3.8.2',
      items: [
        '主页新增「＋ 新建书」弹窗：支持实时重名拦截、空白新建或建后直达「批量粘贴拆条」，并可顺手设为全局开启、加入常用收藏或绑定当前角色',
        '修复「批量新建」强行砍掉 # 标题行的问题：默认勾选「正文保留标题行」，条目标题保持干净，正文完整保留 # 标题方便 AI 看清主题',
        '新增轻量按需「🔑 AI 智能生成精准绿灯触发词」（单条设置 + 批量模式双入口）：复用全家桶共享副 API 池或酒馆主 API，绝不存储或备份任何 API Key，支持随时停止、3 项自选过滤开关（过滤高频泛动词 / NPC 称呼外号补全 / 严禁单字与泛词）以及预览微调后一键写回',
      ],
    },
    {
      ver: 'v3.8.1',
      items: [
        '高危修复：未打开面板直接点飞船场景卡时先刷新世界书列表，彻底杜绝全局世界书被误清空，并尊重静默确认与常驻锁定参数',
        '高危修复：合体备份导入兼容 data/keys 字段并同步回写酒馆全局变量，收到跨插件 all 广播时先重载 localStorage 防止旧内存覆盖',
        '高危修复：拖拽排序仅调整显示顺序与文件夹成员顺序，不再篡改整本世界书其他条目的自定义 order 数值；修复拖曳边缘自动滚动残留',
        '高危修复：修复飞船面板「➕ 管理」场景卡按钮打不开、长按飞船松手穿透闪关、非 owner 插件抢绘面板与热重载残留僵尸飞船问题',
        '修复自定义 5 色标签名刷新/导入丢失、纯 Blob 字体读取崩溃、旧字体删光后复活及切书批量替换 0 命中残留',
      ],
    },
    {
      ver: 'v3.8.0',
      items: [
        '新增条目「🎨 彩色小圆点」5 色本地标签（红/黄/绿/紫/蓝，支持自定义名称），顶部一键极速筛选且不改原世界书 JSON',
        '新增手机端「✋ 长按手柄拖拽排序」（开启「↕ 排序」后按住 ⋮⋮ 手柄 150ms 上下拖曳，支持边缘自动滚动与一次性落盘）',
        '公共字体库底层改用 IndexedDB 游标仅读元信息，彻底避免手机导入多字体时内存爆涨闪退，清空时同步清理旧库残留',
        '外星飞船总控舱新增「🎬 一键场景切换卡」（ning_shared_scenes_v1）：点一下同步切换世界书跨书套装、预设子方案与主题',
        '设置页与飞船底部新增「📦 全家桶一键合体安全大备份」（ning-suite-bundle-v2），强制剥离全部 API Key，导入时保留本地密钥并全套同步恢复',
      ],
    },
    {
      ver: 'v3.7.4',
      items: [
        '修复搜条目退回主页后残留关键词卡空白页、批量模式 0 条导出面板卡死与子面板叠压、切书残留批量状态、pointercancel 误触打开面板及时间 NaN 边界问题',
        '手机端 UI 瘦身：书内搜索框独占第 1 整行、次级工具折叠收纳，条目行默认清爽单行 + 右侧 ⋯ 展开单行操作条',
        '批量替换升级：新增 {{char}} → char 等快捷宏胶囊、按文件夹/批量已选筛选、命中预览逐条勾选与一键撤回上次批量替换',
        '「🧹 体检」新增「假绿灯 / 泛滥触发词预警」，标出单字、高频泛词与宏占位符并支持一键直达修改',
        '接入全家桶统一「🛸 外星飞船总控舱」（ning_shared_ufo_v1）：支持三插件聚合、日夜间与毛玻璃快捷调节、固定直达/长按菜单及一键彻底关闭',
      ],
    },
    {
      ver: 'v3.7.3',
      items: [
        '修复书内「📄 导出」卡片按钮在手机端无法换行导致「⬇ 下载 .txt」右侧被截断的样式 bug，并同步优化提示文案',
        '在「☑️ 批量」模式新增「📤 导出所选」面板：勾选任意条目即可直接导出 .json、复制 JSON、复制纯文本或下载 .txt',
      ],
    },
    {
      ver: 'v3.7.2',
      items: [
        '彻底修复手机端点击悬浮球打开面板时的点击穿透（Ghost Click）问题，不再误触左上角「搜条目」或「全部」按钮',
        '关闭面板或返回主页时自动将首页搜索模式复位为「📚 搜书名」，避免卡在搜条目页',
        '全书快照 / 角色绑定 / 通用套装的保存时间补全完整年份显示（YYYY-MM-DD HH:MM）',
      ],
    },
    {
      ver: 'v3.7.1',
      items: [
        '修复未关闭全书快照弹窗直接退出主面板后，下次打开会自动弹出快照弹窗的问题',
        '修复全书快照还原时对「🔒 常驻锁定」条目的处理逻辑：改为仅保护原本已开启的锁定条目不被关闭，不再强行打开已关闭条目',
        '修复首页黄色偏离提醒横幅的「⚡ 一键归位」按钮：强制同步恢复全局世界书，不受弹窗内勾选状态影响',
        '修复通用套装行未定义背景变量（改为 --nn-surface），并在切换快照范围复选框重绘时保留弹窗滚动位置',
        '精简全书快照存储体积（移除冗余 enabledNames），且还原时若某本书条目开关无任何变动则跳过写入',
      ],
    },
    {
      ver: 'v3.7.0',
      items: [
        '新增「📸 全书快照 / 跨书套装」：支持自由勾选组合范围（🌐 全局世界书 + 👤 {{user}} 人设书 + 🎭 Char 角色书，默认全选）',
        '支持 1 聊天 1 份全书存档、1 角色 1 份全套绑定（如 全局+Char / {{user}}+Char / 三项全选），以及可复用的通用跨书大套装',
        '首页新增「⚠️ 全局书偏离提醒横幅」：切回聊天时自动检测全局世界书是否偏离本聊天存档，点一下一键归位',
        '还原支持「缺书自动跳过并提示」「尊重 🔒 常驻锁定条目」「同步恢复全局书勾选」可选项；全局板块新增「🧹 一键清场」按钮',
      ],
    },
    {
      ver: 'v3.6.2',
      items: [
        '预览弹窗「↩ 还原」按钮改为始终渲染，打开干净条目后误删正文也可随时一键还原',
        '导入世界书选择「覆盖同名世界书」时优先调用 replaceWorldbook 并校验返回值，防止覆盖失败无提示',
        '关闭悬浮球时自动调用 unregisterFabSlot() 让出全家桶悬浮占位；热重载 cleanup 补全清理 floatIdleTimer',
        'openBook 序号守卫前移至 flushEntryPatches 之前并在 catch/finally 拦截过期请求；全家桶快捷跳转先检测目标插件已安装再关闭当前面板',
      ],
    },
    {
      ver: 'v3.6.1',
      items: [
        '修复全家桶毛玻璃透明度单位不一致（百分比 ↔ 小数自动兼容），同步外观不再拉爆极值，快捷切主题同步推送全家桶',
        '补齐热重载清理钩子（__NNWB_CLEANUP__）与悬浮球防死循环联动，多次开关插件零叠加',
        '修复 450ms 延迟保存按书名分桶、快速切书防竞态、精修保存清预览草稿、文件夹拆分校验返回值与备份导入补全配置',
        '新增导出备份防泄露隐私提醒（PRIVATE 文件名 + JSON 警示字段）、toastr 弹窗 XSS 转义与字体 URL 协议安全校验',
        '优化手机端体验：修复中文输入法组词断词、关键词输入自动识别中文逗号/顿号、预览小弹窗加「↩ 还原」、浅色毛玻璃字色加深',
        '手机顶栏精简减负，新增「⛶ 全屏放大/还原」与「🛸 全家桶快捷跳转」小按钮（一键直达人设工坊 / 预设助手 / 副本工坊）',
      ],
    },
    {
      ver: 'v3.6.0',
      items: [
        '优化长标题展示：预设名、文件夹名与条目标题自动完整换行，不再折叠截断成省略号',
        '首页搜索升级：支持直接输入「角色名」查出其绑定的主/附加世界书，并显示 🎭 角色标签（300 本书纯内存索引不卡顿）',
        '默认打开模式新增「👤 直达当前 {{user}} 人设书条目」与「🎭 直达当前角色主书条目」',
        '新增「📤 预设跨书复制 / 移动」（支持单套复制与整本打包复制），采用三层智能匹配：同名 → 改名但正文一致 → 正文高相似',
        '新增「🗂️ 文件夹独立拆新书 / 单导 JSON」：任意文件夹可一键单独导出 .json 或拆分成独立新世界书',
        '新增「🎯 绿灯模拟触发试跑器」：粘贴文本或一键读取最近聊天，实时测出命中哪些绿灯关键词与总 Token 开销',
      ],
    },
    {
      ver: 'v3.5.3',
      items: [
        '接入「🔗 宁宁全家桶共享中枢」：与人设工坊、预设助手、副本工坊实时同步主题、毛玻璃透明/模糊度、字号与自定义 CSS 皮肤槽位',
        '新增「🫧 悬浮球防重叠自动错开」（ning_shared_fab_slots_v1）：多插件同时开悬浮球时自动保持 >= 56px 间距不叠罗汉',
        '设置页新增「🔗 宁宁全家桶共享中枢」控制卡片，可随时独立开关外观同步与悬浮球错开，或一键立即拉取最新全家桶外观',
      ],
    },
    {
      ver: 'v3.5.2',
      items: [
        '接入「宁宁全家桶 · 通用公共字体库」(ning_shared_fonts_db)，与人设工坊、预设助手等插件共享同一套本地字体书架',
        '支持「📂 导入整个字体文件夹」与「📁 批量多选字体文件」自动去重入库，并自动迁移旧版单字体不丢失',
        '新增「🔗 全家桶同步此字体」联动开关：任一宁宁插件切换字体，其他已打开插件自动实时同步生效',
      ],
    },
    {
      ver: 'v3.5.1',
      items: [
        '新增「🔄 同步同名」：编辑或预览条目后，可一键列出其他世界书中的同名条目并直接勾选覆盖（可选同步灯态/位置/深度），免去跨书页手动扫描',
        '字体美化新增「📁 本地字体文件」：支持直接选择手机/电脑本地 .ttf / .otf / .woff2 / .woff 字体文件，存大容量本地库不爆缓存',
        '优化「夜间毛玻璃」居中弹窗质感：大幅调轻深色底并拉高模糊度与玻璃高光边，且联动透明度滑块，彻底消除发黑感',
        '条目列表新增「🔵 蓝灯」「🟢 绿灯」一键筛选胶囊；批量模式新增「⚙️ 批量改参数」支持统一修改灯态/位置/深度/顺序/概率',
        '首页搜索框旁新增「📚 搜书名 / 🔎 搜条目」切换，可一键全库搜正文与关键词并直达精修',
      ],
    },
    {
      ver: 'v3.5.0',
      items: [
        '新增可点击版本号打开的「📋 更新日志」弹窗（设置页底部也可随时查看）',
        '自定义 CSS 升级为多套「🎨 皮肤槽位」，支持命名保存与一键切换皮肤',
        '新增「🗑️ 临时回收站」，单条/批量删除后保留最近 5 条可一键捞回',
        '🧹 体检升级「绿灯关键词巡检」，查出空关键词绿灯与中文逗号并支持一键修复',
        '首页绑定区新增「📊 计算本聊天总 Token」，汇总角色/聊天/人设/全局书常驻蓝灯开销',
      ],
    },
    {
      ver: 'v3.4.0',
      items: [
        '新增「🧊 冰川淡蓝玻璃」与「🍏 仿 iOS 26 玻璃」主题，小弹窗严格跟随当前主题联动并支持直接改标题',
        '新增「✍️ 字体美化与字号」：内置 4 种字体风格 + URL 导入外部字体 + 12–18px 字号滑块',
        '新增「🎨 自定义 CSS 主题美化」与一键导出「AI 美化需求.md」',
        '新增标准世界书 .json 导入（新建或追加）与导出 / 复制 JSON',
        '悬浮球支持 28–64px 大小与 0%–80% 贴边藏匿深度滑块',
      ],
    },
    {
      ver: 'v3.3.1',
      items: [
        '修复打开面板时手机端自动弹搜索输入法的问题',
        '设置页新增默认首页视图（完整首页 / 仅当前角色与 {{user}} 绑定）与「🔄 记住上次停留页面」',
        '搜索框独立占满整行并带清空按钮；点击条目标题支持「🪟 完整小弹窗」与「📝 原地展开」切换',
        '批量新建支持 <标签>正文</标签> 成对识别；点新建/文件夹自动滚回顶部并新增「⬆ 回顶」按钮',
      ],
    },
    {
      ver: 'v3.3.0',
      items: [
        '新增「📥 批量新建」：统一固定蓝/绿灯、位置、深度、顺序、概率与文件夹，粘贴任意文本自动分条预览微调',
      ],
    },
    {
      ver: 'v3.2.0 – v3.2.2',
      items: [
        '当前绑定区补全当前/对话绑定 {{user}} 人设书与聊天绑定书；常用收藏支持上下排序',
        '预设新增实时红蓝绿差异对比、新增条目默认关、隐私遮罩（模糊/首字/隐藏+小眼睛）、聊天/角色手动绑定与上次聊天快照',
        '新增条目原地展开快速修改、切页记住滚动位置、编辑页「🔎 仅本条替换」及可选人设工坊联动',
      ],
    },
    {
      ver: 'v3.0.0 – v3.1.5',
      items: [
        '上线 iOS 液态玻璃主题与透明/模糊滑块、文件夹分组（智能记忆原开关/单选互斥）、文件夹与平铺视图切换',
        '新增批量模式（含选中直接新建文件夹）、跨书同步对比与合并编辑、体检去重、纯文本导出与双层缓存防丢保护',
      ],
    },
  ];

  const DEFAULT_STORE = {
    theme: 'glass-dark',
    glassOpacity: 38,
    glassBlur: 20,
    buttons: {
      wand: true,
      extension: true,
      floating: false,
    },
    floatingPos: {
      top: 120,
      left: null,
      right: 16,
      bottom: null,
    },
    floatingIcon: '📖',
    floatingSize: 44,
    floatingIdleOpacity: 30,
    floatingTuckDepth: 55,
    fontPreset: 'default',
    customFontUrl: '',
    customFontName: '',
    localFontId: '',
    localFontName: '',
    localFontSize: 0,
    syncSharedFont: false,
    syncSharedAppearance: true,
    syncFabAutoStagger: true,
    fontSize: 13,
    customCss: '',
    customCssSkins: [],
    entryViewMode: 'folder',
    presetUnknownRule: 'off',
    presetMaskMode: 'none',
    homeDefaultMode: 'all',
    entryPreviewMode: 'modal',
    rememberLastView: false,
    favorites: [],
    scanConfig: {
      mode: 'whitelist',
      whitelist: [],
      blacklist: [],
    },
    suiteSnapshots: {
      chats: {},
      chars: {},
      scenes: [],
    },
    globalPresets: [],
    globalPresetKeepExtra: true,
    lastGlobalPresetId: '',
    books: {},
  };

  function normalizeColorTagNames(raw) {
    const out = {};
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      COLOR_TAG_LIST.forEach((c) => {
        if (typeof raw[c.id] === 'string' && raw[c.id].trim()) {
          out[c.id] = raw[c.id].trim().slice(0, 12);
        }
      });
    }
    return out;
  }

  function normalizeLoadedStore(parsed) {
    if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT_STORE);
    return {
      theme: ALL_THEMES.includes(parsed.theme) ? parsed.theme : DEFAULT_STORE.theme,
      glassOpacity: Number.isFinite(Number(parsed.glassOpacity)) ? Math.max(15, Math.min(85, Number(parsed.glassOpacity))) : DEFAULT_STORE.glassOpacity,
      glassBlur: Number.isFinite(Number(parsed.glassBlur)) ? Math.max(4, Math.min(36, Number(parsed.glassBlur))) : DEFAULT_STORE.glassBlur,
      buttons: { ...DEFAULT_STORE.buttons, ...(parsed.buttons || {}) },
      floatingPos: { ...DEFAULT_STORE.floatingPos, ...(parsed.floatingPos || {}) },
      floatingIcon: typeof parsed.floatingIcon === 'string' && parsed.floatingIcon.trim() ? parsed.floatingIcon.trim().slice(0, 4) : DEFAULT_STORE.floatingIcon,
      floatingSize: Number.isFinite(Number(parsed.floatingSize)) ? Math.max(28, Math.min(64, Number(parsed.floatingSize))) : DEFAULT_STORE.floatingSize,
      floatingIdleOpacity: Number.isFinite(Number(parsed.floatingIdleOpacity)) ? Math.max(10, Math.min(85, Number(parsed.floatingIdleOpacity))) : DEFAULT_STORE.floatingIdleOpacity,
      floatingTuckDepth: Number.isFinite(Number(parsed.floatingTuckDepth)) ? Math.max(0, Math.min(80, Number(parsed.floatingTuckDepth))) : DEFAULT_STORE.floatingTuckDepth,
      fontPreset: ['default', 'serif', 'round', 'mono', 'custom', 'local'].includes(parsed.fontPreset) ? parsed.fontPreset : 'default',
      customFontUrl: typeof parsed.customFontUrl === 'string' ? parsed.customFontUrl.trim() : '',
      customFontName: typeof parsed.customFontName === 'string' ? parsed.customFontName.trim() : '',
      localFontId: typeof parsed.localFontId === 'string' ? parsed.localFontId.trim() : '',
      localFontName: typeof parsed.localFontName === 'string' ? parsed.localFontName.trim() : '',
      localFontSize: Number.isFinite(Number(parsed.localFontSize)) ? Math.max(0, Number(parsed.localFontSize)) : 0,
      syncSharedFont: parsed.syncSharedFont === true,
      syncSharedAppearance: parsed.syncSharedAppearance === undefined ? true : Boolean(parsed.syncSharedAppearance),
      syncFabAutoStagger: parsed.syncFabAutoStagger === undefined ? true : Boolean(parsed.syncFabAutoStagger),
      fontSize: Number.isFinite(Number(parsed.fontSize)) ? Math.max(12, Math.min(18, Number(parsed.fontSize))) : 13,
      customCss: typeof parsed.customCss === 'string' ? parsed.customCss : '',
      customCssSkins: Array.isArray(parsed.customCssSkins)
        ? parsed.customCssSkins.filter((s) => s && typeof s.name === 'string' && typeof s.css === 'string')
        : [],
      colorTagNames: normalizeColorTagNames(parsed.colorTagNames),
      entryViewMode: parsed.entryViewMode === 'flat' ? 'flat' : 'folder',
      presetUnknownRule: parsed.presetUnknownRule === 'keep' ? 'keep' : 'off',
      presetMaskMode: ['none', 'blur', 'first', 'hidden'].includes(parsed.presetMaskMode)
        ? parsed.presetMaskMode
        : 'none',
      homeDefaultMode: ['all', 'current', 'user_entries', 'char_entries'].includes(parsed.homeDefaultMode) ? parsed.homeDefaultMode : 'all',
      entryPreviewMode: parsed.entryPreviewMode === 'inline' ? 'inline' : 'modal',
      rememberLastView: Boolean(parsed.rememberLastView),
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      scanConfig: {
        mode: ['whitelist', 'blacklist', 'all'].includes(parsed.scanConfig?.mode)
          ? parsed.scanConfig.mode
          : 'whitelist',
        whitelist: Array.isArray(parsed.scanConfig?.whitelist) ? parsed.scanConfig.whitelist : [],
        blacklist: Array.isArray(parsed.scanConfig?.blacklist) ? parsed.scanConfig.blacklist : [],
      },
      suiteSnapshots: {
        chats:
          parsed.suiteSnapshots?.chats && typeof parsed.suiteSnapshots.chats === 'object'
            ? parsed.suiteSnapshots.chats
            : {},
        chars:
          parsed.suiteSnapshots?.chars && typeof parsed.suiteSnapshots.chars === 'object'
            ? parsed.suiteSnapshots.chars
            : {},
        scenes: Array.isArray(parsed.suiteSnapshots?.scenes) ? parsed.suiteSnapshots.scenes : [],
      },
      globalPresets: Array.isArray(parsed.globalPresets)
        ? parsed.globalPresets.filter((g) => g && typeof g.id === 'string' && typeof g.name === 'string')
        : [],
      globalPresetKeepExtra: parsed.globalPresetKeepExtra === undefined ? true : Boolean(parsed.globalPresetKeepExtra),
      lastGlobalPresetId: typeof parsed.lastGlobalPresetId === 'string' ? parsed.lastGlobalPresetId : '',
      books: parsed.books && typeof parsed.books === 'object' ? parsed.books : {},
    };
  }

  function syncStoreToGlobalVar(storeObj) {
    try {
      const th = getTH();
      if (th && typeof th.insertOrAssignVariables === 'function') {
        th.insertOrAssignVariables({ [STORAGE_KEY]: storeObj }, { type: 'global' });
      }
    } catch {
      // ignore
    }
  }

  function reloadStoreFromLocalStorage() {
    try {
      const raw = WIN.localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      state.store = normalizeLoadedStore(parsed);
      syncStoreToGlobalVar(state.store);
      return true;
    } catch {
      return false;
    }
  }

  function loadStore() {
    try {
      let raw = null;
      const th = getTH();
      if (th && typeof th.getVariables === 'function') {
        try {
          const gVars = th.getVariables({ type: 'global' });
          if (gVars && gVars[STORAGE_KEY]) {
            raw = typeof gVars[STORAGE_KEY] === 'string' ? gVars[STORAGE_KEY] : JSON.stringify(gVars[STORAGE_KEY]);
          }
        } catch {
          // ignore
        }
      }
      if (!raw) {
        raw =
          WIN.localStorage.getItem(STORAGE_KEY) ||
          WIN.localStorage.getItem(BACKUP_STORAGE_KEY) ||
          WIN.localStorage.getItem(LEGACY_STORAGE_KEY);
      }
      if (!raw) return structuredClone(DEFAULT_STORE);
      const parsed = JSON.parse(raw);
      try {
        const hasData =
          (parsed.books && Object.keys(parsed.books).length > 0) ||
          (Array.isArray(parsed.favorites) && parsed.favorites.length > 0);
        if (hasData) {
          WIN.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(parsed));
        }
      } catch {
        // ignore
      }
      return normalizeLoadedStore(parsed);
    } catch {
      return structuredClone(DEFAULT_STORE);
    }
  }

  function saveStore() {
    try {
      WIN.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.store));
      const th = getTH();
      if (th && typeof th.insertOrAssignVariables === 'function') {
        th.insertOrAssignVariables({ [STORAGE_KEY]: state.store }, { type: 'global' });
      }
    } catch (err) {
      console.error('[NNWB] 保存配置失败:', err);
    }
  }

  function getBookData(bookName) {
    if (!state.store.books[bookName]) {
      state.store.books[bookName] = {
        presets: [],
        lockedUids: [],
        folders: [],
        chatBindings: {},
        charBindings: {},
        lastChatSnapshot: null,
      };
    }
    const data = state.store.books[bookName];
    if (!Array.isArray(data.presets)) data.presets = [];
    if (!Array.isArray(data.lockedUids)) data.lockedUids = [];
    if (!Array.isArray(data.folders)) data.folders = [];
    if (!data.chatBindings || typeof data.chatBindings !== 'object') data.chatBindings = {};
    if (!data.charBindings || typeof data.charBindings !== 'object') data.charBindings = {};
    if (data.lastChatSnapshot === undefined) data.lastChatSnapshot = null;
    if (!data.colorTags || typeof data.colorTags !== 'object') data.colorTags = {};
    return data;
  }

  const state = {
    store: loadStore(),
    isOpen: false,
    view: 'home',
    homeSearch: '',
    // 主页全部板块默认折叠，点击展开
    homeCollapsed: { favorites: true, currentChar: true, persona: true, global: true, all: true },
    allBooksLimit: PAGE_SIZE,
    allNames: [],
    globalSet: new Set(),
    currentCharList: [],
    currentChatBooks: [],
    activeUserBook: '',
    currentUserBooks: [],
    personaBooks: [],
    revealedPresetIds: new Set(),
    showLastChatEntries: false,
    currentBook: null,
    bookTab: 'presets',
    entries: [],
    entrySearch: '',
    entryFilter: 'all',
    expandedSettingsUids: new Set(),
    expandedPreviewUids: new Set(),
    inlinePreviewDrafts: {},
    inlinePreviewNameDrafts: {},
    previewModalUid: null,
    showWbImport: false,
    wbImportMode: 'new',
    wbImportName: '',
    wbImportTargetBook: '',
    wbImportRaw: '',
    showChangelog: false,
    recycleBin: [],
    customCssSkinName: '',
    chatTokenReport: null,
    chatTokenLoading: false,
    suppressInputUntil: 0,
    suppressClickUntil: 0,
    homeShowAllOverride: false,
    lastSession: null,
    forceScrollTop: false,
    entriesScrollTop: 0,
    singleFindOpen: false,
    singleFindText: '',
    singleReplaceText: '',
    singleFindCase: false,
    singleSkipMacros: true,
    singleWholeWord: true,
    singleFocusMode: false,
    batchSkipMacros: true,
    batchWholeWord: true,
    crossBatchSkipMacros: true,
    crossBatchWholeWord: true,
    bindEntriesModal: null,
    snippetsModal: null,
    globalPresetBusy: false,
    globalPresetMgrOpen: false,
    globalPresetModal: null,
    lastSinglePresetUndo: null,
    lastGlobalPresetUndo: null,
    lastToggledOnUid: {},
    // 跨书复制面板状态
    copyPanelUid: null,
    copyTargetSearch: '',
    copyTargetBooks: new Set(),
    copyTargetFolderMap: {},
    copySmartFolder: true,
    // 批量跨书复制目标文件夹映射
    batchCopyTargetFolderMap: {},
    // 0-Token 本地世界书体检弹窗
    healthCheckModal: null,
    // 新建条目表单状态
    creatingEntry: null,
    batchCreating: null,
    showPasteImport: false,
    pasteImportText: '',
    // 批量多选模式状态
    batchSelectMode: false,
    batchSelectedUids: new Set(),
    batchCopyOpen: false,
    batchExportOpen: false,
    expandedRowActionsUid: null,
    showBookMoreTools: false,
    entryColorFilter: 'all',
    dragSortMode: false,
    batchFolderFilter: '',
    batchPreviewSelectedUids: new Set(),
    batchReplaceTargetUids: null,
    lastBatchReplaceUndo: null,
    batchCopySearch: '',
    batchCopyTargets: new Set(),
    // 文件夹编辑状态
    editingFolder: null,
    folderEntrySearch: '',
    // 单条编辑撤回快照 & 草稿暂存
    lastSavedSnapshots: {},
    unsavedDrafts: {},
    // 跨书同步与批量工具状态
    crossTab: 'compare',
    crossScopeSearch: '',
    crossRefBook: '',
    crossCompareTargets: new Set(),
    crossCompareSearch: '',
    crossCompareLoading: false,
    crossCompareProgress: '',
    crossCompareResult: null,
    crossCompareSameCollapsed: true,
    crossExpandedDiffKeys: new Set(),
    crossBatchFind: '',
    crossBatchReplace: '',
    crossBatchScope: 'all',
    crossBatchCase: false,
    crossBatchLoading: false,
    crossBatchProgress: '',
    crossBatchPreview: null,
    crossBatchSelectedBooks: new Set(),
    // v3.0: 对比合并编辑 + 跨书批量单条微调 + 导出面板
    crossMergeKey: null,
    crossMergeDraft: '',
    crossBatchExpandedBooks: new Set(),
    crossBatchEditTarget: null,
    showBookExportBar: false,
    // v3.1: 预设展开预览、本Book体检清理、批量移入文件夹、跨书找条目
    expandedPresetIds: new Set(),
    showBookAuditBar: false,
    batchMoveFolderId: '',
    batchNewFolderOpen: false,
    batchNewFolderName: '',
    batchNewFolderExclusive: false,
    crossFindQuery: '',
    crossFindLoading: false,
    crossFindProgress: '',
    crossFindResults: null,
    editingPreset: null,
    presetEntrySearch: '',
    replaceSubTab: 'single',
    selectedEntryUid: null,
    singleDraftName: '',
    singleDraftContent: '',
    batchFind: '',
    batchReplace: '',
    batchScope: 'all',
    batchCaseSensitive: false,
    batchPreview: null,
    // v3.5.1: 本地字体 URL、同名条目一键同步、批量改参数、首页全库搜条目
    localFontObjectUrl: '',
    localFontLoadedId: '',
    localFontLoading: false,
    sharedFonts: [],
    sharedFontsLoaded: false,
    sameNameSync: null,
    batchParamOpen: false,
    batchParamDraft: { strategy: '', position: '', depth: '', order: '', probability: '' },
    homeSearchScope: 'book',
    homeEntrySearching: false,
    homeEntryResults: [],
    homeEntrySearchQuery: '',
    // v3.6.0: 角色绑定索引、预设跨书复制弹窗、文件夹拆分导出弹窗、绿灯试跑器弹窗
    charBookMap: new Map(),
    presetCopyModal: null,
    folderSplitModal: null,
    greenSimModal: null,
    newBookModal: null,
    aiKeyModal: null,
    aiKeyPrefs: {
      sourceId: '',
      filterVerbs: true,
      npcAliases: true,
      strictNoBroad: true,
      writeMode: 'append',
    },
    isFullscreen: false,
    showSuiteJumper: false,
    showSuiteSnapModal: false,
    suiteSnapBusy: false,
    suiteSnapScopes: { global: true, user: true, char: true },
    suiteSnapRestoreGlobal: true,
    suiteSnapRespectLocked: true,
    suiteSnapSceneName: '',
    loading: false,
  };
  let bookLoadSeq = 0;
  let activeAiKeyAbortController = null;

  let inlineSaveTimer = null;
  let pendingEntryPatches = {};

  const WB = {
    getAllNames() {
      const th = getTH();
      if (typeof th.getWorldbookNames === 'function') {
        return th.getWorldbookNames() || [];
      }
      const ctx = getSTContext();
      return ctx?.worldNames || [];
    },

    getGlobalNames() {
      const th = getTH();
      if (typeof th.getGlobalWorldbookNames === 'function') {
        return th.getGlobalWorldbookNames() || [];
      }
      return [];
    },

    async setGlobalNames(names) {
      const th = getTH();
      if (typeof th.rebindGlobalWorldbooks === 'function') {
        await th.rebindGlobalWorldbooks(names);
        return true;
      }
      notify('当前酒馆助手版本不支持修改全局开关', 'warning');
      return false;
    },

    getCurrentCharBooks() {
      const th = getTH();
      const list = [];
      try {
        if (typeof th.getCharWorldbookNames === 'function') {
          const res = th.getCharWorldbookNames('current');
          if (res?.primary) list.push(res.primary);
          if (Array.isArray(res?.additional)) {
            res.additional.forEach((b) => {
              if (b && !list.includes(b)) list.push(b);
            });
          }
        }
      } catch {
        // ignore
      }
      return list;
    },

    async getEntries(bookName) {
      const th = getTH();
      if (typeof th.getWorldbook === 'function') {
        const list = await th.getWorldbook(bookName);
        return Array.isArray(list) ? list : [];
      }
      throw new Error('未检测到酒馆助手 getWorldbook 接口');
    },

    async createBook(bookName, entries, { overwrite = false } = {}) {
      const th = getTH();
      if (overwrite && typeof th.replaceWorldbook === 'function') {
        const res = await th.replaceWorldbook(bookName, entries);
        if (res === false) {
          throw new Error('酒馆助手覆盖世界书失败（replaceWorldbook 返回 false）');
        }
        return true;
      }
      if (typeof th.createWorldbook === 'function') {
        const res = await th.createWorldbook(bookName, entries);
        if (res === false) {
          throw new Error('酒馆助手新建世界书失败（createWorldbook 返回 false）');
        }
        return true;
      }
      if (typeof th.replaceWorldbook === 'function') {
        const res = await th.replaceWorldbook(bookName, entries);
        if (res === false) {
          throw new Error('酒馆助手写入世界书失败（replaceWorldbook 返回 false）');
        }
        return true;
      }
      throw new Error('当前酒馆助手版本不支持新建或覆盖世界书接口');
    },

    writeQueues: new Map(),

    async updateEntries(bookName, updater) {
      const prev = this.writeQueues.get(bookName) || Promise.resolve();
      const task = prev.then(async () => {
        const th = getTH();
        if (typeof th.updateWorldbookWith === 'function') {
          return await th.updateWorldbookWith(bookName, updater, { render: 'debounced' });
        }
        if (typeof th.getWorldbook === 'function' && typeof th.replaceWorldbook === 'function') {
          const current = await th.getWorldbook(bookName);
          const next = updater(current);
          await th.replaceWorldbook(bookName, next, { render: 'debounced' });
          return next;
        }
        throw new Error('未检测到酒馆助手世界书写入接口');
      });
      const tail = task.catch(() => {});
      this.writeQueues.set(bookName, tail);
      tail.finally(() => {
        if (this.writeQueues.get(bookName) === tail) {
          this.writeQueues.delete(bookName);
        }
      });
      return task;
    },

    async waitForBookWrites(bookName) {
      if (!bookName) return;
      const pending = this.writeQueues.get(bookName);
      if (pending) await pending;
    },

    async waitForAllWrites() {
      const list = Array.from(this.writeQueues.values());
      if (list.length > 0) await Promise.all(list);
    },
  };

  function refreshBooksLite() {
    const allNames = WB.getAllNames().slice().sort((a, b) => a.localeCompare(b, 'zh-CN'));
    const allSet = new Set(allNames);
    state.allNames = allNames;
    state.globalSet = new Set(WB.getGlobalNames());
    state.currentCharList = WB.getCurrentCharBooks();

    const personaMap = new Map();
    try {
      const ctx = getSTContext();
      const powerUser = ctx?.powerUserSettings || WIN.power_user || null;
      if (powerUser && powerUser.persona_descriptions) {
        const personaNames = powerUser.personas || {};
        for (const [key, desc] of Object.entries(powerUser.persona_descriptions)) {
          const lorebook = desc?.lorebook;
          if (lorebook && allSet.has(lorebook)) {
            const pName = personaNames[key] || key.replace(/\.[^.]+$/, '');
            if (!personaMap.has(lorebook)) personaMap.set(lorebook, new Set());
            personaMap.get(lorebook).add(pName);
          }
        }
      }
    } catch (err) {
      console.warn('[NNWB] 读取人设世界书失败:', err);
    }

    state.personaBooks = Array.from(personaMap.entries())
      .map(([name, ownersSet]) => ({ name, owners: Array.from(ownersSet) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

    // 构建「世界书名 -> 绑定角色名列表」内存索引（不读任何正文，300 本书毫秒级完成）
    const charBookMap = new Map();
    try {
      const ctxC = getSTContext();
      const chars = Array.isArray(ctxC?.characters) ? ctxC.characters : [];
      const addCharBook = (bName, cName) => {
        if (!bName || typeof bName !== 'string' || !allSet.has(bName) || !cName) return;
        if (!charBookMap.has(bName)) charBookMap.set(bName, new Set());
        charBookMap.get(bName).add(cName);
      };
      for (const ch of chars) {
        if (!ch) continue;
        const cName = String(ch.name || '').trim();
        if (!cName) continue;
        const mainW = ch.data?.extensions?.world || ch.world || '';
        if (mainW) addCharBook(mainW, cName);
        const extraW = ch.data?.extensions?.extra_worlds;
        if (Array.isArray(extraW)) {
          extraW.forEach((w) => addCharBook(w, cName));
        }
      }
    } catch {
      // ignore
    }
    state.charBookMap = new Map(
      Array.from(charBookMap.entries()).map(([k, v]) => [k, Array.from(v)])
    );

    // 解析当前唯一真实生效的 {{user}} 人设世界书 + 当前聊天单独绑定世界书
    let activeUserBook = '';
    let currentUserBooks = [];
    const curChatBookSet = new Set();
    try {
      const ctx = getSTContext();
      const powerUser = ctx?.powerUserSettings || WIN.power_user || null;
      const personaDescs = powerUser?.persona_descriptions || {};
      const personaNames = powerUser?.personas || {};
      const chatMeta = ctx?.chatMetadata || ctx?.chat_metadata || WIN.chat_metadata || {};
      const curCharObj = ctx?.characters?.[ctx?.characterId] || null;
      const curCharAvatar = curCharObj?.avatar || '';
      const curCharName = ctx?.name2 || curCharObj?.name || '';

      // 1) 酒馆原生「当前聊天单独绑定」的世界书
      const chatLore = chatMeta?.world_info;
      if (typeof chatLore === 'string' && chatLore && allSet.has(chatLore) && !state.currentCharList.includes(chatLore)) {
        curChatBookSet.add(chatLore);
      }

      // 2) 严格单选优先级解析当前唯一生效的 {{user}} 人设（与 ninguser v1.0.5 对齐）
      const chatPersona = typeof chatMeta?.persona === 'string' ? chatMeta.persona.trim() : '';
      const defaultPersona = typeof powerUser?.default_persona === 'string' ? powerUser.default_persona.trim() : '';
      const hasPersonaKey = (k) =>
        Boolean(k && (Object.prototype.hasOwnProperty.call(personaNames, k) || Object.prototype.hasOwnProperty.call(personaDescs, k)));

      let activeKey = '';

      // 优先级 1：酒馆原生实时 DOM 选中的人设头像
      try {
        const selEl = DOC.querySelector('#user_avatar_block .avatar-container.selected');
        if (selEl) {
          let domKey = selEl.getAttribute?.('data-avatar-id') || selEl.dataset?.avatarId || '';
          if (!domKey) {
            const imgSrc = selEl.querySelector?.('img')?.getAttribute?.('src') || '';
            const m = imgSrc.match(/([^/?#]+\.(?:png|jpe?g|webp|gif))$/i);
            if (m) {
              try {
                domKey = decodeURIComponent(m[1]);
              } catch {
                domKey = m[1];
              }
            }
          }
          if (domKey) activeKey = String(domKey).trim();
        }
      } catch {
        // ignore DOM lookup error
      }

      // 优先级 2：ctx.userAvatar（仅当存在有效人设记录，不再读易污染的 WIN.user_avatar）
      if (!activeKey && typeof ctx?.userAvatar === 'string' && ctx.userAvatar.trim()) {
        const cand = ctx.userAvatar.trim();
        if (hasPersonaKey(cand)) activeKey = cand;
      }

      // 优先级 3：chatMetadata.persona（当前聊天锁定的人设）
      if (!activeKey && chatPersona) {
        activeKey = chatPersona;
      }

      // 优先级 4：ctx.name1 在 personaNames 中反查（同名优先级：chatPersona -> defaultPersona -> 有 lorebook -> 第一个）
      if (!activeKey && typeof ctx?.name1 === 'string' && ctx.name1.trim()) {
        const matchedKeys = Object.entries(personaNames)
          .filter(([, nm]) => nm === ctx.name1)
          .map(([k]) => k);
        if (matchedKeys.length > 0) {
          activeKey =
            (chatPersona && matchedKeys.includes(chatPersona) ? chatPersona : '') ||
            (defaultPersona && matchedKeys.includes(defaultPersona) ? defaultPersona : '') ||
            matchedKeys.find((k) => Boolean(personaDescs[k]?.lorebook)) ||
            matchedKeys[0];
        }
      }

      // 优先级 5：powerUser.default_persona
      if (!activeKey && defaultPersona) {
        activeKey = defaultPersona;
      }

      // 优先级 6：仅当上述 1–5 均未命中时，取第一条 connections 匹配当前角色/群组的人设兜底
      if (!activeKey) {
        for (const [key, desc] of Object.entries(personaDescs)) {
          if (!desc || !Array.isArray(desc.connections)) continue;
          const matchedChar = desc.connections.some(
            (c) =>
              c &&
              ((c.type === 'character' &&
                ((curCharAvatar && c.id === curCharAvatar) || (curCharName && c.id === curCharName))) ||
                (c.type === 'group' && ctx?.groupId && c.id === ctx.groupId))
          );
          if (matchedChar) {
            activeKey = key;
            break;
          }
        }
      }

      // 只保留这 1 个当前生效人设绑定的世界书（未绑定则留空，绝不抓取其他人设顶包）
      const lb = activeKey && typeof personaDescs[activeKey]?.lorebook === 'string' ? personaDescs[activeKey].lorebook : '';
      if (lb && allSet.has(lb)) {
        const pName = personaNames[activeKey] || activeKey.replace(/\.[^.]+$/, '');
        activeUserBook = lb;
        currentUserBooks = [{ name: lb, owners: [`当前人设:${pName}`] }];
      }
    } catch (err) {
      console.warn('[NNWB] 读取当前唯一生效 user 世界书失败:', err);
    }

    state.currentChatBooks = Array.from(curChatBookSet);
    state.activeUserBook = activeUserBook;
    state.currentUserBooks = currentUserBooks;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatOwnerSuffix(owners, prefix = '') {
    if (!owners || owners.length === 0) return '';
    if (owners.length === 1) return `${prefix}${owners[0]}`;
    return `${prefix}${owners[0]} +${owners.length - 1}`;
  }

  // 轻量估算 Token（中文约 0.7 token/字，英文与符号约 0.27 token/字符）
  function estimateTokens(text) {
    const str = String(text || '');
    if (!str) return 0;
    let cjk = 0;
    let other = 0;
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if (
        (code >= 0x4e00 && code <= 0x9fff) ||
        (code >= 0x3400 && code <= 0x4dbf) ||
        (code >= 0x3000 && code <= 0x303f) ||
        (code >= 0xff00 && code <= 0xffef)
      ) {
        cjk++;
      } else {
        other++;
      }
    }
    return Math.max(1, Math.ceil(cjk * 0.7 + other / 3.7));
  }

  function getBookTokenStats(entries) {
    let enabledTokens = 0;
    let totalTokens = 0;
    for (const e of entries || []) {
      const t = estimateTokens(e.content || '');
      totalTokens += t;
      if (e.enabled) enabledTokens += t;
    }
    return { enabledTokens, totalTokens };
  }

  function isFavoriteBook(bookName) {
    return Array.isArray(state.store.favorites) && state.store.favorites.includes(bookName);
  }

  function toggleFavoriteBook(bookName) {
    if (!Array.isArray(state.store.favorites)) state.store.favorites = [];
    const idx = state.store.favorites.indexOf(bookName);
    if (idx >= 0) {
      state.store.favorites.splice(idx, 1);
      notify(`已取消收藏「${bookName}」`, 'info');
    } else {
      state.store.favorites.unshift(bookName);
      notify(`已收藏「${bookName}」`, 'success');
    }
    saveStore();
    renderModalContent(true);
  }

  function moveFavoriteBook(bookName, direction) {
    if (!Array.isArray(state.store.favorites)) return;
    const allSet = new Set(state.allNames);
    // 清理已不存在的旧书名，确保索引对齐
    state.store.favorites = state.store.favorites.filter((n) => allSet.has(n));
    const idx = state.store.favorites.indexOf(bookName);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= state.store.favorites.length) return;
    const [item] = state.store.favorites.splice(idx, 1);
    state.store.favorites.splice(targetIdx, 0, item);
    saveStore();
    renderModalContent(true);
  }

  // ===== 当前聊天 / 角色卡上下文 & 上次聊天快照 =====
  function getCurrentChatContextInfo() {
    try {
      const ctx = getSTContext();
      if (!ctx) return { chatKey: '', charKey: '', charName: '', chatLabel: '' };
      const rawChatId =
        (typeof ctx.getCurrentChatId === 'function' ? ctx.getCurrentChatId() : '') ||
        ctx.chatId ||
        '';
      const curCharObj = ctx.characters?.[ctx.characterId] || null;
      const charKey = curCharObj?.avatar || ctx.name2 || '';
      const charName = ctx.name2 || curCharObj?.name || '';
      const chatKey = rawChatId ? `${charKey || 'chat'}::${rawChatId}` : '';
      return {
        chatKey,
        charKey,
        charName: charName || '当前角色',
        chatLabel: rawChatId ? String(rawChatId).slice(0, 28) : '',
      };
    } catch {
      return { chatKey: '', charKey: '', charName: '', chatLabel: '' };
    }
  }

  function bindCurrentStateToScope(scopeType, presetId = null) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const info = getCurrentChatContextInfo();
    const key = scopeType === 'chat' ? info.chatKey : info.charKey;
    if (!key) {
      notify(scopeType === 'chat' ? '未检测到当前聊天记录' : '未检测到当前角色卡', 'warning');
      return;
    }
    const bookData = getBookData(bookName);
    const map = scopeType === 'chat' ? bookData.chatBindings : bookData.charBindings;

    if (presetId) {
      const preset = bookData.presets.find((p) => p.id === presetId);
      if (!preset) return;
      map[key] = {
        type: 'preset',
        presetId: preset.id,
        label: preset.name,
        updatedAt: Date.now(),
      };
      saveStore();
      notify(`已将预设「${preset.name}」绑定到${scopeType === 'chat' ? '当前聊天' : `角色「${info.charName}」`}`, 'success');
      renderModalContent(true);
      return;
    }

    const enabledUids = state.entries.filter((e) => e.enabled).map((e) => e.uid);
    map[key] = {
      type: 'snapshot',
      enabledUids,
      label: `当前开关快照（${enabledUids.length}条）`,
      updatedAt: Date.now(),
    };
    saveStore();
    notify(`已保存当前开关状态并绑定到${scopeType === 'chat' ? '当前聊天' : `角色「${info.charName}」`}`, 'success');
    renderModalContent(true);
  }

  function unbindScope(scopeType) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const info = getCurrentChatContextInfo();
    const key = scopeType === 'chat' ? info.chatKey : info.charKey;
    if (!key) return;
    const bookData = getBookData(bookName);
    const map = scopeType === 'chat' ? bookData.chatBindings : bookData.charBindings;
    delete map[key];
    saveStore();
    notify(`已解除${scopeType === 'chat' ? '当前聊天' : '当前角色'}绑定`, 'info');
    renderModalContent(true);
  }

  async function applyEnabledUidsSnapshot(enabledUids, labelText = '快照') {
    const bookName = state.currentBook;
    if (!bookName) return;
    const bookData = getBookData(bookName);
    const lockedSet = new Set(bookData.lockedUids);
    const onSet = new Set(enabledUids || []);
    let changed = 0;

    try {
      let finalList = [];
      await WB.updateEntries(bookName, (list) => {
        const nextList = list.map((e) => {
          let nextOn = onSet.has(e.uid);
          if (!nextOn && lockedSet.has(e.uid) && e.enabled) nextOn = true;
          if (Boolean(e.enabled) !== nextOn) changed++;
          return { ...e, enabled: nextOn };
        });
        finalList = nextList;
        return nextList;
      });

      const enabledMap = new Map(finalList.map((e) => [e.uid, Boolean(e.enabled)]));
      let folderTouched = false;
      for (const f of bookData.folders || []) {
        const uids = Array.isArray(f.uids) ? f.uids.filter((id) => enabledMap.has(id)) : [];
        if (uids.length === 0) continue;
        const anyOn = uids.some((id) => enabledMap.get(id));
        const nextMuted = !anyOn;
        if (Boolean(f.muted) !== nextMuted || (f.savedStates && Object.keys(f.savedStates).length > 0)) {
          f.muted = nextMuted;
          f.savedStates = {};
          folderTouched = true;
        }
      }
      if (folderTouched) saveStore();
      notify(`已恢复${labelText}（变更 ${changed} 条）`, 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`恢复失败：${err.message}`, 'error');
    }
  }

  async function restoreScopeBinding(scopeType) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const info = getCurrentChatContextInfo();
    const key = scopeType === 'chat' ? info.chatKey : info.charKey;
    const bookData = getBookData(bookName);
    const binding = (scopeType === 'chat' ? bookData.chatBindings : bookData.charBindings)[key];
    if (!binding) return;

    if (binding.type === 'preset' && binding.presetId) {
      const exists = bookData.presets.some((p) => p.id === binding.presetId);
      if (exists) {
        await applyPreset(binding.presetId);
        return;
      }
      notify('绑定的预设已被删除', 'warning');
      return;
    }
    await applyEnabledUidsSnapshot(binding.enabledUids || [], binding.label || '绑定快照');
  }

  async function captureLastChatSnapshotForActiveBooks() {
    try {
      const info = getCurrentChatContextInfo();
      const activeBooks = new Set([
        ...WB.getCurrentCharBooks(),
        ...WB.getGlobalNames(),
      ]);
      // 加入当前对话绑定 / 激活的 user 人设世界书与当前聊天绑定世界书
      const ctx = getSTContext();
      const powerUser = ctx?.powerUserSettings || WIN.power_user || null;
      const chatMeta = ctx?.chatMetadata || ctx?.chat_metadata || WIN.chat_metadata || {};
      if (chatMeta?.world_info) activeBooks.add(chatMeta.world_info);
      const chatPersonaBook = chatMeta?.persona
        ? powerUser?.persona_descriptions?.[chatMeta.persona]?.lorebook
        : '';
      if (chatPersonaBook) activeBooks.add(chatPersonaBook);
      const activeAvatar = ctx?.userAvatar || WIN.user_avatar || '';
      const userBook = powerUser?.persona_descriptions?.[activeAvatar]?.lorebook;
      if (userBook) activeBooks.add(userBook);

      let touched = false;
      for (const bName of activeBooks) {
        if (!bName) continue;
        try {
          const entries = await WB.getEntries(bName);
          const enabledUids = entries.filter((e) => e.enabled).map((e) => e.uid);
          const bookData = getBookData(bName);
          bookData.lastChatSnapshot = {
            chatKey: info.chatKey,
            charName: info.charName,
            enabledUids,
            savedAt: Date.now(),
          };
          touched = true;
        } catch {
          // ignore individual book read failure
        }
      }
      if (touched) saveStore();
    } catch {
      // ignore
    }
  }

  // ===== 宁宁人设工坊无感联动（未安装时自动完全隐藏） =====
  function hasPersonaStudio() {
    try {
      return Boolean(
        WIN.__NNPS_OPEN__ ||
          WIN.__NNPS_BRIDGE__ ||
          DOC.getElementById('nnps-wand-btn') ||
          DOC.getElementById('nnps-float-btn') ||
          DOC.getElementById('nnps-ext-panel')
      );
    } catch {
      return false;
    }
  }

  function openPersonaStudio(payload = null) {
    try {
      if (payload) {
        WIN.__NNPS_INCOMING_REF__ = payload;
        WIN.dispatchEvent(new CustomEvent('nnps:receive-ref', { detail: payload }));
      }
      if (typeof WIN.__NNPS_BRIDGE__?.open === 'function') {
        WIN.__NNPS_BRIDGE__.open(payload);
        return;
      }
      if (typeof WIN.__NNPS_OPEN__ === 'function') {
        WIN.__NNPS_OPEN__();
        return;
      }
      const btn =
        DOC.getElementById('nnps-wand-btn') ||
        DOC.getElementById('nnps-float-btn') ||
        DOC.getElementById('nnps-ext-open-btn');
      if (btn) btn.click();
    } catch (err) {
      notify(`打开人设工坊失败：${err.message}`, 'warning');
    }
  }

  function getFreeUid(entries) {
    const used = new Set((entries || []).map((e) => Number(e.uid)));
    for (let i = 0; i < 1000000; i++) {
      if (!used.has(i)) return i;
    }
    return Date.now();
  }

  function cloneEntryWithUid(entry, newUid, nameSuffix = '') {
    const cloned = JSON.parse(JSON.stringify(entry));
    cloned.uid = newUid;
    if ('id' in cloned) cloned.id = newUid;
    if (nameSuffix) {
      const baseName = cloned.name || cloned.comment || '';
      cloned.name = baseName ? `${baseName}${nameSuffix}` : `未命名条目${nameSuffix}`;
      if ('comment' in cloned) cloned.comment = cloned.name;
    }
    return cloned;
  }

  function getEntryOrder(entry) {
    if (entry?.position && typeof entry.position.order === 'number') return entry.position.order;
    if (typeof entry?.order === 'number') return entry.order;
    return 100;
  }

  function setEntryOrder(entry, newOrder) {
    if (entry?.position && typeof entry.position === 'object') {
      entry.position.order = newOrder;
    } else {
      entry.order = newOrder;
    }
  }

  function syncDisplayIndices(list) {
    list.forEach((e, i) => {
      e.displayIndex = i;
      if (e.extensions && typeof e.extensions === 'object') {
        e.extensions.display_index = i;
      }
    });
  }

  function getEntryStrategyType(entry) {
    const type = entry?.strategy?.type;
    if (type === 'constant' || type === 'selective' || type === 'vectorized') return type;
    if (entry?.constant) return 'constant';
    if (entry?.vectorized) return 'vectorized';
    return 'selective';
  }

  function getEntryLightInfo(entry) {
    const type = getEntryStrategyType(entry);
    if (type === 'constant') return { type, icon: '🔵', label: '蓝灯', cls: 'nnwb-badge-blue' };
    if (type === 'vectorized') return { type, icon: '🔗', label: '向量', cls: 'nnwb-badge-purple' };
    return { type, icon: '🟢', label: '绿灯', cls: 'nnwb-badge-green' };
  }

  function getPositionSelectValue(entry) {
    const pt = entry?.position?.type || 'before_character_definition';
    const pr = entry?.position?.role || 'system';
    if (pt === 'before_character_definition') return '0';
    if (pt === 'after_character_definition') return '1';
    if (pt === 'before_example_messages') return '5';
    if (pt === 'after_example_messages') return '6';
    if (pt === 'before_author_note') return '2';
    if (pt === 'after_author_note') return '3';
    if (pt === 'outlet') return '7';
    if (pt === 'at_depth') {
      if (pr === 'user') return '4_1';
      if (pr === 'assistant') return '4_2';
      return '4_0';
    }
    return '0';
  }

  function applyPositionSelectValue(entry, val) {
    entry.position = entry.position && typeof entry.position === 'object' ? { ...entry.position } : {};
    if (val.startsWith('4_')) {
      entry.position.type = 'at_depth';
      const roleCode = val.split('_')[1];
      entry.position.role = roleCode === '1' ? 'user' : roleCode === '2' ? 'assistant' : 'system';
      if (typeof entry.position.depth !== 'number') entry.position.depth = 4;
    } else {
      const map = {
        '0': 'before_character_definition',
        '1': 'after_character_definition',
        '5': 'before_example_messages',
        '6': 'after_example_messages',
        '2': 'before_author_note',
        '3': 'after_author_note',
        '7': 'outlet',
      };
      entry.position.type = map[val] || 'before_character_definition';
      entry.position.role = null;
    }
  }

  function uid() {
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function injectStyles() {
    const old = DOC.getElementById(STYLE_ID);
    if (old) old.remove();

    const style = DOC.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${ROOT_ID} {
        --nn-bg: linear-gradient(145deg, rgba(38, 46, 64, 0.44), rgba(20, 24, 36, 0.34));
        --nn-surface: rgba(255, 255, 255, 0.09);
        --nn-surface-hover: rgba(255, 255, 255, 0.16);
        --nn-border: rgba(255, 255, 255, 0.22);
        --nn-text: #f3f1eb;
        --nn-text-muted: rgba(235, 232, 224, 0.72);
        --nn-accent: #a6c4f0;
        --nn-accent-soft: rgba(166, 196, 240, 0.22);
        --nn-accent-text: #10141c;
        --nn-green: #88d1a0;
        --nn-green-soft: rgba(136, 209, 160, 0.22);
        --nn-red: #f09595;
        --nn-red-soft: rgba(240, 149, 149, 0.22);
        --nn-blur: blur(20px) saturate(165%);
        --nn-shadow: 0 22px 54px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.30), inset 0 -1px 0 rgba(255, 255, 255, 0.10);
        --nn-input-bg: rgba(14, 18, 28, 0.34);
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
        color: var(--nn-text);
        font-size: 13px;
        line-height: 1.5;
        box-sizing: border-box;
      }
      #${ROOT_ID} * { box-sizing: border-box; }

      #${ROOT_ID}[data-theme="dark"] {
        --nn-bg: #1c1d21;
        --nn-surface: #25272d;
        --nn-surface-hover: #2e3139;
        --nn-border: #343741;
        --nn-text: #dcd9d0;
        --nn-text-muted: #8f8d86;
        --nn-accent: #8ca3c7;
        --nn-accent-soft: rgba(140, 163, 199, 0.16);
        --nn-accent-text: #15171b;
        --nn-blur: none;
        --nn-input-bg: #17181c;
      }

      #${ROOT_ID}[data-theme="light"] {
        --nn-bg: #f6f3ec;
        --nn-surface: #ede8dd;
        --nn-surface-hover: #e4ded0;
        --nn-border: #d8d0c0;
        --nn-text: #2e2b26;
        --nn-text-muted: #6e695f;
        --nn-accent: #526c8f;
        --nn-accent-soft: rgba(82, 108, 143, 0.14);
        --nn-accent-text: #ffffff;
        --nn-green: #3f7a53;
        --nn-green-soft: rgba(63, 122, 83, 0.14);
        --nn-red: #b55454;
        --nn-red-soft: rgba(181, 84, 84, 0.13);
        --nn-blur: none;
        --nn-input-bg: #faf8f3;
      }

      #${ROOT_ID}[data-theme="glass-ice"] {
        --nn-bg: linear-gradient(145deg, rgba(214, 236, 255, 0.56), rgba(186, 220, 252, 0.46));
        --nn-surface: rgba(255, 255, 255, 0.42);
        --nn-surface-hover: rgba(255, 255, 255, 0.62);
        --nn-border: rgba(255, 255, 255, 0.62);
        --nn-text: #162a42;
        --nn-text-muted: #476584;
        --nn-accent: #2e77c9;
        --nn-accent-soft: rgba(46, 119, 201, 0.16);
        --nn-accent-text: #ffffff;
        --nn-green: #267c56;
        --nn-green-soft: rgba(38, 124, 86, 0.15);
        --nn-red: #c44a5c;
        --nn-red-soft: rgba(196, 74, 92, 0.14);
        --nn-blur: blur(26px) saturate(185%);
        --nn-input-bg: rgba(255, 255, 255, 0.54);
        --nn-shadow: 0 20px 54px rgba(32, 84, 148, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.72);
      }

      #${ROOT_ID}[data-theme="glass-ios26"] {
        --nn-bg: linear-gradient(150deg, rgba(248, 251, 255, 0.58), rgba(232, 240, 250, 0.46));
        --nn-surface: rgba(255, 255, 255, 0.46);
        --nn-surface-hover: rgba(255, 255, 255, 0.68);
        --nn-border: rgba(255, 255, 255, 0.74);
        --nn-text: #191f2a;
        --nn-text-muted: #526074;
        --nn-accent: #007aff;
        --nn-accent-soft: rgba(0, 122, 255, 0.14);
        --nn-accent-text: #ffffff;
        --nn-green: #1f8a4c;
        --nn-green-soft: rgba(31, 138, 76, 0.14);
        --nn-red: #d9384a;
        --nn-red-soft: rgba(217, 56, 74, 0.14);
        --nn-blur: blur(30px) saturate(195%);
        --nn-input-bg: rgba(255, 255, 255, 0.58);
        --nn-shadow: 0 24px 60px rgba(15, 26, 46, 0.18), inset 0 1.5px 0 rgba(255, 255, 255, 0.85);
      }
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-modal {
        border-radius: 24px;
      }
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-btn,
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-pill {
        border-radius: 999px;
      }
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-card,
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-section {
        border-radius: 18px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65);
      }
      #${ROOT_ID}[data-theme="glass-ice"] .nnwb-batch-sticky,
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-batch-sticky {
        background: rgba(240, 248, 255, 0.88);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
      }

      .nnwb-backdrop {
        position: fixed !important;
        inset: 0 !important;
        height: var(--tt-base-viewport-height, 100dvh) !important;
        z-index: 99990 !important;
        background: rgba(0, 0, 0, 0.22);
        display: flex !important;
        align-items: flex-start !important;
        justify-content: center;
        overflow-y: auto;
        padding: max(12px, var(--tt-inset-top, env(safe-area-inset-top, 0px))) 12px max(12px, var(--tt-inset-bottom, env(safe-area-inset-bottom, 0px)));
        box-sizing: border-box;
      }
      .nnwb-modal {
        position: relative;
        margin: auto 0 !important;
        flex-shrink: 0 !important;
        width: min(720px, 100%);
        height: min(86dvh, 740px);
        max-height: 100%;
        border: 1px solid var(--nn-border);
        border-radius: 16px;
        box-shadow: var(--nn-shadow);
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        background: transparent;
      }
      .nnwb-modal::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 0;
        background: var(--nn-bg);
        backdrop-filter: var(--nn-blur);
        -webkit-backdrop-filter: var(--nn-blur);
        pointer-events: none;
      }
      .nnwb-header, #nnwb-tabs-wrap, .nnwb-body {
        position: relative;
        z-index: 1;
      }

      .nnwb-header {
        display: flex !important;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 12px 14px;
        border-bottom: 1px solid var(--nn-border);
        flex: 0 0 auto !important;
      }
      .nnwb-header-left {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex: 1;
      }
      .nnwb-title {
        font-size: 15px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .nnwb-ver {
        font-size: 11px;
        color: var(--nn-text-muted);
        font-weight: 400;
      }
      .nnwb-header-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }

      .nnwb-body {
        display: block !important;
        flex: 1 1 0% !important;
        min-height: 0 !important;
        height: 0 !important;
        overflow-y: scroll !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch !important;
        overscroll-behavior: contain !important;
        touch-action: pan-y !important;
        contain: layout style;
        will-change: scroll-position;
        padding: 12px 14px calc(32px + env(safe-area-inset-bottom, 0px)) !important;
      }
      .nnwb-body > * { margin-bottom: 10px !important; }
      .nnwb-body > *:last-child { margin-bottom: 0 !important; }

      .nnwb-tabs {
        display: flex !important;
        gap: 6px;
        padding: 8px 14px;
        border-bottom: 1px solid var(--nn-border);
        flex: 0 0 auto !important;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
      }
      .nnwb-tab {
        padding: 6px 12px;
        border-radius: 999px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--nn-text-muted);
        font-size: 12.5px;
        cursor: pointer;
        white-space: nowrap;
      }
      .nnwb-tab.active {
        background: var(--nn-accent-soft);
        color: var(--nn-accent);
        font-weight: 600;
      }

      .nnwb-btn {
        appearance: none;
        border: 1px solid var(--nn-border);
        background: var(--nn-surface);
        color: var(--nn-text);
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 12px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        user-select: none;
        white-space: nowrap;
      }
      .nnwb-btn:disabled { opacity: 0.35; cursor: not-allowed; }
      .nnwb-btn-primary {
        background: var(--nn-accent);
        color: var(--nn-accent-text);
        border-color: transparent;
        font-weight: 600;
      }
      .nnwb-btn-danger {
        color: var(--nn-red);
        border-color: var(--nn-red-soft);
        background: var(--nn-red-soft);
      }
      .nnwb-btn-icon { padding: 4px 7px; min-width: 26px; }
      .nnwb-btn-sm { padding: 4px 8px; font-size: 11.5px; border-radius: 6px; }

      .nnwb-input, .nnwb-select, .nnwb-textarea {
        width: 100%;
        background: var(--nn-input-bg);
        color: var(--nn-text);
        border: 1px solid var(--nn-border);
        border-radius: 8px;
        padding: 8px 10px;
        font-size: 13px;
        outline: none;
        font-family: inherit;
      }
      .nnwb-select {
        color-scheme: dark;
      }
      #${ROOT_ID}[data-theme="light"] .nnwb-select {
        color-scheme: light;
      }
      .nnwb-select option {
        background: #1b2234;
        color: #f1f5f9;
      }
      #${ROOT_ID}[data-theme="light"] .nnwb-select option {
        background: #ffffff;
        color: #1e293b;
      }
      .nnwb-native-select-hidden {
        display: none !important;
      }
      .nnwb-select-proxy {
        display: inline-flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        text-align: left;
        min-height: 34px;
        cursor: pointer;
        box-sizing: border-box;
      }
      .nnwb-select-proxy:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .nnwb-select-proxy-label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .nnwb-select-proxy-caret {
        flex-shrink: 0;
        opacity: 0.72;
        font-size: 11px;
      }
      #nnwb-custom-select-sheet {
        position: fixed;
        inset: 0;
        z-index: 2147483600 !important;
        background: rgba(8, 12, 22, 0.56);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(16px, env(safe-area-inset-top)) 12px max(16px, env(safe-area-inset-bottom));
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif;
      }
      #nnwb-custom-select-sheet .nnwb-cs-card {
        max-width: 440px;
        width: calc(100vw - 24px);
        max-height: 78dvh;
        display: flex;
        flex-direction: column;
        border-radius: 16px;
        overflow: hidden;
        background: rgba(22, 28, 44, 0.96);
        color: #f1f5f9;
        border: 1px solid rgba(255, 255, 255, 0.18);
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.52);
        backdrop-filter: blur(22px) saturate(160%);
        -webkit-backdrop-filter: blur(22px) saturate(160%);
      }
      #nnwb-custom-select-sheet[data-theme="light"] .nnwb-cs-card {
        background: rgba(252, 251, 248, 0.98);
        color: #1e293b;
        border-color: rgba(15, 23, 42, 0.14);
        box-shadow: 0 14px 36px rgba(15, 23, 42, 0.22);
      }
      #nnwb-custom-select-sheet .nnwb-cs-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 12px 14px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.2);
        flex-shrink: 0;
      }
      #nnwb-custom-select-sheet .nnwb-cs-search-wrap {
        padding: 8px 12px 4px;
        flex-shrink: 0;
      }
      #nnwb-custom-select-sheet .nnwb-cs-search {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 10px;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.32);
        background: rgba(0, 0, 0, 0.22);
        color: inherit;
        font-size: 13px;
        outline: none;
      }
      #nnwb-custom-select-sheet[data-theme="light"] .nnwb-cs-search {
        background: rgba(15, 23, 42, 0.05);
      }
      #nnwb-custom-select-sheet .nnwb-cs-list {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 8px 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      #nnwb-custom-select-sheet .nnwb-cs-group {
        font-size: 11.5px;
        font-weight: 600;
        opacity: 0.68;
        padding: 6px 6px 2px;
        flex-shrink: 0;
      }
      #nnwb-custom-select-sheet .nnwb-cs-opt {
        flex-shrink: 0;
        min-height: 42px;
        width: 100%;
        box-sizing: border-box;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.2);
        background: rgba(255, 255, 255, 0.06);
        color: inherit;
        padding: 9px 12px;
        font-size: 13.5px;
        line-height: 1.35;
        white-space: normal;
        word-break: break-word;
        text-align: left;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      #nnwb-custom-select-sheet[data-theme="light"] .nnwb-cs-opt {
        background: rgba(15, 23, 42, 0.04);
        border-color: rgba(15, 23, 42, 0.1);
      }
      #nnwb-custom-select-sheet .nnwb-cs-opt.active {
        background: rgba(99, 102, 241, 0.26);
        border-color: rgba(129, 140, 248, 0.72);
        font-weight: 600;
      }
      #nnwb-custom-select-sheet .nnwb-cs-opt:disabled {
        opacity: 0.42;
        cursor: not-allowed;
      }
      #nnwb-custom-select-sheet .nnwb-cs-cancel {
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: transparent;
        color: inherit;
        border-radius: 8px;
        padding: 4px 10px;
        font-size: 12.5px;
        cursor: pointer;
      }
      .nnwb-input:focus, .nnwb-select:focus, .nnwb-textarea:focus {
        border-color: var(--nn-accent);
      }
      .nnwb-api-card-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: 190px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      .nnwb-api-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        width: 100%;
        text-align: left;
        padding: 9px 11px;
        border-radius: 10px;
        border: 1px solid var(--nn-border);
        background: var(--nn-card);
        color: var(--nn-text);
        cursor: pointer;
        flex-shrink: 0;
        box-sizing: border-box;
      }
      .nnwb-api-card.active {
        border-color: var(--nn-accent);
        background: color-mix(in srgb, var(--nn-accent) 16%, var(--nn-card));
      }
      .nnwb-api-card-check {
        font-size: 14px;
        font-weight: 700;
        color: var(--nn-accent);
        flex-shrink: 0;
      }
      .nnwb-health-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .nnwb-health-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border-radius: 10px;
        border: 1px solid var(--nn-border);
        background: var(--nn-card);
        flex-shrink: 0;
      }
      .nnwb-copy-target-item {
        flex-shrink: 0;
      }
      .nnwb-textarea {
        min-height: 210px;
        resize: vertical;
        line-height: 1.6;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "PingFang SC", monospace;
      }
      #nnwb-single-textarea {
        min-height: 46dvh;
        max-height: 62dvh;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        font-size: 14px;
        line-height: 1.65;
      }
      #nnwb-single-textarea.nnwb-focus-ta {
        min-height: 68dvh;
        max-height: 76dvh;
      }
      .nnwb-snippet-bar {
        display: flex;
        align-items: center;
        gap: 5px;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        padding: 2px 0;
        scrollbar-width: thin;
      }
      .nnwb-snippet-pill {
        flex-shrink: 0;
        white-space: nowrap;
      }

      .nnwb-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .nnwb-pill {
        padding: 5px 11px;
        border-radius: 999px;
        border: 1px solid var(--nn-border);
        background: var(--nn-surface);
        color: var(--nn-text-muted);
        font-size: 12px;
        cursor: pointer;
      }
      .nnwb-pill.active {
        background: var(--nn-accent-soft);
        color: var(--nn-accent);
        border-color: var(--nn-accent);
        font-weight: 600;
      }

      .nnwb-section {
        display: block;
        border: 1px solid var(--nn-border);
        border-radius: 12px;
        background: var(--nn-surface);
        overflow: hidden;
      }
      .nnwb-section-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 12px;
        cursor: pointer;
        font-weight: 600;
        font-size: 13px;
        user-select: none;
      }
      .nnwb-section-list {
        display: block;
        border-top: 1px solid var(--nn-border);
      }
      .nnwb-row-wrap {
        display: block;
        border-bottom: 1px solid var(--nn-border);
      }
      .nnwb-row-wrap:last-child { border-bottom: none; }
      .nnwb-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
      }
      .nnwb-row-main {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px 8px;
        min-width: 0;
        flex: 1;
      }
      .nnwb-book-name {
        font-weight: 500;
        cursor: pointer;
        white-space: normal;
        word-break: break-word;
        overflow-wrap: anywhere;
        line-height: 1.4;
      }
      .nnwb-mask-blur {
        display: inline-block;
        filter: blur(5px);
        -webkit-filter: blur(5px);
        user-select: none;
        -webkit-user-select: none;
        transition: filter 0.15s ease;
      }
      .nnwb-eye-btn {
        border: none;
        background: transparent;
        color: var(--nn-text-muted);
        cursor: pointer;
        padding: 2px 4px;
        font-size: 13px;
        line-height: 1;
        border-radius: 6px;
        flex-shrink: 0;
        opacity: 0.78;
        transition: opacity 0.15s ease, background 0.15s ease;
      }
      .nnwb-eye-btn:hover {
        opacity: 1;
        background: var(--nn-surface-hover);
      }
      .nnwb-search-row {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
      }
      .nnwb-search-row .nnwb-input {
        flex: 1;
        width: 100%;
        min-width: 0;
      }
      @keyframes nnwbPopIn {
        from { opacity: 0; transform: scale(0.96) translateY(6px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      .nnwb-submodal-backdrop {
        position: fixed !important;
        inset: 0 !important;
        height: var(--tt-base-viewport-height, 100dvh) !important;
        z-index: 100020 !important;
        background: rgba(8, 10, 18, 0.44);
        display: flex !important;
        align-items: flex-start !important;
        justify-content: center;
        overflow-y: auto;
        padding: max(14px, var(--tt-inset-top, env(safe-area-inset-top, 0px))) 14px max(14px, var(--tt-inset-bottom, env(safe-area-inset-bottom, 0px)));
        box-sizing: border-box;
      }
      #${ROOT_ID}[data-theme="glass-dark"] .nnwb-submodal-backdrop {
        background: rgba(12, 18, 30, 0.16);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
      }
      #${ROOT_ID}[data-theme="glass-ice"] .nnwb-submodal-backdrop,
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-submodal-backdrop {
        background: rgba(12, 18, 30, 0.20);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
      }
      .nnwb-submodal {
        margin: auto 0 !important;
        flex-shrink: 0 !important;
        width: min(680px, 100%);
        max-height: calc(var(--tt-base-viewport-height, 100dvh) - 28px - var(--tt-inset-top, env(safe-area-inset-top, 0px)) - var(--tt-inset-bottom, env(safe-area-inset-bottom, 0px)));
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 15px;
        border-radius: 18px;
        background: var(--nn-bg);
        border: 1px solid var(--nn-border);
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.36);
        color: var(--nn-text);
        overflow: hidden;
        animation: nnwbPopIn 0.16s ease-out;
      }
      #${ROOT_ID}[data-theme="glass-dark"] .nnwb-submodal {
        background: var(--nn-submodal-bg, linear-gradient(145deg, rgba(66, 82, 114, 0.36), rgba(34, 42, 62, 0.30)));
        backdrop-filter: var(--nn-submodal-blur, blur(38px) saturate(190%));
        -webkit-backdrop-filter: var(--nn-submodal-blur, blur(38px) saturate(190%));
        border: 1px solid rgba(255, 255, 255, 0.30);
        box-shadow: 0 22px 56px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.36);
      }
      #${ROOT_ID}[data-theme="glass-ice"] .nnwb-submodal {
        background: linear-gradient(145deg, rgba(226, 242, 255, 0.72), rgba(198, 228, 255, 0.62));
        backdrop-filter: blur(34px) saturate(190%);
        -webkit-backdrop-filter: blur(34px) saturate(190%);
        border: 1px solid rgba(255, 255, 255, 0.76);
        box-shadow: 0 22px 56px rgba(32, 84, 148, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.85);
      }
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-submodal {
        border-radius: 24px;
        background: linear-gradient(150deg, rgba(252, 254, 255, 0.74), rgba(236, 243, 252, 0.64));
        backdrop-filter: blur(36px) saturate(200%);
        -webkit-backdrop-filter: blur(36px) saturate(200%);
        border: 1px solid rgba(255, 255, 255, 0.84);
        box-shadow: 0 24px 60px rgba(15, 26, 46, 0.20), inset 0 1.5px 0 rgba(255, 255, 255, 0.92);
      }
      .nnwb-row-actions {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
        flex-shrink: 0;
      }

      .nnwb-entry-settings {
        padding: 10px 12px 12px;
        background: var(--nn-input-bg);
        border-top: 1px dashed var(--nn-border);
      }
      .nnwb-entry-settings > * { margin-bottom: 8px; }
      .nnwb-entry-settings > *:last-child { margin-bottom: 0; }
      .nnwb-settings-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .nnwb-settings-grid .nnwb-select,
      .nnwb-settings-grid .nnwb-input {
        width: auto;
        padding: 5px 8px;
        font-size: 12px;
      }
      .nnwb-rec-row {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
        font-size: 12px;
      }
      .nnwb-rec-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        cursor: pointer;
      }

      /* 跨书复制目标选择列表 */
      .nnwb-copy-targets {
        max-height: 170px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        border: 1px solid var(--nn-border);
        border-radius: 8px;
        background: var(--nn-surface);
      }
      .nnwb-copy-target-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border-bottom: 1px solid var(--nn-border);
        cursor: pointer;
        font-size: 12.5px;
      }
      .nnwb-copy-target-item:last-child { border-bottom: none; }
      .nnwb-copy-target-item.selected {
        background: var(--nn-accent-soft);
        color: var(--nn-accent);
        font-weight: 600;
      }

      .nnwb-badge {
        font-size: 11px;
        padding: 2px 6px;
        border-radius: 6px;
        background: var(--nn-accent-soft);
        color: var(--nn-accent);
        white-space: nowrap;
        flex-shrink: 0;
        max-width: 160px;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .nnwb-folder-head {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 10px 12px;
      }
      .nnwb-folder-top {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .nnwb-folder-title {
        font-weight: 600;
        font-size: 13.5px;
        cursor: pointer;
        flex: 1;
        min-width: 0;
        word-break: break-word;
        line-height: 1.4;
      }
      .nnwb-folder-bottom {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        padding-left: 42px;
      }
      .nnwb-folder-meta {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
      }
      .nnwb-badge-clickable { cursor: pointer; }
      .nnwb-badge-blue { background: rgba(110, 155, 220, 0.22); color: #8ab4f8; }
      .nnwb-badge-green { background: var(--nn-green-soft); color: var(--nn-green); }
      .nnwb-badge-purple { background: rgba(175, 140, 220, 0.22); color: #c4a7e7; }
      .nnwb-badge-red { background: var(--nn-red-soft); color: var(--nn-red); }
      .nnwb-badge-muted { background: rgba(128, 128, 128, 0.16); color: var(--nn-text-muted); }

      .nnwb-switch {
        position: relative;
        width: 34px;
        height: 19px;
        border-radius: 999px;
        background: rgba(128, 128, 128, 0.34);
        border: 1px solid var(--nn-border);
        cursor: pointer;
        flex-shrink: 0;
      }
      .nnwb-switch::after {
        content: "";
        position: absolute;
        top: 2px;
        left: 2px;
        width: 13px;
        height: 13px;
        border-radius: 50%;
        background: #fff;
        transition: transform 0.15s;
      }
      .nnwb-switch.on {
        background: var(--nn-green);
        border-color: transparent;
      }
      .nnwb-switch.on::after {
        transform: translateX(15px);
      }

      .nnwb-tri-group {
        display: inline-flex;
        border: 1px solid var(--nn-border);
        border-radius: 7px;
        overflow: hidden;
      }
      .nnwb-tri-btn {
        border: none;
        background: transparent;
        color: var(--nn-text-muted);
        padding: 4px 9px;
        font-size: 11.5px;
        cursor: pointer;
      }
      .nnwb-tri-btn.active-on { background: var(--nn-green-soft); color: var(--nn-green); font-weight: 600; }
      .nnwb-tri-btn.active-off { background: var(--nn-red-soft); color: var(--nn-red); font-weight: 600; }
      .nnwb-tri-btn.active-keep { background: var(--nn-accent-soft); color: var(--nn-accent); font-weight: 600; }

      .nnwb-charbar {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        gap: 6px;
        padding: 8px;
        background: var(--nn-input-bg);
        border: 1px solid var(--nn-border);
        border-radius: 10px;
      }
      .nnwb-charbar::-webkit-scrollbar { display: none; }
      .nnwb-char-btn {
        flex-shrink: 0;
        border: 1px solid var(--nn-border);
        background: var(--nn-surface);
        color: var(--nn-text);
        border-radius: 6px;
        padding: 5px 10px;
        font-size: 12px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        cursor: pointer;
      }

      .nnwb-card {
        display: block;
        background: var(--nn-surface);
        border: 1px solid var(--nn-border);
        border-radius: 12px;
        padding: 12px;
      }
      .nnwb-card > * { margin-bottom: 10px; }
      .nnwb-card > *:last-child { margin-bottom: 0; }
      .nnwb-batch-sticky {
        position: sticky;
        top: 0;
        z-index: 6;
        max-height: 46vh;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        background: var(--nn-surface);
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.32);
      }
      .nnwb-entry-search-full {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
      }
      .nnwb-entry-search-full .nnwb-input {
        width: 100%;
        height: 40px;
        min-height: 40px;
        padding: 0 12px;
        font-size: 13.5px;
      }
      .nnwb-row-slim {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 7px 10px;
      }
      .nnwb-row-slim-main {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
        flex: 1;
      }
      .nnwb-row-slim-meta {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
      }
      .nnwb-row-action-tray {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        padding: 6px 10px 8px;
        border-top: 1px dashed var(--nn-border);
        background: var(--nn-surface-2, rgba(127,127,127,0.06));
      }
      .nnwb-drag-handle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 28px;
        border-radius: 6px;
        font-size: 14px;
        opacity: 0.72;
        cursor: grab;
        user-select: none;
        touch-action: none;
        flex-shrink: 0;
        background: rgba(127, 127, 127, 0.12);
      }
      .nnwb-row-wrap.nnwb-dragging {
        opacity: 0.88;
        transform: scale(1.015);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
        border-radius: 10px;
        background: var(--nn-accent-soft);
        position: relative;
        z-index: 5;
      }
      .nnwb-row-wrap.nnwb-drag-over {
        box-shadow: inset 0 2px 0 0 var(--nn-accent);
      }
      #${ROOT_ID}[data-theme="glass-dark"] .nnwb-batch-sticky {
        background: rgba(22, 27, 40, 0.92);
        backdrop-filter: blur(18px) saturate(160%);
        -webkit-backdrop-filter: blur(18px) saturate(160%);
        border-color: rgba(255, 255, 255, 0.26);
      }
      .nnwb-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .nnwb-muted { color: var(--nn-text-muted); font-size: 12px; }
      .nnwb-empty { text-align: center; padding: 20px 12px; color: var(--nn-text-muted); font-size: 12.5px; }

      #${ROOT_ID}[data-theme="glass-dark"] .nnwb-title,
      #${ROOT_ID}[data-theme="glass-dark"] .nnwb-section-head,
      #${ROOT_ID}[data-theme="glass-dark"] .nnwb-book-name {
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
      }

      .nnwb-diff-box {
        display: grid;
        grid-template-columns: 1fr;
        gap: 6px;
        margin-top: 6px;
      }
      .nnwb-diff-pane {
        background: var(--nn-input-bg);
        border: 1px solid var(--nn-border);
        border-radius: 8px;
        padding: 8px;
        font-size: 12px;
        white-space: pre-wrap;
        word-break: break-word;
        max-height: 200px;
        overflow-y: auto;
        line-height: 1.55;
      }
      .nnwb-diff-line {
        display: block;
        padding: 1px 6px;
        border-radius: 4px;
        margin-bottom: 2px;
      }
      .nnwb-diff-add {
        background: rgba(120, 210, 150, 0.22);
        color: #b7f5ca;
      }
      .nnwb-diff-del {
        background: rgba(240, 120, 120, 0.24);
        color: #ffc2c2;
      }
      #${ROOT_ID}[data-theme="light"] .nnwb-diff-add,
      #${ROOT_ID}[data-theme="glass-ice"] .nnwb-diff-add,
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-diff-add {
        background: rgba(46, 148, 82, 0.20);
        color: #164e2a;
      }
      #${ROOT_ID}[data-theme="light"] .nnwb-diff-del,
      #${ROOT_ID}[data-theme="glass-ice"] .nnwb-diff-del,
      #${ROOT_ID}[data-theme="glass-ios26"] .nnwb-diff-del {
        background: rgba(196, 62, 72, 0.18);
        color: #841e26;
      }
      .nnwb-modal.nnwb-fullscreen {
        width: 100vw !important;
        max-width: 100vw !important;
        height: 100dvh !important;
        max-height: 100dvh !important;
        border-radius: 0 !important;
      }
      .nnwb-diff-eq {
        color: var(--nn-text-muted);
      }
      .nnwb-range {
        width: 100%;
        accent-color: var(--nn-accent);
      }

      #${FLOAT_BTN_ID} {
        position: fixed !important;
        z-index: 99980 !important;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.28);
        background: rgba(34, 42, 60, 0.56);
        backdrop-filter: blur(12px) saturate(150%);
        -webkit-backdrop-filter: blur(12px) saturate(150%);
        color: #f3f1eb;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.32);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: grab;
        font-size: 18px;
        user-select: none;
        touch-action: none !important;
        opacity: 1;
        transition: opacity 0.3s ease, transform 0.28s ease;
      }
      #${FLOAT_BTN_ID}.nnwb-float-snap {
        transition: left 0.22s ease, right 0.22s ease, top 0.22s ease, opacity 0.3s ease, transform 0.28s ease !important;
      }
      #${FLOAT_BTN_ID}.nnwb-float-idle-left {
        opacity: var(--nn-float-idle-op, 0.30) !important;
        transform: translateX(calc(var(--nn-float-tuck, 55%) * -1)) !important;
      }
      #${FLOAT_BTN_ID}.nnwb-float-idle-right {
        opacity: var(--nn-float-idle-op, 0.30) !important;
        transform: translateX(var(--nn-float-tuck, 55%)) !important;
      }
      .nnwb-preset-preview {
        padding: 8px 12px 10px;
        background: var(--nn-input-bg);
        border-top: 1px dashed var(--nn-border);
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }

      @media (max-width: 767px) {
        .nnwb-backdrop {
          padding: 0 !important;
          align-items: stretch !important;
          overflow: hidden !important;
        }
        .nnwb-modal {
          width: 100% !important;
          height: 100% !important;
          max-height: 100% !important;
          margin: 0 !important;
          border-radius: 0 !important;
          border: none !important;
        }
        .nnwb-header {
          padding-top: max(10px, var(--tt-inset-top, env(safe-area-inset-top, 0px))) !important;
        }
        .nnwb-body .nnwb-card,
        .nnwb-body .nnwb-section,
        .nnwb-body .nnwb-pill,
        .nnwb-body .nnwb-batch-sticky,
        .nnwb-body .nnwb-inline-drawer,
        .nnwb-body .nnwb-row-action-tray {
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }
        #${ROOT_ID}[data-theme="glass-dark"] .nnwb-body .nnwb-batch-sticky {
          background: rgba(22, 27, 40, 0.96);
        }
        .nnwb-row { flex-wrap: wrap; }
        .nnwb-row-actions { width: 100%; justify-content: flex-end; }
      }
    `;
    DOC.head.appendChild(style);
  }

  function mountEntryButtons() {
    const oldWand = DOC.getElementById(WAND_BTN_ID);
    if (oldWand) oldWand.remove();
    if (state.store.buttons.wand) {
      const menu = DOC.getElementById('extensionsMenu');
      if (menu) {
        const item = DOC.createElement('div');
        item.id = WAND_BTN_ID;
        item.className = 'list-group-item flex-container flexGap5 interactable';
        item.innerHTML = `<i class="fa-solid fa-book-open"></i><span>世界书管理</span>`;
        item.addEventListener('click', () => openModal());
        menu.appendChild(item);
      }
    }

    const oldExt = DOC.getElementById(EXT_PANEL_ID);
    if (oldExt) oldExt.remove();
    if (state.store.buttons.extension) {
      const extContainer = DOC.getElementById('extensions_settings2') || DOC.getElementById('extensions_settings');
      if (extContainer) {
        const wrap = DOC.createElement('div');
        wrap.id = EXT_PANEL_ID;
        wrap.style.cssText = 'margin: 6px 0; border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; overflow: hidden;';
        wrap.innerHTML = `
          <div id="nnwb-ext-bar" style="display:flex; align-items:center; justify-content:space-between; padding: 8px 10px; cursor:pointer; background: rgba(255,255,255,0.05);">
            <span style="font-weight:600;">📖 世界书管理 (NNWB v${VERSION})</span>
            <div style="display:flex; align-items:center; gap:6px;">
              <button type="button" class="menu_button" id="nnwb-ext-quick-open" style="width:auto; padding:3px 10px; margin:0;">打开</button>
              <span id="nnwb-ext-arrow" style="font-size:12px; opacity:0.75;">▾</span>
            </div>
          </div>
          <div id="nnwb-ext-body" style="padding: 8px 10px; display: none; border-top: 1px solid rgba(255,255,255,0.1);">
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="menu_button" id="nnwb-ext-open-btn" style="width:auto;">打开管理面板</button>
              <button type="button" class="menu_button" id="nnwb-ext-cross-btn" style="width:auto;">跨书同步与批量</button>
              <button type="button" class="menu_button" id="nnwb-ext-setting-btn" style="width:auto;">入口与主题设置</button>
            </div>
          </div>
        `;
        const bar = wrap.querySelector('#nnwb-ext-bar');
        const body = wrap.querySelector('#nnwb-ext-body');
        const arrow = wrap.querySelector('#nnwb-ext-arrow');
        bar.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const isHidden = body.style.display === 'none';
          body.style.display = isHidden ? 'block' : 'none';
          arrow.textContent = isHidden ? '▴' : '▾';
        });
        wrap.querySelector('#nnwb-ext-quick-open').addEventListener('click', (ev) => {
          ev.stopPropagation();
          openModal('home');
        });
        wrap.querySelector('#nnwb-ext-open-btn').addEventListener('click', (ev) => {
          ev.stopPropagation();
          openModal('home');
        });
        wrap.querySelector('#nnwb-ext-cross-btn').addEventListener('click', (ev) => {
          ev.stopPropagation();
          openModal('cross');
        });
        wrap.querySelector('#nnwb-ext-setting-btn').addEventListener('click', (ev) => {
          ev.stopPropagation();
          openModal('settings');
        });
        extContainer.appendChild(wrap);
      }
    }

    const oldFloat = DOC.getElementById(FLOAT_BTN_ID);
    if (oldFloat) oldFloat.remove();
    const ufoCfg = readUfoConfig();
    const hideSingleByUfo = Boolean(ufoCfg.enabled && ufoCfg.hideSingleFabs);
    if (state.store.buttons.floating && !hideSingleByUfo) {
      const btn = DOC.createElement('button');
      btn.id = FLOAT_BTN_ID;
      btn.type = 'button';
      btn.title = '点击打开世界书管理（可拖动并自动贴边半隐身）';
      btn.textContent = state.store.floatingIcon || '📖';
      applyFloatingPosition(btn);
      bindFloatingDrag(btn);
      (DOC.documentElement || DOC.body).appendChild(btn);
    } else {
      clearTimeout(floatIdleTimer);
      unregisterFabSlot();
    }
  }

  let floatIdleTimer = null;

  function scheduleFloatingIdle(btn) {
    clearTimeout(floatIdleTimer);
    floatIdleTimer = setTimeout(() => {
      if (!btn || !btn.isConnected) return;
      const isLeft = state.store.floatingPos.left != null;
      btn.classList.remove('nnwb-float-idle-left', 'nnwb-float-idle-right');
      btn.classList.add(isLeft ? 'nnwb-float-idle-left' : 'nnwb-float-idle-right');
    }, 2200);
  }

  function wakeFloatingButton(btn) {
    clearTimeout(floatIdleTimer);
    if (!btn) return;
    btn.classList.remove('nnwb-float-idle-left', 'nnwb-float-idle-right');
  }

  function bindFloatingDrag(btn) {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    scheduleFloatingIdle(btn);

    btn.addEventListener('pointerenter', () => wakeFloatingButton(btn));
    btn.addEventListener('pointerleave', () => {
      if (!dragging) scheduleFloatingIdle(btn);
    });

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      wakeFloatingButton(btn);
      dragging = true;
      moved = false;
      const rect = btn.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      btn.classList.remove('nnwb-float-snap');
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    });

    btn.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 6) {
        moved = true;
      }
      if (!moved) return;
      e.preventDefault();
      const vw = WIN.innerWidth || DOC.documentElement.clientWidth || 360;
      const vh = WIN.innerHeight || DOC.documentElement.clientHeight || 640;
      const nextLeft = Math.max(6, Math.min(vw - 50, origLeft + dx));
      const nextTop = Math.max(8, Math.min(vh - 52, origTop + dy));
      btn.style.left = `${nextLeft}px`;
      btn.style.right = 'auto';
      btn.style.top = `${nextTop}px`;
      btn.style.bottom = 'auto';
    });

    const finishDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      try {
        btn.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (e && e.type === 'pointercancel') {
        scheduleFloatingIdle(btn);
        return;
      }
      if (!moved) {
        try {
          e.preventDefault();
          e.stopPropagation();
        } catch {
          // ignore
        }
        state.suppressClickUntil = Date.now() + 400;
        setTimeout(() => openModal(), 0);
        scheduleFloatingIdle(btn);
        return;
      }
      const rect = btn.getBoundingClientRect();
      const vw = WIN.innerWidth || DOC.documentElement.clientWidth || 360;
      const vh = WIN.innerHeight || DOC.documentElement.clientHeight || 640;
      const centerX = rect.left + rect.width / 2;
      const snapLeft = centerX < vw / 2;
      const clampedTop = Math.max(12, Math.min(vh - 56, Math.round(rect.top)));

      state.store.floatingPos = {
        top: clampedTop,
        bottom: null,
        left: snapLeft ? 6 : null,
        right: snapLeft ? null : 6,
      };
      saveStore();
      btn.classList.add('nnwb-float-snap');
      applyFloatingPosition(btn);
      setTimeout(() => {
        btn.classList.remove('nnwb-float-snap');
        scheduleFloatingIdle(btn);
      }, 260);
    };

    btn.addEventListener('pointerup', finishDrag);
    btn.addEventListener('pointercancel', finishDrag);
  }

  function applyFloatingPosition(btn, shouldRegister = true) {
    const pos = state.store.floatingPos;
    const sz = Math.max(28, Math.min(64, Number(state.store.floatingSize || 44)));
    const idleOp = Math.max(10, Math.min(85, Number(state.store.floatingIdleOpacity ?? 30))) / 100;
    const tuck = Math.max(0, Math.min(80, Number(state.store.floatingTuckDepth ?? 55)));
    const vh = WIN.innerHeight || DOC.documentElement.clientHeight || 640;
    const side = pos.left != null ? 'left' : 'right';
    const desiredTop =
      pos.top != null
        ? Math.max(8, Math.min(vh - sz - 8, pos.top))
        : pos.bottom != null
        ? Math.max(8, Math.min(vh - sz - 8, vh - sz - pos.bottom))
        : 120;
    const finalTop = resolveStaggeredFabTop(side, desiredTop, sz);
    btn.textContent = state.store.floatingIcon || '📖';
    btn.style.width = `${sz}px`;
    btn.style.height = `${sz}px`;
    btn.style.fontSize = `${Math.round(sz * 0.42)}px`;
    btn.style.setProperty('--nn-float-idle-op', idleOp.toFixed(2));
    btn.style.setProperty('--nn-float-tuck', `${tuck}%`);
    btn.style.top = `${finalTop}px`;
    btn.style.bottom = 'auto';
    btn.style.left = pos.left != null ? `${pos.left}px` : 'auto';
    btn.style.right = pos.right != null ? `${pos.right}px` : 'auto';
    if (shouldRegister) registerFabSlot(side, finalTop, sz);
  }

  function updateFloatingButton(shouldRegister = true) {
    const btn = DOC.getElementById(FLOAT_BTN_ID);
    if (btn) applyFloatingPosition(btn, shouldRegister);
  }

  function openModal(targetView = 'home') {
    try {
      if (DOC.activeElement && typeof DOC.activeElement.blur === 'function') {
        DOC.activeElement.blur();
      }
    } catch {
      // ignore
    }
    state.suppressInputUntil = Date.now() + 340;
    state.suppressClickUntil = Math.max(state.suppressClickUntil || 0, Date.now() + 350);
    state.isOpen = true;
    state.editingPreset = null;
    state.copyPanelUid = null;
    state.previewModalUid = null;
    state.allBooksLimit = PAGE_SIZE;
    refreshBooksLite();

    const canRestore =
      state.store.rememberLastView &&
      targetView === 'home' &&
      state.lastSession &&
      (state.lastSession.view !== 'book' ||
        (state.lastSession.currentBook && state.allNames.includes(state.lastSession.currentBook)));

    if (canRestore) {
      const snap = state.lastSession;
      state.view = snap.view || 'home';
      state.bookTab = snap.bookTab || 'presets';
      state.replaceSubTab = snap.replaceSubTab || 'single';
      if (state.view === 'book' && snap.currentBook) {
        state.currentBook = snap.currentBook;
        if (state.bookTab === 'entries') {
          state.entriesScrollTop = snap.scrollTop || 0;
        }
        ensureModalShell();
        renderModalContent(false);
        WB.waitForBookWrites(snap.currentBook)
          .then(() => WB.getEntries(snap.currentBook))
          .then((list) => {
            if (!state.isOpen || state.view !== 'book' || state.currentBook !== snap.currentBook) return;
            state.entries = list;
            renderModalContent(true);
            const bodyEl = DOC.getElementById(ROOT_ID)?.querySelector('#nnwb-body');
            if (bodyEl && snap.scrollTop) bodyEl.scrollTop = snap.scrollTop;
          })
          .catch(() => {});
        return;
      }
      if (state.view === 'cross') initCrossViewDefaults();
      ensureModalShell();
      renderModalContent(false);
      const bodyEl = DOC.getElementById(ROOT_ID)?.querySelector('#nnwb-body');
      if (bodyEl && snap.scrollTop) bodyEl.scrollTop = snap.scrollTop;
      return;
    }

    if (targetView === 'home' && state.store.homeDefaultMode === 'user_entries') {
      const userBook = state.currentUserBooks?.[0]?.name || '';
      if (userBook && state.allNames.includes(userBook)) {
        ensureModalShell();
        openBook(userBook, 'entries');
        return;
      }
      notify('当前 {{user}} 暂无绑定世界书，已打开首页', 'info');
    } else if (targetView === 'home' && state.store.homeDefaultMode === 'char_entries') {
      const charBook = state.currentCharList?.[0] || '';
      if (charBook && state.allNames.includes(charBook)) {
        ensureModalShell();
        openBook(charBook, 'entries');
        return;
      }
      notify('当前角色暂无绑定主世界书，已打开首页', 'info');
    }

    state.view = targetView;
    state.homeShowAllOverride = false;
    if (targetView === 'cross') initCrossViewDefaults();
    ensureModalShell();
    renderModalContent(false);
  }

  function hasUnsavedEdits() {
    if (state.view !== 'book') return false;
    if (state.creatingEntry && ((state.creatingEntry.name || '').trim() || (state.creatingEntry.content || '').trim())) {
      return true;
    }
    if (state.bookTab === 'replace' && state.replaceSubTab === 'single' && state.selectedEntryUid != null) {
      const orig = state.entries.find((e) => e.uid === state.selectedEntryUid);
      if (orig && (state.singleDraftName !== (orig.name || '') || state.singleDraftContent !== (orig.content || ''))) {
        return true;
      }
    }
    return false;
  }

  function closeModal(fromBackdrop = false) {
    flushEntryPatches();
    if (fromBackdrop && hasUnsavedEdits()) {
      if (!WIN.confirm('当前有尚未保存的正文修改，确定关闭面板吗？（草稿会暂时保留，重新打开还在）')) {
        return;
      }
    }
    const root = DOC.getElementById(ROOT_ID);
    const bodyEl = root?.querySelector('#nnwb-body');
    state.lastSession = {
      view: state.view,
      currentBook: state.currentBook,
      bookTab: state.bookTab,
      replaceSubTab: state.replaceSubTab,
      scrollTop: bodyEl ? bodyEl.scrollTop : 0,
    };
    abortActiveAiKeyGeneration();
    state.isOpen = false;
    state.previewModalUid = null;
    state.showSuiteSnapModal = false;
    state.newBookModal = null;
    state.aiKeyModal = null;
    state.bindEntriesModal = null;
    state.snippetsModal = null;
    state.singleFocusMode = false;
    state.homeSearchScope = 'book';
    closeCustomSelectSheet();
    disconnectSelectObserver();
    state.homeSearch = '';
    state.homeEntryResults = [];
    state.homeEntrySearchQuery = '';
    state.homeEntrySearching = false;
    homeEntrySearchSeq++;
    state.revealedPresetIds.clear();
    if (root) root.remove();
  }

  function closeAllBatchPanels(except = '') {
    if (except !== 'export') state.batchExportOpen = false;
    if (except !== 'copy') state.batchCopyOpen = false;
    if (except !== 'param') state.batchParamOpen = false;
    if (except !== 'newFolder') state.batchNewFolderOpen = false;
  }

  function syncBatchZeroPanels() {
    if (state.batchSelectedUids.size === 0) {
      closeAllBatchPanels();
    }
  }

  async function openBook(bookName, initialTab = 'presets') {
    const mySeq = ++bookLoadSeq;
    await flushEntryPatches();
    await WB.waitForBookWrites(bookName);
    if (mySeq !== bookLoadSeq) return;
    state.currentBook = bookName;
    state.view = 'book';
    state.bookTab = initialTab || 'presets';
    state.editingPreset = null;
    state.batchCreating = null;
    state.copyPanelUid = null;
    state.copyTargetBooks.clear();
    state.batchSelectMode = false;
    state.batchSelectedUids.clear();
    closeAllBatchPanels();
    state.expandedRowActionsUid = null;
    state.showBookMoreTools = false;
    state.entryColorFilter = 'all';
    state.dragSortMode = false;
    state.batchFolderFilter = '';
    state.batchReplaceTargetUids = null;
    if (state.batchScope === 'selected' || state.batchScope === 'folder') {
      state.batchScope = 'all';
    }
    state.batchPreview = null;
    state.batchPreviewSelectedUids.clear();
    state.expandedSettingsUids.clear();
    state.expandedPreviewUids.clear();
    state.inlinePreviewDrafts = {};
    state.inlinePreviewNameDrafts = {};
    state.previewModalUid = null;
    state.entriesScrollTop = 0;
    state.singleFindOpen = false;
    state.singleFocusMode = false;
    state.loading = true;
    renderModalContent(false);
    try {
      const loaded = await WB.getEntries(bookName);
      if (mySeq !== bookLoadSeq || state.currentBook !== bookName) return;
      state.entries = loaded;
      if (state.entries.length > 0) {
        const first = state.entries[0];
        state.selectedEntryUid = first.uid;
        const dKey = `${bookName}:${first.uid}`;
        const savedDraft = state.unsavedDrafts[dKey];
        state.singleDraftName = savedDraft ? savedDraft.name : first.name || '';
        state.singleDraftContent = savedDraft ? savedDraft.content : first.content || '';
      } else {
        state.selectedEntryUid = null;
        state.singleDraftName = '';
        state.singleDraftContent = '';
      }
    } catch (err) {
      if (mySeq !== bookLoadSeq) return;
      notify(`读取世界书失败：${err.message}`, 'error');
      state.entries = [];
    } finally {
      if (mySeq !== bookLoadSeq) return;
      state.loading = false;
      renderModalContent(false);
    }
  }

  async function refreshCurrentBook(preserveScroll = true) {
    if (!state.currentBook) return;
    try {
      await flushEntryPatches();
      await WB.waitForBookWrites(state.currentBook);
      state.entries = await WB.getEntries(state.currentBook);
      const selected = state.entries.find((e) => e.uid === state.selectedEntryUid);
      if (selected) {
        state.singleDraftName = selected.name || '';
        state.singleDraftContent = selected.content || '';
      }
    } catch (err) {
      notify(`刷新失败：${err.message}`, 'error');
    }
    renderModalContent(preserveScroll);
  }

  function queueEntryPatch(entryUid, patch) {
    const targetBook = state.currentBook;
    if (!targetBook) return;
    if (!pendingEntryPatches[targetBook]) pendingEntryPatches[targetBook] = {};
    const prev = pendingEntryPatches[targetBook][entryUid] || {};
    pendingEntryPatches[targetBook][entryUid] = {
      strategy: patch.strategy ? { ...(prev.strategy || {}), ...patch.strategy } : prev.strategy,
      position: patch.position ? { ...(prev.position || {}), ...patch.position } : prev.position,
      recursion: patch.recursion ? { ...(prev.recursion || {}), ...patch.recursion } : prev.recursion,
    };
    clearTimeout(inlineSaveTimer);
    inlineSaveTimer = setTimeout(flushEntryPatches, 450);
  }

  async function flushEntryPatches() {
    clearTimeout(inlineSaveTimer);
    const bookNames = Object.keys(pendingEntryPatches);
    if (bookNames.length === 0) return;

    for (const bookName of bookNames) {
      const patches = pendingEntryPatches[bookName];
      if (!patches || Object.keys(patches).length === 0) {
        delete pendingEntryPatches[bookName];
        continue;
      }
      delete pendingEntryPatches[bookName];
      try {
        await WB.updateEntries(bookName, (list) =>
          list.map((entry) => {
            const p = patches[entry.uid];
            if (!p) return entry;
            const next = { ...entry };
            if (p.strategy) {
              next.strategy = { ...(entry.strategy || {}), ...p.strategy };
              next.constant = next.strategy.type === 'constant';
              next.selective = next.strategy.type === 'selective';
              next.vectorized = next.strategy.type === 'vectorized';
              if (Array.isArray(next.strategy.keys)) {
                next.key = next.strategy.keys;
                next.keys = next.strategy.keys;
              }
            }
            if (p.position) {
              next.position = { ...(entry.position || {}), ...p.position };
              if (typeof next.position.order === 'number') next.order = next.position.order;
              if (typeof next.position.depth === 'number') next.depth = next.position.depth;
            }
            if (p.recursion) {
              next.recursion = { ...(entry.recursion || {}), ...p.recursion };
            }
            return next;
          })
        );
      } catch (err) {
        pendingEntryPatches[bookName] = { ...(pendingEntryPatches[bookName] || {}), ...patches };
        notify(`保存「${bookName}」设置失败：${err.message}`, 'error');
      }
    }
  }

  function patchEntryStrategyDomInPlace(entryUid, info) {
    const root = DOC.getElementById(ROOT_ID);
    if (!root) return false;
    if (
      state.view !== 'book' ||
      state.bookTab !== 'entries' ||
      state.entryFilter === 'constant' ||
      state.entryFilter === 'selective' ||
      state.expandedSettingsUids.has(entryUid)
    ) {
      return false;
    }
    const badges = root.querySelectorAll(`[data-action="cycle-strategy"][data-uid="${entryUid}"]`);
    if (!badges || badges.length === 0) return false;
    badges.forEach((el) => {
      el.classList.remove('nnwb-badge-blue', 'nnwb-badge-green', 'nnwb-badge-purple', 'nnwb-badge-muted');
      if (info.cls) el.classList.add(info.cls);
      el.textContent = info.icon;
      el.title = `${info.label}（点击切换灯态）`;
    });
    return true;
  }

  function patchEntryEnabledDomInPlace(entryUid, nextEnabled, exclusiveOthers, parentFolder) {
    const root = DOC.getElementById(ROOT_ID);
    if (!root) return false;
    if (
      state.view !== 'book' ||
      state.bookTab !== 'entries' ||
      state.entryFilter === 'on' ||
      state.entryFilter === 'off'
    ) {
      return false;
    }
    const targets = root.querySelectorAll(`.nnwb-switch[data-action="toggle-entry"][data-uid="${entryUid}"]`);
    if (!targets || targets.length === 0) return false;
    targets.forEach((sw) => {
      sw.classList.toggle('on', Boolean(nextEnabled));
    });
    if (exclusiveOthers && exclusiveOthers.size > 0) {
      exclusiveOthers.forEach((otherUid) => {
        root.querySelectorAll(`.nnwb-switch[data-action="toggle-entry"][data-uid="${otherUid}"]`).forEach((sw) => {
          sw.classList.remove('on');
        });
      });
    }
    const tokenBadge = root.querySelector('#nnwb-entries-token-badge');
    if (tokenBadge) {
      const stats = computeBookTokenStats(state.entries);
      const enabledCount = state.entries.filter((e) => e.enabled).length;
      tokenBadge.textContent = `已开 ${enabledCount}/${state.entries.length} · ~${stats.enabledTokens}t / ~${stats.totalTokens}t`;
    }
    if (parentFolder && parentFolder.id) {
      const allMembers = state.entries.filter((e) => (parentFolder.uids || []).includes(e.uid));
      const onCount = allMembers.filter((e) => e.enabled).length;
      const folderTokens = allMembers.reduce((sum, e) => sum + (e.enabled ? estimateTokens(e.content || '') : 0), 0);
      const titleEl = root.querySelector(`[data-folder-title="${typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(parentFolder.id) : String(parentFolder.id).replace(/"/g, '\\"')}"]`);
      if (titleEl) {
        const isCollapsed = Boolean(parentFolder.collapsed);
        titleEl.textContent = `${isCollapsed ? '▸' : '▾'} 📁 ${parentFolder.name}（${onCount}/${allMembers.length}）`;
      }
      const fTokEl = root.querySelector(`[data-folder-tokens="${typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(parentFolder.id) : String(parentFolder.id).replace(/"/g, '\\"')}"]`);
      if (fTokEl) {
        fTokEl.textContent = `~${folderTokens}t`;
      }
    }
    return true;
  }

  function cycleEntryStrategy(entryUid) {
    const entry = state.entries.find((e) => e.uid === entryUid);
    if (!entry) return;
    const order = ['constant', 'selective', 'vectorized'];
    const nextType = order[(order.indexOf(getEntryStrategyType(entry)) + 1) % order.length];
    entry.strategy = { ...(entry.strategy || {}), type: nextType };
    entry.constant = nextType === 'constant';
    entry.selective = nextType === 'selective';
    entry.vectorized = nextType === 'vectorized';
    queueEntryPatch(entryUid, { strategy: { type: nextType } });
    const info = getEntryLightInfo(entry);
    notify(`已切为 ${info.icon} ${info.label}`, 'success');
    if (!patchEntryStrategyDomInPlace(entryUid, info)) {
      renderModalContent(true);
    }
  }

  async function toggleGlobalBook(bookName) {
    const current = WB.getGlobalNames();
    const exists = current.includes(bookName);
    const next = exists ? current.filter((n) => n !== bookName) : [...current, bookName];
    const ok = await WB.setGlobalNames(next);
    if (ok) {
      refreshBooksLite();
      notify(`${bookName} 已${exists ? '关闭' : '开启'}全局`, 'success');
      renderModalContent(true);
    }
  }

  async function toggleEntryEnabled(entryUid) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const targetUid = Number(entryUid);
    const local = state.entries.find((e) => Number(e.uid) === targetUid);
    const nextEnabled = local ? !local.enabled : true;
    if (nextEnabled) {
      state.lastToggledOnUid[bookName] = targetUid;
    }

    const bookData = getBookData(bookName);
    const parentFolder = bookData.folders.find(
      (f) => Array.isArray(f.uids) && f.uids.some((id) => Number(id) === targetUid)
    );
    const exclusiveOthers =
      nextEnabled && parentFolder && parentFolder.exclusive
        ? new Set(parentFolder.uids.map(Number).filter((id) => id !== targetUid))
        : null;

    if (local) local.enabled = nextEnabled;
    if (exclusiveOthers) {
      state.entries.forEach((item) => {
        if (exclusiveOthers.has(Number(item.uid))) item.enabled = false;
      });
    }
    let unmutedFolder = false;
    if (nextEnabled && parentFolder && parentFolder.muted) {
      parentFolder.muted = false;
      parentFolder.savedStates = {};
      saveStore();
      unmutedFolder = true;
    }
    if (unmutedFolder || !patchEntryEnabledDomInPlace(targetUid, nextEnabled, exclusiveOthers, parentFolder)) {
      renderModalContent(true);
    }

    try {
      await flushEntryPatches();
      await WB.updateEntries(bookName, (list) => {
        const mapped = (Array.isArray(list) ? list : []).map((e) => {
          const uidNum = Number(e.uid);
          if (uidNum === targetUid) return { ...e, enabled: nextEnabled };
          if (exclusiveOthers && exclusiveOthers.has(uidNum)) return { ...e, enabled: false };
          return e;
        });
        return enforceExclusiveFolders(bookName, mapped, nextEnabled ? [targetUid] : []).entries;
      });
    } catch (err) {
      notify(`切换失败：${err.message}`, 'error');
      await refreshCurrentBook(true);
    }
  }

  function toggleEntryLock(entryUid) {
    const bookData = getBookData(state.currentBook);
    const idx = bookData.lockedUids.indexOf(entryUid);
    if (idx >= 0) {
      bookData.lockedUids.splice(idx, 1);
      notify('已取消常驻锁定', 'info');
    } else {
      bookData.lockedUids.push(entryUid);
      notify('已常驻锁定（切预设不会被关）', 'success');
    }
    saveStore();
    renderModalContent(true);
  }

  async function moveEntry(entryUid, direction) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const idx = state.entries.findIndex((e) => e.uid === entryUid);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= state.entries.length) return;

    try {
      await WB.updateEntries(bookName, (list) => {
        const copy = list.map((item) => ({
          ...item,
          position: item.position ? { ...item.position } : item.position,
        }));
        const a = copy[idx];
        const b = copy[targetIdx];
        if (!a || !b) return copy;
        const orderA = getEntryOrder(a);
        const orderB = getEntryOrder(b);
        if (orderA !== orderB) {
          setEntryOrder(a, orderB);
          setEntryOrder(b, orderA);
        } else {
          setEntryOrder(a, direction < 0 ? orderA - 1 : orderA + 1);
        }
        copy[idx] = b;
        copy[targetIdx] = a;
        syncDisplayIndices(copy);
        return copy;
      });
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`移动失败：${err.message}`, 'error');
    }
  }

  function getColorTagLabel(colorId) {
    const custom = state.store.colorTagNames && typeof state.store.colorTagNames === 'object' ? state.store.colorTagNames : {};
    const def = COLOR_TAG_LIST.find((c) => c.id === colorId);
    if (!def) return '';
    return (custom[colorId] && String(custom[colorId]).trim()) || def.defaultLabel;
  }

  function getColorTagDot(colorId) {
    const def = COLOR_TAG_LIST.find((c) => c.id === colorId);
    return def ? def.dot : '';
  }

  async function reorderEntriesByDrag(dragUid, targetUid, folderId = '') {
    const bookName = state.currentBook;
    if (!bookName || dragUid === targetUid) return;
    try {
      await WB.updateEntries(bookName, (list) => {
        const copy = list.map((item) => ({
          ...item,
          position: item.position ? { ...item.position } : item.position,
        }));
        const fromIdx = copy.findIndex((x) => x.uid === dragUid);
        const toIdx = copy.findIndex((x) => x.uid === targetUid);
        if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return copy;
        const [moved] = copy.splice(fromIdx, 1);
        copy.splice(toIdx, 0, moved);
        syncDisplayIndices(copy);
        return copy;
      });
      if (folderId) {
        const bookData = getBookData(bookName);
        const f = (bookData.folders || []).find((x) => x.id === folderId);
        if (f && Array.isArray(f.uids)) {
          const fi = f.uids.indexOf(dragUid);
          const ti = f.uids.indexOf(targetUid);
          if (fi >= 0 && ti >= 0 && fi !== ti) {
            const [m] = f.uids.splice(fi, 1);
            f.uids.splice(ti, 0, m);
            saveStore();
          }
        }
      }
      await refreshCurrentBook(true);
      notify('已更新条目排序', 'success');
    } catch (err) {
      notify(`拖拽排序失败：${err.message}`, 'error');
    }
  }

  // 一键置顶 / 置底
  async function moveEntryToEdge(entryUid, edge) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const idx = state.entries.findIndex((e) => e.uid === entryUid);
    if (idx < 0) return;
    if (edge === 'top' && idx === 0) return;
    if (edge === 'bottom' && idx === state.entries.length - 1) return;

    try {
      await WB.updateEntries(bookName, (list) => {
        const copy = list.map((item) => ({
          ...item,
          position: item.position ? { ...item.position } : item.position,
        }));
        const curIdx = copy.findIndex((item) => item.uid === entryUid);
        if (curIdx < 0) return copy;
        const [target] = copy.splice(curIdx, 1);
        const orders = copy.map(getEntryOrder);
        if (edge === 'top') {
          if (orders.length > 0) setEntryOrder(target, Math.min(...orders) - 1);
          copy.unshift(target);
        } else {
          if (orders.length > 0) setEntryOrder(target, Math.max(...orders) + 1);
          copy.push(target);
        }
        syncDisplayIndices(copy);
        return copy;
      });
      notify(edge === 'top' ? '已一键置顶' : '已一键置底', 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`操作失败：${err.message}`, 'error');
    }
  }

  // 复制到当前条目正下方
  let dupEntryBusy = false;
  // ===== v3.10.3 统一单选互斥文件夹守卫 =====
  function enforceExclusiveFolders(bookName, entries, preferredUids = []) {
    const list = Array.isArray(entries) ? entries : [];
    const bookData = getBookData(bookName);
    const folders = Array.isArray(bookData?.folders) ? bookData.folders : [];
    if (folders.length === 0 || list.length === 0) {
      return { entries: list.map((e) => (e ? { ...e } : e)), changed: 0, disabledUids: [] };
    }

    const prefList = Array.isArray(preferredUids) ? preferredUids : Array.from(preferredUids || []);
    const prefRank = new Map();
    prefList.forEach((id, idx) => {
      const numId = Number(id);
      if (!prefRank.has(numId)) prefRank.set(numId, idx);
      if (!prefRank.has(id)) prefRank.set(id, idx);
    });

    let changed = 0;
    const disabledUids = [];
    const out = list.map((e) => (e ? { ...e } : e));

    for (const f of folders) {
      if (!f || !f.exclusive || !Array.isArray(f.uids) || f.uids.length === 0) continue;
      const uidSet = new Set(f.uids);
      const enabledInGroup = [];
      for (const e of out) {
        if (e && uidSet.has(e.uid) && e.enabled) enabledInGroup.push(e);
      }
      // 铁律 1：0 条开启时严格保持 0 条开启，绝不擅自打开任何一条
      if (enabledInGroup.length <= 1) continue;

      // 铁律 2：>=2 条开启时，优先保留 preferredUids 中明确指定的 1 条，否则保留第一条
      let winner = enabledInGroup[0];
      let bestRank = prefRank.has(winner.uid) ? prefRank.get(winner.uid) : Infinity;
      for (let i = 1; i < enabledInGroup.length; i++) {
        const cand = enabledInGroup[i];
        const r = prefRank.has(cand.uid) ? prefRank.get(cand.uid) : Infinity;
        if (r < bestRank) {
          bestRank = r;
          winner = cand;
        }
      }
      for (const e of enabledInGroup) {
        if (e.uid !== winner.uid && e.enabled) {
          e.enabled = false;
          changed++;
          disabledUids.push(e.uid);
        }
      }
    }
    return { entries: out, changed, disabledUids };
  }

  function syncFolderMutedStatesForBook(bookName, entries) {
    const bookData = getBookData(bookName);
    const folders = Array.isArray(bookData?.folders) ? bookData.folders : [];
    if (folders.length === 0 || !Array.isArray(entries)) return false;
    const enabledMap = new Map(entries.map((e) => [e.uid, Boolean(e.enabled)]));
    let touched = false;
    for (const f of folders) {
      const uids = Array.isArray(f.uids) ? f.uids.filter((id) => enabledMap.has(id)) : [];
      if (uids.length === 0) continue;
      const anyOn = uids.some((id) => enabledMap.get(id));
      const nextMuted = !anyOn;
      if (Boolean(f.muted) !== nextMuted || (f.savedStates && Object.keys(f.savedStates).length > 0)) {
        f.muted = nextMuted;
        f.savedStates = {};
        touched = true;
      }
    }
    return touched;
  }

  async function duplicateEntryBelow(entryUid) {
    const bookName = state.currentBook;
    if (!bookName || dupEntryBusy) return;
    dupEntryBusy = true;
    try {
      await flushEntryPatches();
      let createdUid = null;
      await WB.updateEntries(bookName, (list) => {
        const copy = list.map((item) => ({ ...item }));
        const idx = copy.findIndex((e) => e.uid === entryUid);
        if (idx < 0) return copy;
        const newUid = getFreeUid(copy);
        createdUid = newUid;
        const cloned = cloneEntryWithUid(copy[idx], newUid, ' (副本)');
        const srcBookFolders = getBookData(bookName).folders || [];
        const inExclusiveFolder = srcBookFolders.some(
          (f) => f && f.exclusive && Array.isArray(f.uids) && f.uids.includes(entryUid)
        );
        if (inExclusiveFolder) cloned.enabled = false;
        copy.splice(idx + 1, 0, cloned);
        syncDisplayIndices(copy);
        return copy;
      });
      if (createdUid != null) {
        const bookData = getBookData(bookName);
        let storeDirty = false;
        if (Array.isArray(bookData.folders)) {
          for (const f of bookData.folders) {
            if (!Array.isArray(f.uids)) continue;
            const fIdx = f.uids.indexOf(entryUid);
            if (fIdx >= 0) {
              if (!f.uids.includes(createdUid)) {
                f.uids.splice(fIdx + 1, 0, createdUid);
                storeDirty = true;
              }
              break;
            }
          }
        }
        if (bookData.colorTags && bookData.colorTags[entryUid]) {
          bookData.colorTags[createdUid] = bookData.colorTags[entryUid];
          storeDirty = true;
        }
        if (storeDirty) saveStore();
      }
      state.copyPanelUid = null;
      notify('已复制到该条目下方', 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`复制失败：${err.message}`, 'error');
    } finally {
      dupEntryBusy = false;
    }
  }

  // 复制到一个或多个目标世界书
  function normalizeTitleForSmartMatch(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/\s*[\(（]副本(?:\s*\d+)?[\)）]\s*$/g, '')
      .replace(/^[\s#\-_*•·\d.、]+/g, '')
      .replace(/[\s\u3000]+/g, '')
      .trim();
  }

  function extractEntryKeySetForSmartMatch(entry) {
    const rawKeys = Array.isArray(entry?.strategy?.keys)
      ? entry.strategy.keys
      : Array.isArray(entry?.keys)
      ? entry.keys
      : [];
    const out = new Set();
    for (const k of rawKeys) {
      const s = String(k || '').trim().toLowerCase();
      if (s.length >= 2) out.add(s);
    }
    return out;
  }

  function findSourceFolderName(bookName, entryUid) {
    const bd = getBookData(bookName);
    const folder = (bd.folders || []).find((f) => Array.isArray(f.uids) && f.uids.includes(entryUid));
    return folder && folder.name ? String(folder.name) : '';
  }

  function resolveSmartFolderTarget(srcEntry, srcFolderName, targetBook, existingTargetEntries, excludeUid = null) {
    const targetBookData = getBookData(targetBook);
    const folders = Array.isArray(targetBookData.folders) ? targetBookData.folders : [];
    if (folders.length === 0) return null;

    // 1. 第一优先：目标书已有同名文件夹（忽略首尾空格、大小写不敏感）
    const normSrcFolder = String(srcFolderName || '').trim().toLowerCase();
    if (normSrcFolder) {
      const sameFolder = folders.find((f) => String(f.name || '').trim().toLowerCase() === normSrcFolder);
      if (sameFolder) return { folder: sameFolder, afterUid: null };
    }

    // 2. 第二优先：目标书存在同名/相似条目（或共用 >=2 个主关键词）且位于某个文件夹内 -> 紧跟其后插入
    const uidToFolder = new Map();
    for (const f of folders) {
      if (!Array.isArray(f.uids)) continue;
      for (const id of f.uids) {
        if (!uidToFolder.has(id)) uidToFolder.set(id, f);
      }
    }
    if (uidToFolder.size === 0) return null;

    const srcTitle = normalizeTitleForSmartMatch(srcEntry?.name ?? srcEntry?.comment);
    const srcKeys = extractEntryKeySetForSmartMatch(srcEntry);
    let bestCand = null;
    let bestScore = 0;

    for (const cand of existingTargetEntries || []) {
      if (!cand || (excludeUid != null && cand.uid === excludeUid) || !uidToFolder.has(cand.uid)) continue;
      let score = 0;
      const candTitle = normalizeTitleForSmartMatch(cand.name ?? cand.comment);
      if (srcTitle && candTitle) {
        if (srcTitle === candTitle) {
          score = 100;
        } else if (
          Math.min(srcTitle.length, candTitle.length) >= 2 &&
          (srcTitle.includes(candTitle) || candTitle.includes(srcTitle))
        ) {
          score = 70;
        }
      }
      if (score < 70 && srcKeys.size >= 2) {
        const candKeys = extractEntryKeySetForSmartMatch(cand);
        let shared = 0;
        for (const k of srcKeys) {
          if (candKeys.has(k)) shared++;
        }
        if (shared >= 2) {
          score = Math.max(score, 50 + shared * 5);
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestCand = cand;
      }
    }

    if (bestCand && bestScore >= 50) {
      const matchedFolder = uidToFolder.get(bestCand.uid);
      if (matchedFolder) return { folder: matchedFolder, afterUid: bestCand.uid };
    }
    return null;
  }

  function assignCopiedEntryToSmartFolder(srcEntry, srcFolderName, targetBook, createdUid, existingTargetEntries) {
    const match = resolveSmartFolderTarget(srcEntry, srcFolderName, targetBook, existingTargetEntries, createdUid);
    if (!match || !match.folder) return null;
    const f = match.folder;
    if (!Array.isArray(f.uids)) f.uids = [];
    if (!f.uids.includes(createdUid)) {
      if (match.afterUid != null) {
        const idx = f.uids.indexOf(match.afterUid);
        if (idx >= 0) f.uids.splice(idx + 1, 0, createdUid);
        else f.uids.push(createdUid);
      } else {
        f.uids.push(createdUid);
      }
    }
    return f;
  }

  function findManualTargetFolder(targetBook, folderChoice) {
    if (!folderChoice || folderChoice === '__smart__' || folderChoice === '__none__') return null;
    const bd = getBookData(targetBook);
    const folders = Array.isArray(bd.folders) ? bd.folders : [];
    return folders.find((f) => f && f.id === folderChoice) || null;
  }

  function assignCopiedEntryToManualFolder(manualFolder, createdUid) {
    if (!manualFolder || createdUid === null || createdUid === undefined) return null;
    if (!Array.isArray(manualFolder.uids)) manualFolder.uids = [];
    if (!manualFolder.uids.includes(createdUid)) manualFolder.uids.push(createdUid);
    return manualFolder;
  }

  async function copyEntryToTargetBooks(entryUid) {
    const entry = state.entries.find((e) => e.uid === entryUid);
    const targets = Array.from(state.copyTargetBooks);
    if (!entry || targets.length === 0) {
      notify('请先勾选至少一本目标世界书', 'warning');
      return;
    }

    await flushEntryPatches();
    const useSmartFolder = state.copySmartFolder !== false;
    const folderMap = state.copyTargetFolderMap || {};
    const srcFolderName = useSmartFolder ? findSourceFolderName(state.currentBook, entryUid) : '';
    let okCount = 0;
    let placedCount = 0;
    for (const targetBook of targets) {
      try {
        const folderChoice = folderMap[targetBook] || '__smart__';
        const manualFolder = findManualTargetFolder(targetBook, folderChoice);
        let createdUid = null;
        let existingBefore = [];
        await WB.updateEntries(targetBook, (list) => {
          const copy = Array.isArray(list) ? list.map((item) => ({ ...item })) : [];
          existingBefore = copy.slice();
          createdUid = getFreeUid(copy);
          const cloned = cloneEntryWithUid(entry, createdUid, targetBook === state.currentBook ? ' (副本)' : '');
          if (manualFolder) {
            if (manualFolder.exclusive) {
              cloned.enabled = false;
            }
          } else if (folderChoice === '__smart__' && useSmartFolder) {
            const match = resolveSmartFolderTarget(entry, srcFolderName, targetBook, existingBefore, createdUid);
            if (match && match.folder && match.folder.exclusive) {
              cloned.enabled = false;
            }
          }
          copy.push(cloned);
          syncDisplayIndices(copy);
          return copy;
        });
        okCount++;
        if (createdUid !== null) {
          if (manualFolder) {
            if (assignCopiedEntryToManualFolder(manualFolder, createdUid)) placedCount++;
          } else if (folderChoice === '__smart__' && useSmartFolder) {
            const placedFolder = assignCopiedEntryToSmartFolder(entry, srcFolderName, targetBook, createdUid, existingBefore);
            if (placedFolder) placedCount++;
          }
        }
      } catch (err) {
        console.error(`[NNWB] 复制到 ${targetBook} 失败:`, err);
      }
    }
    if (placedCount > 0) saveStore();

    state.copyPanelUid = null;
    state.copyTargetBooks.clear();
    state.copyTargetFolderMap = {};
    state.copyTargetSearch = '';
    notify(
      `已成功复制到 ${okCount} 本世界书${placedCount > 0 ? `（已归入目标文件夹 ${placedCount} 条）` : ''}`,
      'success'
    );
    await refreshCurrentBook(true);
  }

  // 复制纯文本到剪贴板（兼容手机端与非 HTTPS 环境）
  async function copyTextToClipboard(text) {
    const str = String(text ?? '');
    try {
      const clip = WIN.navigator?.clipboard || navigator?.clipboard;
      if (clip && typeof clip.writeText === 'function') {
        await clip.writeText(str);
        return true;
      }
    } catch {
      // fallback below
    }
    try {
      const ta = DOC.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      DOC.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, str.length);
      const ok = DOC.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  // 一键复制整条为纯文本（full: 标题+正文, content: 仅正文）
  async function copyEntryAsPlainText(entryUid, mode = 'full') {
    const entry = state.entries.find((e) => e.uid === entryUid);
    if (!entry) return;
    const title = (entry.name || '').trim();
    const content = entry.content || '';
    let text = '';
    if (mode === 'content') {
      text = content;
    } else {
      text = title && content ? `【${title}】\n${content}` : title ? `【${title}】` : content;
    }
    if (!text) {
      notify('该条目没有可复制的文本内容', 'warning');
      return;
    }
    const ok = await copyTextToClipboard(text);
    if (ok) {
      notify(mode === 'content' ? '已复制条目正文到剪贴板' : '已复制标题与正文到剪贴板', 'success');
    } else {
      notify('复制失败，请检查浏览器剪贴板权限', 'error');
    }
  }

  // 打开批量分条新建面板
  function startBatchCreate() {
    const orders = state.entries.map(getEntryOrder);
    const nextOrder = orders.length > 0 ? Math.max(...orders) + 1 : 100;
    state.creatingEntry = null;
    state.copyPanelUid = null;
    state.batchCreating = {
      rawText: '',
      splitMode: 'smart',
      customDelimiter: '---',
      strategy: 'constant',
      enabled: true,
      position: '0',
      depth: 4,
      order: nextOrder,
      orderIncrement: true,
      probability: 100,
      insertAt: 'bottom',
      folderId: '',
      newFolderName: '',
      autoKeyFromTitle: true,
      extraKeys: '',
      keepTagWrapper: false,
      keepHeadingInContent: true,
      items: [],
    };
    state.forceScrollTop = true;
    renderModalContent(false);
  }

  function parseBatchCreateText(rawText, mode, customDelimiter, keepTagWrapper = false, keepHeadingInContent = true) {
    const normalized = String(rawText || '').replace(/\r\n?/g, '\n').trim();
    if (!normalized) return [];

    const extractXmlTags = (text) => {
      const re = /<([^\s<>\/"'=][^<>\/]*?)>([\s\S]*?)<\/\1>/g;
      const found = [];
      let m;
      while ((m = re.exec(text)) !== null) {
        const tagName = String(m[1] || '').trim();
        const inner = String(m[2] || '').trim();
        const full = String(m[0] || '').trim();
        if (!tagName) continue;
        found.push({
          name: tagName.slice(0, 80),
          content: keepTagWrapper ? full : inner || full,
        });
      }
      return found;
    };

    if (mode === 'xml') {
      return extractXmlTags(normalized);
    }

    const cleanTitle = (line) =>
      String(line || '')
        .trim()
        .replace(/^#{1,6}\s+/, '')
        .replace(/^[=\-*]{2,}\s*/, '')
        .replace(/\s*[=\-*]{2,}$/, '')
        .replace(/^[【\[]([^】\]]+)[】\]]$/, '$1')
        .trim();

    const blockToItem = (block, idx) => {
      const lines = block.replace(/^\n+|\n+$/g, '').split('\n');
      while (lines.length && !lines[0].trim()) lines.shift();
      if (!lines.length) return null;
      const firstLine = lines[0].trim();
      const rest = lines.slice(1).join('\n').trim();
      const title = cleanTitle(firstLine) || `新条目 ${idx + 1}`;
      const fullBlock = lines.join('\n').trim();
      return {
        name: title.slice(0, 80),
        content: keepHeadingInContent ? fullBlock : (rest || firstLine),
      };
    };

    if (mode === 'custom') {
      const sep = String(customDelimiter || '---');
      const parts = sep ? normalized.split(sep) : [normalized];
      return parts.map((p, i) => blockToItem(p, i)).filter(Boolean);
    }

    if (mode === 'blank') {
      const parts = normalized.split(/\n\s*\n+/);
      return parts.map((p, i) => blockToItem(p, i)).filter(Boolean);
    }

    // smart 模式：优先识别成对 <标签>...</标签>，再识别 Markdown 标题 / 【标题】 / [标题] / === 标题 === / --- 分隔线
    const xmlItems = extractXmlTags(normalized);
    if (xmlItems.length >= 1) {
      return xmlItems;
    }
    const lines = normalized.split('\n');
    const isHeadingLine = (line) => {
      const t = line.trim();
      if (!t) return false;
      if (/^#{1,6}\s+\S+/.test(t)) return true;
      if (/^【[^】]{1,40}】\s*$/.test(t)) return true;
      if (/^\[[^\]]{1,40}\]\s*$/.test(t)) return true;
      if (/^={2,}\s*[^=]{1,40}\s*={2,}$/.test(t)) return true;
      return false;
    };
    const isSeparatorLine = (line) => /^([-*=~_])\1{2,}\s*$/.test(line.trim());

    const hasHeading = lines.some(isHeadingLine);
    const hasSep = lines.some(isSeparatorLine);

    if (hasHeading) {
      const items = [];
      let curTitle = '';
      let curRawHeading = '';
      let curLines = [];
      const flush = () => {
        const body = curLines.join('\n').trim();
        if (curTitle || body) {
          const fullContent = curRawHeading
            ? (body ? `${curRawHeading}\n${body}` : curRawHeading)
            : body;
          items.push({
            name: (curTitle || cleanTitle(curLines[0] || '') || `新条目 ${items.length + 1}`).slice(0, 80),
            content: keepHeadingInContent ? (fullContent || curTitle) : (body || curRawHeading || curTitle),
          });
        }
        curTitle = '';
        curRawHeading = '';
        curLines = [];
      };
      for (const line of lines) {
        if (isSeparatorLine(line)) {
          flush();
          continue;
        }
        if (isHeadingLine(line)) {
          flush();
          curTitle = cleanTitle(line);
          curRawHeading = line.trim();
        } else {
          curLines.push(line);
        }
      }
      flush();
      return items;
    }

    if (hasSep) {
      const blocks = [];
      let buf = [];
      for (const line of lines) {
        if (isSeparatorLine(line)) {
          if (buf.join('\n').trim()) blocks.push(buf.join('\n'));
          buf = [];
        } else {
          buf.push(line);
        }
      }
      if (buf.join('\n').trim()) blocks.push(buf.join('\n'));
      return blocks.map((b, i) => blockToItem(b, i)).filter(Boolean);
    }

    // 没有任何标题或分隔线时，兜底按空行分段
    const parts = normalized.split(/\n\s*\n+/);
    return parts.map((p, i) => blockToItem(p, i)).filter(Boolean);
  }

  function previewBatchCreate() {
    const bc = state.batchCreating;
    if (!bc) return;
    const parsed = parseBatchCreateText(bc.rawText, bc.splitMode, bc.customDelimiter, bc.keepTagWrapper, bc.keepHeadingInContent !== false);
    if (parsed.length === 0) {
      notify('请先粘贴要分条的文本内容', 'warning');
      return;
    }
    bc.items = parsed;
    notify(`已自动切出 ${parsed.length} 条，可预览微调后一键写入`, 'info');
    renderModalContent(true);
  }

  async function submitBatchCreate() {
    const bookName = state.currentBook;
    const bc = state.batchCreating;
    if (!bookName || !bc) return;
    let items = Array.isArray(bc.items) && bc.items.length > 0
      ? bc.items
      : parseBatchCreateText(bc.rawText, bc.splitMode, bc.customDelimiter, bc.keepTagWrapper, bc.keepHeadingInContent !== false);
    items = items.filter((it) => (it.name || '').trim() || (it.content || '').trim());
    if (items.length === 0) {
      notify('没有可创建的条目，请先粘贴文本并预览分条', 'warning');
      return;
    }

    const baseOrder = Number.isFinite(parseInt(bc.order, 10)) ? parseInt(bc.order, 10) : 100;
    const depthNum = Number.isFinite(parseInt(bc.depth, 10)) ? parseInt(bc.depth, 10) : 4;
    const probNum = Number.isFinite(parseInt(bc.probability, 10))
      ? Math.max(0, Math.min(100, parseInt(bc.probability, 10)))
      : 100;
    const extraKeysList = (bc.extraKeys || '')
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const targetFolderObj =
      bc.folderId && bc.folderId !== '__new__'
        ? (getBookData(bookName).folders || []).find((f) => f.id === bc.folderId)
        : null;
    const forceExclusiveOff = Boolean(targetFolderObj && targetFolderObj.exclusive);

    const createdUids = [];
    try {
      await flushEntryPatches();
      await WB.updateEntries(bookName, (list) => {
        const copy = Array.isArray(list) ? list.map((item) => ({ ...item })) : [];
        const newEntries = [];
        items.forEach((it, idx) => {
          const newUid = getFreeUid(copy.concat(newEntries));
          createdUids.push(newUid);
          const cleanName = (it.name || '').trim() || `新条目 ${newUid}`;
          const keys = [];
          if (bc.strategy === 'selective') {
            if (bc.autoKeyFromTitle && cleanName) keys.push(cleanName);
            extraKeysList.forEach((k) => {
              if (!keys.includes(k)) keys.push(k);
            });
          } else if (extraKeysList.length > 0) {
            extraKeysList.forEach((k) => keys.push(k));
          }
          const orderNum = bc.orderIncrement ? baseOrder + idx : baseOrder;
          const entry = {
            uid: newUid,
            name: cleanName,
            enabled: forceExclusiveOff ? false : Boolean(bc.enabled),
            strategy: {
              type: bc.strategy || 'constant',
              keys,
              keys_secondary: { logic: 'and_any', keys: [] },
              scan_depth: 'same_as_global',
            },
            position: {
              type: 'before_character_definition',
              role: null,
              depth: depthNum,
              order: orderNum,
            },
            content: it.content || '',
            probability: probNum,
            recursion: {
              prevent_incoming: false,
              prevent_outgoing: false,
              delay_until: null,
            },
            effect: {
              sticky: null,
              cooldown: null,
              delay: null,
            },
          };
          applyPositionSelectValue(entry, bc.position || '0');
          newEntries.push(entry);
        });

        if (bc.insertAt === 'top') {
          copy.unshift(...newEntries);
        } else {
          copy.push(...newEntries);
        }
        syncDisplayIndices(copy);
        return copy;
      });

      // 归入已有文件夹或顺手新建文件夹
      if (createdUids.length > 0 && bc.folderId) {
        const bookData = getBookData(bookName);
        if (bc.folderId === '__new__') {
          const fname = (bc.newFolderName || '').trim() || `批量导入 (${createdUids.length})`;
          bookData.folders.push({
            id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: fname,
            uids: [...createdUids],
            collapsed: false,
            muted: false,
            exclusive: false,
            savedStates: {},
          });
          saveStore();
        } else {
          const folder = (bookData.folders || []).find((f) => f.id === bc.folderId);
          if (folder) {
            createdUids.forEach((uid) => {
              if (!folder.uids.includes(uid)) folder.uids.push(uid);
            });
            saveStore();
          }
        }
      }

      state.batchCreating = null;
      state.entries = await WB.getEntries(bookName);
      notify(`已批量新建 ${createdUids.length} 条世界书条目`, 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`批量新建失败：${err.message}`, 'error');
    }
  }

  // 打开新建条目面板
  function startNewEntry() {
    const orders = state.entries.map(getEntryOrder);
    const nextOrder = orders.length > 0 ? Math.max(...orders) + 1 : 100;
    state.copyPanelUid = null;
    state.creatingEntry = {
      name: '',
      strategy: 'constant',
      position: '0',
      depth: 4,
      order: nextOrder,
      keys: '',
      content: '',
      insertAt: 'bottom',
      folderId: '',
    };
    state.forceScrollTop = true;
    renderModalContent(false);
  }

  // 应用新建条目小模板
  function applyNewEntryTemplate(tpl) {
    if (!state.creatingEntry) return;
    if (tpl === 'blank') {
      state.creatingEntry.strategy = 'constant';
      state.creatingEntry.content = '';
    } else if (tpl === 'persona') {
      state.creatingEntry.strategy = 'constant';
      state.creatingEntry.content = '- 姓名：\n- 性格：\n- 外貌：\n- 关系与补充：';
    } else if (tpl === 'green') {
      state.creatingEntry.strategy = 'selective';
      if (!state.creatingEntry.content) {
        state.creatingEntry.content = '- 触发设定：';
      }
    }
    renderModalContent(true);
  }

  // 提交新建条目写入世界书
  async function submitNewEntry() {
    const bookName = state.currentBook;
    const draft = state.creatingEntry;
    if (!bookName || !draft) return;

    const cleanName = (draft.name || '').trim();
    if (!cleanName && !(draft.content || '').trim()) {
      notify('请至少填写条目标题或正文内容', 'warning');
      return;
    }

    const keys = (draft.keys || '')
      .split(/[,，、]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const targetFolderObj = draft.folderId
      ? (getBookData(bookName).folders || []).find((f) => f.id === draft.folderId)
      : null;
    const forceExclusiveOff = Boolean(targetFolderObj && targetFolderObj.exclusive);

    let createdUid = null;
    try {
      await flushEntryPatches();
      await WB.updateEntries(bookName, (list) => {
        const copy = Array.isArray(list) ? list.map((item) => ({ ...item })) : [];
        const newUid = getFreeUid(copy);
        createdUid = newUid;
        const orderNum = Number.isFinite(parseInt(draft.order, 10)) ? parseInt(draft.order, 10) : 100;
        const depthNum = Number.isFinite(parseInt(draft.depth, 10)) ? parseInt(draft.depth, 10) : 4;
        const newEntry = {
          uid: newUid,
          name: cleanName || `新条目 ${newUid}`,
          enabled: forceExclusiveOff ? false : true,
          strategy: {
            type: draft.strategy || 'constant',
            keys,
            keys_secondary: { logic: 'and_any', keys: [] },
            scan_depth: 'same_as_global',
          },
          position: {
            type: 'before_character_definition',
            role: null,
            depth: depthNum,
            order: orderNum,
          },
          content: draft.content || '',
          probability: 100,
          recursion: {
            prevent_incoming: false,
            prevent_outgoing: false,
            delay_until: null,
          },
          effect: {
            sticky: null,
            cooldown: null,
            delay: null,
          },
        };
        applyPositionSelectValue(newEntry, draft.position || '0');
        if (draft.insertAt === 'top') {
          const existingOrders = copy.map(getEntryOrder);
          if (existingOrders.length > 0 && orderNum >= Math.min(...existingOrders)) {
            setEntryOrder(newEntry, Math.min(...existingOrders) - 1);
          }
          copy.unshift(newEntry);
        } else {
          copy.push(newEntry);
        }
        syncDisplayIndices(copy);
        return copy;
      });
      if (draft.folderId && createdUid != null) {
        const bookData = getBookData(bookName);
        const folder = bookData.folders.find((f) => f.id === draft.folderId);
        if (folder && Array.isArray(folder.uids) && !folder.uids.includes(createdUid)) {
          folder.uids.push(createdUid);
          saveStore();
        }
      }
      const shownName = cleanName || '新条目';
      state.creatingEntry = null;
      notify(`已新建条目「${shownName}」`, 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`新建条目失败：${err.message}`, 'error');
    }
  }

  // 删除单条世界书条目（带二次确认）
  async function deleteSingleEntry(entryUid) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const target = state.entries.find((e) => e.uid === entryUid);
    if (!target) return;
    const label = target.name || `UID ${target.uid}`;
    if (!WIN.confirm(`确定要永久删除条目「${label}」吗？删除后无法恢复。`)) return;

    try {
      const snapshotEntry = structuredClone(target);
      await WB.updateEntries(bookName, (list) => {
        const next = list.filter((e) => e.uid !== entryUid);
        syncDisplayIndices(next);
        return next;
      });
      state.recycleBin.unshift({
        id: `rb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        bookName,
        entry: snapshotEntry,
        deletedAt: Date.now(),
      });
      if (state.recycleBin.length > 5) state.recycleBin.length = 5;
      const bookData = getBookData(bookName);
      bookData.lockedUids = bookData.lockedUids.filter((id) => id !== entryUid);
      bookData.presets.forEach((pr) => {
        if (pr.rules && entryUid in pr.rules) delete pr.rules[entryUid];
      });
      bookData.folders.forEach((f) => {
        if (Array.isArray(f.uids)) f.uids = f.uids.filter((id) => id !== entryUid);
        if (f.savedStates && entryUid in f.savedStates) delete f.savedStates[entryUid];
      });
      saveStore();
      state.expandedSettingsUids.delete(entryUid);
      if (state.copyPanelUid === entryUid) state.copyPanelUid = null;
      state.batchSelectedUids.delete(entryUid);
      syncBatchZeroPanels();
      notify(`已删除条目「${label}」`, 'info');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`删除失败：${err.message}`, 'error');
    }
  }

  // 批量操作：开/关/切灯态
  async function batchModifyEntries(mode) {
    const bookName = state.currentBook;
    const uids = new Set(state.batchSelectedUids);
    if (!bookName || uids.size === 0) {
      notify('请先勾选至少一条世界书', 'warning');
      return;
    }
    try {
      await flushEntryPatches();
      let finalList = [];
      let exclusiveDisabled = 0;
      await WB.updateEntries(bookName, (list) => {
        let nextList = (Array.isArray(list) ? list : []).map((e) => {
          if (!uids.has(e.uid)) return e;
          if (mode === 'on') return { ...e, enabled: true };
          if (mode === 'off') return { ...e, enabled: false };
          if (mode === 'constant' || mode === 'selective') {
            return { ...e, strategy: { ...(e.strategy || {}), type: mode } };
          }
          return e;
        });
        if (mode === 'on') {
          const ex = enforceExclusiveFolders(bookName, nextList, Array.from(uids));
          nextList = ex.entries;
          exclusiveDisabled = ex.changed;
        }
        finalList = nextList;
        return nextList;
      });
      if ((mode === 'on' || mode === 'off') && syncFolderMutedStatesForBook(bookName, finalList)) {
        saveStore();
      }
      const msgMap = {
        on: `已批量开启 ${uids.size} 条${exclusiveDisabled > 0 ? `（单选互斥自动关闭 ${exclusiveDisabled} 条）` : ''}`,
        off: `已批量关闭 ${uids.size} 条`,
        constant: `已将 ${uids.size} 条切换为蓝灯`,
        selective: `已将 ${uids.size} 条切换为绿灯`,
      };
      notify(msgMap[mode] || '批量操作完成', 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`批量操作失败：${err.message}`, 'error');
    }
  }

  // 批量删除条目（带二次确认）
  async function batchDeleteEntries() {
    const bookName = state.currentBook;
    const uids = new Set(state.batchSelectedUids);
    if (!bookName || uids.size === 0) {
      notify('请先勾选至少一条世界书', 'warning');
      return;
    }
    if (!WIN.confirm(`确定要永久删除已选中的 ${uids.size} 条世界书吗？删除后无法恢复！`)) return;

    try {
      const deletedSnapshots = state.entries.filter((e) => uids.has(e.uid)).map((e) => structuredClone(e));
      await WB.updateEntries(bookName, (list) => {
        const next = list.filter((e) => !uids.has(e.uid));
        syncDisplayIndices(next);
        return next;
      });
      deletedSnapshots.forEach((snap) => {
        state.recycleBin.unshift({
          id: `rb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          bookName,
          entry: snap,
          deletedAt: Date.now(),
        });
      });
      if (state.recycleBin.length > 5) state.recycleBin.length = 5;
      const bookData = getBookData(bookName);
      bookData.lockedUids = bookData.lockedUids.filter((id) => !uids.has(id));
      bookData.presets.forEach((pr) => {
        if (pr.rules) {
          uids.forEach((id) => delete pr.rules[id]);
        }
      });
      bookData.folders.forEach((f) => {
        if (Array.isArray(f.uids)) f.uids = f.uids.filter((id) => !uids.has(id));
        if (f.savedStates) {
          uids.forEach((id) => delete f.savedStates[id]);
        }
      });
      saveStore();
      state.batchSelectedUids.clear();
      syncBatchZeroPanels();
      notify(`已批量删除 ${uids.size} 条世界书`, 'info');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`批量删除失败：${err.message}`, 'error');
    }
  }

  // 批量复制到选中的其他世界书
  async function batchCopyEntriesToBooks() {
    const uids = new Set(state.batchSelectedUids);
    const selectedEntries = state.entries.filter((e) => uids.has(e.uid));
    const targets = Array.from(state.batchCopyTargets);
    if (selectedEntries.length === 0 || targets.length === 0) {
      notify('请先勾选条目与目标世界书', 'warning');
      return;
    }

    const useSmartFolder = state.copySmartFolder !== false;
    const folderMap = state.batchCopyTargetFolderMap || {};
    const srcFolderMap = new Map();
    if (useSmartFolder) {
      for (const entry of selectedEntries) {
        srcFolderMap.set(entry.uid, findSourceFolderName(state.currentBook, entry.uid));
      }
    }

    await flushEntryPatches();
    let okCount = 0;
    let placedCount = 0;
    for (const targetBook of targets) {
      try {
        const folderChoice = folderMap[targetBook] || '__smart__';
        const manualFolder = findManualTargetFolder(targetBook, folderChoice);
        let existingBefore = [];
        const createdPairs = [];
        await WB.updateEntries(targetBook, (list) => {
          const copy = Array.isArray(list) ? list.map((item) => ({ ...item })) : [];
          existingBefore = copy.slice();
          for (const entry of selectedEntries) {
            const newUid = getFreeUid(copy);
            const cloned = cloneEntryWithUid(entry, newUid, targetBook === state.currentBook ? ' (副本)' : '');
            if (manualFolder) {
              if (manualFolder.exclusive) {
                cloned.enabled = false;
              }
            } else if (folderChoice === '__smart__' && useSmartFolder) {
              const sFolder = srcFolderMap.get(entry.uid) || '';
              const match = resolveSmartFolderTarget(entry, sFolder, targetBook, existingBefore, newUid);
              if (match && match.folder && match.folder.exclusive) {
                cloned.enabled = false;
              }
            }
            copy.push(cloned);
            createdPairs.push({ srcEntry: entry, createdUid: newUid });
          }
          syncDisplayIndices(copy);
          return copy;
        });
        okCount++;
        if (manualFolder) {
          for (const pair of createdPairs) {
            if (assignCopiedEntryToManualFolder(manualFolder, pair.createdUid)) placedCount++;
          }
        } else if (folderChoice === '__smart__' && useSmartFolder) {
          for (const pair of createdPairs) {
            const sFolder = srcFolderMap.get(pair.srcEntry.uid) || '';
            const placedFolder = assignCopiedEntryToSmartFolder(pair.srcEntry, sFolder, targetBook, pair.createdUid, existingBefore);
            if (placedFolder) placedCount++;
          }
        }
      } catch (err) {
        console.error(`[NNWB] 批量复制到 ${targetBook} 失败:`, err);
      }
    }
    if (placedCount > 0) saveStore();

    state.batchCopyOpen = false;
    state.batchCopyTargets.clear();
    state.batchCopyTargetFolderMap = {};
    state.batchCopySearch = '';
    notify(
      `已将 ${selectedEntries.length} 条复制到 ${okCount} 本世界书${placedCount > 0 ? `（已归入目标文件夹 ${placedCount} 条）` : ''}`,
      'success'
    );
    await refreshCurrentBook(true);
  }

  // ===== 文件夹分组（记状态总开关 + 可选单选互斥） =====
  function startNewFolder() {
    const bookData = getBookData(state.currentBook);
    state.creatingEntry = null;
    state.batchCreating = null;
    state.batchSelectMode = false;
    state.copyPanelUid = null;
    state.folderEntrySearch = '';
    state.editingFolder = {
      id: 'f_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: `分组 ${bookData.folders.length + 1}`,
      exclusive: false,
      uids: new Set(),
      isNew: true,
    };
    renderModalContent(false);
  }

  function startEditFolder(folderId) {
    const bookData = getBookData(state.currentBook);
    const f = bookData.folders.find((item) => item.id === folderId);
    if (!f) return;
    state.creatingEntry = null;
    state.batchCreating = null;
    state.batchSelectMode = false;
    state.copyPanelUid = null;
    state.folderEntrySearch = '';
    state.editingFolder = {
      id: f.id,
      name: f.name || '',
      exclusive: Boolean(f.exclusive),
      uids: new Set(Array.isArray(f.uids) ? f.uids : []),
      isNew: false,
    };
    renderModalContent(false);
  }

  async function saveEditingFolder() {
    const draft = state.editingFolder;
    const bookName = state.currentBook;
    if (!draft || !bookName) return;
    const cleanName = (draft.name || '').trim() || '未命名文件夹';
    const bookData = getBookData(bookName);
    const uidArr = Array.from(draft.uids);

    // 同一条目只归属一个文件夹，自动从其他旧文件夹移出
    bookData.folders.forEach((f) => {
      if (f.id !== draft.id && Array.isArray(f.uids)) {
        f.uids = f.uids.filter((id) => !draft.uids.has(id));
      }
    });

    if (draft.isNew) {
      bookData.folders.push({
        id: draft.id,
        name: cleanName,
        exclusive: Boolean(draft.exclusive),
        uids: uidArr,
        collapsed: false,
        muted: false,
        savedStates: {},
      });
    } else {
      const idx = bookData.folders.findIndex((f) => f.id === draft.id);
      if (idx >= 0) {
        bookData.folders[idx] = {
          ...bookData.folders[idx],
          name: cleanName,
          exclusive: Boolean(draft.exclusive),
          uids: uidArr,
        };
      }
    }
    saveStore();
    state.editingFolder = null;

    let autoClosed = 0;
    if (Boolean(draft.exclusive) && uidArr.length > 1) {
      try {
        await flushEntryPatches();
        await WB.waitForBookWrites(bookName);
        const prefUid = state.lastToggledOnUid?.[bookName];
        const prefList = Number.isFinite(prefUid) ? [prefUid] : [];
        const curEntries = await WB.getEntries(bookName);
        const check = enforceExclusiveFolders(bookName, curEntries, prefList);
        if (check.changed > 0) {
          let finalList = [];
          await WB.updateEntries(bookName, (list) => {
            const enforced = enforceExclusiveFolders(bookName, list, prefList);
            autoClosed = enforced.changed;
            finalList = enforced.entries;
            return finalList;
          });
          if (syncFolderMutedStatesForBook(bookName, finalList)) saveStore();
          state.entries = finalList;
        }
      } catch (err) {
        console.warn('[NNWB] 单选文件夹即时校验失败:', err);
      }
    }

    notify(
      autoClosed > 0
        ? `文件夹「${cleanName}」已保存（单选互斥已自动关闭多余的 ${autoClosed} 条开启项）`
        : `文件夹「${cleanName}」已保存`,
      'success'
    );
    renderModalContent(false);
  }

  function deleteFolder(folderId) {
    const bookData = getBookData(state.currentBook);
    const f = bookData.folders.find((item) => item.id === folderId);
    if (!f) return;
    if (!WIN.confirm(`确定解散文件夹「${f.name}」吗？（不会删除里面的世界书条目，它们会回到未分组列表）`)) return;
    bookData.folders = bookData.folders.filter((item) => item.id !== folderId);
    saveStore();
    if (state.editingFolder && state.editingFolder.id === folderId) state.editingFolder = null;
    notify(`已解散文件夹「${f.name}」`, 'info');
    renderModalContent(true);
  }

  function moveFolder(folderId, direction) {
    const bookData = getBookData(state.currentBook);
    const idx = bookData.folders.findIndex((f) => f.id === folderId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= bookData.folders.length) return;
    const [item] = bookData.folders.splice(idx, 1);
    bookData.folders.splice(targetIdx, 0, item);
    saveStore();
    renderModalContent(true);
  }

  function toggleFolderCollapse(folderId) {
    const bookData = getBookData(state.currentBook);
    const f = bookData.folders.find((item) => item.id === folderId);
    if (!f) return;
    f.collapsed = !f.collapsed;
    saveStore();
    renderModalContent(true);
  }

  // 文件夹总开关：关闭时记住组内原有开关，再开启时精准恢复
  async function toggleFolderMaster(folderId) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const bookData = getBookData(bookName);
    const f = bookData.folders.find((item) => item.id === folderId);
    if (!f) return;
    const uidSet = new Set(Array.isArray(f.uids) ? f.uids : []);
    if (uidSet.size === 0) {
      notify('该文件夹里还没有条目', 'warning');
      return;
    }

    const memberEntries = state.entries.filter((e) => uidSet.has(e.uid));
    if (memberEntries.length === 0) return;

    if (!f.muted) {
      // 关闭整组：先记录当前每一条的真实开关状态
      const snap = {};
      memberEntries.forEach((e) => {
        snap[e.uid] = Boolean(e.enabled);
      });
      f.savedStates = snap;
      f.muted = true;
      saveStore();

      memberEntries.forEach((e) => {
        e.enabled = false;
      });
      renderModalContent(true);

      try {
        await WB.updateEntries(bookName, (list) =>
          list.map((e) => (uidSet.has(e.uid) ? { ...e, enabled: false } : e))
        );
        notify(`已关闭「${f.name}」（已记住原开关状态）`, 'info');
      } catch (err) {
        notify(`操作失败：${err.message}`, 'error');
        await refreshCurrentBook(true);
      }
    } else {
      // 重新打开：严格按关闭前记住的开关状态恢复（关闭前若为 0 个开启，恢复后仍保持 0 个开启，不擅自打开任何条目）
      const saved = f.savedStates || {};
      const nextStateMap = {};
      let keptFirst = false;
      memberEntries.forEach((e) => {
        let on = Boolean(saved[e.uid]);
        if (f.exclusive && on) {
          if (keptFirst) on = false;
          else keptFirst = true;
        }
        nextStateMap[e.uid] = on;
      });

      f.muted = false;
      f.savedStates = {};
      saveStore();

      memberEntries.forEach((e) => {
        e.enabled = nextStateMap[e.uid];
      });
      renderModalContent(true);

      try {
        await WB.updateEntries(bookName, (list) =>
          list.map((e) => (uidSet.has(e.uid) ? { ...e, enabled: Boolean(nextStateMap[e.uid]) } : e))
        );
        notify(`已恢复「${f.name}」的开关状态`, 'success');
      } catch (err) {
        notify(`操作失败：${err.message}`, 'error');
        await refreshCurrentBook(true);
      }
    }
  }

  // ===== 跨世界书扫描范围、参考书双向对比与跨书批量替换 =====
  function getActiveScanPool() {
    const cfg = state.store.scanConfig || { mode: 'whitelist', whitelist: [], blacklist: [] };
    const allSet = new Set(state.allNames);
    if (cfg.mode === 'whitelist') {
      return (cfg.whitelist || []).filter((n) => allSet.has(n));
    }
    if (cfg.mode === 'blacklist') {
      const bl = new Set(cfg.blacklist || []);
      return state.allNames.filter((n) => !bl.has(n));
    }
    return state.allNames.slice();
  }

  function initCrossViewDefaults() {
    refreshBooksLite();
    const pool = getActiveScanPool();
    if (!state.crossRefBook || !state.allNames.includes(state.crossRefBook)) {
      state.crossRefBook = pool[0] || state.allNames[0] || '';
    }
    if (state.crossCompareTargets.size === 0 && pool.length > 1) {
      pool.forEach((b) => {
        if (b !== state.crossRefBook) state.crossCompareTargets.add(b);
      });
    }
  }

  function normalizeTextForCompare(text) {
    return String(text || '').replace(/\r\n/g, '\n').trim();
  }

  // 轻量二元组 Dice 相似度（适合中英文世界书正文）
  function computeTextSimilarity(a, b) {
    const s1 = normalizeTextForCompare(a).replace(/\s+/g, '');
    const s2 = normalizeTextForCompare(b).replace(/\s+/g, '');
    if (!s1 && !s2) return 1;
    if (!s1 || !s2) return 0;
    if (s1 === s2) return 1;
    if (s1.length < 2 || s2.length < 2) return s1 === s2 ? 1 : 0;
    const map = new Map();
    for (let i = 0; i < s1.length - 1; i++) {
      const bg = s1.slice(i, i + 2);
      map.set(bg, (map.get(bg) || 0) + 1);
    }
    let hits = 0;
    for (let i = 0; i < s2.length - 1; i++) {
      const bg = s2.slice(i, i + 2);
      const cnt = map.get(bg) || 0;
      if (cnt > 0) {
        map.set(bg, cnt - 1);
        hits++;
      }
    }
    return (2 * hits) / (s1.length - 1 + (s2.length - 1));
  }

  async function runCrossCompare() {
    const refBook = state.crossRefBook;
    const targets = Array.from(state.crossCompareTargets).filter((b) => b !== refBook && state.allNames.includes(b));
    if (!refBook) {
      notify('请先选择一本参考世界书', 'warning');
      return;
    }
    if (targets.length === 0) {
      notify('请至少勾选一本要对比的世界书', 'warning');
      return;
    }

    state.crossCompareLoading = true;
    state.crossCompareProgress = `正在读取参考书「${refBook}」...`;
    renderModalContent(false);

    try {
      const refEntries = await WB.getEntries(refBook);
      const diffs = [];
      const missingInTargets = [];
      const extraInTargets = [];
      const sameItems = [];

      for (let i = 0; i < targets.length; i++) {
        const tBook = targets[i];
        state.crossCompareProgress = `正在对比 (${i + 1}/${targets.length})：${tBook}`;
        renderModalContent(true);
        const tEntries = await WB.getEntries(tBook);

        const matchedTargetUids = new Set();
        const refMatchedUids = new Set();

        // 1. 先按同名匹配
        for (const rE of refEntries) {
          const rName = (rE.name || '').trim();
          const rContent = normalizeTextForCompare(rE.content);
          let matchedT = null;

          if (rName) {
            matchedT = tEntries.find((tE) => !matchedTargetUids.has(tE.uid) && (tE.name || '').trim() === rName);
          }

          // 2. 若无同名，再按正文完全一致或高相似度(>=0.60)匹配
          let sim = 0;
          let matchReason = '同名不同内容';
          if (matchedT) {
            const tContent = normalizeTextForCompare(matchedT.content);
            sim = rContent === tContent ? 1 : computeTextSimilarity(rContent, tContent);
          } else if (rContent.length >= 6) {
            let bestScore = 0;
            let bestEntry = null;
            for (const tE of tEntries) {
              if (matchedTargetUids.has(tE.uid)) continue;
              const score = computeTextSimilarity(rContent, tE.content);
              if (score > bestScore) {
                bestScore = score;
                bestEntry = tE;
              }
            }
            if (bestEntry && bestScore >= 0.6) {
              matchedT = bestEntry;
              sim = bestScore;
              matchReason = `内容相似 ${Math.round(sim * 100)}%`;
            }
          }

          if (matchedT) {
            matchedTargetUids.add(matchedT.uid);
            refMatchedUids.add(rE.uid);
            const tContent = normalizeTextForCompare(matchedT.content);
            if (rContent === tContent) {
              sameItems.push({
                refBook,
                targetBook: tBook,
                refEntry: rE,
                targetEntry: matchedT,
              });
            } else {
              diffs.push({
                key: `${refBook}::${rE.uid}::${tBook}::${matchedT.uid}`,
                refBook,
                targetBook: tBook,
                refEntry: rE,
                targetEntry: matchedT,
                reason: matchReason,
                sim,
              });
            }
          }
        }

        // 3. 对比书缺少的条目（参考书有、对比书没有）
        for (const rE of refEntries) {
          if (!refMatchedUids.has(rE.uid)) {
            missingInTargets.push({ refBook, targetBook: tBook, entry: rE });
          }
        }

        // 4. 对比书多出来的条目（对比书有、参考书没有）
        for (const tE of tEntries) {
          if (!matchedTargetUids.has(tE.uid)) {
            extraInTargets.push({ refBook, targetBook: tBook, entry: tE });
          }
        }
      }

      state.crossCompareResult = {
        refBook,
        targets,
        diffs,
        missingInTargets,
        extraInTargets,
        sameItems,
      };
      notify(`对比完成：不同 ${diffs.length} 处，缺失 ${missingInTargets.length} 条，多出 ${extraInTargets.length} 条`, 'success');
    } catch (err) {
      notify(`对比失败：${err.message}`, 'error');
    } finally {
      state.crossCompareLoading = false;
      state.crossCompareProgress = '';
      renderModalContent(false);
    }
  }

  // 双向覆盖同步（dir: 'ref-to-target' | 'target-to-ref'）
  async function syncComparedDiff(diffKey, dir) {
    const res = state.crossCompareResult;
    if (!res) return;
    const item = res.diffs.find((d) => d.key === diffKey);
    if (!item) return;

    const srcEntry = dir === 'ref-to-target' ? item.refEntry : item.targetEntry;
    const dstBook = dir === 'ref-to-target' ? item.targetBook : item.refBook;
    const dstUid = dir === 'ref-to-target' ? item.targetEntry.uid : item.refEntry.uid;
    const label = dir === 'ref-to-target' ? `参考书 → ${item.targetBook}` : `${item.targetBook} → 参考书`;

    if (!WIN.confirm(`确定执行同步覆盖（${label}）吗？目标条目的正文将被替换。`)) return;

    try {
      await flushEntryPatches();
      await WB.updateEntries(dstBook, (list) =>
        list.map((e) => (e.uid === dstUid ? { ...e, enabled: Boolean(e.enabled), content: srcEntry.content || '' } : e))
      );
      if (dir === 'ref-to-target') item.targetEntry.content = srcEntry.content || '';
      else item.refEntry.content = srcEntry.content || '';
      res.diffs = res.diffs.filter((d) => d.key !== diffKey);
      res.sameItems.push({
        refBook: item.refBook,
        targetBook: item.targetBook,
        refEntry: item.refEntry,
        targetEntry: item.targetEntry,
      });
      notify(`已同步覆盖：${label}`, 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`同步失败：${err.message}`, 'error');
    }
  }

  // 补齐缺少条目（fromBook -> toBook）
  async function copyMissingComparedEntry(listType, idx) {
    const res = state.crossCompareResult;
    if (!res) return;
    const arr = listType === 'missing' ? res.missingInTargets : res.extraInTargets;
    const item = arr[idx];
    if (!item) return;

    const dstBook = listType === 'missing' ? item.targetBook : item.refBook;
    try {
      await WB.updateEntries(dstBook, (list) => {
        const copy = Array.isArray(list) ? list.map((x) => ({ ...x })) : [];
        const newUid = getFreeUid(copy);
        copy.push(cloneEntryWithUid(item.entry, newUid, ''));
        syncDisplayIndices(copy);
        return copy;
      });
      arr.splice(idx, 1);
      notify(`已补齐到「${dstBook}」`, 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`补齐失败：${err.message}`, 'error');
    }
  }

  // 一键补齐全部缺失条目到各对比书
  async function copyAllMissingToTargets() {
    const res = state.crossCompareResult;
    if (!res || res.missingInTargets.length === 0) return;
    if (!WIN.confirm(`确定一键补齐全部 ${res.missingInTargets.length} 条缺失条目到对应世界书吗？`)) return;

    const byBook = new Map();
    res.missingInTargets.forEach((m) => {
      if (!byBook.has(m.targetBook)) byBook.set(m.targetBook, []);
      byBook.get(m.targetBook).push(m.entry);
    });

    let okBooks = 0;
    for (const [dstBook, entriesToAdd] of byBook.entries()) {
      try {
        await WB.updateEntries(dstBook, (list) => {
          const copy = Array.isArray(list) ? list.map((x) => ({ ...x })) : [];
          for (const entry of entriesToAdd) {
            const newUid = getFreeUid(copy);
            copy.push(cloneEntryWithUid(entry, newUid, ''));
          }
          syncDisplayIndices(copy);
          return copy;
        });
        okBooks++;
      } catch (err) {
        console.error(`[NNWB] 补齐 ${dstBook} 失败:`, err);
      }
    }
    res.missingInTargets = [];
    notify(`已一键补齐到 ${okBooks} 本世界书`, 'success');
    renderModalContent(true);
  }

  // 跨书同名条目一键统一开关 / 切蓝绿灯
  async function unifyComparedPairState(bookA, uidA, bookB, uidB, mode) {
    const pairs = [
      [bookA, uidA],
      [bookB, uidB],
    ];
    try {
      for (const [bName, eUid] of pairs) {
        await WB.updateEntries(bName, (list) =>
          list.map((e) => {
            if (e.uid !== eUid) return e;
            if (mode === 'on') return { ...e, enabled: true };
            if (mode === 'off') return { ...e, enabled: false };
            if (mode === 'constant' || mode === 'selective') {
              return { ...e, strategy: { ...(e.strategy || {}), type: mode } };
            }
            return e;
          })
        );
      }
      const msg = { on: '两边已统一开启', off: '两边已统一关闭', constant: '两边已统一蓝灯', selective: '两边已统一绿灯' };
      notify(msg[mode] || '已统一状态', 'success');
    } catch (err) {
      notify(`统一状态失败：${err.message}`, 'error');
    }
  }

  // 跨世界书批量查找预览
  async function runCrossBatchPreview() {
    const findStr = state.crossBatchFind;
    if (!findStr) {
      notify('请先输入查找内容', 'warning');
      return;
    }
    const pool = getActiveScanPool();
    if (pool.length === 0) {
      notify('当前扫描名单为空，请先在「扫描名单」勾选要扫描的世界书', 'warning');
      return;
    }

    const replaceOpts = {
      caseSensitive: state.crossBatchCase,
      skipMacros: state.crossBatchSkipMacros !== false,
      wholeWord: state.crossBatchWholeWord !== false,
    };

    state.crossBatchLoading = true;
    state.crossBatchPreview = null;
    state.crossBatchSelectedBooks.clear();
    renderModalContent(false);

    const matchedBooks = [];
    let totalMatches = 0;

    try {
      for (let i = 0; i < pool.length; i++) {
        const bName = pool[i];
        if (i % 5 === 0 || i === pool.length - 1) {
          state.crossBatchProgress = `正在扫描 (${i + 1}/${pool.length})：${bName}`;
          renderModalContent(true);
        }
        const entries = await WB.getEntries(bName);
        const hitEntries = [];
        let bookHits = 0;
        for (const e of entries) {
          if (state.crossBatchScope === 'on' && !e.enabled) continue;
          if (state.crossBatchScope === 'off' && e.enabled) continue;
          const res = runSafeReplace(e.content || '', findStr, '', replaceOpts);
          if (res.count > 0) {
            bookHits += res.count;
            hitEntries.push({ uid: e.uid, name: e.name || `(UID ${e.uid})`, count: res.count });
          }
        }
        if (hitEntries.length > 0) {
          totalMatches += bookHits;
          matchedBooks.push({ book: bName, totalHits: bookHits, entries: hitEntries });
          state.crossBatchSelectedBooks.add(bName);
        }
      }
      state.crossBatchPreview = { scannedCount: pool.length, totalMatches, books: matchedBooks };
      notify(`扫描完 ${pool.length} 本书，命中 ${matchedBooks.length} 本共 ${totalMatches} 处`, 'success');
    } catch (err) {
      notify(`扫描失败：${err.message}`, 'error');
    } finally {
      state.crossBatchLoading = false;
      state.crossBatchProgress = '';
      renderModalContent(false);
    }
  }

  // 执行跨世界书批量替换
  async function executeCrossBatchReplace() {
    const findStr = state.crossBatchFind;
    const targets = Array.from(state.crossBatchSelectedBooks);
    if (!state.crossBatchPreview || !findStr || targets.length === 0) return;
    if (!WIN.confirm(`确定在已勾选的 ${targets.length} 本世界书中执行批量替换吗？`)) return;

    const replaceOpts = {
      caseSensitive: state.crossBatchCase,
      skipMacros: state.crossBatchSkipMacros !== false,
      wholeWord: state.crossBatchWholeWord !== false,
    };
    const replacement = state.crossBatchReplace;

    state.crossBatchLoading = true;
    let updatedBooks = 0;
    let updatedEntries = 0;

    try {
      await flushEntryPatches();
      for (let i = 0; i < targets.length; i++) {
        const bName = targets[i];
        state.crossBatchProgress = `正在写入 (${i + 1}/${targets.length})：${bName}`;
        renderModalContent(true);
        let bookChanged = 0;
        await WB.updateEntries(bName, (list) =>
          list.map((e) => {
            if (state.crossBatchScope === 'on' && !e.enabled) return e;
            if (state.crossBatchScope === 'off' && e.enabled) return e;
            const content = e.content || '';
            const res = runSafeReplace(content, findStr, replacement, replaceOpts);
            if (res.count === 0) return e;
            bookChanged++;
            return { ...e, enabled: Boolean(e.enabled), content: res.text };
          })
        );
        if (bookChanged > 0) {
          updatedBooks++;
          updatedEntries += bookChanged;
        }
      }
      state.crossBatchPreview = null;
      state.crossBatchSelectedBooks.clear();
      notify(`跨书替换完成：共更新 ${updatedBooks} 本世界书、${updatedEntries} 条条目`, 'success');
    } catch (err) {
      notify(`跨书替换失败：${err.message}`, 'error');
    } finally {
      state.crossBatchLoading = false;
      state.crossBatchProgress = '';
      renderModalContent(false);
    }
  }

  // ===== v3.0: 液态玻璃实时调节、红绿 Diff、合并编辑、同步设置、导出纯文本 =====
  function readSharedJson(key) {
    try {
      const raw = WIN.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeSharedJson(key, data) {
    try {
      WIN.localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  function broadcastSuiteSync(section) {
    try {
      const EvCtor = WIN.CustomEvent || (typeof CustomEvent !== 'undefined' ? CustomEvent : null);
      if (EvCtor && typeof WIN.dispatchEvent === 'function') {
        WIN.dispatchEvent(
          new EvCtor(SHARED_SUITE_EVENT, {
            detail: { source: SUITE_PLUGIN_ID, section, ts: Date.now() },
          })
        );
      }
    } catch {
      // ignore
    }
  }

  function pushAppearanceToShared(broadcast = true) {
    if (!state.store.syncSharedAppearance) return;
    const opDec = +(Math.max(15, Math.min(85, Number(state.store.glassOpacity ?? 38))) / 100).toFixed(2);
    writeSharedJson(SHARED_APPEARANCE_KEY, {
      version: 1,
      source: SUITE_PLUGIN_ID,
      updatedAt: Date.now(),
      theme: state.store.theme,
      glassOpacity: opDec,
      glassBlur: state.store.glassBlur,
      fontSize: state.store.fontSize,
      customCss: state.store.customCss || '',
      customCssSkins: Array.isArray(state.store.customCssSkins) ? state.store.customCssSkins : [],
    });
    if (broadcast) broadcastSuiteSync('appearance');
  }

  function pullAppearanceFromShared(initial = false) {
    if (!state.store.syncSharedAppearance) return false;
    const shared = readSharedJson(SHARED_APPEARANCE_KEY);
    if (!shared || typeof shared !== 'object') {
      if (initial) pushAppearanceToShared(false);
      return false;
    }
    if (shared.theme && ALL_THEMES.includes(shared.theme)) {
      state.store.theme = shared.theme;
    }
    if (Number.isFinite(Number(shared.glassOpacity))) {
      const rawOp = Number(shared.glassOpacity);
      const pct = rawOp <= 1 ? Math.round(rawOp * 100) : Math.round(rawOp);
      state.store.glassOpacity = Math.max(15, Math.min(85, pct));
    }
    if (Number.isFinite(Number(shared.glassBlur))) {
      state.store.glassBlur = Math.max(4, Math.min(36, Number(shared.glassBlur)));
    }
    if (Number.isFinite(Number(shared.fontSize))) {
      state.store.fontSize = Math.max(12, Math.min(18, Number(shared.fontSize)));
    }
    if (typeof shared.customCss === 'string' && (!initial || shared.customCss.trim())) {
      state.store.customCss = shared.customCss;
    }
    if (Array.isArray(shared.customCssSkins)) {
      state.store.customCssSkins = shared.customCssSkins.filter(
        (s) => s && typeof s.name === 'string' && typeof s.css === 'string'
      );
    }
    saveStore();
    return true;
  }

  function readFabSlots() {
    const slots = readSharedJson(SHARED_FAB_SLOTS_KEY) || {};
    const now = Date.now();
    const out = {};
    Object.keys(slots).forEach((pid) => {
      if (slots[pid] && now - Number(slots[pid].updatedAt || 0) < 24 * 3600 * 1000) {
        out[pid] = slots[pid];
      }
    });
    return out;
  }

  function resolveStaggeredFabTop(side, desiredTop, size) {
    const vh = WIN.innerHeight || DOC.documentElement.clientHeight || 700;
    const maxTop = Math.max(40, vh - size - 12);
    const top = Math.min(Math.max(12, desiredTop), maxTop);
    if (!state.store.syncFabAutoStagger) return top;
    const slots = readFabSlots();
    const others = Object.keys(slots)
      .filter((pid) => pid !== SUITE_PLUGIN_ID && slots[pid].side === side)
      .map((pid) => slots[pid]);
    const minGap = Math.max(56, size + 12);
    const hit = (y) => others.some((o) => Math.abs(y - Number(o.top || 0)) < minGap);
    if (!hit(top)) return top;
    for (let s = 1; s <= 12; s++) {
      if (top + s * minGap <= maxTop && !hit(top + s * minGap)) return Math.round(top + s * minGap);
      if (top - s * minGap >= 12 && !hit(top - s * minGap)) return Math.round(top - s * minGap);
    }
    return top;
  }

  function registerFabSlot(side, top, size) {
    const slots = readFabSlots();
    const nextTop = Math.round(top);
    const nextSize = Math.round(size);
    const prev = slots[SUITE_PLUGIN_ID];
    const changed = !prev || prev.side !== side || prev.top !== nextTop || prev.size !== nextSize;
    if (!changed) return;
    slots[SUITE_PLUGIN_ID] = { side, top: nextTop, size: nextSize, updatedAt: Date.now() };
    writeSharedJson(SHARED_FAB_SLOTS_KEY, slots);
    broadcastSuiteSync('fab');
  }

  function unregisterFabSlot() {
    const slots = readFabSlots();
    if (slots[SUITE_PLUGIN_ID]) {
      delete slots[SUITE_PLUGIN_ID];
      writeSharedJson(SHARED_FAB_SLOTS_KEY, slots);
      broadcastSuiteSync('fab');
    }
  }

  // ===== 🛸 宁宁全家桶统一「外星飞船总控舱」（ning_shared_ufo_v1） =====
  const DEFAULT_UFO_CONFIG = {
    enabled: false,
    hideSingleFabs: true,
    showHeaderUfoBtn: true,
    fabStyle: 'ufo',
    clickMode: 'menu',
    quickTarget: 'nnwb',
    side: 'right',
    top: 220,
    size: 46,
    idleOpacity: 38,
    tuckDepth: 50,
    updatedAt: 0,
  };

  function readUfoConfig() {
    const raw = readSharedJson(SHARED_UFO_KEY);
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_UFO_CONFIG };
    return {
      ...DEFAULT_UFO_CONFIG,
      ...raw,
      enabled: Boolean(raw.enabled),
      hideSingleFabs: raw.hideSingleFabs !== false,
      showHeaderUfoBtn: raw.showHeaderUfoBtn !== false,
      fabStyle: raw.fabStyle === 'strip' ? 'strip' : 'ufo',
      clickMode: ['menu', 'mini', 'quick'].includes(raw.clickMode) ? raw.clickMode : 'menu',
      quickTarget: (() => {
        const qt = raw.quickTarget === 'nnpreset'
          ? 'nnpr'
          : raw.quickTarget === 'nnpersona'
          ? 'nnps'
          : raw.quickTarget === 'ningchat'
          ? 'nnch'
          : raw.quickTarget === 'ninguser'
          ? 'nnus'
          : raw.quickTarget === 'ningbox'
          ? 'nnbx'
          : raw.quickTarget;
        return ['nnwb', 'nnpr', 'nnps', 'nnch', 'nnus', 'nnbx'].includes(qt) ? qt : 'nnwb';
      })(),
      side: raw.side === 'left' ? 'left' : 'right',
      top: Number.isFinite(Number(raw.top)) ? Number(raw.top) : 220,
      size: Math.max(34, Math.min(64, Number(raw.size) || 46)),
      idleOpacity: Math.max(15, Math.min(90, Number(raw.idleOpacity) || 38)),
      tuckDepth: Math.max(0, Math.min(80, Number(raw.tuckDepth ?? 50))),
    };
  }

  function writeUfoConfig(patch, broadcast = true) {
    const next = {
      ...readUfoConfig(),
      ...(patch || {}),
      updatedAt: Date.now(),
    };
    writeSharedJson(SHARED_UFO_KEY, next);
    if (broadcast) broadcastSuiteSync('ufo');
    return next;
  }

  function openUfoPluginTarget(targetKey) {
    const fnMap = {
      nnwb: () => {
        if (typeof WIN.__NNWB_OPEN__ === 'function') { WIN.__NNWB_OPEN__(); return true; }
        openModal();
        return true;
      },
      nnpr: () => {
        if (typeof WIN.__NNPR_OPEN__ === 'function') { WIN.__NNPR_OPEN__(); return true; }
        if (WIN.__NNPR_BRIDGE__ && typeof WIN.__NNPR_BRIDGE__.open === 'function') { WIN.__NNPR_BRIDGE__.open(); return true; }
        return false;
      },
      nnps: () => {
        if (typeof WIN.__NNPS_OPEN__ === 'function') { WIN.__NNPS_OPEN__(); return true; }
        if (WIN.__NNPS_BRIDGE__ && typeof WIN.__NNPS_BRIDGE__.open === 'function') { WIN.__NNPS_BRIDGE__.open(); return true; }
        return false;
      },
      nnch: () => {
        if (typeof WIN.__NNCH_OPEN__ === 'function') { WIN.__NNCH_OPEN__(); return true; }
        if (WIN.__NNCH_BRIDGE__ && typeof WIN.__NNCH_BRIDGE__.open === 'function') { WIN.__NNCH_BRIDGE__.open(); return true; }
        return false;
      },
      nnus: () => {
        if (typeof WIN.__NNUS_OPEN__ === 'function') { WIN.__NNUS_OPEN__(); return true; }
        if (WIN.__NNUS_BRIDGE__ && typeof WIN.__NNUS_BRIDGE__.open === 'function') { WIN.__NNUS_BRIDGE__.open(); return true; }
        return false;
      },
      nnbx: () => {
        if (typeof WIN.__NNBX_OPEN__ === 'function') { WIN.__NNBX_OPEN__(); return true; }
        if (WIN.__NNBX_BRIDGE__ && typeof WIN.__NNBX_BRIDGE__.open === 'function') { WIN.__NNBX_BRIDGE__.open(); return true; }
        return false;
      },
    };
    const labelMap = { nnwb: '世界书管理', nnpr: '预设助手', nnps: '人设工坊', nnch: '聊天管家', nnus: '自设管家', nnbx: '摸鱼小窗' };
    const opener = fnMap[targetKey];
    if (!opener || !opener()) {
      notify(`未检测到「${labelMap[targetKey] || targetKey}」，请确认该插件已启用`, 'warning');
      return false;
    }
    closeSharedUfoPanel();
    return true;
  }

  function getSharedUfoMiniCss() {
    return `
      #${SHARED_UFO_MINI_ID} {
        position: fixed;
        z-index: 99997;
        width: min(268px, calc(100vw - 20px));
        border-radius: 16px;
        padding: 10px;
        background: rgba(18, 22, 34, 0.94);
        color: #f4f7ff;
        border: 1px solid rgba(255, 255, 255, 0.22);
        box-shadow: 0 14px 34px rgba(0, 0, 0, 0.44);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-size: 13px;
        box-sizing: border-box;
      }
      #${SHARED_UFO_MINI_ID}[data-theme="light"] {
        background: rgba(255, 255, 255, 0.96);
        color: #111827;
        border-color: rgba(15, 23, 42, 0.16);
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.18);
      }
      #${SHARED_UFO_MINI_ID} .ufo-mini-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      #${SHARED_UFO_MINI_ID} .ufo-mini-btn {
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(255, 255, 255, 0.11);
        color: inherit;
        border-radius: 12px;
        padding: 11px 8px;
        font-size: 13.5px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        min-height: 44px;
        box-sizing: border-box;
      }
      #${SHARED_UFO_MINI_ID}[data-theme="light"] .ufo-mini-btn {
        background: rgba(15, 23, 42, 0.06);
        border-color: rgba(15, 23, 42, 0.12);
      }
      #${SHARED_UFO_MINI_ID} .ufo-mini-btn:active {
        transform: scale(0.97);
      }
      #${SHARED_UFO_MINI_ID} .ufo-mini-btn:disabled {
        opacity: 0.42;
        cursor: not-allowed;
      }
      #${SHARED_UFO_MINI_ID} .ufo-mini-foot {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid rgba(148, 163, 184, 0.22);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      #${SHARED_UFO_MINI_ID} .ufo-mini-link {
        border: 1px solid rgba(148, 163, 184, 0.25);
        background: transparent;
        color: inherit;
        border-radius: 9px;
        padding: 5px 7px;
        font-size: 11.5px;
        cursor: pointer;
        white-space: nowrap;
        flex: 1;
        text-align: center;
      }
      #${SHARED_UFO_MINI_ID}[data-theme="light"] .ufo-mini-link {
        border-color: rgba(15, 23, 42, 0.14);
      }
    `;
  }

  function ensureSharedUfoStyles() {
    const existingStyle = DOC.getElementById(SHARED_UFO_STYLE_ID);
    if (existingStyle) {
      if (typeof existingStyle.textContent === 'string' && !existingStyle.textContent.includes(`#${SHARED_UFO_MINI_ID}`)) {
        existingStyle.textContent += getSharedUfoMiniCss();
      }
      return;
    }
    const style = DOC.createElement('style');
    style.id = SHARED_UFO_STYLE_ID;
    style.textContent = `
      #${SHARED_UFO_FAB_ID} {
        position: fixed;
        z-index: 999990;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.28);
        background: rgba(24, 30, 48, 0.72);
        color: #fff;
        backdrop-filter: blur(14px) saturate(160%);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.34);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        user-select: none;
        touch-action: none;
        transition: opacity 0.28s ease, transform 0.26s ease;
        padding: 0;
        line-height: 1;
      }
      #${SHARED_UFO_FAB_ID}.ufo-snap {
        transition: left 0.22s ease, right 0.22s ease, top 0.22s ease, opacity 0.28s ease, transform 0.26s ease;
      }
      #${SHARED_UFO_FAB_ID}.ufo-idle-left {
        opacity: var(--ufo-idle-op, 0.38);
        transform: translateX(calc(-1 * var(--ufo-tuck, 50%)));
      }
      #${SHARED_UFO_FAB_ID}.ufo-idle-right {
        opacity: var(--ufo-idle-op, 0.38);
        transform: translateX(var(--ufo-tuck, 50%));
      }
      #${SHARED_UFO_FAB_ID}.ufo-style-strip::after {
        content: "";
        position: absolute;
        top: 50%;
        left: 50%;
        width: 36px;
        height: 70px;
        transform: translate(-50%, -50%);
        background: transparent;
      }
      #${SHARED_UFO_FAB_ID}.ufo-style-strip.ufo-idle-left,
      #${SHARED_UFO_FAB_ID}.ufo-style-strip.ufo-idle-right {
        width: 7px !important;
        height: 48px !important;
        font-size: 0 !important;
        opacity: 0.84 !important;
        transform: none !important;
        border: none !important;
        background: linear-gradient(180deg, rgba(129, 140, 248, 0.96), rgba(56, 189, 248, 0.96)) !important;
        box-shadow: 0 0 10px rgba(99, 102, 241, 0.52) !important;
        overflow: visible !important;
      }
      #${SHARED_UFO_FAB_ID}.ufo-style-strip.ufo-idle-left {
        left: 0 !important;
        right: auto !important;
        border-radius: 0 6px 6px 0 !important;
      }
      #${SHARED_UFO_FAB_ID}.ufo-style-strip.ufo-idle-right {
        right: 0 !important;
        left: auto !important;
        border-radius: 6px 0 0 6px !important;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] {
        position: fixed !important;
        inset: 0 !important;
        height: var(--tt-base-viewport-height, 100dvh) !important;
        z-index: 999995 !important;
        background: rgba(8, 12, 22, 0.35);
        display: flex !important;
        align-items: flex-start !important;
        justify-content: center;
        overflow-y: auto;
        padding: max(16px, var(--tt-inset-top, env(safe-area-inset-top, 0px))) 16px max(16px, var(--tt-inset-bottom, env(safe-area-inset-bottom, 0px)));
        box-sizing: border-box;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-card {
        margin: auto 0 !important;
        flex-shrink: 0 !important;
        width: min(336px, 94vw);
        max-height: calc(var(--tt-base-viewport-height, 100dvh) - 32px - var(--tt-inset-top, env(safe-area-inset-top, 0px)) - var(--tt-inset-bottom, env(safe-area-inset-bottom, 0px)));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        border-radius: 18px;
        padding: 14px;
        background: rgba(20, 26, 42, 0.86);
        color: #f1f5f9;
        border: 1px solid rgba(255, 255, 255, 0.22);
        backdrop-filter: blur(22px) saturate(170%);
        -webkit-backdrop-filter: blur(22px) saturate(170%);
        box-shadow: 0 14px 40px rgba(0, 0, 0, 0.45);
        font-size: 13px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"][data-theme="light"] .ufo-card {
        background: rgba(250, 248, 244, 0.94);
        color: #1e293b;
        border-color: rgba(15, 23, 42, 0.14);
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-sec {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-top: 8px;
        border-top: 1px dashed rgba(148, 163, 184, 0.28);
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-row {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-btn {
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: rgba(255, 255, 255, 0.08);
        color: inherit;
        border-radius: 10px;
        padding: 7px 10px;
        font-size: 12.5px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"][data-theme="light"] .ufo-btn {
        background: rgba(15, 23, 42, 0.05);
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-btn.active {
        background: rgba(99, 102, 241, 0.32);
        border-color: rgba(129, 140, 248, 0.72);
        font-weight: 600;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-muted {
        font-size: 11.5px;
        opacity: 0.74;
      }
      #${SHARED_UFO_PANEL_ID}[data-owner="nnwb"] .ufo-range {
        width: 100%;
      }
    ` + getSharedUfoMiniCss();
    DOC.head.appendChild(style);
  }

  let ufoIdleTimer = null;

  function scheduleUfoIdle(fab) {
    clearTimeout(ufoIdleTimer);
    ufoIdleTimer = setTimeout(() => {
      if (!fab || !fab.isConnected) return;
      const cfg = readUfoConfig();
      fab.classList.toggle('ufo-style-strip', cfg.fabStyle === 'strip');
      fab.classList.remove('ufo-idle-left', 'ufo-idle-right');
      fab.classList.add(cfg.side === 'left' ? 'ufo-idle-left' : 'ufo-idle-right');
    }, 2500);
  }

  function applyUfoFabGeometry(fab) {
    if (!fab) return;
    const cfg = readUfoConfig();
    const vh = WIN.innerHeight || DOC.documentElement.clientHeight || 640;
    const sz = cfg.size;
    const top = Math.max(12, Math.min(vh - sz - 12, Math.round(cfg.top)));
    fab.classList.toggle('ufo-style-strip', cfg.fabStyle === 'strip');
    fab.dataset.fabStyle = cfg.fabStyle;
    fab.style.width = `${sz}px`;
    fab.style.height = `${sz}px`;
    fab.style.fontSize = `${Math.round(sz * 0.48)}px`;
    fab.style.top = `${top}px`;
    fab.style.left = cfg.side === 'left' ? '6px' : 'auto';
    fab.style.right = cfg.side === 'right' ? '6px' : 'auto';
    fab.style.setProperty('--ufo-idle-op', (cfg.idleOpacity / 100).toFixed(2));
    fab.style.setProperty('--ufo-tuck', `${cfg.tuckDepth}%`);
  }

  function readSharedScenes() {
    const raw = readSharedJson(SHARED_SCENES_KEY);
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.scenes)) {
      return { version: 1, updatedAt: 0, scenes: [] };
    }
    return {
      version: 1,
      updatedAt: Number(raw.updatedAt || 0),
      scenes: raw.scenes.filter((s) => s && typeof s.id === 'string' && typeof s.name === 'string'),
    };
  }

  function writeSharedScenes(scenes, broadcast = true) {
    const payload = {
      version: 1,
      updatedAt: Date.now(),
      scenes: Array.isArray(scenes) ? scenes : [],
    };
    const ok = writeSharedJson(SHARED_SCENES_KEY, payload);
    if (!ok) return null;
    if (broadcast) broadcastSuiteSync('scenes');
    return payload;
  }

  const SUITE_BUNDLE_KEYS = [
    'nnwb_manager_store_v2',
    'nnpr_manager_store_v1',
    'nnps_studio_store_v1',
    'nnps_bubble_sessions_v1',
    'nnpr_xiantuan_sessions_v1',
    'ning_shared_appearance_v1',
    'ning_shared_banned_v1',
    'ning_shared_ufo_v1',
    'ning_shared_scenes_v1',
    'nnch_manager_store_v1',
    'nnus_manager_store_v1',
    'nnbx_chatbox_store_v1',
    'ning_shared_snippets_v1',
  ];

  const SECRET_KEY_RE = /^(api[_-]?key|apikey|secret|secret[_-]?key|token|access[_-]?token|auth[_-]?token|bearer[_-]?token|openai[_-]?key|claude[_-]?key|gemini[_-]?key)$/i;

  function stripApiKeysDeep(val) {
    if (Array.isArray(val)) return val.map(stripApiKeysDeep);
    if (!val || typeof val !== 'object') return val;
    const out = {};
    for (const k of Object.keys(val)) {
      if (SECRET_KEY_RE.test(k)) {
        out[k] = '';
        continue;
      }
      out[k] = stripApiKeysDeep(val[k]);
    }
    return out;
  }

  function restoreLocalSecretsDeep(localVal, incomingVal) {
    if (!incomingVal || typeof incomingVal !== 'object') return incomingVal;
    if (Array.isArray(incomingVal)) {
      const localArr = Array.isArray(localVal) ? localVal : [];
      return incomingVal.map((item, idx) => {
        if (item && typeof item === 'object' && item.id) {
          const match = localArr.find((x) => x && x.id === item.id);
          return restoreLocalSecretsDeep(match, item);
        }
        return restoreLocalSecretsDeep(localArr[idx], item);
      });
    }
    const localObj = localVal && typeof localVal === 'object' && !Array.isArray(localVal) ? localVal : {};
    const out = {};
    for (const k of Object.keys(incomingVal)) {
      if (SECRET_KEY_RE.test(k)) {
        out[k] = typeof localObj[k] === 'string' && localObj[k] ? localObj[k] : '';
      } else {
        out[k] = restoreLocalSecretsDeep(localObj[k], incomingVal[k]);
      }
    }
    return out;
  }

  function exportSuiteBundle() {
    const data = {};
    for (const k of SUITE_BUNDLE_KEYS) {
      const raw = readSharedJson(k);
      if (raw !== null && raw !== undefined) {
        let cleaned = stripApiKeysDeep(raw);
        if (k === 'nnbx_chatbox_store_v1' && cleaned && typeof cleaned === 'object' && !Array.isArray(cleaned)) {
          cleaned = { ...cleaned };
          delete cleaned.messages;
        }
        data[k] = cleaned;
      }
    }
    const payload = {
      _app: SUITE_BUNDLE_APP,
      _PRIVACY_WARNING: '⚠️ 宁宁全家桶合体配置备份（已强制剔除全部 API Key，但仍含个人世界书分组/快照与对话，切勿外传公开！）',
      exportedAt: Date.now(),
      data,
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    const fileName = `ning-suite-backup-PRIVATE-${new Date().toISOString().slice(0, 10)}.json`;
    try {
      const BlobCtor = WIN.Blob || Blob;
      const URLApi = WIN.URL || URL;
      const blob = new BlobCtor([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URLApi.createObjectURL(blob);
      const a = DOC.createElement('a');
      a.href = url;
      a.download = fileName;
      a.rel = 'noopener';
      a.style.display = 'none';
      DOC.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { a.remove(); URLApi.revokeObjectURL(url); } catch {}
      }, 15000);
      notify(`已导出全家桶合体安全备份（含 ${Object.keys(data).length} 项，已 100% 剔除 API Key）`, 'success');
    } catch (err) {
      notify(`导出失败：${err.message}`, 'warning');
    }
  }

  function importSuiteBundle(parsed) {
    const bundleData = parsed && (parsed.data || parsed.keys);
    if (!parsed || parsed._app !== SUITE_BUNDLE_APP || !bundleData || typeof bundleData !== 'object') {
      throw new Error('不是有效的全家桶合体备份文件');
    }
    const keys = Object.keys(bundleData).filter((k) => SUITE_BUNDLE_KEYS.includes(k));
    if (keys.length === 0) throw new Error('合体备份中未包含可恢复的配置项');
    if (!WIN.confirm(`检测到宁宁全家桶合体备份（含 ${keys.length} 项配置），确定导入覆盖吗？（将自动保留本机已填写的 API Key）`)) {
      return false;
    }
    const hasCustomStyle = keys.some((k) => {
      const v = bundleData[k];
      if (!v || typeof v !== 'object') return false;
      return (
        (typeof v.customCss === 'string' && v.customCss.trim()) ||
        (Array.isArray(v.customCssSkins) && v.customCssSkins.length > 0) ||
        (Array.isArray(v.customCssSlots) && v.customCssSlots.length > 0) ||
        (typeof v.customFontUrl === 'string' && v.customFontUrl.trim())
      );
    });
    const allowCss =
      !hasCustomStyle ||
      WIN.confirm('该合体备份包含自定义 CSS 皮肤或外部字体链接，是否一并应用？（点取消则仅恢复配置，保留本机当前样式）');

    for (const k of keys) {
      const localExisting = readSharedJson(k);
      let incoming = stripApiKeysDeep(bundleData[k]);
      incoming = restoreLocalSecretsDeep(localExisting, incoming);
      if (
        k === 'nnbx_chatbox_store_v1' &&
        incoming &&
        typeof incoming === 'object' &&
        !Array.isArray(incoming) &&
        !Array.isArray(incoming.messages) &&
        localExisting &&
        Array.isArray(localExisting.messages)
      ) {
        incoming.messages = localExisting.messages;
      }
      if (!allowCss && incoming && typeof incoming === 'object') {
        if ('customCss' in incoming) {
          incoming.customCss = localExisting && typeof localExisting.customCss === 'string' ? localExisting.customCss : '';
        }
        if ('customCssSkins' in incoming) {
          incoming.customCssSkins = localExisting && Array.isArray(localExisting.customCssSkins) ? localExisting.customCssSkins : [];
        }
        if ('customCssSlots' in incoming) {
          incoming.customCssSlots = localExisting && Array.isArray(localExisting.customCssSlots) ? localExisting.customCssSlots : [];
        }
        if ('customFontUrl' in incoming) {
          incoming.customFontUrl = localExisting && typeof localExisting.customFontUrl === 'string' ? localExisting.customFontUrl : '';
        }
      }
      writeSharedJson(k, incoming);
    }
    reloadStoreFromLocalStorage();
    pullAppearanceFromShared(false);
    applyCustomFontAndCss();
    mountEntryButtons();
    syncSharedUfo();
    broadcastSuiteSync('all');
    if (DOC.getElementById(ROOT_ID)) {
      applyGlassCustomStyle(DOC.getElementById(ROOT_ID));
      renderModalContent(false);
    }
    notify(`全家桶合体备份已恢复（共 ${keys.length} 项，本地 API Key 已保留）`, 'success');
    return true;
  }

  function triggerSuiteBundleImportPicker() {
    const inp = DOC.createElement('input');
    inp.type = 'file';
    inp.accept = '.json';
    inp.style.display = 'none';
    inp.addEventListener('change', (ev) => {
      const f = ev.target.files?.[0];
      if (!f) { inp.remove(); return; }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          if (parsed && parsed._app === SUITE_BUNDLE_APP) {
            importSuiteBundle(parsed);
          } else {
            applyImportedStore(reader.result);
          }
        } catch (err) {
          notify(`合体备份导入失败：${err.message}`, 'error');
        } finally {
          inp.remove();
        }
      };
      reader.readAsText(f);
    });
    DOC.body.appendChild(inp);
    inp.click();
  }

  async function captureCurrentSceneCard(wrap) {
    const rawName = (wrap.querySelector('#ning-ufo-sc-name')?.value || '').trim();
    const name =
      rawName ||
      `场景 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
    const icon = (wrap.querySelector('#ning-ufo-sc-icon')?.value || '🎬').trim().slice(0, 4) || '🎬';
    const theme = wrap.querySelector('#ning-ufo-sc-theme')?.value || '';

    let wbSnap = null;
    let presetSnap = null;
    const okParts = [];
    const missParts = [];

    try {
      if (WIN.__NNWB_BRIDGE__ && typeof WIN.__NNWB_BRIDGE__.captureChatStateSnapshot === 'function') {
        wbSnap = await WIN.__NNWB_BRIDGE__.captureChatStateSnapshot();
        if (wbSnap) okParts.push('世界书');
        else missParts.push('世界书');
      } else {
        missParts.push('世界书');
      }
    } catch (err) {
      console.warn('[ufo] capture wbSnap failed:', err);
      missParts.push('世界书');
    }

    try {
      if (WIN.__NNPR_BRIDGE__ && typeof WIN.__NNPR_BRIDGE__.captureChatStateSnapshot === 'function') {
        presetSnap = await WIN.__NNPR_BRIDGE__.captureChatStateSnapshot();
        if (presetSnap) okParts.push('预设');
        else missParts.push('预设');
      } else {
        missParts.push('预设');
      }
    } catch (err) {
      console.warn('[ufo] capture presetSnap failed:', err);
      missParts.push('预设');
    }

    if (!wbSnap && !presetSnap && !theme) {
      notify('未检测到可抓取的世界书或预设（请确认插件已加载）', 'warning');
      return;
    }

    const cur = readSharedScenes().scenes;
    cur.push({
      id: 'sc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      icon,
      name,
      wbSceneId: '',
      presetName: presetSnap?.presetName || '',
      subPresetId: '',
      rotationPoolId: '',
      theme,
      wbSnap,
      presetSnap,
    });
    let saved = null;
    try {
      saved = writeSharedScenes(cur, true);
    } catch (err) {
      console.warn('[ufo] writeSharedScenes failed:', err);
      saved = null;
    }
    if (!saved) {
      notify('浏览器本地存储空间不足，无法保存场景卡（可前往聊天管家清理旧快照后重试）', 'error');
      return;
    }

    const tip =
      missParts.length > 0
        ? `已保存「${icon} ${name}」（已抓：${okParts.join('+') || '主题'}；未抓到：${missParts.join('+')}）`
        : `已一步保存「${icon} ${name}」（${okParts.join(' + ')}）`;
    notify(tip, missParts.length > 0 ? 'warning' : 'success');
    renderSharedUfoPanel();
  }

  async function applySharedSceneCard(sc) {
    if (!sc) return;
    const tasks = [];
    if (sc.wbSnap && WIN.__NNWB_BRIDGE__ && typeof WIN.__NNWB_BRIDGE__.applyChatStateSnapshot === 'function') {
      tasks.push(WIN.__NNWB_BRIDGE__.applyChatStateSnapshot(sc.wbSnap));
    } else if (sc.wbSceneId && WIN.__NNWB_BRIDGE__ && typeof WIN.__NNWB_BRIDGE__.applySceneBinding === 'function') {
      tasks.push(WIN.__NNWB_BRIDGE__.applySceneBinding({ wbSceneId: sc.wbSceneId, silentConfirm: true }));
    }
    if (sc.presetSnap && WIN.__NNPR_BRIDGE__ && typeof WIN.__NNPR_BRIDGE__.applyChatStateSnapshot === 'function') {
      tasks.push(WIN.__NNPR_BRIDGE__.applyChatStateSnapshot(sc.presetSnap));
    } else if (
      (sc.presetName || sc.subPresetId || sc.rotationPoolId) &&
      WIN.__NNPR_BRIDGE__ &&
      typeof WIN.__NNPR_BRIDGE__.applySceneBinding === 'function'
    ) {
      tasks.push(
        WIN.__NNPR_BRIDGE__.applySceneBinding({
          presetName: sc.presetName || '',
          subPresetId: sc.subPresetId || '',
          rotationPoolId: sc.rotationPoolId || '',
          silentConfirm: true,
        })
      );
    }
    if (sc.theme && ALL_THEMES.includes(sc.theme)) {
      state.store.theme = sc.theme;
      saveStore();
      const curApp = readSharedJson(SHARED_APPEARANCE_KEY) || {};
      const opDec = +(Math.max(15, Math.min(90, Number(state.store.glassOpacity ?? 38))) / 100).toFixed(2);
      writeSharedJson(SHARED_APPEARANCE_KEY, {
        ...curApp,
        version: 1,
        source: SUITE_PLUGIN_ID,
        updatedAt: Date.now(),
        theme: sc.theme,
        glassOpacity: opDec,
        glassBlur: state.store.glassBlur ?? 20,
      });
      broadcastSuiteSync('appearance');
      const r = DOC.getElementById(ROOT_ID);
      if (r) {
        applyGlassCustomStyle(r);
        renderModalContent(true);
      }
    }
    let anyOk = Boolean(sc.theme && ALL_THEMES.includes(sc.theme));
    let anyFail = false;
    let missingPreset = false;
    if (tasks.length > 0) {
      const results = await Promise.allSettled(tasks);
      for (const r of results) {
        const ok =
          r.status === 'fulfilled' &&
          r.value !== false &&
          !(r.value && typeof r.value === 'object' && r.value.ok === false);
        if (ok) {
          anyOk = true;
        } else {
          anyFail = true;
          if (r.status === 'fulfilled' && r.value && typeof r.value === 'object' && r.value.missingPreset) {
            missingPreset = true;
          }
        }
      }
    }
    if (anyOk && !anyFail) {
      notify(`已切换场景「${sc.icon || '🎬'} ${sc.name}」`, 'success');
      closeSharedUfoPanel();
    } else if (anyOk && anyFail) {
      notify(
        missingPreset
          ? `场景「${sc.icon || '🎬'} ${sc.name}」其余项已切换，但绑定的预设已被删除`
          : `场景「${sc.icon || '🎬'} ${sc.name}」部分项目已切换，另有部分跳过或失败`,
        'warning'
      );
      closeSharedUfoPanel();
    } else {
      notify(
        missingPreset
          ? `场景「${sc.icon || '🎬'} ${sc.name}」绑定的预设已被删除`
          : `场景「${sc.icon || '🎬'} ${sc.name}」未完成切换或已取消`,
        missingPreset ? 'warning' : 'info'
      );
    }
  }

  let ufoSceneManagerOpen = false;
  let ufoSceneDraft = { icon: '🎬', name: '', wb: '', preset: '', subpreset: '', pool: '', theme: '' };
  let ufoExpandedSceneId = '';
  let ufoSliderDragging = false;

  async function overwriteSceneCardWithCurrent(sceneId) {
    const cur = readSharedScenes().scenes;
    const sc = cur.find((x) => x.id === sceneId);
    if (!sc) return;
    if (!WIN.confirm(`确定用当前世界书与预设状态覆盖场景卡「${sc.icon || '🎬'} ${sc.name}」吗？（保留原名称与图标）`)) {
      return;
    }

    let wbSnap = null;
    let presetSnap = null;
    const okParts = [];
    const missParts = [];

    try {
      if (WIN.__NNWB_BRIDGE__ && typeof WIN.__NNWB_BRIDGE__.captureChatStateSnapshot === 'function') {
        wbSnap = await WIN.__NNWB_BRIDGE__.captureChatStateSnapshot();
        if (wbSnap) okParts.push('世界书');
        else missParts.push('世界书');
      } else {
        missParts.push('世界书');
      }
    } catch (err) {
      console.warn('[ufo] overwrite capture wbSnap failed:', err);
      missParts.push('世界书');
    }

    try {
      if (WIN.__NNPR_BRIDGE__ && typeof WIN.__NNPR_BRIDGE__.captureChatStateSnapshot === 'function') {
        presetSnap = await WIN.__NNPR_BRIDGE__.captureChatStateSnapshot();
        if (presetSnap) okParts.push('预设');
        else missParts.push('预设');
      } else {
        missParts.push('预设');
      }
    } catch (err) {
      console.warn('[ufo] overwrite capture presetSnap failed:', err);
      missParts.push('预设');
    }

    if (!wbSnap && !presetSnap) {
      notify('未检测到可抓取的世界书或预设（请确认插件已加载）', 'warning');
      return;
    }

    sc.wbSnap = wbSnap;
    sc.presetSnap = presetSnap;
    sc.presetName = presetSnap?.presetName || '';
    sc.wbSceneId = '';
    sc.subPresetId = '';
    sc.rotationPoolId = '';
    sc.updatedAt = Date.now();

    let saved = null;
    try {
      saved = writeSharedScenes(cur, true);
    } catch (err) {
      console.warn('[ufo] overwrite writeSharedScenes failed:', err);
      saved = null;
    }
    if (!saved) {
      notify('浏览器本地存储空间不足，无法覆盖保存场景卡（可前往聊天管家清理旧快照后重试）', 'error');
      return;
    }

    const tip =
      missParts.length > 0
        ? `已覆盖「${sc.icon || '🎬'} ${sc.name}」（已抓：${okParts.join('+')}；未抓到：${missParts.join('+')}）`
        : `已用当前状态覆盖「${sc.icon || '🎬'} ${sc.name}」（${okParts.join(' + ')}）`;
    notify(tip, missParts.length > 0 ? 'warning' : 'success');
    renderSharedUfoPanel();
  }

  function renderUfoSceneDetailHtml(sc) {
    if (!sc) return '';
    const blocks = [];
    if (sc.wbSnap || sc.presetSnap) {
      if (sc.presetSnap) {
        const ps = sc.presetSnap;
        const pName = ps.presetName || sc.presetName || '当前预设';
        let pNames = [];
        if (Array.isArray(ps.enabledNames)) {
          pNames = ps.enabledNames;
        } else if (Array.isArray(ps.enabledIdentifiers)) {
          pNames = ps.enabledIdentifiers;
        } else if (ps.toggles && typeof ps.toggles === 'object') {
          pNames = Object.entries(ps.toggles)
            .filter(([, v]) => Boolean(v))
            .map(([k]) => k);
        }
        blocks.push(
          `<details style="font-size:11.5px; margin-top:3px;">
            <summary style="cursor:pointer;">🧩 预设：${escapeHtml(pName)}（开启 ${pNames.length} 条）</summary>
            <div class="ufo-muted" style="padding:3px 0 2px 12px; line-height:1.45; word-break:break-all;">${
              pNames.length > 0
                ? pNames.map((n) => `• ${escapeHtml(String(n))}`).join('<br>')
                : '（无开启条目或仅记录主预设名）'
            }</div>
          </details>`
        );
      }
      if (sc.wbSnap && sc.wbSnap.books && typeof sc.wbSnap.books === 'object') {
        const bookEntries = Object.entries(sc.wbSnap.books);
        blocks.push(
          `<details style="font-size:11.5px; margin-top:3px;">
            <summary style="cursor:pointer;">📚 世界书：${bookEntries.length} 本</summary>
            <div style="padding:3px 0 2px 10px; display:flex; flex-direction:column; gap:3px;">
              ${
                bookEntries.length === 0
                  ? '<span class="ufo-muted">（未记录世界书）</span>'
                  : bookEntries
                      .map(([bName, info]) => {
                        const names = Array.isArray(info?.enabledNames)
                          ? info.enabledNames
                          : Array.isArray(info?.enabledUids)
                          ? info.enabledUids.map((id) => `UID ${id}`)
                          : [];
                        return `<details style="font-size:11px;">
                          <summary style="cursor:pointer;">📖 ${escapeHtml(bName)}（开 ${names.length} 条）</summary>
                          <div class="ufo-muted" style="padding:2px 0 2px 12px; line-height:1.4; word-break:break-all;">${
                            names.length > 0
                              ? names.map((n) => `• ${escapeHtml(String(n))}`).join('<br>')
                              : '（全部关闭）'
                          }</div>
                        </details>`;
                      })
                      .join('')
              }
            </div>
          </details>`
        );
      }
    } else {
      const legacyParts = [];
      if (sc.wbSceneId) {
        if (String(sc.wbSceneId).startsWith('gp:')) {
          const gp = getGlobalPresets().find((g) => g.id === String(sc.wbSceneId).slice(3));
          legacyParts.push(`🌐 全局预设：${gp ? gp.name : sc.wbSceneId}`);
        } else {
          const ss = (state.store.suiteSnapshots?.scenes || []).find((s) => s.id === sc.wbSceneId);
          legacyParts.push(`🌍 世界书套装：${ss ? ss.name : sc.wbSceneId}`);
        }
      }
      if (sc.presetName) legacyParts.push(`🧵 主预设：${sc.presetName}`);
      if (sc.subPresetId) legacyParts.push(`📌 子方案：${sc.subPresetId}`);
      if (sc.rotationPoolId) legacyParts.push(`🎭 轮换池：${sc.rotationPoolId}`);
      if (sc.theme) legacyParts.push(`🎨 主题：${sc.theme}`);
      blocks.push(
        `<div class="ufo-muted" style="font-size:11.5px; line-height:1.45;">${
          legacyParts.length > 0 ? legacyParts.map((x) => escapeHtml(x)).join('<br>') : '（空引用卡）'
        }</div>`
      );
    }
    return `<div style="margin-top:4px; padding:6px 8px; border-radius:8px; border:1px dashed rgba(148,163,184,0.3); background:rgba(0,0,0,0.14);">${blocks.join('')}</div>`;
  }

  function isSharedUfoOwner() {
    const fab = DOC.getElementById(SHARED_UFO_FAB_ID);
    return Boolean(fab && fab.dataset.owner === SUITE_PLUGIN_ID);
  }

  let ufoMiniOutsideHandler = null;

  function closeSharedUfoMiniMenu() {
    if (ufoMiniOutsideHandler) {
      DOC.removeEventListener('mousedown', ufoMiniOutsideHandler, true);
      DOC.removeEventListener('touchstart', ufoMiniOutsideHandler, true);
      ufoMiniOutsideHandler = null;
    }
    const old = DOC.getElementById(SHARED_UFO_MINI_ID);
    if (old) old.remove();
  }

  function renderSharedUfoMiniMenu(fab) {
    if (DOC.getElementById(SHARED_UFO_MINI_ID)) {
      closeSharedUfoMiniMenu();
      return;
    }
    closeSharedUfoPanel();
    ensureSharedUfoStyles();
    const sharedApp = readSharedJson(SHARED_APPEARANCE_KEY) || {};
    const curTheme = ALL_THEMES.includes(sharedApp.theme) ? sharedApp.theme : state.store.theme;
    const hasWb = typeof WIN.__NNWB_OPEN__ === 'function' || true;
    const hasPr = typeof WIN.__NNPR_OPEN__ === 'function' || Boolean(WIN.__NNPR_BRIDGE__?.open);
    const hasPs = typeof WIN.__NNPS_OPEN__ === 'function' || Boolean(WIN.__NNPS_BRIDGE__?.open);
    const hasCh = typeof WIN.__NNCH_OPEN__ === 'function' || Boolean(WIN.__NNCH_BRIDGE__?.open);
    const hasUs = typeof WIN.__NNUS_OPEN__ === 'function' || Boolean(WIN.__NNUS_BRIDGE__?.open);
    const hasBx = typeof WIN.__NNBX_OPEN__ === 'function' || Boolean(WIN.__NNBX_BRIDGE__?.open);

    const menu = DOC.createElement('div');
    menu.id = SHARED_UFO_MINI_ID;
    menu.dataset.theme = curTheme === 'light' ? 'light' : 'dark';
    const items = [
      { id: 'nnwb', label: '📚 世界书', ok: hasWb },
      { id: 'nnpr', label: '🧩 预设', ok: hasPr },
      { id: 'nnps', label: '✨ 人设工坊', ok: hasPs },
      { id: 'nnch', label: '💬 聊天管家', ok: hasCh },
      { id: 'nnus', label: '🪪 自设管家', ok: hasUs },
      { id: 'nnbx', label: '💭 摸鱼小窗', ok: hasBx },
    ];
    menu.innerHTML = `
      <div class="ufo-mini-grid">
        ${items
          .map(
            (p) =>
              `<button type="button" class="ufo-mini-btn" data-mini-open="${p.id}" ${p.ok ? '' : 'disabled title="该插件尚未加载"'}>${p.label}</button>`
          )
          .join('')}
      </div>
      <div class="ufo-mini-foot">
        <button type="button" class="ufo-mini-link" data-mini-act="open-full">🛸 打开完整总控舱</button>
        <button type="button" class="ufo-mini-link" data-mini-act="set-menu">📌 切回默认全面板</button>
      </div>
    `;

    (DOC.documentElement || DOC.body).appendChild(menu);

    const vw = WIN.innerWidth || DOC.documentElement.clientWidth || 360;
    const vh = WIN.innerHeight || DOC.documentElement.clientHeight || 640;
    const mw = menu.offsetWidth || Math.min(268, vw - 20);
    const mh = menu.offsetHeight || 218;
    const fabEl = fab || DOC.getElementById(SHARED_UFO_FAB_ID);
    let left = Math.round((vw - mw) / 2);
    let top = Math.round((vh - mh) / 2);
    if (fabEl && typeof fabEl.getBoundingClientRect === 'function') {
      const rect = fabEl.getBoundingClientRect();
      const onRight = rect.left + rect.width / 2 >= vw / 2;
      left = onRight ? rect.right - mw : rect.left;
      const aboveTop = rect.top - mh - 10;
      const belowTop = rect.bottom + 10;
      top = aboveTop >= 12 ? aboveTop : belowTop;
    }
    left = Math.max(10, Math.min(vw - mw - 10, Math.round(left)));
    top = Math.max(12, Math.min(vh - mh - 12, Math.round(top)));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;

    menu.addEventListener('click', (ev) => {
      const openBtn = ev.target.closest('[data-mini-open]');
      if (openBtn) {
        const targetKey = openBtn.dataset.miniOpen;
        closeSharedUfoMiniMenu();
        openUfoPluginTarget(targetKey);
        return;
      }
      const actBtn = ev.target.closest('[data-mini-act]');
      if (!actBtn) return;
      const act = actBtn.dataset.miniAct;
      if (act === 'open-full') {
        closeSharedUfoMiniMenu();
        renderSharedUfoPanel();
      } else if (act === 'set-menu') {
        writeUfoConfig({ clickMode: 'menu' }, true);
        closeSharedUfoMiniMenu();
        notify('已切回默认完整总控舱', 'success');
        if (DOC.getElementById(ROOT_ID) && state.view === 'settings') renderModalContent(true);
      }
    });

    const onOutside = (ev) => {
      const t = ev && ev.target;
      if (t && (menu.contains?.(t) || t === menu || (fabEl && (fabEl.contains?.(t) || t === fabEl)))) return;
      closeSharedUfoMiniMenu();
    };
    setTimeout(() => {
      if (DOC.getElementById(SHARED_UFO_MINI_ID) !== menu) return;
      ufoMiniOutsideHandler = onOutside;
      DOC.addEventListener('mousedown', ufoMiniOutsideHandler, true);
      DOC.addEventListener('touchstart', ufoMiniOutsideHandler, true);
    }, 0);
  }

  function closeSharedUfoPanel() {
    ufoSceneManagerOpen = false;
    ufoExpandedSceneId = '';
    ufoSceneDraft = { icon: '🎬', name: '', wb: '', preset: '', subpreset: '', pool: '', theme: '' };
    ufoSliderDragging = false;
    const old = DOC.getElementById(SHARED_UFO_PANEL_ID);
    if (old) old.remove();
  }

  function renderSharedUfoPanel() {
    closeSharedUfoMiniMenu();
    ensureSharedUfoStyles();
    const oldPanel = DOC.getElementById(SHARED_UFO_PANEL_ID);
    if (oldPanel) oldPanel.remove();
    const cfg = readUfoConfig();
    const sharedApp = readSharedJson(SHARED_APPEARANCE_KEY) || {};
    const curTheme = ALL_THEMES.includes(sharedApp.theme) ? sharedApp.theme : state.store.theme;
    const hasOp = sharedApp.glassOpacity !== null && sharedApp.glassOpacity !== undefined && sharedApp.glassOpacity !== '';
    const rawOp = hasOp ? Number(sharedApp.glassOpacity) : NaN;
    const curOpPct = Number.isFinite(rawOp) && rawOp > 0
      ? Math.max(15, Math.min(85, rawOp <= 1 ? Math.round(rawOp * 100) : Math.round(rawOp)))
      : Math.max(15, Math.min(85, Number(state.store.glassOpacity ?? 38)));
    const curBlur = Number.isFinite(Number(sharedApp.glassBlur))
      ? Math.max(4, Math.min(36, Number(sharedApp.glassBlur)))
      : Math.max(4, Math.min(36, Number(state.store.glassBlur ?? 20)));

    const hasWb = typeof WIN.__NNWB_OPEN__ === 'function' || true;
    const hasPr = typeof WIN.__NNPR_OPEN__ === 'function' || Boolean(WIN.__NNPR_BRIDGE__?.open);
    const hasPs = typeof WIN.__NNPS_OPEN__ === 'function' || Boolean(WIN.__NNPS_BRIDGE__?.open);
    const hasCh = typeof WIN.__NNCH_OPEN__ === 'function' || Boolean(WIN.__NNCH_BRIDGE__?.open);
    const hasUs = typeof WIN.__NNUS_OPEN__ === 'function' || Boolean(WIN.__NNUS_BRIDGE__?.open);
    const hasBx = typeof WIN.__NNBX_OPEN__ === 'function' || Boolean(WIN.__NNBX_BRIDGE__?.open);

    const wrap = DOC.createElement('div');
    wrap.id = SHARED_UFO_PANEL_ID;
    wrap.dataset.owner = SUITE_PLUGIN_ID;
    wrap.dataset.theme = curTheme;
    wrap.style.cssText = [
      'position:fixed',
      'top:0',
      'left:0',
      'right:0',
      'bottom:0',
      'width:100vw',
      'height:var(--tt-base-viewport-height, 100dvh)',
      'max-height:100vh',
      'z-index:999995',
      'display:flex',
      'align-items:flex-start',
      'justify-content:center',
      'overflow-y:auto',
      '-webkit-overflow-scrolling:touch',
      'padding:max(16px, var(--tt-inset-top, env(safe-area-inset-top, 0px))) 14px max(16px, var(--tt-inset-bottom, env(safe-area-inset-bottom, 0px)))',
      'box-sizing:border-box',
      'background:rgba(8,12,22,0.35)'
    ].join(';') + ';';
    const plugins = [
      { id: 'nnwb', icon: '📚', label: '世界书', ok: hasWb },
      { id: 'nnpr', icon: '🧩', label: '预设', ok: hasPr },
      { id: 'nnps', icon: '✨', label: '人设工坊', ok: hasPs },
      { id: 'nnch', icon: '💬', label: '聊天管家', ok: hasCh },
      { id: 'nnus', icon: '🪪', label: '自设管家', ok: hasUs },
      { id: 'nnbx', icon: '💭', label: '摸鱼小窗', ok: hasBx },
    ];
    const themes = [
      ['light', '☀️ 日间'],
      ['dark', '🌙 夜间'],
      ['glass-dark', '🫧 夜间玻璃'],
      ['glass-ice', '🧊 冰川玻璃'],
      ['glass-ios26', '🍏 iOS26玻璃'],
    ];

    wrap.innerHTML = `
      <div class="ufo-card">
        <div class="ufo-head">
          <strong>🛸 外星飞船总控舱</strong>
          <button type="button" class="ufo-btn" data-ufo="close" style="padding:4px 9px;">✕</button>
        </div>
        <div class="ufo-sec" style="border-top:none; padding-top:0;">
          <div class="ufo-muted">全家桶入口（右侧 📌 设为单击固定直达）</div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
            ${plugins
              .map(
                (p) => `
              <div class="ufo-row" style="gap:4px; min-width:0;">
                <button type="button" class="ufo-btn" data-ufo="open" data-target="${p.id}" style="flex:1; min-width:0; justify-content:flex-start; padding:6px 7px; font-size:12px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${p.label}${
                  p.ok ? '' : '（未安装）'
                }" ${p.ok ? '' : 'disabled'}>${p.icon} ${p.label}</button>
                <button type="button" class="ufo-btn ${cfg.quickTarget === p.id ? 'active' : ''}" data-ufo="pin" data-target="${
                  p.id
                }" style="padding:6px 6px; font-size:11.5px; flex-shrink:0;" title="设为单击固定打开">${
                  cfg.quickTarget === p.id ? '📌' : '📍'
                }</button>
              </div>`
              )
              .join('')}
          </div>
        </div>
        <div class="ufo-sec">
          <div class="ufo-muted">日夜间 & 毛玻璃快捷调节（实时同步全家桶）</div>
          <div class="ufo-pills">
            ${themes
              .map(
                ([val, lbl]) =>
                  `<button type="button" class="ufo-btn ${curTheme === val ? 'active' : ''}" data-ufo="theme" data-val="${val}" style="padding:5px 8px; font-size:12px;">${lbl}</button>`
              )
              .join('')}
          </div>
          ${
            GLASS_THEMES.includes(curTheme)
              ? `<div style="display:flex; flex-direction:column; gap:5px; margin-top:2px;">
                  <div class="ufo-muted">玻璃不透明度：<b id="ning-ufo-op-val">${curOpPct}%</b></div>
                  <input type="range" class="ufo-range" id="ning-ufo-op" min="15" max="85" step="1" value="${curOpPct}" />
                  <div class="ufo-muted">毛玻璃模糊度：<b id="ning-ufo-blur-val">${curBlur}px</b></div>
                  <input type="range" class="ufo-range" id="ning-ufo-blur" min="4" max="36" step="1" value="${curBlur}" />
                </div>`
              : ''
          }
        </div>
        ${(() => {
          const scStore = readSharedScenes();
          const wbOpts = WIN.__NNWB_BRIDGE__?.getSceneOptions?.() || { scenes: [] };
          const prOpts = WIN.__NNPR_BRIDGE__?.getSceneOptions?.() || {};
          const prPresets = Array.isArray(prOpts.presets) ? prOpts.presets : [];
          const prSubPresets = Array.isArray(prOpts.subPresets) ? prOpts.subPresets : [];
          const prPools = Array.isArray(prOpts.rotationPools) ? prOpts.rotationPools : [];
          return `
        <div class="ufo-sec">
          <div class="ufo-row" style="justify-content:space-between;">
            <span class="ufo-muted">🎬 一键场景切换卡（跨插件联动）</span>
            <button type="button" class="ufo-btn" data-ufo="toggle-scene-mgr" style="padding:3px 8px; font-size:11.5px;">${
              ufoSceneManagerOpen ? '收起' : '➕ 管理'
            }</button>
          </div>
          ${
            scStore.scenes.length === 0
              ? `<div class="ufo-muted">暂无场景卡，点右上角「➕ 管理」即可绑定世界书套装与预设</div>`
              : `<div class="ufo-pills">
                  ${scStore.scenes
                    .map(
                      (sc) =>
                        `<button type="button" class="ufo-btn" data-ufo="apply-scene" data-id="${escapeHtml(
                          sc.id
                        )}" style="padding:5px 9px; font-size:12px;">${escapeHtml(sc.icon || '🎬')} ${escapeHtml(sc.name)}</button>`
                    )
                    .join('')}
                </div>`
          }
          ${
            ufoSceneManagerOpen
              ? `<div style="display:flex; flex-direction:column; gap:6px; padding-top:6px; border-top:1px dashed rgba(148,163,184,0.25);">
                  <div class="ufo-row">
                    <input type="text" id="ning-ufo-sc-icon" value="${escapeHtml(ufoSceneDraft.icon || '🎬')}" style="width:46px; padding:5px; border-radius:8px; border:1px solid rgba(148,163,184,0.35); background:rgba(0,0,0,0.18); color:inherit; text-align:center;" />
                    <input type="text" id="ning-ufo-sc-name" value="${escapeHtml(ufoSceneDraft.name || '')}" placeholder="起个名，如：现代甜饼" style="flex:1; padding:5px 8px; border-radius:8px; border:1px solid rgba(148,163,184,0.35); background:rgba(0,0,0,0.18); color:inherit;" />
                  </div>
                  <button type="button" class="ufo-btn active" data-ufo="capture-scene">📸 一键抓取当前状态</button>
                  <div class="ufo-muted" style="font-size:11px; line-height:1.35;">直接打包此刻开着的世界书 + 当前预设开关（不绑聊天，换卡/新开也能一键切）</div>
                  <div class="ufo-muted" style="font-size:11px; margin-top:2px; padding-top:4px; border-top:1px dashed rgba(148,163,184,0.2);">或一键点选旧式引用项（无原生下拉框）：</div>
                  <div>
                    <div class="ufo-muted" style="margin-bottom:4px;">世界书套装 / 全局预设：</div>
                    <div class="ufo-pills">
                      <button type="button" class="ufo-btn ${!ufoSceneDraft.wb ? 'active' : ''}" data-ufo="sc-pick" data-field="wb" data-val="" style="padding:4px 8px; font-size:11.5px;">不切换</button>
                      ${(wbOpts.globalPresets || [])
                        .map((g) => {
                          const v = `gp:${g.id}`;
                          return `<button type="button" class="ufo-btn ${ufoSceneDraft.wb === v ? 'active' : ''}" data-ufo="sc-pick" data-field="wb" data-val="${escapeHtml(v)}" style="padding:4px 8px; font-size:11.5px;">🌐 ${escapeHtml(g.name)}</button>`;
                        })
                        .join('')}
                      ${(wbOpts.scenes || [])
                        .map((s) => `<button type="button" class="ufo-btn ${ufoSceneDraft.wb === s.id ? 'active' : ''}" data-ufo="sc-pick" data-field="wb" data-val="${escapeHtml(s.id)}" style="padding:4px 8px; font-size:11.5px;">🌍 ${escapeHtml(s.name)}</button>`)
                        .join('')}
                    </div>
                  </div>
                  <div>
                    <div class="ufo-muted" style="margin-bottom:4px;">主预设：</div>
                    ${
                      prPresets.length > 0
                        ? `<div class="ufo-pills">
                            <button type="button" class="ufo-btn ${!ufoSceneDraft.preset ? 'active' : ''}" data-ufo="sc-pick" data-field="preset" data-val="" style="padding:4px 8px; font-size:11.5px;">不切换</button>
                            ${prPresets.map((p) => {
                              const pName = typeof p === 'string' ? p : (p.name || p.id || '');
                              return `<button type="button" class="ufo-btn ${ufoSceneDraft.preset === pName ? 'active' : ''}" data-ufo="sc-pick" data-field="preset" data-val="${escapeHtml(pName)}" style="padding:4px 8px; font-size:11.5px;">🧵 ${escapeHtml(pName)}</button>`;
                            }).join('')}
                          </div>`
                        : `<input type="text" id="ning-ufo-sc-preset" value="${escapeHtml(ufoSceneDraft.preset || '')}" placeholder="可选：主预设名（留空不切）" style="width:100%; box-sizing:border-box; padding:5px 8px; border-radius:8px; border:1px solid rgba(148,163,184,0.35); background:rgba(0,0,0,0.18); color:inherit;" />`
                    }
                  </div>
                  ${
                    prSubPresets.length > 0
                      ? `<div>
                          <div class="ufo-muted" style="margin-bottom:4px;">预设子方案：</div>
                          <div class="ufo-pills">
                            <button type="button" class="ufo-btn ${!ufoSceneDraft.subpreset ? 'active' : ''}" data-ufo="sc-pick" data-field="subpreset" data-val="" style="padding:4px 8px; font-size:11.5px;">不切换</button>
                            ${prSubPresets.map((sp) => {
                              const v = sp.id || sp.name;
                              return `<button type="button" class="ufo-btn ${ufoSceneDraft.subpreset === v ? 'active' : ''}" data-ufo="sc-pick" data-field="subpreset" data-val="${escapeHtml(v)}" style="padding:4px 8px; font-size:11.5px;">📌 ${escapeHtml(sp.name || sp.id)}</button>`;
                            }).join('')}
                          </div>
                        </div>`
                      : ''
                  }
                  ${
                    prPools.length > 0
                      ? `<div>
                          <div class="ufo-muted" style="margin-bottom:4px;">小剧场轮换池：</div>
                          <div class="ufo-pills">
                            <button type="button" class="ufo-btn ${!ufoSceneDraft.pool ? 'active' : ''}" data-ufo="sc-pick" data-field="pool" data-val="" style="padding:4px 8px; font-size:11.5px;">不切换</button>
                            ${prPools.map((pl) => {
                              const v = pl.id || pl.name;
                              return `<button type="button" class="ufo-btn ${ufoSceneDraft.pool === v ? 'active' : ''}" data-ufo="sc-pick" data-field="pool" data-val="${escapeHtml(v)}" style="padding:4px 8px; font-size:11.5px;">🎭 ${escapeHtml(pl.name || pl.id)}</button>`;
                            }).join('')}
                          </div>
                        </div>`
                      : ''
                  }
                  <div>
                    <div class="ufo-muted" style="margin-bottom:4px;">场景主题：</div>
                    <div class="ufo-pills">
                      <button type="button" class="ufo-btn ${!ufoSceneDraft.theme ? 'active' : ''}" data-ufo="sc-pick" data-field="theme" data-val="" style="padding:4px 8px; font-size:11.5px;">不切换</button>
                      ${themes
                        .map(([val, lbl]) => `<button type="button" class="ufo-btn ${ufoSceneDraft.theme === val ? 'active' : ''}" data-ufo="sc-pick" data-field="theme" data-val="${val}" style="padding:4px 8px; font-size:11.5px;">${lbl}</button>`)
                        .join('')}
                    </div>
                  </div>
                  <button type="button" class="ufo-btn active" data-ufo="add-scene">💾 保存新场景卡</button>
                  ${
                    scStore.scenes.length > 0
                      ? `<div style="display:flex; flex-direction:column; gap:6px; max-height:220px; overflow-y:auto;">
                          ${scStore.scenes
                            .map(
                              (sc) =>
                                `<div style="display:flex; flex-direction:column;">
                                  <div class="ufo-row" style="justify-content:space-between; font-size:12px; gap:4px;">
                                    <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(sc.icon || '🎬')} ${escapeHtml(sc.name)}${
                                      sc.wbSnap || sc.presetSnap
                                        ? ' <span class="ufo-muted" style="font-size:10.5px; padding:1px 5px; border-radius:6px; border:1px solid rgba(129,140,248,0.45);">📸 快照</span>'
                                        : ''
                                    }</span>
                                    <div style="display:flex; gap:4px; flex-shrink:0;">
                                      <button type="button" class="ufo-btn ${ufoExpandedSceneId === sc.id ? 'active' : ''}" data-ufo="view-scene" data-id="${escapeHtml(
                                        sc.id
                                      )}" style="padding:2px 6px; font-size:11px;" title="查看场景卡内容">👁️ 看内容</button>
                                      <button type="button" class="ufo-btn" data-ufo="overwrite-scene" data-id="${escapeHtml(
                                        sc.id
                                      )}" style="padding:2px 6px; font-size:11px;" title="用当前世界书与预设状态覆盖此卡片">🔄 覆盖</button>
                                      <button type="button" class="ufo-btn" data-ufo="del-scene" data-id="${escapeHtml(
                                        sc.id
                                      )}" style="padding:2px 6px; font-size:11px;">删</button>
                                    </div>
                                  </div>
                                  ${ufoExpandedSceneId === sc.id ? renderUfoSceneDetailHtml(sc) : ''}
                                </div>`
                            )
                            .join('')}
                        </div>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>`;
        })()}
        <div class="ufo-sec">
          <div class="ufo-row" style="justify-content:space-between; gap:6px;">
            <span class="ufo-muted">悬浮球形态：</span>
            <div class="ufo-pills" style="gap:5px;">
              <button type="button" class="ufo-btn ${cfg.fabStyle === 'strip' ? 'active' : ''}" data-ufo="set-fab-style" data-val="strip" style="padding:4px 8px; font-size:11.5px;">▍ 极细边条</button>
              <button type="button" class="ufo-btn ${cfg.fabStyle !== 'strip' ? 'active' : ''}" data-ufo="set-fab-style" data-val="ufo" style="padding:4px 8px; font-size:11.5px;">🛸 半透明飞船</button>
            </div>
          </div>
          <div class="ufo-row" style="justify-content:space-between;">
            <span class="ufo-muted">单击模式：<b>${cfg.clickMode === 'quick' ? '⚡ 固定直达（长按开完整舱）' : cfg.clickMode === 'mini' ? '🧩 极简 6 格快开（长按开完整舱）' : '🛸 完整总控舱'}</b></span>
            <button type="button" class="ufo-btn" data-ufo="toggle-mode" style="padding:5px 9px;">切换</button>
          </div>
          <div class="ufo-row" style="margin-top:2px;">
            <button type="button" class="ufo-btn ${cfg.clickMode === 'mini' ? 'active' : ''}" data-ufo="set-mini" style="flex:1; font-size:12px;">🧩 切极简 6 格模式</button>
          </div>
          <div class="ufo-row" style="margin-top:2px;">
            <button type="button" class="ufo-btn" data-ufo="suite-bundle-export" style="flex:1; font-size:12px;">📦 6件套合体备份</button>
            <button type="button" class="ufo-btn" data-ufo="suite-bundle-import" style="flex:1; font-size:12px;">📥 合体导入</button>
          </div>
        </div>
      </div>
    `;

    wrap.addEventListener('click', (ev) => {
      if (Date.now() < (state.suppressClickUntil || 0)) {
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      if (ev.target === wrap) {
        closeSharedUfoPanel();
        return;
      }
      const btn = ev.target.closest('[data-ufo]');
      if (!btn) return;
      const act = btn.dataset.ufo;
      if (act === 'close') {
        closeSharedUfoPanel();
      } else if (act === 'open') {
        openUfoPluginTarget(btn.dataset.target);
      } else if (act === 'pin') {
        writeUfoConfig({ quickTarget: btn.dataset.target, clickMode: 'quick' }, true);
        notify('已设为飞船单击固定直达（长按 0.45 秒可打开总控菜单）', 'success');
        renderSharedUfoPanel();
        if (DOC.getElementById(ROOT_ID) && state.view === 'settings') renderModalContent(true);
      } else if (act === 'theme') {
        const nextTheme = btn.dataset.val;
        if (ALL_THEMES.includes(nextTheme)) {
          state.store.theme = nextTheme;
          saveStore();
          const curApp = readSharedJson(SHARED_APPEARANCE_KEY) || {};
          const opDec = +(Math.max(15, Math.min(90, Number(state.store.glassOpacity ?? 38))) / 100).toFixed(2);
          writeSharedJson(SHARED_APPEARANCE_KEY, {
            ...curApp,
            version: 1,
            source: SUITE_PLUGIN_ID,
            updatedAt: Date.now(),
            theme: nextTheme,
            glassOpacity: opDec,
            glassBlur: state.store.glassBlur ?? 20,
          });
          broadcastSuiteSync('appearance');
          const r = DOC.getElementById(ROOT_ID);
          if (r) {
            applyGlassCustomStyle(r);
            renderModalContent(true);
          }
          renderSharedUfoPanel();
        }
      } else if (act === 'toggle-mode') {
        const cur = readUfoConfig();
        const nextMode = cur.clickMode === 'menu' ? 'mini' : cur.clickMode === 'mini' ? 'quick' : 'menu';
        writeUfoConfig({ clickMode: nextMode }, true);
        renderSharedUfoPanel();
        if (DOC.getElementById(ROOT_ID) && state.view === 'settings') renderModalContent(true);
      } else if (act === 'set-fab-style') {
        const nextStyle = btn.dataset.val === 'strip' ? 'strip' : 'ufo';
        writeUfoConfig({ fabStyle: nextStyle }, true);
        syncSharedUfo();
        const fabEl = DOC.getElementById(SHARED_UFO_FAB_ID);
        if (fabEl) scheduleUfoIdle(fabEl);
        notify(nextStyle === 'strip' ? '已切为「7px 极细边条」形态（2.5 秒闲置自动深缩贴边）' : '已切为「半透明飞船」形态', 'success');
        renderSharedUfoPanel();
        if (DOC.getElementById(ROOT_ID) && state.view === 'settings') renderModalContent(true);
      } else if (act === 'set-mini') {
        writeUfoConfig({ clickMode: 'mini' }, true);
        closeSharedUfoPanel();
        notify('已切为「极简 6 格快开」（长按飞船 0.45s 开完整总控舱）', 'success');
        if (DOC.getElementById(ROOT_ID) && state.view === 'settings') renderModalContent(true);
        renderSharedUfoMiniMenu(DOC.getElementById(SHARED_UFO_FAB_ID));
      } else if (act === 'toggle-scene-mgr') {
        ufoSceneManagerOpen = !ufoSceneManagerOpen;
        renderSharedUfoPanel();
      } else if (act === 'sc-pick') {
        const f = btn.dataset.field || '';
        if (['wb', 'preset', 'subpreset', 'pool', 'theme'].includes(f)) {
          ufoSceneDraft.icon = (wrap.querySelector('#ning-ufo-sc-icon')?.value || ufoSceneDraft.icon || '🎬');
          ufoSceneDraft.name = (wrap.querySelector('#ning-ufo-sc-name')?.value || '');
          const manualPresetInp = wrap.querySelector('#ning-ufo-sc-preset');
          if (manualPresetInp && f !== 'preset') ufoSceneDraft.preset = manualPresetInp.value || '';
          ufoSceneDraft[f] = btn.dataset.val || '';
          renderSharedUfoPanel();
        }
      } else if (act === 'apply-scene') {
        const sc = readSharedScenes().scenes.find((x) => x.id === btn.dataset.id);
        if (sc) applySharedSceneCard(sc);
      } else if (act === 'capture-scene') {
        if (btn.disabled) return;
        btn.disabled = true;
        Promise.resolve(captureCurrentSceneCard(wrap)).finally(() => {
          btn.disabled = false;
        });
      } else if (act === 'add-scene') {
        const name = (wrap.querySelector('#ning-ufo-sc-name')?.value || '').trim();
        if (!name) {
          notify('请先填写场景卡名称', 'warning');
          return;
        }
        const icon = (wrap.querySelector('#ning-ufo-sc-icon')?.value || '🎬').trim().slice(0, 4) || '🎬';
        const wbSceneId = ufoSceneDraft.wb || '';
        const manualPresetVal = wrap.querySelector('#ning-ufo-sc-preset')?.value;
        const presetName = (manualPresetVal !== undefined ? manualPresetVal : ufoSceneDraft.preset || '').trim();
        const subPresetId = (ufoSceneDraft.subpreset || '').trim();
        const rotationPoolId = (ufoSceneDraft.pool || '').trim();
        const theme = ufoSceneDraft.theme || '';
        const cur = readSharedScenes().scenes;
        cur.push({
          id: 'sc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
          icon,
          name,
          wbSceneId,
          presetName,
          subPresetId,
          rotationPoolId,
          theme,
        });
        writeSharedScenes(cur, true);
        ufoSceneDraft = { icon: '🎬', name: '', wb: '', preset: '', subpreset: '', pool: '', theme: '' };
        notify(`已保存场景卡「${icon} ${name}」`, 'success');
        renderSharedUfoPanel();
      } else if (act === 'view-scene') {
        const sid = btn.dataset.id || '';
        ufoExpandedSceneId = ufoExpandedSceneId === sid ? '' : sid;
        renderSharedUfoPanel();
      } else if (act === 'overwrite-scene') {
        if (btn.disabled) return;
        btn.disabled = true;
        Promise.resolve(overwriteSceneCardWithCurrent(btn.dataset.id)).finally(() => {
          btn.disabled = false;
        });
      } else if (act === 'del-scene') {
        if (ufoExpandedSceneId === btn.dataset.id) ufoExpandedSceneId = '';
        const next = readSharedScenes().scenes.filter((x) => x.id !== btn.dataset.id);
        writeSharedScenes(next, true);
        renderSharedUfoPanel();
      } else if (act === 'suite-bundle-export') {
        exportSuiteBundle();
      } else if (act === 'suite-bundle-import') {
        triggerSuiteBundleImportPicker();
      }
    });

    const opSlider = wrap.querySelector('#ning-ufo-op');
    if (opSlider) {
      opSlider.addEventListener('pointerdown', () => { ufoSliderDragging = true; });
      opSlider.addEventListener('pointerup', () => { ufoSliderDragging = false; });
      opSlider.addEventListener('pointercancel', () => { ufoSliderDragging = false; });
      opSlider.addEventListener('input', (ev) => {
        const pct = Math.max(15, Math.min(85, Number(ev.target.value) || 38));
        const lbl = wrap.querySelector('#ning-ufo-op-val');
        if (lbl) lbl.textContent = `${pct}%`;
        state.store.glassOpacity = pct;
        saveStore();
        const curApp = readSharedJson(SHARED_APPEARANCE_KEY) || {};
        writeSharedJson(SHARED_APPEARANCE_KEY, {
          ...curApp,
          version: 1,
          source: SUITE_PLUGIN_ID,
          updatedAt: Date.now(),
          theme: curApp.theme || state.store.theme,
          glassOpacity: +(pct / 100).toFixed(2),
          glassBlur: Number(curApp.glassBlur ?? state.store.glassBlur ?? 20),
        });
        broadcastSuiteSync('appearance');
        applyGlassCustomStyle(DOC.getElementById(ROOT_ID));
      });
    }
    const blurSlider = wrap.querySelector('#ning-ufo-blur');
    if (blurSlider) {
      blurSlider.addEventListener('pointerdown', () => { ufoSliderDragging = true; });
      blurSlider.addEventListener('pointerup', () => { ufoSliderDragging = false; });
      blurSlider.addEventListener('pointercancel', () => { ufoSliderDragging = false; });
      blurSlider.addEventListener('input', (ev) => {
        const bl = Math.max(4, Math.min(36, Number(ev.target.value) || 20));
        const lbl = wrap.querySelector('#ning-ufo-blur-val');
        if (lbl) lbl.textContent = `${bl}px`;
        state.store.glassBlur = bl;
        saveStore();
        const curApp = readSharedJson(SHARED_APPEARANCE_KEY) || {};
        const opPct = Math.max(15, Math.min(85, Number(state.store.glassOpacity ?? 38)));
        const hasCurOp = curApp.glassOpacity !== null && curApp.glassOpacity !== undefined && curApp.glassOpacity !== '';
        const rawCurOp = hasCurOp ? Number(curApp.glassOpacity) : NaN;
        const safeOpDec = Number.isFinite(rawCurOp) && rawCurOp > 0
          ? +(Math.max(15, Math.min(85, rawCurOp <= 1 ? Math.round(rawCurOp * 100) : Math.round(rawCurOp))) / 100).toFixed(2)
          : +(opPct / 100).toFixed(2);
        writeSharedJson(SHARED_APPEARANCE_KEY, {
          ...curApp,
          version: 1,
          source: SUITE_PLUGIN_ID,
          updatedAt: Date.now(),
          theme: curApp.theme || state.store.theme,
          glassOpacity: safeOpDec,
          glassBlur: bl,
        });
        broadcastSuiteSync('appearance');
        applyGlassCustomStyle(DOC.getElementById(ROOT_ID));
      });
    }

    (DOC.documentElement || DOC.body).appendChild(wrap);
  }

  function bindSharedUfoDrag(fab) {
    let dragging = false;
    let moved = false;
    let longPressed = false;
    let longPressTimer = null;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let lastTouchTime = 0;
    let activeMode = '';

    const getPoint = (e) => {
      if (e && e.touches && e.touches.length > 0) {
        return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
      if (e && e.changedTouches && e.changedTouches.length > 0) {
        return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      }
      return { x: e ? e.clientX : 0, y: e ? e.clientY : 0 };
    };

    const detachWinDragListeners = () => {
      if (activeMode === 'touch') {
        WIN.removeEventListener('touchmove', onDragMove, { passive: false });
        WIN.removeEventListener('touchend', finishUfo);
        WIN.removeEventListener('touchcancel', finishUfo);
      } else if (activeMode === 'mouse') {
        WIN.removeEventListener('mousemove', onDragMove);
        WIN.removeEventListener('mouseup', finishUfo);
      }
      activeMode = '';
    };

    const onDragMove = (e) => {
      if (!dragging) return;
      const pt = getPoint(e);
      const dx = pt.x - startX;
      const dy = pt.y - startY;
      const dragThreshold = readUfoConfig().fabStyle === 'strip' ? 14 : 6;
      if (!moved && Math.hypot(dx, dy) > dragThreshold) {
        moved = true;
        clearTimeout(longPressTimer);
        closeSharedUfoMiniMenu();
      }
      if (!moved) return;
      try { e.preventDefault(); } catch {}
      const vw = WIN.innerWidth || DOC.documentElement.clientWidth || 360;
      const vh = WIN.innerHeight || DOC.documentElement.clientHeight || 640;
      const sz = fab.offsetWidth || 46;
      const nextLeft = Math.max(4, Math.min(vw - sz - 4, startLeft + dx));
      const nextTop = Math.max(12, Math.min(vh - sz - 12, startTop + dy));
      fab.style.transition = 'none';
      fab.style.transform = 'none';
      fab.style.left = `${nextLeft}px`;
      fab.style.right = 'auto';
      fab.style.top = `${nextTop}px`;
    };

    const finishUfo = (e) => {
      clearTimeout(longPressTimer);
      detachWinDragListeners();
      if (!dragging) return;
      dragging = false;
      fab.style.transition = '';
      fab.style.transform = '';
      if (e && e.type === 'touchcancel') {
        applyUfoFabGeometry(fab);
        scheduleUfoIdle(fab);
        return;
      }
      if (longPressed) {
        try {
          e.preventDefault();
          e.stopPropagation();
        } catch {}
        state.suppressClickUntil = Date.now() + 700;
        return;
      }
      if (!moved) {
        try {
          e.preventDefault();
          e.stopPropagation();
        } catch {}
        state.suppressClickUntil = Date.now() + 700;
        const cfg = readUfoConfig();
        setTimeout(() => {
          if (cfg.clickMode === 'quick') {
            openUfoPluginTarget(cfg.quickTarget || 'nnwb');
          } else if (cfg.clickMode === 'mini') {
            renderSharedUfoMiniMenu(fab);
          } else {
            renderSharedUfoPanel();
          }
        }, 0);
        scheduleUfoIdle(fab);
        return;
      }
      const rect = fab.getBoundingClientRect();
      const vw = WIN.innerWidth || DOC.documentElement.clientWidth || 360;
      const vh = WIN.innerHeight || DOC.documentElement.clientHeight || 640;
      const side = rect.left + rect.width / 2 < vw / 2 ? 'left' : 'right';
      const top = Math.max(12, Math.min(vh - rect.height - 12, Math.round(rect.top)));
      writeUfoConfig({ side, top }, true);
      fab.classList.add('ufo-snap');
      applyUfoFabGeometry(fab);
      setTimeout(() => {
        fab.classList.remove('ufo-snap');
        scheduleUfoIdle(fab);
      }, 260);
    };

    const startDrag = (e, mode) => {
      if (mode === 'touch') {
        lastTouchTime = Date.now();
        if (e.touches && e.touches.length > 1) return;
      } else {
        if (Date.now() - lastTouchTime < 700) return;
        if (e.button !== undefined && e.button !== 0) return;
      }
      detachWinDragListeners();
      clearTimeout(ufoIdleTimer);
      clearTimeout(longPressTimer);
      fab.classList.remove('ufo-idle-left', 'ufo-idle-right', 'ufo-snap');
      fab.style.transition = 'none';
      fab.style.transform = 'none';
      dragging = true;
      moved = false;
      longPressed = false;
      const pt = getPoint(e);
      startX = pt.x;
      startY = pt.y;
      const rect = fab.getBoundingClientRect();
      startLeft = rect.left;
      startTop = rect.top;
      activeMode = mode;
      if (mode === 'touch') {
        WIN.addEventListener('touchmove', onDragMove, { passive: false });
        WIN.addEventListener('touchend', finishUfo);
        WIN.addEventListener('touchcancel', finishUfo);
      } else {
        WIN.addEventListener('mousemove', onDragMove);
        WIN.addEventListener('mouseup', finishUfo);
      }
      longPressTimer = setTimeout(() => {
        if (!dragging || moved) return;
        longPressed = true;
        state.suppressClickUntil = Date.now() + 700;
        renderSharedUfoPanel();
        scheduleUfoIdle(fab);
      }, 450);
    };

    fab.addEventListener('touchstart', (e) => startDrag(e, 'touch'), { passive: true });
    fab.addEventListener('mousedown', (e) => startDrag(e, 'mouse'));
    fab.addEventListener('click', (e) => {
      if (Date.now() - lastTouchTime < 700 || Date.now() < (state.suppressClickUntil || 0)) {
        try {
          e.preventDefault();
          e.stopPropagation();
        } catch {}
      }
    });
  }

  function syncSharedUfo() {
    const cfg = readUfoConfig();
    const existing = DOC.getElementById(SHARED_UFO_FAB_ID);
    if (!cfg.enabled) {
      if (existing) existing.remove();
      closeSharedUfoPanel();
      closeSharedUfoMiniMenu();
      return;
    }
    ensureSharedUfoStyles();
    if (existing) {
      if (existing.dataset.owner && existing.dataset.owner !== SUITE_PLUGIN_ID) return;
      applyUfoFabGeometry(existing);
      return;
    }
    const fab = DOC.createElement('button');
    fab.id = SHARED_UFO_FAB_ID;
    fab.type = 'button';
    fab.dataset.owner = SUITE_PLUGIN_ID;
    fab.title = '🛸 宁宁全家桶外星飞船总控舱';
    fab.textContent = '🛸';
    applyUfoFabGeometry(fab);
    bindSharedUfoDrag(fab);
    (DOC.documentElement || DOC.body).appendChild(fab);
    scheduleUfoIdle(fab);
  }

  function openSharedFontDb() {
    return new Promise((resolve, reject) => {
      try {
        const idb = WIN.indexedDB || (typeof indexedDB !== 'undefined' ? indexedDB : null);
        if (!idb) return reject(new Error('当前环境不支持本地字体库'));
        const req = idb.open(SHARED_FONT_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(SHARED_FONT_STORE_NAME)) {
            db.createObjectStore(SHARED_FONT_STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('打开公共字体库失败'));
      } catch (err) {
        reject(err);
      }
    });
  }

  function readSharedActiveFontMeta() {
    try {
      const raw = WIN.localStorage.getItem(SHARED_FONT_ACTIVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.id ? parsed : null;
    } catch {
      return null;
    }
  }

  function broadcastSharedFontChange(detail) {
    const canSyncActive = Boolean(detail && detail.syncActive === true && state.store.syncSharedFont === true);
    try {
      if (canSyncActive) {
        if (detail.id) {
          WIN.localStorage.setItem(
            SHARED_FONT_ACTIVE_KEY,
            JSON.stringify({
              id: detail.id,
              name: detail.name || '',
              size: detail.size || 0,
              updatedAt: Date.now(),
            })
          );
        } else {
          WIN.localStorage.removeItem(SHARED_FONT_ACTIVE_KEY);
        }
      }
    } catch {
      // ignore
    }
    try {
      const EvCtor = WIN.CustomEvent || (typeof CustomEvent !== 'undefined' ? CustomEvent : null);
      if (EvCtor && typeof WIN.dispatchEvent === 'function') {
        WIN.dispatchEvent(
          new EvCtor(SHARED_FONT_SYNC_EVENT, {
            detail: Object.assign({ source: PLUGIN_SOURCE_ID }, detail || {}),
          })
        );
      }
    } catch {
      // ignore
    }
  }

  async function migrateLegacyFontIfNeeded(db) {
    try {
      if (WIN.localStorage.getItem(SHARED_FONTS_MIGRATED_KEY) === '1') return false;
    } catch {}
    if (!LEGACY_FONT_DB_NAME) return false;
    try {
      const idb = WIN.indexedDB || (typeof indexedDB !== 'undefined' ? indexedDB : null);
      if (!idb) return false;
      const legacyRec = await new Promise((resolve) => {
        const req = idb.open(LEGACY_FONT_DB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains('fonts')) req.result.createObjectStore('fonts');
        };
        req.onsuccess = () => {
          const ldb = req.result;
          try {
            if (!ldb.objectStoreNames.contains('fonts')) {
              ldb.close();
              return resolve(null);
            }
            const tx = ldb.transaction('fonts', 'readonly');
            const g = tx.objectStore('fonts').get('active_font');
            g.onsuccess = () => {
              const v = g.result || null;
              try { ldb.close(); } catch {}
              resolve(v);
            };
            g.onerror = () => {
              try { ldb.close(); } catch {}
              resolve(null);
            };
          } catch {
            try { ldb.close(); } catch {}
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      });
      if (legacyRec && legacyRec.buffer && legacyRec.name) {
        const id = 'sf_mig_' + Date.now();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(SHARED_FONT_STORE_NAME, 'readwrite');
          tx.objectStore(SHARED_FONT_STORE_NAME).put({
            id,
            name: legacyRec.name,
            displayName: String(legacyRec.name).replace(/\.(ttf|otf|woff2?|ttc)$/i, ''),
            size: legacyRec.size || legacyRec.buffer.byteLength || 0,
            mime: legacyRec.mime || 'font/ttf',
            buffer: legacyRec.buffer,
            addedAt: Date.now(),
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        if (!state.store.localFontId) {
          state.store.localFontId = id;
          state.store.localFontName = legacyRec.name;
          state.store.localFontSize = legacyRec.size || legacyRec.buffer.byteLength || 0;
          saveStore();
        }
        try { WIN.localStorage.setItem(SHARED_FONTS_MIGRATED_KEY, '1'); } catch {}
        return true;
      }
      try { WIN.localStorage.setItem(SHARED_FONTS_MIGRATED_KEY, '1'); } catch {}
    } catch {
      // ignore
    }
    return false;
  }

  function readFontMetaViaCursor(db) {
    return new Promise((resolve, reject) => {
      const rows = [];
      const tx = db.transaction(SHARED_FONT_STORE_NAME, 'readonly');
      const req = tx.objectStore(SHARED_FONT_STORE_NAME).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          resolve(rows);
          return;
        }
        const r = cursor.value || {};
        rows.push({
          id: r.id,
          name: r.name || '未命名字体',
          displayName: r.displayName || String(r.name || '未命名字体').replace(/\.(ttf|otf|woff2?|ttc)$/i, ''),
          size: Number(r.size || (r.buffer && r.buffer.byteLength) || (r.blob && r.blob.size) || 0),
          mime: r.mime || 'font/ttf',
          addedAt: Number(r.addedAt || r.updatedAt || 0),
          updatedAt: Number(r.updatedAt || r.addedAt || 0),
        });
        cursor.continue();
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function refreshSharedFontList() {
    try {
      const db = await openSharedFontDb();
      let metaList = await readFontMetaViaCursor(db);
      if (!metaList.length) {
        const migrated = await migrateLegacyFontIfNeeded(db);
        if (migrated) {
          metaList = await readFontMetaViaCursor(db).catch(() => []);
        }
      }
      try { db.close(); } catch {}
      state.sharedFonts = metaList.sort(
        (a, b) => b.addedAt - a.addedAt || a.displayName.localeCompare(b.displayName, 'zh-CN')
      );
      state.sharedFontsLoaded = true;
      return state.sharedFonts;
    } catch {
      state.sharedFontsLoaded = true;
      return state.sharedFonts;
    }
  }

  async function importLocalFontFiles(fileList) {
    const valid = Array.from(fileList || []).filter((f) => f && /\.(ttf|otf|woff2?|ttc)$/i.test(f.name || ''));
    if (!valid.length) {
      notify('未找到可用的字体文件（支持 .ttf / .otf / .woff2 / .woff / .ttc）', 'warning');
      return;
    }
    try {
      const existing = await refreshSharedFontList();
      const existKey = new Set(existing.map((x) => `${String(x.name).toLowerCase()}::${x.size}`));
      const toAdd = [];
      let skipped = 0;
      for (const f of valid) {
        const key = `${String(f.name).toLowerCase()}::${f.size}`;
        if (existKey.has(key)) {
          skipped++;
          continue;
        }
        existKey.add(key);
        const buf = await f.arrayBuffer();
        toAdd.push({
          id: 'sf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
          name: f.name,
          displayName: String(f.name).replace(/\.(ttf|otf|woff2?|ttc)$/i, ''),
          size: f.size || buf.byteLength,
          mime: f.type || 'font/ttf',
          buffer: buf,
          addedAt: Date.now(),
        });
      }
      if (toAdd.length) {
        const db = await openSharedFontDb();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(SHARED_FONT_STORE_NAME, 'readwrite');
          const os = tx.objectStore(SHARED_FONT_STORE_NAME);
          for (const rec of toAdd) os.put(rec);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('写入公共字体库失败'));
        });
        try { db.close(); } catch {}
      }
      await refreshSharedFontList();
      if (toAdd.length) {
        await selectSharedFontById(toAdd[0].id, { silent: true });
        notify(`已导入 ${toAdd.length} 个字体到全家桶公共库${skipped ? `（跳过 ${skipped} 个重复）` : ''}`, 'success');
      } else {
        notify(`所选 ${skipped} 个字体均已在公共库中，已自动跳过`, 'info');
        broadcastSharedFontChange({ listUpdated: true });
        renderModalContent(true);
      }
    } catch (err) {
      notify(`导入公共字体失败：${err.message || err}`, 'error');
    }
  }

  async function loadSharedFontById(fontId) {
    if (!fontId || state.localFontLoading) return false;
    if (state.localFontObjectUrl && state.localFontLoadedId === fontId) {
      applyCustomFontAndCss();
      return true;
    }
    state.localFontLoading = true;
    try {
      const db = await openSharedFontDb();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(SHARED_FONT_STORE_NAME, 'readonly');
        const req = tx.objectStore(SHARED_FONT_STORE_NAME).get(fontId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      try { db.close(); } catch {}
      if (rec && (rec.buffer || rec.blob)) {
        const UrlApi = WIN.URL || URL;
        const BlobCtor = WIN.Blob || Blob;
        if (state.localFontObjectUrl) {
          try { UrlApi.revokeObjectURL(state.localFontObjectUrl); } catch {}
        }
        const fontBlob = rec.blob instanceof BlobCtor ? rec.blob : new BlobCtor([rec.buffer], { type: rec.mime || 'font/ttf' });
        state.localFontSeq = (state.localFontSeq || 0) + 1;
        state.localFontFamily = `NNWB_LocalFont_${state.localFontSeq}`;
        state.localFontObjectUrl = UrlApi.createObjectURL(fontBlob);
        state.localFontLoadedId = rec.id;
        state.store.localFontId = rec.id;
        state.store.localFontName = rec.name || rec.displayName || '';
        state.store.localFontSize = rec.size || rec.buffer?.byteLength || rec.blob?.size || 0;
        applyCustomFontAndCss();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      state.localFontLoading = false;
    }
  }

  async function selectSharedFontById(fontId, opts = {}) {
    if (!fontId) return;
    state.store.fontPreset = 'local';
    state.store.localFontId = fontId;
    const ok = await loadSharedFontById(fontId);
    if (!ok) {
      if (!opts.silent) notify('未能读取该字体，可能已在其他插件中删除', 'error');
      await refreshSharedFontList();
      renderModalContent(true);
      return;
    }
    saveStore();
    broadcastSharedFontChange({
      listUpdated: true,
      syncActive: Boolean(state.store.syncSharedFont),
      id: state.store.localFontId,
      name: state.store.localFontName,
      size: state.store.localFontSize,
    });
    if (!opts.silent) {
      notify(`已切换字体「${String(state.store.localFontName).replace(/\.(ttf|otf|woff2?|ttc)$/i, '')}」`, 'success');
    }
    renderModalContent(true);
  }

  async function loadLocalFontFromDb() {
    if (!state.sharedFontsLoaded) await refreshSharedFontList();
    let targetId = state.store.localFontId;
    if (state.store.syncSharedFont === true) {
      const sharedActive = readSharedActiveFontMeta();
      if (sharedActive && sharedActive.id && state.sharedFonts.some((x) => x.id === sharedActive.id)) {
        targetId = sharedActive.id;
      }
    }
    if (!targetId || !state.sharedFonts.some((x) => x.id === targetId)) {
      if (state.localFontObjectUrl) {
        try { (WIN.URL || URL).revokeObjectURL(state.localFontObjectUrl); } catch {}
      }
      state.store.localFontId = '';
      state.localFontObjectUrl = '';
      state.localFontLoadedId = '';
      saveStore();
      applyCustomFontAndCss();
      return;
    }
    await loadSharedFontById(targetId);
  }

  async function deleteSharedFontById(fontId) {
    if (!fontId) return;
    try {
      const db = await openSharedFontDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(SHARED_FONT_STORE_NAME, 'readwrite');
        tx.objectStore(SHARED_FONT_STORE_NAME).delete(fontId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      try { db.close(); } catch {}
    } catch {
      // ignore
    }
    const wasActive = state.store.localFontId === fontId || state.localFontLoadedId === fontId;
    if (wasActive) {
      if (state.localFontObjectUrl) {
        try { (WIN.URL || URL).revokeObjectURL(state.localFontObjectUrl); } catch {}
      }
      state.localFontObjectUrl = '';
      state.localFontLoadedId = '';
      state.store.localFontId = '';
      state.store.localFontName = '';
      state.store.localFontSize = 0;
    }
    try { WIN.localStorage.setItem(SHARED_FONTS_MIGRATED_KEY, '1'); } catch {}
    await refreshSharedFontList();
    if (wasActive) {
      if (state.store.fontPreset === 'local') {
        state.store.fontPreset = 'default';
      }
      saveStore();
      applyCustomFontAndCss();
    }
    broadcastSharedFontChange({
      listUpdated: true,
      syncActive: wasActive && Boolean(state.store.syncSharedFont),
      id: state.store.localFontId || '',
      name: state.store.localFontName || '',
      size: state.store.localFontSize || 0,
    });
    notify('已从公共字体库删除该字体', 'info');
    renderModalContent(true);
  }

  async function clearAllSharedFonts() {
    if (!WIN.confirm('确定清空「宁宁全家桶公共字体库」吗？清空后其他宁宁插件也需重新导入字体。')) return;
    try {
      const db = await openSharedFontDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(SHARED_FONT_STORE_NAME, 'readwrite');
        tx.objectStore(SHARED_FONT_STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      try { db.close(); } catch {}
      try { WIN.localStorage.setItem(SHARED_FONTS_MIGRATED_KEY, '1'); } catch {}
      try {
        const idb = WIN.indexedDB || (typeof indexedDB !== 'undefined' ? indexedDB : null);
        if (idb && typeof idb.deleteDatabase === 'function') {
          await new Promise((resolve) => {
            const delReq = idb.deleteDatabase(LEGACY_FONT_DB_NAME);
            delReq.onsuccess = () => resolve();
            delReq.onerror = () => resolve();
            delReq.onblocked = () => resolve();
            setTimeout(resolve, 600);
          });
        }
      } catch {}
    } catch {
      // ignore
    }
    if (state.localFontObjectUrl) {
      try { (WIN.URL || URL).revokeObjectURL(state.localFontObjectUrl); } catch {}
    }
    state.localFontObjectUrl = '';
    state.localFontLoadedId = '';
    state.sharedFonts = [];
    state.store.localFontId = '';
    state.store.localFontName = '';
    state.store.localFontSize = 0;
    if (state.store.fontPreset === 'local') state.store.fontPreset = 'default';
    saveStore();
    applyCustomFontAndCss();
    broadcastSharedFontChange({ listUpdated: true, syncActive: Boolean(state.store.syncSharedFont), id: '' });
    notify('已清空公共字体库', 'info');
    renderModalContent(true);
  }

  function applyCustomFontAndCss() {
    // 1. 字体美化与字号
    const preset = state.store.fontPreset || 'default';
    const customUrl = (state.store.customFontUrl || '').trim();
    const customName = (state.store.customFontName || '').trim() || 'NNWB_CustomFont';
    const fontSize = Math.max(12, Math.min(18, Number(state.store.fontSize || 13)));

    let linkEl = DOC.getElementById(CUSTOM_FONT_LINK_ID);
    let fontFaceCss = '';
    let fontStack = '';

    if (preset === 'serif') {
      fontStack = '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", Georgia, serif';
    } else if (preset === 'round') {
      fontStack = '"PingFang SC", "Hiragino Maru Gothic ProN", "YouYuan", "Microsoft YaHei", sans-serif';
    } else if (preset === 'mono') {
      fontStack = '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    } else if (preset === 'local') {
      if (linkEl) linkEl.remove();
      if (state.localFontObjectUrl) {
        const dynFamily = state.localFontFamily || 'NNWB_LocalFont_1';
        fontFaceCss = `@font-face { font-family: "${dynFamily}"; src: url("${state.localFontObjectUrl}"); font-display: swap; }`;
        fontStack = `"${dynFamily}", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
      } else if (state.store.localFontId) {
        loadLocalFontFromDb();
      }
    } else if (preset === 'custom' && customUrl && /^https?:\/\//i.test(customUrl)) {
      const isDirectFont = /\.(woff2?|ttf|otf)(\?.*)?$/i.test(customUrl);
      if (isDirectFont) {
        if (linkEl) linkEl.remove();
        const safeUrl = customUrl.replace(/["'\\()\r\n]/g, '');
        const safeName = customName.replace(/["'\\;{}\r\n]/g, '');
        fontFaceCss = `@font-face { font-family: "${safeName}"; src: url("${safeUrl}"); font-display: swap; }`;
        fontStack = `"${safeName}", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
      } else {
        if (!linkEl) {
          linkEl = DOC.createElement('link');
          linkEl.id = CUSTOM_FONT_LINK_ID;
          linkEl.rel = 'stylesheet';
          DOC.head.appendChild(linkEl);
        }
        if (linkEl.href !== customUrl) linkEl.href = customUrl;
        if (state.store.customFontName && state.store.customFontName.trim()) {
          const safeName = state.store.customFontName.trim().replace(/["'\\;{}\r\n]/g, '');
          fontStack = `"${safeName}", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
        }
      }
    } else {
      if (linkEl) linkEl.remove();
    }

    let fontStyleEl = DOC.getElementById(CUSTOM_FONT_STYLE_ID);
    if (!fontStyleEl) {
      fontStyleEl = DOC.createElement('style');
      fontStyleEl.id = CUSTOM_FONT_STYLE_ID;
      DOC.head.appendChild(fontStyleEl);
    }
    fontStyleEl.textContent = `
      ${fontFaceCss}
      #${ROOT_ID}, #${ROOT_ID} button, #${ROOT_ID} input, #${ROOT_ID} select, #${ROOT_ID} textarea {
        ${fontStack ? `font-family: ${fontStack} !important;` : ''}
      }
      #${ROOT_ID} { font-size: ${fontSize}px; }
      #${ROOT_ID} .nnwb-textarea { font-size: ${fontSize}px; }
    `;

    // 2. 自定义 CSS 主题美化（置于内置样式之后，完整覆盖主面板、小弹窗与悬浮球）
    let cssEl = DOC.getElementById(CUSTOM_CSS_STYLE_ID);
    if (!cssEl) {
      cssEl = DOC.createElement('style');
      cssEl.id = CUSTOM_CSS_STYLE_ID;
      DOC.head.appendChild(cssEl);
    }
    cssEl.textContent = state.store.customCss || '';
  }

  function applyGlassCustomStyle(root) {
    applyCustomFontAndCss();
    if (!root) return;
    const t = state.store.theme || 'glass-dark';
    root.setAttribute('data-theme', t);
    if (GLASS_THEMES.includes(t)) {
      const op = Math.max(15, Math.min(85, Number(state.store.glassOpacity ?? 38))) / 100;
      const opBot = Math.max(0.10, +(op - 0.08).toFixed(2));
      const blurPx = Math.max(4, Math.min(36, Number(state.store.glassBlur ?? 20)));
      if (t === 'glass-dark') {
        root.style.setProperty(
          '--nn-bg',
          `linear-gradient(145deg, rgba(38, 46, 64, ${op.toFixed(2)}), rgba(20, 24, 36, ${opBot.toFixed(2)}))`
        );
        root.style.setProperty('--nn-blur', `blur(${blurPx}px) saturate(165%)`);
        const subTop = Math.max(0.22, Math.min(0.54, +(op * 0.92).toFixed(2)));
        const subBot = Math.max(0.18, Math.min(0.46, +(subTop - 0.06).toFixed(2)));
        const subBlur = Math.max(28, Math.min(46, blurPx + 14));
        root.style.setProperty(
          '--nn-submodal-bg',
          `linear-gradient(145deg, rgba(66, 82, 114, ${subTop.toFixed(2)}), rgba(34, 42, 62, ${subBot.toFixed(2)}))`
        );
        root.style.setProperty('--nn-submodal-blur', `blur(${subBlur}px) saturate(190%)`);
      } else if (t === 'glass-ice') {
        const iceOp = Math.min(0.88, +(op + 0.16).toFixed(2));
        const iceBot = Math.min(0.82, +(op + 0.08).toFixed(2));
        root.style.setProperty(
          '--nn-bg',
          `linear-gradient(145deg, rgba(214, 236, 255, ${iceOp.toFixed(2)}), rgba(186, 220, 252, ${iceBot.toFixed(2)}))`
        );
        root.style.setProperty('--nn-blur', `blur(${Math.max(blurPx, 14)}px) saturate(185%)`);
      } else if (t === 'glass-ios26') {
        const iosOp = Math.min(0.90, +(op + 0.18).toFixed(2));
        const iosBot = Math.min(0.84, +(op + 0.08).toFixed(2));
        root.style.setProperty(
          '--nn-bg',
          `linear-gradient(150deg, rgba(248, 251, 255, ${iosOp.toFixed(2)}), rgba(232, 240, 250, ${iosBot.toFixed(2)}))`
        );
        root.style.setProperty('--nn-blur', `blur(${Math.max(blurPx, 18)}px) saturate(195%)`);
      }
    } else {
      root.style.removeProperty('--nn-bg');
      root.style.removeProperty('--nn-blur');
      root.style.removeProperty('--nn-submodal-bg');
      root.style.removeProperty('--nn-submodal-blur');
    }
  }

  function buildAiThemePromptMd() {
    return `# 宁宁世界书管理面板 · 自定义 CSS 美化需求说明书 (v${VERSION})

请帮我为 SillyTavern「宁宁世界书管理面板」编写一段可直接粘贴生效的 **纯 CSS** 主题美化代码。

## 我想要的视觉风格（请在此补充你的喜好）
- 风格关键词：（例如：奶油樱花粉 / 赛博霓虹 / 羊皮纸复古 / 极简苹果风 / 暗黑哥特……）
- 主色与点缀色：（例如：淡蓝 + 银白）
- 是否需要毛玻璃与动效：（是 / 否）

---

## 核心容器与类名清单
- 最外层挂载点：\`#nnwb-root\`（含属性 \`data-theme\`）
- 主弹窗遮罩与主体：\`.nnwb-backdrop\`、\`.nnwb-modal\`、\`.nnwb-modal::before\`（毛玻璃背景层）
- 顶部栏与标签栏：\`.nnwb-header\`、\`.nnwb-title\`、\`.nnwb-ver\`、\`.nnwb-tabs\`、\`.nnwb-tab\`、\`.nnwb-tab.active\`
- 主内容区与卡片：\`.nnwb-body\`、\`.nnwb-card\`、\`.nnwb-section\`、\`.nnwb-section-head\`、\`.nnwb-row\`、\`.nnwb-book-name\`
- **条目预览居中弹窗（务必一起美化！）**：\`.nnwb-submodal-backdrop\`、\`.nnwb-submodal\`
- 按钮与胶囊：\`.nnwb-btn\`、\`.nnwb-btn-primary\`、\`.nnwb-btn-danger\`、\`.nnwb-pill\`、\`.nnwb-pill.active\`
- 开关与徽章：\`.nnwb-switch\`、\`.nnwb-switch.on\`、\`.nnwb-badge\`、\`.nnwb-badge-green\`、\`.nnwb-badge-red\`、\`.nnwb-badge-blue\`
- 输入控件：\`.nnwb-input\`、\`.nnwb-select\`、\`.nnwb-textarea\`、\`.nnwb-search-row\`
- 屏幕悬浮球：\`#nnwb-float-btn\`

## 可直接覆写的 CSS 变量（写在 \`#nnwb-root\` 下）
\`\`\`css
#nnwb-root {
  --nn-bg: /* 主面板背景或渐变 */;
  --nn-surface: /* 卡片与区块底色 */;
  --nn-surface-hover: /* 悬停底色 */;
  --nn-border: /* 边框色 */;
  --nn-text: /* 主文字色 */;
  --nn-text-muted: /* 次要说明文字色 */;
  --nn-accent: /* 主题高亮色 */;
  --nn-accent-soft: /* 主题浅高亮底色 */;
  --nn-accent-text: /* 高亮按钮上的文字色 */;
  --nn-blur: /* 毛玻璃滤镜，例如 blur(24px) saturate(180%) 或 none */;
  --nn-input-bg: /* 输入框背景色 */;
  --nn-shadow: /* 主弹窗阴影 */;
}
\`\`\`

## 安全美化守则（必看，避免破坏功能）
1. **所有选择器必须以 \`#nnwb-root\` 或 \`#nnwb-float-btn\` 开头**，绝对不要污染 SillyTavern 原生页面。
2. **主面板与条目小弹窗（\`.nnwb-submodal\`）请保持风格一致**，并确保 \`.nnwb-submodal-backdrop\` 的 \`z-index\` 高于 \`.nnwb-backdrop\`（默认 \`100020\`）。
3. **可以自由大改主题风格、圆角、阴影、动效，也可用 CSS \`::before\` / \`::after\` 增加或替换装饰性图标**；但**严禁**对带有 \`[data-action]\`、\`.nnwb-btn\`、\`.nnwb-switch\`、\`input\`、\`select\`、\`textarea\` 的元素设置 \`display: none\` 或 \`pointer-events: none\`，也不要在没有替代文字/图标的情况下将按钮 \`font-size\` 设为 \`0\`。
4. 手机端触控体验优先，请保持按钮可点、文字清晰可读、无遮挡重叠。
5. **只输出可直接粘贴的纯 CSS 代码**，不要包裹 \`<style>\` 标签。
`;
  }

  function buildWorldbookJsonString(entryList) {
    const entriesObj = {};
    (entryList || []).forEach((e, idx) => {
      const uid = Number.isFinite(Number(e.uid)) ? Number(e.uid) : idx;
      const posType = e.position?.type || 'before_character_definition';
      const posMap = {
        before_character_definition: 0,
        after_character_definition: 1,
        before_author_note: 2,
        after_author_note: 3,
        at_depth: 4,
        before_example_messages: 5,
        after_example_messages: 6,
        outlet: 7,
      };
      const roleMap = { system: 0, user: 1, assistant: 2 };
      const stType = e.strategy?.type || 'constant';
      entriesObj[String(uid)] = {
        uid,
        key: Array.isArray(e.strategy?.keys) ? e.strategy.keys : [],
        keysecondary: Array.isArray(e.strategy?.keys_secondary?.keys) ? e.strategy.keys_secondary.keys : [],
        comment: e.name || '',
        content: e.content || '',
        constant: stType === 'constant',
        vectorized: stType === 'vectorized',
        selective: stType === 'selective',
        selectiveLogic: 0,
        addMemo: true,
        order: getEntryOrder(e),
        position: posMap[posType] ?? 0,
        disable: !e.enabled,
        excludeRecursion: Boolean(e.recursion?.prevent_incoming),
        preventRecursion: Boolean(e.recursion?.prevent_outgoing),
        delayUntilRecursion: Boolean(e.recursion?.delay_until),
        probability: Number.isFinite(Number(e.probability)) ? Number(e.probability) : 100,
        useProbability: true,
        depth: Number.isFinite(Number(e.position?.depth)) ? Number(e.position.depth) : 4,
        role: e.position?.role ? (roleMap[e.position.role] ?? 0) : 0,
        sticky: e.effect?.sticky ?? 0,
        cooldown: e.effect?.cooldown ?? 0,
        delay: e.effect?.delay ?? 0,
        displayIndex: idx,
      };
    });
    return JSON.stringify({ entries: entriesObj }, null, 2);
  }

  function exportWorldbookJson(copyOnly = false, customEntries = null, customName = '') {
    const bookName = state.currentBook;
    if (!bookName && !customName) return;
    const list = Array.isArray(customEntries) ? customEntries : state.entries;
    if (!list || list.length === 0) {
      notify('没有可导出的条目', 'warning');
      return;
    }
    const exportTitle = customName || bookName;
    const entriesObj = {};
    list.forEach((e, idx) => {
      const uid = Number.isFinite(Number(e.uid)) ? Number(e.uid) : idx;
      const posType = e.position?.type || 'before_character_definition';
      const posMap = {
        before_character_definition: 0,
        after_character_definition: 1,
        before_author_note: 2,
        after_author_note: 3,
        at_depth: 4,
        before_example_messages: 5,
        after_example_messages: 6,
        outlet: 7,
      };
      const roleMap = { system: 0, user: 1, assistant: 2 };
      const stType = e.strategy?.type || 'constant';
      entriesObj[String(uid)] = {
        uid,
        key: Array.isArray(e.strategy?.keys) ? e.strategy.keys : [],
        keysecondary: Array.isArray(e.strategy?.keys_secondary?.keys) ? e.strategy.keys_secondary.keys : [],
        comment: e.name || '',
        content: e.content || '',
        constant: stType === 'constant',
        vectorized: stType === 'vectorized',
        selective: stType === 'selective',
        selectiveLogic: 0,
        addMemo: true,
        order: getEntryOrder(e),
        position: posMap[posType] ?? 0,
        disable: !e.enabled,
        excludeRecursion: Boolean(e.recursion?.prevent_incoming),
        preventRecursion: Boolean(e.recursion?.prevent_outgoing),
        delayUntilRecursion: Boolean(e.recursion?.delay_until),
        probability: Number.isFinite(Number(e.probability)) ? Number(e.probability) : 100,
        useProbability: true,
        depth: Number.isFinite(Number(e.position?.depth)) ? Number(e.position.depth) : 4,
        role: e.position?.role ? (roleMap[e.position.role] ?? 0) : 0,
        sticky: e.effect?.sticky ?? 0,
        cooldown: e.effect?.cooldown ?? 0,
        delay: e.effect?.delay ?? 0,
        displayIndex: idx,
      };
    });
    const jsonText = JSON.stringify({ entries: entriesObj }, null, 2);
    if (copyOnly) {
      copyTextToClipboard(jsonText).then((ok) =>
        notify(ok ? `已复制「${exportTitle}」标准 JSON（${list.length} 条）` : '复制失败', ok ? 'success' : 'error')
      );
      return;
    }
    try {
      const BlobCtor = WIN.Blob || Blob;
      const UrlApi = WIN.URL || URL;
      const blob = new BlobCtor([jsonText], { type: 'application/json;charset=utf-8' });
      const url = UrlApi.createObjectURL(blob);
      const a = DOC.createElement('a');
      a.href = url;
      a.download = `${exportTitle.replace(/[\\/:*?"<>|]/g, '_')}.json`;
      a.style.display = 'none';
      DOC.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { a.remove(); } catch {}
        try { UrlApi.revokeObjectURL(url); } catch {}
      }, 15000);
      notify(`已导出标准世界书 JSON（${list.length} 条）`, 'success');
    } catch (err) {
      notify(`导出失败：${err.message}`, 'error');
    }
  }

  function normalizeImportedWorldbookEntries(rawText) {
    const parsed = JSON.parse(String(rawText || '{}'));
    let rawList = [];
    if (Array.isArray(parsed)) {
      rawList = parsed;
    } else if (parsed && parsed.entries && typeof parsed.entries === 'object') {
      rawList = Array.isArray(parsed.entries) ? parsed.entries : Object.values(parsed.entries);
    } else {
      throw new Error('未识别到标准世界书 entries 结构');
    }
    const posNumToType = {
      0: 'before_character_definition',
      1: 'after_character_definition',
      2: 'before_author_note',
      3: 'after_author_note',
      4: 'at_depth',
      5: 'before_example_messages',
      6: 'after_example_messages',
      7: 'outlet',
    };
    const roleNumToName = { 0: 'system', 1: 'user', 2: 'assistant' };
    return rawList.filter(Boolean).map((item, idx) => {
      if (item.strategy && typeof item.strategy === 'object' && item.position && typeof item.position === 'object') {
        return { ...item, uid: Number.isFinite(Number(item.uid)) ? Number(item.uid) : idx };
      }
      const stType = item.constant ? 'constant' : item.vectorized ? 'vectorized' : 'selective';
      const posType = posNumToType[Number(item.position)] || 'before_character_definition';
      const roleVal = posType === 'at_depth' ? (roleNumToName[Number(item.role)] || 'system') : null;
      return {
        uid: Number.isFinite(Number(item.uid)) ? Number(item.uid) : idx,
        name: String(item.comment || item.name || `条目 ${idx + 1}`),
        enabled: item.disable !== undefined ? !item.disable : item.enabled !== undefined ? Boolean(item.enabled) : true,
        strategy: {
          type: stType,
          keys: Array.isArray(item.key) ? item.key.map(String) : [],
          keys_secondary: {
            logic: 'and_any',
            keys: Array.isArray(item.keysecondary) ? item.keysecondary.map(String) : [],
          },
          scan_depth: 'same_as_global',
        },
        position: {
          type: posType,
          role: roleVal,
          depth: Number.isFinite(Number(item.depth)) ? Number(item.depth) : 4,
          order: Number.isFinite(Number(item.order)) ? Number(item.order) : 100 + idx,
        },
        content: String(item.content || ''),
        probability: Number.isFinite(Number(item.probability)) ? Number(item.probability) : 100,
        recursion: {
          prevent_incoming: Boolean(item.excludeRecursion),
          prevent_outgoing: Boolean(item.preventRecursion),
          delay_until: item.delayUntilRecursion ? 1 : null,
        },
        effect: {
          sticky: item.sticky || null,
          cooldown: item.cooldown || null,
          delay: item.delay || null,
        },
      };
    });
  }

  async function executeWorldbookImport() {
    if (!state.wbImportRaw.trim()) {
      notify('请先选择 .json 文件或粘贴世界书 JSON 内容', 'warning');
      return;
    }
    let importedEntries = [];
    try {
      importedEntries = normalizeImportedWorldbookEntries(state.wbImportRaw);
    } catch (err) {
      notify(`JSON 解析失败：${err.message}`, 'error');
      return;
    }
    if (importedEntries.length === 0) {
      notify('该 JSON 里没有可导入的条目', 'warning');
      return;
    }

    try {
      if (state.wbImportMode === 'append') {
        const target = state.wbImportTargetBook || state.allNames[0] || '';
        if (!target) {
          notify('请选择要追加写入的目标世界书', 'warning');
          return;
        }
        await WB.updateEntries(target, (list) => {
          const copy = Array.isArray(list) ? list.map((it) => ({ ...it })) : [];
          importedEntries.forEach((entry) => {
            const newUid = getFreeUid(copy);
            copy.push({ ...entry, uid: newUid });
          });
          syncDisplayIndices(copy);
          return copy;
        });
        notify(`已追加导入 ${importedEntries.length} 条到「${target}」`, 'success');
      } else {
        const name = (state.wbImportName || '').trim() || `导入世界书_${new Date().toISOString().slice(0, 10)}`;
        const exists = state.allNames.includes(name);
        if (exists) {
          if (!WIN.confirm(`世界书「${name}」已存在，确定覆盖它吗？（若想追加请切换为“追加到已有世界书”）`)) {
            return;
          }
        }
        syncDisplayIndices(importedEntries);
        await WB.createBook(name, importedEntries, { overwrite: exists });
        notify(
          exists
            ? `已成功覆盖世界书「${name}」（${importedEntries.length} 条）`
            : `已成功导入新世界书「${name}」（${importedEntries.length} 条）`,
          'success'
        );
      }
      state.showWbImport = false;
      state.wbImportRaw = '';
      state.wbImportName = '';
      refreshBooksLite();
      renderModalContent(false);
    } catch (err) {
      notify(`导入失败：${err.message}`, 'error');
    }
  }

  // 逐行红绿差异高亮（LCS 算法，超长文本自动降级防卡顿）
  function renderLineDiffHtml(refText, targetText) {
    const a = normalizeTextForCompare(refText).split('\n');
    const b = normalizeTextForCompare(targetText).split('\n');

    if (a.length * b.length > 40000) {
      return `
        <div class="nnwb-diff-pane">
          <div class="nnwb-muted" style="margin-bottom:4px;">文本较长，已切换为上下对照视图：</div>
          <div class="nnwb-diff-line nnwb-diff-add">📌 参考书：\n${escapeHtml(refText || '(空)')}</div>
          <div class="nnwb-diff-line nnwb-diff-del">📘 对比书：\n${escapeHtml(targetText || '(空)')}</div>
        </div>
      `;
    }

    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
        else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }

    const lines = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        lines.push({ type: 'eq', text: a[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        lines.push({ type: 'add', text: a[i] });
        i++;
      } else {
        lines.push({ type: 'del', text: b[j] });
        j++;
      }
    }
    while (i < m) {
      lines.push({ type: 'add', text: a[i++] });
    }
    while (j < n) {
      lines.push({ type: 'del', text: b[j++] });
    }

    return `
      <div class="nnwb-muted" style="margin-top:6px;">
        <span class="nnwb-diff-line nnwb-diff-add" style="display:inline-block;">＋ 绿底 = 参考书独有</span>
        <span class="nnwb-diff-line nnwb-diff-del" style="display:inline-block;">－ 红底 = 对比书独有</span>
      </div>
      <div class="nnwb-diff-pane">
        ${lines
          .map((ln) => {
            if (ln.type === 'add') return `<span class="nnwb-diff-line nnwb-diff-add">＋ ${escapeHtml(ln.text)}</span>`;
            if (ln.type === 'del') return `<span class="nnwb-diff-line nnwb-diff-del">－ ${escapeHtml(ln.text)}</span>`;
            return `<span class="nnwb-diff-line nnwb-diff-eq">　 ${escapeHtml(ln.text)}</span>`;
          })
          .join('')}
      </div>
    `;
  }

  // 保存对比合并编辑结果（target: 'ref' | 'target' | 'both'）
  async function saveCrossMerge(diffKey, saveTarget) {
    const res = state.crossCompareResult;
    if (!res) return;
    const item = res.diffs.find((d) => d.key === diffKey);
    if (!item) return;
    const newText = state.crossMergeDraft;

    try {
      if (saveTarget === 'ref' || saveTarget === 'both') {
        await WB.updateEntries(item.refBook, (list) =>
          list.map((e) => (e.uid === item.refEntry.uid ? { ...e, content: newText } : e))
        );
        item.refEntry.content = newText;
      }
      if (saveTarget === 'target' || saveTarget === 'both') {
        await WB.updateEntries(item.targetBook, (list) =>
          list.map((e) => (e.uid === item.targetEntry.uid ? { ...e, content: newText } : e))
        );
        item.targetEntry.content = newText;
      }

      if (normalizeTextForCompare(item.refEntry.content) === normalizeTextForCompare(item.targetEntry.content)) {
        res.diffs = res.diffs.filter((d) => d.key !== diffKey);
        res.sameItems.push({
          refBook: item.refBook,
          targetBook: item.targetBook,
          refEntry: item.refEntry,
          targetEntry: item.targetEntry,
        });
        state.crossMergeKey = null;
      }
      const labelMap = { ref: '参考书', target: `对比书「${item.targetBook}」`, both: '两本世界书（已合并对齐）' };
      notify(`已保存到 ${labelMap[saveTarget]}`, 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`保存失败：${err.message}`, 'error');
    }
  }

  // 跨书同步灯态与插入设置（参考书 -> 对比书）
  async function syncComparedSettings(refBook, refUid, targetBook, targetUid) {
    try {
      const refEntries = await WB.getEntries(refBook);
      const srcEntry = refEntries.find((e) => e.uid === refUid);
      if (!srcEntry) {
        notify('未找到参考书源条目', 'warning');
        return;
      }
      await WB.updateEntries(targetBook, (list) =>
        list.map((e) => {
          if (e.uid !== targetUid) return e;
          return {
            ...e,
            enabled: srcEntry.enabled,
            strategy: srcEntry.strategy ? JSON.parse(JSON.stringify(srcEntry.strategy)) : e.strategy,
            position: srcEntry.position ? JSON.parse(JSON.stringify(srcEntry.position)) : e.position,
            recursion: srcEntry.recursion ? JSON.parse(JSON.stringify(srcEntry.recursion)) : e.recursion,
          };
        })
      );
      notify(`已将参考书的灯态/位置/关键词同步至「${targetBook}」`, 'success');
    } catch (err) {
      notify(`同步设置失败：${err.message}`, 'error');
    }
  }

  // 跨书批量替换预览中：打开单条原地微调
  async function openCrossBatchInlineEdit(bookName, entryUid) {
    try {
      const entries = await WB.getEntries(bookName);
      const found = entries.find((e) => e.uid === entryUid);
      if (!found) {
        notify('未找到该条目', 'warning');
        return;
      }
      state.crossBatchEditTarget = {
        book: bookName,
        uid: found.uid,
        name: found.name || `(UID ${found.uid})`,
        content: found.content || '',
      };
      renderModalContent(true);
    } catch (err) {
      notify(`读取条目失败：${err.message}`, 'error');
    }
  }

  async function saveCrossBatchInlineEdit() {
    const t = state.crossBatchEditTarget;
    if (!t) return;
    try {
      await flushEntryPatches();
      await WB.updateEntries(t.book, (list) =>
        list.map((e) => (e.uid === t.uid ? { ...e, enabled: Boolean(e.enabled), content: t.content } : e))
      );
      notify(`已保存「${t.book}」中的「${t.name}」`, 'success');
      state.crossBatchEditTarget = null;
      renderModalContent(true);
    } catch (err) {
      notify(`保存失败：${err.message}`, 'error');
    }
  }

  // 整本世界书 / 单个文件夹导出纯文本阅读版
  function formatEntriesAsReadableText(headerTitle, entries) {
    const lines = [`# ${headerTitle}`, ''];
    for (const e of entries) {
      const status = e.enabled ? '开' : '关';
      const light = getEntryLightInfo(e);
      lines.push(`## ${e.name || `(UID ${e.uid})`} [${status} · ${light.label}]`);
      lines.push((e.content || '').trim() || '(空)');
      lines.push('');
    }
    return lines.join('\n').trim();
  }

  async function exportReadableText(title, entries, asFile = false) {
    if (!entries || entries.length === 0) {
      notify('没有可导出的条目', 'warning');
      return;
    }
    const text = formatEntriesAsReadableText(title, entries);
    if (!asFile) {
      const ok = await copyTextToClipboard(text);
      notify(ok ? `已复制「${title}」（共 ${entries.length} 条）到剪贴板` : '复制失败，请检查剪贴板权限', ok ? 'success' : 'error');
      return;
    }
    try {
      const BlobCtor = WIN.Blob || Blob;
      const URLApi = WIN.URL || URL;
      const blob = new BlobCtor([text], { type: 'text/plain;charset=utf-8' });
      const url = URLApi.createObjectURL(blob);
      const a = DOC.createElement('a');
      a.href = url;
      a.download = `${title.replace(/[\\/:*?"<>|]/g, '_')}.txt`;
      a.rel = 'noopener';
      a.style.display = 'none';
      DOC.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          a.remove();
          URLApi.revokeObjectURL(url);
        } catch {
          // ignore
        }
      }, 15000);
      notify('已触发 .txt 下载（若独立浏览器拦截，请点复制纯文本）', 'info');
    } catch (err) {
      notify(`下载失败：${err.message}`, 'warning');
    }
  }

  // ===== v3.1: 批量移入/移出文件夹、单本查重与空条体检、跨书找条目 =====
  function batchMoveSelectedToFolder(targetFolderId) {
    const uids = Array.from(state.batchSelectedUids);
    if (uids.length === 0) {
      notify('请先勾选至少一条世界书', 'warning');
      return;
    }
    const bookData = getBookData(state.currentBook);
    const uidSet = new Set(uids);

    // 先从所有旧文件夹移出
    bookData.folders.forEach((f) => {
      if (Array.isArray(f.uids)) f.uids = f.uids.filter((id) => !uidSet.has(id));
    });

    if (!targetFolderId || targetFolderId === '__none__') {
      saveStore();
      notify(`已将 ${uids.length} 条移出文件夹`, 'info');
      renderModalContent(true);
      return;
    }

    const folder = bookData.folders.find((f) => f.id === targetFolderId);
    if (!folder) return;
    if (!Array.isArray(folder.uids)) folder.uids = [];
    uids.forEach((id) => {
      if (!folder.uids.includes(id)) folder.uids.push(id);
    });
    saveStore();
    notify(`已将 ${uids.length} 条移入文件夹「${folder.name}」`, 'success');
    renderModalContent(true);
  }

  function batchQuickCreateFolder() {
    const uids = Array.from(state.batchSelectedUids);
    if (uids.length === 0) {
      notify('请先勾选至少一条世界书', 'warning');
      return;
    }
    const bookData = getBookData(state.currentBook);
    const cleanName = (state.batchNewFolderName || '').trim() || `分组 ${bookData.folders.length + 1}`;
    const uidSet = new Set(uids);

    // 从其他旧文件夹移出
    bookData.folders.forEach((f) => {
      if (Array.isArray(f.uids)) f.uids = f.uids.filter((id) => !uidSet.has(id));
    });

    bookData.folders.push({
      id: 'f_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: cleanName,
      exclusive: Boolean(state.batchNewFolderExclusive),
      uids,
      collapsed: true,
      muted: false,
      savedStates: {},
    });
    saveStore();
    state.batchSelectedUids.clear();
    state.batchNewFolderOpen = false;
    state.batchNewFolderName = '';
    state.batchNewFolderExclusive = false;
    notify(`已新建文件夹「${cleanName}」并放入 ${uids.length} 条`, 'success');
    renderModalContent(true);
  }

  async function restoreFromRecycleBin(rbId) {
    const idx = state.recycleBin.findIndex((item) => item.id === rbId);
    if (idx < 0) return;
    const item = state.recycleBin[idx];
    try {
      await WB.updateEntries(item.bookName, (list) => {
        const copy = Array.isArray(list) ? list.map((e) => ({ ...e })) : [];
        const newUid = getFreeUid(copy);
        copy.push({ ...structuredClone(item.entry), uid: newUid });
        syncDisplayIndices(copy);
        return copy;
      });
      state.recycleBin.splice(idx, 1);
      if (state.currentBook === item.bookName) {
        state.entries = await WB.getEntries(item.bookName);
      }
      notify(`已捞回条目「${item.entry?.name || '未命名'}」到「${item.bookName}」`, 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`恢复失败：${err.message}`, 'error');
    }
  }

  async function fixChineseCommaKeysInBook() {
    const bookName = state.currentBook;
    if (!bookName) return;
    let fixedCount = 0;
    try {
      await WB.updateEntries(bookName, (list) =>
        list.map((e) => {
          const keys = Array.isArray(e.strategy?.keys) ? e.strategy.keys : [];
          if (!keys.some((k) => /[，、]/.test(String(k)))) return e;
          const nextKeys = [];
          keys.forEach((k) => {
            String(k)
              .split(/[，、,]/)
              .map((s) => s.trim())
              .filter(Boolean)
              .forEach((part) => {
                if (!nextKeys.includes(part)) nextKeys.push(part);
              });
          });
          fixedCount++;
          return {
            ...e,
            strategy: { ...(e.strategy || {}), keys: nextKeys },
          };
        })
      );
      state.entries = await WB.getEntries(bookName);
      notify(fixedCount > 0 ? `已规范化 ${fixedCount} 条的中文逗号关键词` : '没有需要修复的中文逗号关键词', 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`修复失败：${err.message}`, 'error');
    }
  }

  async function computeChatTotalTokens() {
    state.chatTokenLoading = true;
    renderModalContent(true);
    try {
      const bookSet = new Set([
        ...state.currentCharList,
        ...state.currentChatBooks,
        ...state.currentUserBooks.map((u) => u.name),
        ...Array.from(state.globalSet),
      ]);
      const details = [];
      let totalConstantTokens = 0;
      let totalEnabledEntries = 0;
      let totalConstantEntries = 0;
      for (const bName of bookSet) {
        if (!bName || !state.allNames.includes(bName)) continue;
        try {
          const entries = await WB.getEntries(bName);
          let bConstTok = 0;
          let bConstCnt = 0;
          let bOnCnt = 0;
          entries.forEach((e) => {
            if (!e.enabled) return;
            bOnCnt++;
            if ((e.strategy?.type || 'constant') === 'constant') {
              bConstCnt++;
              bConstTok += estimateTokens(e.content || '');
            }
          });
          totalConstantTokens += bConstTok;
          totalEnabledEntries += bOnCnt;
          totalConstantEntries += bConstCnt;
          details.push({ name: bName, constTok: bConstTok, constCnt: bConstCnt, onCnt: bOnCnt });
        } catch {
          // ignore individual book read failure
        }
      }
      details.sort((a, b) => b.constTok - a.constTok);
      state.chatTokenReport = {
        bookCount: details.length,
        totalConstantTokens,
        totalConstantEntries,
        totalEnabledEntries,
        details,
      };
    } finally {
      state.chatTokenLoading = false;
      renderModalContent(true);
    }
  }

  async function openSameNameSyncModal(uid, sourceMode = 'entry') {
    const found = state.entries.find((item) => item.uid === uid);
    if (!found) {
      notify('未找到当前条目', 'warning');
      return;
    }
    const dKey = `${state.currentBook}:${uid}`;
    let entryName = found.name || '';
    let content = found.content || '';
    if (sourceMode === 'single') {
      entryName = (state.singleDraftName ?? entryName).trim();
      content = state.singleDraftContent ?? content;
    } else if (sourceMode === 'preview') {
      entryName = (
        dKey in state.inlinePreviewNameDrafts
          ? state.inlinePreviewNameDrafts[dKey]
          : state.unsavedDrafts[dKey]?.name ?? entryName
      ).trim();
      content =
        dKey in state.inlinePreviewDrafts
          ? state.inlinePreviewDrafts[dKey]
          : state.unsavedDrafts[dKey]?.content ?? content;
    } else {
      entryName = entryName.trim();
    }
    if (!entryName) {
      notify('当前条目没有标题，无法按同名匹配其他世界书', 'warning');
      return;
    }

    state.sameNameSync = {
      sourceBook: state.currentBook,
      uid,
      entryName,
      content,
      sourceEntry: JSON.parse(JSON.stringify(found)),
      loading: true,
      matches: [],
      selectedBooks: new Set(),
      syncMeta: false,
    };
    renderModalContent(true);

    try {
      const allBooks = WB.getAllNames().filter((n) => n !== state.currentBook);
      const matches = [];
      const BATCH = 10;
      for (let i = 0; i < allBooks.length; i += BATCH) {
        const chunk = allBooks.slice(i, i + BATCH);
        const results = await Promise.all(
          chunk.map(async (bName) => {
            try {
              const list = await WB.getEntries(bName);
              const hits = list.filter((it) => (it.name || '').trim() === entryName);
              return hits.map((h) => ({
                bookName: bName,
                uid: h.uid,
                enabled: Boolean(h.enabled),
                oldLen: (h.content || '').length,
                isDiff: (h.content || '') !== content,
              }));
            } catch {
              return [];
            }
          })
        );
        results.forEach((arr) => arr.forEach((m) => matches.push(m)));
      }
      if (!state.sameNameSync || state.sameNameSync.uid !== uid) return;
      state.sameNameSync.loading = false;
      state.sameNameSync.matches = matches;
      matches.forEach((m) => {
        if (m.isDiff) state.sameNameSync.selectedBooks.add(`${m.bookName}::${m.uid}`);
      });
      if (state.sameNameSync.selectedBooks.size === 0 && matches.length > 0) {
        matches.forEach((m) => state.sameNameSync.selectedBooks.add(`${m.bookName}::${m.uid}`));
      }
      renderModalContent(true);
    } catch (err) {
      if (state.sameNameSync) state.sameNameSync.loading = false;
      notify(`查找同名条目失败：${err.message}`, 'error');
      renderModalContent(true);
    }
  }

  async function executeSameNameSync() {
    const ctx = state.sameNameSync;
    if (!ctx || ctx.loading) return;
    const chosen = ctx.matches.filter((m) => ctx.selectedBooks.has(`${m.bookName}::${m.uid}`));
    if (chosen.length === 0) {
      notify('请先勾选至少一本要覆盖的世界书', 'warning');
      return;
    }
    const byBook = new Map();
    chosen.forEach((m) => {
      if (!byBook.has(m.bookName)) byBook.set(m.bookName, new Set());
      byBook.get(m.bookName).add(m.uid);
    });
    let okBooks = 0;
    let okEntries = 0;
    const srcE = ctx.sourceEntry;
    try {
      await flushEntryPatches();
      for (const [bName, uidSet] of byBook.entries()) {
        await WB.updateEntries(bName, (list) =>
          list.map((it) => {
            if (!uidSet.has(it.uid)) return it;
            okEntries++;
            const keepEnabled = Boolean(it.enabled);
            if (!ctx.syncMeta) {
              return { ...it, enabled: keepEnabled, content: ctx.content };
            }
            return {
              ...it,
              enabled: keepEnabled,
              content: ctx.content,
              strategy: srcE.strategy ? JSON.parse(JSON.stringify(srcE.strategy)) : it.strategy,
              position: srcE.position ? JSON.parse(JSON.stringify(srcE.position)) : it.position,
              probability: srcE.probability ?? it.probability,
            };
          })
        );
        okBooks++;
      }
      state.sameNameSync = null;
      notify(`已将「${ctx.entryName}」同步覆盖至 ${okBooks} 本世界书（共 ${okEntries} 条）`, 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`同步覆盖失败：${err.message}`, 'error');
    }
  }

  function renderSameNameSyncModal() {
    const ctx = state.sameNameSync;
    if (!ctx) return '';
    const selCount = ctx.selectedBooks.size;
    return `
      <div class="nnwb-submodal-backdrop" data-action="close-samename-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>🔄 同步同名条目：「${escapeHtml(ctx.entryName)}」</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-samename">✕</button>
          </div>
          <div class="nnwb-muted">将当前正文（约 ${ctx.content.length} 字）直接覆盖到其他世界书中的同名条目，无需手动去跨书页扫描。</div>
          ${
            ctx.loading
              ? `<div class="nnwb-empty">正在快速查找所有世界书中的同名条目...</div>`
              : ctx.matches.length === 0
              ? `<div class="nnwb-empty">其他世界书中暂未找到名为「${escapeHtml(ctx.entryName)}」的条目</div>`
              : `
                <div class="nnwb-toolbar" style="justify-content:space-between;">
                  <span class="nnwb-muted">找到 <b>${ctx.matches.length}</b> 处同名条目（已勾 <b>${selCount}</b> 处）</span>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="samename-select-all">全选</button>
                    <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="samename-select-none">全不选</button>
                  </div>
                </div>
                <div style="overflow-y:auto; max-height:42vh; display:flex; flex-direction:column; gap:6px;">
                  ${ctx.matches
                    .map((m) => {
                      const key = `${m.bookName}::${m.uid}`;
                      const checked = ctx.selectedBooks.has(key);
                      return `
                        <label class="nnwb-card" style="margin:0; padding:8px 10px; display:flex; flex-direction:row; align-items:center; justify-content:space-between; gap:8px; cursor:pointer;">
                          <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                            <input type="checkbox" data-action="toggle-samename-item" data-key="${escapeHtml(key)}" ${checked ? 'checked' : ''} />
                            <span style="font-weight:600; word-break:break-all;">📖 ${escapeHtml(m.bookName)}</span>
                          </div>
                          <div style="display:flex; gap:5px; flex-shrink:0; align-items:center;">
                            <span class="nnwb-badge ${m.isDiff ? 'nnwb-badge-blue' : 'nnwb-badge-green'}">${m.isDiff ? '内容不同' : '已一致'}</span>
                            <span class="nnwb-badge nnwb-badge-muted">原 ${m.oldLen} 字</span>
                          </div>
                        </label>
                      `;
                    })
                    .join('')}
                </div>
                <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
                  <input type="checkbox" id="nnwb-samename-meta" ${ctx.syncMeta ? 'checked' : ''} /> 同时覆盖蓝/绿灯、插入位置、深度与顺序（不勾则仅覆盖正文）
                </label>
                <div class="nnwb-toolbar" style="justify-content:flex-end;">
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="close-samename">取消</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="confirm-samename-sync" ${
                    selCount === 0 ? 'disabled' : ''
                  }>⚡ 一键覆盖所选（${selCount}）</button>
                </div>
              `
          }
        </div>
      </div>
    `;
  }

  async function applyBatchParamUpdate() {
    const bookName = state.currentBook;
    const uids = new Set(state.batchSelectedUids);
    if (!bookName || uids.size === 0) {
      notify('请先勾选至少一条世界书', 'warning');
      return;
    }
    const p = state.batchParamDraft || {};
    const hasStrategy = ['constant', 'selective', 'vectorized'].includes(p.strategy);
    const hasPos = Boolean(p.position);
    const hasDepth = String(p.depth ?? '').trim() !== '' && Number.isFinite(Number(p.depth));
    const hasOrder = String(p.order ?? '').trim() !== '' && Number.isFinite(Number(p.order));
    const hasProb = String(p.probability ?? '').trim() !== '' && Number.isFinite(Number(p.probability));
    if (!hasStrategy && !hasPos && !hasDepth && !hasOrder && !hasProb) {
      notify('请至少设置一项要批量修改的参数', 'warning');
      return;
    }
    try {
      await WB.updateEntries(bookName, (list) =>
        list.map((e) => {
          if (!uids.has(e.uid)) return e;
          const next = JSON.parse(JSON.stringify(e));
          if (hasStrategy) {
            next.strategy = { ...(next.strategy || {}), type: p.strategy };
          }
          if (hasPos) {
            applyPositionSelectValue(next, p.position);
          }
          if (hasDepth) {
            next.position = { ...(next.position || {}), depth: Math.max(0, parseInt(p.depth, 10) || 0) };
          }
          if (hasOrder) {
            const ord = parseInt(p.order, 10) || 0;
            next.position = { ...(next.position || {}), order: ord };
            if ('order' in next) next.order = ord;
          }
          if (hasProb) {
            next.probability = Math.max(0, Math.min(100, parseInt(p.probability, 10) || 0));
          }
          return next;
        })
      );
      state.entries = await WB.getEntries(bookName);
      state.batchParamOpen = false;
      notify(`已批量更新 ${uids.size} 条条目的参数`, 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`批量改参数失败：${err.message}`, 'error');
    }
  }

  let homeEntrySearchSeq = 0;

  async function runHomeEntrySearch() {
    const q = (state.homeSearch || '').trim();
    if (!q) {
      notify('请先输入要搜索的条目标题、关键词或正文片段', 'warning');
      return;
    }
    const mySeq = ++homeEntrySearchSeq;
    const qLower = q.toLowerCase();
    state.homeEntrySearching = true;
    state.homeEntrySearchQuery = q;
    state.homeEntryResults = [];
    renderModalContent(false);
    try {
      const books = state.allNames.length > 0 ? state.allNames : WB.getAllNames();
      const hits = [];
      const BATCH = 10;
      for (let i = 0; i < books.length; i += BATCH) {
        if (mySeq !== homeEntrySearchSeq || !state.isOpen || state.view !== 'home' || state.homeSearchScope !== 'entry') return;
        if (hits.length >= 80) break;
        const chunk = books.slice(i, i + BATCH);
        const resArr = await Promise.all(
          chunk.map(async (bName) => {
            try {
              const list = await WB.getEntries(bName);
              const localHits = [];
              for (const e of list) {
                const name = e.name || '';
                const content = e.content || '';
                const keys = Array.isArray(e.strategy?.keys) ? e.strategy.keys.join(', ') : '';
                if (
                  name.toLowerCase().includes(qLower) ||
                  keys.toLowerCase().includes(qLower) ||
                  content.toLowerCase().includes(qLower)
                ) {
                  const idx = content.toLowerCase().indexOf(qLower);
                  const snippet =
                    idx >= 0
                      ? content.slice(Math.max(0, idx - 18), Math.min(content.length, idx + q.length + 34)).replace(/\s+/g, ' ')
                      : content.slice(0, 56).replace(/\s+/g, ' ');
                  localHits.push({
                    bookName: bName,
                    uid: e.uid,
                    name: name || `(UID ${e.uid})`,
                    enabled: Boolean(e.enabled),
                    strategy: getEntryStrategyType(e),
                    snippet,
                  });
                  if (localHits.length >= 20) break;
                }
              }
              return localHits;
            } catch {
              return [];
            }
          })
        );
        for (const arr of resArr) {
          for (const h of arr) {
            hits.push(h);
            if (hits.length >= 80) break;
          }
          if (hits.length >= 80) break;
        }
      }
      if (mySeq !== homeEntrySearchSeq || !state.isOpen || state.view !== 'home' || state.homeSearchScope !== 'entry') return;
      state.homeEntryResults = hits;
    } catch (err) {
      if (mySeq === homeEntrySearchSeq) notify(`全库搜索失败：${err.message}`, 'error');
    } finally {
      if (mySeq === homeEntrySearchSeq) {
        state.homeEntrySearching = false;
        if (state.isOpen && state.view === 'home' && state.homeSearchScope === 'entry') {
          renderModalContent(false);
        }
      }
    }
  }

  async function jumpToHomeEntry(bookName, uid) {
    await openBook(bookName);
    const found = state.entries.find((item) => item.uid === uid);
    if (found) {
      state.selectedEntryUid = found.uid;
      const dKey = `${bookName}:${found.uid}`;
      const savedDraft = state.unsavedDrafts[dKey];
      state.singleDraftName = savedDraft ? savedDraft.name : found.name || '';
      state.singleDraftContent = savedDraft ? savedDraft.content : found.content || '';
      state.bookTab = 'replace';
      state.replaceSubTab = 'single';
      renderModalContent(false);
    }
  }

  // ===== v3.6.0: 预设三层智能匹配跨书复制/移动、文件夹拆新书/单导 JSON、绿灯模拟触发试跑器 =====
  function openPresetCopyModal(presetIds) {
    const bookData = getBookData(state.currentBook);
    const ids = Array.isArray(presetIds) ? presetIds : [];
    const list = (bookData.presets || []).filter((p) => ids.includes(p.id));
    if (!list.length) {
      notify('没有可复制的预设', 'warning');
      return;
    }
    refreshBooksLite();
    state.presetCopyModal = {
      presetIds: list.map((p) => p.id),
      title: list.length === 1 ? `预设「${list[0].name}」` : `全部 ${list.length} 套预设`,
      targetSearch: '',
      targetBooks: new Set(),
      deleteSource: false,
      running: false,
    };
    renderModalContent(true);
  }

  function mapPresetRulesThreeTier(srcEntries, srcRules, targetEntries) {
    const srcByUid = new Map(srcEntries.map((e) => [String(e.uid), e]));
    const targetByName = new Map();
    const targetByNormContent = new Map();
    for (const te of targetEntries) {
      const nm = (te.name || '').trim();
      if (nm && !targetByName.has(nm)) targetByName.set(nm, te);
      const norm = normalizeTextForCompare(te.content || '');
      if (norm && !targetByNormContent.has(norm)) targetByNormContent.set(norm, te);
    }
    const newRules = {};
    let byName = 0;
    let byContent = 0;
    let bySim = 0;
    let missed = 0;

    for (const [uidStr, ruleVal] of Object.entries(srcRules || {})) {
      const se = srcByUid.get(String(uidStr));
      if (!se) {
        // 兜底：若目标书存在相同 UID
        const sameUid = targetEntries.find((t) => String(t.uid) === String(uidStr));
        if (sameUid) {
          newRules[sameUid.uid] = ruleVal;
          byName++;
        } else {
          missed++;
        }
        continue;
      }
      const sName = (se.name || '').trim();
      const sNorm = normalizeTextForCompare(se.content || '');

      // 第一层：标题同名匹配
      if (sName && targetByName.has(sName)) {
        newRules[targetByName.get(sName).uid] = ruleVal;
        byName++;
        continue;
      }
      // 第二层：改名但正文完全一致匹配
      if (sNorm && targetByNormContent.has(sNorm)) {
        newRules[targetByNormContent.get(sNorm).uid] = ruleVal;
        byContent++;
        continue;
      }
      // 第三层：正文高相似度匹配（>= 0.65）
      let bestTarget = null;
      let bestScore = 0;
      if (sNorm.length >= 8) {
        for (const te of targetEntries) {
          if (te.uid in newRules) continue;
          const score = computeTextSimilarity(sNorm, te.content || '');
          if (score > bestScore) {
            bestScore = score;
            bestTarget = te;
          }
        }
      }
      if (bestTarget && bestScore >= 0.65) {
        newRules[bestTarget.uid] = ruleVal;
        bySim++;
      } else {
        missed++;
      }
    }
    return { newRules, byName, byContent, bySim, missed };
  }

  async function executePresetCopyToBooks() {
    const m = state.presetCopyModal;
    if (!m || m.running) return;
    const targets = Array.from(m.targetBooks).filter((b) => b && b !== state.currentBook);
    if (!targets.length) {
      notify('请先勾选至少一本目标世界书', 'warning');
      return;
    }
    const srcBook = state.currentBook;
    const srcBookData = getBookData(srcBook);
    const srcPresets = (srcBookData.presets || []).filter((p) => m.presetIds.includes(p.id));
    if (!srcPresets.length) return;

    m.running = true;
    renderModalContent(true);

    let totalName = 0;
    let totalContent = 0;
    let totalSim = 0;
    let okBooks = 0;

    try {
      for (const targetBook of targets) {
        const targetEntries = await WB.getEntries(targetBook);
        const targetData = getBookData(targetBook);
        for (const sp of srcPresets) {
          const mapped = mapPresetRulesThreeTier(state.entries, sp.rules || {}, targetEntries);
          totalName += mapped.byName;
          totalContent += mapped.byContent;
          totalSim += mapped.bySim;
          const baseName = sp.name || '未命名预设';
          const existsSame = targetData.presets.some((x) => x.name === baseName);
          targetData.presets.push({
            id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: existsSame ? `${baseName} (来自${srcBook})` : baseName,
            rules: mapped.newRules,
            masked: Boolean(sp.masked),
          });
        }
        okBooks++;
      }
      if (m.deleteSource) {
        const delSet = new Set(m.presetIds);
        srcBookData.presets = (srcBookData.presets || []).filter((p) => !delSet.has(p.id));
      }
      saveStore();
      state.presetCopyModal = null;
      const actionTxt = m.deleteSource ? '移动' : '复制';
      notify(
        `已${actionTxt} ${srcPresets.length} 套预设至 ${okBooks} 本书（命中：同名 ${totalName} / 同正文改名 ${totalContent} / 高相似 ${totalSim}）`,
        'success'
      );
      renderModalContent(true);
    } catch (err) {
      if (state.presetCopyModal) state.presetCopyModal.running = false;
      notify(`预设复制失败：${err.message}`, 'error');
      renderModalContent(true);
    }
  }

  function renderPresetCopyModal() {
    const m = state.presetCopyModal;
    if (!m) return '';
    const q = (m.targetSearch || '').trim().toLowerCase();
    const candidates = state.allNames
      .filter((n) => n !== state.currentBook && (!q || n.toLowerCase().includes(q)))
      .slice(0, 50);
    const selCount = m.targetBooks.size;
    return `
      <div class="nnwb-submodal-backdrop" data-action="close-preset-copy-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>📤 复制 / 移动 ${escapeHtml(m.title)}</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-preset-copy">✕</button>
          </div>
          <div class="nnwb-muted">采用三层智能匹配（同名 → 改名但正文一致 → 正文高相似），仅读取所选目标书，不扫描其他书。</div>
          <input type="text" class="nnwb-input" id="nnwb-preset-copy-search" placeholder="搜索目标世界书（最多显示前 50 本）..." value="${escapeHtml(
            m.targetSearch || ''
          )}" />
          <div class="nnwb-copy-targets" style="max-height:36vh; overflow-y:auto;">
            ${
              candidates.length === 0
                ? `<div class="nnwb-empty">没有匹配的目标世界书</div>`
                : candidates
                    .map((bName) => {
                      const checked = m.targetBooks.has(bName);
                      return `
                        <label class="nnwb-copy-target-item" style="cursor:pointer;">
                          <input type="checkbox" data-action="toggle-preset-copy-target" data-book="${escapeHtml(bName)}" ${
                            checked ? 'checked' : ''
                          } />
                          <span style="word-break:break-all;">📖 ${escapeHtml(bName)}</span>
                        </label>
                      `;
                    })
                    .join('')
            }
          </div>
          <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
            <input type="checkbox" id="nnwb-preset-copy-del-src" ${m.deleteSource ? 'checked' : ''} /> 复制完成后删除原书中的此预设（移动模式）
          </label>
          <div class="nnwb-toolbar" style="justify-content:flex-end;">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="close-preset-copy">取消</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="confirm-preset-copy" ${
              selCount === 0 || m.running ? 'disabled' : ''
            }>${m.running ? '智能匹配中...' : `⚡ ${m.deleteSource ? '移动' : '复制'}到所选（${selCount}）`}</button>
          </div>
        </div>
      </div>
    `;
  }

  function openFolderSplitModal(folderId) {
    const bookData = getBookData(state.currentBook);
    const f = (bookData.folders || []).find((x) => x.id === folderId);
    if (!f) return;
    const members = state.entries.filter((e) => (f.uids || []).includes(e.uid));
    if (!members.length) {
      notify('该文件夹内暂无条目', 'warning');
      return;
    }
    state.folderSplitModal = {
      folderId: f.id,
      folderName: f.name,
      count: members.length,
      newBookName: `${state.currentBook}-${f.name}`,
      removeFromSource: false,
      running: false,
    };
    renderModalContent(true);
  }

  function exportFolderAsJson(folderId, copyOnly = false) {
    const bookData = getBookData(state.currentBook);
    const f = (bookData.folders || []).find((x) => x.id === folderId);
    if (!f) return;
    const members = state.entries.filter((e) => (f.uids || []).includes(e.uid));
    if (!members.length) {
      notify('该文件夹内暂无条目', 'warning');
      return;
    }
    const jsonText = buildWorldbookJsonString(members);
    if (copyOnly) {
      copyTextToClipboard(jsonText).then((ok) =>
        notify(ok ? `已复制文件夹「${f.name}」的 JSON（${members.length} 条）` : '复制失败', ok ? 'success' : 'error')
      );
      return;
    }
    try {
      const BlobCtor = WIN.Blob || Blob;
      const UrlApi = WIN.URL || URL;
      const blob = new BlobCtor([jsonText], { type: 'application/json;charset=utf-8' });
      const url = UrlApi.createObjectURL(blob);
      const a = DOC.createElement('a');
      a.href = url;
      a.download = `${state.currentBook}_${f.name}.json`;
      a.style.display = 'none';
      DOC.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { a.remove(); } catch {}
        try { UrlApi.revokeObjectURL(url); } catch {}
      }, 15000);
      notify(`已导出文件夹「${f.name}」为 .json（${members.length} 条）`, 'success');
    } catch (err) {
      notify(`导出失败：${err.message}`, 'error');
    }
  }

  async function executeFolderSplitToNewBook() {
    const m = state.folderSplitModal;
    if (!m || m.running) return;
    const targetName = (m.newBookName || '').trim();
    if (!targetName) {
      notify('请输入新世界书名称', 'warning');
      return;
    }
    const th = getTH();
    if (typeof th.createWorldbook !== 'function') {
      notify('当前酒馆助手版本不支持 createWorldbook，请改用「导出 .json」后再导入', 'error');
      return;
    }
    const bookData = getBookData(state.currentBook);
    const f = (bookData.folders || []).find((x) => x.id === m.folderId);
    if (!f) return;
    const members = state.entries.filter((e) => (f.uids || []).includes(e.uid));
    if (!members.length) {
      notify('该文件夹内暂无条目', 'warning');
      return;
    }
    if (WB.getAllNames().includes(targetName)) {
      notify(`世界书「${targetName}」已存在，请换一个名称`, 'warning');
      return;
    }

    m.running = true;
    renderModalContent(true);
    try {
      const clonedEntries = members.map((e, idx) => {
        const c = JSON.parse(JSON.stringify(e));
        c.uid = idx;
        if ('id' in c) c.id = idx;
        return c;
      });
      const createdRes = await th.createWorldbook(targetName, clonedEntries);
      if (createdRes === false) throw new Error('酒馆返回创建世界书失败，已取消移除原条目');
      if (m.removeFromSource) {
        const rmSet = new Set(members.map((e) => e.uid));
        await WB.updateEntries(state.currentBook, (list) => list.filter((e) => !rmSet.has(e.uid)));
        f.uids = (f.uids || []).filter((uid) => !rmSet.has(uid));
        bookData.lockedUids = (bookData.lockedUids || []).filter((uid) => !rmSet.has(uid));
        (bookData.presets || []).forEach((p) => {
          if (p.rules) {
            rmSet.forEach((uid) => { delete p.rules[uid]; });
          }
        });
        saveStore();
        state.entries = await WB.getEntries(state.currentBook);
      }
      refreshBooksLite();
      state.folderSplitModal = null;
      notify(
        `已将文件夹「${f.name}」拆分为独立新世界书「${targetName}」（共 ${clonedEntries.length} 条）`,
        'success'
      );
      renderModalContent(true);
    } catch (err) {
      if (state.folderSplitModal) state.folderSplitModal.running = false;
      notify(`拆分新书失败：${err.message}`, 'error');
      renderModalContent(true);
    }
  }

  function renderFolderSplitModal() {
    const m = state.folderSplitModal;
    if (!m) return '';
    return `
      <div class="nnwb-submodal-backdrop" data-action="close-folder-split-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>🗂️ 文件夹独立拆新书 / 单导 JSON</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-folder-split">✕</button>
          </div>
          <div class="nnwb-muted">当前文件夹：<b>📁 ${escapeHtml(m.folderName)}</b>（共 ${m.count} 条条目）</div>
          <div class="nnwb-toolbar">
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="folder-export-json-dl">📦 单独导出 .json</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="folder-export-json-copy">📋 复制 JSON</button>
          </div>
          <div style="border-top:1px dashed var(--nn-border); padding-top:10px; display:flex; flex-direction:column; gap:8px;">
            <div class="nnwb-muted"><b>✨ 直接拆分为一本独立的新世界书：</b></div>
            <input type="text" class="nnwb-input" id="nnwb-folder-split-name" placeholder="输入新世界书名称..." value="${escapeHtml(
              m.newBookName || ''
            )}" />
            <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="checkbox" id="nnwb-folder-split-rm" ${m.removeFromSource ? 'checked' : ''} /> 拆分成功后从原世界书移除这些条目（不勾则原书保留一份）
            </label>
            <div class="nnwb-toolbar" style="justify-content:flex-end;">
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="close-folder-split">取消</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="confirm-folder-split" ${
                m.running ? 'disabled' : ''
              }>${m.running ? '创建中...' : '✨ 创建独立新世界书'}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function runGreenTriggerSimulation(sampleText) {
    const raw = String(sampleText || '');
    const lower = raw.toLowerCase();
    const constantHits = [];
    const greenHits = [];

    for (const e of state.entries) {
      if (!e.enabled) continue;
      const st = getEntryStrategyType(e);
      if (st === 'constant') {
        constantHits.push({ entry: e, tokens: estimateTokens(e.content || '') });
      } else if (st === 'selective') {
        const keys = Array.isArray(e.strategy?.keys) ? e.strategy.keys : [];
        const matchedKeys = [];
        for (const k of keys) {
          const ks = String(k || '').trim();
          if (!ks) continue;
          // 支持正则 /pattern/flags 或普通不区分大小写匹配
          if (ks.startsWith('/') && ks.lastIndexOf('/') > 0) {
            try {
              const lastSlash = ks.lastIndexOf('/');
              const re = new RegExp(ks.slice(1, lastSlash), ks.slice(lastSlash + 1) || 'i');
              if (re.test(raw)) matchedKeys.push(ks);
            } catch {
              if (lower.includes(ks.toLowerCase())) matchedKeys.push(ks);
            }
          } else if (lower.includes(ks.toLowerCase())) {
            matchedKeys.push(ks);
          }
        }
        if (matchedKeys.length > 0) {
          greenHits.push({
            entry: e,
            matchedKeys,
            tokens: estimateTokens(e.content || ''),
          });
        }
      }
    }

    const blueTokens = constantHits.reduce((s, x) => s + x.tokens, 0);
    const greenTokens = greenHits.reduce((s, x) => s + x.tokens, 0);
    return {
      constantHits,
      greenHits,
      blueTokens,
      greenTokens,
      totalTokens: blueTokens + greenTokens,
    };
  }

  function fillGreenSimFromRecentChat() {
    try {
      const ctx = getSTContext();
      const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
      const recent = chat
        .slice(-5)
        .map((m) => String(m?.mes || '').trim())
        .filter(Boolean)
        .join('\n\n');
      if (!recent) {
        notify('当前聊天暂无可读取的消息', 'warning');
        return;
      }
      if (!state.greenSimModal) state.greenSimModal = { text: '' };
      state.greenSimModal.text = recent;
      renderModalContent(true);
      notify(`已载入当前聊天最近 ${Math.min(5, chat.length)} 条消息`, 'success');
    } catch (err) {
      notify(`读取最近聊天失败：${err.message}`, 'error');
    }
  }


  // ==================== v3.8.2: 主页新建世界书 ====================
  function getCurrentCharBindSupport() {
    const th = getTH();
    const ctx = getSTContext();
    let charName = '';
    try {
      const idx = ctx?.characterId;
      if (idx != null && Array.isArray(ctx?.characters) && ctx.characters[idx]) {
        charName = String(ctx.characters[idx].name || '').trim();
      }
      if (!charName && ctx?.name2) charName = String(ctx.name2).trim();
    } catch {
      // ignore
    }
    const canRebind = typeof th.rebindCharWorldbooks === 'function';
    return { hasChar: Boolean(charName), charName, canRebind };
  }

  function openNewBookModal() {
    refreshBooksLite();
    state.newBookModal = {
      name: '',
      mode: 'blank',
      setGlobal: false,
      addFavorite: false,
      bindChar: false,
      submitting: false,
    };
    renderModalContent(true);
    setTimeout(() => {
      try {
        DOC.getElementById('nnwb-new-book-name')?.focus();
      } catch {}
    }, 30);
  }

  function closeNewBookModal() {
    if (state.newBookModal?.submitting) return;
    state.newBookModal = null;
    renderModalContent(true);
  }

  async function executeCreateNewBook() {
    const m = state.newBookModal;
    if (!m || m.submitting) return;
    const name = String(m.name || '').trim();
    if (!name) {
      notify('请先输入新世界书名称', 'warning');
      return;
    }
    const latestAll = WB.getAllNames();
    if (latestAll.includes(name) || state.allNames.includes(name)) {
      notify(`世界书「${name}」已存在，请换一个名称以避免覆盖`, 'warning');
      return;
    }

    m.submitting = true;
    renderModalContent(true);
    try {
      await WB.createBook(name, [], { overwrite: false });

      if (m.setGlobal) {
        try {
          const curGlobal = WB.getGlobalNames();
          if (!curGlobal.includes(name)) {
            await WB.setGlobalNames([...curGlobal, name]);
          }
        } catch (globErr) {
          notify(`新书已建好，但设为全局开启失败：${globErr.message || globErr}`, 'warning');
        }
      }

      if (m.addFavorite) {
        if (!Array.isArray(state.store.favorites)) state.store.favorites = [];
        if (!state.store.favorites.includes(name)) {
          state.store.favorites.push(name);
          saveStore();
        }
      }

      if (m.bindChar) {
        const th = getTH();
        const { hasChar, canRebind } = getCurrentCharBindSupport();
        if (hasChar && canRebind) {
          try {
            const curCharWb =
              typeof th.getCharWorldbookNames === 'function'
                ? th.getCharWorldbookNames('current') || {}
                : {};
            const primary = curCharWb.primary || '';
            const additional = Array.isArray(curCharWb.additional) ? curCharWb.additional.slice() : [];
            if (!primary) {
              await th.rebindCharWorldbooks('current', { primary: name, additional });
            } else if (primary !== name && !additional.includes(name)) {
              additional.push(name);
              await th.rebindCharWorldbooks('current', { primary, additional });
            }
          } catch (bindErr) {
            notify(`新书已建好，但绑定当前角色失败：${bindErr.message || bindErr}`, 'warning');
          }
        } else {
          notify('新书已建好，当前酒馆助手版本不支持自动绑定角色，请在酒馆内手动勾选绑定', 'info');
        }
      }

      const openBatchAfter = m.mode === 'batch';
      state.newBookModal = null;
      refreshBooksLite();
      notify(`已新建世界书「${name}」`, 'success');
      await openBook(name, 'entries');
      if (openBatchAfter) {
        startBatchCreate();
      }
    } catch (err) {
      if (state.newBookModal) state.newBookModal.submitting = false;
      notify(`新建世界书失败：${err.message || err}`, 'error');
      renderModalContent(true);
    }
  }

  function renderNewBookModal() {
    const m = state.newBookModal;
    if (!m) return '';
    const trimmed = String(m.name || '').trim();
    const isDup = Boolean(trimmed && state.allNames.includes(trimmed));
    const charInfo = getCurrentCharBindSupport();

    return `
      <div class="nnwb-submodal-backdrop" data-action="close-new-book-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true" style="max-height: 86dvh; overflow-y: auto; -webkit-overflow-scrolling: touch;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>＋ 新建世界书</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-new-book" ${
              m.submitting ? 'disabled' : ''
            }>✕</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label class="nnwb-muted" for="nnwb-new-book-name"><b>世界书名称（必填）</b></label>
            <input type="text" class="nnwb-input" id="nnwb-new-book-name" placeholder="例如：校园日常设定集 / 某角色专属世界书" value="${escapeHtml(
              m.name || ''
            )}" />
            <div id="nnwb-new-book-dup-warn" class="nnwb-muted" style="color:var(--nn-danger, #e55353); font-size:12px; display:${
              isDup ? 'block' : 'none'
            };">⚠️ 已存在同名世界书，请更换名称防止误覆盖</div>
          </div>

          <div style="display:flex; flex-direction:column; gap:6px;">
            <div class="nnwb-muted"><b>初始内容模式</b></div>
            <div class="nnwb-pills">
              <button type="button" class="nnwb-pill ${m.mode === 'blank' ? 'active' : ''}" data-action="new-book-mode" data-val="blank">📄 新建空白世界书</button>
              <button type="button" class="nnwb-pill ${m.mode === 'batch' ? 'active' : ''}" data-action="new-book-mode" data-val="batch">🧩 创建并立刻打开「批量粘贴拆条」</button>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            <div class="nnwb-muted"><b>创建后快捷选项</b></div>
            <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="checkbox" id="nnwb-new-book-global" ${m.setGlobal ? 'checked' : ''} /> 🌐 设为全局开启
            </label>
            <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="checkbox" id="nnwb-new-book-fav" ${m.addFavorite ? 'checked' : ''} /> ⭐ 加入常用收藏
            </label>
            ${
              charInfo.hasChar
                ? `<label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
                    <input type="checkbox" id="nnwb-new-book-bind-char" ${m.bindChar ? 'checked' : ''} /> 🎭 绑定到当前角色（${escapeHtml(
                      charInfo.charName
                    )}）${charInfo.canRebind ? '' : '（当前版本可能需手动）'}
                  </label>`
                : ''
            }
          </div>

          <div class="nnwb-toolbar" style="justify-content:flex-end; margin-top:4px;">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="close-new-book" ${
              m.submitting ? 'disabled' : ''
            }>取消</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" id="nnwb-new-book-submit" data-action="submit-new-book" ${
              !trimmed || isDup || m.submitting ? 'disabled' : ''
            }>${m.submitting ? '创建中...' : '✅ 确认新建'}</button>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== v3.8.2: 轻量 AI 智能生成精准绿灯触发词 ====================
  const AI_GENERIC_VERB_BLACKLIST = new Set([
    '吃', '喝', '看', '笑', '走', '说', '讲', '问', '答', '拿', '给', '来', '去',
    '坐', '站', '躺', '想', '觉得', '知道', '看见', '听到', '看着', '说道', '起身',
    '转身', '点头', '摇头', '说着', '走来', '走去', '拿起', '放下', '打开', '关闭',
    '进入', '离开', '回头', '抬头', '低头', '开口', '闭嘴', '微笑', '大笑', '冷笑',
    '轻笑', '叹气', '眨眼', '皱眉',
  ]);

  const AI_STRICT_BROAD_EXTRA = new Set([
    '他', '她', '它', '我', '你', '您', '我们', '你们', '他们', '她们', '大家',
    '自己', '别人', '对方', '手机', '房间', '晚上', '今天', '明天', '昨天',
    '早上', '中午', '下午', '时候', '开心', '生气', '难过', '高兴', '东西',
    '地方', '问题', '事情', '{{user}}', '{{char}}', 'user', 'char',
  ]);

  function abortActiveAiKeyGeneration() {
    if (activeAiKeyAbortController) {
      try {
        activeAiKeyAbortController.abort();
      } catch {}
      activeAiKeyAbortController = null;
    }
    if (state.aiKeyModal && state.aiKeyModal.running) {
      state.aiKeyModal.aborted = true;
      state.aiKeyModal.running = false;
    }
  }

  function sanitizeApiErrorText(rawMsg, secretKey = '') {
    let text = String(rawMsg || '未知错误');
    if (secretKey && secretKey.length >= 4) {
      text = text.split(secretKey).join('[已脱敏]');
    }
    text = text
      .replace(/Bearer\s+[A-Za-z0-9._\-+/=]{6,}/gi, 'Bearer [已脱敏]')
      .replace(/\b(sk|pk|rk|api|key)[-_][A-Za-z0-9._\-]{8,}/gi, '[已脱敏]')
      .replace(/([?&](?:key|api_key|apikey|token|access_token)=)[^&\s]+/gi, '$1[已脱敏]');
    return text.slice(0, 220);
  }

  function extractSharedApiPoolRaw() {
    try {
      const raw = WIN.localStorage.getItem(SHARED_APIS_KEY);
      if (!raw) return { list: [], deletedSet: new Set(), activeCustomApiId: '' };
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.apis)
        ? parsed.apis
        : Array.isArray(parsed?.list)
        ? parsed.list
        : [];
      const deletedSet = new Set();
      if (Array.isArray(parsed?.deletedIds)) {
        parsed.deletedIds.forEach((d) => {
          if (d != null) deletedSet.add(String(d));
        });
      } else if (parsed?.deletedIds && typeof parsed.deletedIds === 'object') {
        Object.keys(parsed.deletedIds).forEach((k) => {
          if (parsed.deletedIds[k]) deletedSet.add(String(k));
        });
      }
      const activeCustomApiId =
        parsed && typeof parsed === 'object' && parsed.activeCustomApiId
          ? String(parsed.activeCustomApiId)
          : '';
      return { list, deletedSet, activeCustomApiId };
    } catch {
      return { list: [], deletedSet: new Set(), activeCustomApiId: '' };
    }
  }

  // 只读列举共享副 API 池的元数据（严禁将 apiKey 存入 state/备份）
  function listSharedApiOptionsSafe() {
    const out = [];
    const { list, deletedSet } = extractSharedApiPoolRaw();
    list.forEach((item, idx) => {
      if (!item || typeof item !== 'object') return;
      const url = String(item.url || item.endpoint || item.baseUrl || '').trim();
      if (!url) return;
      const id = String(item.id || `idx_${idx}`);
      if (deletedSet.has(id)) return;
      const model = String(item.model || item.modelName || '').trim();
      const name = String(item.name || item.label || model || `副 API #${idx + 1}`).trim();
      out.push({ id, name, model });
    });
    return out;
  }

  // 仅在发请求瞬间按需读取选中副 API 的临时凭证，用完即弃
  function readTransientSharedApiCred(sourceId) {
    const { list, deletedSet } = extractSharedApiPoolRaw();
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      const id = String(item.id || `idx_${i}`);
      if (deletedSet.has(id)) continue;
      if (id === sourceId) {
        return {
          url: String(item.url || item.endpoint || item.baseUrl || '').trim(),
          model: String(item.model || item.modelName || '').trim(),
          apiKey: String(item.apiKey || item.key || item.api_key || '').trim(),
        };
      }
    }
    return null;
  }

  function normalizeChatCompletionsUrl(rawUrl) {
    const clean = String(rawUrl || '').trim().replace(/\/+$/, '');
    if (!clean) return '';
    if (/\/chat\/completions$/i.test(clean)) return clean;
    try {
      const u = new URL(clean);
      const path = (u.pathname || '').replace(/\/+$/, '');
      if (!path) return `${clean}/v1/chat/completions`;
      return `${clean}/chat/completions`;
    } catch {
      if (/\/v\d+(?:beta\d*)?$/i.test(clean)) return `${clean}/chat/completions`;
      return `${clean}/chat/completions`;
    }
  }

  function postFilterGreenKeywords(rawOutput, opts = {}) {
    const filterVerbs = opts.filterVerbs !== false;
    const strictNoBroad = opts.strictNoBroad !== false;
    const cleaned = String(rawOutput || '')
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/<think>[\s\S]*$/gi, '')
      .replace(/```[\s\S]*?```/g, (m) => m.replace(/```[a-zA-Z]*\n?|```/g, ''))
      .replace(/^[\s\S]*?(?:关键词|触发词|结果)[：:]\s*/i, '')
      .trim();

    const cleanToken = (s) =>
      String(s || '')
        .trim()
        .replace(/^(?:\d+[\.\)、]|[-•*·])\s*/, '')
        .trim()
        .replace(/^["'“”‘’《》【】\[\]()（）<>]+|["'“”‘’《》【】\[\]()（）<>]+$/g, '')
        .trim();

    let rawParts = null;
    if (/^\[[\s\S]*\]$/.test(cleaned)) {
      try {
        const arr = JSON.parse(cleaned.replace(/,\s*\]/g, ']'));
        if (Array.isArray(arr)) {
          rawParts = arr.map((x) => (typeof x === 'string' || typeof x === 'number' ? String(x) : ''));
        }
      } catch {
        // fallback to delimiter split
      }
    }
    if (!rawParts) {
      rawParts = cleaned.split(/[,，、\n;；|｜]+/);
    }
    const parts = rawParts.map(cleanToken).filter(Boolean);

    const seen = new Set();
    const result = [];
    for (const k of parts) {
      const lower = k.toLowerCase();
      const isGenericVerb = AI_GENERIC_VERB_BLACKLIST.has(k);
      if (strictNoBroad) {
        if (Array.from(k).length <= 1) continue;
        if (/\{\{\s*(user|char)\s*\}\}/i.test(k)) continue;
        if (!(!filterVerbs && isGenericVerb)) {
          if (AI_STRICT_BROAD_EXTRA.has(k) || AI_STRICT_BROAD_EXTRA.has(lower)) continue;
          if (BROAD_GREEN_BLACKLIST.has(k) || BROAD_GREEN_BLACKLIST.has(lower)) continue;
        }
      }
      if (filterVerbs && isGenericVerb) continue;
      if (!seen.has(lower)) {
        seen.add(lower);
        result.push(k);
      }
      if (result.length >= 12) break;
    }
    return result;
  }

  function buildAiKeywordPrompts(entry, opts = {}) {
    const filterVerbs = opts.filterVerbs !== false;
    const npcAliases = opts.npcAliases !== false;
    const strictNoBroad = opts.strictNoBroad !== false;
    const rules = [
      '你是 SillyTavern 世界书绿灯触发词专家。请根据下方条目名称与正文，提取 4–10 个高命中、低误触发的精准关键词。',
      '输出格式要求：仅输出以英文逗号分隔的关键词纯列表（例如：林知夏, 知夏, 夏夏, 学姐, 画室），禁止输出编号、解释、前缀或多余文字。',
    ];
    if (filterVerbs) {
      rules.push(
        '【过滤高频泛动词】严禁输出无区分度的日常泛动词（如：吃、喝、看、笑、走、说、讲、问、答、拿、给、来、去、坐、站、躺、想、觉得、知道、看见、听到、点头、摇头等）；但保留具有明确场景触发意义的动宾短语（如：弹钢琴、抽烟、看电影、做饭、下雨、接吻）。'
      );
    } else {
      rules.push('【动词规则】可根据剧情需要，适当包含有助于触发该条目的动词或动作词。');
    }
    if (npcAliases) {
      rules.push(
        '【NPC 称呼/外号补全】若条目涉及人物/NPC，务必从多维度覆盖：全名、姓氏/小名/外号/英文名、与主角的关系称呼（如哥哥/室友/老板/学长/前男友/房东等）、标志性身份或专属常驻地点，避免聊天只叫外号或称呼时漏触发。'
      );
    }
    if (strictNoBroad) {
      rules.push(
        '【严禁单字与泛词】严禁输出任何单字词、人称代词（他/她/我/你/我们/他们）、{{user}}、{{char}}，以及高频日常泛词（如手机、房间、晚上、今天、开心、生气等）。'
      );
    }
    const existingKeys = Array.isArray(entry?.strategy?.keys)
      ? entry.strategy.keys.filter(Boolean).join(', ')
      : '';
    const snippet = String(entry?.content || '').trim().slice(0, 1800);
    const userMsg = [
      `条目名称：${entry?.name || '(未命名)'}`,
      existingKeys ? `原有关键词：${existingKeys}` : '',
      `条目正文：\n${snippet || '(正文为空)'}`,
    ]
      .filter(Boolean)
      .join('\n');
    return { systemPrompt: rules.join('\n'), userPrompt: userMsg };
  }

  async function requestAiKeywordsSingle(entry, opts, sourceId, signal) {
    const { systemPrompt, userPrompt } = buildAiKeywordPrompts(entry, opts);
    if (signal?.aborted) {
      const err = new Error('已停止');
      err.name = 'AbortError';
      throw err;
    }

    if (sourceId === '__main__') {
      const th = getTH();
      if (typeof th.generateRaw !== 'function') {
        throw new Error('未检测到酒馆主 API（TavernHelper.generateRaw），请在下拉框中选择共享副 API');
      }
      const genId = `nnwb_aikey_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      let onAbort = null;
      try {
        const genPromise = Promise.resolve(
          th.generateRaw({
            generation_id: genId,
            should_stream: false,
            should_silence: true,
            ordered_prompts: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          })
        );
        genPromise.catch(() => {});
        if (!signal) {
          const out = await genPromise;
          return typeof out === 'string' ? out : String(out?.text || out?.content || '');
        }
        const abortPromise = new Promise((_, reject) => {
          onAbort = () => {
            if (typeof th.stopGenerationById === 'function') {
              try {
                th.stopGenerationById(genId);
              } catch {}
            }
            const e = new Error('已停止');
            e.name = 'AbortError';
            reject(e);
          };
          if (signal.aborted) {
            onAbort();
          } else {
            signal.addEventListener('abort', onAbort, { once: true });
          }
        });
        const out = await Promise.race([genPromise, abortPromise]);
        return typeof out === 'string' ? out : String(out?.text || out?.content || '');
      } finally {
        if (signal && onAbort) {
          try {
            signal.removeEventListener('abort', onAbort);
          } catch {}
        }
      }
    }

    const cred = readTransientSharedApiCred(sourceId);
    if (!cred || !cred.url) {
      throw new Error('未找到所选副 API 配置（请检查全家桶共享 API 池）');
    }
    const endpoint = normalizeChatCompletionsUrl(cred.url);
    const headers = { 'Content-Type': 'application/json' };
    if (cred.apiKey) headers.Authorization = `Bearer ${cred.apiKey}`;
    const body = JSON.stringify({
      model: cred.model || undefined,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      stream: false,
    });
    const fetchFn = WIN.fetch || fetch;
    const reqCtrl = new AbortController();
    let timedOut = false;
    const onExtAbort = () => {
      try {
        reqCtrl.abort();
      } catch {}
    };
    if (signal) {
      if (signal.aborted) {
        onExtAbort();
      } else {
        signal.addEventListener('abort', onExtAbort, { once: true });
      }
    }
    const timeoutId = setTimeout(() => {
      timedOut = true;
      try {
        reqCtrl.abort();
      } catch {}
    }, 45000);

    try {
      let resp;
      try {
        resp = await fetchFn(endpoint, { method: 'POST', headers, body, signal: reqCtrl.signal });
      } catch (netErr) {
        if (signal?.aborted) {
          const ae = new Error('已停止');
          ae.name = 'AbortError';
          throw ae;
        }
        if (timedOut) {
          throw new Error('请求超时（45 秒无响应），请检查副 API 状态或稍后重试');
        }
        if (netErr?.name === 'AbortError') {
          const ae = new Error('已停止');
          ae.name = 'AbortError';
          throw ae;
        }
        throw new Error(sanitizeApiErrorText(netErr?.message || netErr, cred.apiKey));
      }
      if (!resp.ok) {
        let errBody = '';
        try {
          errBody = await resp.text();
        } catch {}
        throw new Error(
          `HTTP ${resp.status}：${sanitizeApiErrorText(errBody || resp.statusText, cred.apiKey)}`
        );
      }
      let data;
      try {
        if (typeof resp.text === 'function') {
          const rawText = await resp.text();
          data = JSON.parse(rawText);
        } else {
          data = await resp.json();
        }
      } catch (parseErr) {
        throw new Error(
          `接口返回非 JSON 内容（请检查副 API 地址或中转状态）：${sanitizeApiErrorText(
            parseErr?.message || parseErr,
            cred.apiKey
          )}`
        );
      }
      const msgContent = data?.choices?.[0]?.message?.content;
      let text = '';
      if (Array.isArray(msgContent)) {
        text = msgContent
          .map((part) => (typeof part === 'string' ? part : String(part?.text || '')))
          .join('');
      } else if (msgContent != null) {
        text = String(msgContent);
      } else {
        text = String(
          data?.choices?.[0]?.text ??
            data?.content?.[0]?.text ??
            data?.text ??
            ''
        );
      }
      return text;
    } finally {
      clearTimeout(timeoutId);
      if (signal) {
        try {
          signal.removeEventListener('abort', onExtAbort);
        } catch {}
      }
    }
  }

  function openAiKeyModalForEntries(entriesList) {
    if (!Array.isArray(entriesList) || entriesList.length === 0) {
      notify('没有可生成关键词的条目', 'warning');
      return;
    }
    abortActiveAiKeyGeneration();
    const sharedApis = listSharedApiOptionsSafe();
    const { activeCustomApiId } = extractSharedApiPoolRaw();
    const prefs = state.aiKeyPrefs || {};
    let defaultSource = prefs.sourceId || '';
    const validIds = new Set(['__main__', ...sharedApis.map((a) => a.id)]);
    if (!validIds.has(defaultSource)) {
      if (activeCustomApiId && validIds.has(activeCustomApiId)) {
        defaultSource = activeCustomApiId;
      } else {
        defaultSource = sharedApis.length > 0 ? sharedApis[0].id : '__main__';
      }
    }
    state.aiKeyModal = {
      bookName: state.currentBook,
      sourceId: defaultSource,
      sharedApis,
      filterVerbs: prefs.filterVerbs !== false,
      npcAliases: prefs.npcAliases !== false,
      strictNoBroad: prefs.strictNoBroad !== false,
      writeMode: prefs.writeMode === 'replace' ? 'replace' : 'append',
      running: false,
      saving: false,
      aborted: false,
      doneCount: 0,
      items: entriesList.map((e) => ({
        uid: e.uid,
        name: e.name || `(UID ${e.uid})`,
        oldKeys: Array.isArray(e?.strategy?.keys)
          ? e.strategy.keys.map((k) => String(k).trim()).filter(Boolean)
          : [],
        generatedText: '',
        checked: true,
        status: 'pending', // 'pending' | 'running' | 'done' | 'error' | 'stopped'
        error: '',
      })),
    };
    renderModalContent(true);
  }

  function openAiKeyModalSingle(uid) {
    const entry = state.entries.find((e) => e.uid === uid);
    if (!entry) return;
    openAiKeyModalForEntries([entry]);
  }

  function openAiKeyModalBatch() {
    const selected = state.entries.filter((e) => state.batchSelectedUids.has(e.uid));
    if (selected.length === 0) {
      notify('请先勾选至少一条条目', 'warning');
      return;
    }
    const greenEntries = selected.filter((e) => getEntryStrategyType(e) === 'selective');
    if (greenEntries.length === 0) {
      notify('已选条目中没有🟢绿灯条目（请先勾选绿灯条目，或先点「🟢 绿灯」切换灯态）', 'warning');
      return;
    }
    const skipped = selected.length - greenEntries.length;
    if (skipped > 0) {
      notify(`已自动跳过 ${skipped} 条非绿灯条目，将为 ${greenEntries.length} 条🟢绿灯条目生成关键词`, 'info');
    }
    openAiKeyModalForEntries(greenEntries);
  }

  function closeAiKeyModal() {
    abortActiveAiKeyGeneration();
    state.aiKeyModal = null;
    renderModalContent(true);
  }

  async function runAiKeyGeneration() {
    const m = state.aiKeyModal;
    if (!m || m.running) return;
    const targets = m.items.filter((it) => it.checked);
    if (targets.length === 0) {
      notify('请至少勾选一条要生成的条目', 'warning');
      return;
    }

    state.aiKeyPrefs = {
      sourceId: m.sourceId,
      filterVerbs: m.filterVerbs,
      npcAliases: m.npcAliases,
      strictNoBroad: m.strictNoBroad,
      writeMode: m.writeMode,
    };

    const controller = new AbortController();
    activeAiKeyAbortController = controller;
    m.running = true;
    m.aborted = false;
    m.doneCount = 0;
    targets.forEach((it) => {
      it.status = 'pending';
      it.error = '';
    });
    renderModalContent(true);

    const opts = {
      filterVerbs: m.filterVerbs,
      npcAliases: m.npcAliases,
      strictNoBroad: m.strictNoBroad,
    };

    try {
      for (const it of targets) {
        if (controller.signal.aborted || !state.aiKeyModal || state.aiKeyModal !== m) {
          it.status = 'stopped';
          break;
        }
        const entry = state.entries.find((e) => e.uid === it.uid);
        if (!entry) {
          it.status = 'error';
          it.error = '条目已不存在';
          m.doneCount++;
          continue;
        }
        it.status = 'running';
        renderModalContent(true);
        try {
          const raw = await requestAiKeywordsSingle(entry, opts, m.sourceId, controller.signal);
          const filtered = postFilterGreenKeywords(raw, opts);
          it.generatedText = filtered.join(', ');
          it.status = 'done';
          it.error = filtered.length === 0 ? '未提取到有效词，可手填或取消泛词过滤重试' : '';
        } catch (err) {
          if (err?.name === 'AbortError' || controller.signal.aborted) {
            it.status = 'stopped';
            m.aborted = true;
            break;
          }
          it.status = 'error';
          it.error = sanitizeApiErrorText(err?.message || err);
        }
        m.doneCount++;
        if (state.aiKeyModal === m) renderModalContent(true);
      }
    } finally {
      if (activeAiKeyAbortController === controller) {
        activeAiKeyAbortController = null;
        if (state.aiKeyModal === m) {
          m.running = false;
          renderModalContent(true);
        }
      }
    }
  }

  async function applyAiKeywordsToBook() {
    const m = state.aiKeyModal;
    if (!m || m.running || m.saving) return;
    const bookName = m.bookName || state.currentBook;
    if (!bookName) return;

    const updates = new Map();
    for (const it of m.items) {
      if (!it.checked) continue;
      const newList = String(it.generatedText || '')
        .split(/[,，、\n;；]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (newList.length === 0) continue;
      updates.set(it.uid, newList);
    }

    if (updates.size === 0) {
      notify('没有可写回的关键词（请先点击生成，或在输入框中填写关键词）', 'warning');
      return;
    }

    m.saving = true;
    renderModalContent(true);
    try {
      await flushEntryPatches();
      await WB.updateEntries(bookName, (list) =>
        list.map((e) => {
          if (!updates.has(e.uid)) return e;
          const genList = updates.get(e.uid);
          const oldList = Array.isArray(e?.strategy?.keys)
            ? e.strategy.keys.map((k) => String(k).trim()).filter(Boolean)
            : [];
          let finalKeys;
          if (m.writeMode === 'replace') {
            finalKeys = Array.from(new Set(genList));
          } else {
            const seen = new Set();
            finalKeys = [];
            for (const k of [...oldList, ...genList]) {
              const lk = k.toLowerCase();
              if (!seen.has(lk)) {
                seen.add(lk);
                finalKeys.push(k);
              }
            }
          }
          return {
            ...e,
            strategy: { ...(e.strategy || {}), keys: finalKeys },
            key: finalKeys,
            keys: finalKeys,
          };
        })
      );
      state.aiKeyModal = null;
      notify(`已写回 ${updates.size} 条绿灯关键词`, 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      if (state.aiKeyModal === m) {
        m.saving = false;
        renderModalContent(true);
      }
      notify(`写回失败：${err.message || err}`, 'error');
    }
  }


  // ===== 🩺 0-Token 本地世界书体检 =====
  function runBookHealthCheck(entries) {
    const list = Array.isArray(entries) ? entries : [];
    const missingGreenKeys = [];
    const greenPrimaryMap = new Map();
    const titleMap = new Map();
    const emptyContents = [];
    const constantEntries = [];
    let constantTokens = 0;

    for (const e of list) {
      if (!e) continue;
      const isEnabled = Boolean(e.enabled);
      const type = e.type || (e.constant ? 'constant' : 'selective');
      const keys = Array.isArray(e.keys) ? e.keys.map((k) => String(k || '').trim()).filter(Boolean) : [];
      const title = String(e.name || '').trim();
      const content = String(e.content || '').trim();

      if (isEnabled && type === 'selective') {
        if (keys.length === 0) {
          missingGreenKeys.push(e);
        } else {
          const primary = keys[0].toLowerCase();
          if (!greenPrimaryMap.has(primary)) greenPrimaryMap.set(primary, { key: keys[0], entries: [] });
          greenPrimaryMap.get(primary).entries.push(e);
        }
      }

      if (isEnabled && type === 'constant') {
        const tok = estimateTokens(content);
        constantTokens += tok;
        constantEntries.push({ entry: e, tokens: tok });
      }

      if (title) {
        if (!titleMap.has(title)) titleMap.set(title, []);
        titleMap.get(title).push(e);
      }

      if (!content) {
        emptyContents.push(e);
      }
    }

    const conflictGreenKeys = [];
    for (const group of greenPrimaryMap.values()) {
      if (group.entries.length >= 2) conflictGreenKeys.push(group);
    }

    const dupTitles = [];
    for (const [title, arr] of titleMap.entries()) {
      if (arr.length >= 2) dupTitles.push({ title, entries: arr });
    }

    constantEntries.sort((a, b) => b.tokens - a.tokens);

    return {
      missingGreenKeys,
      conflictGreenKeys,
      dupTitles,
      emptyContents,
      constantEntries,
      constantTokens,
      constantOverLimit: constantTokens > 3000,
    };
  }

  function renderHealthCheckModal() {
    if (!state.healthCheckModal) return '';
    const r = runBookHealthCheck(state.entries);
    const totalIssues =
      r.missingGreenKeys.length +
      r.conflictGreenKeys.length +
      r.dupTitles.length +
      r.emptyContents.length +
      (r.constantOverLimit ? 1 : 0);

    const renderEntryRow = (e, extraNote = '') => `
      <div class="nnwb-health-item">
        <div style="min-width:0; flex:1; display:flex; flex-direction:column; gap:2px;">
          <div style="font-size:12.5px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
            e.name || `条目 #${e.uid}`
          )}</div>
          <div class="nnwb-muted" style="font-size:11px;">${e.enabled ? '已开启' : '已关闭'}${extraNote ? ` · ${escapeHtml(extraNote)}` : ''}</div>
        </div>
        <div style="display:flex; gap:5px; flex-shrink:0;">
          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="health-jump-entry" data-uid="${e.uid}">📍 定位编辑</button>
          ${
            e.enabled
              ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="health-disable-entry" data-uid="${e.uid}">关闭</button>`
              : ''
          }
        </div>
      </div>
    `;

    return `
      <div class="nnwb-submodal-backdrop" data-action="close-health-check-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true" style="max-height: 86dvh; overflow-y: auto; -webkit-overflow-scrolling: touch;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>🩺 世界书本地体检（0 Token）</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-health-check">✕</button>
          </div>
          <div class="nnwb-muted" style="font-size:12px;">
            当前书「<b>${escapeHtml(state.currentBook || '')}</b>」共 ${state.entries.length} 条 · ${
              totalIssues === 0 ? '✅ 未发现异常，状态非常健康！' : `发现 <b>${totalIssues}</b> 处可优化项`
            }
          </div>

          <div class="nnwb-card" style="padding:10px; gap:6px; ${
            r.constantOverLimit ? 'border-color: #f59e0b; background: rgba(245, 158, 11, 0.12);' : ''
          }">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <strong>📊 蓝灯常驻 Token 预警</strong>
              <span style="font-weight:700; color:${r.constantOverLimit ? '#f59e0b' : 'var(--nn-accent)'};">~${r.constantTokens} tok</span>
            </div>
            <div class="nnwb-muted" style="font-size:11.5px;">
              当前已开启蓝灯共 ${r.constantEntries.length} 条${
                r.constantOverLimit ? '，⚠️ 已超过 3000 tok 警戒线，建议关闭部分非必驻条目或改绿灯防上下文爆表' : '（在 3000 tok 安全线内）'
              }
            </div>
            ${
              r.constantOverLimit && r.constantEntries.length > 0
                ? `<div class="nnwb-health-list">${r.constantEntries
                    .slice(0, 8)
                    .map((item) => renderEntryRow(item.entry, `约 ${item.tokens} tok`))
                    .join('')}</div>`
                : ''
            }
          </div>

          <div class="nnwb-card" style="padding:10px; gap:6px;">
            <strong>🔴 绿灯漏填关键词（${r.missingGreenKeys.length}）</strong>
            <div class="nnwb-muted" style="font-size:11.5px;">已开启但关键词为空的绿灯条目，永远不会被触发</div>
            ${
              r.missingGreenKeys.length === 0
                ? `<div class="nnwb-muted" style="font-size:12px;">✅ 全部正常</div>`
                : `<div class="nnwb-health-list">${r.missingGreenKeys.map((e) => renderEntryRow(e, '绿灯 · 无关键词')).join('')}</div>`
            }
          </div>

          <div class="nnwb-card" style="padding:10px; gap:6px;">
            <strong>🟡 绿灯关键词冲突（${r.conflictGreenKeys.length} 组）</strong>
            <div class="nnwb-muted" style="font-size:11.5px;">多条已开启绿灯共用同一个主触发词</div>
            ${
              r.conflictGreenKeys.length === 0
                ? `<div class="nnwb-muted" style="font-size:12px;">✅ 无主触发词冲突</div>`
                : `<div class="nnwb-health-list">${r.conflictGreenKeys
                    .map(
                      (g) => `
                        <div class="nnwb-muted" style="font-size:11.5px; margin-top:2px;">冲突词：<b>${escapeHtml(g.key)}</b>（${g.entries.length} 条）</div>
                        ${g.entries.map((e) => renderEntryRow(e, `主词：${g.key}`)).join('')}
                      `
                    )
                    .join('')}</div>`
            }
          </div>

          <div class="nnwb-card" style="padding:10px; gap:6px;">
            <strong>🟠 疑似重复标题 / 空正文（${r.dupTitles.length} 组重名 · ${r.emptyContents.length} 条空正文）</strong>
            ${
              r.dupTitles.length === 0 && r.emptyContents.length === 0
                ? `<div class="nnwb-muted" style="font-size:12px;">✅ 无重复标题或空正文</div>`
                : `<div class="nnwb-health-list">
                    ${r.dupTitles
                      .map(
                        (g) => `
                          <div class="nnwb-muted" style="font-size:11.5px; margin-top:2px;">重复标题：<b>${escapeHtml(g.title)}</b>（${g.entries.length} 条）</div>
                          ${g.entries.map((e) => renderEntryRow(e, '重复标题')).join('')}
                        `
                      )
                      .join('')}
                    ${r.emptyContents.map((e) => renderEntryRow(e, '正文为空')).join('')}
                  </div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderAiKeyModal() {
    const m = state.aiKeyModal;
    if (!m) return '';
    const checkedItems = m.items.filter((it) => it.checked);
    const readyToWriteCount = checkedItems.filter((it) => String(it.generatedText || '').trim()).length;

    return `
      <div class="nnwb-submodal-backdrop" data-action="close-ai-keys-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true" style="max-height: 86dvh; overflow-y: auto; -webkit-overflow-scrolling: touch;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>🔑 AI 智能生成精准绿灯触发词</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-ai-keys">✕</button>
          </div>

          <div style="display:flex; flex-direction:column; gap:6px;">
            <div class="nnwb-muted"><b>本次使用接口</b>（点选大卡片，只读全家桶共享副 API 池，绝不保存任何 Key）</div>
            <div class="nnwb-api-card-list" id="nnwb-aikey-source-list">
              <button type="button" class="nnwb-api-card ${m.sourceId === '__main__' ? 'active' : ''}" data-action="select-aikey-source" data-source-id="__main__" ${m.running ? 'disabled' : ''}>
                <div style="min-width:0; display:flex; flex-direction:column; gap:2px;">
                  <span style="font-size:13px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">🍺 酒馆主 API</span>
                  <span class="nnwb-muted" style="font-size:11.5px;">TavernHelper.generateRaw</span>
                </div>
                <span class="nnwb-api-card-check">${m.sourceId === '__main__' ? '✓' : ''}</span>
              </button>
              ${m.sharedApis
                .map((api) => {
                  const isActive = m.sourceId === api.id;
                  return `
                    <button type="button" class="nnwb-api-card ${isActive ? 'active' : ''}" data-action="select-aikey-source" data-source-id="${escapeHtml(
                    api.id
                  )}" ${m.running ? 'disabled' : ''}>
                      <div style="min-width:0; display:flex; flex-direction:column; gap:2px;">
                        <span style="font-size:13px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">⚡ ${escapeHtml(
                          api.name
                        )}</span>
                        <span class="nnwb-muted" style="font-size:11.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                          api.model || '未指定模型'
                        )}</span>
                      </div>
                      <span class="nnwb-api-card-check">${isActive ? '✓' : ''}</span>
                    </button>`;
                })
                .join('')}
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:6px;">
            <div class="nnwb-muted"><b>生成与过滤开关（可随时自选）</b></div>
            <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="checkbox" id="nnwb-aikey-filter-verbs" ${m.filterVerbs ? 'checked' : ''} ${
                m.running ? 'disabled' : ''
              } /> 过滤高频泛动词（踢掉看/笑/走/说，保留弹钢琴/抽烟等场景短语；取消则允许动词）
            </label>
            <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="checkbox" id="nnwb-aikey-npc-aliases" ${m.npcAliases ? 'checked' : ''} ${
                m.running ? 'disabled' : ''
              } /> NPC 称呼/外号补全（全名＋小名/外号＋关系称呼＋身份/常驻地）
            </label>
            <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="checkbox" id="nnwb-aikey-strict-broad" ${m.strictNoBroad ? 'checked' : ''} ${
                m.running ? 'disabled' : ''
              } /> 严禁单字词 / 高频泛词 / &#123;&#123;user&#125;&#125; / &#123;&#123;char&#125;&#125;
            </label>
          </div>

          <div style="display:flex; flex-direction:column; gap:6px;">
            <div class="nnwb-muted"><b>写回方式</b></div>
            <div class="nnwb-pills">
              <button type="button" class="nnwb-pill ${m.writeMode === 'append' ? 'active' : ''}" data-action="ai-keys-write-mode" data-val="append" ${
                m.running ? 'disabled' : ''
              }>📎 追加合并到原有词（去重）</button>
              <button type="button" class="nnwb-pill ${m.writeMode === 'replace' ? 'active' : ''}" data-action="ai-keys-write-mode" data-val="replace" ${
                m.running ? 'disabled' : ''
              }>♻️ 替换原有词</button>
            </div>
          </div>

          <div class="nnwb-toolbar" style="justify-content:space-between;">
            <span class="nnwb-muted">
              ${
                m.running
                  ? `⏳ 正在生成 ${Math.min(m.doneCount + 1, checkedItems.length)}/${checkedItems.length}...`
                  : m.aborted
                  ? `⏹ 已停止（已完成 ${m.doneCount}/${checkedItems.length}）`
                  : `共 ${m.items.length} 条，已勾选 ${checkedItems.length} 条`
              }
            </span>
            <div style="display:flex; gap:6px;">
              ${
                m.running
                  ? `<button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="ai-keys-stop">⏹ 停止</button>`
                  : `<button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="ai-keys-run" ${
                      checkedItems.length === 0 ? 'disabled' : ''
                    }>🚀 开始生成（${checkedItems.length} 条）</button>`
              }
            </div>
          </div>

          <div style="overflow-y:auto; max-height:36vh; display:flex; flex-direction:column; gap:8px;">
            ${m.items
              .map((it) => {
                const statusBadge =
                  it.status === 'running'
                    ? `<span class="nnwb-badge nnwb-badge-blue">生成中...</span>`
                    : it.status === 'done'
                    ? `<span class="nnwb-badge nnwb-badge-green">✅ 已生成</span>`
                    : it.status === 'stopped'
                    ? `<span class="nnwb-badge nnwb-badge-muted">⏹ 已停止</span>`
                    : it.status === 'error'
                    ? `<span class="nnwb-badge" style="color:var(--nn-danger,#e55353);">❌ 失败</span>`
                    : `<span class="nnwb-badge nnwb-badge-muted">待生成</span>`;
                return `
                  <div class="nnwb-card" style="margin:0; padding:8px 10px; display:flex; flex-direction:column; gap:5px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                      <label style="display:inline-flex; align-items:center; gap:6px; min-width:0; flex:1; cursor:pointer;">
                        <input type="checkbox" class="nnwb-aikey-item-chk" data-uid="${it.uid}" ${
                          it.checked ? 'checked' : ''
                        } ${m.running ? 'disabled' : ''} />
                        <span class="nnwb-book-name" style="font-size:13px;">${escapeHtml(it.name)}</span>
                      </label>
                      ${statusBadge}
                    </div>
                    <div class="nnwb-muted" style="font-size:11.5px;">原词：${escapeHtml(
                      it.oldKeys.length ? it.oldKeys.join(', ') : '（无）'
                    )}</div>
                    <input type="text" class="nnwb-input nnwb-aikey-result-input" data-uid="${
                      it.uid
                    }" placeholder="生成后可在此直接增删微调（逗号分隔）..." value="${escapeHtml(
                  it.generatedText || ''
                )}" ${m.running ? 'disabled' : ''} />
                    ${
                      it.error
                        ? `<div class="nnwb-muted" style="font-size:11.5px; color:var(--nn-danger,#e55353);">${escapeHtml(
                            it.error
                          )}</div>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="nnwb-toolbar" style="justify-content:flex-end; margin-top:4px;">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="close-ai-keys">取消</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" id="nnwb-aikey-apply-btn" data-action="ai-keys-apply" ${
              m.running || m.saving || readyToWriteCount === 0 ? 'disabled' : ''
            }>${m.saving ? '写入中...' : `💾 确认写回世界书${readyToWriteCount > 0 ? `（${readyToWriteCount} 条）` : ''}`}</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderGreenSimModal() {
    const m = state.greenSimModal;
    if (!m) return '';
    const res = runGreenTriggerSimulation(m.text || '');
    return `
      <div class="nnwb-submodal-backdrop" data-action="close-green-sim-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>🎯 绿灯模拟触发试跑器（${escapeHtml(state.currentBook || '')}）</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-green-sim">✕</button>
          </div>
          <div class="nnwb-toolbar" style="justify-content:space-between;">
            <span class="nnwb-muted">纯本地毫秒测算当前书内哪些🟢绿灯会被触发：</span>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="green-sim-load-chat">💬 读最近 5 条聊天</button>
          </div>
          <textarea class="nnwb-textarea" id="nnwb-green-sim-ta" style="min-height:92px;" placeholder="在这里输入或粘贴一段测试对话，实时查看命中的绿灯条目与关键词...">${escapeHtml(
            m.text || ''
          )}</textarea>
          <div class="nnwb-toolbar" style="justify-content:space-between;">
            <span class="nnwb-muted">
              命中🟢绿灯 <b>${res.greenHits.length}</b> 条（~${res.greenTokens}t）＋ 🔵常驻蓝灯 <b>${res.constantHits.length}</b> 条（~${res.blueTokens}t）
            </span>
            <span class="nnwb-badge nnwb-badge-blue">合计 ~${res.totalTokens}t</span>
          </div>
          <div style="overflow-y:auto; max-height:38vh; display:flex; flex-direction:column; gap:6px;">
            ${
              !(m.text || '').trim()
                ? `<div class="nnwb-empty">输入任意测试语句或点「读最近 5 条聊天」开始试跑</div>`
                : res.greenHits.length === 0
                ? `<div class="nnwb-empty">这段文本未触发本书中任何已开启的 🟢 绿灯条目</div>`
                : res.greenHits
                    .map(
                      (h) => `
                        <div class="nnwb-card" style="margin:0; padding:8px 10px;">
                          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                            <span class="nnwb-book-name" data-action="green-sim-jump" data-uid="${h.entry.uid}">🟢 ${escapeHtml(
                              h.entry.name || `(UID ${h.entry.uid})`
                            )}</span>
                            <span class="nnwb-badge nnwb-badge-muted">~${h.tokens}t</span>
                          </div>
                          <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">
                            ${h.matchedKeys
                              .map((k) => `<span class="nnwb-badge nnwb-badge-green">命中: ${escapeHtml(k)}</span>`)
                              .join('')}
                          </div>
                        </div>
                      `
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;
  }

  function jumpToNingSuitePlugin(target) {
    const findClickTarget = (selectors) => {
      for (const sel of selectors) {
        const el = DOC.querySelector(sel);
        if (el && typeof el.click === 'function') return el;
      }
      return null;
    };
    const targets = {
      persona: {
        label: '宁宁人设工坊',
        openFn: () =>
          typeof WIN.__NNPS_OPEN__ === 'function'
            ? () => WIN.__NNPS_OPEN__()
            : typeof WIN.__NNPS_BRIDGE__?.open === 'function'
              ? () => WIN.__NNPS_BRIDGE__.open()
              : null,
        selectors: ['#nnps-float-btn', '#nnps-wand-btn', '[id*="nnps"][id*="btn"]'],
      },
      preset: {
        label: '宁宁预设缝合助手',
        openFn: () =>
          typeof WIN.__NNPRESET_OPEN__ === 'function'
            ? () => WIN.__NNPRESET_OPEN__()
            : typeof WIN.__NNPRESET_BRIDGE__?.open === 'function'
              ? () => WIN.__NNPRESET_BRIDGE__.open()
              : null,
        selectors: ['#nnpreset-float-btn', '#nnpreset-wand-btn', '[id*="nnpreset"][id*="btn"]', '[id*="nnpr"][id*="btn"]'],
      },
      fuben: {
        label: '宁宁无限流副本工坊',
        openFn: () =>
          typeof WIN.__NNFB_OPEN__ === 'function'
            ? () => WIN.__NNFB_OPEN__()
            : typeof WIN.__NNFB_BRIDGE__?.open === 'function'
              ? () => WIN.__NNFB_BRIDGE__.open()
              : null,
        selectors: ['#nnfb-float-btn', '#nnfb-wand-btn', '[id*="nnfb"][id*="btn"]'],
      },
    };
    const cfg = targets[target];
    if (!cfg) return;
    const directOpener = cfg.openFn();
    const clickEl = directOpener ? null : findClickTarget(cfg.selectors);
    if (!directOpener && !clickEl) {
      state.showSuiteJumper = false;
      renderModalContent(false);
      notify(`未检测到已启用的「${cfg.label}」插件`, 'warning');
      return;
    }
    state.showSuiteJumper = false;
    closeModal(false);
    if (directOpener) {
      directOpener();
    } else if (clickEl) {
      clickEl.click();
    }
  }

  function renderSuiteJumperModal() {
    return `
      <div class="nnwb-submodal-backdrop" data-action="close-suite-jumper-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true" style="max-width:360px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>🛸 宁宁全家桶快捷跳转</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-suite-jumper">✕</button>
          </div>
          <div class="nnwb-muted">点一下直接切到其他已启用的宁宁系列插件：</div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="suite-jump" data-target="persona" style="justify-content:flex-start; padding:10px 12px;">✨ 宁宁人设工坊</button>
            <button type="button" class="nnwb-btn" data-action="suite-jump" data-target="preset" style="justify-content:flex-start; padding:10px 12px;">🧵 宁宁预设缝合助手</button>
            <button type="button" class="nnwb-btn" data-action="suite-jump" data-target="fuben" style="justify-content:flex-start; padding:10px 12px;">🏰 宁宁无限流副本工坊</button>
          </div>
        </div>
      </div>
    `;
  }

  // ===== v3.7.0 跨书全书快照 / 跨书套装 =====
  function getSuiteSnapshots() {
    if (!state.store.suiteSnapshots || typeof state.store.suiteSnapshots !== 'object') {
      state.store.suiteSnapshots = { chats: {}, chars: {}, scenes: [] };
    }
    const ss = state.store.suiteSnapshots;
    if (!ss.chats || typeof ss.chats !== 'object') ss.chats = {};
    if (!ss.chars || typeof ss.chars !== 'object') ss.chars = {};
    if (!Array.isArray(ss.scenes)) ss.scenes = [];
    return ss;
  }

  function getScopeBookBreakdown() {
    const allSet = new Set(state.allNames);
    const globalBooks = Array.from(state.globalSet).filter((n) => allSet.has(n));
    const userBooks = (state.currentUserBooks || [])
      .map((u) => u.name)
      .filter((n, i, a) => allSet.has(n) && a.indexOf(n) === i);
    const charBooks = [...(state.currentCharList || []), ...(state.currentChatBooks || [])].filter(
      (n, i, a) => allSet.has(n) && a.indexOf(n) === i
    );
    return { global: globalBooks, user: userBooks, char: charBooks };
  }

  function getBooksForSuiteScopes(scopes) {
    const bd = getScopeBookBreakdown();
    const out = [];
    const pushUnique = (arr) => {
      arr.forEach((n) => {
        if (n && !out.includes(n)) out.push(n);
      });
    };
    if (scopes?.global) pushUnique(bd.global);
    if (scopes?.user) pushUnique(bd.user);
    if (scopes?.char) pushUnique(bd.char);
    return out;
  }

  function formatSuiteScopeTags(scopes) {
    const parts = [];
    if (scopes?.global) parts.push('🌐全局');
    if (scopes?.user) parts.push('👤{{user}}');
    if (scopes?.char) parts.push('🎭Char');
    return parts.length ? parts.join(' + ') : '未选范围';
  }

  function formatShortTime(ts) {
    if (!ts) return '';
    try {
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return '';
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
      return '';
    }
  }

  async function captureSuiteSnapshot(scopes) {
    const normScopes = {
      global: Boolean(scopes?.global),
      user: Boolean(scopes?.user),
      char: Boolean(scopes?.char),
    };
    if (!normScopes.global && !normScopes.user && !normScopes.char) {
      throw new Error('请至少勾选一个保存范围（全局 / {{user}} / Char）');
    }
    const bd = getScopeBookBreakdown();
    const targetBooks = getBooksForSuiteScopes(normScopes);
    const booksMap = {};
    for (const bookName of targetBooks) {
      const entries = await WB.getEntries(bookName);
      const enabledUids = [];
      const knownUids = [];
      entries.forEach((e) => {
        knownUids.push(e.uid);
        if (e.enabled) {
          enabledUids.push(e.uid);
        }
      });
      booksMap[bookName] = {
        enabledUids,
        knownUids,
        total: entries.length,
      };
    }
    const info = getCurrentChatContextInfo();
    return {
      savedAt: Date.now(),
      charName: info.charName || '',
      scopes: normScopes,
      globalNames: normScopes.global ? bd.global.slice() : [],
      books: booksMap,
    };
  }

  async function saveChatSuiteSnapshot() {
    if (state.suiteSnapBusy) return;
    const info = getCurrentChatContextInfo();
    if (!info.chatKey) {
      notify('未检测到当前聊天记录，请先进入一个聊天', 'warning');
      return;
    }
    state.suiteSnapBusy = true;
    renderModalContent(false);
    try {
      const snap = await captureSuiteSnapshot(state.suiteSnapScopes);
      const ss = getSuiteSnapshots();
      ss.chats[info.chatKey] = snap;
      saveStore();
      const cnt = Object.keys(snap.books).length;
      notify(`已保存当前聊天全书快照（${formatSuiteScopeTags(snap.scopes)} · 共 ${cnt} 本）`, 'success');
    } catch (err) {
      notify(`保存失败：${err.message}`, 'error');
    } finally {
      state.suiteSnapBusy = false;
      renderModalContent(false);
    }
  }

  async function saveCharSuiteSnapshot() {
    if (state.suiteSnapBusy) return;
    const info = getCurrentChatContextInfo();
    if (!info.charKey) {
      notify('未检测到当前角色卡', 'warning');
      return;
    }
    state.suiteSnapBusy = true;
    renderModalContent(false);
    try {
      const snap = await captureSuiteSnapshot(state.suiteSnapScopes);
      const ss = getSuiteSnapshots();
      ss.chars[info.charKey] = snap;
      saveStore();
      const cnt = Object.keys(snap.books).length;
      notify(`已为角色「${info.charName}」绑定全书套装（${formatSuiteScopeTags(snap.scopes)} · ${cnt} 本）`, 'success');
    } catch (err) {
      notify(`保存角色套装失败：${err.message}`, 'error');
    } finally {
      state.suiteSnapBusy = false;
      renderModalContent(false);
    }
  }

  async function saveSceneSuiteSnapshot(overwriteId = null) {
    if (state.suiteSnapBusy) return;
    const ss = getSuiteSnapshots();
    let name = (state.suiteSnapSceneName || '').trim();
    if (overwriteId) {
      const existing = ss.scenes.find((s) => s.id === overwriteId);
      if (!existing) return;
      name = existing.name;
    } else if (!name) {
      notify('请先输入跨书大套装的名称（如：现代日常 / 无限流副本）', 'warning');
      return;
    }
    state.suiteSnapBusy = true;
    renderModalContent(false);
    try {
      const snap = await captureSuiteSnapshot(state.suiteSnapScopes);
      if (overwriteId) {
        const idx = ss.scenes.findIndex((s) => s.id === overwriteId);
        if (idx >= 0) {
          ss.scenes[idx] = { ...snap, id: overwriteId, name };
        }
      } else {
        ss.scenes.unshift({
          ...snap,
          id: `scene_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name,
        });
        state.suiteSnapSceneName = '';
      }
      saveStore();
      const cnt = Object.keys(snap.books).length;
      notify(`已保存跨书套装「${name}」（${formatSuiteScopeTags(snap.scopes)} · ${cnt} 本）`, 'success');
    } catch (err) {
      notify(`保存套装失败：${err.message}`, 'error');
    } finally {
      state.suiteSnapBusy = false;
      renderModalContent(false);
    }
  }

  function getCurrentChatSuiteDrift() {
    const info = getCurrentChatContextInfo();
    if (!info.chatKey) return { drifted: false };
    const snap = getSuiteSnapshots().chats[info.chatKey];
    if (!snap || !snap.scopes?.global) return { drifted: false };
    const allSet = new Set(state.allNames);
    const savedGlobals = (snap.globalNames || []).filter((n) => allSet.has(n));
    const curGlobals = Array.from(state.globalSet).filter((n) => allSet.has(n));
    const savedSet = new Set(savedGlobals);
    const curSet = new Set(curGlobals);
    const missingFromCurrent = savedGlobals.filter((n) => !curSet.has(n));
    const extraInCurrent = curGlobals.filter((n) => !savedSet.has(n));
    const diffCount = missingFromCurrent.length + extraInCurrent.length;
    return {
      drifted: diffCount > 0,
      diffCount,
      missingFromCurrent,
      extraInCurrent,
      snap,
    };
  }

  async function restoreSuiteSnapshot(snap, label = '全书套装', opts = {}) {
    if (!snap || state.suiteSnapBusy) return false;
    if (state.allNames.length === 0) {
      refreshBooksLite();
    }
    if (state.allNames.length === 0) {
      notify('未能读取到世界书列表，已中止还原以保护全局世界书', 'error');
      return false;
    }
    const allSet = new Set(state.allNames);
    const restoreGlobal = Boolean(snap.scopes?.global && (opts?.forceGlobal || state.suiteSnapRestoreGlobal));
    const respectLocked =
      opts?.respectLocked !== undefined ? Boolean(opts.respectLocked) : Boolean(state.suiteSnapRespectLocked);
    const unknownRule = state.store.presetUnknownRule === 'keep' ? 'keep' : 'off';

    const bookEntries = Object.entries(snap.books || {});
    const existingBooks = bookEntries.filter(([bn]) => allSet.has(bn));
    const missingBooks = bookEntries.filter(([bn]) => !allSet.has(bn)).map(([bn]) => bn);
    const validGlobals = restoreGlobal ? (snap.globalNames || []).filter((n) => allSet.has(n)) : [];
    const missingGlobals = restoreGlobal ? (snap.globalNames || []).filter((n) => !allSet.has(n)) : [];

    if (!opts?.silentConfirm) {
      const summaryLines = [
        `确定还原「${label}」吗？`,
        `• 包含范围：${formatSuiteScopeTags(snap.scopes)}`,
        restoreGlobal
          ? `• 全局世界书：将同步恢复为 ${validGlobals.length} 本${
              missingGlobals.length ? `（跳过已删/改名 ${missingGlobals.length} 本）` : ''
            }`
          : '• 全局世界书：本次不改全局勾选列表',
        `• 条目开关：将还原 ${existingBooks.length} 本世界书的条目状态${
          respectLocked ? '（保留🔒常驻锁定）' : '（覆盖🔒锁定）'
        }`,
      ];
      if (missingBooks.length > 0) {
        summaryLines.push(
          `• 自动跳过缺失书（${missingBooks.length} 本）：${missingBooks.slice(0, 4).join('、')}${
            missingBooks.length > 4 ? '…' : ''
          }`
        );
      }
      if (!WIN.confirm(summaryLines.join('\n'))) return false;
    }

    state.suiteSnapBusy = true;
    renderModalContent(false);
    try {
      await flushEntryPatches();
      if (restoreGlobal) {
        await WB.setGlobalNames(validGlobals);
      }
      let touchedBooks = 0;
      let changedEntries = 0;
      for (const [bookName, bSnap] of existingBooks) {
        const enabledUidSet = new Set(Array.isArray(bSnap.enabledUids) ? bSnap.enabledUids : []);
        const enabledNameSet = new Set(Array.isArray(bSnap.enabledNames) ? bSnap.enabledNames : []);
        const knownUidSet = new Set(Array.isArray(bSnap.knownUids) ? bSnap.knownUids : []);
        const hasKnown = knownUidSet.size > 0;
        const lockedSet = respectLocked ? new Set(getBookData(bookName).lockedUids || []) : new Set();

        const computeNextEnabled = (entry) => {
          const isKnown = hasKnown ? knownUidSet.has(entry.uid) : true;
          let nextEnabled;
          if (isKnown) {
            nextEnabled = enabledUidSet.has(entry.uid) || (!hasKnown && entry.name && enabledNameSet.has(entry.name));
          } else {
            nextEnabled = unknownRule === 'keep' ? Boolean(entry.enabled) : false;
          }
          if (!nextEnabled && lockedSet.has(entry.uid) && entry.enabled) {
            nextEnabled = true;
          }
          return Boolean(nextEnabled);
        };

        const currentEntries = await WB.getEntries(bookName);
        const hasAnyChange = currentEntries.some((entry) => Boolean(entry.enabled) !== computeNextEnabled(entry));
        if (hasAnyChange) {
          await WB.updateEntries(bookName, (list) =>
            (Array.isArray(list) ? list : []).map((entry) => {
              const nextEnabled = computeNextEnabled(entry);
              if (Boolean(entry.enabled) !== nextEnabled) {
                changedEntries += 1;
                return { ...entry, enabled: nextEnabled };
              }
              return entry;
            })
          );
        }
        touchedBooks += 1;
      }
      refreshBooksLite();
      if (state.currentBook && existingBooks.some(([bn]) => bn === state.currentBook)) {
        await refreshCurrentBook(true);
      }
      const skipNote = missingBooks.length > 0 ? `，跳过缺失 ${missingBooks.length} 本` : '';
      notify(
        `已还原「${label}」：同步 ${touchedBooks} 本书（变动 ${changedEntries} 条${skipNote}）`,
        'success'
      );
      return true;
    } catch (err) {
      notify(`还原失败：${err.message}`, 'error');
      return false;
    } finally {
      state.suiteSnapBusy = false;
      if (DOC.getElementById(ROOT_ID)) renderModalContent(false);
    }
  }

  async function clearAllGlobalBooks() {
    if (state.globalSet.size === 0) {
      notify('当前没有开启的全局世界书', 'info');
      return;
    }
    const cnt = state.globalSet.size;
    if (!WIN.confirm(`确定一键关闭全部 ${cnt} 本全局世界书吗？（不会删除任何世界书，仅取消全局勾选）`)) {
      return;
    }
    try {
      const ok = await WB.setGlobalNames([]);
      if (ok) {
        refreshBooksLite();
        renderModalContent(false);
        notify(`已一键清场，关闭全部 ${cnt} 本全局世界书`, 'success');
      }
    } catch (err) {
      notify(`清空全局世界书失败：${err.message}`, 'error');
    }
  }

  function renderSuiteSnapshotModal() {
    const ss = getSuiteSnapshots();
    const info = getCurrentChatContextInfo();
    const chatSnap = info.chatKey ? ss.chats[info.chatKey] : null;
    const charSnap = info.charKey ? ss.chars[info.charKey] : null;
    const bd = getScopeBookBreakdown();
    const selBooks = getBooksForSuiteScopes(state.suiteSnapScopes);
    const busy = state.suiteSnapBusy;

    return `
      <div class="nnwb-submodal-backdrop" data-action="close-suite-snap-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true" style="max-width:460px; max-height:84vh; overflow-y:auto;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>📸 全书快照 / 跨书套装</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-suite-snap">✕</button>
          </div>
          <div class="nnwb-muted" style="line-height:1.5;">
            自由勾选要打包的范围，一键保存或还原当前聊天涉及的全部世界书开关（不扫书库其余 300 本，零卡顿）。
          </div>

          <div class="nnwb-card" style="padding:10px 12px; gap:8px;">
            <div style="font-weight:600; font-size:12.5px;">1️⃣ 选择本次保存范围（可自由组合）</div>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:12.5px; cursor:pointer;">
                <input type="checkbox" class="nnwb-suite-scope-cb" data-scope="global" ${
                  state.suiteSnapScopes.global ? 'checked' : ''
                } />
                <span>🌐 全局世界书（${bd.global.length}）</span>
              </label>
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:12.5px; cursor:pointer;">
                <input type="checkbox" class="nnwb-suite-scope-cb" data-scope="user" ${
                  state.suiteSnapScopes.user ? 'checked' : ''
                } />
                <span>👤 {{user}} 人设书（${bd.user.length}）</span>
              </label>
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:12.5px; cursor:pointer;">
                <input type="checkbox" class="nnwb-suite-scope-cb" data-scope="char" ${
                  state.suiteSnapScopes.char ? 'checked' : ''
                } />
                <span>🎭 Char 角色书（${bd.char.length}）</span>
              </label>
            </div>
            <div class="nnwb-muted">
              当前勾选涵盖 <b>${selBooks.length}</b> 本世界书${
                selBooks.length > 0
                  ? `：${escapeHtml(selBooks.slice(0, 4).join('、'))}${selBooks.length > 4 ? '…' : ''}`
                  : ''
              }
            </div>
          </div>

          <div class="nnwb-card" style="padding:10px 12px; gap:6px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
              <strong style="font-size:12.5px;">💬 当前聊天存档（1 聊天 1 份）</strong>
              ${
                chatSnap
                  ? `<span class="nnwb-badge nnwb-badge-muted">${escapeHtml(formatShortTime(chatSnap.savedAt))}</span>`
                  : `<span class="nnwb-muted">未存档</span>`
              }
            </div>
            ${
              chatSnap
                ? `<div class="nnwb-muted">已存范围：${escapeHtml(formatSuiteScopeTags(chatSnap.scopes))} · 共 ${
                    Object.keys(chatSnap.books || {}).length
                  } 本</div>`
                : `<div class="nnwb-muted">${
                    info.chatKey ? '点击下方一键把当前聊天的全书开关拍下来留档' : '未检测到当前聊天记录'
                  }</div>`
            }
            <div class="nnwb-toolbar">
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="suite-snap-save-chat" ${
                busy || !info.chatKey ? 'disabled' : ''
              }>${busy ? '处理中...' : chatSnap ? '🔄 覆盖更新聊天档' : '📸 保存当前聊天'}</button>
              ${
                chatSnap
                  ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="suite-snap-restore-chat" ${
                      busy ? 'disabled' : ''
                    }>⚡ 一键还原</button>
                     <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="suite-snap-del-chat" ${
                       busy ? 'disabled' : ''
                     }>🗑️</button>`
                  : ''
              }
            </div>
          </div>

          <div class="nnwb-card" style="padding:10px 12px; gap:6px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
              <strong style="font-size:12.5px;">🎭 角色全套绑定：${escapeHtml(info.charName || '未检测到角色')}</strong>
              ${
                charSnap
                  ? `<span class="nnwb-badge nnwb-badge-muted">${escapeHtml(formatShortTime(charSnap.savedAt))}</span>`
                  : `<span class="nnwb-muted">未绑定</span>`
              }
            </div>
            ${
              charSnap
                ? `<div class="nnwb-muted">已绑范围：${escapeHtml(formatSuiteScopeTags(charSnap.scopes))} · 共 ${
                    Object.keys(charSnap.books || {}).length
                  } 本（新开楼可一键套用）</div>`
                : `<div class="nnwb-muted">可按上方勾选自由绑定「全局+Char」「{{user}}+Char」或三项全选</div>`
            }
            <div class="nnwb-toolbar">
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="suite-snap-save-char" ${
                busy || !info.charKey ? 'disabled' : ''
              }>${busy ? '处理中...' : charSnap ? '🔄 更新角色绑定' : '🎭 绑定到当前角色'}</button>
              ${
                charSnap
                  ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="suite-snap-restore-char" ${
                      busy ? 'disabled' : ''
                    }>⚡ 套用角色配置</button>
                     <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="suite-snap-del-char" ${
                       busy ? 'disabled' : ''
                     }>🗑️</button>`
                  : ''
              }
            </div>
          </div>

          <div class="nnwb-card" style="padding:10px 12px; gap:8px;">
            <strong style="font-size:12.5px;">🌍 通用跨书大套装（${ss.scenes.length}）</strong>
            <div style="display:flex; gap:6px;">
              <input type="text" class="nnwb-input" id="nnwb-suite-scene-name" placeholder="给当前组合起个名（如：现代日常 / 副本套装）" value="${escapeHtml(
                state.suiteSnapSceneName || ''
              )}" style="flex:1; min-width:0;" />
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="suite-snap-save-scene" ${
                busy ? 'disabled' : ''
              }>➕ 另存</button>
            </div>
            ${
              ss.scenes.length === 0
                ? `<div class="nnwb-muted">暂无通用套装，把常用题材的全局书+人设+开关存下来，换题材一键切换</div>`
                : `<div style="display:flex; flex-direction:column; gap:6px;">
                    ${ss.scenes
                      .map(
                        (sc) => `
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; padding:6px 8px; border-radius:8px; border:1px solid var(--nn-border); background:var(--nn-surface);">
                          <div style="min-width:0; flex:1;">
                            <div style="font-weight:600; font-size:12.5px; word-break:break-word;">${escapeHtml(sc.name)}</div>
                            <div class="nnwb-muted" style="font-size:11px;">${escapeHtml(
                              formatSuiteScopeTags(sc.scopes)
                            )} · ${Object.keys(sc.books || {}).length} 本 · ${escapeHtml(
                          formatShortTime(sc.savedAt)
                        )}</div>
                          </div>
                          <div style="display:flex; gap:4px; flex-shrink:0;">
                            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="suite-snap-restore-scene" data-id="${escapeHtml(
                              sc.id
                            )}" ${busy ? 'disabled' : ''}>⚡ 套用</button>
                            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="suite-snap-overwrite-scene" data-id="${escapeHtml(
                              sc.id
                            )}" title="用当前勾选范围覆盖更新" ${busy ? 'disabled' : ''}>🔄</button>
                            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="suite-snap-del-scene" data-id="${escapeHtml(
                              sc.id
                            )}" ${busy ? 'disabled' : ''}>🗑️</button>
                          </div>
                        </div>`
                      )
                      .join('')}
                  </div>`
            }
          </div>

          <div class="nnwb-card" style="padding:8px 12px; gap:6px;">
            <div style="font-weight:600; font-size:12px;">⚙️ 还原时选项</div>
            <div style="display:flex; flex-wrap:wrap; gap:10px;">
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:12px; cursor:pointer;">
                <input type="checkbox" id="nnwb-suite-restore-global" ${
                  state.suiteSnapRestoreGlobal ? 'checked' : ''
                } />
                <span>同步恢复全局世界书勾选</span>
              </label>
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:12px; cursor:pointer;">
                <input type="checkbox" id="nnwb-suite-respect-locked" ${
                  state.suiteSnapRespectLocked ? 'checked' : ''
                } />
                <span>尊重 🔒 常驻锁定条目</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    `;
  }


  function renderChangelogModal() {
    return `
      <div class="nnwb-submodal-backdrop" data-action="close-changelog-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>📋 宁宁世界书管理 · 更新日志（当前 v${VERSION}）</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-changelog">✕</button>
          </div>
          <div style="overflow-y:auto; display:flex; flex-direction:column; gap:10px; padding-right:2px; max-height:68vh;">
            ${CHANGELOG.map(
              (rel, idx) => `
                <div class="nnwb-card" style="margin:0; padding:10px 12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                    <strong>${escapeHtml(rel.ver)}</strong>
                    ${idx === 0 ? `<span class="nnwb-badge nnwb-badge-green">最新</span>` : ''}
                  </div>
                  <ul style="margin:0; padding-left:18px; display:flex; flex-direction:column; gap:4px; line-height:1.5;">
                    ${rel.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}
                  </ul>
                </div>
              `
            ).join('')}
          </div>
        </div>
      </div>
    `;
  }

  const BROAD_GREEN_BLACKLIST = new Set([
    '手机', '房间', '晚上', '今天', '明天', '昨天', '早上', '中午', '下午', '时候',
    '开心', '生气', '看着', '说道', '觉得', '知道', '感觉', '东西', '地方', '问题',
    '事情', '因为', '所以', '但是', '如果', '然后', '没有', '可以', '这个', '那个',
    '什么', '怎么', '为什么', '一下', '一点', '一起', '一直', '已经', '开始', '出来',
    '进来', '回来', '过去', '过来', '这里', '那里', '自己', '大家', '别人', '朋友',
    '名字', '声音', '眼神', '表情', '笑容', '身体', '心里', '眼里', '脸上', '身上',
    '世界', '时间', '生活', '故事', '对话', '消息', '电话', '电脑', '衣服', '天气',
    '{{user}}', '{{char}}', 'user', 'char',
  ]);

  function computeCurrentBookAudit() {
    const empties = [];
    const emptyGreenKeys = [];
    const cnCommaKeys = [];
    const broadGreenKeys = [];
    const contentMap = new Map();
    for (const e of state.entries) {
      const norm = normalizeTextForCompare(e.content);
      if (!norm) {
        empties.push(e);
      } else {
        if (!contentMap.has(norm)) contentMap.set(norm, []);
        contentMap.get(norm).push(e);
      }
      const stType = e.strategy?.type || 'constant';
      const keys = Array.isArray(e.strategy?.keys) ? e.strategy.keys.filter((k) => String(k).trim()) : [];
      if (stType === 'selective' && keys.length === 0) {
        emptyGreenKeys.push(e);
      }
      if (keys.some((k) => /[，、]/.test(String(k)))) {
        cnCommaKeys.push(e);
      }
      if (e.enabled && stType === 'selective' && keys.length > 0) {
        const bad = [];
        for (const rawK of keys) {
          const k = String(rawK).trim();
          if (!k) continue;
          const kLower = k.toLowerCase();
          if (Array.from(k).length === 1 || BROAD_GREEN_BLACKLIST.has(k) || BROAD_GREEN_BLACKLIST.has(kLower)) {
            if (!bad.includes(k)) bad.push(k);
          }
        }
        if (bad.length > 0) {
          broadGreenKeys.push({ entry: e, badKeys: bad });
        }
      }
    }
    const dupGroups = Array.from(contentMap.values()).filter((grp) => grp.length > 1);
    return { empties, dupGroups, emptyGreenKeys, cnCommaKeys, broadGreenKeys };
  }

  async function runCrossFindEntries() {
    const q = state.crossFindQuery.trim().toLowerCase();
    if (!q) {
      notify('请先输入要找的关键词', 'warning');
      return;
    }
    const pool = getActiveScanPool();
    if (pool.length === 0) {
      notify('当前扫描名单为空，请先在「扫描名单」选择范围', 'warning');
      return;
    }

    state.crossFindLoading = true;
    state.crossFindResults = null;
    renderModalContent(false);

    const results = [];
    try {
      for (let i = 0; i < pool.length; i++) {
        const bName = pool[i];
        if (i % 5 === 0 || i === pool.length - 1) {
          state.crossFindProgress = `正在搜索 (${i + 1}/${pool.length})：${bName}`;
          renderModalContent(true);
        }
        const entries = await WB.getEntries(bName);
        for (const e of entries) {
          const title = e.name || '';
          const content = e.content || '';
          const hitTitle = title.toLowerCase().includes(q);
          const idx = content.toLowerCase().indexOf(q);
          if (hitTitle || idx >= 0) {
            let snippet = '';
            if (idx >= 0) {
              const s = Math.max(0, idx - 24);
              const end = Math.min(content.length, idx + q.length + 46);
              snippet = (s > 0 ? '…' : '') + content.slice(s, end).replace(/\s+/g, ' ') + (end < content.length ? '…' : '');
            } else {
              snippet = content.slice(0, 65).replace(/\s+/g, ' ') + (content.length > 65 ? '…' : '');
            }
            results.push({
              book: bName,
              uid: e.uid,
              name: title || `(UID ${e.uid})`,
              enabled: Boolean(e.enabled),
              snippet,
            });
          }
        }
      }
      state.crossFindResults = { scannedCount: pool.length, items: results };
      notify(`搜完 ${pool.length} 本书，找到 ${results.length} 条匹配`, 'success');
    } catch (err) {
      notify(`搜索失败：${err.message}`, 'error');
    } finally {
      state.crossFindLoading = false;
      state.crossFindProgress = '';
      renderModalContent(false);
    }
  }

  async function toggleCrossFoundEntry(bookName, entryUid) {
    const item = state.crossFindResults?.items?.find((x) => x.book === bookName && x.uid === entryUid);
    const nextEnabled = item ? !item.enabled : true;
    try {
      await flushEntryPatches();
      let finalList = [];
      let disabledUids = [];
      await WB.updateEntries(bookName, (list) => {
        let nextList = (Array.isArray(list) ? list : []).map((e) =>
          e.uid === entryUid ? { ...e, enabled: nextEnabled } : e
        );
        if (nextEnabled) {
          const ex = enforceExclusiveFolders(bookName, nextList, [entryUid]);
          nextList = ex.entries;
          disabledUids = ex.disabledUids;
        }
        finalList = nextList;
        return nextList;
      });
      if (syncFolderMutedStatesForBook(bookName, finalList)) saveStore();
      if (item) item.enabled = nextEnabled;
      if (disabledUids.length > 0 && Array.isArray(state.crossFindResults?.items)) {
        const dSet = new Set(disabledUids);
        state.crossFindResults.items.forEach((x) => {
          if (x.book === bookName && dSet.has(x.uid)) x.enabled = false;
        });
      }
      if (state.view === 'book' && state.currentBook === bookName) {
        state.entries = finalList;
      }
      notify(
        `已${nextEnabled ? '开启' : '关闭'}「${bookName}」中的该条目${
          disabledUids.length > 0 ? `（单选互斥自动关闭同组 ${disabledUids.length} 条）` : ''
        }`,
        'success'
      );
      renderModalContent(true);
    } catch (err) {
      notify(`切换失败：${err.message}`, 'error');
    }
  }

  async function jumpToCrossFoundEntry(bookName, entryUid) {
    await openBook(bookName);
    const found = state.entries.find((e) => e.uid === entryUid);
    if (found) {
      state.selectedEntryUid = found.uid;
      const dKey = `${bookName}:${found.uid}`;
      const savedDraft = state.unsavedDrafts[dKey];
      state.singleDraftName = savedDraft ? savedDraft.name : found.name || '';
      state.singleDraftContent = savedDraft ? savedDraft.content : found.content || '';
      state.bookTab = 'replace';
      state.replaceSubTab = 'single';
      renderModalContent(false);
    }
  }

  function createSnapshotPreset() {
    const bookData = getBookData(state.currentBook);
    const lockedSet = new Set(bookData.lockedUids);
    const rules = {};
    for (const e of state.entries) {
      rules[e.uid] = lockedSet.has(e.uid) ? 'keep' : e.enabled ? 'on' : 'off';
    }
    state.editingPreset = { id: uid(), name: `预设 ${bookData.presets.length + 1}`, rules, isNew: true };
    state.presetEntrySearch = '';
    renderModalContent(false);
  }

  function startNewEmptyPreset() {
    const bookData = getBookData(state.currentBook);
    state.editingPreset = { id: uid(), name: `预设 ${bookData.presets.length + 1}`, rules: {}, isNew: true };
    state.presetEntrySearch = '';
    renderModalContent(false);
  }

  function startEditPreset(presetId) {
    const bookData = getBookData(state.currentBook);
    const found = bookData.presets.find((p) => p.id === presetId);
    if (!found) return;
    state.editingPreset = { id: found.id, name: found.name, rules: { ...(found.rules || {}) }, isNew: false };
    state.presetEntrySearch = '';
    renderModalContent(false);
  }

  function saveEditingPreset() {
    const draft = state.editingPreset;
    if (!draft) return;
    const cleanName = (draft.name || '').trim() || '未命名预设';
    const bookData = getBookData(state.currentBook);
    if (draft.isNew) {
      bookData.presets.push({ id: draft.id, name: cleanName, rules: draft.rules });
    } else {
      const idx = bookData.presets.findIndex((p) => p.id === draft.id);
      if (idx >= 0) bookData.presets[idx] = { id: draft.id, name: cleanName, rules: draft.rules };
    }
    saveStore();
    state.editingPreset = null;
    notify(`预设「${cleanName}」已保存`, 'success');
    renderModalContent(false);
  }

  function movePreset(presetId, direction) {
    const bookData = getBookData(state.currentBook);
    const idx = bookData.presets.findIndex((p) => p.id === presetId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= bookData.presets.length) return;
    const [item] = bookData.presets.splice(idx, 1);
    bookData.presets.splice(targetIdx, 0, item);
    saveStore();
    renderModalContent(true);
  }

  function deletePreset(presetId) {
    const bookData = getBookData(state.currentBook);
    bookData.presets = bookData.presets.filter((p) => p.id !== presetId);
    saveStore();
    notify('预设已删除', 'info');
    renderModalContent(true);
  }

  async function overwritePresetWithCurrent(presetId) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const bookData = getBookData(bookName);
    const preset = bookData.presets.find((p) => p.id === presetId);
    if (!preset) return;
    await flushEntryPatches();
    const lockedSet = new Set(bookData.lockedUids || []);
    const rules = {};
    let onCnt = 0;
    let offCnt = 0;
    for (const e of state.entries) {
      if (lockedSet.has(e.uid)) {
        rules[e.uid] = 'keep';
      } else if (e.enabled) {
        rules[e.uid] = 'on';
        onCnt++;
      } else {
        rules[e.uid] = 'off';
        offCnt++;
      }
    }
    if (
      !WIN.confirm(
        `确定用当前本书的条目开关覆盖预设「${preset.name}」吗？\n（将保存：开 ${onCnt} 条 / 关 ${offCnt} 条；保留原预设 ID、顺序与所有绑定关系）`
      )
    ) {
      return;
    }
    preset.rules = rules;
    preset.updatedAt = Date.now();
    saveStore();
    notify(`已用当前条目开关覆盖预设「${preset.name}」`, 'success');
    renderModalContent(true);
  }

  async function undoLastSinglePreset() {
    const undo = state.lastSinglePresetUndo;
    if (!undo || undo.bookName !== state.currentBook) {
      notify('当前没有可撤销的预设切换', 'info');
      return;
    }
    const bookName = undo.bookName;
    const bookData = getBookData(bookName);
    try {
      await flushEntryPatches();
      let finalList = [];
      let changedCount = 0;
      await WB.updateEntries(bookName, (list) => {
        finalList = (Array.isArray(list) ? list : []).map((entry) => {
          if (!Object.prototype.hasOwnProperty.call(undo.enabledMap, entry.uid)) return { ...entry };
          const prevEnabled = Boolean(undo.enabledMap[entry.uid]);
          if (Boolean(entry.enabled) !== prevEnabled) changedCount++;
          return { ...entry, enabled: prevEnabled };
        });
        return finalList;
      });
      const enabledMap = new Map(finalList.map((e) => [e.uid, Boolean(e.enabled)]));
      let folderTouched = false;
      for (const f of bookData.folders || []) {
        const uids = Array.isArray(f.uids) ? f.uids.filter((id) => enabledMap.has(id)) : [];
        if (uids.length === 0) continue;
        const anyOn = uids.some((id) => enabledMap.get(id));
        const nextMuted = !anyOn;
        if (Boolean(f.muted) !== nextMuted || (f.savedStates && Object.keys(f.savedStates).length > 0)) {
          f.muted = nextMuted;
          f.savedStates = {};
          folderTouched = true;
        }
      }
      if (folderTouched) saveStore();
      state.entries = finalList;
      state.lastSinglePresetUndo = null;
      notify(`已撤销预设「${undo.presetName}」切换（恢复 ${changedCount} 条）`, 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`撤销失败：${err.message || err}`, 'error');
    }
  }

  // ===== v3.9.0 🌐 全局统一预设（支持快照 + 联动单书预设 + 一键撤销） =====
  function getGlobalPresets() {
    if (!Array.isArray(state.store.globalPresets)) state.store.globalPresets = [];
    return state.store.globalPresets;
  }

  async function captureCurrentAsGlobalPreset(overwriteId = null) {
    if (state.globalPresetBusy) return;
    await flushEntryPatches();
    refreshBooksLite();
    const allSet = new Set(state.allNames);
    const curGlobals = Array.from(state.globalSet).filter((n) => allSet.has(n));
    const list = getGlobalPresets();
    const existing = overwriteId ? list.find((g) => g.id === overwriteId) : null;

    let name = '';
    if (existing) {
      if (
        !WIN.confirm(
          `确定用当前全局状态覆盖「${existing.name}」吗？\n（将保存当前 ${curGlobals.length} 本全局世界书及各自条目开关）`
        )
      ) {
        return;
      }
      name = existing.name;
    } else {
      const defName = `全局预设 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
      const input = WIN.prompt('给这套全局统一预设起个名字（如：甜饼日常 / 剧情推进）：', defName);
      if (input === null) return;
      name = input.trim() || defName;
    }

    state.globalPresetBusy = true;
    renderModalContent(true);
    try {
      const booksMap = {};
      for (const bookName of curGlobals) {
        const entries = await WB.getEntries(bookName);
        const enabledUids = [];
        const knownUids = [];
        entries.forEach((e) => {
          knownUids.push(e.uid);
          if (e.enabled) enabledUids.push(e.uid);
        });
        booksMap[bookName] = {
          mode: 'snapshot',
          enabledUids,
          knownUids,
          total: entries.length,
        };
      }
      const now = Date.now();
      let savedId = '';
      if (existing) {
        existing.books = booksMap;
        existing.updatedAt = now;
        savedId = existing.id;
      } else {
        savedId = 'gp_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 5);
        list.push({
          id: savedId,
          name,
          updatedAt: now,
          books: booksMap,
        });
      }
      state.store.lastGlobalPresetId = savedId;
      saveStore();
      notify(
        `${existing ? '已覆盖更新' : '已保存'}全局预设「${name}」（共 ${curGlobals.length} 本全局书）`,
        'success'
      );
    } catch (err) {
      notify(`保存全局预设失败：${err.message || err}`, 'error');
    } finally {
      state.globalPresetBusy = false;
      renderModalContent(true);
    }
  }

  function renameGlobalPreset(gpId) {
    const gp = getGlobalPresets().find((g) => g.id === gpId);
    if (!gp) return;
    const input = WIN.prompt('重命名全局统一预设：', gp.name);
    if (input === null) return;
    const clean = input.trim();
    if (!clean) return;
    gp.name = clean;
    gp.updatedAt = Date.now();
    saveStore();
    notify(`已改名为「${clean}」`, 'success');
    renderModalContent(true);
  }

  function deleteGlobalPreset(gpId) {
    const list = getGlobalPresets();
    const gp = list.find((g) => g.id === gpId);
    if (!gp) return;
    if (!WIN.confirm(`确定删除全局统一预设「${gp.name}」吗？`)) return;
    state.store.globalPresets = list.filter((g) => g.id !== gpId);
    if (state.store.lastGlobalPresetId === gpId) state.store.lastGlobalPresetId = '';
    saveStore();
    notify(`已删除全局预设「${gp.name}」`, 'info');
    renderModalContent(true);
  }

  function openGlobalPresetModal(gpId, mode = 'view') {
    const gp = getGlobalPresets().find((g) => g.id === gpId);
    if (!gp) return;
    if (mode === 'edit') {
      const clonedBooks = {};
      Object.entries(gp.books || {}).forEach(([bn, spec]) => {
        clonedBooks[bn] = { ...(spec || { mode: 'snapshot', enabledUids: [], knownUids: [], total: 0 }) };
      });
      state.globalPresetModal = {
        mode: 'edit',
        id: gp.id,
        name: gp.name,
        books: clonedBooks,
        addBookName: '',
      };
    } else {
      state.globalPresetModal = { mode: 'view', id: gp.id };
    }
    renderModalContent(true);
  }

  function saveEditingGlobalPreset() {
    const m = state.globalPresetModal;
    if (!m || m.mode !== 'edit') return;
    const gp = getGlobalPresets().find((g) => g.id === m.id);
    if (!gp) {
      state.globalPresetModal = null;
      renderModalContent(true);
      return;
    }
    gp.name = (m.name || '').trim() || gp.name || '未命名全局预设';
    gp.books = m.books || {};
    gp.updatedAt = Date.now();
    saveStore();
    state.globalPresetModal = null;
    notify(`全局预设「${gp.name}」联动设置已保存`, 'success');
    renderModalContent(true);
  }

  async function applyGlobalPreset(gpId, opts = {}) {
    const gp = getGlobalPresets().find((g) => g.id === gpId);
    if (!gp || state.globalPresetBusy) return false;
    await flushEntryPatches();
    refreshBooksLite();
    const allSet = new Set(state.allNames);
    if (allSet.size === 0) {
      notify('未能读取到世界书列表，已中止切换以保护全局世界书', 'error');
      return false;
    }

    const keepExtra =
      opts.keepExtra !== undefined ? Boolean(opts.keepExtra) : state.store.globalPresetKeepExtra !== false;
    const curGlobals = WB.getGlobalNames().filter((n) => allSet.has(n));
    const presetEntries = Object.entries(gp.books || {});
    const existingBookEntries = presetEntries.filter(([bn]) => allSet.has(bn));
    const missingBooks = presetEntries.filter(([bn]) => !allSet.has(bn)).map(([bn]) => bn);
    const presetBookNames = existingBookEntries.map(([bn]) => bn);
    const nextGlobals = keepExtra
      ? Array.from(new Set([...curGlobals, ...presetBookNames]))
      : presetBookNames;

    state.globalPresetBusy = true;
    renderModalContent(true);
    try {
      // 1. 先记录撤销现场（切换前全局书单 + 涉及各书原条目开关）
      const undoBooks = {};
      for (const [bookName] of existingBookEntries) {
        const curList = await WB.getEntries(bookName);
        undoBooks[bookName] = curList.filter((e) => e.enabled).map((e) => e.uid);
      }
      state.lastGlobalPresetUndo = {
        gpName: gp.name,
        globalNames: curGlobals.slice(),
        books: undoBooks,
      };

      // 2. 更新全局世界书勾选列表
      const sameGlobals =
        curGlobals.length === nextGlobals.length && curGlobals.every((b, i) => b === nextGlobals[i]);
      if (!sameGlobals) {
        await WB.setGlobalNames(nextGlobals);
      }

      // 3. 逐本恢复条目开关（支持 snapshot / preset 联动 / all-off，保护🔒常驻锁定）
      const unknownRule = state.store.presetUnknownRule === 'keep' ? 'keep' : 'off';
      let touchedBooks = 0;
      let changedEntries = 0;
      const missingRefs = [];
      let folderTouchedAny = false;

      for (const [bookName, spec] of existingBookEntries) {
        const bookData = getBookData(bookName);
        const lockedSet = new Set(bookData.lockedUids || []);
        const mode = spec?.mode || 'snapshot';
        let linkedPreset = null;
        if (mode === 'preset') {
          linkedPreset = (bookData.presets || []).find((p) => p.id === spec.presetId) || null;
          if (!linkedPreset) {
            missingRefs.push(`${bookName}（${spec.presetName || '已删预设'}）`);
            continue;
          }
        }

        const currentEntries = await WB.getEntries(bookName);
        const computeNext = (entry) => {
          if (mode === 'all-off') {
            if (lockedSet.has(entry.uid) && entry.enabled) return true;
            return false;
          }
          if (mode === 'preset' && linkedPreset) {
            const rules = linkedPreset.rules || {};
            const rule = rules[entry.uid] || unknownRule;
            if (rule === 'keep') return Boolean(entry.enabled);
            if (rule === 'off' && lockedSet.has(entry.uid) && entry.enabled) return true;
            return rule === 'on';
          }
          const enabledSet = new Set(Array.isArray(spec?.enabledUids) ? spec.enabledUids : []);
          const knownSet = new Set(Array.isArray(spec?.knownUids) ? spec.knownUids : []);
          const hasKnown = knownSet.size > 0;
          let nextEnabled;
          if (!hasKnown || knownSet.has(entry.uid)) {
            nextEnabled = enabledSet.has(entry.uid);
          } else {
            nextEnabled = unknownRule === 'keep' ? Boolean(entry.enabled) : false;
          }
          if (!nextEnabled && lockedSet.has(entry.uid) && entry.enabled) nextEnabled = true;
          return Boolean(nextEnabled);
        };

        const preferredUids =
          mode === 'preset' && linkedPreset
            ? Object.entries(linkedPreset.rules || {})
                .filter(([, r]) => r === 'on')
                .map(([id]) => Number(id))
            : mode === 'snapshot' && Array.isArray(spec?.enabledUids)
            ? spec.enabledUids.map(Number)
            : [];
        const simulatedNext = currentEntries.map((e) => ({ ...e, enabled: computeNext(e) }));
        const hasChange = currentEntries.some((e, i) => Boolean(e.enabled) !== Boolean(simulatedNext[i].enabled));
        const hasExclusiveConflict = enforceExclusiveFolders(bookName, simulatedNext, preferredUids).changed > 0;
        if (hasChange || hasExclusiveConflict) {
          let finalList = [];
          await WB.updateEntries(bookName, (list) => {
            const mapped = (Array.isArray(list) ? list : []).map((entry) => {
              const nextEnabled = computeNext(entry);
              if (Boolean(entry.enabled) !== nextEnabled) {
                changedEntries++;
                return { ...entry, enabled: nextEnabled };
              }
              return { ...entry };
            });
            const ex = enforceExclusiveFolders(bookName, mapped, preferredUids);
            changedEntries += ex.changed;
            finalList = ex.entries;
            return finalList;
          });
          touchedBooks++;
          const enabledMap = new Map(finalList.map((e) => [e.uid, Boolean(e.enabled)]));
          for (const f of bookData.folders || []) {
            const uids = Array.isArray(f.uids) ? f.uids.filter((id) => enabledMap.has(id)) : [];
            if (uids.length === 0) continue;
            const anyOn = uids.some((id) => enabledMap.get(id));
            const nextMuted = !anyOn;
            if (Boolean(f.muted) !== nextMuted || (f.savedStates && Object.keys(f.savedStates).length > 0)) {
              f.muted = nextMuted;
              f.savedStates = {};
              folderTouchedAny = true;
            }
          }
          if (state.view === 'book' && state.currentBook === bookName) {
            state.entries = finalList;
          }
        }
      }

      state.store.lastGlobalPresetId = gp.id;
      if (folderTouchedAny || true) saveStore();
      refreshBooksLite();

      if (!opts.silent) {
        const warns = [];
        if (missingBooks.length > 0) warns.push(`跳过缺失书 ${missingBooks.length} 本`);
        if (missingRefs.length > 0) warns.push(`联动预设已删：${missingRefs.slice(0, 2).join('、')}`);
        notify(
          `已切全局预设「${gp.name}」（变动 ${touchedBooks} 本 / ${changedEntries} 条${
            warns.length ? '；' + warns.join('，') : ''
          }）`,
          warns.length ? 'warning' : 'success'
        );
      }
      return true;
    } catch (err) {
      if (!opts.silent) notify(`切换全局预设失败：${err.message || err}`, 'error');
      return false;
    } finally {
      state.globalPresetBusy = false;
      renderModalContent(true);
    }
  }

  async function undoLastGlobalPreset() {
    const undo = state.lastGlobalPresetUndo;
    if (!undo || state.globalPresetBusy) return;
    await flushEntryPatches();
    refreshBooksLite();
    const allSet = new Set(state.allNames);
    state.globalPresetBusy = true;
    renderModalContent(true);
    try {
      const validGlobals = (undo.globalNames || []).filter((n) => allSet.has(n));
      await WB.setGlobalNames(validGlobals);
      let changedEntries = 0;
      let folderTouched = false;
      for (const [bookName, enabledUids] of Object.entries(undo.books || {})) {
        if (!allSet.has(bookName)) continue;
        const targetSet = new Set(enabledUids || []);
        const bookData = getBookData(bookName);
        let finalList = [];
        await WB.updateEntries(bookName, (list) => {
          finalList = (Array.isArray(list) ? list : []).map((e) => {
            const nextEn = targetSet.has(e.uid);
            if (Boolean(e.enabled) !== nextEn) {
              changedEntries++;
              return { ...e, enabled: nextEn };
            }
            return { ...e };
          });
          return finalList;
        });
        const enabledMap = new Map(finalList.map((e) => [e.uid, Boolean(e.enabled)]));
        for (const f of bookData.folders || []) {
          const uids = Array.isArray(f.uids) ? f.uids.filter((id) => enabledMap.has(id)) : [];
          if (uids.length === 0) continue;
          const anyOn = uids.some((id) => enabledMap.get(id));
          const nextMuted = !anyOn;
          if (Boolean(f.muted) !== nextMuted || (f.savedStates && Object.keys(f.savedStates).length > 0)) {
            f.muted = nextMuted;
            f.savedStates = {};
            folderTouched = true;
          }
        }
      }
      if (folderTouched) saveStore();
      state.lastGlobalPresetUndo = null;
      refreshBooksLite();
      notify(`已撤销全局预设「${undo.gpName}」切换（恢复 ${changedEntries} 条）`, 'success');
    } catch (err) {
      notify(`撤销全局预设失败：${err.message || err}`, 'error');
    } finally {
      state.globalPresetBusy = false;
      renderModalContent(true);
    }
  }

  function renderGlobalPresetsPanel(globalList) {
    const gps = getGlobalPresets();
    const keepExtra = state.store.globalPresetKeepExtra !== false;
    const activeId = state.store.lastGlobalPresetId || '';
    return `
      <div style="padding:8px 12px; border-bottom:1px solid var(--nn-border); display:flex; flex-direction:column; gap:7px; background:rgba(99,102,241,0.05);">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
          <span style="font-size:12.5px; font-weight:600;">🌐 全局统一预设 <span class="nnwb-muted" style="font-weight:400;">(${gps.length})</span></span>
          <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="save-global-preset" ${state.globalPresetBusy ? 'disabled' : ''}>➕ 存当前</button>
            ${
              state.lastGlobalPresetUndo
                ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="undo-global-preset" ${state.globalPresetBusy ? 'disabled' : ''} title="无损退回切换「${escapeHtml(state.lastGlobalPresetUndo.gpName)}」前的状态">↩️ 撤销</button>`
                : ''
            }
            ${
              gps.length > 0
                ? `<button type="button" class="nnwb-btn nnwb-btn-sm ${state.globalPresetMgrOpen ? 'nnwb-btn-primary' : ''}" data-action="toggle-global-preset-mgr">${state.globalPresetMgrOpen ? '收起管理' : '⚙️ 管理'}</button>`
                : ''
            }
          </div>
        </div>
        ${
          gps.length === 0
            ? `<div class="nnwb-muted" style="font-size:11.5px;">把常用全局书及对应条目调好后点「➕ 存当前」，以后点一下即可同步切换全部全局书（不碰 Char 与 {{user}} 书）。</div>`
            : `<div class="nnwb-pills">
                ${gps
                  .map((g) => {
                    const bCnt = Object.keys(g.books || {}).length;
                    const hasLink = Object.values(g.books || {}).some((s) => s?.mode === 'preset');
                    return `<button type="button" class="nnwb-pill ${activeId === g.id ? 'active' : ''}" data-action="apply-global-preset" data-id="${escapeHtml(g.id)}" ${state.globalPresetBusy ? 'disabled' : ''} title="点击一键切换 ${bCnt} 本全局书">${hasLink ? '🧩 ' : '🌐 '}${escapeHtml(g.name)} <span style="opacity:0.75; font-size:11px;">(${bCnt}本)</span></button>`;
                  })
                  .join('')}
              </div>`
        }
        ${
          state.globalPresetMgrOpen && gps.length > 0
            ? `<div style="border-top:1px dashed var(--nn-border); padding-top:7px; display:flex; flex-direction:column; gap:6px;">
                <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer;">
                  <input type="checkbox" id="nnwb-gp-keep-extra" ${keepExtra ? 'checked' : ''} />
                  <span>保留后来新开的全局书（取消勾选则严格按预设恢复全局书单）</span>
                </label>
                ${gps
                  .map((g) => {
                    const bCnt = Object.keys(g.books || {}).length;
                    return `
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap; padding:5px 7px; border-radius:8px; border:1px solid var(--nn-border); background:var(--nn-card-bg, rgba(0,0,0,0.08));">
                        <div style="font-size:12.5px; font-weight:500;">${escapeHtml(g.name)} <span class="nnwb-muted" style="font-size:11px;">${bCnt} 本 · ${formatShortTime(g.updatedAt)}</span></div>
                        <div style="display:flex; gap:4px; flex-wrap:wrap;">
                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="overwrite-global-preset" data-id="${escapeHtml(g.id)}" ${state.globalPresetBusy ? 'disabled' : ''} title="用当前全部全局书的开关覆盖此预设">🔄 覆盖</button>
                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="edit-global-preset" data-id="${escapeHtml(g.id)}" title="为每本书指定跟随单书预设、全关或保持快照">🧩 联动</button>
                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="view-global-preset" data-id="${escapeHtml(g.id)}">👁️ 看内容</button>
                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="rename-global-preset" data-id="${escapeHtml(g.id)}">✏️</button>
                          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="del-global-preset" data-id="${escapeHtml(g.id)}">删</button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
            : ''
        }
      </div>
    `;
  }

  function renderGlobalPresetModal() {
    const m = state.globalPresetModal;
    if (!m) return '';
    const allSet = new Set(state.allNames);
    if (m.mode === 'view') {
      const gp = getGlobalPresets().find((g) => g.id === m.id);
      if (!gp) return '';
      const entries = Object.entries(gp.books || {});
      return `
        <div class="nnwb-submodal-backdrop" data-action="gp-modal-close">
          <div class="nnwb-submodal" role="dialog" aria-modal="true" style="max-width:480px; max-height:84dvh; overflow-y:auto; -webkit-overflow-scrolling:touch;" onclick="event.stopPropagation()">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <strong>👁️ 全局预设「${escapeHtml(gp.name)}」</strong>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="gp-modal-close">✕</button>
            </div>
            <div class="nnwb-preview-body" style="overflow-y:auto; display:flex; flex-direction:column; gap:8px;">
              <div class="nnwb-muted">共包含 ${entries.length} 本全局世界书（最后更新：${formatShortTime(gp.updatedAt) || '未知'}）</div>
              ${
                entries.length === 0
                  ? `<div class="nnwb-empty">当前预设未包含任何世界书</div>`
                  : entries
                      .map(([bn, spec]) => {
                        const exists = allSet.has(bn);
                        const mode = spec?.mode || 'snapshot';
                        let desc = '';
                        if (mode === 'all-off') {
                          desc = '⭕ 常驻开书 · 条目全关（保留🔒锁定）';
                        } else if (mode === 'preset') {
                          const pFound = (getBookData(bn).presets || []).find((p) => p.id === spec.presetId);
                          desc = pFound
                            ? `📌 联动单书预设：「${escapeHtml(pFound.name)}」（自动随单书更新）`
                            : `⚠️ 联动单书预设「${escapeHtml(spec.presetName || '')}」已被删除`;
                        } else {
                          const onCnt = Array.isArray(spec?.enabledUids) ? spec.enabledUids.length : 0;
                          const tot = Number(spec?.total) || (Array.isArray(spec?.knownUids) ? spec.knownUids.length : onCnt);
                          desc = `📸 静态快照：开 ${onCnt} / 共 ${tot} 条`;
                        }
                        return `
                          <div style="padding:8px 10px; border-radius:9px; border:1px solid var(--nn-border); display:flex; flex-direction:column; gap:3px;">
                            <div style="font-weight:600; font-size:13px;">${exists ? '📖' : '⚠️(已删)'} ${escapeHtml(bn)}</div>
                            <div class="nnwb-muted" style="font-size:12px;">${desc}</div>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
            <div class="nnwb-preview-foot" style="display:flex; justify-content:flex-end; gap:8px;">
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="edit-global-preset" data-id="${escapeHtml(gp.id)}">🧩 编辑联动</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="gp-modal-close">关闭</button>
            </div>
          </div>
        </div>
      `;
    }

    // edit mode
    const bookEntries = Object.entries(m.books || {});
    const availToAdd = state.allNames.filter((n) => !Object.prototype.hasOwnProperty.call(m.books || {}, n));
    return `
      <div class="nnwb-submodal-backdrop" data-action="gp-modal-close">
        <div class="nnwb-submodal" role="dialog" aria-modal="true" style="max-width:500px; max-height:84dvh; overflow-y:auto; -webkit-overflow-scrolling:touch;" onclick="event.stopPropagation()">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>🧩 编辑全局预设联动</strong>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="gp-modal-close">✕</button>
          </div>
          <div class="nnwb-preview-body" style="overflow-y:auto; display:flex; flex-direction:column; gap:8px;">
            <input type="text" class="nnwb-input" id="nnwb-gp-edit-name" value="${escapeHtml(m.name)}" placeholder="全局预设名称" />
            <div class="nnwb-muted" style="font-size:11.5px;">给每本全局书选择切换方式：选「📌 跟随单书预设」时，以后你在单书里点「🔄 覆盖」更新预设，这里会自动跟着变新。</div>
            ${
              bookEntries.length === 0
                ? `<div class="nnwb-empty">还没有世界书，请在下方添加</div>`
                : bookEntries
                    .map(([bn, spec]) => {
                      const presets = getBookData(bn).presets || [];
                      const curVal =
                        spec?.mode === 'all-off'
                          ? 'all-off'
                          : spec?.mode === 'preset' && spec.presetId
                          ? `preset:${spec.presetId}`
                          : 'snapshot';
                      const snapCnt = Array.isArray(spec?.enabledUids) ? spec.enabledUids.length : 0;
                      return `
                        <div style="padding:8px 10px; border-radius:9px; border:1px solid var(--nn-border); display:flex; flex-direction:column; gap:5px;">
                          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                            <span style="font-weight:600; font-size:12.5px; word-break:break-all;">📖 ${escapeHtml(bn)}</span>
                            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="gp-edit-remove-book" data-book="${escapeHtml(bn)}">移除</button>
                          </div>
                          <select class="nnwb-select nnwb-gp-book-mode" data-book="${escapeHtml(bn)}" style="width:100%;">
                            <option value="snapshot" ${curVal === 'snapshot' ? 'selected' : ''}>📸 保持当前快照（开 ${snapCnt} 条）</option>
                            <option value="all-off" ${curVal === 'all-off' ? 'selected' : ''}>⭕ 常驻开书但条目全关</option>
                            ${presets
                              .map(
                                (p) =>
                                  `<option value="preset:${escapeHtml(p.id)}" ${curVal === `preset:${p.id}` ? 'selected' : ''}>📌 跟随单书预设：${escapeHtml(p.name)}</option>`
                              )
                              .join('')}
                          </select>
                        </div>
                      `;
                    })
                    .join('')
            }
            ${
              availToAdd.length > 0
                ? `<div style="display:flex; gap:6px; align-items:center; padding-top:4px; border-top:1px dashed var(--nn-border);">
                    <select class="nnwb-select" id="nnwb-gp-add-book-select" style="flex:1;">
                      <option value="">＋ 添加一本世界书到本全局预设...</option>
                      ${availToAdd
                        .slice(0, 150)
                        .map((bn) => `<option value="${escapeHtml(bn)}">${escapeHtml(bn)}</option>`)
                        .join('')}
                    </select>
                    <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="gp-edit-add-book">添加</button>
                  </div>`
                : ''
            }
          </div>
          <div class="nnwb-preview-foot" style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="gp-modal-close">取消</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="gp-edit-save">💾 保存联动设置</button>
          </div>
        </div>
      </div>
    `;
  }

  async function applyPreset(presetId) {
    const bookName = state.currentBook;
    const bookData = getBookData(bookName);
    const preset = bookData.presets.find((p) => p.id === presetId);
    if (!preset) return;

    const lockedSet = new Set(bookData.lockedUids);
    const rules = preset.rules || {};
    const defaultUnknown = state.store.presetUnknownRule === 'keep' ? 'keep' : 'off';
    let changedCount = 0;

    try {
      await flushEntryPatches();
      let finalList = [];
      let prevEnabledMap = {};
      const preferredUids = Object.entries(rules)
        .filter(([, r]) => r === 'on')
        .map(([id]) => Number(id));
      await WB.updateEntries(bookName, (list) => {
        prevEnabledMap = Object.fromEntries((Array.isArray(list) ? list : []).map((e) => [e.uid, Boolean(e.enabled)]));
        const mapped = (Array.isArray(list) ? list : []).map((entry) => {
          const rule = rules[entry.uid] || defaultUnknown;
          if (rule === 'keep') return { ...entry };
          if (rule === 'off' && lockedSet.has(entry.uid)) return { ...entry };
          const nextEnabled = rule === 'on';
          if (entry.enabled !== nextEnabled) changedCount++;
          return { ...entry, enabled: nextEnabled };
        });
        const ex = enforceExclusiveFolders(bookName, mapped, preferredUids);
        changedCount += ex.changed;
        finalList = ex.entries;
        return finalList;
      });

      // 同步更新各文件夹总开关状态，避免出现“条目已开但文件夹开关还关着”的错位
      const enabledMap = new Map(finalList.map((e) => [e.uid, Boolean(e.enabled)]));
      let folderTouched = false;
      for (const f of bookData.folders || []) {
        const uids = Array.isArray(f.uids) ? f.uids.filter((id) => enabledMap.has(id)) : [];
        if (uids.length === 0) continue;
        const anyOn = uids.some((id) => enabledMap.get(id));
        const nextMuted = !anyOn;
        if (Boolean(f.muted) !== nextMuted || (f.savedStates && Object.keys(f.savedStates).length > 0)) {
          f.muted = nextMuted;
          f.savedStates = {};
          folderTouched = true;
        }
      }
      if (folderTouched) saveStore();

      state.lastSinglePresetUndo = { bookName, presetName: preset.name, enabledMap: prevEnabledMap };
      notify(`已应用「${preset.name}」，变更 ${changedCount} 条`, 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`应用预设失败：${err.message}`, 'error');
    }
  }

  async function saveInlinePreviewEntry(uid) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const orig = state.entries.find((e) => e.uid === uid);
    if (!orig) return;
    const dKey = `${bookName}:${uid}`;
    const nextName =
      dKey in state.inlinePreviewNameDrafts
        ? state.inlinePreviewNameDrafts[dKey]
        : state.unsavedDrafts[dKey]?.name ?? orig.name ?? '';
    const nextContent =
      dKey in state.inlinePreviewDrafts
        ? state.inlinePreviewDrafts[dKey]
        : state.unsavedDrafts[dKey]?.content ?? orig.content ?? '';
    state.lastSavedSnapshots[dKey] = {
      name: orig.name || '',
      content: orig.content || '',
    };
    try {
      await flushEntryPatches();
      await WB.updateEntries(bookName, (list) =>
        list.map((e) => (e.uid === uid ? { ...e, enabled: Boolean(e.enabled), name: nextName, content: nextContent } : e))
      );
      delete state.inlinePreviewDrafts[dKey];
      delete state.inlinePreviewNameDrafts[dKey];
      delete state.unsavedDrafts[dKey];
      if (state.selectedEntryUid === uid) {
        state.singleDraftName = nextName;
        state.singleDraftContent = nextContent;
      }
      state.entries = await WB.getEntries(bookName);
      notify('已保存条目修改', 'success');
      renderModalContent(true);
    } catch (err) {
      notify(`保存失败：${err.message}`, 'error');
    }
  }


  // ==================== v3.8.5: 安全替换引擎（跳过已有宏 + 英文整词防误伤） ====================
  const SUPPORTS_LOOKBEHIND = (() => {
    try {
      new RegExp('(?<![A-Za-z0-9_])a');
      return true;
    } catch {
      return false;
    }
  })();

  function runSafeReplace(srcText, findStr, replaceStr, opts = {}) {
    const text = String(srcText || '');
    const needle = String(findStr || '');
    if (!needle) return { text, count: 0 };
    const caseSensitive = Boolean(opts.caseSensitive);
    const skipMacros = opts.skipMacros !== false;
    const wholeWord = opts.wholeWord !== false;
    const rep = String(replaceStr ?? '');

    const needleHasMacro = needle.includes('{{') || needle.includes('}}');
    const effectiveSkipMacros = skipMacros && !needleHasMacro;
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const startWord = wholeWord && !needleHasMacro && /^[A-Za-z0-9_]/.test(needle);
    const endWord = wholeWord && !needleHasMacro && /[A-Za-z0-9_]$/.test(needle);
    const flags = caseSensitive ? 'g' : 'gi';

    let totalCount = 0;
    const replaceSegment = (seg) => {
      if (!seg) return seg;
      if (startWord && !SUPPORTS_LOOKBEHIND) {
        const re = new RegExp(`(^|[^A-Za-z0-9_])(${escaped})${endWord ? '(?![A-Za-z0-9_])' : ''}`, flags);
        return seg.replace(re, (_m, p1) => {
          totalCount++;
          return p1 + rep;
        });
      }
      const prefix = startWord ? '(?<![A-Za-z0-9_])' : '';
      const suffix = endWord ? '(?![A-Za-z0-9_])' : '';
      const re = new RegExp(`${prefix}${escaped}${suffix}`, flags);
      return seg.replace(re, () => {
        totalCount++;
        return rep;
      });
    };

    if (!effectiveSkipMacros) {
      return { text: replaceSegment(text), count: totalCount };
    }
    const parts = text.split(/(\{\{[^{}]*\}\})/g);
    for (let i = 0; i < parts.length; i += 2) {
      parts[i] = replaceSegment(parts[i]);
    }
    return { text: parts.join(''), count: totalCount };
  }

  // ==================== v3.8.5: 全家桶共享常用语（ning_shared_snippets_v1） ====================
  function readSharedSnippets() {
    try {
      const raw = WIN.localStorage.getItem(SHARED_SNIPPETS_KEY);
      if (!raw) return { items: [], updatedAt: 0 };
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed?.items) ? parsed.items : Array.isArray(parsed) ? parsed : [];
      const items = list
        .filter((x) => x && typeof x === 'object' && typeof x.text === 'string' && x.text.length > 0)
        .map((x, idx) => ({
          id: String(x.id || `sn_${idx}`),
          label: String(x.label || x.text.replace(/\$\|/g, '').slice(0, 14) || `常用语${idx + 1}`).trim(),
          text: String(x.text),
        }));
      return { items, updatedAt: Number(parsed?.updatedAt) || 0 };
    } catch {
      return { items: [], updatedAt: 0 };
    }
  }

  function writeSharedSnippets(items) {
    const clean = (Array.isArray(items) ? items : [])
      .filter((x) => x && typeof x.text === 'string' && x.text.length > 0)
      .map((x, idx) => ({
        id: String(x.id || `sn_${Date.now().toString(36)}_${idx}`),
        label: String(x.label || x.text.replace(/\$\|/g, '').slice(0, 14) || `常用语${idx + 1}`).trim().slice(0, 24),
        text: String(x.text),
      }));
    try {
      WIN.localStorage.setItem(
        SHARED_SNIPPETS_KEY,
        JSON.stringify({ items: clean, updatedAt: Date.now() })
      );
      broadcastSuiteSync('snippets');
    } catch (err) {
      notify(`保存常用语失败：${err.message || err}`, 'error');
    }
  }

  function openSnippetsModal(editId = '') {
    const { items } = readSharedSnippets();
    const editing = editId ? items.find((x) => x.id === editId) : null;
    state.snippetsModal = {
      editId: editing ? editing.id : '',
      label: editing ? editing.label : '',
      text: editing ? editing.text : '',
    };
    renderModalContent(true);
  }

  function saveSnippetFromModal() {
    const m = state.snippetsModal;
    if (!m) return;
    const text = String(m.text || '');
    if (!text.trim()) {
      notify('请先输入常用语内容', 'warning');
      return;
    }
    const label = String(m.label || '').trim() || text.replace(/\$\|/g, '').trim().slice(0, 14) || '常用语';
    const { items } = readSharedSnippets();
    if (m.editId) {
      const target = items.find((x) => x.id === m.editId);
      if (target) {
        target.label = label.slice(0, 24);
        target.text = text;
      }
    } else {
      items.push({
        id: 'sn_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
        label: label.slice(0, 24),
        text,
      });
    }
    writeSharedSnippets(items);
    m.editId = '';
    m.label = '';
    m.text = '';
    notify('常用语已保存（全家桶实时同步）', 'success');
    renderModalContent(true);
  }

  function deleteSharedSnippet(id) {
    const { items } = readSharedSnippets();
    const next = items.filter((x) => x.id !== id);
    writeSharedSnippets(next);
    if (state.snippetsModal?.editId === id) {
      state.snippetsModal.editId = '';
      state.snippetsModal.label = '';
      state.snippetsModal.text = '';
    }
    renderModalContent(true);
  }

  function moveSharedSnippet(id, dir) {
    const { items } = readSharedSnippets();
    const idx = items.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const [it] = items.splice(idx, 1);
    items.splice(nextIdx, 0, it);
    writeSharedSnippets(items);
    renderModalContent(true);
  }

  function renderSnippetsModal() {
    const m = state.snippetsModal;
    if (!m) return '';
    const { items } = readSharedSnippets();
    return `
      <div class="nnwb-submodal-backdrop" data-action="close-snippets-modal-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true" style="max-height: 84dvh; overflow-y: auto; -webkit-overflow-scrolling: touch;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>📌 全家桶共享常用语管理</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-snippets-modal">✕</button>
          </div>
          <div class="nnwb-muted" style="font-size:12px;">世界书管理与预设助手共用此列表；正文里可用 <code>$|</code> 标记插入后光标落点（例如 <code>&lt;note&gt;$|&lt;/note&gt;</code>）。</div>
          <div class="nnwb-card" style="margin:0; padding:8px 10px; display:flex; flex-direction:column; gap:6px;">
            <input type="text" class="nnwb-input" id="nnwb-snippet-label" placeholder="按钮短标签（可选，如：内心独白）" value="${escapeHtml(
              m.label || ''
            )}" />
            <textarea class="nnwb-textarea" id="nnwb-snippet-text" style="min-height:74px;" placeholder="常用语内容（可用 $| 指定光标落点）...">${escapeHtml(
              m.text || ''
            )}</textarea>
            <div class="nnwb-toolbar" style="justify-content:flex-end;">
              ${
                m.editId
                  ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="snippet-cancel-edit">取消编辑</button>`
                  : ''
              }
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="snippet-save">${
                m.editId ? '💾 保存修改' : '＋ 添加常用语'
              }</button>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px; max-height:36vh; overflow-y:auto;">
            ${
              items.length === 0
                ? `<div class="nnwb-empty">还没有添加常用语，在上方输入即可添加</div>`
                : items
                    .map(
                      (it, idx) => `
                  <div class="nnwb-card" style="margin:0; padding:7px 9px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <div style="min-width:0; flex:1;">
                      <div style="font-weight:600; font-size:13px;">${escapeHtml(it.label)}</div>
                      <div class="nnwb-muted" style="font-size:11.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                        it.text
                      )}</div>
                    </div>
                    <div style="display:flex; gap:4px; flex-shrink:0;">
                      <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="snippet-move" data-id="${escapeHtml(
                        it.id
                      )}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                      <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="snippet-move" data-id="${escapeHtml(
                        it.id
                      )}" data-dir="1" ${idx === items.length - 1 ? 'disabled' : ''}>↓</button>
                      <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="snippet-edit" data-id="${escapeHtml(
                        it.id
                      )}">✏️</button>
                      <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="snippet-del" data-id="${escapeHtml(
                        it.id
                      )}">🗑️</button>
                    </div>
                  </div>`
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;
  }

  // ==================== v3.8.5: 聊天/角色绑定快照改名与查看内容 ====================
  function renameBookBinding(kind) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const bookData = getBookData(bookName);
    const chatInfo = getCurrentChatContextInfo();
    const bind =
      kind === 'chat'
        ? chatInfo.chatKey && bookData.chatBindings[chatInfo.chatKey]
        : chatInfo.charKey && bookData.charBindings[chatInfo.charKey];
    if (!bind) {
      notify('当前没有可改名的绑定快照', 'warning');
      return;
    }
    const nextName = WIN.prompt('输入自定义备注名（如「校园甜宠·只开日常书」，留空恢复默认）：', bind.label || '');
    if (nextName === null) return;
    const trimmed = nextName.trim();
    if (trimmed) {
      bind.label = trimmed.slice(0, 48);
      bind.customLabel = true;
    } else {
      bind.customLabel = false;
      if (bind.presetId) {
        const presets = bookData.presets || [];
        bind.label = presets.find((p) => p.id === bind.presetId)?.name || '';
      } else {
        const onCount = Array.isArray(bind.enabledUids) ? bind.enabledUids.length : 0;
        bind.label = `绑定快照（开 ${onCount} 条）`;
      }
    }
    saveStore();
    notify('已更新绑定备注名', 'success');
    renderModalContent(true);
  }

  function openBindEntriesModal(kind) {
    const bookName = state.currentBook;
    if (!bookName) return;
    const bookData = getBookData(bookName);
    const chatInfo = getCurrentChatContextInfo();
    const bind =
      kind === 'chat'
        ? chatInfo.chatKey && bookData.chatBindings[chatInfo.chatKey]
        : chatInfo.charKey && bookData.charBindings[chatInfo.charKey];
    if (!bind) {
      notify('当前没有可查看的绑定快照', 'warning');
      return;
    }
    const presets = bookData.presets || [];
    let presetName = '';
    let enabledSet = new Set();
    if (bind.presetId) {
      const p = presets.find((x) => x.id === bind.presetId);
      if (!p) {
        notify('绑定的预设已被删除', 'warning');
        return;
      }
      presetName = p.name || '(未命名预设)';
      const defaultUnknown = state.store.presetUnknownRule === 'keep' ? 'keep' : 'off';
      for (const e of state.entries) {
        const rule = p.rules?.[e.uid] || defaultUnknown;
        if (rule === 'on' || (rule === 'keep' && e.enabled)) enabledSet.add(e.uid);
      }
    } else if (Array.isArray(bind.enabledUids)) {
      bind.enabledUids.forEach((uid) => enabledSet.add(Number(uid)));
    }

    const enabledEntries = state.entries
      .filter((e) => enabledSet.has(e.uid))
      .map((e) => ({
        uid: e.uid,
        name: e.name || `(UID ${e.uid})`,
        light: getEntryLightInfo(e),
        tokens: estimateTokens(e.content),
      }));
    const totalTokens = enabledEntries.reduce((sum, x) => sum + x.tokens, 0);
    state.bindEntriesModal = {
      kind,
      title: kind === 'chat' ? '💬 本聊天绑定快照内容' : `🎭 角色「${chatInfo.charName}」绑定快照内容`,
      label: bind.label || '',
      presetName,
      enabledEntries,
      totalTokens,
    };
    renderModalContent(true);
  }

  function renderBindEntriesModal() {
    const m = state.bindEntriesModal;
    if (!m) return '';
    return `
      <div class="nnwb-submodal-backdrop" data-action="close-bind-entries-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true" style="max-height: 80dvh; overflow-y: auto; -webkit-overflow-scrolling: touch;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>${escapeHtml(m.title)}</strong>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-bind-entries">✕</button>
          </div>
          <div class="nnwb-toolbar" style="justify-content:space-between;">
            <span class="nnwb-muted">
              ${m.label ? `备注：<b>${escapeHtml(m.label)}</b>` : ''}
              ${m.presetName ? `${m.label ? ' · ' : ''}预设：<b>${escapeHtml(m.presetName)}</b>` : ''}
            </span>
            <span class="nnwb-badge nnwb-badge-blue">已开 ${m.enabledEntries.length} 条 · ~${m.totalTokens}t</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px; max-height:48vh; overflow-y:auto;">
            ${
              m.enabledEntries.length === 0
                ? `<div class="nnwb-empty">该快照未记录开启任何条目</div>`
                : m.enabledEntries
                    .map(
                      (it) => `
                  <div class="nnwb-card" style="margin:0; padding:7px 10px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <span style="min-width:0; flex:1; font-size:13px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                      it.name
                    )}</span>
                    <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
                      <span class="nnwb-badge ${it.light.cls}">${it.light.icon}</span>
                      <span class="nnwb-badge nnwb-badge-muted">~${it.tokens}t</span>
                    </div>
                  </div>`
                    )
                    .join('')
            }
          </div>
          <div class="nnwb-toolbar" style="justify-content:flex-end;">
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="close-bind-entries">关闭</button>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== v3.8.5: 批量标色 & 按色标一键全开/全关 ====================
  function batchSetEntryColor(colorId) {
    const bookName = state.currentBook;
    if (!bookName || state.batchSelectedUids.size === 0) return;
    const bookData = getBookData(bookName);
    if (!bookData.colorTags || typeof bookData.colorTags !== 'object') bookData.colorTags = {};
    let count = 0;
    state.batchSelectedUids.forEach((uid) => {
      if (colorId) bookData.colorTags[uid] = colorId;
      else delete bookData.colorTags[uid];
      count++;
    });
    saveStore();
    notify(
      colorId ? `已为 ${count} 条标注「${getColorTagLabel(colorId)}」色标` : `已清除 ${count} 条色标`,
      'success'
    );
    renderModalContent(true);
  }

  async function toggleColorFilterEntries(enableBool) {
    const bookName = state.currentBook;
    const colorId = state.entryColorFilter;
    if (!bookName || !colorId || colorId === 'all') return;
    const bookData = getBookData(bookName);
    const lockedSet = new Set(bookData.lockedUids || []);
    const targetUids = new Set();
    let lockedSkipped = 0;
    for (const e of state.entries) {
      if (bookData.colorTags?.[e.uid] !== colorId) continue;
      if (lockedSet.has(e.uid)) {
        lockedSkipped++;
        continue;
      }
      if (Boolean(e.enabled) !== Boolean(enableBool)) {
        targetUids.add(e.uid);
      }
    }
    if (targetUids.size === 0) {
      notify(
        lockedSkipped > 0
          ? `没有需要变更的条目（已保护 ${lockedSkipped} 条🔒锁定条目）`
          : `当前「${getColorTagLabel(colorId)}」条目已全部处于目标状态`,
        'info'
      );
      return;
    }
    try {
      await flushEntryPatches();
      let finalList = [];
      let exclusiveDisabled = 0;
      await WB.updateEntries(bookName, (list) => {
        let nextList = (Array.isArray(list) ? list : []).map((e) =>
          targetUids.has(e.uid) ? { ...e, enabled: Boolean(enableBool) } : e
        );
        if (enableBool) {
          const ex = enforceExclusiveFolders(bookName, nextList, Array.from(targetUids));
          nextList = ex.entries;
          exclusiveDisabled = ex.changed;
        }
        finalList = nextList;
        return nextList;
      });
      if (syncFolderMutedStatesForBook(bookName, finalList)) saveStore();
      notify(
        `已${enableBool ? '开启' : '关闭'} ${targetUids.size} 条「${getColorTagLabel(colorId)}」条目${
          lockedSkipped > 0 ? `（跳过 ${lockedSkipped} 条🔒锁定条目）` : ''
        }${exclusiveDisabled > 0 ? `（单选互斥自动关闭 ${exclusiveDisabled} 条）` : ''}`,
        'success'
      );
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`批量操作失败：${err.message || err}`, 'error');
    }
  }

  function countSingleFindMatches(content, needle, caseSensitive, skipMacros = true, wholeWord = true) {
    if (!needle) return 0;
    return runSafeReplace(content, needle, '', { caseSensitive, skipMacros, wholeWord }).count;
  }

  function runSingleEntryReplace() {
    const needle = state.singleFindText;
    if (!needle) {
      notify('请先输入要查找的内容', 'warning');
      return;
    }
    const currentText = String(state.singleDraftContent || '');
    const res = runSafeReplace(currentText, needle, state.singleReplaceText || '', {
      caseSensitive: state.singleFindCase,
      skipMacros: state.singleSkipMacros !== false,
      wholeWord: state.singleWholeWord !== false,
    });
    if (res.count === 0) {
      notify('当前条目未找到匹配内容', 'warning');
      return;
    }
    const matches = { length: res.count };
    const nextText = res.text;
    state.singleDraftContent = nextText;
    if (state.currentBook && state.selectedEntryUid != null) {
      const dKey = `${state.currentBook}:${state.selectedEntryUid}`;
      state.unsavedDrafts[dKey] = {
        name: state.singleDraftName,
        content: state.singleDraftContent,
      };
      if (state.expandedPreviewUids.has(state.selectedEntryUid)) {
        state.inlinePreviewDrafts[dKey] = state.singleDraftContent;
      }
    }
    notify(`已在本条替换 ${matches.length} 处，记得点「保存覆盖」生效`, 'success');
    renderModalContent(true);
  }

  async function saveSingleEntry() {
    const bookName = state.currentBook;
    const targetUid = state.selectedEntryUid;
    if (!bookName || targetUid == null) return;
    const key = `${bookName}:${targetUid}`;
    const prevEntry = state.entries.find((e) => e.uid === targetUid);
    if (prevEntry) {
      state.lastSavedSnapshots[key] = {
        name: prevEntry.name || '',
        content: prevEntry.content || '',
      };
    }
    try {
      await flushEntryPatches();
      await WB.updateEntries(bookName, (list) =>
        list.map((e) =>
          e.uid === targetUid
            ? { ...e, enabled: Boolean(e.enabled), name: state.singleDraftName, content: state.singleDraftContent }
            : e
        )
      );
      delete state.unsavedDrafts[key];
      delete state.inlinePreviewDrafts[key];
      delete state.inlinePreviewNameDrafts[key];
      notify('条目内容已保存（已保留上一版快照可撤回）', 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`保存失败：${err.message}`, 'error');
    }
  }

  function undoSingleEntry() {
    const key = `${state.currentBook}:${state.selectedEntryUid}`;
    const snap = state.lastSavedSnapshots[key];
    if (!snap) {
      notify('暂无可撤回的上一版快照', 'warning');
      return;
    }
    if (!WIN.confirm('确定将编辑框恢复为上一次保存前的内容吗？（恢复后点「保存覆盖」即写入世界书）')) return;
    state.singleDraftName = snap.name;
    state.singleDraftContent = snap.content;
    state.unsavedDrafts[key] = { name: snap.name, content: snap.content };
    notify('已恢复上一版内容，记得点「保存覆盖」写入', 'info');
    renderModalContent(true);
  }

  function applyTextareaSnippetInsert(ta, targetId, insertText, cursorOffset) {
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const val = ta.value;
    const prevScrollTop = ta.scrollTop;

    ta.value = val.slice(0, start) + insertText + val.slice(end);
    if (targetId === 'nnwb-new-entry-content') {
      if (state.creatingEntry) state.creatingEntry.content = ta.value;
    } else {
      state.singleDraftContent = ta.value;
      if (state.currentBook && state.selectedEntryUid != null) {
        const dKey = `${state.currentBook}:${state.selectedEntryUid}`;
        state.unsavedDrafts[dKey] = { name: state.singleDraftName, content: ta.value };
      }
      const infoEl = DOC.getElementById('nnwb-single-token-info');
      if (infoEl) infoEl.textContent = `约 ${ta.value.length} 字 / ~${estimateTokens(ta.value)} tokens`;
    }

    const nextPos = start + cursorOffset;
    const restoreCaret = () => {
      try {
        ta.focus({ preventScroll: true });
        ta.setSelectionRange(nextPos, nextPos);
        ta.scrollTop = prevScrollTop;
      } catch {}
    };
    restoreCaret();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(restoreCaret);
    }
  }

  // 丰富快捷字符栏（- 放在最前面，支持编辑区与新建条目区，v3.8.5 修复手机端光标落点与失焦漂移）
  function insertSnippet(snippetType, targetId = 'nnwb-single-textarea') {
    const ta = DOC.getElementById(targetId || 'nnwb-single-textarea');
    if (!ta) return;
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const selected = ta.value.slice(start, end);

    const pairs = {
      bold: ['**', '**'],
      italic: ['*', '*'],
      angle: ['<', '>'],
      quote: ['"', '"'],
      bracket: ['[', ']'],
      brace: ['{{', '}}'],
      icode: ['`', '`'],
    };

    const plains = {
      dash: '- ',
      h1: '# ',
      h2: '## ',
      h3: '### ',
      user: '{{user}}',
      char: '{{char}}',
      hr: '\n---\n',
    };

    let insertText = '';
    let cursorOffset = 0;

    if (snippetType === 'tagpair') {
      insertText = selected ? `<${selected}></${selected}>` : '<></>';
      cursorOffset = selected ? selected.length + 2 : 2;
    } else if (snippetType === 'tagend') {
      insertText = selected ? `</${selected}>` : '</>';
      cursorOffset = selected ? insertText.length : 2;
    } else if (pairs[snippetType]) {
      const [pre, suf] = pairs[snippetType];
      insertText = `${pre}${selected}${suf}`;
      cursorOffset = selected ? insertText.length : pre.length;
    } else if (plains[snippetType]) {
      insertText = plains[snippetType];
      cursorOffset = insertText.length;
    } else {
      return;
    }

    applyTextareaSnippetInsert(ta, targetId, insertText, cursorOffset);
  }

  function insertCustomSnippetById(snippetId, targetId = 'nnwb-single-textarea') {
    const ta = DOC.getElementById(targetId || 'nnwb-single-textarea');
    if (!ta) return;
    const { items } = readSharedSnippets();
    const found = items.find((x) => x.id === snippetId);
    if (!found) return;
    const raw = String(found.text || '');
    const markerIdx = raw.indexOf('$|');
    let insertText = raw;
    let cursorOffset = raw.length;
    if (markerIdx >= 0) {
      insertText = raw.slice(0, markerIdx) + raw.slice(markerIdx + 2);
      cursorOffset = markerIdx;
    }
    applyTextareaSnippetInsert(ta, targetId, insertText, cursorOffset);
  }

  function getBatchReplaceFolderUidSet() {
    if (state.batchScope !== 'folder' || !state.batchFolderFilter) return null;
    const bookData = getBookData(state.currentBook);
    const f = (bookData.folders || []).find((x) => x.id === state.batchFolderFilter);
    return f ? new Set(f.uids || []) : new Set();
  }

  function matchBatchReplaceScope(e, folderUidSet) {
    if (state.batchScope === 'on' && !e.enabled) return false;
    if (state.batchScope === 'off' && e.enabled) return false;
    if (state.batchScope === 'folder') {
      if (!folderUidSet || !folderUidSet.has(e.uid)) return false;
    }
    if (state.batchScope === 'selected') {
      if (!state.batchReplaceTargetUids || !state.batchReplaceTargetUids.has(e.uid)) return false;
    }
    return true;
  }

  function computeBatchMatches() {
    const findStr = state.batchFind;
    if (!findStr) {
      notify('请先输入查找内容', 'warning');
      return;
    }
    if (state.batchScope === 'folder' && !state.batchFolderFilter) {
      notify('请先选择要筛选的文件夹', 'warning');
      return;
    }
    const folderUidSet = getBatchReplaceFolderUidSet();
    const replaceOpts = {
      caseSensitive: state.batchCaseSensitive,
      skipMacros: state.batchSkipMacros !== false,
      wholeWord: state.batchWholeWord !== false,
    };
    const matched = [];
    let totalMatches = 0;

    for (const e of state.entries) {
      if (!matchBatchReplaceScope(e, folderUidSet)) continue;
      const res = runSafeReplace(e.content || '', findStr, '', replaceOpts);
      if (res.count > 0) {
        totalMatches += res.count;
        matched.push({ uid: e.uid, name: e.name || `(UID ${e.uid})`, count: res.count });
      }
    }
    state.batchPreview = { totalMatches, entries: matched };
    state.batchPreviewSelectedUids = new Set(matched.map((m) => m.uid));
    renderModalContent(true);
  }

  async function executeBatchReplace() {
    const findStr = state.batchFind;
    if (!findStr) return;
    if (!state.batchPreview || state.batchPreviewSelectedUids.size === 0) {
      notify('请先勾选至少一条要替换的命中条目', 'warning');
      return;
    }
    const allowedUids = new Set(state.batchPreviewSelectedUids);
    const replaceOpts = {
      caseSensitive: state.batchCaseSensitive,
      skipMacros: state.batchSkipMacros !== false,
      wholeWord: state.batchWholeWord !== false,
    };
    const replacement = state.batchReplace;
    let affectedEntries = 0;
    const undoItems = [];

    try {
      await flushEntryPatches();
      await WB.updateEntries(state.currentBook, (list) =>
        list.map((e) => {
          if (!allowedUids.has(e.uid)) return e;
          const content = e.content || '';
          const res = runSafeReplace(content, findStr, replacement, replaceOpts);
          if (res.count === 0) return e;
          affectedEntries++;
          undoItems.push({ uid: e.uid, content });
          return { ...e, enabled: Boolean(e.enabled), content: res.text };
        })
      );
      if (undoItems.length > 0) {
        state.lastBatchReplaceUndo = {
          bookName: state.currentBook,
          findStr,
          replacement,
          items: undoItems,
        };
      }
      state.batchPreview = null;
      state.batchPreviewSelectedUids.clear();
      notify(`已替换 ${affectedEntries} 条世界书（可一键撤回）`, 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`替换失败：${err.message}`, 'error');
    }
  }

  async function undoLastBatchReplace() {
    const snap = state.lastBatchReplaceUndo;
    if (!snap || snap.bookName !== state.currentBook || !Array.isArray(snap.items) || snap.items.length === 0) {
      notify('当前书没有可撤回的批量替换记录', 'warning');
      return;
    }
    const map = new Map(snap.items.map((x) => [x.uid, x.content]));
    try {
      await WB.updateEntries(state.currentBook, (list) =>
        list.map((e) => (map.has(e.uid) ? { ...e, content: map.get(e.uid) } : e))
      );
      state.lastBatchReplaceUndo = null;
      notify(`已撤回上次批量替换（恢复 ${map.size} 条原正文）`, 'success');
      await refreshCurrentBook(true);
    } catch (err) {
      notify(`撤回失败：${err.message}`, 'error');
    }
  }

  function cycleTheme() {
    const idx = ALL_THEMES.indexOf(state.store.theme);
    state.store.theme = ALL_THEMES[(idx + 1) % ALL_THEMES.length];
    saveStore();
    pushAppearanceToShared(true);
    renderModalContent(true);
  }

  function getThemeIcon(t) {
    if (t === 'light') return '☀️';
    if (t === 'dark') return '🌙';
    if (t === 'glass-ice') return '🧊';
    if (t === 'glass-ios26') return '🍏';
    return '🫧';
  }

  function getThemeLabel(t) {
    if (t === 'light') return '☀️ 日间';
    if (t === 'dark') return '🌙 夜间';
    if (t === 'glass-ice') return '🧊 淡蓝玻璃';
    if (t === 'glass-ios26') return '🍏 iOS26玻璃';
    return '🫧 夜间玻璃';
  }

  function applyImportedStore(rawText) {
    const parsed = JSON.parse(String(rawText || '{}'));
    if (!parsed || typeof parsed !== 'object') throw new Error('格式无效');
    if (parsed._app === SUITE_BUNDLE_APP) {
      return importSuiteBundle(parsed);
    }
    state.store = {
      theme: ALL_THEMES.includes(parsed.theme) ? parsed.theme : state.store.theme,
      glassOpacity: Number.isFinite(Number(parsed.glassOpacity)) ? Math.max(15, Math.min(85, Number(parsed.glassOpacity))) : state.store.glassOpacity,
      glassBlur: Number.isFinite(Number(parsed.glassBlur)) ? Math.max(4, Math.min(36, Number(parsed.glassBlur))) : state.store.glassBlur,
      buttons: { ...DEFAULT_STORE.buttons, ...(parsed.buttons || {}) },
      floatingPos: { ...DEFAULT_STORE.floatingPos, ...(parsed.floatingPos || {}) },
      floatingIcon: typeof parsed.floatingIcon === 'string' && parsed.floatingIcon.trim() ? parsed.floatingIcon.trim().slice(0, 4) : state.store.floatingIcon,
      floatingSize: Number.isFinite(Number(parsed.floatingSize)) ? Math.max(28, Math.min(64, Number(parsed.floatingSize))) : state.store.floatingSize,
      floatingIdleOpacity: Number.isFinite(Number(parsed.floatingIdleOpacity)) ? Math.max(10, Math.min(85, Number(parsed.floatingIdleOpacity))) : state.store.floatingIdleOpacity,
      floatingTuckDepth: Number.isFinite(Number(parsed.floatingTuckDepth)) ? Math.max(0, Math.min(80, Number(parsed.floatingTuckDepth))) : state.store.floatingTuckDepth,
      fontPreset: ['default', 'serif', 'round', 'mono', 'local', 'custom'].includes(parsed.fontPreset) ? parsed.fontPreset : state.store.fontPreset,
      customFontUrl: typeof parsed.customFontUrl === 'string' ? parsed.customFontUrl.trim() : state.store.customFontUrl,
      customFontName: typeof parsed.customFontName === 'string' ? parsed.customFontName.trim() : state.store.customFontName,
      localFontId: typeof parsed.localFontId === 'string' ? parsed.localFontId.trim() : state.store.localFontId,
      localFontName: typeof parsed.localFontName === 'string' ? parsed.localFontName.trim() : state.store.localFontName,
      localFontSize: Number.isFinite(Number(parsed.localFontSize)) ? Math.max(0, Number(parsed.localFontSize)) : state.store.localFontSize,
      syncSharedFont: typeof parsed.syncSharedFont === 'boolean' ? parsed.syncSharedFont : state.store.syncSharedFont,
      syncSharedAppearance: typeof parsed.syncSharedAppearance === 'boolean' ? parsed.syncSharedAppearance : state.store.syncSharedAppearance,
      syncFabAutoStagger: typeof parsed.syncFabAutoStagger === 'boolean' ? parsed.syncFabAutoStagger : state.store.syncFabAutoStagger,
      fontSize: Number.isFinite(Number(parsed.fontSize)) ? Math.max(12, Math.min(18, Number(parsed.fontSize))) : state.store.fontSize,
      customCss:
        typeof parsed.customCss === 'string' && parsed.customCss.trim()
          ? WIN.confirm('该备份包含自定义 CSS 主题代码，是否一并应用？（点取消则仅恢复世界书配置，不覆盖样式）')
            ? parsed.customCss
            : state.store.customCss
          : state.store.customCss,
      customCssSkins: Array.isArray(parsed.customCssSkins)
        ? parsed.customCssSkins.filter((s) => s && typeof s.name === 'string' && typeof s.css === 'string')
        : state.store.customCssSkins,
      colorTagNames: parsed.colorTagNames ? normalizeColorTagNames(parsed.colorTagNames) : (state.store.colorTagNames || {}),
      entryViewMode: parsed.entryViewMode === 'flat' ? 'flat' : 'folder',
      presetUnknownRule: parsed.presetUnknownRule === 'keep' ? 'keep' : 'off',
      presetMaskMode: ['none', 'blur', 'first', 'hidden'].includes(parsed.presetMaskMode)
        ? parsed.presetMaskMode
        : state.store.presetMaskMode,
      homeDefaultMode: ['all', 'current', 'user_entries', 'char_entries'].includes(parsed.homeDefaultMode)
        ? parsed.homeDefaultMode
        : state.store.homeDefaultMode,
      entryPreviewMode: parsed.entryPreviewMode === 'inline' ? 'inline' : state.store.entryPreviewMode,
      rememberLastView: typeof parsed.rememberLastView === 'boolean' ? parsed.rememberLastView : state.store.rememberLastView,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      scanConfig: {
        mode: ['whitelist', 'blacklist', 'all'].includes(parsed.scanConfig?.mode)
          ? parsed.scanConfig.mode
          : 'whitelist',
        whitelist: Array.isArray(parsed.scanConfig?.whitelist) ? parsed.scanConfig.whitelist : [],
        blacklist: Array.isArray(parsed.scanConfig?.blacklist) ? parsed.scanConfig.blacklist : [],
      },
      suiteSnapshots: {
        chats:
          parsed.suiteSnapshots?.chats && typeof parsed.suiteSnapshots.chats === 'object'
            ? parsed.suiteSnapshots.chats
            : state.store.suiteSnapshots?.chats || {},
        chars:
          parsed.suiteSnapshots?.chars && typeof parsed.suiteSnapshots.chars === 'object'
            ? parsed.suiteSnapshots.chars
            : state.store.suiteSnapshots?.chars || {},
        scenes: Array.isArray(parsed.suiteSnapshots?.scenes)
          ? parsed.suiteSnapshots.scenes
          : state.store.suiteSnapshots?.scenes || [],
      },
      globalPresets: Array.isArray(parsed.globalPresets)
        ? parsed.globalPresets.filter((g) => g && typeof g.id === 'string' && typeof g.name === 'string')
        : state.store.globalPresets || [],
      globalPresetKeepExtra:
        parsed.globalPresetKeepExtra === undefined
          ? state.store.globalPresetKeepExtra !== false
          : Boolean(parsed.globalPresetKeepExtra),
      lastGlobalPresetId:
        typeof parsed.lastGlobalPresetId === 'string'
          ? parsed.lastGlobalPresetId
          : state.store.lastGlobalPresetId || '',
      books: parsed.books && typeof parsed.books === 'object' ? parsed.books : {},
    };
    saveStore();
    applyCustomFontAndCss();
    mountEntryButtons();
    state.showPasteImport = false;
    state.pasteImportText = '';
    notify('备份导入成功', 'success');
    renderModalContent(true);
  }

  function exportBackup() {
    const payload = {
      _PRIVACY_WARNING: '⚠️ 个人配置备份，含世界书分组、预设名与聊天绑定记录，仅限本人留存，请勿随意分享给他人或上传公开群',
      ...state.store,
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    const fileName = `nnwb-backup-PRIVATE-${new Date().toISOString().slice(0, 10)}.json`;
    try {
      const BlobCtor = WIN.Blob || Blob;
      const URLApi = WIN.URL || URL;
      const blob = new BlobCtor([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URLApi.createObjectURL(blob);
      const a = DOC.createElement('a');
      a.href = url;
      a.download = fileName;
      a.rel = 'noopener';
      a.style.display = 'none';
      DOC.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          a.remove();
          URLApi.revokeObjectURL(url);
        } catch {
          // ignore
        }
      }, 15000);
      notify('已触发下载（含个人隐私记录，仅限本人留存，切勿外传！）', 'info');
    } catch (err) {
      notify(`下载触发失败：${err.message}，请改用「复制备份文本」`, 'warning');
    }
  }

  async function copyBackupText() {
    const payload = {
      _PRIVACY_WARNING: '⚠️ 个人配置备份，含世界书分组、预设名与聊天绑定记录，仅限本人留存，请勿随意分享给他人或上传公开群',
      ...state.store,
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    const ok = await copyTextToClipboard(jsonStr);
    if (ok) {
      notify('已复制完整备份文本（仅限本人备忘录留存，切勿外传！）', 'success');
    } else {
      notify('复制失败，请检查浏览器剪贴板权限', 'error');
    }
  }

  function importBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        applyImportedStore(reader.result);
      } catch (err) {
        notify(`导入失败：${err.message}`, 'error');
      }
    };
    reader.readAsText(file);
  }

  function importBackupFromText() {
    if (!state.pasteImportText.trim()) {
      notify('请先粘贴备份文本', 'warning');
      return;
    }
    try {
      applyImportedStore(state.pasteImportText);
    } catch (err) {
      notify(`导入失败，请确认粘贴的是完整 JSON：${err.message}`, 'error');
    }
  }

  function ensureModalShell() {
    let root = DOC.getElementById(ROOT_ID);
    if (root) return root;

    root = DOC.createElement('div');
    root.id = ROOT_ID;
    applyGlassCustomStyle(root);
    root.innerHTML = `
      <div class="nnwb-backdrop" id="nnwb-backdrop">
        <div class="nnwb-modal" role="dialog" aria-modal="true">
          <div class="nnwb-header" id="nnwb-header"></div>
          <div id="nnwb-tabs-wrap"></div>
          <div class="nnwb-body" id="nnwb-body"></div>
        </div>
        <div id="nnwb-submodal-host"></div>
      </div>
    `;
    (DOC.documentElement || DOC.body).appendChild(root);
    bindRootDelegatedEvents(root);
    attachSelectObserver(root);
    return root;
  }

  // ===== v3.11.1 通用原生 <select> 自动接管器（消灭手机端原生下拉被遮挡） =====
  const CUSTOM_SELECT_SHEET_ID = 'nnwb-custom-select-sheet';
  let selectUpgradeObserver = null;
  let selectUpgradeTimer = null;

  function disconnectSelectObserver() {
    if (selectUpgradeTimer) {
      clearTimeout(selectUpgradeTimer);
      selectUpgradeTimer = null;
    }
    if (selectUpgradeObserver) {
      try { selectUpgradeObserver.disconnect(); } catch {}
      selectUpgradeObserver = null;
    }
  }

  function closeCustomSelectSheet() {
    const old = DOC.getElementById(CUSTOM_SELECT_SHEET_ID);
    if (old) old.remove();
  }

  function syncSelectProxy(selectEl) {
    if (!selectEl) return;
    const proxy = selectEl.__nnSelectProxy || selectEl.nextElementSibling;
    if (!proxy || !proxy.classList || !proxy.classList.contains('nnwb-select-proxy')) return;
    const opts = Array.from(selectEl.options || []);
    const selOpt = opts[selectEl.selectedIndex] || opts.find((o) => o.value === selectEl.value) || opts[0];
    const labelEl = proxy.querySelector('.nnwb-select-proxy-label');
    if (labelEl) labelEl.textContent = selOpt ? selOpt.textContent.trim() : '';
    proxy.disabled = Boolean(selectEl.disabled);
  }

  function openCustomSelectSheet(selectEl) {
    if (!selectEl || selectEl.disabled) return;
    closeCustomSelectSheet();

    const groups = [];
    const flatOpts = [];
    const pushOpt = (optEl, groupLabel) => {
      const item = {
        value: optEl.value,
        label: (optEl.textContent || '').trim(),
        disabled: Boolean(optEl.disabled),
        group: groupLabel || '',
      };
      flatOpts.push(item);
      return item;
    };

    Array.from(selectEl.children || []).forEach((child) => {
      const tag = (child.tagName || '').toUpperCase();
      if (tag === 'OPTGROUP') {
        const gLabel = child.label || '';
        const gItems = [];
        Array.from(child.children || []).forEach((sub) => {
          if ((sub.tagName || '').toUpperCase() === 'OPTION') {
            gItems.push(pushOpt(sub, gLabel));
          }
        });
        if (gItems.length > 0) groups.push({ label: gLabel, items: gItems });
      } else if (tag === 'OPTION') {
        groups.push({ label: '', items: [pushOpt(child, '')] });
      }
    });

    if (flatOpts.length === 0 && selectEl.options) {
      Array.from(selectEl.options).forEach((o) => {
        groups.push({ label: '', items: [pushOpt(o, '')] });
      });
    }

    const curVal = selectEl.value;
    const root = DOC.getElementById(ROOT_ID);
    const theme = (root && root.dataset && root.dataset.theme) || state.store.theme || 'dark';
    const sheet = DOC.createElement('div');
    sheet.id = CUSTOM_SELECT_SHEET_ID;
    sheet.dataset.theme = theme === 'light' ? 'light' : 'dark';

    const showSearch = flatOpts.length >= 8;
    const titleText = selectEl.getAttribute('aria-label') || selectEl.title || '请选择';
    sheet.innerHTML = `
      <div class="nnwb-cs-card" role="dialog" aria-modal="true">
        <div class="nnwb-cs-head">
          <strong style="font-size:14px;">${escapeHtml(titleText)}</strong>
          <button type="button" class="nnwb-cs-cancel" data-cs-close="1">取消</button>
        </div>
        ${
          showSearch
            ? `<div class="nnwb-cs-search-wrap"><input type="text" class="nnwb-cs-search" placeholder="搜索选项..." /></div>`
            : ''
        }
        <div class="nnwb-cs-list"></div>
      </div>
    `;

    const listEl = sheet.querySelector('.nnwb-cs-list');
    const renderOptions = (kw) => {
      const q = String(kw || '').trim().toLowerCase();
      listEl.innerHTML = '';
      let activeBtn = null;
      let count = 0;

      groups.forEach((grp) => {
        const matched = grp.items.filter(
          (it) => !q || it.label.toLowerCase().includes(q) || grp.label.toLowerCase().includes(q)
        );
        if (matched.length === 0) return;
        if (grp.label) {
          const gDiv = DOC.createElement('div');
          gDiv.className = 'nnwb-cs-group';
          gDiv.textContent = grp.label;
          listEl.appendChild(gDiv);
        }
        matched.forEach((it) => {
          count++;
          const btn = DOC.createElement('button');
          btn.type = 'button';
          const isSel = it.value === curVal;
          btn.className = 'nnwb-cs-opt' + (isSel ? ' active' : '');
          btn.disabled = it.disabled;
          btn.innerHTML = `<span>${escapeHtml(it.label)}</span>${isSel ? '<span style="flex-shrink:0;">✓</span>' : ''}`;
          btn.addEventListener('click', () => {
            if (it.disabled) return;
            selectEl.value = it.value;
            syncSelectProxy(selectEl);
            closeCustomSelectSheet();
            const EvCtor = WIN.Event || Event;
            selectEl.dispatchEvent(new EvCtor('input', { bubbles: true }));
            selectEl.dispatchEvent(new EvCtor('change', { bubbles: true }));
          });
          listEl.appendChild(btn);
          if (isSel) activeBtn = btn;
        });
      });

      if (count === 0) {
        const empty = DOC.createElement('div');
        empty.style.cssText = 'text-align:center; padding:24px 8px; opacity:0.65; font-size:13px;';
        empty.textContent = '没有匹配的选项';
        listEl.appendChild(empty);
      }
      return activeBtn;
    };

    const initialActive = renderOptions('');
    const searchEl = sheet.querySelector('.nnwb-cs-search');
    if (searchEl) {
      let composing = false;
      searchEl.addEventListener('compositionstart', () => {
        composing = true;
      });
      searchEl.addEventListener('compositionend', () => {
        composing = false;
        renderOptions(searchEl.value);
      });
      searchEl.addEventListener('input', () => {
        if (composing) return;
        renderOptions(searchEl.value);
      });
    }

    sheet.addEventListener('click', (ev) => {
      if (ev.target === sheet || (ev.target && ev.target.closest && ev.target.closest('[data-cs-close]'))) {
        closeCustomSelectSheet();
      }
    });

    (DOC.documentElement || DOC.body).appendChild(sheet);
    if (initialActive && typeof initialActive.scrollIntoView === 'function') {
      try { initialActive.scrollIntoView({ block: 'center' }); } catch {}
    }
  }

  function upgradeAllSelects(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    const selects = container.querySelectorAll('select');
    selects.forEach((el) => {
      const nextSib = el.nextElementSibling;
      if (
        el.dataset &&
        el.dataset.nnSelectUpgraded === '1' &&
        nextSib &&
        nextSib.classList &&
        nextSib.classList.contains('nnwb-select-proxy')
      ) {
        el.__nnSelectProxy = nextSib;
        syncSelectProxy(el);
        return;
      }
      if (el.dataset) el.dataset.nnSelectUpgraded = '1';
      el.classList.add('nnwb-native-select-hidden');

      const proxy = DOC.createElement('button');
      proxy.type = 'button';
      proxy.className = 'nnwb-select nnwb-select-proxy';
      if (el.style) {
        ['flex', 'width', 'minWidth', 'maxWidth', 'fontSize', 'padding', 'minHeight'].forEach((prop) => {
          if (el.style[prop]) proxy.style[prop] = el.style[prop];
        });
      }
      proxy.innerHTML = '<span class="nnwb-select-proxy-label"></span><span class="nnwb-select-proxy-caret">▾</span>';
      proxy.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openCustomSelectSheet(el);
      });
      el.__nnSelectProxy = proxy;
      if (el.parentNode) {
        el.parentNode.insertBefore(proxy, el.nextSibling);
      }
      el.addEventListener('change', () => syncSelectProxy(el));
      syncSelectProxy(el);
    });
  }

  function attachSelectObserver(root) {
    disconnectSelectObserver();
    const MO = WIN.MutationObserver || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
    if (!MO || !root) return;
    selectUpgradeObserver = new MO(() => {
      if (selectUpgradeTimer) clearTimeout(selectUpgradeTimer);
      selectUpgradeTimer = setTimeout(() => {
        selectUpgradeTimer = null;
        const r = DOC.getElementById(ROOT_ID);
        if (r) upgradeAllSelects(r);
      }, 30);
    });
    try {
      selectUpgradeObserver.observe(root, { childList: true, subtree: true });
    } catch {}
  }

  let activeDragCleanup = null;

  function bindEntryDragHandles(root, bodyEl) {
    const handles = root.querySelectorAll('.nnwb-drag-handle[data-drag-handle]');
    handles.forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        if (typeof activeDragCleanup === 'function') activeDragCleanup();
        const dragUid = Number(handle.dataset.dragHandle);
        const rowWrap = handle.closest('.nnwb-row-wrap[data-drag-uid]');
        const listEl = handle.closest('.nnwb-section-list');
        if (!rowWrap || !listEl) return;
        const folderId = listEl.dataset.dragFolder || '';
        const startX = e.clientX;
        const startY = e.clientY;
        let active = false;
        let currentTargetUid = dragUid;
        let autoScrollTimer = null;

        const clearOver = () => {
          listEl.querySelectorAll('.nnwb-drag-over').forEach((el) => el.classList.remove('nnwb-drag-over'));
        };

        const stopAutoScroll = () => {
          if (autoScrollTimer) {
            clearInterval(autoScrollTimer);
            autoScrollTimer = null;
          }
        };

        const holdTimer = setTimeout(() => {
          active = true;
          rowWrap.classList.add('nnwb-dragging');
        }, 150);

        const cleanupDrag = (ev, commit) => {
          clearTimeout(holdTimer);
          stopAutoScroll();
          clearOver();
          rowWrap.classList.remove('nnwb-dragging');
          WIN.removeEventListener('pointermove', onMove);
          WIN.removeEventListener('pointerup', onUp);
          WIN.removeEventListener('pointercancel', onCancel);
          if (activeDragCleanup === forceAbort) activeDragCleanup = null;
          if (commit && active && currentTargetUid !== dragUid) {
            reorderEntriesByDrag(dragUid, currentTargetUid, folderId);
          }
        };

        const forceAbort = () => cleanupDrag(null, false);
        activeDragCleanup = forceAbort;

        const onMove = (ev) => {
          if (!active) {
            if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
              cleanupDrag(ev, false);
            }
            return;
          }
          try { ev.preventDefault(); } catch {}
          const y = ev.clientY;
          if (bodyEl) {
            const bRect = bodyEl.getBoundingClientRect();
            stopAutoScroll();
            if (y < bRect.top + 54) {
              autoScrollTimer = setInterval(() => { bodyEl.scrollTop -= 12; }, 24);
            } else if (y > bRect.bottom - 54) {
              autoScrollTimer = setInterval(() => { bodyEl.scrollTop += 12; }, 24);
            }
          }
          clearOver();
          const siblings = Array.from(listEl.querySelectorAll(':scope > .nnwb-row-wrap[data-drag-uid]'));
          for (const sib of siblings) {
            const r = sib.getBoundingClientRect();
            if (y >= r.top && y <= r.bottom) {
              const tid = Number(sib.dataset.dragUid);
              currentTargetUid = tid;
              if (tid !== dragUid) sib.classList.add('nnwb-drag-over');
              break;
            }
          }
        };

        const onUp = (ev) => cleanupDrag(ev, true);
        const onCancel = (ev) => cleanupDrag(ev, false);

        WIN.addEventListener('pointermove', onMove, { passive: false });
        WIN.addEventListener('pointerup', onUp);
        WIN.addEventListener('pointercancel', onCancel);
      });
    });
  }

  function renderModalContent(preserveScroll = true) {
    if (typeof activeDragCleanup === 'function') activeDragCleanup();
    if (!state.isOpen) return;
    const root = ensureModalShell();
    applyGlassCustomStyle(root);

    const bodyEl = root.querySelector('#nnwb-body');
    const savedScroll = preserveScroll && bodyEl ? bodyEl.scrollTop : 0;
    const savedInnerScrolls = preserveScroll
      ? Array.from(root.querySelectorAll('.nnwb-copy-targets')).map((el) => el.scrollTop)
      : [];
    const prevSubModal = root.querySelector('#nnwb-submodal-host .nnwb-submodal');
    const savedSubModalScroll = preserveScroll && prevSubModal ? prevSubModal.scrollTop : 0;

    const headerTitle =
      state.view === 'home'
        ? `世界书管理 <span class="nnwb-ver" data-action="open-changelog" style="cursor:pointer;" title="点击查看更新日志">v${VERSION} 📋</span>`
        : state.view === 'settings'
        ? '入口与主题设置'
        : state.view === 'cross'
        ? '🔍 跨书同步与批量'
        : escapeHtml(state.currentBook || '世界书详情');

    root.querySelector('#nnwb-header').innerHTML = `
      <div class="nnwb-header-left">
        ${
          state.view !== 'home'
            ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="back-home">← 主页</button>`
            : ''
        }
        <div class="nnwb-title">${headerTitle}</div>
      </div>
      <div class="nnwb-header-actions">
        ${
          readUfoConfig().showHeaderUfoBtn !== false
            ? `<button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="toggle-suite-jumper" title="宁宁全家桶快捷跳转">🛸</button>`
            : ''
        }
        <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="toggle-fullscreen" title="${
          state.isFullscreen ? '退出全屏' : '全屏放大'
        }">${state.isFullscreen ? '🗗' : '⛶'}</button>
        <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="cycle-theme" title="切换主题：${getThemeLabel(
          state.store.theme
        )}">${getThemeIcon(state.store.theme)}</button>
        ${
          state.view !== 'settings'
            ? `<button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="go-settings" title="设置">⚙</button>`
            : ''
        }
        <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-modal" title="关闭">✕</button>
      </div>
    `;

    const modalBox = root.querySelector('.nnwb-modal');
    if (modalBox) modalBox.classList.toggle('nnwb-fullscreen', Boolean(state.isFullscreen));
    root.querySelector('#nnwb-tabs-wrap').innerHTML = state.view === 'book' ? renderBookTabs() : '';

    bodyEl.innerHTML =
      state.view === 'home'
        ? renderHomeView()
        : state.view === 'settings'
        ? renderSettingsView()
        : state.view === 'cross'
        ? renderCrossView()
        : renderBookView();

    const subHost = root.querySelector('#nnwb-submodal-host');
    if (subHost) {
      subHost.innerHTML = state.showSuiteJumper
        ? renderSuiteJumperModal()
        : state.showSuiteSnapModal
        ? renderSuiteSnapshotModal()
        : state.showChangelog
        ? renderChangelogModal()
        : state.presetCopyModal
        ? renderPresetCopyModal()
        : state.folderSplitModal
        ? renderFolderSplitModal()
        : state.newBookModal
        ? renderNewBookModal()
        : state.healthCheckModal
        ? renderHealthCheckModal()
        : state.aiKeyModal
        ? renderAiKeyModal()
        : state.globalPresetModal
        ? renderGlobalPresetModal()
        : state.bindEntriesModal
        ? renderBindEntriesModal()
        : state.snippetsModal
        ? renderSnippetsModal()
        : state.greenSimModal
        ? renderGreenSimModal()
        : state.sameNameSync
        ? renderSameNameSyncModal()
        : state.view === 'book' && state.previewModalUid != null
        ? renderEntryPreviewModal()
        : '';
    }
    bindDynamicInputEvents(root);
    upgradeAllSelects(root);
    if (state.view === 'book' && state.bookTab === 'entries' && state.dragSortMode) {
      bindEntryDragHandles(root, bodyEl);
    }
    if (state.forceScrollTop) {
      state.forceScrollTop = false;
      bodyEl.scrollTop = 0;
    } else if (preserveScroll) {
      bodyEl.scrollTop = savedScroll;
      if (state.view === 'book' && state.bookTab === 'entries') {
        state.entriesScrollTop = savedScroll;
      }
    } else if (state.view === 'book' && state.bookTab === 'entries') {
      bodyEl.scrollTop = state.entriesScrollTop || 0;
    } else {
      bodyEl.scrollTop = 0;
    }
    if (preserveScroll && savedInnerScrolls.length > 0) {
      const nextInners = root.querySelectorAll('.nnwb-copy-targets');
      nextInners.forEach((el, idx) => {
        if (savedInnerScrolls[idx] != null) el.scrollTop = savedInnerScrolls[idx];
      });
    }
    if (preserveScroll && savedSubModalScroll > 0) {
      const nextSubModal = root.querySelector('#nnwb-submodal-host .nnwb-submodal');
      if (nextSubModal) nextSubModal.scrollTop = savedSubModalScroll;
    }
  }

  function renderHomeView() {
    const q = state.homeSearch.trim().toLowerCase();
    const hasSearch = q.length > 0;

    const hasPS = hasPersonaStudio();
    const renderRow = (name, showGlobalSwitch, personaOwners = null, favIdx = -1, favTotal = 0) => {
      const isGlobal = state.globalSet.has(name);
      const presetCount = (state.store.books[name]?.presets || []).length;
      const personaBadge =
        personaOwners && personaOwners.length
          ? `<span class="nnwb-badge nnwb-badge-purple" title="${escapeHtml(
              '绑定人设: ' + personaOwners.join('、')
            )}">${escapeHtml(formatOwnerSuffix(personaOwners, '人设: '))}</span>`
          : '';
      const charOwners = state.charBookMap instanceof Map ? state.charBookMap.get(name) : null;
      const charBadge =
        charOwners && charOwners.length
          ? `<span class="nnwb-badge nnwb-badge-blue" title="${escapeHtml(
              '绑定角色: ' + charOwners.join('、')
            )}">${escapeHtml(formatOwnerSuffix(charOwners, '🎭 '))}</span>`
          : '';
      return `
        <div class="nnwb-row-wrap">
          <div class="nnwb-row">
            <div class="nnwb-row-main">
              ${
                showGlobalSwitch
                  ? `<div class="nnwb-switch ${isGlobal ? 'on' : ''}" data-action="toggle-global" data-book="${escapeHtml(
                      name
                    )}" title="开关全局"></div>`
                  : ''
              }
              <span class="nnwb-book-name" data-action="open-book" data-book="${escapeHtml(name)}">${escapeHtml(
        name
      )}</span>
              ${personaBadge}
              ${charBadge}
              ${presetCount > 0 ? `<span class="nnwb-badge nnwb-badge-muted">${presetCount}预设</span>` : ''}
            </div>
            <div class="nnwb-row-actions">
              ${
                favIdx >= 0
                  ? `<button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="move-fav-up" data-book="${escapeHtml(
                      name
                    )}" ${favIdx === 0 ? 'disabled' : ''} title="收藏上移">↑</button>
                     <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="move-fav-down" data-book="${escapeHtml(
                       name
                     )}" ${favIdx >= favTotal - 1 ? 'disabled' : ''} title="收藏下移">↓</button>`
                  : ''
              }
              <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="toggle-fav" data-book="${escapeHtml(
                name
              )}" title="${isFavoriteBook(name) ? '取消收藏' : '加入常用收藏'}">${
                isFavoriteBook(name) ? '⭐' : '☆'
              }</button>
              ${
                !showGlobalSwitch
                  ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-global" data-book="${escapeHtml(
                      name
                    )}">${isGlobal ? '关全局' : '开全局'}</button>`
                  : ''
              }
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="open-book" data-book="${escapeHtml(
                name
              )}">管理</button>
            </div>
          </div>
        </div>
      `;
    };

    if (state.homeSearchScope === 'entry') {
      return `
        <div class="nnwb-search-row">
          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="toggle-home-search-scope" title="切换为搜世界书名">🔎 搜条目</button>
          <input type="text" class="nnwb-input" id="nnwb-home-search" placeholder="输入标题 / 关键词 / 正文片段，点右侧搜索全库..." value="${escapeHtml(
            state.homeSearch
          )}" />
          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="run-home-entry-search">${
            state.homeEntrySearching ? '搜索中...' : '搜索'
          }</button>
          ${
            state.homeSearch
              ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="clear-home-search" title="清空搜索">✕</button>`
              : ''
          }
        </div>
        <div class="nnwb-section">
          <div class="nnwb-section-head" style="cursor:default;">
            <span>🔎 全库条目搜索结果${state.homeEntrySearchQuery ? `：「${escapeHtml(state.homeEntrySearchQuery)}」（${state.homeEntryResults.length}${state.homeEntryResults.length >= 80 ? '+' : ''}）` : ''}</span>
          </div>
          <div class="nnwb-section-list">
            ${
              state.homeEntrySearching
                ? `<div class="nnwb-empty">正在扫描全部世界书，请稍候...</div>`
                : !state.homeEntrySearchQuery
                ? `<div class="nnwb-empty">输入任意词后点击「搜索」或按回车，即可跨全部世界书定位条目并直达编辑</div>`
                : state.homeEntryResults.length === 0
                ? `<div class="nnwb-empty">全部世界书中未找到匹配条目</div>`
                : state.homeEntryResults
                    .map(
                      (r) => `
                        <div class="nnwb-row-wrap">
                          <div class="nnwb-row">
                            <div class="nnwb-row-main" style="cursor:pointer;" data-action="jump-home-entry" data-book="${escapeHtml(
                              r.bookName
                            )}" data-uid="${r.uid}">
                              <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                                <span class="nnwb-badge nnwb-badge-muted">${r.enabled ? '开' : '关'}</span>
                                <span class="nnwb-badge ${r.strategy === 'constant' ? 'nnwb-badge-blue' : 'nnwb-badge-green'}">${
                                  r.strategy === 'constant' ? '🔵' : r.strategy === 'selective' ? '🟢' : '🔗'
                                }</span>
                                <span class="nnwb-book-name">${escapeHtml(r.name)}</span>
                              </div>
                              <div class="nnwb-muted" style="margin-top:2px;">📖 ${escapeHtml(r.bookName)}${
                                r.snippet ? ` · ${escapeHtml(r.snippet)}` : ''
                              }</div>
                            </div>
                            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="jump-home-entry" data-book="${escapeHtml(
                              r.bookName
                            )}" data-uid="${r.uid}">直达</button>
                          </div>
                        </div>
                      `
                    )
                    .join('')
            }
          </div>
        </div>
      `;
    }

    if (hasSearch) {
      const personaOwnerMap = new Map(state.personaBooks.map((p) => [p.name, p.owners]));
      const matched = state.allNames.filter((n) => {
        if (n.toLowerCase().includes(q)) return true;
        const pOwners = personaOwnerMap.get(n);
        if (pOwners && pOwners.some((o) => o.toLowerCase().includes(q))) return true;
        const cOwners = state.charBookMap instanceof Map ? state.charBookMap.get(n) : null;
        if (cOwners && cOwners.some((o) => o.toLowerCase().includes(q))) return true;
        return false;
      });
      const shown = matched.slice(0, state.allBooksLimit);
      return `
        <div class="nnwb-search-row">
          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-home-search-scope" title="切换为全库搜条目内容">📚 搜书名</button>
          <input type="text" class="nnwb-input" id="nnwb-home-search" placeholder="输入世界书名、角色名或人设名搜索..." value="${escapeHtml(
            state.homeSearch
          )}" />
          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="clear-home-search" title="清空搜索">✕</button>
        </div>
        <div class="nnwb-section">
          <div class="nnwb-section-head" style="cursor:default;">
            <span>🔍 搜索结果（${matched.length}）</span>
          </div>
          <div class="nnwb-section-list">
            ${
              shown.length === 0
                ? `<div class="nnwb-empty">没有找到匹配的世界书</div>`
                : shown.map((n) => renderRow(n, true, personaOwnerMap.get(n))).join('')
            }
          </div>
        </div>
        ${
          matched.length > shown.length
            ? `<button type="button" class="nnwb-btn" style="width:100%;" data-action="load-more-books">加载更多（剩余 ${
                matched.length - shown.length
              } 本）</button>`
            : ''
        }
      `;
    }

    const globalList = Array.from(state.globalSet).filter((n) => state.allNames.includes(n));
    const favList = (state.store.favorites || []).filter((n) => state.allNames.includes(n));
    const personaOwnerMapHome = new Map(state.personaBooks.map((p) => [p.name, p.owners]));
    const renderCollapsibleSection = (secKey, title, count, bodyHtml) => {
      const collapsed = state.homeCollapsed[secKey];
      const resolvedBody = collapsed ? '' : typeof bodyHtml === 'function' ? bodyHtml() : bodyHtml;
      return `
        <div class="nnwb-section">
          <div class="nnwb-section-head" data-action="toggle-home-sec" data-sec="${secKey}">
            <span>${collapsed ? '▸' : '▾'} ${title}（${count}）</span>
            <span class="nnwb-muted" style="font-weight:400;">${collapsed ? '展开' : '收起'}</span>
          </div>
          ${collapsed ? '' : `<div class="nnwb-section-list">${resolvedBody}</div>`}
        </div>
      `;
    };

    const shownAll = !state.homeCollapsed.all ? state.allNames.slice(0, state.allBooksLimit) : [];
    const currentOnlyMode = state.store.homeDefaultMode === 'current' && !state.homeShowAllOverride;
    const currentBindCount =
      state.currentCharList.length + state.currentChatBooks.length + state.currentUserBooks.length;
    const currentBindBodyHtml =
      currentBindCount === 0
        ? `<div class="nnwb-empty">当前角色及 {{user}} 人设未绑定世界书</div>`
        : `
            ${
              state.currentCharList.length > 0
                ? `<div class="nnwb-muted" style="padding:6px 12px 2px;">🎭 角色卡绑定世界书</div>
                   ${state.currentCharList.map((n) => renderRow(n, false)).join('')}`
                : ''
            }
            ${
              state.currentChatBooks.length > 0
                ? `<div class="nnwb-muted" style="padding:6px 12px 2px;">💬 当前聊天绑定世界书</div>
                   ${state.currentChatBooks.map((n) => renderRow(n, false)).join('')}`
                : ''
            }
            ${
              state.currentUserBooks.length > 0
                ? `<div class="nnwb-muted" style="padding:6px 12px 2px;">👤 当前 / 对应 {{user}} 世界书</div>
                   ${state.currentUserBooks.map((u) => renderRow(u.name, false, u.owners)).join('')}`
                : ''
            }
          `;

    const wbImportCardHtml = state.showWbImport
      ? `<div class="nnwb-card">
          <div class="nnwb-toolbar" style="justify-content:space-between;">
            <strong>📥 导入标准世界书 (.json)</strong>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-wb-import">收起</button>
          </div>
          <div class="nnwb-pills">
            <button type="button" class="nnwb-pill ${state.wbImportMode === 'new' ? 'active' : ''}" data-action="wb-import-mode" data-val="new">✨ 新建为新世界书</button>
            <button type="button" class="nnwb-pill ${state.wbImportMode === 'append' ? 'active' : ''}" data-action="wb-import-mode" data-val="append">➕ 追加到已有世界书</button>
          </div>
          ${
            state.wbImportMode === 'append'
              ? `<select class="nnwb-select" id="nnwb-wb-import-target">
                  ${state.allNames
                    .map(
                      (n) =>
                        `<option value="${escapeHtml(n)}" ${
                          (state.wbImportTargetBook || state.allNames[0]) === n ? 'selected' : ''
                        }>${escapeHtml(n)}</option>`
                    )
                    .join('')}
                </select>`
              : `<input type="text" class="nnwb-input" id="nnwb-wb-import-name" placeholder="新世界书名称（选文件后自动填入）" value="${escapeHtml(
                  state.wbImportName || ''
                )}" />`
          }
          <div class="nnwb-toolbar">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="wb-import-pick-file">📂 选择 .json 文件</button>
            <input type="file" id="nnwb-wb-import-file" accept=".json" style="display:none;" />
            <span class="nnwb-muted">或直接在下方粘贴世界书 JSON 内容</span>
          </div>
          <textarea class="nnwb-textarea" id="nnwb-wb-import-ta" style="min-height:95px;" placeholder='粘贴标准 SillyTavern 世界书 JSON（含 "entries"）...'>${escapeHtml(
            state.wbImportRaw || ''
          )}</textarea>
          <div class="nnwb-toolbar" style="justify-content:flex-end;">
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="wb-import-confirm">💾 确认导入</button>
          </div>
        </div>`
      : '';

    const tokenReportHtml = state.chatTokenReport
      ? `<div class="nnwb-card" style="padding:10px 12px; gap:6px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong>📊 当前聊天世界书 Token 账单</strong>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="close-chat-token-report">收起</button>
          </div>
          <div class="nnwb-muted">共统计 <b>${state.chatTokenReport.bookCount}</b> 本生效世界书：已开 <b>${
            state.chatTokenReport.totalEnabledEntries
          }</b> 条，其中常驻蓝灯 <b>${state.chatTokenReport.totalConstantEntries}</b> 条，估算固定占用 <b>~${
            state.chatTokenReport.totalConstantTokens
          } tokens</b>。</div>
          <div style="display:flex; flex-direction:column; gap:3px; max-height:140px; overflow-y:auto;">
            ${state.chatTokenReport.details
              .map(
                (d) =>
                  `<div style="display:flex; justify-content:space-between; gap:8px; font-size:12px;">
                    <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(d.name)}</span>
                    <span class="nnwb-muted" style="flex-shrink:0;">蓝灯 ${d.constCnt} 条 · ~${d.constTok}t</span>
                  </div>`
              )
              .join('')}
          </div>
        </div>`
      : '';

    const suiteInfoHome = getCurrentChatContextInfo();
    const suiteStoreHome = getSuiteSnapshots();
    const hasChatSnapHome = Boolean(suiteInfoHome.chatKey && suiteStoreHome.chats[suiteInfoHome.chatKey]);
    const hasCharSnapHome = Boolean(suiteInfoHome.charKey && suiteStoreHome.chars[suiteInfoHome.charKey]);
    const driftHome = getCurrentChatSuiteDrift();
    const driftBannerHtml = driftHome.drifted
      ? `<div class="nnwb-card" style="padding:9px 12px; border-color:rgba(245,158,11,.55); background:rgba(245,158,11,.12); flex-direction:row; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div style="font-size:12.5px; line-height:1.45; min-width:0; flex:1;">
            ⚠️ <b>全局世界书与本聊天存档不一致</b>（差 ${driftHome.diffCount} 本${
              driftHome.missingFromCurrent.length ? `，缺 ${driftHome.missingFromCurrent.length} 本` : ''
            }${driftHome.extraInCurrent.length ? `，多开 ${driftHome.extraInCurrent.length} 本` : ''}）
          </div>
          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="suite-snap-restore-chat" data-force-global="1">⚡ 一键归位</button>
        </div>`
      : '';

    if (currentOnlyMode) {
      return `
        <div class="nnwb-search-row">
          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-home-search-scope" title="切换为全库搜条目内容">📚 搜书名</button>
          <input type="text" class="nnwb-input" id="nnwb-home-search" placeholder="搜索世界书名、角色名或人设名（共 ${
            state.allNames.length
          } 本）..." value="" />
        </div>
        ${driftBannerHtml}
        <div class="nnwb-toolbar">
          <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="open-suite-snap">📸 全书快照${
            hasChatSnapHome ? ' ✓' : ''
          }</button>
          ${
            hasChatSnapHome
              ? `<button type="button" class="nnwb-btn" data-action="suite-snap-restore-chat">⚡ 还原聊天档</button>`
              : hasCharSnapHome
              ? `<button type="button" class="nnwb-btn" data-action="suite-snap-restore-char">🎭 套用角色档</button>`
              : ''
          }
          <button type="button" class="nnwb-btn" data-action="home-toggle-all-override">📚 全部（${
            state.allNames.length
          }）</button>
          <button type="button" class="nnwb-btn" data-action="calc-chat-tokens">${
            state.chatTokenLoading ? '计算中...' : '📊 Token'
          }</button>
          <button type="button" class="nnwb-btn" data-action="open-new-book-modal">＋ 新建书</button>
          <button type="button" class="nnwb-btn" data-action="toggle-wb-import">📥 导入</button>
          <button type="button" class="nnwb-btn" data-action="go-cross">🔍 跨书</button>
          <button type="button" class="nnwb-btn" data-action="home-refresh">刷新</button>
        </div>
        ${tokenReportHtml}
        ${wbImportCardHtml}
        <div class="nnwb-section">
          <div class="nnwb-section-head" style="cursor:default;">
            <span>⭐ 当前角色与 {{user}} 绑定（${currentBindCount}）</span>
          </div>
          <div class="nnwb-section-list">${currentBindBodyHtml}</div>
        </div>
      `;
    }

    return `
      <div class="nnwb-search-row">
        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-home-search-scope" title="切换为全库搜条目内容">📚 搜书名</button>
        <input type="text" class="nnwb-input" id="nnwb-home-search" placeholder="搜索世界书名、角色名或人设名（共 ${
          state.allNames.length
        } 本）..." value="" />
      </div>
      ${driftBannerHtml}
      <div class="nnwb-toolbar">
        ${
          state.store.homeDefaultMode === 'current'
            ? `<button type="button" class="nnwb-btn" data-action="home-toggle-all-override">⭐ 只看当前绑定</button>`
            : ''
        }
        <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="open-suite-snap">📸 全书快照${
          hasChatSnapHome ? ' ✓' : ''
        }</button>
        ${
          hasChatSnapHome
            ? `<button type="button" class="nnwb-btn" data-action="suite-snap-restore-chat">⚡ 还原聊天档</button>`
            : hasCharSnapHome
            ? `<button type="button" class="nnwb-btn" data-action="suite-snap-restore-char">🎭 套用角色档</button>`
            : ''
        }
        <button type="button" class="nnwb-btn" data-action="go-cross">🔍 跨书同步</button>
        <button type="button" class="nnwb-btn" data-action="calc-chat-tokens">${
          state.chatTokenLoading ? '计算中...' : '📊 本聊天Token'
        }</button>
        <button type="button" class="nnwb-btn" data-action="open-new-book-modal">＋ 新建书</button>
        <button type="button" class="nnwb-btn ${state.showWbImport ? 'nnwb-btn-primary' : ''}" data-action="toggle-wb-import">📥 导入</button>
        <button type="button" class="nnwb-btn" data-action="home-refresh">刷新</button>
      </div>
      ${tokenReportHtml}
      ${wbImportCardHtml}

      ${renderCollapsibleSection(
        'favorites',
        '💖 常用收藏',
        favList.length,
        favList.length === 0
          ? `<div class="nnwb-empty">点任意世界书右侧的 ☆ 即可加入常用收藏</div>`
          : favList.map((n, idx) => renderRow(n, false, personaOwnerMapHome.get(n), idx, favList.length)).join('')
      )}

      ${renderCollapsibleSection(
        'currentChar',
        '⭐ 当前角色与 {{user}} 绑定',
        currentBindCount,
        currentBindBodyHtml
      )}

      ${renderCollapsibleSection(
        'persona',
        '👤 {{user}} 人设世界书',
        state.personaBooks.length,
        (hasPS
          ? `<div style="padding:8px 12px; border-bottom:1px solid var(--nn-border); display:flex; justify-content:space-between; align-items:center;">
              <span class="nnwb-muted">已检测到宁宁人设工坊</span>
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="open-persona-studio">✨ 打开人设工坊</button>
            </div>`
          : '') +
          (state.personaBooks.length === 0
            ? `<div class="nnwb-empty">暂无人设绑定的世界书</div>`
            : state.personaBooks.map((p) => renderRow(p.name, false, p.owners)).join(''))
      )}

      ${renderCollapsibleSection(
        'global',
        '🌐 全局已启用',
        globalList.length,
        renderGlobalPresetsPanel(globalList) +
          (globalList.length === 0
            ? `<div class="nnwb-empty">暂无全局开启的世界书</div>`
            : `<div style="padding:8px 12px; border-bottom:1px solid var(--nn-border); display:flex; justify-content:space-between; align-items:center; gap:8px;">
                 <span class="nnwb-muted">当前已全局勾选 ${globalList.length} 本世界书</span>
                 <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="clear-all-global-books">🧹 一键清场</button>
               </div>` + globalList.map((n) => renderRow(n, true)).join(''))
      )}

      ${renderCollapsibleSection(
        'all',
        '📚 全部世界书',
        state.allNames.length,
        () => shownAll.map((n) => renderRow(n, true)).join('')
      )}

      ${
        !state.homeCollapsed.all && state.allNames.length > shownAll.length
          ? `<button type="button" class="nnwb-btn" style="width:100%;" data-action="load-more-books">加载更多（剩余 ${
              state.allNames.length - shownAll.length
            } 本）</button>`
          : ''
      }
    `;
  }

  function renderBookTabs() {
    return `
      <div class="nnwb-tabs" style="align-items:center;">
        <button type="button" class="nnwb-tab ${state.bookTab === 'presets' ? 'active' : ''}" data-action="book-tab" data-tab="presets">预设方案</button>
        <button type="button" class="nnwb-tab ${state.bookTab === 'entries' ? 'active' : ''}" data-action="book-tab" data-tab="entries">条目与灯态 (${state.entries.length})</button>
        <button type="button" class="nnwb-tab ${state.bookTab === 'replace' ? 'active' : ''}" data-action="book-tab" data-tab="replace">编辑与快替</button>
        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="open-health-check" style="margin-left:auto; flex-shrink:0;" title="0-Token 本地世界书体检">🩺 体检</button>
      </div>
    `;
  }

  function renderBookView() {
    if (state.loading) return `<div class="nnwb-empty">正在读取世界书条目...</div>`;
    if (state.bookTab === 'presets') return renderPresetsTab();
    if (state.bookTab === 'entries') return renderEntriesTab();
    return renderReplaceTab();
  }

  function isPresetCurrentlyMasked(preset) {
    const mode = state.store.presetMaskMode || 'none';
    if (mode !== 'none') {
      return !state.revealedPresetIds.has(preset.id);
    }
    return Boolean(preset.masked);
  }

  function renderMaskedPresetName(preset, idx) {
    const rawName = String(preset?.name || '未命名预设');
    const mode = state.store.presetMaskMode || 'none';
    const masked = isPresetCurrentlyMasked(preset);
    if (!masked) return escapeHtml(rawName);
    const effMode = mode !== 'none' ? mode : 'blur';
    if (effMode === 'blur') {
      return `<span class="nnwb-mask-blur">${escapeHtml(rawName)}</span>`;
    }
    if (effMode === 'first') {
      const chars = Array.from(rawName.trim());
      if (chars.length <= 1) return escapeHtml('•••');
      const stars = '*'.repeat(Math.min(5, Math.max(2, chars.length - 1)));
      return `${escapeHtml(chars[0])}${stars}`;
    }
    return idx >= 0 ? `🔒 隐私预设 #${idx + 1}` : '🔒 ••••••';
  }

  function renderBindLabelHtml(bind, presets) {
    if (!bind) return '';
    if (bind.customLabel && bind.label) {
      return escapeHtml(bind.label);
    }
    if (bind.presetId) {
      const pIdx = presets.findIndex((p) => p.id === bind.presetId);
      if (pIdx >= 0) {
        return `预设：${renderMaskedPresetName(presets[pIdx], pIdx)}`;
      }
    }
    return escapeHtml(bind.label || '已保存');
  }

  function renderPresetsTab() {
    const bookData = getBookData(state.currentBook);
    const lockedSet = new Set(bookData.lockedUids);
    const defaultUnknown = state.store.presetUnknownRule === 'keep' ? 'keep' : 'off';

    if (state.editingPreset) {
      const draft = state.editingPreset;
      const q = state.presetEntrySearch.trim().toLowerCase();
      const filteredEntries = state.entries.filter((e) => !q || (e.name || '').toLowerCase().includes(q));

      return `
        <div class="nnwb-card">
          <div class="nnwb-toolbar" style="justify-content:space-between;">
            <strong>${draft.isNew ? '新建预设' : '编辑预设'}</strong>
            <div style="display:flex; gap:6px;">
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="preset-cancel">取消</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="preset-save">保存</button>
            </div>
          </div>
          <input type="text" class="nnwb-input" id="nnwb-preset-name" placeholder="预设名称（如：日常线 / 剧情线）" value="${escapeHtml(
            draft.name
          )}" />
          <div class="nnwb-muted">通用条目选 <b>不管</b>，切换预设时不会动它。</div>
          <div class="nnwb-toolbar">
            <input type="text" class="nnwb-input" id="nnwb-preset-entry-search" placeholder="筛选条目..." value="${escapeHtml(
              state.presetEntrySearch
            )}" style="flex:1;" />
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="preset-all" data-val="keep">全不管</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="preset-all" data-val="on">全开</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="preset-all" data-val="off">全关</button>
          </div>
        </div>
        <div class="nnwb-section">
          <div class="nnwb-section-list">
            ${
              filteredEntries.length === 0
                ? `<div class="nnwb-empty">没有匹配的条目</div>`
                : filteredEntries
                    .map((e) => {
                      const rule = draft.rules[e.uid] || defaultUnknown;
                      const isLocked = lockedSet.has(e.uid);
                      return `
                        <div class="nnwb-row-wrap">
                          <div class="nnwb-row">
                            <div class="nnwb-row-main">
                              <span class="nnwb-book-name" style="cursor:default;">${
                                isLocked ? '🔒 ' : ''
                              }${escapeHtml(e.name || `(UID ${e.uid})`)}</span>
                            </div>
                            <div class="nnwb-tri-group">
                              <button type="button" class="nnwb-tri-btn ${
                                rule === 'on' ? 'active-on' : ''
                              }" data-action="set-rule" data-uid="${e.uid}" data-rule="on">开</button>
                              <button type="button" class="nnwb-tri-btn ${
                                rule === 'off' ? 'active-off' : ''
                              }" data-action="set-rule" data-uid="${e.uid}" data-rule="off">关</button>
                              <button type="button" class="nnwb-tri-btn ${
                                rule === 'keep' ? 'active-keep' : ''
                              }" data-action="set-rule" data-uid="${e.uid}" data-rule="keep">不管</button>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>
        </div>
      `;
    }

    const presets = bookData.presets;
    const chatInfo = getCurrentChatContextInfo();
    const curChatBind = chatInfo.chatKey ? bookData.chatBindings[chatInfo.chatKey] : null;
    const curCharBind = chatInfo.charKey ? bookData.charBindings[chatInfo.charKey] : null;
    const lastSnap = bookData.lastChatSnapshot;
    const lastSnapEntries =
      lastSnap && Array.isArray(lastSnap.enabledUids)
        ? state.entries.filter((e) => lastSnap.enabledUids.includes(e.uid))
        : [];

    return `
      <div class="nnwb-toolbar">
        <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="preset-snapshot">📸 按当前开关新建</button>
        <button type="button" class="nnwb-btn" data-action="preset-new">＋ 空白预设</button>
        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-preset-unknown-rule" title="新增条目未记录在旧预设里时，切换预设的默认处理方式（加🔒锁定的不受影响）">新条目默认：${
          defaultUnknown === 'off' ? '关' : '不管'
        }</button>
        ${
          state.lastSinglePresetUndo && state.lastSinglePresetUndo.bookName === state.currentBook
            ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="undo-single-preset" title="退回应用「${escapeHtml(state.lastSinglePresetUndo.presetName)}」前的条目开关">↩️ 撤销上次切换</button>`
            : ''
        }
        ${
          presets.length > 0
            ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="copy-all-presets" title="把当前书的全部预设智能匹配复制到其他书">📦 打包复制全部</button>`
            : ''
        }
      </div>

      ${
        chatInfo.chatKey || chatInfo.charKey
          ? `<div class="nnwb-card">
              <div class="nnwb-muted"><b>📌 聊天 / 角色快捷绑定</b>（仅作记录与手动一键恢复，切换聊天不会自动改动条目）</div>
              <div class="nnwb-toolbar">
                ${
                  chatInfo.chatKey
                    ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="bind-cur-chat">💬 保存当前开关到本聊天</button>`
                    : ''
                }
                ${
                  chatInfo.charKey
                    ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="bind-cur-char">🎭 保存当前开关到「${escapeHtml(
                        chatInfo.charName
                      )}」</button>`
                    : ''
                }
              </div>
              ${
                curChatBind
                  ? `<div class="nnwb-row" style="padding:4px 0; flex-wrap:wrap; gap:6px;">
                      <span class="nnwb-muted">💬 本聊天已绑：<b>${renderBindLabelHtml(curChatBind, presets)}</b></span>
                      <div style="display:flex; gap:5px; flex-wrap:wrap;">
                        <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="restore-chat-bind">⚡ 恢复</button>
                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="view-bind-entries" data-kind="chat">👁️ 看内容</button>
                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="rename-bind" data-kind="chat">✏️ 改名</button>
                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="unbind-chat">解绑</button>
                      </div>
                    </div>`
                  : ''
              }
              ${
                curCharBind
                  ? `<div class="nnwb-row" style="padding:4px 0; flex-wrap:wrap; gap:6px;">
                      <span class="nnwb-muted">🎭 角色「${escapeHtml(chatInfo.charName)}」已绑：<b>${renderBindLabelHtml(
                        curCharBind,
                        presets
                      )}</b></span>
                      <div style="display:flex; gap:5px; flex-wrap:wrap;">
                        <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="restore-char-bind">⚡ 恢复</button>
                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="view-bind-entries" data-kind="char">👁️ 看内容</button>
                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="rename-bind" data-kind="char">✏️ 改名</button>
                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="unbind-char">解绑</button>
                      </div>
                    </div>`
                  : ''
              }
            </div>`
          : ''
      }

      ${
        lastSnap
          ? `<div class="nnwb-section">
              <div class="nnwb-section-head" data-action="toggle-last-chat-entries">
                <span>${state.showLastChatEntries ? '▾' : '▸'} 🕒 上次聊天使用的条目（${lastSnapEntries.length} 条${
                  lastSnap.charName ? ` · ${escapeHtml(lastSnap.charName)}` : ''
                }）</span>
                <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="restore-last-chat">↩️ 恢复上次</button>
              </div>
              ${
                state.showLastChatEntries
                  ? `<div class="nnwb-preset-preview">
                      ${
                        lastSnapEntries.length === 0
                          ? `<span class="nnwb-muted">上次聊天该世界书未开启任何条目</span>`
                          : lastSnapEntries
                              .map(
                                (e) =>
                                  `<span class="nnwb-badge ${e.enabled ? 'nnwb-badge-green' : 'nnwb-badge-muted'}">${
                                    e.enabled ? '✓ ' : ''
                                  }${escapeHtml(e.name || `(UID ${e.uid})`)}</span>`
                              )
                              .join('')
                      }
                    </div>`
                  : ''
              }
            </div>`
          : ''
      }

      <div class="nnwb-muted">已锁定 <b>${bookData.lockedUids.length}</b> 条常驻通用条目（点预设名展开可对比当前条目：🔴缺失 / 🔵多出 / 🟢对齐）。</div>
      ${
        presets.length === 0
          ? `<div class="nnwb-card"><div class="nnwb-empty">还没有预设，点上方按钮一键保存当前开关状态。</div></div>`
          : `<div class="nnwb-section"><div class="nnwb-section-list">
              ${presets
                .map((p, idx) => {
                  const rules = p.rules || {};
                  const vals = Object.values(rules);
                  const onCount = vals.filter((v) => v === 'on').length;
                  const offCount = vals.filter((v) => v === 'off').length;
                  const isExp = state.expandedPresetIds.has(p.id);
                  const alignedEntries = [];
                  const missingEntries = [];
                  const extraEntries = [];
                  for (const e of state.entries) {
                    const r = rules[e.uid] || defaultUnknown;
                    if (r === 'on') {
                      if (e.enabled) alignedEntries.push(e);
                      else missingEntries.push(e);
                    } else if (r === 'off') {
                      if (e.enabled && !lockedSet.has(e.uid)) extraEntries.push(e);
                    }
                  }
                  const isExactMatch = missingEntries.length === 0 && extraEntries.length === 0 && (onCount + offCount > 0 || defaultUnknown === 'off');
                  const isMasked = isPresetCurrentlyMasked(p);
                  const globalMaskOn = (state.store.presetMaskMode || 'none') !== 'none';
                  return `
                    <div class="nnwb-row-wrap">
                      <div class="nnwb-row">
                        <div class="nnwb-row-main" data-action="toggle-preset-preview" data-id="${escapeHtml(
                          p.id
                        )}" style="cursor:pointer;" title="点击展开对比当前开启条目">
                          <span class="nnwb-book-name">${isExp ? '▾' : '▸'} ${renderMaskedPresetName(p, idx)}</span>
                          <button type="button" class="nnwb-eye-btn" data-action="toggle-preset-eye" data-id="${escapeHtml(
                            p.id
                          )}" title="${
                            globalMaskOn
                              ? isMasked
                                ? '点击临时查看真实名称'
                                : '点击重新遮罩'
                              : isMasked
                                ? '点击取消单独遮罩'
                                : '点击单独打码此预设'
                          }">${isMasked ? '👁️' : globalMaskOn ? '🙈' : '👁️'}</button>
                          <span class="nnwb-badge nnwb-badge-green">开 ${onCount}</span>
                          ${
                            isExactMatch
                              ? `<span class="nnwb-badge nnwb-badge-green">✓ 吻合</span>`
                              : `${missingEntries.length > 0 ? `<span class="nnwb-badge nnwb-badge-red">缺 ${missingEntries.length}</span>` : ''}${
                                  extraEntries.length > 0 ? `<span class="nnwb-badge nnwb-badge-blue">多 ${extraEntries.length}</span>` : ''
                                }`
                          }
                        </div>
                        <div class="nnwb-row-actions">
                          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="apply-preset" data-id="${escapeHtml(
                            p.id
                          )}">应用</button>
                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="overwrite-preset" data-id="${escapeHtml(
                            p.id
                          )}" title="用当前本书的条目开关状态直接覆盖此预设">🔄 覆盖</button>
                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="edit-preset" data-id="${escapeHtml(
                            p.id
                          )}">编辑</button>
                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="copy-preset" data-id="${escapeHtml(
                            p.id
                          )}" title="智能匹配复制或移动到其他世界书">📤 复制</button>
                          <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="move-preset-up" data-id="${escapeHtml(
                            p.id
                          )}" ${idx === 0 ? 'disabled' : ''}>↑</button>
                          <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="move-preset-down" data-id="${escapeHtml(
                            p.id
                          )}" ${idx === presets.length - 1 ? 'disabled' : ''}>↓</button>
                          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="del-preset" data-id="${escapeHtml(
                            p.id
                          )}">删</button>
                        </div>
                      </div>
                      ${
                        isExp
                          ? `<div class="nnwb-preset-preview" style="flex-direction:column; gap:6px;">
                              <div style="display:flex; flex-wrap:wrap; gap:5px;">
                                ${missingEntries
                                  .map(
                                    (e) =>
                                      `<span class="nnwb-badge nnwb-badge-red" title="预设要求开启，但当前未开">缺 · ${escapeHtml(
                                        e.name || `(UID ${e.uid})`
                                      )}</span>`
                                  )
                                  .join('')}
                                ${extraEntries
                                  .map(
                                    (e) =>
                                      `<span class="nnwb-badge nnwb-badge-blue" title="当前已开，但预设要求关闭">多 · ${escapeHtml(
                                        e.name || `(UID ${e.uid})`
                                      )}</span>`
                                  )
                                  .join('')}
                                ${alignedEntries
                                  .map(
                                    (e) =>
                                      `<span class="nnwb-badge nnwb-badge-green" title="与预设一致已开启">✓ ${escapeHtml(
                                        e.name || `(UID ${e.uid})`
                                      )}</span>`
                                  )
                                  .join('')}
                                ${
                                  missingEntries.length === 0 && extraEntries.length === 0 && alignedEntries.length === 0
                                    ? `<span class="nnwb-muted">此预设未指定开启条目（仅关闭 ${offCount} 条）</span>`
                                    : ''
                                }
                              </div>
                              ${
                                chatInfo.chatKey || chatInfo.charKey
                                  ? `<div class="nnwb-toolbar">
                                      ${
                                        chatInfo.chatKey
                                          ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="bind-preset-chat" data-id="${escapeHtml(
                                              p.id
                                            )}">💬 绑定到本聊天</button>`
                                          : ''
                                      }
                                      ${
                                        chatInfo.charKey
                                          ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="bind-preset-char" data-id="${escapeHtml(
                                              p.id
                                            )}">🎭 绑定到当前角色</button>`
                                          : ''
                                      }
                                    </div>`
                                  : ''
                              }
                            </div>`
                          : ''
                      }
                    </div>
                  `;
                })
                .join('')}
            </div></div>`
      }
    `;
  }

  function renderEntryInlinePreview(e) {
    const dKey = `${state.currentBook}:${e.uid}`;
    const curText =
      dKey in state.inlinePreviewDrafts
        ? state.inlinePreviewDrafts[dKey]
        : state.unsavedDrafts[dKey]?.content ?? e.content ?? '';
    const isDirty = curText !== (e.content || '');
    return `
      <div class="nnwb-inline-drawer" style="display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
          <span class="nnwb-muted" data-preview-info="${e.uid}">📝 快速预览与修改 · 约 ${curText.length} 字 / ~${estimateTokens(
      curText
    )} tokens${isDirty ? ' · 未保存' : ''}</span>
          <div style="display:flex; gap:6px;">
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="inline-preview-save" data-uid="${
              e.uid
            }">💾 保存</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="jump-edit" data-uid="${
              e.uid
            }">✏️ 精修</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-entry-preview" data-uid="${
              e.uid
            }">收起</button>
          </div>
        </div>
        <textarea class="nnwb-textarea nnwb-inline-preview-ta" data-uid="${
          e.uid
        }" style="min-height:130px; font-size:12.5px;" placeholder="编辑条目正文...">${escapeHtml(curText)}</textarea>
      </div>
    `;
  }

  function renderEntryPreviewModal() {
    const uid = state.previewModalUid;
    if (uid == null) return '';
    const e = state.entries.find((item) => item.uid === uid);
    if (!e) return '';
    const dKey = `${state.currentBook}:${e.uid}`;
    const curName =
      dKey in state.inlinePreviewNameDrafts
        ? state.inlinePreviewNameDrafts[dKey]
        : state.unsavedDrafts[dKey]?.name ?? e.name ?? '';
    const curText =
      dKey in state.inlinePreviewDrafts
        ? state.inlinePreviewDrafts[dKey]
        : state.unsavedDrafts[dKey]?.content ?? e.content ?? '';
    const isDirty = curText !== (e.content || '') || curName !== (e.name || '');
    return `
      <div class="nnwb-submodal-backdrop" data-action="close-preview-modal-backdrop">
        <div class="nnwb-submodal" role="dialog" aria-modal="true">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
              <div class="nnwb-switch ${e.enabled ? 'on' : ''}" data-action="toggle-entry" data-uid="${e.uid}" title="切换开启/关闭"></div>
              <input type="text" class="nnwb-input nnwb-preview-modal-name" data-uid="${e.uid}" value="${escapeHtml(
                curName
              )}" placeholder="条目标题" style="flex:1; min-width:0; padding:5px 8px; font-weight:600;" />
            </div>
            <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="close-preview-modal">✕</button>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
            <span class="nnwb-muted" data-preview-info="${e.uid}">📝 约 ${curText.length} 字 / ~${estimateTokens(
      curText
    )} tokens${isDirty ? ' · 未保存' : ''}</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="preview-modal-revert" data-uid="${e.uid}" title="还原为上次保存的正文与标题">↩ 还原</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="preview-modal-copy" data-uid="${e.uid}">📋 复制</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="open-samename-preview" data-uid="${e.uid}" title="同步覆盖其他世界书中的同名条目">🔄 同步同名</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="jump-edit" data-uid="${e.uid}">✏️ 精修</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="inline-preview-save" data-uid="${
                e.uid
              }">💾 保存</button>
            </div>
          </div>
          <textarea class="nnwb-textarea nnwb-inline-preview-ta" data-uid="${
            e.uid
          }" style="flex:1; min-height:42vh; font-size:13px; line-height:1.6;" placeholder="编辑条目正文...">${escapeHtml(
      curText
    )}</textarea>
        </div>
      </div>
    `;
  }

  function renderEntryInlineSettings(entry) {
    const stratType = getEntryStrategyType(entry);
    const posVal = getPositionSelectValue(entry);
    const showDepth = posVal.startsWith('4_');
    const pDepth = Number.isFinite(Number(entry?.position?.depth)) ? Number(entry.position.depth) : 4;
    const pOrder = getEntryOrder(entry);
    const keysStr = Array.isArray(entry?.strategy?.keys) ? entry.strategy.keys.join(', ') : '';
    const recIn = Boolean(entry?.recursion?.prevent_incoming);
    const recOut = Boolean(entry?.recursion?.prevent_outgoing);

    return `
      <div class="nnwb-entry-settings" data-settings-uid="${entry.uid}">
        <div class="nnwb-settings-grid">
          <select class="nnwb-select nnwb-set-strategy" data-uid="${entry.uid}">
            <option value="constant" ${stratType === 'constant' ? 'selected' : ''}>🔵 蓝灯</option>
            <option value="selective" ${stratType === 'selective' ? 'selected' : ''}>🟢 绿灯</option>
            <option value="vectorized" ${stratType === 'vectorized' ? 'selected' : ''}>🔗 向量</option>
          </select>
          <select class="nnwb-select nnwb-set-position" data-uid="${entry.uid}">
            <option value="0" ${posVal === '0' ? 'selected' : ''}>角色定义之前</option>
            <option value="1" ${posVal === '1' ? 'selected' : ''}>角色定义之后</option>
            <option value="5" ${posVal === '5' ? 'selected' : ''}>示例消息前</option>
            <option value="6" ${posVal === '6' ? 'selected' : ''}>示例消息后</option>
            <option value="2" ${posVal === '2' ? 'selected' : ''}>作者注释之前</option>
            <option value="3" ${posVal === '3' ? 'selected' : ''}>作者注释之后</option>
            <option value="4_0" ${posVal === '4_0' ? 'selected' : ''}>@D 系统深度</option>
            <option value="4_1" ${posVal === '4_1' ? 'selected' : ''}>@D 用户深度</option>
            <option value="4_2" ${posVal === '4_2' ? 'selected' : ''}>@D AI深度</option>
            <option value="7" ${posVal === '7' ? 'selected' : ''}>➡ Outlet</option>
          </select>
          <input type="number" class="nnwb-input nnwb-set-depth" data-uid="${entry.uid}" value="${pDepth}" placeholder="深度" style="width:64px; ${
      showDepth ? '' : 'display:none;'
    }" />
          <input type="number" class="nnwb-input nnwb-set-order" data-uid="${entry.uid}" value="${pOrder}" placeholder="顺序" style="width:68px;" />
        </div>
        <div style="display:flex; gap:6px; align-items:center;">
          <input type="text" class="nnwb-input nnwb-set-keys" data-uid="${entry.uid}" value="${escapeHtml(
      keysStr
    )}" placeholder="主要关键词（中英文逗号/顿号均可自动分隔）" style="flex:1; min-width:0;" />
          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="open-ai-keys-single" data-uid="${entry.uid}" title="AI 智能生成精准绿灯触发词" style="flex-shrink:0;">🔑 AI补词</button>
        </div>
        <div class="nnwb-rec-row">
          <label class="nnwb-rec-item" data-action="toggle-rec-in" data-uid="${entry.uid}">
            <div class="nnwb-switch ${recIn ? 'on' : ''}"></div>
            <span>不可递归</span>
          </label>
          <label class="nnwb-rec-item" data-action="toggle-rec-out" data-uid="${entry.uid}">
            <div class="nnwb-switch ${recOut ? 'on' : ''}"></div>
            <span>防止进一步递归</span>
          </label>
        </div>
      </div>
    `;
  }

  function renderSnippetBar(targetId = 'nnwb-single-textarea') {
    const items = [
      ['dash', '- ␣'],
      ['bold', '**'],
      ['italic', '*'],
      ['user', '{{user}}'],
      ['char', '{{char}}'],
      ['h1', '# ␣'],
      ['h2', '## ␣'],
      ['h3', '### ␣'],
      ['angle', '&lt;&gt;'],
      ['tagend', '&lt;/&gt;'],
      ['tagpair', '&lt;&gt;&lt;/&gt;'],
      ['quote', '""'],
      ['bracket', '[]'],
      ['brace', '{{}}'],
      ['icode', '``'],
      ['hr', '---'],
    ];
    const sharedSnippets = readSharedSnippets().items;
    const customBarHtml =
      sharedSnippets.length === 0
        ? `<div class="nnwb-snippet-bar">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="open-snippets-modal" style="padding:3px 8px; font-size:11.5px;">📌 添加常用语</button>
          </div>`
        : `<div class="nnwb-snippet-bar">
            <span class="nnwb-muted" style="font-size:11.5px; flex-shrink:0;">📌 常用语：</span>
            ${sharedSnippets
              .map(
                (sn) =>
                  `<button type="button" class="nnwb-char-btn nnwb-snippet-pill" data-action="insert-custom-snippet" data-id="${escapeHtml(
                    sn.id
                  )}" data-target="${targetId}" title="${escapeHtml(sn.text)}">${escapeHtml(sn.label)}</button>`
              )
              .join('')}
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="open-snippets-modal" style="padding:3px 8px; font-size:11.5px; flex-shrink:0;">⚙️ 管理</button>
          </div>`;
    return `
      <div class="nnwb-charbar">
        ${items
          .map(
            ([key, label]) =>
              `<button type="button" class="nnwb-char-btn" data-action="insert-snippet" data-snippet="${key}" data-target="${targetId}">${label}</button>`
          )
          .join('')}
      </div>
      ${customBarHtml}
    `;
  }

  function renderBatchCreateCard() {
    const bc = state.batchCreating;
    if (!bc) return '';
    const showDepth = String(bc.position || '0').startsWith('4_');
    const folders = getBookData(state.currentBook).folders || [];
    const existingNames = new Set(state.entries.map((e) => (e.name || '').trim()).filter(Boolean));
    const items = Array.isArray(bc.items) ? bc.items : [];

    return `
      <div class="nnwb-card">
        <div class="nnwb-toolbar" style="justify-content:space-between;">
          <strong>📥 批量分条新建</strong>
          <div style="display:flex; gap:6px;">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-create-cancel">取消</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="batch-create-submit">💾 ${
              items.length > 0 ? `一键创建 ${items.length} 条` : '直接分条并创建'
            }</button>
          </div>
        </div>

        <div class="nnwb-muted"><b>① 固定统一数值</b>（下面选好灯色、位置、深度、顺序，这批新条目全部照此生成）</div>
        <div class="nnwb-settings-grid">
          <select class="nnwb-select" id="nnwb-bc-strategy">
            <option value="constant" ${bc.strategy === 'constant' ? 'selected' : ''}>🔵 蓝灯（常驻）</option>
            <option value="selective" ${bc.strategy === 'selective' ? 'selected' : ''}>🟢 绿灯（关键词）</option>
            <option value="vectorized" ${bc.strategy === 'vectorized' ? 'selected' : ''}>🔗 向量</option>
          </select>
          <select class="nnwb-select" id="nnwb-bc-enabled">
            <option value="1" ${bc.enabled ? 'selected' : ''}>默认开启</option>
            <option value="0" ${!bc.enabled ? 'selected' : ''}>默认关闭</option>
          </select>
          <select class="nnwb-select" id="nnwb-bc-position">
            <option value="0" ${bc.position === '0' ? 'selected' : ''}>角色定义之前</option>
            <option value="1" ${bc.position === '1' ? 'selected' : ''}>角色定义之后</option>
            <option value="5" ${bc.position === '5' ? 'selected' : ''}>示例消息前</option>
            <option value="6" ${bc.position === '6' ? 'selected' : ''}>示例消息后</option>
            <option value="2" ${bc.position === '2' ? 'selected' : ''}>作者注释之前</option>
            <option value="3" ${bc.position === '3' ? 'selected' : ''}>作者注释之后</option>
            <option value="4_0" ${bc.position === '4_0' ? 'selected' : ''}>@D 系统深度</option>
            <option value="4_1" ${bc.position === '4_1' ? 'selected' : ''}>@D 用户深度</option>
            <option value="4_2" ${bc.position === '4_2' ? 'selected' : ''}>@D AI深度</option>
            <option value="7" ${bc.position === '7' ? 'selected' : ''}>➡ Outlet</option>
          </select>
          <input type="number" class="nnwb-input" id="nnwb-bc-depth" value="${bc.depth}" placeholder="深度" title="插入深度" style="width:64px; ${
      showDepth ? '' : 'display:none;'
    }" />
          <input type="number" class="nnwb-input" id="nnwb-bc-order" value="${bc.order}" placeholder="顺序" title="起始顺序" style="width:68px;" />
          <input type="number" class="nnwb-input" id="nnwb-bc-prob" value="${bc.probability}" min="0" max="100" placeholder="概率%" title="触发概率%" style="width:68px;" />
          <select class="nnwb-select" id="nnwb-bc-insert">
            <option value="bottom" ${bc.insertAt === 'bottom' ? 'selected' : ''}>加到末尾</option>
            <option value="top" ${bc.insertAt === 'top' ? 'selected' : ''}>加到顶部</option>
          </select>
          <select class="nnwb-select" id="nnwb-bc-folder">
            <option value="" ${!bc.folderId ? 'selected' : ''}>不进文件夹</option>
            <option value="__new__" ${bc.folderId === '__new__' ? 'selected' : ''}>📁+ 顺手新建文件夹</option>
            ${folders
              .map(
                (f) =>
                  `<option value="${escapeHtml(f.id)}" ${bc.folderId === f.id ? 'selected' : ''}>📁 ${escapeHtml(
                    f.name
                  )}</option>`
              )
              .join('')}
          </select>
        </div>

        ${
          bc.folderId === '__new__'
            ? `<input type="text" class="nnwb-input" id="nnwb-bc-new-folder" placeholder="新文件夹名称（留空则自动命名）" value="${escapeHtml(
                bc.newFolderName || ''
              )}" />`
            : ''
        }

        <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
          <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:5px; cursor:pointer;">
            <input type="checkbox" id="nnwb-bc-order-inc" ${bc.orderIncrement ? 'checked' : ''} /> 顺序依次 +1（取消则全用同一数值）
          </label>
          ${
            bc.strategy === 'selective'
              ? `<label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:5px; cursor:pointer;">
                  <input type="checkbox" id="nnwb-bc-auto-key" ${bc.autoKeyFromTitle ? 'checked' : ''} /> 自动以条目标题作绿灯关键词
                </label>`
              : ''
          }
        </div>

        ${
          bc.strategy === 'selective'
            ? `<input type="text" class="nnwb-input" id="nnwb-bc-extra-keys" placeholder="统一附加关键词（逗号分隔，可选）" value="${escapeHtml(
                bc.extraKeys || ''
              )}" />`
            : ''
        }

        <div class="nnwb-muted" style="margin-top:4px;"><b>② 粘贴文本并切分</b></div>
        <div class="nnwb-pills">
          ${[
            ['smart', '✨ 智能分条'],
            ['xml', '🏷️ <标签>切分'],
            ['blank', '📄 按空行分段'],
            ['custom', '✂️ 自定义分隔符'],
          ]
            .map(
              ([val, label]) =>
                `<button type="button" class="nnwb-pill ${
                  bc.splitMode === val ? 'active' : ''
                }" data-action="bc-split-mode" data-val="${val}">${label}</button>`
            )
            .join('')}
          ${
            bc.splitMode === 'custom'
              ? `<input type="text" class="nnwb-input" id="nnwb-bc-delim" value="${escapeHtml(
                  bc.customDelimiter || '---'
                )}" placeholder="分隔符如 ---" style="width:96px; padding:4px 8px; font-size:12px;" />`
              : ''
          }
        </div>
        <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
          ${
            bc.splitMode === 'smart' || bc.splitMode === 'xml'
              ? `<label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:5px; cursor:pointer;">
                  <input type="checkbox" id="nnwb-bc-keep-tag" ${bc.keepTagWrapper ? 'checked' : ''} /> 识别 &lt;标签&gt; 时正文保留原 &lt;标签&gt; 包裹
                </label>`
              : ''
          }
          ${
            bc.splitMode !== 'xml'
              ? `<label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:5px; cursor:pointer;">
                  <input type="checkbox" id="nnwb-bc-keep-heading" ${bc.keepHeadingInContent !== false ? 'checked' : ''} /> 正文保留标题行（如 # 内容，让 AI 看清主题）
                </label>`
              : ''
          }
        </div>
        <textarea class="nnwb-textarea" id="nnwb-bc-raw" style="min-height:130px;" placeholder="把任意格式的文本整段粘贴进来（支持 <标签>文本</标签>、## 标题、【标题】、[标题]、--- 分隔线或空行分段）...">${escapeHtml(
          bc.rawText || ''
        )}</textarea>
        <div class="nnwb-toolbar" style="justify-content:space-between;">
          <span class="nnwb-muted">${
            items.length > 0 ? `已切出 <b>${items.length}</b> 条，可微调后写入` : '粘贴后点右侧预览切分效果'
          }</span>
          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="batch-create-parse">🔎 预览分条</button>
        </div>

        ${
          items.length > 0
            ? `<div style="display:flex; flex-direction:column; gap:8px; max-height:320px; overflow-y:auto; padding-right:2px;">
                ${items
                  .map((it, idx) => {
                    const isDup = existingNames.has((it.name || '').trim());
                    return `
                      <div class="nnwb-inline-drawer" style="margin-top:0; display:flex; flex-direction:column; gap:6px;">
                        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                          <span class="nnwb-badge nnwb-badge-muted">#${idx + 1}</span>
                          <input type="text" class="nnwb-input nnwb-bc-item-name" data-idx="${idx}" value="${escapeHtml(
                      it.name || ''
                    )}" placeholder="条目标题" style="flex:1; min-width:120px; padding:4px 8px; font-size:12.5px;" />
                          ${isDup ? `<span class="nnwb-badge nnwb-badge-red" title="本书已有同名条目">重名</span>` : ''}
                          <span class="nnwb-badge nnwb-badge-muted">~${estimateTokens(it.content || '')}t</span>
                          ${
                            idx > 0
                              ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="bc-item-merge" data-idx="${idx}" title="合并到上一条">↑ 合并</button>`
                              : ''
                          }
                          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="bc-item-del" data-idx="${idx}">删</button>
                        </div>
                        <textarea class="nnwb-textarea nnwb-bc-item-content" data-idx="${idx}" style="min-height:58px; font-size:12px;">${escapeHtml(
                      it.content || ''
                    )}</textarea>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
            : ''
        }
      </div>
    `;
  }

  function renderNewEntryCard() {
    const d = state.creatingEntry;
    if (!d) return '';
    const showDepth = String(d.position || '0').startsWith('4_');
    return `
      <div class="nnwb-card">
        <div class="nnwb-toolbar" style="justify-content:space-between;">
          <strong>✨ 新建世界书条目</strong>
          <div style="display:flex; gap:6px;">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="new-entry-cancel">取消</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="new-entry-submit">💾 确认创建</button>
          </div>
        </div>
        <div class="nnwb-pills">
          <button type="button" class="nnwb-pill" data-action="new-entry-tpl" data-tpl="blank">空白模板</button>
          <button type="button" class="nnwb-pill" data-action="new-entry-tpl" data-tpl="persona">👤 人设列表</button>
          <button type="button" class="nnwb-pill" data-action="new-entry-tpl" data-tpl="green">🟢 绿灯词条</button>
        </div>
        <input type="text" class="nnwb-input" id="nnwb-new-entry-name" placeholder="条目标题（如：人设补充 / 关系设定）" value="${escapeHtml(
          d.name
        )}" />
        <div class="nnwb-settings-grid">
          <select class="nnwb-select" id="nnwb-new-entry-strategy">
            <option value="constant" ${d.strategy === 'constant' ? 'selected' : ''}>🔵 蓝灯</option>
            <option value="selective" ${d.strategy === 'selective' ? 'selected' : ''}>🟢 绿灯</option>
            <option value="vectorized" ${d.strategy === 'vectorized' ? 'selected' : ''}>🔗 向量</option>
          </select>
          <select class="nnwb-select" id="nnwb-new-entry-position">
            <option value="0" ${d.position === '0' ? 'selected' : ''}>角色定义之前</option>
            <option value="1" ${d.position === '1' ? 'selected' : ''}>角色定义之后</option>
            <option value="5" ${d.position === '5' ? 'selected' : ''}>示例消息前</option>
            <option value="6" ${d.position === '6' ? 'selected' : ''}>示例消息后</option>
            <option value="2" ${d.position === '2' ? 'selected' : ''}>作者注释之前</option>
            <option value="3" ${d.position === '3' ? 'selected' : ''}>作者注释之后</option>
            <option value="4_0" ${d.position === '4_0' ? 'selected' : ''}>@D 系统深度</option>
            <option value="4_1" ${d.position === '4_1' ? 'selected' : ''}>@D 用户深度</option>
            <option value="4_2" ${d.position === '4_2' ? 'selected' : ''}>@D AI深度</option>
            <option value="7" ${d.position === '7' ? 'selected' : ''}>➡ Outlet</option>
          </select>
          <input type="number" class="nnwb-input" id="nnwb-new-entry-depth" value="${d.depth}" placeholder="深度" style="width:64px; ${
      showDepth ? '' : 'display:none;'
    }" />
          <input type="number" class="nnwb-input" id="nnwb-new-entry-order" value="${d.order}" placeholder="顺序" style="width:68px;" />
          <select class="nnwb-select" id="nnwb-new-entry-insert">
            <option value="bottom" ${d.insertAt === 'bottom' ? 'selected' : ''}>加到末尾</option>
            <option value="top" ${d.insertAt === 'top' ? 'selected' : ''}>加到顶部</option>
          </select>
          ${
            (getBookData(state.currentBook).folders || []).length > 0
              ? `<select class="nnwb-select" id="nnwb-new-entry-folder">
                  <option value="">不进文件夹</option>
                  ${getBookData(state.currentBook)
                    .folders.map(
                      (f) =>
                        `<option value="${escapeHtml(f.id)}" ${d.folderId === f.id ? 'selected' : ''}>📁 ${escapeHtml(
                          f.name
                        )}</option>`
                    )
                    .join('')}
                </select>`
              : ''
          }
        </div>
        <input type="text" class="nnwb-input" id="nnwb-new-entry-keys" placeholder="主要关键词（英文逗号分隔，绿灯时触发）" value="${escapeHtml(
          d.keys
        )}" />
        ${renderSnippetBar('nnwb-new-entry-content')}
        <textarea class="nnwb-textarea" id="nnwb-new-entry-content" style="min-height:150px;" placeholder="输入新条目的正文内容...">${escapeHtml(
          d.content
        )}</textarea>
      </div>
    `;
  }

  function renderCopyTargetFolderPickers(selectedBooks, folderMap, actionName) {
    const books = Array.isArray(selectedBooks) ? selectedBooks : [];
    if (books.length === 0) return '';
    const shown = books.slice(0, 5);
    const map = folderMap || {};
    return `
      <div style="display:flex; flex-direction:column; gap:6px; padding:6px 8px; border-radius:8px; border:1px dashed var(--nn-border); background:rgba(148,163,184,0.06);">
        <div class="nnwb-muted" style="font-size:11.5px;">📂 手动指定目标文件夹（单选文件夹将强制关闭新条目，绝不顶掉已有项）：</div>
        ${shown
          .map((bName) => {
            const bd = getBookData(bName);
            const folders = Array.isArray(bd.folders) ? bd.folders : [];
            const cur = map[bName] || '__smart__';
            return `
              <div style="display:flex; flex-direction:column; gap:4px;">
                ${books.length > 1 ? `<div class="nnwb-muted" style="font-size:11px; font-weight:600;">📖 ${escapeHtml(bName)}</div>` : ''}
                <div class="nnwb-pills">
                  <button type="button" class="nnwb-pill ${cur === '__smart__' ? 'active' : ''}" data-action="${actionName}" data-book="${escapeHtml(
              bName
            )}" data-folder="__smart__">🤖 智能自动匹配（默认）</button>
                  <button type="button" class="nnwb-pill ${cur === '__none__' ? 'active' : ''}" data-action="${actionName}" data-book="${escapeHtml(
              bName
            )}" data-folder="__none__">（不分组）</button>
                  ${folders
                    .map(
                      (f) =>
                        `<button type="button" class="nnwb-pill ${cur === f.id ? 'active' : ''}" data-action="${actionName}" data-book="${escapeHtml(
                          bName
                        )}" data-folder="${escapeHtml(f.id)}">📁 ${escapeHtml(f.name || '未命名')}${
                          f.exclusive ? ' · 单选' : ''
                        }</button>`
                    )
                    .join('')}
                </div>
              </div>
            `;
          })
          .join('')}
        ${books.length > 5 ? `<div class="nnwb-muted" style="font-size:11px;">其余 ${books.length - 5} 本目标书将沿用智能自动匹配</div>` : ''}
      </div>
    `;
  }

  function renderEntryCopyPanel(entry) {
    const q = state.copyTargetSearch.trim().toLowerCase();
    const candidates = state.allNames.filter((n) => !q || n.toLowerCase().includes(q)).slice(0, 50);
    const selectedCount = state.copyTargetBooks.size;

    return `
      <div class="nnwb-entry-settings">
        <div class="nnwb-toolbar" style="justify-content:space-between;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="dup-below" data-uid="${
              entry.uid
            }">📄 复制到本条下方</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="copy-text-full" data-uid="${
              entry.uid
            }">📋 复制标题+正文</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="copy-text-only" data-uid="${
              entry.uid
            }">📝 仅复制正文</button>
            ${
              hasPersonaStudio()
                ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="send-to-persona-studio" data-uid="${entry.uid}">✨ 送去人设工坊</button>`
                : ''
            }
          </div>
          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="close-copy-panel">收起</button>
        </div>
        <div class="nnwb-muted">或复制到一个/多个其他世界书（已选 <b>${selectedCount}</b> 本）：</div>
        <input type="text" class="nnwb-input" id="nnwb-copy-target-search" placeholder="搜索目标世界书..." value="${escapeHtml(
          state.copyTargetSearch
        )}" />
        <div class="nnwb-copy-targets">
          ${
            candidates.length === 0
              ? `<div class="nnwb-empty" style="padding:12px;">没有匹配的世界书</div>`
              : candidates
                  .map((bName) => {
                    const isSel = state.copyTargetBooks.has(bName);
                    return `
                      <div class="nnwb-copy-target-item ${isSel ? 'selected' : ''}" data-action="toggle-copy-target" data-book="${escapeHtml(
                      bName
                    )}">
                        <span>${isSel ? '☑' : '☐'}</span>
                        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                          bName
                        )}</span>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
        <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer; padding:2px 0;">
          <input type="checkbox" class="nnwb-copy-smart-folder" ${state.copySmartFolder !== false ? 'checked' : ''} />
          <span>📂 智能归入目标文件夹（优先同名文件夹，其次相似条目所在文件夹）</span>
        </label>
        ${renderCopyTargetFolderPickers(Array.from(state.copyTargetBooks), state.copyTargetFolderMap, 'set-copy-target-folder')}
        <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" style="width:100%;" data-action="confirm-copy-books" data-uid="${
          entry.uid
        }" ${selectedCount === 0 ? 'disabled' : ''}>确认复制到选中的 ${selectedCount} 本世界书</button>
      </div>
    `;
  }

  function renderFolderEditorCard() {
    const draft = state.editingFolder;
    if (!draft) return '';
    const bookData = getBookData(state.currentBook);
    const otherFolderMap = new Map();
    bookData.folders.forEach((f) => {
      if (f.id === draft.id) return;
      (f.uids || []).forEach((id) => otherFolderMap.set(id, f.name));
    });

    const q = state.folderEntrySearch.trim().toLowerCase();
    const list = state.entries.filter((e) => !q || (e.name || '').toLowerCase().includes(q));

    return `
      <div class="nnwb-card">
        <div class="nnwb-toolbar" style="justify-content:space-between;">
          <strong>${draft.isNew ? '📁 新建文件夹分组' : '📁 编辑文件夹分组'}</strong>
          <div style="display:flex; gap:6px;">
            ${
              !draft.isNew
                ? `<button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="folder-del" data-id="${escapeHtml(
                    draft.id
                  )}">解散</button>`
                : ''
            }
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="folder-cancel">取消</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="folder-save">💾 保存</button>
          </div>
        </div>
        <input type="text" class="nnwb-input" id="nnwb-folder-name" placeholder="文件夹名称（如：文风 / 服装 / 日常设定）" value="${escapeHtml(
          draft.name
        )}" />
        <label class="nnwb-rec-item" data-action="folder-toggle-exclusive">
          <div class="nnwb-switch ${draft.exclusive ? 'on' : ''}"></div>
          <span>单选模式（多选一：组内开一条自动关闭其他条）</span>
        </label>
        <div class="nnwb-muted">勾选要放入此文件夹的条目（已选 <b>${draft.uids.size}</b> 条）：</div>
        <input type="text" class="nnwb-input" id="nnwb-folder-entry-search" placeholder="筛选条目..." value="${escapeHtml(
          state.folderEntrySearch
        )}" />
        <div class="nnwb-copy-targets" style="max-height:210px;">
          ${
            list.length === 0
              ? `<div class="nnwb-empty" style="padding:12px;">没有匹配的条目</div>`
              : list
                  .map((e) => {
                    const isSel = draft.uids.has(e.uid);
                    const otherName = otherFolderMap.get(e.uid);
                    return `
                      <div class="nnwb-copy-target-item ${isSel ? 'selected' : ''}" data-action="folder-toggle-uid" data-uid="${
                      e.uid
                    }">
                        <span>${isSel ? '☑' : '☐'}</span>
                        <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                          e.name || `(UID ${e.uid})`
                        )}</span>
                        ${
                          otherName
                            ? `<span class="nnwb-badge nnwb-badge-muted">原在:${escapeHtml(otherName)}</span>`
                            : ''
                        }
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  }

  function renderEntriesTab() {
    const bookData = getBookData(state.currentBook);
    const lockedSet = new Set(bookData.lockedUids);
    const q = state.entrySearch.trim().toLowerCase();

    const filtered = state.entries.filter((e) => {
      if (state.entryFilter === 'on' && !e.enabled) return false;
      if (state.entryFilter === 'off' && e.enabled) return false;
      if (state.entryFilter === 'constant' && getEntryStrategyType(e) !== 'constant') return false;
      if (state.entryFilter === 'selective' && getEntryStrategyType(e) !== 'selective') return false;
      if (state.entryFilter === 'locked' && !lockedSet.has(e.uid)) return false;
      if (state.entryColorFilter !== 'all' && bookData.colorTags[e.uid] !== state.entryColorFilter) return false;
      if (q && !(e.name || '').toLowerCase().includes(q) && !(e.content || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const stats = getBookTokenStats(state.entries);
    const selCount = state.batchSelectedUids.size;
    const renderBatchBar = () => {
      const bq = state.batchCopySearch.trim().toLowerCase();
      const bCandidates = state.allNames.filter((n) => !bq || n.toLowerCase().includes(bq)).slice(0, 50);
      const bTargetCount = state.batchCopyTargets.size;
      return `
        <div class="nnwb-card nnwb-batch-sticky">
          <div class="nnwb-toolbar" style="justify-content:space-between;">
            <span>已选 <b>${selCount}</b> 条</span>
            <div style="display:flex; gap:6px;">
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-select-all">全选当前</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-select-none">取消全选</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-batch-mode">退出批量</button>
            </div>
          </div>
          <div class="nnwb-toolbar">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-op" data-op="on" ${selCount === 0 ? 'disabled' : ''}>批量开</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-op" data-op="off" ${selCount === 0 ? 'disabled' : ''}>批量关</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-op" data-op="constant" ${selCount === 0 ? 'disabled' : ''}>🔵 蓝灯</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-op" data-op="selective" ${selCount === 0 ? 'disabled' : ''}>🟢 绿灯</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="open-ai-keys-batch" ${selCount === 0 ? 'disabled' : ''}>🔑 批量生成绿灯词</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm ${state.batchParamOpen ? 'nnwb-btn-primary' : ''}" data-action="toggle-batch-param" ${selCount === 0 ? 'disabled' : ''}>⚙️ 批量改参数</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm ${state.batchCopyOpen ? 'nnwb-btn-primary' : ''}" data-action="toggle-batch-copy" ${selCount === 0 ? 'disabled' : ''}>复制到其他书</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-jump-replace" ${selCount === 0 ? 'disabled' : ''}>🔁 替换所选</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm ${state.batchExportOpen ? 'nnwb-btn-primary' : ''}" data-action="toggle-batch-export" ${selCount === 0 ? 'disabled' : ''}>📤 导出所选</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="batch-delete" ${selCount === 0 ? 'disabled' : ''}>批量删除</button>
          </div>
          <div class="nnwb-toolbar" style="align-items:center; gap:5px; padding-top:4px; border-top:1px dashed var(--nn-border);">
            <span class="nnwb-muted" style="font-size:12px;">批量标色：</span>
            ${COLOR_TAG_LIST.map(
              (c) =>
                `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-set-color" data-color="${c.id}" title="${escapeHtml(
                  getColorTagLabel(c.id)
                )}" style="padding:3px 7px;" ${selCount === 0 ? 'disabled' : ''}>${c.dot}</button>`
            ).join('')}
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-set-color" data-color="" ${selCount === 0 ? 'disabled' : ''}>清除色标</button>
          </div>
          ${
            state.batchParamOpen && selCount > 0
              ? (() => {
                  const bp = state.batchParamDraft || {};
                  return `
                    <div style="display:flex; flex-direction:column; gap:6px; border-top:1px dashed var(--nn-border); padding-top:8px;">
                      <div class="nnwb-muted">留空或选「不改」的项将保持原样，仅修改填写的项：</div>
                      <div class="nnwb-settings-grid">
                        <select class="nnwb-select" id="nnwb-bp-strategy">
                          <option value="" ${!bp.strategy ? 'selected' : ''}>灯态：不改</option>
                          <option value="constant" ${bp.strategy === 'constant' ? 'selected' : ''}>🔵 蓝灯</option>
                          <option value="selective" ${bp.strategy === 'selective' ? 'selected' : ''}>🟢 绿灯</option>
                          <option value="vectorized" ${bp.strategy === 'vectorized' ? 'selected' : ''}>🔗 向量</option>
                        </select>
                        <select class="nnwb-select" id="nnwb-bp-position">
                          <option value="" ${!bp.position ? 'selected' : ''}>位置：不改</option>
                          <option value="0" ${bp.position === '0' ? 'selected' : ''}>角色定义之前</option>
                          <option value="1" ${bp.position === '1' ? 'selected' : ''}>角色定义之后</option>
                          <option value="5" ${bp.position === '5' ? 'selected' : ''}>示例消息前</option>
                          <option value="6" ${bp.position === '6' ? 'selected' : ''}>示例消息后</option>
                          <option value="2" ${bp.position === '2' ? 'selected' : ''}>作者注释之前</option>
                          <option value="3" ${bp.position === '3' ? 'selected' : ''}>作者注释之后</option>
                          <option value="4_0" ${bp.position === '4_0' ? 'selected' : ''}>@D 系统深度</option>
                          <option value="4_1" ${bp.position === '4_1' ? 'selected' : ''}>@D 用户深度</option>
                          <option value="4_2" ${bp.position === '4_2' ? 'selected' : ''}>@D AI深度</option>
                          <option value="7" ${bp.position === '7' ? 'selected' : ''}>➡ Outlet</option>
                        </select>
                        <input type="number" class="nnwb-input" id="nnwb-bp-depth" placeholder="深度(不改)" value="${escapeHtml(bp.depth ?? '')}" style="width:86px; padding:4px 7px; font-size:12px;" />
                        <input type="number" class="nnwb-input" id="nnwb-bp-order" placeholder="顺序(不改)" value="${escapeHtml(bp.order ?? '')}" style="width:86px; padding:4px 7px; font-size:12px;" />
                        <input type="number" class="nnwb-input" id="nnwb-bp-prob" placeholder="概率%(不改)" value="${escapeHtml(bp.probability ?? '')}" style="width:94px; padding:4px 7px; font-size:12px;" />
                      </div>
                      <div class="nnwb-toolbar" style="justify-content:flex-end;">
                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-batch-param">取消</button>
                        <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="apply-batch-param">⚡ 应用到已选 ${selCount} 条</button>
                      </div>
                    </div>
                  `;
                })()
              : ''
          }
          <div class="nnwb-toolbar">
            <button type="button" class="nnwb-btn nnwb-btn-sm ${state.batchNewFolderOpen ? 'nnwb-btn-primary' : ''}" data-action="toggle-batch-new-folder" ${
              selCount === 0 ? 'disabled' : ''
            }>📁+ 选中直接新建文件夹</button>
            ${
              (bookData.folders || []).length > 0
                ? `<select class="nnwb-select" id="nnwb-batch-folder-sel" style="flex:1; min-width:120px; padding:5px 8px; font-size:12px;">
                    <option value="">移入已有文件夹...</option>
                    ${bookData.folders
                      .map(
                        (f) =>
                          `<option value="${escapeHtml(f.id)}" ${state.batchMoveFolderId === f.id ? 'selected' : ''}>📁 ${escapeHtml(
                            f.name
                          )}</option>`
                      )
                      .join('')}
                    <option value="__none__" ${state.batchMoveFolderId === '__none__' ? 'selected' : ''}>📄 移出文件夹</option>
                  </select>
                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="batch-move-folder" ${
                    selCount === 0 || !state.batchMoveFolderId ? 'disabled' : ''
                  }>移入</button>`
                : ''
            }
          </div>
          ${
            state.batchNewFolderOpen && selCount > 0
              ? `<div style="display:flex; flex-direction:column; gap:6px; border-top:1px dashed var(--nn-border); padding-top:8px;">
                  <input type="text" class="nnwb-input" id="nnwb-batch-new-folder-name" placeholder="输入新文件夹名称（如：服装 / 文风）..." value="${escapeHtml(
                    state.batchNewFolderName
                  )}" />
                  <div class="nnwb-toolbar" style="justify-content:space-between;">
                    <label class="nnwb-rec-item" data-action="toggle-batch-new-folder-exc">
                      <div class="nnwb-switch ${state.batchNewFolderExclusive ? 'on' : ''}"></div>
                      <span>单选互斥（多选一）</span>
                    </label>
                    <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="confirm-batch-new-folder">✅ 创建并放入 ${selCount} 条</button>
                  </div>
                </div>`
              : ''
          }
          ${
            state.batchCopyOpen && selCount > 0
              ? `<div style="display:flex; flex-direction:column; gap:6px; border-top:1px dashed var(--nn-border); padding-top:8px;">
                  <div class="nnwb-muted">选择要复制到的目标世界书（已选 <b>${bTargetCount}</b> 本）：</div>
                  <input type="text" class="nnwb-input" id="nnwb-batch-copy-search" placeholder="搜索目标世界书..." value="${escapeHtml(
                    state.batchCopySearch
                  )}" />
                  <div class="nnwb-copy-targets">
                    ${
                      bCandidates.length === 0
                        ? `<div class="nnwb-empty" style="padding:10px;">没有匹配的世界书</div>`
                        : bCandidates
                            .map((bName) => {
                              const isSel = state.batchCopyTargets.has(bName);
                              return `
                                <div class="nnwb-copy-target-item ${isSel ? 'selected' : ''}" data-action="toggle-batch-copy-target" data-book="${escapeHtml(
                                bName
                              )}">
                                  <span>${isSel ? '☑' : '☐'}</span>
                                  <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                                    bName
                                  )}</span>
                                </div>
                              `;
                            })
                            .join('')
                    }
                  </div>
                  <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer; padding:2px 0;">
                    <input type="checkbox" class="nnwb-copy-smart-folder" ${state.copySmartFolder !== false ? 'checked' : ''} />
                    <span>📂 智能归入目标文件夹（优先同名文件夹，其次相似条目所在文件夹）</span>
                  </label>
                  ${renderCopyTargetFolderPickers(Array.from(state.batchCopyTargets), state.batchCopyTargetFolderMap, 'set-batch-copy-target-folder')}
                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" style="width:100%;" data-action="confirm-batch-copy" ${
                    bTargetCount === 0 ? 'disabled' : ''
                  }>确认将 ${selCount} 条复制到选中的 ${bTargetCount} 本世界书</button>
                </div>`
              : ''
          }
          ${
            state.batchExportOpen && selCount > 0
              ? `<div style="display:flex; flex-direction:column; gap:6px; border-top:1px dashed var(--nn-border); padding-top:8px;">
                  <div class="nnwb-muted">导出已勾选的 <b>${selCount}</b> 条（按当前书内顺序）：</div>
                  <div style="display:flex; flex-wrap:wrap; gap:6px;">
                    <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="batch-export-json" ${selCount === 0 ? 'disabled' : ''}>📦 导出 .json</button>
                    <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-export-json-copy" ${selCount === 0 ? 'disabled' : ''}>📋 复制 JSON</button>
                    <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-export-copy" ${selCount === 0 ? 'disabled' : ''}>📋 复制纯文本</button>
                    <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-export-txt" ${selCount === 0 ? 'disabled' : ''}>⬇ 下载 .txt</button>
                  </div>
                </div>`
              : ''
          }
        </div>
      `;
    };

    const renderEntryRow = (e) => {
      const realIdx = state.entries.findIndex((item) => item.uid === e.uid);
      const light = getEntryLightInfo(e);
      const isLocked = lockedSet.has(e.uid);
      const isSettingsOpen = state.expandedSettingsUids.has(e.uid);
      const isPreviewOpen = state.expandedPreviewUids.has(e.uid);
      const isCopyOpen = state.copyPanelUid === e.uid;
      const tokens = estimateTokens(e.content || '');
      const isChecked = state.batchSelectedUids.has(e.uid);

      if (state.batchSelectMode) {
        return `
          <div class="nnwb-row-wrap">
            <div class="nnwb-row" data-action="toggle-batch-uid" data-uid="${e.uid}" style="cursor:pointer; ${
          isChecked ? 'background: var(--nn-accent-soft);' : ''
        }">
              <div class="nnwb-row-main">
                <span style="font-size:15px;">${isChecked ? '☑' : '☐'}</span>
                <span class="nnwb-badge ${e.enabled ? 'nnwb-badge-green' : 'nnwb-badge-muted'}">${
          e.enabled ? '开' : '关'
        }</span>
                <span class="nnwb-book-name">${escapeHtml(e.name || `(UID ${e.uid})`)}</span>
                <span class="nnwb-badge ${light.cls}">${light.icon}</span>
                <span class="nnwb-badge nnwb-badge-muted">~${tokens}t</span>
              </div>
            </div>
          </div>
        `;
      }

      const isActionsOpen = state.expandedRowActionsUid === e.uid;
      const entryColor = bookData.colorTags[e.uid] || '';
      const colorDot = getColorTagDot(entryColor);
      return `
        <div class="nnwb-row-wrap" data-drag-uid="${e.uid}">
          <div class="nnwb-row-slim">
            <div class="nnwb-row-slim-main">
              ${
                state.dragSortMode
                  ? `<span class="nnwb-drag-handle" data-drag-handle="${e.uid}" title="按住 0.15 秒上下拖拽排序">⋮⋮</span>`
                  : ''
              }
              <div class="nnwb-switch ${e.enabled ? 'on' : ''}" data-action="toggle-entry" data-uid="${e.uid}"></div>
              <span class="nnwb-badge nnwb-badge-clickable ${light.cls}" data-action="cycle-strategy" data-uid="${
        e.uid
      }" title="${light.label}（点击切换灯态）" style="padding:2px 5px;">${light.icon}</span>
              <span class="nnwb-book-name" data-action="toggle-entry-preview" data-uid="${e.uid}" title="点击展开预览与快速修改">${
        colorDot ? `<span style="margin-right:3px;">${colorDot}</span>` : ''
      }${isPreviewOpen ? '▾ ' : ''}${escapeHtml(e.name || `(UID ${e.uid})`)}</span>
            </div>
            <div class="nnwb-row-slim-meta">
              ${isLocked ? `<span title="已常驻锁定" style="font-size:12px;">🔒</span>` : ''}
              <span class="nnwb-badge nnwb-badge-muted">~${tokens}t</span>
              <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm ${
                isActionsOpen || isSettingsOpen || isCopyOpen ? 'nnwb-btn-primary' : ''
              }" data-action="toggle-row-actions" data-uid="${e.uid}" title="更多条目操作">⋯</button>
            </div>
          </div>
          ${
            isActionsOpen
              ? `<div class="nnwb-row-action-tray">
                  <div style="display:flex; align-items:center; gap:5px; width:100%; padding-bottom:4px; border-bottom:1px dashed var(--nn-border);">
                    <span class="nnwb-muted" style="font-size:11.5px;">色标：</span>
                    ${COLOR_TAG_LIST.map(
                      (c) =>
                        `<button type="button" class="nnwb-btn nnwb-btn-sm ${
                          entryColor === c.id ? 'nnwb-btn-primary' : ''
                        }" data-action="set-entry-color" data-uid="${e.uid}" data-color="${c.id}" title="${escapeHtml(
                          getColorTagLabel(c.id)
                        )}" style="padding:3px 7px;">${c.dot}</button>`
                    ).join('')}
                  </div>
                  <button type="button" class="nnwb-btn nnwb-btn-sm ${isSettingsOpen ? 'nnwb-btn-primary' : ''}" data-action="toggle-entry-settings" data-uid="${e.uid}">⚙ 设置</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm ${isLocked ? 'nnwb-btn-primary' : ''}" data-action="toggle-lock" data-uid="${e.uid}">${isLocked ? '🔒 解锁' : '🔓 锁定'}</button>
                  <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="move-entry-top" data-uid="${e.uid}" ${realIdx <= 0 ? 'disabled' : ''} title="一键置顶">⤒</button>
                  <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="move-entry-up" data-uid="${e.uid}" ${realIdx <= 0 ? 'disabled' : ''} title="上移">↑</button>
                  <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="move-entry-down" data-uid="${e.uid}" ${realIdx >= state.entries.length - 1 ? 'disabled' : ''} title="下移">↓</button>
                  <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="move-entry-bottom" data-uid="${e.uid}" ${realIdx >= state.entries.length - 1 ? 'disabled' : ''} title="一键置底">⤓</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="dup-below" data-uid="${e.uid}" title="直接克隆一条副本到当前条目正下方">📄 复制条目</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm ${isCopyOpen ? 'nnwb-btn-primary' : ''}" data-action="toggle-copy-panel" data-uid="${e.uid}">📤 跨书/文本</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="jump-edit" data-uid="${e.uid}">✏️ 精修</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="delete-entry" data-uid="${e.uid}">🗑️ 删</button>
                </div>`
              : ''
          }
          ${isPreviewOpen ? renderEntryInlinePreview(e) : ''}
          ${isSettingsOpen ? renderEntryInlineSettings(e) : ''}
          ${isCopyOpen ? renderEntryCopyPanel(e) : ''}
        </div>
      `;
    };

    const folders = bookData.folders || [];
    const groupedUidSet = new Set();
    folders.forEach((f) => (f.uids || []).forEach((id) => groupedUidSet.add(id)));

    const filteredMap = new Map(filtered.map((e) => [e.uid, e]));
    const isFiltering = q.length > 0 || state.entryFilter !== 'all' || state.entryColorFilter !== 'all';

    const foldersHtml = folders
      .map((f, fIdx) => {
        const allMembers = state.entries.filter((e) => (f.uids || []).includes(e.uid));
        const shownMembers = allMembers.filter((e) => filteredMap.has(e.uid));
        if (isFiltering && shownMembers.length === 0) return '';
        const onCount = allMembers.filter((e) => e.enabled).length;
        const folderTokens = allMembers.reduce((sum, e) => sum + (e.enabled ? estimateTokens(e.content || '') : 0), 0);
        const isCollapsed = isFiltering ? false : Boolean(f.collapsed);

        return `
          <div class="nnwb-section">
            <div class="nnwb-folder-head">
              <div class="nnwb-folder-top">
                <div class="nnwb-switch ${!f.muted ? 'on' : ''}" data-action="toggle-folder-master" data-id="${escapeHtml(
                  f.id
                )}" title="${f.muted ? '恢复文件夹内原有开关' : '关闭整组并记住原开关'}"></div>
                <span class="nnwb-folder-title" data-action="toggle-folder-collapse" data-id="${escapeHtml(
                  f.id
                )}" data-folder-title="${escapeHtml(f.id)}">${isCollapsed ? '▸' : '▾'} 📁 ${escapeHtml(f.name)}（${onCount}/${allMembers.length}）</span>
              </div>
              <div class="nnwb-folder-bottom">
                <div class="nnwb-folder-meta">
                  ${f.exclusive ? `<span class="nnwb-badge nnwb-badge-purple">单选</span>` : ''}
                  ${f.muted ? `<span class="nnwb-badge nnwb-badge-muted">已记住</span>` : ''}
                  <span class="nnwb-badge nnwb-badge-muted" data-folder-tokens="${escapeHtml(f.id)}">~${folderTokens}t</span>
                </div>
                <div style="display:flex; align-items:center; gap:4px;">
                  <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="folder-move-up" data-id="${escapeHtml(
                    f.id
                  )}" ${fIdx === 0 ? 'disabled' : ''} title="文件夹上移">↑</button>
                  <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="folder-move-down" data-id="${escapeHtml(
                    f.id
                  )}" ${fIdx === folders.length - 1 ? 'disabled' : ''} title="文件夹下移">↓</button>
                  <button type="button" class="nnwb-btn nnwb-btn-icon nnwb-btn-sm" data-action="folder-export-text" data-id="${escapeHtml(
                    f.id
                  )}" title="复制该文件夹纯文本">📄</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="open-folder-split" data-id="${escapeHtml(
                    f.id
                  )}" title="单独导出 JSON 或拆分为独立新世界书">📦 拆/导</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="folder-edit" data-id="${escapeHtml(
                    f.id
                  )}">编辑</button>
                </div>
              </div>
            </div>
            ${
              isCollapsed
                ? ''
                : `<div class="nnwb-section-list" data-drag-folder="${escapeHtml(f.id)}">
                    ${
                      shownMembers.length === 0
                        ? `<div class="nnwb-empty" style="padding:12px;">文件夹为空，点右上角「编辑」勾选条目</div>`
                        : shownMembers.map(renderEntryRow).join('')
                    }
                  </div>`
            }
          </div>
        `;
      })
      .join('');

    const ungroupedFiltered = filtered.filter((e) => !groupedUidSet.has(e.uid));

    const moreActive = state.showBookMoreTools || state.batchCreating || state.showBookAuditBar || state.showBookExportBar;
    return `
      <div class="nnwb-entry-search-full">
        <input type="text" class="nnwb-input" id="nnwb-entry-search" placeholder="搜索条目标题或正文..." value="${escapeHtml(
          state.entrySearch
        )}" />
        ${
          state.entrySearch
            ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="clear-entry-search" title="清空搜索" style="height:40px;">✕</button>`
            : ''
        }
      </div>
      <div class="nnwb-toolbar">
        <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="new-entry-open">＋ 新建</button>
        <button type="button" class="nnwb-btn ${state.editingFolder ? 'nnwb-btn-primary' : ''}" data-action="folder-new">📁 文件夹</button>
        <button type="button" class="nnwb-btn ${state.batchSelectMode ? 'nnwb-btn-primary' : ''}" data-action="toggle-batch-mode">☑️ 批量</button>
        <button type="button" class="nnwb-btn ${state.dragSortMode ? 'nnwb-btn-primary' : ''}" data-action="toggle-drag-sort">↕ 排序</button>
        <button type="button" class="nnwb-btn ${moreActive ? 'nnwb-btn-primary' : ''}" data-action="toggle-book-more-tools">${
          state.showBookMoreTools ? '▾ 收起' : '🧰 更多'
        }</button>
      </div>
      ${
        state.showBookMoreTools
          ? `<div class="nnwb-toolbar" style="padding:6px 8px; border-radius:10px; background:var(--nn-surface-2, rgba(127,127,127,0.08));">
              <button type="button" class="nnwb-btn nnwb-btn-sm ${state.batchCreating ? 'nnwb-btn-primary' : ''}" data-action="batch-create-open">📥 批量新建</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="open-green-sim" title="模拟对话文本测试当前书内绿灯触发">🎯 试跑绿灯</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm ${state.showBookAuditBar ? 'nnwb-btn-primary' : ''}" data-action="toggle-book-audit">🧹 体检</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm ${state.showBookExportBar ? 'nnwb-btn-primary' : ''}" data-action="toggle-book-export">📄 导出</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="entry-refresh">🔄 刷新</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="scroll-body-top" title="快速回到顶部">⬆ 回顶</button>
            </div>`
          : ''
      }
      ${
        state.showBookExportBar
          ? `<div class="nnwb-card">
              <div class="nnwb-toolbar" style="justify-content:space-between;">
                <span class="nnwb-muted">导出整本「${escapeHtml(state.currentBook || '')}」：</span>
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="book-export-json">📦 导出 .json</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="book-export-json-copy">📋 复制 JSON</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="book-export-copy">📋 复制纯文本</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="book-export-txt">⬇ 下载 .txt</button>
                </div>
              </div>
            </div>`
          : ''
      }
      ${
        state.showBookAuditBar
          ? (() => {
              const audit = computeCurrentBookAudit();
              return `
                <div class="nnwb-card">
                  <div class="nnwb-toolbar" style="justify-content:space-between;">
                    <strong>🧹 本书重复 / 空条目体检</strong>
                    <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-book-audit">收起</button>
                  </div>
                  <div class="nnwb-muted">发现 <b>${audit.dupGroups.length}</b> 组重复、<b>${audit.empties.length}</b> 条空白、<b>${audit.emptyGreenKeys.length}</b> 条无词绿灯、<b>${audit.cnCommaKeys.length}</b> 条中文逗号、<b>${audit.broadGreenKeys.length}</b> 条假绿灯/泛滥触发词。</div>
                  ${
                    audit.cnCommaKeys.length > 0
                      ? `<div class="nnwb-toolbar" style="justify-content:space-between;">
                          <span class="nnwb-muted">有 ${audit.cnCommaKeys.length} 条绿灯关键词混用了中文逗号/顿号，可能影响触发</span>
                          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="fix-cn-comma-keys">⚡ 一键规范逗号</button>
                        </div>`
                      : ''
                  }
                  ${
                    audit.emptyGreenKeys.length > 0
                      ? `<div class="nnwb-section">
                          <div class="nnwb-section-head" style="cursor:default;"><span>🟢 未填关键词的绿灯条目（${audit.emptyGreenKeys.length}）</span></div>
                          <div class="nnwb-section-list">
                            ${audit.emptyGreenKeys
                              .map(
                                (item) => `<div class="nnwb-row-wrap"><div class="nnwb-row">
                                  <span class="nnwb-book-name" data-action="toggle-entry-preview" data-uid="${item.uid}">${escapeHtml(
                                    item.name || `(UID ${item.uid})`
                                  )}</span>
                                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-entry-settings" data-uid="${item.uid}">去填词</button>
                                </div></div>`
                              )
                              .join('')}
                          </div>
                        </div>`
                      : ''
                  }
                  ${
                    audit.broadGreenKeys.length > 0
                      ? `<div class="nnwb-section">
                          <div class="nnwb-section-head" style="cursor:default;"><span>🚨 假绿灯 / 泛滥触发词预警（${audit.broadGreenKeys.length} 条，极易每回合误触发）</span></div>
                          <div class="nnwb-section-list">
                            ${audit.broadGreenKeys
                              .map(
                                (hit) => `<div class="nnwb-row-wrap"><div class="nnwb-row" style="align-items:flex-start;">
                                  <div style="min-width:0; flex:1;">
                                    <div class="nnwb-book-name" data-action="toggle-entry-preview" data-uid="${hit.entry.uid}">${escapeHtml(
                                      hit.entry.name || `(UID ${hit.entry.uid})`
                                    )}</div>
                                    <div class="nnwb-muted" style="margin-top:2px;">偏泛词：<b>${escapeHtml(hit.badKeys.join('、'))}</b></div>
                                  </div>
                                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="toggle-entry-settings" data-uid="${hit.entry.uid}">改关键词</button>
                                </div></div>`
                              )
                              .join('')}
                          </div>
                        </div>`
                      : ''
                  }
                  ${
                    audit.dupGroups.length === 0 && audit.empties.length === 0 && audit.emptyGreenKeys.length === 0 && audit.cnCommaKeys.length === 0 && audit.broadGreenKeys.length === 0
                      ? `<div class="nnwb-empty" style="padding:10px;">✨ 非常干净，重复、空白与绿灯关键词全部正常！</div>`
                      : `
                        ${audit.dupGroups
                          .map(
                            (grp, gIdx) => `
                              <div class="nnwb-section">
                                <div class="nnwb-section-head" style="cursor:default;"><span>🔁 重复组 #${gIdx + 1}（共 ${grp.length} 条正文相同）</span></div>
                                <div class="nnwb-section-list">
                                  ${grp
                                    .map(
                                      (item) => `
                                        <div class="nnwb-row-wrap"><div class="nnwb-row">
                                          <span class="nnwb-book-name" data-action="jump-edit" data-uid="${item.uid}">${escapeHtml(
                                            item.name || `(UID ${item.uid})`
                                          )}</span>
                                          <div style="display:flex; gap:5px;">
                                            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="jump-edit" data-uid="${item.uid}">看</button>
                                            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="delete-entry" data-uid="${item.uid}">删</button>
                                          </div>
                                        </div></div>
                                      `
                                    )
                                    .join('')}
                                </div>
                              </div>
                            `
                          )
                          .join('')}
                        ${
                          audit.empties.length > 0
                            ? `<div class="nnwb-section">
                                <div class="nnwb-section-head" style="cursor:default;"><span>⬜ 空白正文条目（${audit.empties.length}）</span></div>
                                <div class="nnwb-section-list">
                                  ${audit.empties
                                    .map(
                                      (item) => `
                                        <div class="nnwb-row-wrap"><div class="nnwb-row">
                                          <span class="nnwb-book-name" data-action="jump-edit" data-uid="${item.uid}">${escapeHtml(
                                            item.name || `(UID ${item.uid})`
                                          )}</span>
                                          <div style="display:flex; gap:5px;">
                                            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="jump-edit" data-uid="${item.uid}">编辑</button>
                                            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="delete-entry" data-uid="${item.uid}">删</button>
                                          </div>
                                        </div></div>
                                      `
                                    )
                                    .join('')}
                                </div>
                              </div>`
                            : ''
                        }
                      `
                  }
                </div>
              `;
            })()
          : ''
      }
      ${
        state.recycleBin.filter((r) => r.bookName === state.currentBook).length > 0
          ? `<div class="nnwb-card" style="padding:9px 12px; gap:6px;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="nnwb-muted"><b>🗑️ 临时回收站</b>（本次会话刚删的条目，点一下立刻捞回）</span>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:6px;">
                ${state.recycleBin
                  .filter((r) => r.bookName === state.currentBook)
                  .map(
                    (r) =>
                      `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="restore-recycle-item" data-id="${escapeHtml(
                        r.id
                      )}">↩️ 捞回「${escapeHtml((r.entry?.name || '未命名').slice(0, 16))}」</button>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
      ${state.creatingEntry ? renderNewEntryCard() : ''}
      ${state.batchCreating ? renderBatchCreateCard() : ''}
      ${state.editingFolder ? renderFolderEditorCard() : ''}
      ${state.batchSelectMode ? renderBatchBar() : ''}
      <div class="nnwb-pills" style="align-items:center; justify-content:space-between;">
        <div class="nnwb-pills">
          ${[
            ['all', '全部'],
            ['on', '已开启'],
            ['off', '已关闭'],
            ['constant', '🔵 蓝灯'],
            ['selective', '🟢 绿灯'],
            ['locked', '🔒 常驻锁定'],
          ]
            .map(
              ([val, label]) =>
                `<button type="button" class="nnwb-pill ${
                  state.entryFilter === val ? 'active' : ''
                }" data-action="entry-filter" data-val="${val}">${label}</button>`
            )
            .join('')}
          ${
            folders.length > 0
              ? `<button type="button" class="nnwb-pill active" data-action="toggle-entry-view-mode" title="切换文件夹分组 / 普通平铺列表">${
                  state.store.entryViewMode === 'flat' ? '📄 当前：平铺列表' : '📂 当前：文件夹视图'
                }</button>`
              : ''
          }
        </div>
        <span class="nnwb-badge nnwb-badge-muted" id="nnwb-entries-token-badge" title="估算已开启条目数与 Token">已开 ${state.entries.filter((e) => e.enabled).length}/${state.entries.length} · ~${stats.enabledTokens}t / ~${stats.totalTokens}t</span>
      </div>
      <div class="nnwb-pills" style="align-items:center; gap:5px;">
        <button type="button" class="nnwb-pill ${
          state.entryColorFilter === 'all' ? 'active' : ''
        }" data-action="entry-color-filter" data-val="all">🎨 全部色标</button>
        ${COLOR_TAG_LIST.map(
          (c) =>
            `<button type="button" class="nnwb-pill ${
              state.entryColorFilter === c.id ? 'active' : ''
            }" data-action="entry-color-filter" data-val="${c.id}">${c.dot} ${escapeHtml(getColorTagLabel(c.id))}</button>`
        ).join('')}
        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="edit-color-tag-names" title="自定义 5 色标签名称" style="padding:3px 7px;">✎</button>
        ${
          state.entryColorFilter !== 'all'
            ? `<button type="button" class="nnwb-btn nnwb-btn-sm" data-action="color-filter-toggle-all" data-on="1" style="padding:3px 8px;">⚡ 全开此色标</button>
               <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="color-filter-toggle-all" data-on="0" style="padding:3px 8px;">⚡ 全关此色标</button>`
            : ''
        }
      </div>
      ${
        state.store.entryViewMode === 'flat' || folders.length === 0
          ? `<div class="nnwb-section">
              <div class="nnwb-section-list">
                ${
                  filtered.length === 0
                    ? `<div class="nnwb-empty">没有符合条件的条目</div>`
                    : filtered.map(renderEntryRow).join('')
                }
              </div>
            </div>`
          : `${foldersHtml}
            ${
              ungroupedFiltered.length === 0 && !isFiltering
                ? ''
                : `<div class="nnwb-section">
                    <div class="nnwb-section-head" style="cursor:default;"><span>📄 未分组条目（${ungroupedFiltered.length}）</span></div>
                    <div class="nnwb-section-list">
                      ${
                        ungroupedFiltered.length === 0
                          ? `<div class="nnwb-empty">没有符合条件的条目</div>`
                          : ungroupedFiltered.map(renderEntryRow).join('')
                      }
                    </div>
                  </div>`
            }`
      }
    `;
  }

  function renderReplaceTab() {
    const sub = state.replaceSubTab;
    return `
      <div class="nnwb-pills">
        <button type="button" class="nnwb-pill ${
          sub === 'single' ? 'active' : ''
        }" data-action="replace-sub" data-val="single">单条编辑 / 覆写</button>
        <button type="button" class="nnwb-pill ${
          sub === 'batch' ? 'active' : ''
        }" data-action="replace-sub" data-val="batch">批量查找替换</button>
      </div>
      ${sub === 'single' ? renderSingleReplace() : renderBatchReplace()}
    `;
  }

  function renderSingleReplace() {
    if (state.entries.length === 0) {
      return `<div class="nnwb-card"><div class="nnwb-empty">当前世界书没有条目</div></div>`;
    }
    return `
      <div class="nnwb-card">
        ${
          state.singleFocusMode
            ? ''
            : `<select class="nnwb-select" id="nnwb-single-select">
          ${state.entries
            .map(
              (e) =>
                `<option value="${e.uid}" ${e.uid === state.selectedEntryUid ? 'selected' : ''}>${
                  e.enabled ? '[开] ' : '[关] '
                }${escapeHtml(e.name || `(UID ${e.uid})`)}</option>`
            )
            .join('')}
        </select>
        <input type="text" class="nnwb-input" id="nnwb-single-name" value="${escapeHtml(state.singleDraftName)}" placeholder="条目标题" />
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
          <span class="nnwb-muted">正文快捷编辑</span>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="nnwb-btn nnwb-btn-sm ${
              state.singleFindOpen ? 'nnwb-btn-primary' : ''
            }" data-action="toggle-single-find">🔎 仅本条替换</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-single-focus">⛶ 放大精修</button>
          </div>
        </div>
        ${
          state.singleFindOpen
            ? `<div class="nnwb-inline-drawer" style="display:flex; flex-direction:column; gap:6px; margin-top:0;">
                <div class="nnwb-pills" style="gap:5px;">
                  <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="single" data-find="u" data-rep="{{user}}">u → {{user}}</button>
                  <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="single" data-find="user" data-rep="{{user}}">user → {{user}}</button>
                  <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="single" data-find="c" data-rep="{{char}}">c → {{char}}</button>
                  <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="single" data-find="char" data-rep="{{char}}">char → {{char}}</button>
                  <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="single" data-find="{{char}}" data-rep="char">{{char}} → char</button>
                  <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="single" data-find="{{char}}" data-rep="角色">{{char}} → 角色</button>
                  <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="single" data-find="{{user}}" data-rep="你">{{user}} → 你</button>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <input type="text" class="nnwb-input" id="nnwb-single-find" placeholder="查找本条内容..." value="${escapeHtml(
                    state.singleFindText
                  )}" style="flex:1; min-width:120px;" />
                  <input type="text" class="nnwb-input" id="nnwb-single-replace" placeholder="替换为（留空即删除）..." value="${escapeHtml(
                    state.singleReplaceText
                  )}" style="flex:1; min-width:120px;" />
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                  <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                    <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:4px; cursor:pointer;">
                      <input type="checkbox" id="nnwb-single-find-case" ${state.singleFindCase ? 'checked' : ''} /> 区分大小写
                    </label>
                    <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:4px; cursor:pointer;">
                      <input type="checkbox" id="nnwb-single-skip-macros" ${state.singleSkipMacros !== false ? 'checked' : ''} /> 🛡️ 跳过已有宏 &#123;&#123;...&#125;&#125;
                    </label>
                    <label class="nnwb-muted" style="display:inline-flex; align-items:center; gap:4px; cursor:pointer;">
                      <input type="checkbox" id="nnwb-single-whole-word" ${state.singleWholeWord !== false ? 'checked' : ''} /> 🔤 英文整词防误伤
                    </label>
                  </div>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="nnwb-muted" id="nnwb-single-find-count">${
                      state.singleFindText
                        ? `匹配 ${countSingleFindMatches(
                            state.singleDraftContent,
                            state.singleFindText,
                            state.singleFindCase,
                            state.singleSkipMacros !== false,
                            state.singleWholeWord !== false
                          )} 处`
                        : '输入查找词'
                    }</span>
                    <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="single-replace-run">⚡ 替换本条</button>
                  </div>
                </div>
              </div>`
            : ''
        }`
        }
        ${renderSnippetBar('nnwb-single-textarea')}
        <textarea class="nnwb-textarea ${state.singleFocusMode ? 'nnwb-focus-ta' : ''}" id="nnwb-single-textarea" placeholder="编辑或粘贴新的世界书正文...">${escapeHtml(
          state.singleDraftContent
        )}</textarea>
        <div class="nnwb-muted" id="nnwb-single-token-info">约 ${(state.singleDraftContent || '').length} 字 / ~${estimateTokens(
          state.singleDraftContent
        )} tokens</div>
        ${
          state.singleFocusMode
            ? `<div class="nnwb-toolbar" style="justify-content:space-between;">
                <button type="button" class="nnwb-btn" data-action="toggle-single-focus">↙️ 退出放大</button>
                <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="single-save">💾 保存覆盖</button>
              </div>`
            : `<div class="nnwb-toolbar" style="justify-content:space-between;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="nnwb-btn nnwb-btn-danger" data-action="single-clear">清空正文</button>
            ${
              state.lastSavedSnapshots[`${state.currentBook}:${state.selectedEntryUid}`]
                ? `<button type="button" class="nnwb-btn" data-action="single-undo">↩️ 撤回上一版</button>`
                : ''
            }
            <button type="button" class="nnwb-btn" data-action="single-copy-text">📋 复制正文</button>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="nnwb-btn" data-action="open-samename-single" title="同步覆盖其他世界书中的同名条目">🔄 同步同名</button>
            <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="single-save">💾 保存覆盖</button>
          </div>
        </div>`
        }
      </div>
    `;
  }

  function renderBatchReplace() {
    const preview = state.batchPreview;
    const bookData = getBookData(state.currentBook);
    const folders = bookData.folders || [];
    const hasBatchSel = state.batchReplaceTargetUids && state.batchReplaceTargetUids.size > 0;
    const selPreviewCount = preview ? preview.entries.filter((it) => state.batchPreviewSelectedUids.has(it.uid)).length : 0;
    const canUndo = Boolean(state.lastBatchReplaceUndo && state.lastBatchReplaceUndo.bookName === state.currentBook);
    return `
      <div class="nnwb-card">
        <div class="nnwb-pills" style="gap:5px;">
          <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="batch" data-find="u" data-rep="{{user}}">u → {{user}}</button>
          <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="batch" data-find="user" data-rep="{{user}}">user → {{user}}</button>
          <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="batch" data-find="c" data-rep="{{char}}">c → {{char}}</button>
          <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="batch" data-find="char" data-rep="{{char}}">char → {{char}}</button>
          <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="batch" data-find="{{char}}" data-rep="char">{{char}} → char</button>
          <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="batch" data-find="{{char}}" data-rep="角色">{{char}} → 角色</button>
          <button type="button" class="nnwb-pill" data-action="fill-macro-replace" data-mode="batch" data-find="{{user}}" data-rep="你">{{user}} → 你</button>
        </div>
        <input type="text" class="nnwb-input" id="nnwb-batch-find" placeholder="查找内容..." value="${escapeHtml(
          state.batchFind
        )}" />
        <input type="text" class="nnwb-input" id="nnwb-batch-replace" placeholder="替换为（留空表示删除）..." value="${escapeHtml(
          state.batchReplace
        )}" />
        <div class="nnwb-toolbar">
          <select class="nnwb-select" id="nnwb-batch-scope" style="width:auto;">
            <option value="all" ${state.batchScope === 'all' ? 'selected' : ''}>全部条目</option>
            <option value="on" ${state.batchScope === 'on' ? 'selected' : ''}>仅已开启</option>
            <option value="off" ${state.batchScope === 'off' ? 'selected' : ''}>仅已关闭</option>
            <option value="folder" ${state.batchScope === 'folder' ? 'selected' : ''}>📂 按本世界书文件夹筛选</option>
            ${
              hasBatchSel
                ? `<option value="selected" ${state.batchScope === 'selected' ? 'selected' : ''}>☑️ 仅批量已选（${state.batchReplaceTargetUids.size} 条）</option>`
                : ''
            }
          </select>
          <label style="display:inline-flex; align-items:center; gap:5px;">
            <input type="checkbox" id="nnwb-batch-case" ${state.batchCaseSensitive ? 'checked' : ''} /> 区分大小写
          </label>
          <label style="display:inline-flex; align-items:center; gap:4px;">
            <input type="checkbox" id="nnwb-batch-skip-macros" ${state.batchSkipMacros !== false ? 'checked' : ''} /> 🛡️ 跳过已有宏 &#123;&#123;...&#125;&#125;
          </label>
          <label style="display:inline-flex; align-items:center; gap:4px;">
            <input type="checkbox" id="nnwb-batch-whole-word" ${state.batchWholeWord !== false ? 'checked' : ''} /> 🔤 英文整词防误伤
          </label>
        </div>
        ${
          state.batchScope === 'folder'
            ? `<select class="nnwb-select" id="nnwb-batch-folder-filter">
                <option value="">-- 请选择文件夹 --</option>
                ${folders
                  .map(
                    (f) =>
                      `<option value="${escapeHtml(f.id)}" ${state.batchFolderFilter === f.id ? 'selected' : ''}>📁 ${escapeHtml(
                        f.name
                      )}（${(f.uids || []).length} 条）</option>`
                  )
                  .join('')}
              </select>`
            : ''
        }
        <div class="nnwb-toolbar">
          <button type="button" class="nnwb-btn" data-action="batch-preview">🔍 预览命中</button>
          <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="batch-run" ${
            !preview || selPreviewCount === 0 ? 'disabled' : ''
          }>确认批量替换（${selPreviewCount} 条）</button>
          ${
            canUndo
              ? `<button type="button" class="nnwb-btn" data-action="batch-replace-undo">↩️ 撤回上次批量替换</button>`
              : ''
          }
        </div>
      </div>
      ${
        preview
          ? `<div class="nnwb-card">
              <div class="nnwb-toolbar" style="justify-content:space-between;">
                <span>共命中 <b>${preview.entries.length}</b> 条（已勾 <b>${selPreviewCount}</b> 条），合计 <b>${preview.totalMatches}</b> 处</span>
                ${
                  preview.entries.length > 0
                    ? `<div style="display:flex; gap:6px;">
                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-preview-select-all">全选</button>
                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="batch-preview-select-none">取消全选</button>
                      </div>`
                    : ''
                }
              </div>
              ${
                preview.entries.length === 0
                  ? `<div class="nnwb-muted">无匹配内容</div>`
                  : `<div class="nnwb-section"><div class="nnwb-section-list">
                      ${preview.entries
                        .map((item) => {
                          const checked = state.batchPreviewSelectedUids.has(item.uid);
                          return `<div class="nnwb-row-wrap"><div class="nnwb-row" data-action="toggle-batch-preview-uid" data-uid="${
                            item.uid
                          }" style="cursor:pointer; ${checked ? 'background:var(--nn-accent-soft);' : ''}">
                            <div class="nnwb-row-main">
                              <span style="font-size:15px;">${checked ? '☑' : '☐'}</span>
                              <span class="nnwb-book-name">${escapeHtml(item.name)}</span>
                            </div>
                            <span class="nnwb-badge">${item.count} 处</span>
                          </div></div>`;
                        })
                        .join('')}
                    </div></div>`
              }
            </div>`
          : ''
      }
    `;
  }

  function renderCrossView() {
    const tab = state.crossTab;
    const pool = getActiveScanPool();
    const cfg = state.store.scanConfig;
    const modeName = cfg.mode === 'whitelist' ? '仅扫白名单' : cfg.mode === 'blacklist' ? '排除黑名单' : '全部世界书';

    const renderScopeSub = () => {
      const q = state.crossScopeSearch.trim().toLowerCase();
      const list = state.allNames.filter((n) => !q || n.toLowerCase().includes(q)).slice(0, 60);
      const activeList = cfg.mode === 'blacklist' ? cfg.blacklist : cfg.whitelist;
      const activeSet = new Set(activeList);

      return `
        <div class="nnwb-card">
          <strong>扫描名单模式（永久保存）</strong>
          <div class="nnwb-pills">
            <button type="button" class="nnwb-pill ${cfg.mode === 'whitelist' ? 'active' : ''}" data-action="cross-mode" data-val="whitelist">✅ 只扫白名单 (${cfg.whitelist.length})</button>
            <button type="button" class="nnwb-pill ${cfg.mode === 'blacklist' ? 'active' : ''}" data-action="cross-mode" data-val="blacklist">🚫 排除黑名单 (${cfg.blacklist.length})</button>
            <button type="button" class="nnwb-pill ${cfg.mode === 'all' ? 'active' : ''}" data-action="cross-mode" data-val="all">📚 全部 (${state.allNames.length})</button>
          </div>
          <div class="nnwb-muted">当前生效范围：<b>${modeName}</b>，共 <b>${pool.length}</b> 本世界书参与跨书对比与批量替换。</div>
          ${
            cfg.mode === 'all'
              ? ''
              : `<div class="nnwb-toolbar">
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-import-fav">＋ 导入常用收藏</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-import-persona">＋ 导入 {{user}} 人设书</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="cross-clear-list">清空当前名单</button>
                </div>
                <input type="text" class="nnwb-input" id="nnwb-cross-scope-search" placeholder="搜索世界书加入${
                  cfg.mode === 'whitelist' ? '白名单' : '黑名单'
                }..." value="${escapeHtml(state.crossScopeSearch)}" />
                <div class="nnwb-copy-targets" style="max-height:260px;">
                  ${list
                    .map((bName) => {
                      const isSel = activeSet.has(bName);
                      return `
                        <div class="nnwb-copy-target-item ${isSel ? 'selected' : ''}" data-action="cross-toggle-scope-book" data-book="${escapeHtml(
                        bName
                      )}">
                          <span>${isSel ? '☑' : '☐'}</span>
                          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                            bName
                          )}</span>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>
      `;
    };

    const renderCompareSub = () => {
      const selectable = pool.length > 0 ? pool : state.allNames;
      const q = state.crossCompareSearch.trim().toLowerCase();
      const targetCandidates = selectable
        .filter((b) => b !== state.crossRefBook && (!q || b.toLowerCase().includes(q)))
        .slice(0, 50);
      const res = state.crossCompareResult;

      return `
        <div class="nnwb-card">
          <div class="nnwb-muted">先选 1 本最全的「参考世界书」，再勾要对比的书（范围：<b>${modeName} ${pool.length} 本</b>）。</div>
          <select class="nnwb-select" id="nnwb-cross-ref-select">
            ${selectable
              .map(
                (b) =>
                  `<option value="${escapeHtml(b)}" ${b === state.crossRefBook ? 'selected' : ''}>📌 参考书：${escapeHtml(
                    b
                  )}</option>`
              )
              .join('')}
          </select>
          <div class="nnwb-toolbar" style="justify-content:space-between;">
            <span class="nnwb-muted">已勾 <b>${state.crossCompareTargets.size}</b> 本对比书</span>
            <div style="display:flex; gap:6px;">
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-cmp-all">全选范围</button>
              <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-cmp-none">清空</button>
            </div>
          </div>
          <input type="text" class="nnwb-input" id="nnwb-cross-cmp-search" placeholder="筛选对比世界书..." value="${escapeHtml(
            state.crossCompareSearch
          )}" />
          <div class="nnwb-copy-targets" style="max-height:150px;">
            ${
              targetCandidates.length === 0
                ? `<div class="nnwb-empty" style="padding:10px;">没有可选的对比世界书</div>`
                : targetCandidates
                    .map((b) => {
                      const isSel = state.crossCompareTargets.has(b);
                      return `
                        <div class="nnwb-copy-target-item ${isSel ? 'selected' : ''}" data-action="cross-toggle-cmp-book" data-book="${escapeHtml(
                        b
                      )}">
                          <span>${isSel ? '☑' : '☐'}</span>
                          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                            b
                          )}</span>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>
          <button type="button" class="nnwb-btn nnwb-btn-primary" style="width:100%;" data-action="cross-run-compare" ${
            state.crossCompareLoading ? 'disabled' : ''
          }>${state.crossCompareLoading ? escapeHtml(state.crossCompareProgress || '对比中...') : '🔍 开始对比体检'}</button>
        </div>
        ${
          res
            ? `
              <div class="nnwb-section">
                <div class="nnwb-section-head" style="cursor:default;">
                  <span>🟡 同名 / 相似但内容不同（${res.diffs.length}）</span>
                </div>
                <div class="nnwb-section-list">
                  ${
                    res.diffs.length === 0
                      ? `<div class="nnwb-empty" style="padding:12px;">没有发现内容不一致的条目，太整齐啦！</div>`
                      : res.diffs
                          .map((d) => {
                            const expanded = state.crossExpandedDiffKeys.has(d.key);
                            const isMerging = state.crossMergeKey === d.key;
                            return `
                              <div class="nnwb-row-wrap" style="padding:10px 12px;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                                  <div style="min-width:0; flex:1;">
                                    <div style="font-weight:600;">${escapeHtml(d.refEntry.name || `(UID ${d.refEntry.uid})`)}</div>
                                    <div class="nnwb-muted">对比书：${escapeHtml(d.targetBook)} · ${escapeHtml(d.reason)}</div>
                                  </div>
                                  <div style="display:flex; gap:5px;">
                                    <button type="button" class="nnwb-btn nnwb-btn-sm ${expanded ? 'nnwb-btn-primary' : ''}" data-action="cross-toggle-diff" data-key="${escapeHtml(
                                      d.key
                                    )}">${expanded ? '收起差异' : '🖍️ 看差异'}</button>
                                    <button type="button" class="nnwb-btn nnwb-btn-sm ${isMerging ? 'nnwb-btn-primary' : ''}" data-action="cross-open-merge" data-key="${escapeHtml(
                                      d.key
                                    )}">✏️ 对比修改</button>
                                  </div>
                                </div>
                                <div class="nnwb-toolbar" style="margin-top:8px;">
                                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="cross-sync-diff" data-dir="ref-to-target" data-key="${escapeHtml(
                                    d.key
                                  )}">参考 → 覆盖对比书</button>
                                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-sync-diff" data-dir="target-to-ref" data-key="${escapeHtml(
                                    d.key
                                  )}">对比书 → 覆回参考书</button>
                                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-sync-settings" data-ba="${escapeHtml(
                                    d.refBook
                                  )}" data-ua="${d.refEntry.uid}" data-bb="${escapeHtml(d.targetBook)}" data-ub="${
                              d.targetEntry.uid
                            }" title="把参考书的灯态/位置/深度/顺序/关键词同步到对比书">⚙️ 同步设置</button>
                                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-unify-state" data-ba="${escapeHtml(
                                    d.refBook
                                  )}" data-ua="${d.refEntry.uid}" data-bb="${escapeHtml(d.targetBook)}" data-ub="${
                              d.targetEntry.uid
                            }" data-mode="on">全开</button>
                                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-unify-state" data-ba="${escapeHtml(
                                    d.refBook
                                  )}" data-ua="${d.refEntry.uid}" data-bb="${escapeHtml(d.targetBook)}" data-ub="${
                              d.targetEntry.uid
                            }" data-mode="off">全关</button>
                                </div>
                                ${expanded || isMerging ? renderLineDiffHtml(d.refEntry.content, d.targetEntry.content) : ''}
                                ${
                                  isMerging
                                    ? `<div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--nn-border); display:flex; flex-direction:column; gap:6px;">
                                        <div class="nnwb-toolbar" style="justify-content:space-between;">
                                          <span class="nnwb-muted">边看上方红绿差异边修改：</span>
                                          <div style="display:flex; gap:5px; flex-wrap:wrap;">
                                            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-merge-load" data-src="ref" data-key="${escapeHtml(
                                              d.key
                                            )}">载入参考书</button>
                                            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-merge-load" data-src="target" data-key="${escapeHtml(
                                              d.key
                                            )}">载入对比书</button>
                                            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-merge-load" data-src="concat" data-key="${escapeHtml(
                                              d.key
                                            )}">拼接两版</button>
                                          </div>
                                        </div>
                                        <textarea class="nnwb-textarea" id="nnwb-cross-merge-ta" style="min-height:140px;">${escapeHtml(
                                          state.crossMergeDraft
                                        )}</textarea>
                                        <div class="nnwb-toolbar">
                                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-merge-save" data-target="ref" data-key="${escapeHtml(
                                            d.key
                                          )}">存到参考书</button>
                                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-merge-save" data-target="target" data-key="${escapeHtml(
                                            d.key
                                          )}">存到对比书</button>
                                          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="cross-merge-save" data-target="both" data-key="${escapeHtml(
                                            d.key
                                          )}">✨ 同时覆盖两本书</button>
                                        </div>
                                      </div>`
                                    : ''
                                }
                              </div>
                            `;
                          })
                          .join('')
                  }
                </div>
              </div>

              <div class="nnwb-section">
                <div class="nnwb-section-head" style="cursor:default;">
                  <span>🔴 对比书缺少的条目（${res.missingInTargets.length}）</span>
                  ${
                    res.missingInTargets.length > 0
                      ? `<button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="cross-copy-all-missing">一键全部补齐</button>`
                      : ''
                  }
                </div>
                <div class="nnwb-section-list">
                  ${
                    res.missingInTargets.length === 0
                      ? `<div class="nnwb-empty" style="padding:12px;">对比书没有缺少参考书里的条目</div>`
                      : res.missingInTargets
                          .map(
                            (m, idx) => `
                              <div class="nnwb-row-wrap">
                                <div class="nnwb-row">
                                  <div class="nnwb-row-main" style="flex-direction:column; align-items:flex-start; gap:2px;">
                                    <span class="nnwb-book-name" style="cursor:default;">${escapeHtml(
                                      m.entry.name || `(UID ${m.entry.uid})`
                                    )}</span>
                                    <span class="nnwb-muted">缺少于：${escapeHtml(m.targetBook)}</span>
                                  </div>
                                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="cross-copy-missing" data-type="missing" data-idx="${idx}">补齐过去</button>
                                </div>
                              </div>
                            `
                          )
                          .join('')
                  }
                </div>
              </div>

              <div class="nnwb-section">
                <div class="nnwb-section-head" style="cursor:default;">
                  <span>🟣 对比书多出来的条目（${res.extraInTargets.length}）</span>
                </div>
                <div class="nnwb-section-list">
                  ${
                    res.extraInTargets.length === 0
                      ? `<div class="nnwb-empty" style="padding:12px;">对比书没有多出来的条目</div>`
                      : res.extraInTargets
                          .map(
                            (m, idx) => `
                              <div class="nnwb-row-wrap">
                                <div class="nnwb-row">
                                  <div class="nnwb-row-main" style="flex-direction:column; align-items:flex-start; gap:2px;">
                                    <span class="nnwb-book-name" style="cursor:default;">${escapeHtml(
                                      m.entry.name || `(UID ${m.entry.uid})`
                                    )}</span>
                                    <span class="nnwb-muted">来自：${escapeHtml(m.targetBook)}</span>
                                  </div>
                                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-copy-missing" data-type="extra" data-idx="${idx}">复制到参考书</button>
                                </div>
                              </div>
                            `
                          )
                          .join('')
                  }
                </div>
              </div>

              <div class="nnwb-section">
                <div class="nnwb-section-head" data-action="cross-toggle-same">
                  <span>${state.crossCompareSameCollapsed ? '▸' : '▾'} 🟢 完全相同的条目（${res.sameItems.length}）</span>
                  <span class="nnwb-muted" style="font-weight:400;">${state.crossCompareSameCollapsed ? '展开' : '收起'}</span>
                </div>
                ${
                  state.crossCompareSameCollapsed
                    ? ''
                    : `<div class="nnwb-section-list">
                        ${
                          res.sameItems.length === 0
                            ? `<div class="nnwb-empty" style="padding:12px;">暂无完全相同的条目</div>`
                            : res.sameItems
                                .map(
                                  (s) => `
                                    <div class="nnwb-row-wrap">
                                      <div class="nnwb-row">
                                        <div class="nnwb-row-main" style="flex-direction:column; align-items:flex-start; gap:2px;">
                                          <span class="nnwb-book-name" style="cursor:default;">${escapeHtml(
                                            s.refEntry.name || `(UID ${s.refEntry.uid})`
                                          )}</span>
                                          <span class="nnwb-muted">已同步：${escapeHtml(s.targetBook)}</span>
                                        </div>
                                        <div class="nnwb-row-actions" style="width:auto;">
                                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-unify-state" data-ba="${escapeHtml(
                                            s.refBook
                                          )}" data-ua="${s.refEntry.uid}" data-bb="${escapeHtml(s.targetBook)}" data-ub="${
                                    s.targetEntry.uid
                                  }" data-mode="on">全开</button>
                                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-unify-state" data-ba="${escapeHtml(
                                            s.refBook
                                          )}" data-ua="${s.refEntry.uid}" data-bb="${escapeHtml(s.targetBook)}" data-ub="${
                                    s.targetEntry.uid
                                  }" data-mode="off">全关</button>
                                          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-sync-settings" data-ba="${escapeHtml(
                                            s.refBook
                                          )}" data-ua="${s.refEntry.uid}" data-bb="${escapeHtml(s.targetBook)}" data-ub="${
                                    s.targetEntry.uid
                                  }">⚙️ 同步设置</button>
                                        </div>
                                      </div>
                                    </div>
                                  `
                                )
                                .join('')
                        }
                      </div>`
                }
              </div>
            `
            : ''
        }
      `;
    };

    const renderCrossBatchSub = () => {
      const pv = state.crossBatchPreview;
      return `
        <div class="nnwb-card">
          <div class="nnwb-muted">扫描范围：<b>${modeName}（${pool.length} 本）</b>，可先在「扫描名单」微调范围。</div>
          <input type="text" class="nnwb-input" id="nnwb-cross-batch-find" placeholder="跨书查找内容..." value="${escapeHtml(
            state.crossBatchFind
          )}" />
          <input type="text" class="nnwb-input" id="nnwb-cross-batch-replace" placeholder="替换为（留空表示删除）..." value="${escapeHtml(
            state.crossBatchReplace
          )}" />
          <div class="nnwb-toolbar">
            <select class="nnwb-select" id="nnwb-cross-batch-scope" style="width:auto;">
              <option value="all" ${state.crossBatchScope === 'all' ? 'selected' : ''}>全部条目</option>
              <option value="on" ${state.crossBatchScope === 'on' ? 'selected' : ''}>仅已开启</option>
              <option value="off" ${state.crossBatchScope === 'off' ? 'selected' : ''}>仅已关闭</option>
            </select>
            <label style="display:inline-flex; align-items:center; gap:5px;">
              <input type="checkbox" id="nnwb-cross-batch-case" ${state.crossBatchCase ? 'checked' : ''} /> 区分大小写
            </label>
            <label style="display:inline-flex; align-items:center; gap:4px;">
              <input type="checkbox" id="nnwb-cross-batch-skip-macros" ${state.crossBatchSkipMacros !== false ? 'checked' : ''} /> 🛡️ 跳过已有宏 &#123;&#123;...&#125;&#125;
            </label>
            <label style="display:inline-flex; align-items:center; gap:4px;">
              <input type="checkbox" id="nnwb-cross-batch-whole-word" ${state.crossBatchWholeWord !== false ? 'checked' : ''} /> 🔤 英文整词防误伤
            </label>
          </div>
          <div class="nnwb-toolbar">
            <button type="button" class="nnwb-btn" data-action="cross-batch-preview" ${
              state.crossBatchLoading ? 'disabled' : ''
            }>${state.crossBatchLoading ? escapeHtml(state.crossBatchProgress || '处理中...') : '🔍 扫描命中预览'}</button>
            <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="cross-batch-run" ${
              state.crossBatchLoading || !pv || state.crossBatchSelectedBooks.size === 0 ? 'disabled' : ''
            }>确认替换选中的 ${state.crossBatchSelectedBooks.size} 本</button>
          </div>
        </div>
        ${
          pv
            ? `<div class="nnwb-card">
                <div>已扫描 <b>${pv.scannedCount}</b> 本，命中 <b>${pv.books.length}</b> 本共 <b>${pv.totalMatches}</b> 处（取消勾选可跳过不想改的书）：</div>
                ${
                  pv.books.length === 0
                    ? `<div class="nnwb-empty" style="padding:12px;">没有命中任何内容</div>`
                    : `<div class="nnwb-section"><div class="nnwb-section-list">
                        ${pv.books
                          .map((b) => {
                            const isSel = state.crossBatchSelectedBooks.has(b.book);
                            const isExp = state.crossBatchExpandedBooks.has(b.book);
                            const et = state.crossBatchEditTarget;
                            return `
                              <div class="nnwb-row-wrap">
                                <div class="nnwb-row" style="${isSel ? 'background: var(--nn-accent-soft);' : ''}">
                                  <div class="nnwb-row-main" data-action="cross-batch-toggle-book" data-book="${escapeHtml(
                                    b.book
                                  )}" style="cursor:pointer;">
                                    <span>${isSel ? '☑' : '☐'}</span>
                                    <span class="nnwb-book-name">${escapeHtml(b.book)}</span>
                                    <span class="nnwb-badge">${b.entries.length}条 / ${b.totalHits}处</span>
                                  </div>
                                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-batch-expand-book" data-book="${escapeHtml(
                                    b.book
                                  )}">${isExp ? '收起' : '单条微调'}</button>
                                </div>
                                ${
                                  isExp
                                    ? `<div class="nnwb-entry-settings">
                                        ${b.entries
                                          .map((ent) => {
                                            const editingThis = et && et.book === b.book && et.uid === ent.uid;
                                            return `
                                              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                                                <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                                                  ent.name
                                                )} <span class="nnwb-muted">(${ent.count}处)</span></span>
                                                <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-batch-edit-entry" data-book="${escapeHtml(
                                                  b.book
                                                )}" data-uid="${ent.uid}">${editingThis ? '收起编辑' : '✏️ 修改'}</button>
                                              </div>
                                              ${
                                                editingThis
                                                  ? `<div style="display:flex; flex-direction:column; gap:6px; margin-top:4px;">
                                                      <textarea class="nnwb-textarea" id="nnwb-cross-batch-edit-ta" style="min-height:130px;">${escapeHtml(
                                                        et.content
                                                      )}</textarea>
                                                      <div class="nnwb-toolbar" style="justify-content:flex-end;">
                                                        <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="cross-batch-edit-cancel">取消</button>
                                                        <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="cross-batch-edit-save">💾 保存此条</button>
                                                      </div>
                                                    </div>`
                                                  : ''
                                              }
                                            `;
                                          })
                                          .join('')}
                                      </div>`
                                    : ''
                                }
                              </div>
                            `;
                          })
                          .join('')}
                      </div></div>`
                }
              </div>`
            : ''
        }
      `;
    };

    const renderCrossFindSub = () => {
      const fr = state.crossFindResults;
      return `
        <div class="nnwb-card">
          <div class="nnwb-muted">在当前范围（<b>${modeName} ${pool.length} 本</b>）里搜标题或正文关键词，忘了设定藏在哪本书也能一秒揪出来：</div>
          <div class="nnwb-toolbar">
            <input type="text" class="nnwb-input" id="nnwb-cross-find-input" placeholder="输入关键词（如人名、外貌、设定词）..." value="${escapeHtml(
              state.crossFindQuery
            )}" style="flex:1;" />
            <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="cross-run-find" ${
              state.crossFindLoading ? 'disabled' : ''
            }>${state.crossFindLoading ? '搜索中...' : '🔎 搜索'}</button>
          </div>
          ${state.crossFindLoading ? `<div class="nnwb-muted">${escapeHtml(state.crossFindProgress)}</div>` : ''}
        </div>
        ${
          fr
            ? `<div class="nnwb-section">
                <div class="nnwb-section-head" style="cursor:default;"><span>🔎 找到 ${fr.items.length} 条（已扫 ${fr.scannedCount} 本）</span></div>
                <div class="nnwb-section-list">
                  ${
                    fr.items.length === 0
                      ? `<div class="nnwb-empty" style="padding:12px;">没有搜到匹配的条目</div>`
                      : fr.items
                          .slice(0, 80)
                          .map(
                            (it) => `
                              <div class="nnwb-row-wrap" style="padding:9px 12px;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                                  <div style="min-width:0; flex:1;">
                                    <div style="font-weight:600;">${escapeHtml(it.name)}</div>
                                    <div class="nnwb-muted">📚 ${escapeHtml(it.book)}</div>
                                  </div>
                                  <div style="display:flex; gap:5px; align-items:center;">
                                    <div class="nnwb-switch ${it.enabled ? 'on' : ''}" data-action="cross-find-toggle" data-book="${escapeHtml(
                                      it.book
                                    )}" data-uid="${it.uid}" title="直接开关此条目"></div>
                                    <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="cross-find-jump" data-book="${escapeHtml(
                                      it.book
                                    )}" data-uid="${it.uid}">去编辑</button>
                                  </div>
                                </div>
                                ${
                                  it.snippet
                                    ? `<div class="nnwb-muted" style="margin-top:4px; word-break:break-word;">${escapeHtml(it.snippet)}</div>`
                                    : ''
                                }
                              </div>
                            `
                          )
                          .join('')
                  }
                </div>
              </div>`
            : ''
        }
      `;
    };

    return `
      <div class="nnwb-pills">
        <button type="button" class="nnwb-pill ${tab === 'compare' ? 'active' : ''}" data-action="cross-tab" data-val="compare">🔄 参考书对比</button>
        <button type="button" class="nnwb-pill ${tab === 'find' ? 'active' : ''}" data-action="cross-tab" data-val="find">🔎 跨书找条目</button>
        <button type="button" class="nnwb-pill ${tab === 'batch' ? 'active' : ''}" data-action="cross-tab" data-val="batch">✏️ 跨书批量替换</button>
        <button type="button" class="nnwb-pill ${tab === 'scope' ? 'active' : ''}" data-action="cross-tab" data-val="scope">📋 扫描名单 (${pool.length})</button>
      </div>
      ${
        tab === 'compare'
          ? renderCompareSub()
          : tab === 'find'
          ? renderCrossFindSub()
          : tab === 'batch'
          ? renderCrossBatchSub()
          : renderScopeSub()
      }
    `;
  }

  function renderSettingsView() {
    const b = state.store.buttons;
    return `
      <div class="nnwb-card">
        <strong>护眼主题模式</strong>
        <div class="nnwb-pills">
          ${[
            ['glass-dark', '🫧 夜间液态玻璃'],
            ['glass-ice', '🧊 冰川淡蓝玻璃'],
            ['glass-ios26', '🍏 仿 iOS 26 玻璃'],
            ['dark', '🌙 纯色护眼夜间'],
            ['light', '☀️ 柔和纸书日间'],
          ]
            .map(
              ([val, label]) =>
                `<button type="button" class="nnwb-pill ${
                  state.store.theme === val ? 'active' : ''
                }" data-action="set-theme" data-val="${val}">${label}</button>`
            )
            .join('')}
        </div>
        ${
          GLASS_THEMES.includes(state.store.theme)
            ? `<div style="border-top:1px solid var(--nn-border); padding-top:10px; display:flex; flex-direction:column; gap:8px;">
                <div>
                  <div class="nnwb-muted">液态玻璃不透明度：<b id="nnwb-glass-op-val">${state.store.glassOpacity ?? 38}%</b>（越低越通透）</div>
                  <input type="range" class="nnwb-range" id="nnwb-glass-opacity" min="15" max="85" step="1" value="${
                    state.store.glassOpacity ?? 38
                  }" />
                </div>
                <div>
                  <div class="nnwb-muted">毛玻璃模糊度：<b id="nnwb-glass-blur-val">${state.store.glassBlur ?? 20}px</b></div>
                  <input type="range" class="nnwb-range" id="nnwb-glass-blur" min="4" max="36" step="1" value="${
                    state.store.glassBlur ?? 20
                  }" />
                </div>
              </div>`
            : ''
        }
      </div>

      <div class="nnwb-card">
        <div class="nnwb-toolbar" style="justify-content:space-between;">
          <strong>🔗 宁宁全家桶共享中枢</strong>
          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="suite-pull-appearance">🔄 立即同步外观</button>
        </div>
        <div class="nnwb-muted">与「宁宁人设工坊」「预设缝合助手」「副本工坊」实时互通，配一次全套生效。</div>
        <div class="nnwb-row" style="padding:4px 0;">
          <div>
            <div>🎨 全家桶同步外观与皮肤</div>
            <div class="nnwb-muted">联动同步主题、毛玻璃透明/模糊度、字号与自定义 CSS 皮肤槽位</div>
          </div>
          <div class="nnwb-switch ${state.store.syncSharedAppearance ? 'on' : ''}" data-action="toggle-suite-appearance"></div>
        </div>
        <div class="nnwb-row" style="padding:4px 0;">
          <div>
            <div>🫧 悬浮球防重叠自动错开</div>
            <div class="nnwb-muted">多款宁宁插件同时开悬浮球时，自动错开同侧高度避免重叠</div>
          </div>
          <div class="nnwb-switch ${state.store.syncFabAutoStagger ? 'on' : ''}" data-action="toggle-suite-fab-stagger"></div>
        </div>
      </div>

      ${(() => {
        const ufo = readUfoConfig();
        return `
      <div class="nnwb-card">
        <strong>🛸 外星飞船总控舱（6 件套统一悬浮球）</strong>
        <div class="nnwb-muted">全家桶 6 款插件共用一颗飞船悬浮球，随时切插件/换日夜间/调毛玻璃；支持 7px 极细贴边条零遮挡看正文。</div>
        <div class="nnwb-row" style="padding:4px 0;">
          <span>🛸 启用「外星飞船」全家桶总悬浮球</span>
          <div class="nnwb-switch ${ufo.enabled ? 'on' : ''}" data-action="toggle-ufo-enabled"></div>
        </div>
        <div class="nnwb-row" style="padding:4px 0;">
          <span>显示顶栏 🛸 外星传送按钮</span>
          <div class="nnwb-switch ${ufo.showHeaderUfoBtn ? 'on' : ''}" data-action="toggle-ufo-header-btn"></div>
        </div>
        ${
          ufo.enabled
            ? `<div style="border-top:1px solid var(--nn-border); padding-top:8px; display:flex; flex-direction:column; gap:8px;">
                <div class="nnwb-row" style="padding:2px 0;">
                  <span>开启飞船时自动隐藏本插件独立悬浮球</span>
                  <div class="nnwb-switch ${ufo.hideSingleFabs ? 'on' : ''}" data-action="toggle-ufo-hide-single"></div>
                </div>
                <div>
                  <div class="nnwb-muted" style="margin-bottom:5px;">悬浮球形态（2.5 秒闲置自动贴边）：</div>
                  <div class="nnwb-pills">
                    <button type="button" class="nnwb-pill ${ufo.fabStyle === 'strip' ? 'active' : ''}" data-action="set-ufo-fab-style" data-val="strip">▍ 极细边条（7px 零遮挡 + 隐形大热区）</button>
                    <button type="button" class="nnwb-pill ${ufo.fabStyle !== 'strip' ? 'active' : ''}" data-action="set-ufo-fab-style" data-val="ufo">🛸 半透明飞船（经典悬浮球）</button>
                  </div>
                </div>
                <div>
                  <div class="nnwb-muted" style="margin-bottom:5px;">单击飞船行为：</div>
                  <div class="nnwb-pills">
                    <button type="button" class="nnwb-pill ${ufo.clickMode === 'menu' ? 'active' : ''}" data-action="set-ufo-click-mode" data-val="menu">🛸 展开总控菜单（6 插件 + 主题/毛玻璃）</button>
                    <button type="button" class="nnwb-pill ${ufo.clickMode === 'mini' ? 'active' : ''}" data-action="set-ufo-click-mode" data-val="mini">🧩 极简 6 格快开（长按 0.45s 开完整舱）</button>
                    <button type="button" class="nnwb-pill ${ufo.clickMode === 'quick' ? 'active' : ''}" data-action="set-ufo-click-mode" data-val="quick">⚡ 单击直接打开固定插件（长按 0.45s 开菜单）</button>
                  </div>
                </div>
                ${
                  ufo.clickMode === 'quick'
                    ? `<div>
                        <div class="nnwb-muted" style="margin-bottom:5px;">单击固定打开目标：</div>
                        <div class="nnwb-pills">
                          <button type="button" class="nnwb-pill ${ufo.quickTarget === 'nnwb' ? 'active' : ''}" data-action="set-ufo-quick-target" data-val="nnwb">📚 世界书</button>
                          <button type="button" class="nnwb-pill ${ufo.quickTarget === 'nnpr' ? 'active' : ''}" data-action="set-ufo-quick-target" data-val="nnpr">🧩 预设</button>
                          <button type="button" class="nnwb-pill ${ufo.quickTarget === 'nnps' ? 'active' : ''}" data-action="set-ufo-quick-target" data-val="nnps">✨ 人设工坊</button>
                          <button type="button" class="nnwb-pill ${ufo.quickTarget === 'nnch' ? 'active' : ''}" data-action="set-ufo-quick-target" data-val="nnch">💬 聊天管家</button>
                          <button type="button" class="nnwb-pill ${ufo.quickTarget === 'nnus' ? 'active' : ''}" data-action="set-ufo-quick-target" data-val="nnus">🪪 自设管家</button>
                          <button type="button" class="nnwb-pill ${ufo.quickTarget === 'nnbx' ? 'active' : ''}" data-action="set-ufo-quick-target" data-val="nnbx">💭 摸鱼小窗</button>
                        </div>
                      </div>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>`;
      })()}

      <div class="nnwb-card">
        <strong>入口按钮位置</strong>
        <div class="nnwb-row" style="padding:4px 0;">
          <span>🪄 魔法棒菜单（默认）</span>
          <div class="nnwb-switch ${b.wand ? 'on' : ''}" data-action="toggle-btn-pos" data-key="wand"></div>
        </div>
        <div class="nnwb-row" style="padding:4px 0;">
          <span>🧩 拓展页面折叠栏</span>
          <div class="nnwb-switch ${b.extension ? 'on' : ''}" data-action="toggle-btn-pos" data-key="extension"></div>
        </div>
        <div class="nnwb-row" style="padding:4px 0;">
          <span>🫧 屏幕悬浮按钮</span>
          <div class="nnwb-switch ${b.floating ? 'on' : ''}" data-action="toggle-btn-pos" data-key="floating"></div>
        </div>
        ${
          b.floating
            ? `<div style="border-top:1px solid var(--nn-border); padding-top:10px;">
                <div class="nnwb-muted" style="margin-bottom:6px;">悬浮球可直接拖动并自动贴边吸附，也可用下方按钮微调：</div>
                <div class="nnwb-toolbar" style="margin-bottom:6px;">
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="float-corner" data-corner="tl">左上</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="float-corner" data-corner="tr">右上</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="float-corner" data-corner="bl">左下</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="float-corner" data-corner="br">右下</button>
                </div>
                <div class="nnwb-toolbar" style="margin-bottom:10px;">
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="float-nudge" data-dir="up">↑ 上</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="float-nudge" data-dir="down">↓ 下</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="float-nudge" data-dir="left">← 左</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="float-nudge" data-dir="right">→ 右</button>
                </div>
                <div class="nnwb-muted" style="margin-bottom:6px;">悬浮球图标（点击速选或自定义 Emoji）：</div>
                <div class="nnwb-toolbar" style="margin-bottom:8px;">
                  ${['📖', '🌙', '🫧', '🦋', '🌸', '✨']
                    .map(
                      (ic) =>
                        `<button type="button" class="nnwb-btn nnwb-btn-sm ${
                          (state.store.floatingIcon || '📖') === ic ? 'nnwb-btn-primary' : ''
                        }" data-action="float-icon" data-icon="${ic}">${ic}</button>`
                    )
                    .join('')}
                  <input type="text" class="nnwb-input" id="nnwb-float-icon-input" value="${escapeHtml(
                    state.store.floatingIcon || '📖'
                  )}" placeholder="自定义" style="width:68px; padding:4px 8px; font-size:12px;" />
                </div>
                <div style="display:flex; flex-direction:column; gap:6px;">
                  <div>
                    <div class="nnwb-muted">悬浮球大小：<b id="nnwb-float-size-val">${state.store.floatingSize ?? 44}px</b></div>
                    <input type="range" class="nnwb-range" id="nnwb-float-size" min="28" max="64" step="1" value="${
                      state.store.floatingSize ?? 44
                    }" />
                  </div>
                  <div>
                    <div class="nnwb-muted">贴边闲置透明度：<b id="nnwb-float-idle-val">${state.store.floatingIdleOpacity ?? 30}%</b></div>
                    <input type="range" class="nnwb-range" id="nnwb-float-idle-op" min="10" max="85" step="1" value="${
                      state.store.floatingIdleOpacity ?? 30
                    }" />
                  </div>
                  <div>
                    <div class="nnwb-muted">贴边藏匿深度：<b id="nnwb-float-tuck-val">${state.store.floatingTuckDepth ?? 55}%</b>（越高缩进屏幕边缘越多）</div>
                    <input type="range" class="nnwb-range" id="nnwb-float-tuck" min="0" max="80" step="5" value="${
                      state.store.floatingTuckDepth ?? 55
                    }" />
                  </div>
                </div>
              </div>`
            : ''
        }
      </div>

      <div class="nnwb-card">
        <strong>🧭 界面与交互偏好</strong>
        <div class="nnwb-muted">打开面板时默认呈现：</div>
        <div class="nnwb-pills">
          ${[
            ['all', '📚 完整首页（全部世界书）'],
            ['current', '⭐ 仅当前角色与 {{user}} 绑定'],
            ['user_entries', '👤 直达当前 {{user}} 人设书条目'],
            ['char_entries', '🎭 直达当前角色主书条目'],
          ]
            .map(
              ([val, label]) =>
                `<button type="button" class="nnwb-pill ${
                  (state.store.homeDefaultMode || 'all') === val ? 'active' : ''
                }" data-action="set-home-default-mode" data-val="${val}">${label}</button>`
            )
            .join('')}
        </div>
        <div class="nnwb-muted" style="margin-top:4px;">点击条目标题时的预览方式：</div>
        <div class="nnwb-pills">
          ${[
            ['modal', '🪟 完整小弹窗（视野更大）'],
            ['inline', '📝 列表原地展开'],
          ]
            .map(
              ([val, label]) =>
                `<button type="button" class="nnwb-pill ${
                  (state.store.entryPreviewMode || 'modal') === val ? 'active' : ''
                }" data-action="set-entry-preview-mode" data-val="${val}">${label}</button>`
            )
            .join('')}
        </div>
        <div class="nnwb-row" style="padding:6px 0 0; border-top:1px solid var(--nn-border); margin-top:4px;">
          <div>
            <div>🔄 记住上次停留的页面与状态</div>
            <div class="nnwb-muted">关闭面板再点开时，自动回到刚刚停着的世界书、标签页与位置</div>
          </div>
          <div class="nnwb-switch ${state.store.rememberLastView ? 'on' : ''}" data-action="toggle-remember-last-view"></div>
        </div>
      </div>

      <div class="nnwb-card">
        <strong>🙈 预设名称隐私遮罩</strong>
        <div class="nnwb-muted">在外面打开怕社死时开启～开启后全部预设名自动遮罩，点预设名旁的小眼睛可临时偷看，关闭面板后自动重新遮罩；正常模式下点小眼睛也可单独给某条预设打码。</div>
        <div class="nnwb-pills">
          ${[
            ['none', '👁️ 正常显示'],
            ['blur', '🫧 马赛克模糊'],
            ['first', '🔤 只显首字'],
            ['hidden', '🔒 完全隐藏'],
          ]
            .map(
              ([val, label]) =>
                `<button type="button" class="nnwb-pill ${
                  (state.store.presetMaskMode || 'none') === val ? 'active' : ''
                }" data-action="set-preset-mask" data-val="${val}">${label}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="nnwb-card">
        <strong>✍️ 字体美化与字号</strong>
        <div class="nnwb-pills">
          ${[
            ['default', '系统默认'],
            ['serif', '📖 优雅衬线'],
            ['round', '🫧 柔和圆体'],
            ['mono', '⌨️ 等宽对齐'],
            ['local', '📁 全家桶公共字体库'],
            ['custom', '🌐 URL 导入字体'],
          ]
            .map(
              ([val, label]) =>
                `<button type="button" class="nnwb-pill ${
                  (state.store.fontPreset || 'default') === val ? 'active' : ''
                }" data-action="set-font-preset" data-val="${val}">${label}</button>`
            )
            .join('')}
        </div>
        ${
          state.store.fontPreset === 'local'
            ? `<div style="display:flex; flex-direction:column; gap:8px; margin-top:4px;">
                <div class="nnwb-toolbar">
                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="pick-font-dir">📂 导入字体文件夹</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="pick-font-files">📁 批量选字体</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="refresh-shared-fonts">🔄 刷新</button>
                  ${
                    state.sharedFonts.length > 0
                      ? `<button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" data-action="clear-shared-fonts">🗑️ 清空</button>`
                      : ''
                  }
                  <input type="file" id="nnwb-local-font-dir" webkitdirectory directory multiple style="display:none;" />
                  <input type="file" id="nnwb-local-font-file" accept=".ttf,.otf,.woff2,.woff,.ttc,font/ttf,font/otf,font/woff2,font/woff" multiple style="display:none;" />
                </div>
                <label class="nnwb-muted" style="display:inline-flex; align-items:flex-start; gap:6px; cursor:pointer; line-height:1.4;">
                  <input type="checkbox" id="nnwb-chk-sync-shared-font" ${state.store.syncSharedFont ? 'checked' : ''} style="margin-top:2px;" />
                  <span>🔗 全家桶同步此字体（关闭时各插件独立选字体互不干扰；开启后才会跟随其他开启同步的插件一起切字体，公共字体库始终共用）</span>
                </label>
                ${
                  state.sharedFonts.length > 0
                    ? `<div style="display:flex; flex-wrap:wrap; gap:6px;">
                        ${state.sharedFonts
                          .map((f) => {
                            const isActive = state.store.localFontId === f.id;
                            const sizeTxt =
                              f.size >= 1048576
                                ? `${(f.size / 1048576).toFixed(1)}M`
                                : `${Math.max(1, Math.round(f.size / 1024))}K`;
                            return `
                              <div style="display:inline-flex; align-items:center; gap:3px; padding:2px 4px; border:1px solid ${
                                isActive ? 'var(--nn-accent)' : 'var(--nn-border)'
                              }; border-radius:8px; background:${isActive ? 'var(--nn-accent-soft)' : 'var(--nn-input-bg)'};">
                                <button type="button" class="nnwb-btn nnwb-btn-sm" style="border:none; background:transparent; font-weight:${
                                  isActive ? '700' : '400'
                                };" data-action="select-shared-font" data-id="${escapeHtml(f.id)}">${
                                  isActive ? '✓ ' : ''
                                }${escapeHtml(f.displayName)} <span class="nnwb-muted">(${sizeTxt})</span></button>
                                <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" style="padding:2px 6px;" data-action="del-shared-font" data-id="${escapeHtml(
                                  f.id
                                )}" title="从公共库删除">✕</button>
                              </div>
                            `;
                          })
                          .join('')}
                      </div>`
                    : `<div class="nnwb-muted">公共字体库暂为空：点击上方「导入字体文件夹」或「批量选字体」入库，支持 .ttf / .otf / .woff2 / .woff 自动去重，宁宁全家桶插件通用。</div>`
                }
              </div>`
            : ''
        }
        ${
          state.store.fontPreset === 'custom'
            ? `<div style="display:flex; flex-direction:column; gap:6px; margin-top:4px;">
                <input type="text" class="nnwb-input" id="nnwb-custom-font-url" placeholder="粘贴字体 CSS 链接或 .woff2 / .ttf 直链..." value="${escapeHtml(
                  state.store.customFontUrl || ''
                )}" />
                <div style="display:flex; gap:6px;">
                  <input type="text" class="nnwb-input" id="nnwb-custom-font-name" placeholder="字体名（如 LXGW WenKai，直链可留空）" value="${escapeHtml(
                    state.store.customFontName || ''
                  )}" style="flex:1;" />
                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="apply-custom-font">应用字体</button>
                </div>
              </div>`
            : ''
        }
        <div style="margin-top:6px;">
          <div class="nnwb-muted">界面与正文字号：<b id="nnwb-font-size-val">${state.store.fontSize ?? 13}px</b></div>
          <input type="range" class="nnwb-range" id="nnwb-font-size" min="12" max="18" step="1" value="${
            state.store.fontSize ?? 13
          }" />
        </div>
      </div>

      <div class="nnwb-card">
        <strong>🎨 自定义 CSS 主题美化</strong>
        <div class="nnwb-muted">可一键导出规范 .md 发给任意 AI 帮你设计整套主题（含主面板、条目小弹窗与悬浮球），再把 CSS 粘回下方即可生效。</div>
        <div class="nnwb-toolbar">
          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="copy-ai-theme-md">📋 复制 AI 美化需求.md</button>
          <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="export-ai-theme-md">⬇ 导出 AI 美化需求.md</button>
        </div>
        <textarea class="nnwb-textarea" id="nnwb-custom-css-ta" style="min-height:105px; font-family:ui-monospace, monospace; font-size:12px;" placeholder="#nnwb-root { --nn-accent: #ff85a2; } ...">${escapeHtml(
          state.store.customCss || ''
        )}</textarea>
        <div class="nnwb-toolbar" style="justify-content:space-between;">
          <div style="display:flex; gap:6px; flex:1; min-width:160px;">
            <input type="text" class="nnwb-input" id="nnwb-css-skin-name" placeholder="给这套皮肤起个名（如：樱花粉）" value="${escapeHtml(
              state.customCssSkinName || ''
            )}" style="flex:1; padding:4px 8px; font-size:12px;" />
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="save-css-skin">💾 存为皮肤</button>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="reset-custom-css">恢复默认</button>
            <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="apply-custom-css">✨ 应用 CSS</button>
          </div>
        </div>
        ${
          (state.store.customCssSkins || []).length > 0
            ? `<div style="border-top:1px solid var(--nn-border); padding-top:8px; display:flex; flex-direction:column; gap:6px;">
                <div class="nnwb-muted">已保存的自定义皮肤槽位（点一下秒切）：</div>
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                  ${state.store.customCssSkins
                    .map(
                      (sk) => `
                        <div style="display:inline-flex; align-items:center; gap:3px; padding:2px 4px; border:1px solid var(--nn-border); border-radius:8px; background:var(--nn-input-bg);">
                          <button type="button" class="nnwb-btn nnwb-btn-sm" style="border:none; background:transparent;" data-action="apply-css-skin" data-id="${escapeHtml(
                            sk.id
                          )}">🎨 ${escapeHtml(sk.name)}</button>
                          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-danger" style="padding:2px 6px;" data-action="del-css-skin" data-id="${escapeHtml(
                            sk.id
                          )}">✕</button>
                        </div>
                      `
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>

      <div class="nnwb-card">
        <strong>预设与设置备份</strong>
        <div style="padding:7px 10px; border-radius:8px; background:var(--nn-red-soft); border:1px solid var(--nn-red); color:var(--nn-red); font-size:12px; line-height:1.45;">
          ⚠️ <b>隐私防泄露提醒</b>：备份文件含你的个人世界书分组、真实预设名与聊天绑定记录，仅限本人自用留存，切勿随意发给他人或上传公开群！
        </div>
        <div class="nnwb-muted">手机端独立浏览器若拦截文件下载，直接用「复制备份文本」存进备忘录最稳妥。</div>
        <div class="nnwb-toolbar">
          <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="export-backup">导出本插件 JSON</button>
          <button type="button" class="nnwb-btn" data-action="import-backup">导入 JSON 文件</button>
          <button type="button" class="nnwb-btn" data-action="copy-backup-text">📋 复制备份文本</button>
          <button type="button" class="nnwb-btn" data-action="toggle-paste-import">📥 粘贴文本导入</button>
          <input type="file" id="nnwb-import-file" accept=".json" style="display:none;" />
        </div>
        <div style="border-top:1px dashed var(--nn-border); padding-top:8px; display:flex; flex-direction:column; gap:6px;">
          <div class="nnwb-muted"><b>📦 全家桶一键合体安全大备份</b>（一次打包世界书 + 预设 + 人设 + 飞船 + 场景卡，100% 强制剥离 API Key）：</div>
          <div class="nnwb-toolbar">
            <button type="button" class="nnwb-btn nnwb-btn-primary" data-action="suite-bundle-export">📦 全家桶合体备份</button>
            <button type="button" class="nnwb-btn" data-action="suite-bundle-import">📥 全家桶合体导入</button>
          </div>
        </div>
        ${
          state.showPasteImport
            ? `<div style="display:flex; flex-direction:column; gap:8px; margin-top:6px;">
                <textarea class="nnwb-textarea" id="nnwb-paste-import-ta" style="min-height:110px;" placeholder="把之前复制的备份 JSON 粘贴到这里...">${escapeHtml(
                  state.pasteImportText
                )}</textarea>
                <div class="nnwb-toolbar" style="justify-content:flex-end;">
                  <button type="button" class="nnwb-btn nnwb-btn-sm" data-action="toggle-paste-import">取消</button>
                  <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="confirm-paste-import">确认导入</button>
                </div>
              </div>`
            : ''
        }
      </div>

      <div class="nnwb-card">
        <div class="nnwb-toolbar" style="justify-content:space-between;">
          <div>
            <strong>📋 版本与更新日志</strong>
            <div class="nnwb-muted">当前版本 v${VERSION}（点首页顶部版本号也能随时打开）</div>
          </div>
          <button type="button" class="nnwb-btn nnwb-btn-sm nnwb-btn-primary" data-action="open-changelog">查看更新日志</button>
        </div>
      </div>
    `;
  }

  function bindRootDelegatedEvents(root) {
    root.addEventListener('mousedown', (e) => {
      if (e.target.closest('.nnwb-char-btn, .nnwb-snippet-pill')) {
        e.preventDefault();
      }
    });
    root.addEventListener('click', (e) => {
      if (Date.now() < state.suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.target.id === 'nnwb-backdrop') {
        closeModal(true);
        return;
      }
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      if (action === 'close-modal') closeModal();
      else if (action === 'cycle-theme') cycleTheme();
      else if (action === 'go-settings') {
        state.view = 'settings';
        renderModalContent(false);
        if (!state.sharedFontsLoaded) {
          refreshSharedFontList().then(() => {
            if (state.view === 'settings') renderModalContent(true);
          });
        }
      } else if (action === 'go-cross') {
        state.view = 'cross';
        initCrossViewDefaults();
        renderModalContent(false);
      } else if (action === 'toggle-fullscreen') {
        state.isFullscreen = !state.isFullscreen;
        renderModalContent(true);
      } else if (action === 'toggle-suite-jumper') {
        state.showSuiteJumper = !state.showSuiteJumper;
        renderModalContent(true);
      } else if (action === 'close-suite-jumper') {
        state.showSuiteJumper = false;
        renderModalContent(true);
      } else if (action === 'close-suite-jumper-backdrop') {
        if (e.target === target) {
          state.showSuiteJumper = false;
          renderModalContent(true);
        }
      } else if (action === 'suite-jump') {
        jumpToNingSuitePlugin(target.dataset.target);
      } else if (action === 'open-suite-snap') {
        refreshBooksLite();
        state.showSuiteSnapModal = true;
        renderModalContent(false);
      } else if (action === 'close-suite-snap') {
        state.showSuiteSnapModal = false;
        renderModalContent(false);
      } else if (action === 'close-suite-snap-backdrop') {
        if (e.target === target) {
          state.showSuiteSnapModal = false;
          renderModalContent(false);
        }
      } else if (action === 'suite-snap-save-chat') {
        saveChatSuiteSnapshot();
      } else if (action === 'suite-snap-restore-chat') {
        const info = getCurrentChatContextInfo();
        const snap = info.chatKey ? getSuiteSnapshots().chats[info.chatKey] : null;
        if (!snap) {
          notify('当前聊天还没有保存全书快照', 'warning');
          return;
        }
        restoreSuiteSnapshot(snap, '当前聊天全书快照', { forceGlobal: target.dataset.forceGlobal === '1' });
      } else if (action === 'suite-snap-del-chat') {
        const info = getCurrentChatContextInfo();
        if (info.chatKey && getSuiteSnapshots().chats[info.chatKey] && WIN.confirm('确定删除当前聊天的全书快照吗？')) {
          delete getSuiteSnapshots().chats[info.chatKey];
          saveStore();
          notify('已删除当前聊天全书快照', 'info');
          renderModalContent(false);
        }
      } else if (action === 'suite-snap-save-char') {
        saveCharSuiteSnapshot();
      } else if (action === 'suite-snap-restore-char') {
        const info = getCurrentChatContextInfo();
        const snap = info.charKey ? getSuiteSnapshots().chars[info.charKey] : null;
        if (!snap) {
          notify('当前角色还没有绑定全书套装', 'warning');
          return;
        }
        restoreSuiteSnapshot(snap, `角色「${info.charName}」全书套装`);
      } else if (action === 'suite-snap-del-char') {
        const info = getCurrentChatContextInfo();
        if (info.charKey && getSuiteSnapshots().chars[info.charKey] && WIN.confirm('确定解除当前角色的全书套装绑定吗？')) {
          delete getSuiteSnapshots().chars[info.charKey];
          saveStore();
          notify('已解除当前角色全书套装绑定', 'info');
          renderModalContent(false);
        }
      } else if (action === 'suite-snap-save-scene') {
        saveSceneSuiteSnapshot(null);
      } else if (action === 'suite-snap-overwrite-scene') {
        const scId = target.dataset.id;
        const sc = getSuiteSnapshots().scenes.find((s) => s.id === scId);
        if (sc && WIN.confirm(`确定用当前勾选范围覆盖更新通用套装「${sc.name}」吗？`)) {
          saveSceneSuiteSnapshot(scId);
        }
      } else if (action === 'suite-snap-restore-scene') {
        const scId = target.dataset.id;
        const sc = getSuiteSnapshots().scenes.find((s) => s.id === scId);
        if (sc) restoreSuiteSnapshot(sc, `通用套装「${sc.name}」`);
      } else if (action === 'suite-snap-del-scene') {
        const scId = target.dataset.id;
        const ss = getSuiteSnapshots();
        const sc = ss.scenes.find((s) => s.id === scId);
        if (sc && WIN.confirm(`确定删除通用跨书套装「${sc.name}」吗？`)) {
          ss.scenes = ss.scenes.filter((s) => s.id !== scId);
          saveStore();
          notify(`已删除通用套装「${sc.name}」`, 'info');
          renderModalContent(false);
        }
      } else if (action === 'clear-all-global-books') {
        clearAllGlobalBooks();
      } else if (action === 'preview-modal-revert') {
        const uid = Number(target.dataset.uid);
        const dKey = `${state.currentBook}:${uid}`;
        delete state.inlinePreviewDrafts[dKey];
        delete state.inlinePreviewNameDrafts[dKey];
        delete state.unsavedDrafts[dKey];
        notify('已还原为上次保存的内容', 'info');
        renderModalContent(true);
      } else if (action === 'back-home') {
        flushEntryPatches();
        state.view = 'home';
        state.homeSearchScope = 'book';
        state.homeSearch = '';
        state.homeEntryResults = [];
        state.homeEntrySearchQuery = '';
        state.homeEntrySearching = false;
        homeEntrySearchSeq++;
        state.editingPreset = null;
        state.copyPanelUid = null;
        state.creatingEntry = null;
        state.batchSelectMode = false;
        state.batchSelectedUids.clear();
        closeAllBatchPanels();
        state.expandedRowActionsUid = null;
        state.editingFolder = null;
        refreshBooksLite();
        renderModalContent(false);
      } else if (action === 'home-refresh') {
        refreshBooksLite();
        notify('已刷新', 'info');
        renderModalContent(true);
      } else if (action === 'clear-home-search') {
        state.homeSearch = '';
        state.allBooksLimit = PAGE_SIZE;
        renderModalContent(false);
      } else if (action === 'toggle-home-sec') {
        const sec = target.dataset.sec;
        state.homeCollapsed[sec] = !state.homeCollapsed[sec];
        if (sec === 'all') state.allBooksLimit = PAGE_SIZE;
        renderModalContent(true);
      } else if (action === 'load-more-books') {
        state.allBooksLimit += PAGE_SIZE;
        renderModalContent(true);
      } else if (action === 'toggle-global') {
        toggleGlobalBook(target.dataset.book);
      } else if (action === 'toggle-fav') {
        toggleFavoriteBook(target.dataset.book);
      } else if (action === 'move-fav-up') {
        moveFavoriteBook(target.dataset.book, -1);
      } else if (action === 'move-fav-down') {
        moveFavoriteBook(target.dataset.book, 1);
      } else if (action === 'open-persona-studio') {
        openPersonaStudio();
      } else if (action === 'send-to-persona-studio') {
        const entry = state.entries.find((x) => x.uid === Number(target.dataset.uid));
        if (entry) {
          openPersonaStudio({
            source: 'st-ning-wb',
            bookName: state.currentBook,
            title: entry.name || '',
            content: entry.content || '',
          });
          notify('已发送到宁宁人设工坊', 'success');
        }
      } else if (action === 'open-book') {
        openBook(target.dataset.book);
      } else if (action === 'book-tab') {
        if (state.view === 'book' && state.bookTab === 'entries') {
          state.entriesScrollTop = root.querySelector('#nnwb-body')?.scrollTop || 0;
        }
        state.bookTab = target.dataset.tab;
        state.editingPreset = null;
        state.copyPanelUid = null;
        state.creatingEntry = null;
        state.batchSelectMode = false;
        state.batchSelectedUids.clear();
        closeAllBatchPanels();
        state.dragSortMode = false;
        state.editingFolder = null;
        renderModalContent(false);
      } else if (action === 'entry-refresh') {
        refreshCurrentBook(true);
      } else if (action === 'new-entry-open') {
        if (state.creatingEntry) {
          state.creatingEntry = null;
          renderModalContent(false);
        } else {
          startNewEntry();
        }
      } else if (action === 'new-entry-cancel') {
        state.creatingEntry = null;
        renderModalContent(false);
      } else if (action === 'new-entry-tpl') {
        applyNewEntryTemplate(target.dataset.tpl);
      } else if (action === 'new-entry-submit') {
        submitNewEntry();
      } else if (action === 'batch-create-open') {
        if (state.batchCreating) {
          state.batchCreating = null;
          renderModalContent(false);
        } else {
          startBatchCreate();
        }
      } else if (action === 'open-new-book-modal') {
        openNewBookModal();
      } else if (action === 'close-new-book') {
        closeNewBookModal();
      } else if (action === 'close-new-book-backdrop') {
        if (e.target === target && !state.newBookModal?.submitting) closeNewBookModal();
      } else if (action === 'new-book-mode') {
        if (state.newBookModal) {
          state.newBookModal.mode = target.dataset.val === 'batch' ? 'batch' : 'blank';
          renderModalContent(true);
        }
      } else if (action === 'submit-new-book') {
        executeCreateNewBook();
      } else if (action === 'open-ai-keys-single') {
        openAiKeyModalSingle(Number(target.dataset.uid));
      } else if (action === 'open-ai-keys-batch') {
        openAiKeyModalBatch();
      } else if (action === 'open-health-check') {
        state.healthCheckModal = { openedAt: Date.now() };
        renderModalContent(true);
      } else if (action === 'close-health-check') {
        state.healthCheckModal = null;
        renderModalContent(true);
      } else if (action === 'close-health-check-backdrop') {
        if (e.target === target) {
          state.healthCheckModal = null;
          renderModalContent(true);
        }
      } else if (action === 'health-jump-entry') {
        const uid = Number(target.dataset.uid);
        state.healthCheckModal = null;
        state.bookTab = 'entries';
        state.entrySearch = '';
        state.entryFilter = 'all';
        state.entryColorFilter = 'all';
        state.previewModalUid = uid;
        renderModalContent(false);
      } else if (action === 'health-disable-entry') {
        const uid = Number(target.dataset.uid);
        (async () => {
          try {
            await flushEntryPatches();
            await WB.updateEntries(state.currentBook, (list) => {
              const copy = Array.isArray(list) ? list.map((it) => ({ ...it })) : [];
              const hit = copy.find((it) => it.uid === uid);
              if (hit) hit.enabled = false;
              return copy;
            });
            const localHit = state.entries.find((it) => it.uid === uid);
            if (localHit) localHit.enabled = false;
            notify('已关闭该条目', 'success');
            renderModalContent(true);
          } catch (err) {
            notify(`关闭失败：${err.message || err}`, 'error');
          }
        })();
      } else if (action === 'select-aikey-source') {
        if (state.aiKeyModal && !state.aiKeyModal.running) {
          state.aiKeyModal.sourceId = target.dataset.sourceId || '__main__';
          renderModalContent(true);
        }
      } else if (action === 'close-ai-keys') {
        closeAiKeyModal();
      } else if (action === 'close-ai-keys-backdrop') {
        if (e.target === target && !state.aiKeyModal?.running) closeAiKeyModal();
      } else if (action === 'ai-keys-write-mode') {
        if (state.aiKeyModal && !state.aiKeyModal.running) {
          state.aiKeyModal.writeMode = target.dataset.val === 'replace' ? 'replace' : 'append';
          renderModalContent(true);
        }
      } else if (action === 'ai-keys-run') {
        runAiKeyGeneration();
      } else if (action === 'ai-keys-stop') {
        abortActiveAiKeyGeneration();
        renderModalContent(true);
      } else if (action === 'ai-keys-apply') {
        applyAiKeywordsToBook();
      } else if (action === 'batch-create-cancel') {
        state.batchCreating = null;
        renderModalContent(false);
      } else if (action === 'batch-create-parse') {
        previewBatchCreate();
      } else if (action === 'batch-create-submit') {
        submitBatchCreate();
      } else if (action === 'bc-split-mode') {
        if (state.batchCreating) {
          state.batchCreating.splitMode = target.dataset.val;
          if ((state.batchCreating.rawText || '').trim()) {
            state.batchCreating.items = parseBatchCreateText(
              state.batchCreating.rawText,
              state.batchCreating.splitMode,
              state.batchCreating.customDelimiter,
              state.batchCreating.keepTagWrapper,
              state.batchCreating.keepHeadingInContent !== false
            );
          }
          renderModalContent(true);
        }
      } else if (action === 'bc-item-del') {
        if (state.batchCreating && Array.isArray(state.batchCreating.items)) {
          const i = Number(target.dataset.idx);
          state.batchCreating.items.splice(i, 1);
          renderModalContent(true);
        }
      } else if (action === 'bc-item-merge') {
        if (state.batchCreating && Array.isArray(state.batchCreating.items)) {
          const i = Number(target.dataset.idx);
          if (i > 0 && state.batchCreating.items[i] && state.batchCreating.items[i - 1]) {
            const cur = state.batchCreating.items[i];
            const prev = state.batchCreating.items[i - 1];
            const appendText = cur.name && cur.content && !cur.content.startsWith(cur.name)
              ? `${cur.name}\n${cur.content}`
              : cur.content || cur.name || '';
            prev.content = prev.content ? `${prev.content}\n\n${appendText}` : appendText;
            state.batchCreating.items.splice(i, 1);
            renderModalContent(true);
          }
        }
      } else if (action === 'copy-text-full') {
        copyEntryAsPlainText(Number(target.dataset.uid), 'full');
      } else if (action === 'copy-text-only') {
        copyEntryAsPlainText(Number(target.dataset.uid), 'content');
      } else if (action === 'delete-entry') {
        deleteSingleEntry(Number(target.dataset.uid));
      } else if (action === 'toggle-batch-mode') {
        state.batchSelectMode = !state.batchSelectMode;
        if (state.batchSelectMode) state.dragSortMode = false;
        state.batchSelectedUids.clear();
        closeAllBatchPanels();
        state.creatingEntry = null;
        state.copyPanelUid = null;
        renderModalContent(true);
      } else if (action === 'toggle-batch-uid') {
        const id = Number(target.dataset.uid);
        if (state.batchSelectedUids.has(id)) state.batchSelectedUids.delete(id);
        else state.batchSelectedUids.add(id);
        syncBatchZeroPanels();
        renderModalContent(true);
      } else if (action === 'batch-select-all') {
        const bookData = getBookData(state.currentBook);
        const lockedSet = new Set(bookData.lockedUids);
        const q = state.entrySearch.trim().toLowerCase();
        state.entries.forEach((item) => {
          if (state.entryFilter === 'on' && !item.enabled) return;
          if (state.entryFilter === 'off' && item.enabled) return;
          if (state.entryFilter === 'constant' && getEntryStrategyType(item) !== 'constant') return;
          if (state.entryFilter === 'selective' && getEntryStrategyType(item) !== 'selective') return;
          if (state.entryFilter === 'locked' && !lockedSet.has(item.uid)) return;
          if (state.entryColorFilter !== 'all' && bookData.colorTags[item.uid] !== state.entryColorFilter) return;
          if (q && !(item.name || '').toLowerCase().includes(q) && !(item.content || '').toLowerCase().includes(q)) return;
          state.batchSelectedUids.add(item.uid);
        });
        renderModalContent(true);
      } else if (action === 'batch-select-none') {
        state.batchSelectedUids.clear();
        syncBatchZeroPanels();
        renderModalContent(true);
      } else if (action === 'batch-op') {
        batchModifyEntries(target.dataset.op);
      } else if (action === 'batch-delete') {
        batchDeleteEntries();
      } else if (action === 'toggle-batch-copy') {
        state.batchCopyOpen = !state.batchCopyOpen;
        if (state.batchCopyOpen) {
          closeAllBatchPanels('copy');
          state.batchCopySearch = '';
          state.batchCopyTargets.clear();
          state.batchCopyTargetFolderMap = {};
          refreshBooksLite();
        }
        renderModalContent(true);
      } else if (action === 'toggle-batch-copy-target') {
        const bName = target.dataset.book;
        if (state.batchCopyTargets.has(bName)) {
          state.batchCopyTargets.delete(bName);
          delete state.batchCopyTargetFolderMap[bName];
        } else {
          state.batchCopyTargets.add(bName);
        }
        renderModalContent(true);
      } else if (action === 'set-batch-copy-target-folder') {
        const bName = target.dataset.book;
        const folderVal = target.dataset.folder || '__smart__';
        if (bName) {
          state.batchCopyTargetFolderMap[bName] = folderVal;
          renderModalContent(true);
        }
      } else if (action === 'confirm-batch-copy') {
        batchCopyEntriesToBooks();
      } else if (action === 'toggle-batch-export') {
        state.batchExportOpen = !state.batchExportOpen;
        if (state.batchExportOpen) closeAllBatchPanels('export');
        renderModalContent(true);
      } else if (action === 'batch-jump-replace') {
        if (state.batchSelectedUids.size === 0) {
          notify('请先勾选要替换的条目', 'warning');
        } else {
          state.batchReplaceTargetUids = new Set(state.batchSelectedUids);
          state.batchScope = 'selected';
          state.batchPreview = null;
          state.batchPreviewSelectedUids.clear();
          state.bookTab = 'replace';
          state.replaceSubTab = 'batch';
          renderModalContent(false);
        }
      } else if (action === 'batch-export-json' || action === 'batch-export-json-copy' || action === 'batch-export-copy' || action === 'batch-export-txt') {
        const picked = state.entries.filter((e) => state.batchSelectedUids.has(e.uid));
        if (picked.length === 0) {
          notify('请先勾选要导出的条目', 'warning');
        } else {
          const baseName = state.currentBook || '世界书';
          const exportName = `${baseName}_所选${picked.length}条`;
          if (action === 'batch-export-json') {
            exportWorldbookJson(false, picked, exportName);
          } else if (action === 'batch-export-json-copy') {
            exportWorldbookJson(true, picked, exportName);
          } else if (action === 'batch-export-copy') {
            exportReadableText(`${baseName}（所选 ${picked.length} 条）`, picked, false);
          } else if (action === 'batch-export-txt') {
            exportReadableText(exportName, picked, true);
          }
        }
      } else if (action === 'folder-new') {
        if (state.editingFolder) {
          state.editingFolder = null;
          renderModalContent(false);
        } else {
          state.forceScrollTop = true;
          startNewFolder();
        }
      } else if (action === 'folder-edit') {
        state.forceScrollTop = true;
        startEditFolder(target.dataset.id);
      } else if (action === 'folder-cancel') {
        state.editingFolder = null;
        renderModalContent(false);
      } else if (action === 'folder-save') {
        saveEditingFolder();
      } else if (action === 'folder-del') {
        deleteFolder(target.dataset.id);
      } else if (action === 'folder-toggle-exclusive') {
        if (state.editingFolder) {
          state.editingFolder.exclusive = !state.editingFolder.exclusive;
          renderModalContent(true);
        }
      } else if (action === 'folder-toggle-uid') {
        if (state.editingFolder) {
          const id = Number(target.dataset.uid);
          if (state.editingFolder.uids.has(id)) state.editingFolder.uids.delete(id);
          else state.editingFolder.uids.add(id);
          renderModalContent(true);
        }
      } else if (action === 'toggle-folder-collapse') {
        toggleFolderCollapse(target.dataset.id);
      } else if (action === 'toggle-folder-master') {
        toggleFolderMaster(target.dataset.id);
      } else if (action === 'folder-move-up') {
        moveFolder(target.dataset.id, -1);
      } else if (action === 'folder-move-down') {
        moveFolder(target.dataset.id, 1);
      } else if (action === 'single-undo') {
        undoSingleEntry();
      } else if (action === 'cross-tab') {
        state.crossTab = target.dataset.val;
        renderModalContent(false);
      } else if (action === 'cross-mode') {
        state.store.scanConfig.mode = target.dataset.val;
        saveStore();
        initCrossViewDefaults();
        renderModalContent(true);
      } else if (action === 'cross-toggle-scope-book') {
        const bName = target.dataset.book;
        const cfg = state.store.scanConfig;
        const arr = cfg.mode === 'blacklist' ? cfg.blacklist : cfg.whitelist;
        const idx = arr.indexOf(bName);
        if (idx >= 0) arr.splice(idx, 1);
        else arr.push(bName);
        saveStore();
        renderModalContent(true);
      } else if (action === 'cross-import-fav') {
        const cfg = state.store.scanConfig;
        const arr = cfg.mode === 'blacklist' ? cfg.blacklist : cfg.whitelist;
        let added = 0;
        (state.store.favorites || []).forEach((b) => {
          if (state.allNames.includes(b) && !arr.includes(b)) {
            arr.push(b);
            added++;
          }
        });
        saveStore();
        notify(`已导入 ${added} 本常用收藏`, 'success');
        renderModalContent(true);
      } else if (action === 'cross-import-persona') {
        const cfg = state.store.scanConfig;
        const arr = cfg.mode === 'blacklist' ? cfg.blacklist : cfg.whitelist;
        let added = 0;
        state.personaBooks.forEach((p) => {
          if (!arr.includes(p.name)) {
            arr.push(p.name);
            added++;
          }
        });
        saveStore();
        notify(`已导入 ${added} 本 {{user}} 人设世界书`, 'success');
        renderModalContent(true);
      } else if (action === 'cross-clear-list') {
        const cfg = state.store.scanConfig;
        if (cfg.mode === 'blacklist') cfg.blacklist = [];
        else cfg.whitelist = [];
        saveStore();
        notify('已清空当前名单', 'info');
        renderModalContent(true);
      } else if (action === 'cross-toggle-cmp-book') {
        const b = target.dataset.book;
        if (state.crossCompareTargets.has(b)) state.crossCompareTargets.delete(b);
        else state.crossCompareTargets.add(b);
        renderModalContent(true);
      } else if (action === 'cross-cmp-all') {
        const pool = getActiveScanPool();
        const selectable = pool.length > 0 ? pool : state.allNames;
        state.crossCompareTargets.clear();
        selectable.forEach((b) => {
          if (b !== state.crossRefBook) state.crossCompareTargets.add(b);
        });
        renderModalContent(true);
      } else if (action === 'cross-cmp-none') {
        state.crossCompareTargets.clear();
        renderModalContent(true);
      } else if (action === 'cross-run-compare') {
        runCrossCompare();
      } else if (action === 'cross-toggle-diff') {
        const k = target.dataset.key;
        if (state.crossExpandedDiffKeys.has(k)) state.crossExpandedDiffKeys.delete(k);
        else state.crossExpandedDiffKeys.add(k);
        renderModalContent(true);
      } else if (action === 'cross-sync-diff') {
        syncComparedDiff(target.dataset.key, target.dataset.dir);
      } else if (action === 'cross-copy-missing') {
        copyMissingComparedEntry(target.dataset.type, Number(target.dataset.idx));
      } else if (action === 'cross-copy-all-missing') {
        copyAllMissingToTargets();
      } else if (action === 'cross-toggle-same') {
        state.crossCompareSameCollapsed = !state.crossCompareSameCollapsed;
        renderModalContent(true);
      } else if (action === 'cross-unify-state') {
        unifyComparedPairState(
          target.dataset.ba,
          Number(target.dataset.ua),
          target.dataset.bb,
          Number(target.dataset.ub),
          target.dataset.mode
        );
      } else if (action === 'cross-batch-preview') {
        runCrossBatchPreview();
      } else if (action === 'cross-batch-toggle-book') {
        const b = target.dataset.book;
        if (state.crossBatchSelectedBooks.has(b)) state.crossBatchSelectedBooks.delete(b);
        else state.crossBatchSelectedBooks.add(b);
        renderModalContent(true);
      } else if (action === 'cross-batch-run') {
        executeCrossBatchReplace();
      } else if (action === 'cross-open-merge') {
        const k = target.dataset.key;
        if (state.crossMergeKey === k) {
          state.crossMergeKey = null;
        } else {
          const item = state.crossCompareResult?.diffs?.find((d) => d.key === k);
          state.crossMergeKey = k;
          state.crossMergeDraft = item ? item.refEntry.content || '' : '';
          state.crossExpandedDiffKeys.add(k);
        }
        renderModalContent(true);
      } else if (action === 'cross-merge-load') {
        const item = state.crossCompareResult?.diffs?.find((d) => d.key === target.dataset.key);
        if (item) {
          const s = target.dataset.src;
          if (s === 'ref') state.crossMergeDraft = item.refEntry.content || '';
          else if (s === 'target') state.crossMergeDraft = item.targetEntry.content || '';
          else if (s === 'concat') {
            state.crossMergeDraft = `${item.refEntry.content || ''}\n\n---\n\n${item.targetEntry.content || ''}`;
          }
          renderModalContent(true);
        }
      } else if (action === 'cross-merge-save') {
        saveCrossMerge(target.dataset.key, target.dataset.target);
      } else if (action === 'cross-sync-settings') {
        syncComparedSettings(
          target.dataset.ba,
          Number(target.dataset.ua),
          target.dataset.bb,
          Number(target.dataset.ub)
        );
      } else if (action === 'cross-batch-expand-book') {
        const b = target.dataset.book;
        if (state.crossBatchExpandedBooks.has(b)) state.crossBatchExpandedBooks.delete(b);
        else state.crossBatchExpandedBooks.add(b);
        renderModalContent(true);
      } else if (action === 'cross-batch-edit-entry') {
        const b = target.dataset.book;
        const u = Number(target.dataset.uid);
        if (state.crossBatchEditTarget && state.crossBatchEditTarget.book === b && state.crossBatchEditTarget.uid === u) {
          state.crossBatchEditTarget = null;
          renderModalContent(true);
        } else {
          openCrossBatchInlineEdit(b, u);
        }
      } else if (action === 'cross-batch-edit-cancel') {
        state.crossBatchEditTarget = null;
        renderModalContent(true);
      } else if (action === 'cross-batch-edit-save') {
        saveCrossBatchInlineEdit();
      } else if (action === 'toggle-book-export') {
        state.showBookExportBar = !state.showBookExportBar;
        renderModalContent(true);
      } else if (action === 'book-export-copy') {
        exportReadableText(state.currentBook || '世界书', state.entries, false);
      } else if (action === 'book-export-txt') {
        exportReadableText(state.currentBook || '世界书', state.entries, true);
      } else if (action === 'folder-export-text') {
        const bookData = getBookData(state.currentBook);
        const f = bookData.folders.find((x) => x.id === target.dataset.id);
        if (f) {
          const members = state.entries.filter((e) => (f.uids || []).includes(e.uid));
          exportReadableText(`${state.currentBook} - ${f.name}`, members, false);
        }
      } else if (action === 'toggle-preset-preview') {
        const pid = target.dataset.id;
        if (state.expandedPresetIds.has(pid)) state.expandedPresetIds.delete(pid);
        else state.expandedPresetIds.add(pid);
        renderModalContent(true);
      } else if (action === 'toggle-preset-unknown-rule') {
        state.store.presetUnknownRule = state.store.presetUnknownRule === 'keep' ? 'off' : 'keep';
        saveStore();
        notify(
          state.store.presetUnknownRule === 'off'
            ? '未记录的新条目切预设时将默认关闭（锁定条目不受影响）'
            : '未记录的新条目切预设时将保持原状态（不管）',
          'info'
        );
        renderModalContent(true);
      } else if (action === 'toggle-preset-eye') {
        const pid = target.dataset.id;
        if ((state.store.presetMaskMode || 'none') !== 'none') {
          if (state.revealedPresetIds.has(pid)) state.revealedPresetIds.delete(pid);
          else state.revealedPresetIds.add(pid);
        } else {
          const bookData = getBookData(state.currentBook);
          const preset = (bookData.presets || []).find((p) => p.id === pid);
          if (preset) {
            preset.masked = !preset.masked;
            saveStore();
          }
        }
        renderModalContent(true);
      } else if (action === 'bind-cur-chat') {
        bindCurrentStateToScope('chat');
      } else if (action === 'bind-cur-char') {
        bindCurrentStateToScope('char');
      } else if (action === 'bind-preset-chat') {
        bindCurrentStateToScope('chat', target.dataset.id);
      } else if (action === 'bind-preset-char') {
        bindCurrentStateToScope('char', target.dataset.id);
      } else if (action === 'restore-chat-bind') {
        restoreScopeBinding('chat');
      } else if (action === 'restore-char-bind') {
        restoreScopeBinding('char');
      } else if (action === 'unbind-chat') {
        unbindScope('chat');
      } else if (action === 'unbind-char') {
        unbindScope('char');
      } else if (action === 'toggle-last-chat-entries') {
        state.showLastChatEntries = !state.showLastChatEntries;
        renderModalContent(true);
      } else if (action === 'restore-last-chat') {
        e.stopPropagation();
        const snap = getBookData(state.currentBook).lastChatSnapshot;
        if (snap && Array.isArray(snap.enabledUids)) {
          applyEnabledUidsSnapshot(snap.enabledUids, '上次聊天使用的条目');
        }
      } else if (action === 'toggle-entry-view-mode') {
        state.store.entryViewMode = state.store.entryViewMode === 'flat' ? 'folder' : 'flat';
        saveStore();
        renderModalContent(false);
      } else if (action === 'toggle-book-audit') {
        state.showBookAuditBar = !state.showBookAuditBar;
        renderModalContent(true);
      } else if (action === 'batch-move-folder') {
        batchMoveSelectedToFolder(state.batchMoveFolderId);
      } else if (action === 'toggle-batch-new-folder') {
        state.batchNewFolderOpen = !state.batchNewFolderOpen;
        if (state.batchNewFolderOpen) closeAllBatchPanels('newFolder');
        renderModalContent(true);
      } else if (action === 'toggle-batch-new-folder-exc') {
        state.batchNewFolderExclusive = !state.batchNewFolderExclusive;
        renderModalContent(true);
      } else if (action === 'confirm-batch-new-folder') {
        batchQuickCreateFolder();
      } else if (action === 'cross-run-find') {
        runCrossFindEntries();
      } else if (action === 'cross-find-toggle') {
        toggleCrossFoundEntry(target.dataset.book, Number(target.dataset.uid));
      } else if (action === 'cross-find-jump') {
        jumpToCrossFoundEntry(target.dataset.book, Number(target.dataset.uid));
      } else if (action === 'float-icon') {
        state.store.floatingIcon = target.dataset.icon || '📖';
        saveStore();
        updateFloatingButton();
        renderModalContent(true);
      } else if (action === 'entry-filter') {
        state.entryFilter = target.dataset.val;
        renderModalContent(false);
      } else if (action === 'toggle-entry') {
        toggleEntryEnabled(Number(target.dataset.uid));
      } else if (action === 'cycle-strategy') {
        cycleEntryStrategy(Number(target.dataset.uid));
      } else if (action === 'toggle-entry-settings') {
        const id = Number(target.dataset.uid);
        const opening = !state.expandedSettingsUids.has(id);
        if (opening) state.expandedSettingsUids.add(id);
        else state.expandedSettingsUids.delete(id);
        renderModalContent(true);
        if (opening) {
          setTimeout(() => {
            const el = root.querySelector(`.nnwb-row-wrap[data-drag-uid="${id}"]`);
            if (el && typeof el.scrollIntoView === 'function') {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 30);
        }
      } else if (action === 'toggle-copy-panel') {
        const id = Number(target.dataset.uid);
        if (state.copyPanelUid === id) {
          state.copyPanelUid = null;
        } else {
          state.copyPanelUid = id;
          state.copyTargetSearch = '';
          state.copyTargetBooks.clear();
          state.copyTargetFolderMap = {};
          refreshBooksLite();
        }
        renderModalContent(true);
      } else if (action === 'close-copy-panel') {
        state.copyPanelUid = null;
        state.copyTargetFolderMap = {};
        renderModalContent(true);
      } else if (action === 'dup-below') {
        duplicateEntryBelow(Number(target.dataset.uid));
      } else if (action === 'toggle-copy-target') {
        const bName = target.dataset.book;
        if (state.copyTargetBooks.has(bName)) {
          state.copyTargetBooks.delete(bName);
          delete state.copyTargetFolderMap[bName];
        } else {
          state.copyTargetBooks.add(bName);
        }
        renderModalContent(true);
      } else if (action === 'set-copy-target-folder') {
        const bName = target.dataset.book;
        const folderVal = target.dataset.folder || '__smart__';
        if (bName) {
          state.copyTargetFolderMap[bName] = folderVal;
          renderModalContent(true);
        }
      } else if (action === 'confirm-copy-books') {
        copyEntryToTargetBooks(Number(target.dataset.uid));
      } else if (action === 'toggle-rec-in' || action === 'toggle-rec-out') {
        const id = Number(target.dataset.uid);
        const entry = state.entries.find((item) => item.uid === id);
        if (!entry) return;
        entry.recursion = { ...(entry.recursion || {}) };
        if (action === 'toggle-rec-in') {
          entry.recursion.prevent_incoming = !entry.recursion.prevent_incoming;
          queueEntryPatch(id, { recursion: { prevent_incoming: entry.recursion.prevent_incoming } });
        } else {
          entry.recursion.prevent_outgoing = !entry.recursion.prevent_outgoing;
          queueEntryPatch(id, { recursion: { prevent_outgoing: entry.recursion.prevent_outgoing } });
        }
        renderModalContent(true);
      } else if (action === 'toggle-lock') {
        toggleEntryLock(Number(target.dataset.uid));
      } else if (action === 'move-entry-top') {
        moveEntryToEdge(Number(target.dataset.uid), 'top');
      } else if (action === 'move-entry-bottom') {
        moveEntryToEdge(Number(target.dataset.uid), 'bottom');
      } else if (action === 'move-entry-up') {
        moveEntry(Number(target.dataset.uid), -1);
      } else if (action === 'move-entry-down') {
        moveEntry(Number(target.dataset.uid), 1);
      } else if (action === 'home-toggle-all-override') {
        state.homeShowAllOverride = !state.homeShowAllOverride;
        renderModalContent(false);
      } else if (action === 'clear-entry-search') {
        state.entrySearch = '';
        renderModalContent(false);
      } else if (action === 'scroll-body-top') {
        const bodyEl = root.querySelector('#nnwb-body');
        if (bodyEl) bodyEl.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (action === 'toggle-entry-preview') {
        const id = Number(target.dataset.uid);
        if ((state.store.entryPreviewMode || 'modal') === 'modal') {
          state.previewModalUid = state.previewModalUid === id ? null : id;
        } else {
          if (state.expandedPreviewUids.has(id)) state.expandedPreviewUids.delete(id);
          else state.expandedPreviewUids.add(id);
        }
        renderModalContent(true);
      } else if (action === 'close-preview-modal') {
        state.previewModalUid = null;
        renderModalContent(true);
      } else if (action === 'close-preview-modal-backdrop') {
        if (e.target === target) {
          state.previewModalUid = null;
          renderModalContent(true);
        }
      } else if (action === 'preview-modal-copy') {
        const id = Number(target.dataset.uid);
        const orig = state.entries.find((item) => item.uid === id);
        const dKey = `${state.currentBook}:${id}`;
        const curText =
          dKey in state.inlinePreviewDrafts
            ? state.inlinePreviewDrafts[dKey]
            : state.unsavedDrafts[dKey]?.content ?? orig?.content ?? '';
        copyTextToClipboard(curText).then((ok) =>
          notify(ok ? '已复制条目正文' : '复制失败', ok ? 'success' : 'error')
        );
      } else if (action === 'inline-preview-save') {
        saveInlinePreviewEntry(Number(target.dataset.uid));
      } else if (action === 'toggle-single-find') {
        state.singleFindOpen = !state.singleFindOpen;
        renderModalContent(true);
      } else if (action === 'toggle-single-focus') {
        state.singleFocusMode = !state.singleFocusMode;
        renderModalContent(true);
      } else if (action === 'batch-set-color') {
        batchSetEntryColor(target.dataset.color || '');
      } else if (action === 'color-filter-toggle-all') {
        toggleColorFilterEntries(target.dataset.on === '1');
      } else if (action === 'rename-bind') {
        renameBookBinding(target.dataset.kind || 'chat');
      } else if (action === 'view-bind-entries') {
        openBindEntriesModal(target.dataset.kind || 'chat');
      } else if (action === 'close-bind-entries') {
        state.bindEntriesModal = null;
        renderModalContent(true);
      } else if (action === 'close-bind-entries-backdrop') {
        if (e.target === target) {
          state.bindEntriesModal = null;
          renderModalContent(true);
        }
      } else if (action === 'insert-custom-snippet') {
        insertCustomSnippetById(target.dataset.id, target.dataset.target);
      } else if (action === 'open-snippets-modal') {
        openSnippetsModal('');
      } else if (action === 'close-snippets-modal') {
        state.snippetsModal = null;
        renderModalContent(true);
      } else if (action === 'close-snippets-modal-backdrop') {
        if (e.target === target) {
          state.snippetsModal = null;
          renderModalContent(true);
        }
      } else if (action === 'snippet-save') {
        saveSnippetFromModal();
      } else if (action === 'snippet-cancel-edit') {
        if (state.snippetsModal) {
          state.snippetsModal.editId = '';
          state.snippetsModal.label = '';
          state.snippetsModal.text = '';
          renderModalContent(true);
        }
      } else if (action === 'snippet-edit') {
        openSnippetsModal(target.dataset.id || '');
      } else if (action === 'snippet-del') {
        deleteSharedSnippet(target.dataset.id || '');
      } else if (action === 'snippet-move') {
        moveSharedSnippet(target.dataset.id || '', Number(target.dataset.dir) || 0);
      } else if (action === 'single-replace-run') {
        runSingleEntryReplace();
      } else if (action === 'jump-edit') {
        if (state.view === 'book' && state.bookTab === 'entries') {
          state.entriesScrollTop = root.querySelector('#nnwb-body')?.scrollTop || 0;
        }
        state.previewModalUid = null;
        const id = Number(target.dataset.uid);
        const found = state.entries.find((item) => item.uid === id);
        if (found) {
          state.selectedEntryUid = found.uid;
          const dKey = `${state.currentBook}:${found.uid}`;
          const inlineDraft = dKey in state.inlinePreviewDrafts ? state.inlinePreviewDrafts[dKey] : null;
          const savedDraft = state.unsavedDrafts[dKey];
          state.singleDraftName = savedDraft ? savedDraft.name : found.name || '';
          state.singleDraftContent =
            inlineDraft !== null ? inlineDraft : savedDraft ? savedDraft.content : found.content || '';
          state.bookTab = 'replace';
          state.replaceSubTab = 'single';
          renderModalContent(false);
        }
      } else if (action === 'preset-snapshot') createSnapshotPreset();
      else if (action === 'preset-new') startNewEmptyPreset();
      else if (action === 'preset-cancel') {
        state.editingPreset = null;
        renderModalContent(false);
      } else if (action === 'preset-save') saveEditingPreset();
      else if (action === 'preset-all') {
        if (!state.editingPreset) return;
        const val = target.dataset.val;
        state.entries.forEach((item) => {
          state.editingPreset.rules[item.uid] = val;
        });
        renderModalContent(true);
      } else if (action === 'set-rule') {
        if (state.editingPreset) {
          state.editingPreset.rules[Number(target.dataset.uid)] = target.dataset.rule;
          renderModalContent(true);
        }
      } else if (action === 'apply-preset') applyPreset(target.dataset.id);
      else if (action === 'overwrite-preset') overwritePresetWithCurrent(target.dataset.id);
      else if (action === 'undo-single-preset') undoLastSinglePreset();
      else if (action === 'save-global-preset') captureCurrentAsGlobalPreset(null);
      else if (action === 'overwrite-global-preset') captureCurrentAsGlobalPreset(target.dataset.id);
      else if (action === 'apply-global-preset') applyGlobalPreset(target.dataset.id);
      else if (action === 'undo-global-preset') undoLastGlobalPreset();
      else if (action === 'toggle-global-preset-mgr') {
        state.globalPresetMgrOpen = !state.globalPresetMgrOpen;
        renderModalContent(true);
      } else if (action === 'view-global-preset') openGlobalPresetModal(target.dataset.id, 'view');
      else if (action === 'edit-global-preset') openGlobalPresetModal(target.dataset.id, 'edit');
      else if (action === 'rename-global-preset') renameGlobalPreset(target.dataset.id);
      else if (action === 'del-global-preset') deleteGlobalPreset(target.dataset.id);
      else if (action === 'gp-modal-close') {
        state.globalPresetModal = null;
        renderModalContent(true);
      } else if (action === 'gp-edit-save') saveEditingGlobalPreset();
      else if (action === 'gp-edit-remove-book') {
        if (state.globalPresetModal && state.globalPresetModal.mode === 'edit') {
          delete state.globalPresetModal.books[target.dataset.book];
          renderModalContent(true);
        }
      } else if (action === 'gp-edit-add-book') {
        if (state.globalPresetModal && state.globalPresetModal.mode === 'edit') {
          const sel = DOC.getElementById('nnwb-gp-add-book-select');
          const bn = sel ? sel.value : '';
          if (bn && !state.globalPresetModal.books[bn]) {
            const firstPreset = (getBookData(bn).presets || [])[0];
            state.globalPresetModal.books[bn] = firstPreset
              ? { mode: 'preset', presetId: firstPreset.id, presetName: firstPreset.name }
              : { mode: 'all-off' };
            renderModalContent(true);
          }
        }
      } else if (action === 'edit-preset') startEditPreset(target.dataset.id);
      else if (action === 'move-preset-up') movePreset(target.dataset.id, -1);
      else if (action === 'move-preset-down') movePreset(target.dataset.id, 1);
      else if (action === 'del-preset') deletePreset(target.dataset.id);
      else if (action === 'replace-sub') {
        state.replaceSubTab = target.dataset.val;
        renderModalContent(false);
      } else if (action === 'insert-snippet') insertSnippet(target.dataset.snippet, target.dataset.target);
      else if (action === 'single-copy-text') {
        if (!state.singleDraftContent) {
          notify('当前正文为空', 'warning');
        } else {
          copyTextToClipboard(state.singleDraftContent).then((ok) => {
            notify(ok ? '已复制当前正文到剪贴板' : '复制失败，请检查剪贴板权限', ok ? 'success' : 'error');
          });
        }
      }
      else if (action === 'single-clear') {
        if (!state.singleDraftContent) return;
        if (WIN.confirm('确定要清空当前条目的全部正文内容吗？（需点击保存覆盖后才会写入世界书）')) {
          state.singleDraftContent = '';
          renderModalContent(true);
        }
      } else if (action === 'single-save') saveSingleEntry();
      else if (action === 'batch-preview') computeBatchMatches();
      else if (action === 'batch-run') executeBatchReplace();
      else if (action === 'batch-replace-undo') undoLastBatchReplace();
      else if (action === 'toggle-row-actions') {
        const id = Number(target.dataset.uid);
        state.expandedRowActionsUid = state.expandedRowActionsUid === id ? null : id;
        renderModalContent(true);
      } else if (action === 'toggle-book-more-tools') {
        state.showBookMoreTools = !state.showBookMoreTools;
        renderModalContent(true);
      } else if (action === 'toggle-drag-sort') {
        state.dragSortMode = !state.dragSortMode;
        if (state.dragSortMode) {
          state.batchSelectMode = false;
          state.batchSelectedUids.clear();
          closeAllBatchPanels();
          notify('已开启拖拽排序：按住条目左侧 ⋮⋮ 手柄 0.15 秒即可上下拖曳', 'info');
        }
        renderModalContent(true);
      } else if (action === 'set-entry-color') {
        const uid = Number(target.dataset.uid);
        const color = target.dataset.color;
        const bookData = getBookData(state.currentBook);
        if (bookData.colorTags[uid] === color) delete bookData.colorTags[uid];
        else bookData.colorTags[uid] = color;
        saveStore();
        renderModalContent(true);
      } else if (action === 'entry-color-filter') {
        state.entryColorFilter = target.dataset.val || 'all';
        renderModalContent(false);
      } else if (action === 'edit-color-tag-names') {
        if (!state.store.colorTagNames || typeof state.store.colorTagNames !== 'object') state.store.colorTagNames = {};
        const curStr = COLOR_TAG_LIST.map((c) => getColorTagLabel(c.id)).join(' / ');
        const input = WIN.prompt('依次修改 5 颗色标名称（用 / 分隔，对应 红/黄/绿/紫/蓝）：', curStr);
        if (input != null && input.trim()) {
          const parts = input.split('/').map((s) => s.trim());
          COLOR_TAG_LIST.forEach((c, idx) => {
            if (parts[idx]) state.store.colorTagNames[c.id] = parts[idx].slice(0, 12);
          });
          saveStore();
          notify('已更新 5 色标签名称', 'success');
          renderModalContent(true);
        }
      } else if (action === 'suite-bundle-export') {
        exportSuiteBundle();
      } else if (action === 'suite-bundle-import') {
        triggerSuiteBundleImportPicker();
      } else if (action === 'fill-macro-replace') {
        const mode = target.dataset.mode;
        const fText = target.dataset.find || '';
        const rText = target.dataset.rep || '';
        const isMacroNeedle = fText.includes('{{');
        if (mode === 'single') {
          state.singleFindText = fText;
          state.singleReplaceText = rText;
          state.singleSkipMacros = !isMacroNeedle;
          state.singleWholeWord = !isMacroNeedle;
        } else {
          state.batchFind = fText;
          state.batchReplace = rText;
          state.batchSkipMacros = !isMacroNeedle;
          state.batchWholeWord = !isMacroNeedle;
          state.batchPreview = null;
          state.batchPreviewSelectedUids.clear();
        }
        renderModalContent(true);
      } else if (action === 'toggle-batch-preview-uid') {
        const id = Number(target.dataset.uid);
        if (state.batchPreviewSelectedUids.has(id)) state.batchPreviewSelectedUids.delete(id);
        else state.batchPreviewSelectedUids.add(id);
        renderModalContent(true);
      } else if (action === 'batch-preview-select-all') {
        if (state.batchPreview && Array.isArray(state.batchPreview.entries)) {
          state.batchPreviewSelectedUids = new Set(state.batchPreview.entries.map((x) => x.uid));
          renderModalContent(true);
        }
      } else if (action === 'batch-preview-select-none') {
        state.batchPreviewSelectedUids.clear();
        renderModalContent(true);
      } else if (action === 'toggle-ufo-enabled') {
        const next = writeUfoConfig({ enabled: !readUfoConfig().enabled }, true);
        syncSharedUfo();
        mountEntryButtons();
        notify(next.enabled ? '已启用外星飞船总控舱 🛸' : '已关闭外星飞船总控舱', 'info');
        renderModalContent(true);
      } else if (action === 'toggle-ufo-header-btn') {
        writeUfoConfig({ showHeaderUfoBtn: !readUfoConfig().showHeaderUfoBtn }, true);
        renderModalContent(true);
      } else if (action === 'toggle-ufo-hide-single') {
        writeUfoConfig({ hideSingleFabs: !readUfoConfig().hideSingleFabs }, true);
        mountEntryButtons();
        renderModalContent(true);
      } else if (action === 'set-ufo-fab-style') {
        const nextStyle = target.dataset.val === 'strip' ? 'strip' : 'ufo';
        writeUfoConfig({ fabStyle: nextStyle }, true);
        syncSharedUfo();
        const fabEl = DOC.getElementById(SHARED_UFO_FAB_ID);
        if (fabEl) scheduleUfoIdle(fabEl);
        renderModalContent(true);
      } else if (action === 'set-ufo-click-mode') {
        const nextMode = ['menu', 'mini', 'quick'].includes(target.dataset.val) ? target.dataset.val : 'menu';
        writeUfoConfig({ clickMode: nextMode }, true);
        renderModalContent(true);
      } else if (action === 'set-ufo-quick-target') {
        const qt = ['nnwb', 'nnpr', 'nnps', 'nnch', 'nnus', 'nnbx'].includes(target.dataset.val) ? target.dataset.val : 'nnwb';
        writeUfoConfig({ quickTarget: qt }, true);
        renderModalContent(true);
      }
      else if (action === 'set-theme') {
        state.store.theme = target.dataset.val;
        saveStore();
        pushAppearanceToShared(true);
        renderModalContent(true);
      } else if (action === 'set-preset-mask') {
        const val = target.dataset.val;
        if (['none', 'blur', 'first', 'hidden'].includes(val)) {
          state.store.presetMaskMode = val;
          state.revealedPresetIds.clear();
          saveStore();
          renderModalContent(true);
        }
      } else if (action === 'set-home-default-mode') {
        const val = target.dataset.val;
        if (['all', 'current', 'user_entries', 'char_entries'].includes(val)) {
          state.store.homeDefaultMode = val;
          state.homeShowAllOverride = false;
          saveStore();
          renderModalContent(true);
        }
      } else if (action === 'set-entry-preview-mode') {
        const val = target.dataset.val;
        if (['modal', 'inline'].includes(val)) {
          state.store.entryPreviewMode = val;
          state.previewModalUid = null;
          saveStore();
          renderModalContent(true);
        }
      } else if (action === 'toggle-suite-appearance') {
        state.store.syncSharedAppearance = !state.store.syncSharedAppearance;
        saveStore();
        if (state.store.syncSharedAppearance) {
          pullAppearanceFromShared(false);
          applyGlassCustomStyle(root);
          pushAppearanceToShared(true);
        }
        notify(state.store.syncSharedAppearance ? '已开启全家桶外观实时同步' : '已关闭全家桶外观同步', 'info');
        renderModalContent(true);
      } else if (action === 'toggle-suite-fab-stagger') {
        state.store.syncFabAutoStagger = !state.store.syncFabAutoStagger;
        saveStore();
        updateFloatingButton();
        notify(state.store.syncFabAutoStagger ? '已开启悬浮球防重叠自动错开' : '已关闭悬浮球自动错开', 'info');
        renderModalContent(true);
      } else if (action === 'suite-pull-appearance') {
        const ok = pullAppearanceFromShared(false);
        applyGlassCustomStyle(root);
        notify(ok ? '已从全家桶共享中枢同步最新外观与皮肤' : '共享中枢暂无更新的外观记录', ok ? 'success' : 'info');
        renderModalContent(true);
      } else if (action === 'toggle-remember-last-view') {
        state.store.rememberLastView = !state.store.rememberLastView;
        saveStore();
        renderModalContent(true);
      } else if (action === 'set-font-preset') {
        const val = target.dataset.val;
        if (['default', 'serif', 'round', 'mono', 'local', 'custom'].includes(val)) {
          state.store.fontPreset = val;
          saveStore();
          applyCustomFontAndCss();
          if (val === 'local') {
            refreshSharedFontList().then(() => {
              loadLocalFontFromDb().then(() => renderModalContent(true));
            });
          } else {
            if (state.store.syncSharedFont === true) {
              broadcastSharedFontChange({ listUpdated: false, syncActive: true, id: '' });
            }
            renderModalContent(true);
          }
        }
      } else if (action === 'pick-font-dir') {
        root.querySelector('#nnwb-local-font-dir')?.click();
      } else if (action === 'pick-font-files') {
        root.querySelector('#nnwb-local-font-file')?.click();
      } else if (action === 'refresh-shared-fonts') {
        refreshSharedFontList().then(() => {
          notify(`公共字体库已刷新（共 ${state.sharedFonts.length} 个字体）`, 'info');
          renderModalContent(true);
        });
      } else if (action === 'clear-shared-fonts') {
        clearAllSharedFonts();
      } else if (action === 'select-shared-font') {
        selectSharedFontById(target.dataset.id);
      } else if (action === 'del-shared-font') {
        deleteSharedFontById(target.dataset.id);
      } else if (action === 'copy-preset') {
        openPresetCopyModal([target.dataset.id]);
      } else if (action === 'copy-all-presets') {
        const bData = getBookData(state.currentBook);
        openPresetCopyModal((bData.presets || []).map((p) => p.id));
      } else if (action === 'close-preset-copy') {
        state.presetCopyModal = null;
        renderModalContent(true);
      } else if (action === 'close-preset-copy-backdrop') {
        if (e.target === target) {
          state.presetCopyModal = null;
          renderModalContent(true);
        }
      } else if (action === 'toggle-preset-copy-target') {
        const bName = target.dataset.book;
        if (state.presetCopyModal && bName) {
          if (state.presetCopyModal.targetBooks.has(bName)) state.presetCopyModal.targetBooks.delete(bName);
          else state.presetCopyModal.targetBooks.add(bName);
          renderModalContent(true);
        }
      } else if (action === 'confirm-preset-copy') {
        executePresetCopyToBooks();
      } else if (action === 'open-folder-split') {
        openFolderSplitModal(target.dataset.id);
      } else if (action === 'close-folder-split') {
        state.folderSplitModal = null;
        renderModalContent(true);
      } else if (action === 'close-folder-split-backdrop') {
        if (e.target === target) {
          state.folderSplitModal = null;
          renderModalContent(true);
        }
      } else if (action === 'folder-export-json-dl') {
        if (state.folderSplitModal) exportFolderAsJson(state.folderSplitModal.folderId, false);
      } else if (action === 'folder-export-json-copy') {
        if (state.folderSplitModal) exportFolderAsJson(state.folderSplitModal.folderId, true);
      } else if (action === 'confirm-folder-split') {
        executeFolderSplitToNewBook();
      } else if (action === 'open-green-sim') {
        state.greenSimModal = { text: '' };
        renderModalContent(true);
      } else if (action === 'close-green-sim') {
        state.greenSimModal = null;
        renderModalContent(true);
      } else if (action === 'close-green-sim-backdrop') {
        if (e.target === target) {
          state.greenSimModal = null;
          renderModalContent(true);
        }
      } else if (action === 'green-sim-load-chat') {
        fillGreenSimFromRecentChat();
      } else if (action === 'green-sim-jump') {
        const uid = Number(target.dataset.uid);
        state.greenSimModal = null;
        const found = state.entries.find((it) => it.uid === uid);
        if (found) {
          state.selectedEntryUid = found.uid;
          const dKey = `${state.currentBook}:${found.uid}`;
          const savedDraft = state.unsavedDrafts[dKey];
          state.singleDraftName = savedDraft ? savedDraft.name : found.name || '';
          state.singleDraftContent = savedDraft ? savedDraft.content : found.content || '';
          state.bookTab = 'replace';
          state.replaceSubTab = 'single';
          renderModalContent(false);
        }
      } else if (action === 'open-samename-preview') {
        openSameNameSyncModal(Number(target.dataset.uid), 'preview');
      } else if (action === 'open-samename-single') {
        if (state.selectedEntryUid != null) openSameNameSyncModal(state.selectedEntryUid, 'single');
      } else if (action === 'close-samename') {
        state.sameNameSync = null;
        renderModalContent(true);
      } else if (action === 'close-samename-backdrop') {
        if (e.target === target) {
          state.sameNameSync = null;
          renderModalContent(true);
        }
      } else if (action === 'toggle-samename-item') {
        const k = target.dataset.key;
        if (state.sameNameSync && k) {
          if (state.sameNameSync.selectedBooks.has(k)) state.sameNameSync.selectedBooks.delete(k);
          else state.sameNameSync.selectedBooks.add(k);
          renderModalContent(true);
        }
      } else if (action === 'samename-select-all') {
        if (state.sameNameSync) {
          state.sameNameSync.matches.forEach((m) => state.sameNameSync.selectedBooks.add(`${m.bookName}::${m.uid}`));
          renderModalContent(true);
        }
      } else if (action === 'samename-select-none') {
        if (state.sameNameSync) {
          state.sameNameSync.selectedBooks.clear();
          renderModalContent(true);
        }
      } else if (action === 'confirm-samename-sync') {
        executeSameNameSync();
      } else if (action === 'toggle-batch-param') {
        state.batchParamOpen = !state.batchParamOpen;
        if (state.batchParamOpen) {
          closeAllBatchPanels('param');
          state.batchParamDraft = { strategy: '', position: '', depth: '', order: '', probability: '' };
        }
        renderModalContent(true);
      } else if (action === 'apply-batch-param') {
        applyBatchParamUpdate();
      } else if (action === 'toggle-home-search-scope') {
        state.homeSearchScope = state.homeSearchScope === 'entry' ? 'book' : 'entry';
        if (state.homeSearchScope === 'book') {
          state.homeEntryResults = [];
          state.homeEntrySearchQuery = '';
        }
        renderModalContent(false);
      } else if (action === 'run-home-entry-search') {
        runHomeEntrySearch();
      } else if (action === 'jump-home-entry') {
        jumpToHomeEntry(target.dataset.book, Number(target.dataset.uid));
      } else if (action === 'apply-custom-font') {
        state.store.fontPreset = 'custom';
        saveStore();
        applyCustomFontAndCss();
        notify('自定义字体已应用', 'success');
        renderModalContent(true);
      } else if (action === 'apply-custom-css') {
        saveStore();
        applyCustomFontAndCss();
        pushAppearanceToShared(true);
        notify('自定义 CSS 主题已应用', 'success');
      } else if (action === 'reset-custom-css') {
        state.store.customCss = '';
        saveStore();
        applyCustomFontAndCss();
        pushAppearanceToShared(true);
        notify('已清空自定义 CSS，恢复主题默认', 'info');
        renderModalContent(true);
      } else if (action === 'copy-ai-theme-md') {
        copyTextToClipboard(buildAiThemePromptMd()).then((ok) =>
          notify(ok ? '已复制 AI 美化需求.md，可直接发给 AI 写主题 CSS' : '复制失败', ok ? 'success' : 'error')
        );
      } else if (action === 'export-ai-theme-md') {
        try {
          const BlobCtor = WIN.Blob || Blob;
          const UrlApi = WIN.URL || URL;
          const blob = new BlobCtor([buildAiThemePromptMd()], { type: 'text/markdown;charset=utf-8' });
          const url = UrlApi.createObjectURL(blob);
          const a = DOC.createElement('a');
          a.href = url;
          a.download = '宁宁世界书面板_AI美化需求说明.md';
          a.style.display = 'none';
          DOC.body.appendChild(a);
          a.click();
          setTimeout(() => {
            try { a.remove(); } catch {}
            try { UrlApi.revokeObjectURL(url); } catch {}
          }, 15000);
          notify('已导出 AI 美化需求.md', 'success');
        } catch (err) {
          notify(`导出失败：${err.message}`, 'error');
        }
      } else if (action === 'book-export-json') {
        exportWorldbookJson(false);
      } else if (action === 'book-export-json-copy') {
        exportWorldbookJson(true);
      } else if (action === 'toggle-wb-import') {
        state.showWbImport = !state.showWbImport;
        renderModalContent(false);
      } else if (action === 'wb-import-mode') {
        state.wbImportMode = target.dataset.val === 'append' ? 'append' : 'new';
        renderModalContent(true);
      } else if (action === 'wb-import-pick-file') {
        root.querySelector('#nnwb-wb-import-file')?.click();
      } else if (action === 'wb-import-confirm') {
        executeWorldbookImport();
      } else if (action === 'open-changelog') {
        state.showChangelog = true;
        renderModalContent(true);
      } else if (action === 'close-changelog') {
        state.showChangelog = false;
        renderModalContent(true);
      } else if (action === 'close-changelog-backdrop') {
        if (e.target === target) {
          state.showChangelog = false;
          renderModalContent(true);
        }
      } else if (action === 'save-css-skin') {
        const cssText = (state.store.customCss || '').trim();
        if (!cssText) {
          notify('请先在上方填入自定义 CSS 再保存皮肤', 'warning');
          return;
        }
        const name = (state.customCssSkinName || '').trim() || `皮肤 ${(state.store.customCssSkins || []).length + 1}`;
        state.store.customCssSkins = state.store.customCssSkins || [];
        const existing = state.store.customCssSkins.find((s) => s.name === name);
        if (existing) {
          existing.css = cssText;
        } else {
          state.store.customCssSkins.push({
            id: `sk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            name,
            css: cssText,
          });
        }
        state.customCssSkinName = '';
        saveStore();
        applyCustomFontAndCss();
        pushAppearanceToShared(true);
        notify(`已保存自定义皮肤「${name}」`, 'success');
        renderModalContent(true);
      } else if (action === 'apply-css-skin') {
        const sk = (state.store.customCssSkins || []).find((s) => s.id === target.dataset.id);
        if (sk) {
          state.store.customCss = sk.css;
          saveStore();
          applyCustomFontAndCss();
          pushAppearanceToShared(true);
          notify(`已切换皮肤「${sk.name}」`, 'success');
          renderModalContent(true);
        }
      } else if (action === 'del-css-skin') {
        state.store.customCssSkins = (state.store.customCssSkins || []).filter((s) => s.id !== target.dataset.id);
        saveStore();
        pushAppearanceToShared(true);
        notify('已删除该皮肤槽位', 'info');
        renderModalContent(true);
      } else if (action === 'restore-recycle-item') {
        restoreFromRecycleBin(target.dataset.id);
      } else if (action === 'fix-cn-comma-keys') {
        fixChineseCommaKeysInBook();
      } else if (action === 'calc-chat-tokens') {
        computeChatTotalTokens();
      } else if (action === 'close-chat-token-report') {
        state.chatTokenReport = null;
        renderModalContent(true);
      } else if (action === 'toggle-btn-pos') {
        const key = target.dataset.key;
        state.store.buttons[key] = !state.store.buttons[key];
        if (!state.store.buttons.wand && !state.store.buttons.extension && !state.store.buttons.floating) {
          state.store.buttons.wand = true;
          notify('至少保留一个入口，已保留魔法棒', 'warning');
        }
        if (!state.store.buttons.floating) unregisterFabSlot();
        saveStore();
        mountEntryButtons();
        renderModalContent(true);
      } else if (action === 'float-corner') {
        const c = target.dataset.corner;
        if (c === 'tl') state.store.floatingPos = { top: 80, left: 16, right: null, bottom: null };
        if (c === 'tr') state.store.floatingPos = { top: 80, left: null, right: 16, bottom: null };
        if (c === 'bl') state.store.floatingPos = { top: null, left: 16, right: null, bottom: 90 };
        if (c === 'br') state.store.floatingPos = { top: null, left: null, right: 16, bottom: 90 };
        saveStore();
        updateFloatingButton();
      } else if (action === 'float-nudge') {
        const dir = target.dataset.dir;
        const step = 24;
        const p = state.store.floatingPos;
        if (dir === 'up') {
          if (p.top != null) p.top = Math.max(8, p.top - step);
          else p.bottom = (p.bottom ?? 90) + step;
        } else if (dir === 'down') {
          if (p.top != null) p.top = p.top + step;
          else p.bottom = Math.max(8, (p.bottom ?? 90) - step);
        } else if (dir === 'left') {
          if (p.left != null) p.left = Math.max(8, p.left - step);
          else p.right = (p.right ?? 16) + step;
        } else if (dir === 'right') {
          if (p.left != null) p.left = p.left + step;
          else p.right = Math.max(8, (p.right ?? 16) - step);
        }
        saveStore();
        updateFloatingButton();
      } else if (action === 'export-backup') exportBackup();
      else if (action === 'import-backup') root.querySelector('#nnwb-import-file')?.click();
      else if (action === 'copy-backup-text') copyBackupText();
      else if (action === 'toggle-paste-import') {
        state.showPasteImport = !state.showPasteImport;
        renderModalContent(true);
      } else if (action === 'confirm-paste-import') importBackupFromText();
    });

    root.addEventListener('change', (e) => {
      const el = e.target;
      if (el.classList.contains('nnwb-set-strategy')) {
        const id = Number(el.dataset.uid);
        const entry = state.entries.find((item) => item.uid === id);
        if (!entry) return;
        entry.strategy = { ...(entry.strategy || {}), type: el.value };
        queueEntryPatch(id, { strategy: { type: el.value } });
        renderModalContent(true);
      } else if (el.classList.contains('nnwb-set-position')) {
        const id = Number(el.dataset.uid);
        const entry = state.entries.find((item) => item.uid === id);
        if (!entry) return;
        applyPositionSelectValue(entry, el.value);
        queueEntryPatch(id, { position: { ...entry.position } });
        const panel = el.closest('.nnwb-entry-settings');
        const depthInput = panel?.querySelector('.nnwb-set-depth');
        if (depthInput) depthInput.style.display = el.value.startsWith('4_') ? '' : 'none';
      }
    });

    root.addEventListener('input', (e) => {
      const el = e.target;
      if (el.classList.contains('nnwb-set-depth')) {
        const id = Number(el.dataset.uid);
        const entry = state.entries.find((item) => item.uid === id);
        if (!entry) return;
        entry.position = { ...(entry.position || {}), depth: parseInt(el.value, 10) || 0 };
        queueEntryPatch(id, { position: { depth: entry.position.depth } });
      } else if (el.classList.contains('nnwb-set-order')) {
        const id = Number(el.dataset.uid);
        const entry = state.entries.find((item) => item.uid === id);
        if (!entry) return;
        const val = parseInt(el.value, 10) || 0;
        setEntryOrder(entry, val);
        queueEntryPatch(id, { position: { order: val } });
      } else if (el.classList.contains('nnwb-set-keys')) {
        const id = Number(el.dataset.uid);
        const entry = state.entries.find((item) => item.uid === id);
        if (!entry) return;
        const keys = el.value
          .split(/[,，、]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        entry.strategy = { ...(entry.strategy || {}), keys };
        queueEntryPatch(id, { strategy: { keys } });
      }
    });
  }

  function bindDynamicInputEvents(root) {
    const bindSearch = (id, key, preserveScroll = false) => {
      const input = root.querySelector(`#${id}`);
      if (!input) return;
      let composing = false;
      const commit = (el) => {
        state[key] = el.value;
        if (key === 'homeSearch') state.allBooksLimit = PAGE_SIZE;
        const pos = el.selectionStart;
        renderModalContent(preserveScroll);
        const nextEl = DOC.getElementById(id);
        if (nextEl) {
          nextEl.focus();
          try { nextEl.setSelectionRange(pos, pos); } catch {}
        }
      };
      input.addEventListener('focus', (e) => {
        if (Date.now() < state.suppressInputUntil) {
          e.target.blur();
        }
      });
      input.addEventListener('compositionstart', () => { composing = true; });
      input.addEventListener('compositionend', (e) => {
        composing = false;
        commit(e.target);
      });
      input.addEventListener('input', (e) => {
        if (composing || e.isComposing) return;
        commit(e.target);
      });
    };

    if (state.homeSearchScope === 'entry') {
      const hs = root.querySelector('#nnwb-home-search');
      if (hs) {
        hs.addEventListener('focus', (e) => {
          if (Date.now() < state.suppressInputUntil) e.target.blur();
        });
        hs.addEventListener('input', (e) => {
          state.homeSearch = e.target.value;
        });
      }
    } else {
      bindSearch('nnwb-home-search', 'homeSearch', false);
    }
    bindSearch('nnwb-entry-search', 'entrySearch', false);
    bindSearch('nnwb-preset-entry-search', 'presetEntrySearch', false);
    bindSearch('nnwb-copy-target-search', 'copyTargetSearch', true);
    bindSearch('nnwb-batch-copy-search', 'batchCopySearch', true);
    bindSearch('nnwb-folder-entry-search', 'folderEntrySearch', true);
    bindSearch('nnwb-cross-scope-search', 'crossScopeSearch', true);
    bindSearch('nnwb-cross-cmp-search', 'crossCompareSearch', true);

    root.querySelector('#nnwb-preset-name')?.addEventListener('input', (e) => {
      if (state.editingPreset) state.editingPreset.name = e.target.value;
    });
    root.querySelector('#nnwb-folder-name')?.addEventListener('input', (e) => {
      if (state.editingFolder) state.editingFolder.name = e.target.value;
    });
    root.querySelector('#nnwb-single-select')?.addEventListener('change', (e) => {
      const id = Number(e.target.value);
      const found = state.entries.find((item) => item.uid === id);
      if (found) {
        state.selectedEntryUid = found.uid;
        const dKey = `${state.currentBook}:${found.uid}`;
        const savedDraft = state.unsavedDrafts[dKey];
        state.singleDraftName = savedDraft ? savedDraft.name : found.name || '';
        state.singleDraftContent = savedDraft ? savedDraft.content : found.content || '';
        renderModalContent(true);
      }
    });
    root.querySelector('#nnwb-single-name')?.addEventListener('input', (e) => {
      state.singleDraftName = e.target.value;
      if (state.currentBook && state.selectedEntryUid != null) {
        state.unsavedDrafts[`${state.currentBook}:${state.selectedEntryUid}`] = {
          name: state.singleDraftName,
          content: state.singleDraftContent,
        };
      }
    });
    root.querySelector('#nnwb-single-textarea')?.addEventListener('input', (e) => {
      state.singleDraftContent = e.target.value;
      if (state.currentBook && state.selectedEntryUid != null) {
        state.unsavedDrafts[`${state.currentBook}:${state.selectedEntryUid}`] = {
          name: state.singleDraftName,
          content: state.singleDraftContent,
        };
      }
      const infoEl = root.querySelector('#nnwb-single-token-info');
      if (infoEl) {
        infoEl.textContent = `约 ${e.target.value.length} 字 / ~${estimateTokens(e.target.value)} tokens`;
      }
    });
    root.querySelectorAll('.nnwb-preview-modal-name').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const uid = Number(inp.dataset.uid);
        const val = e.target.value;
        const dKey = `${state.currentBook}:${uid}`;
        state.inlinePreviewNameDrafts[dKey] = val;
        const orig = state.entries.find((item) => item.uid === uid);
        if (orig) {
          state.unsavedDrafts[dKey] = {
            name: val,
            content: dKey in state.inlinePreviewDrafts ? state.inlinePreviewDrafts[dKey] : state.unsavedDrafts[dKey]?.content ?? orig.content ?? '',
          };
        }
      });
    });
    root.querySelector('#nnwb-float-tuck')?.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10) || 0;
      state.store.floatingTuckDepth = Math.max(0, Math.min(80, val));
      const lbl = root.querySelector('#nnwb-float-tuck-val');
      if (lbl) lbl.textContent = `${state.store.floatingTuckDepth}%`;
      updateFloatingButton();
      saveStore();
    });
    root.querySelector('#nnwb-font-size')?.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10) || 13;
      state.store.fontSize = Math.max(12, Math.min(18, val));
      const lbl = root.querySelector('#nnwb-font-size-val');
      if (lbl) lbl.textContent = `${state.store.fontSize}px`;
      applyCustomFontAndCss();
      saveStore();
      pushAppearanceToShared(true);
    });
    root.querySelector('#nnwb-custom-font-url')?.addEventListener('input', (e) => {
      state.store.customFontUrl = e.target.value;
    });
    root.querySelector('#nnwb-local-font-dir')?.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) importLocalFontFiles(e.target.files);
      e.target.value = '';
    });
    root.querySelector('#nnwb-local-font-file')?.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) importLocalFontFiles(e.target.files);
      e.target.value = '';
    });
    root.querySelector('#nnwb-chk-sync-shared-font')?.addEventListener('change', (e) => {
      state.store.syncSharedFont = Boolean(e.target.checked);
      saveStore();
      if (state.store.syncSharedFont && state.store.fontPreset === 'local' && state.store.localFontId) {
        broadcastSharedFontChange({
          syncActive: true,
          id: state.store.localFontId,
          name: state.store.localFontName,
          size: state.store.localFontSize,
        });
      }
      notify(state.store.syncSharedFont ? '已开启全家桶字体联动同步' : '已关闭全家桶字体联动同步', 'info');
    });
    root.querySelector('#nnwb-preset-copy-search')?.addEventListener('input', (e) => {
      if (!state.presetCopyModal) return;
      state.presetCopyModal.targetSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderModalContent(true);
      const nextEl = DOC.getElementById('nnwb-preset-copy-search');
      if (nextEl) {
        nextEl.focus();
        nextEl.setSelectionRange(pos, pos);
      }
    });
    root.querySelector('#nnwb-preset-copy-del-src')?.addEventListener('change', (e) => {
      if (state.presetCopyModal) {
        state.presetCopyModal.deleteSource = Boolean(e.target.checked);
        renderModalContent(true);
      }
    });
    root.querySelector('#nnwb-folder-split-name')?.addEventListener('input', (e) => {
      if (state.folderSplitModal) state.folderSplitModal.newBookName = e.target.value;
    });
    root.querySelector('#nnwb-folder-split-rm')?.addEventListener('change', (e) => {
      if (state.folderSplitModal) state.folderSplitModal.removeFromSource = Boolean(e.target.checked);
    });
    (() => {
      const simTa = root.querySelector('#nnwb-green-sim-ta');
      if (!simTa) return;
      let composing = false;
      const commitSim = (el) => {
        if (!state.greenSimModal) return;
        state.greenSimModal.text = el.value;
        const pos = el.selectionStart;
        renderModalContent(true);
        const nextEl = DOC.getElementById('nnwb-green-sim-ta');
        if (nextEl) {
          nextEl.focus();
          try { nextEl.setSelectionRange(pos, pos); } catch {}
        }
      };
      simTa.addEventListener('compositionstart', () => { composing = true; });
      simTa.addEventListener('compositionend', (e) => { composing = false; commitSim(e.target); });
      simTa.addEventListener('input', (e) => {
        if (composing || e.isComposing) return;
        commitSim(e.target);
      });
    })();
    root.querySelector('#nnwb-samename-meta')?.addEventListener('change', (e) => {
      if (state.sameNameSync) state.sameNameSync.syncMeta = Boolean(e.target.checked);
    });
    root.querySelector('#nnwb-bp-strategy')?.addEventListener('change', (e) => {
      state.batchParamDraft.strategy = e.target.value;
    });
    root.querySelector('#nnwb-bp-position')?.addEventListener('change', (e) => {
      state.batchParamDraft.position = e.target.value;
    });
    root.querySelector('#nnwb-bp-depth')?.addEventListener('input', (e) => {
      state.batchParamDraft.depth = e.target.value;
    });
    root.querySelector('#nnwb-bp-order')?.addEventListener('input', (e) => {
      state.batchParamDraft.order = e.target.value;
    });
    root.querySelector('#nnwb-bp-prob')?.addEventListener('input', (e) => {
      state.batchParamDraft.probability = e.target.value;
    });
    if (state.homeSearchScope === 'entry') {
      root.querySelector('#nnwb-home-search')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') runHomeEntrySearch();
      });
    }
    root.querySelector('#nnwb-custom-font-name')?.addEventListener('input', (e) => {
      state.store.customFontName = e.target.value;
    });
    root.querySelector('#nnwb-custom-css-ta')?.addEventListener('input', (e) => {
      state.store.customCss = e.target.value;
    });
    root.querySelector('#nnwb-css-skin-name')?.addEventListener('input', (e) => {
      state.customCssSkinName = e.target.value;
    });
    root.querySelectorAll('.nnwb-suite-scope-cb').forEach((el) => {
      el.addEventListener('change', (e) => {
        const sc = e.target.dataset.scope;
        if (sc && Object.prototype.hasOwnProperty.call(state.suiteSnapScopes, sc)) {
          state.suiteSnapScopes[sc] = Boolean(e.target.checked);
          renderModalContent(true);
        }
      });
    });
    root.querySelector('#nnwb-suite-restore-global')?.addEventListener('change', (e) => {
      state.suiteSnapRestoreGlobal = Boolean(e.target.checked);
    });
    root.querySelector('#nnwb-suite-respect-locked')?.addEventListener('change', (e) => {
      state.suiteSnapRespectLocked = Boolean(e.target.checked);
    });
    root.querySelector('#nnwb-suite-scene-name')?.addEventListener('input', (e) => {
      state.suiteSnapSceneName = e.target.value;
    });
    root.querySelector('#nnwb-wb-import-name')?.addEventListener('input', (e) => {
      state.wbImportName = e.target.value;
    });
    root.querySelector('#nnwb-wb-import-target')?.addEventListener('change', (e) => {
      state.wbImportTargetBook = e.target.value;
    });
    root.querySelector('#nnwb-wb-import-ta')?.addEventListener('input', (e) => {
      state.wbImportRaw = e.target.value;
    });
    root.querySelector('#nnwb-wb-import-file')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.wbImportRaw = String(reader.result || '');
        if (!state.wbImportName) {
          state.wbImportName = file.name.replace(/\.json$/i, '');
        }
        notify(`已读取文件「${file.name}」，确认后点「确认导入」`, 'info');
        renderModalContent(true);
      };
      reader.readAsText(file);
    });
    root.querySelectorAll('.nnwb-inline-preview-ta').forEach((ta) => {
      ta.addEventListener('input', (e) => {
        const uid = Number(ta.dataset.uid);
        const val = e.target.value;
        const dKey = `${state.currentBook}:${uid}`;
        state.inlinePreviewDrafts[dKey] = val;
        const orig = state.entries.find((item) => item.uid === uid);
        if (orig) {
          state.unsavedDrafts[dKey] = {
            name: state.unsavedDrafts[dKey]?.name ?? orig.name ?? '',
            content: val,
          };
        }
        const infoEl = root.querySelector(`[data-preview-info="${uid}"]`);
        if (infoEl) {
          const dirty = orig && val !== (orig.content || '');
          infoEl.textContent = `📝 快速预览与修改 · 约 ${val.length} 字 / ~${estimateTokens(val)} tokens${
            dirty ? ' · 未保存' : ''
          }`;
        }
      });
    });
    const updateSingleFindCount = () => {
      const cntEl = root.querySelector('#nnwb-single-find-count');
      if (cntEl) {
        cntEl.textContent = state.singleFindText
          ? `匹配 ${countSingleFindMatches(
              state.singleDraftContent,
              state.singleFindText,
              state.singleFindCase,
              state.singleSkipMacros !== false,
              state.singleWholeWord !== false
            )} 处`
          : '输入查找词';
      }
    };
    root.querySelector('#nnwb-single-find')?.addEventListener('input', (e) => {
      state.singleFindText = e.target.value;
      updateSingleFindCount();
    });
    root.querySelector('#nnwb-single-replace')?.addEventListener('input', (e) => {
      state.singleReplaceText = e.target.value;
    });
    root.querySelector('#nnwb-single-find-case')?.addEventListener('change', (e) => {
      state.singleFindCase = e.target.checked;
      updateSingleFindCount();
    });
    root.querySelector('#nnwb-single-skip-macros')?.addEventListener('change', (e) => {
      state.singleSkipMacros = e.target.checked;
      updateSingleFindCount();
    });
    root.querySelector('#nnwb-single-whole-word')?.addEventListener('change', (e) => {
      state.singleWholeWord = e.target.checked;
      updateSingleFindCount();
    });
    root.querySelectorAll('.nnwb-copy-smart-folder').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        state.copySmartFolder = Boolean(e.target.checked);
      });
    });
    root.querySelector('#nnwb-gp-keep-extra')?.addEventListener('change', (e) => {
      state.store.globalPresetKeepExtra = Boolean(e.target.checked);
      saveStore();
    });
    root.querySelector('#nnwb-gp-edit-name')?.addEventListener('input', (e) => {
      if (state.globalPresetModal && state.globalPresetModal.mode === 'edit') {
        state.globalPresetModal.name = e.target.value;
      }
    });
    root.querySelectorAll('.nnwb-gp-book-mode').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        if (!state.globalPresetModal || state.globalPresetModal.mode !== 'edit') return;
        const bn = e.target.dataset.book;
        const val = e.target.value;
        if (!bn || !state.globalPresetModal.books[bn]) return;
        const prev = state.globalPresetModal.books[bn];
        if (val === 'all-off') {
          state.globalPresetModal.books[bn] = { ...prev, mode: 'all-off' };
        } else if (val.startsWith('preset:')) {
          const pid = val.slice(7);
          const p = (getBookData(bn).presets || []).find((x) => x.id === pid);
          state.globalPresetModal.books[bn] = {
            ...prev,
            mode: 'preset',
            presetId: pid,
            presetName: p ? p.name : '',
          };
        } else {
          state.globalPresetModal.books[bn] = {
            mode: 'snapshot',
            enabledUids: Array.isArray(prev.enabledUids) ? prev.enabledUids : [],
            knownUids: Array.isArray(prev.knownUids) ? prev.knownUids : [],
            total: Number(prev.total) || 0,
          };
        }
      });
    });
    root.querySelector('#nnwb-batch-skip-macros')?.addEventListener('change', (e) => {
      state.batchSkipMacros = e.target.checked;
      state.batchPreview = null;
      state.batchPreviewSelectedUids.clear();
      renderModalContent(true);
    });
    root.querySelector('#nnwb-batch-whole-word')?.addEventListener('change', (e) => {
      state.batchWholeWord = e.target.checked;
      state.batchPreview = null;
      state.batchPreviewSelectedUids.clear();
      renderModalContent(true);
    });
    root.querySelector('#nnwb-snippet-label')?.addEventListener('input', (e) => {
      if (state.snippetsModal) state.snippetsModal.label = e.target.value;
    });
    root.querySelector('#nnwb-snippet-text')?.addEventListener('input', (e) => {
      if (state.snippetsModal) state.snippetsModal.text = e.target.value;
    });
    root.querySelector('#nnwb-batch-find')?.addEventListener('input', (e) => {
      state.batchFind = e.target.value;
      state.batchPreview = null;
    });
    root.querySelector('#nnwb-batch-replace')?.addEventListener('input', (e) => {
      state.batchReplace = e.target.value;
    });
    root.querySelector('#nnwb-batch-scope')?.addEventListener('change', (e) => {
      state.batchScope = e.target.value;
      state.batchPreview = null;
      state.batchPreviewSelectedUids.clear();
      renderModalContent(true);
    });
    root.querySelector('#nnwb-batch-folder-filter')?.addEventListener('change', (e) => {
      state.batchFolderFilter = e.target.value;
      state.batchPreview = null;
      state.batchPreviewSelectedUids.clear();
      renderModalContent(true);
    });
    root.querySelector('#nnwb-batch-case')?.addEventListener('change', (e) => {
      state.batchCaseSensitive = e.target.checked;
      state.batchPreview = null;
      renderModalContent(true);
    });
    root.querySelector('#nnwb-bc-strategy')?.addEventListener('change', (e) => {
      if (!state.batchCreating) return;
      state.batchCreating.strategy = e.target.value;
      renderModalContent(true);
    });
    root.querySelector('#nnwb-bc-enabled')?.addEventListener('change', (e) => {
      if (state.batchCreating) state.batchCreating.enabled = e.target.value === '1';
    });
    root.querySelector('#nnwb-bc-position')?.addEventListener('change', (e) => {
      if (!state.batchCreating) return;
      state.batchCreating.position = e.target.value;
      renderModalContent(true);
    });
    root.querySelector('#nnwb-bc-depth')?.addEventListener('input', (e) => {
      if (state.batchCreating) state.batchCreating.depth = parseInt(e.target.value, 10) || 0;
    });
    root.querySelector('#nnwb-bc-order')?.addEventListener('input', (e) => {
      if (state.batchCreating) state.batchCreating.order = parseInt(e.target.value, 10) || 0;
    });
    root.querySelector('#nnwb-bc-prob')?.addEventListener('input', (e) => {
      if (state.batchCreating) state.batchCreating.probability = parseInt(e.target.value, 10) || 100;
    });
    root.querySelector('#nnwb-bc-insert')?.addEventListener('change', (e) => {
      if (state.batchCreating) state.batchCreating.insertAt = e.target.value;
    });
    root.querySelector('#nnwb-bc-folder')?.addEventListener('change', (e) => {
      if (!state.batchCreating) return;
      state.batchCreating.folderId = e.target.value;
      renderModalContent(true);
    });
    root.querySelector('#nnwb-bc-new-folder')?.addEventListener('input', (e) => {
      if (state.batchCreating) state.batchCreating.newFolderName = e.target.value;
    });
    root.querySelector('#nnwb-bc-order-inc')?.addEventListener('change', (e) => {
      if (state.batchCreating) state.batchCreating.orderIncrement = e.target.checked;
    });
    root.querySelector('#nnwb-bc-auto-key')?.addEventListener('change', (e) => {
      if (state.batchCreating) state.batchCreating.autoKeyFromTitle = e.target.checked;
    });
    root.querySelector('#nnwb-bc-extra-keys')?.addEventListener('input', (e) => {
      if (state.batchCreating) state.batchCreating.extraKeys = e.target.value;
    });
    root.querySelector('#nnwb-bc-delim')?.addEventListener('input', (e) => {
      if (state.batchCreating) state.batchCreating.customDelimiter = e.target.value;
    });
    root.querySelector('#nnwb-bc-keep-tag')?.addEventListener('change', (e) => {
      if (!state.batchCreating) return;
      state.batchCreating.keepTagWrapper = e.target.checked;
      if ((state.batchCreating.rawText || '').trim()) {
        state.batchCreating.items = parseBatchCreateText(
          state.batchCreating.rawText,
          state.batchCreating.splitMode,
          state.batchCreating.customDelimiter,
          state.batchCreating.keepTagWrapper,
          state.batchCreating.keepHeadingInContent !== false
        );
        renderModalContent(true);
      }
    });
    root.querySelector('#nnwb-bc-keep-heading')?.addEventListener('change', (e) => {
      if (!state.batchCreating) return;
      state.batchCreating.keepHeadingInContent = e.target.checked;
      if ((state.batchCreating.rawText || '').trim()) {
        state.batchCreating.items = parseBatchCreateText(
          state.batchCreating.rawText,
          state.batchCreating.splitMode,
          state.batchCreating.customDelimiter,
          state.batchCreating.keepTagWrapper,
          state.batchCreating.keepHeadingInContent !== false
        );
        renderModalContent(true);
      }
    });
    // v3.8.2: 新建世界书弹窗输入绑定（IME 友好，不整窗重绘失焦）
    root.querySelector('#nnwb-new-book-name')?.addEventListener('input', (e) => {
      if (!state.newBookModal) return;
      state.newBookModal.name = e.target.value;
      const trimmed = e.target.value.trim();
      const isDup = Boolean(trimmed && state.allNames.includes(trimmed));
      const warnEl = root.querySelector('#nnwb-new-book-dup-warn');
      if (warnEl) warnEl.style.display = isDup ? 'block' : 'none';
      const subBtn = root.querySelector('#nnwb-new-book-submit');
      if (subBtn) subBtn.disabled = !trimmed || isDup || Boolean(state.newBookModal.submitting);
    });
    root.querySelector('#nnwb-new-book-global')?.addEventListener('change', (e) => {
      if (state.newBookModal) state.newBookModal.setGlobal = Boolean(e.target.checked);
    });
    root.querySelector('#nnwb-new-book-fav')?.addEventListener('change', (e) => {
      if (state.newBookModal) state.newBookModal.addFavorite = Boolean(e.target.checked);
    });
    root.querySelector('#nnwb-new-book-bind-char')?.addEventListener('change', (e) => {
      if (state.newBookModal) state.newBookModal.bindChar = Boolean(e.target.checked);
    });
    // v3.11.0: AI 精准绿灯补词弹窗输入绑定（接口选择已升级为点击大卡片 data-action="select-aikey-source"）
    root.querySelector('#nnwb-aikey-filter-verbs')?.addEventListener('change', (e) => {
      if (state.aiKeyModal) state.aiKeyModal.filterVerbs = Boolean(e.target.checked);
    });
    root.querySelector('#nnwb-aikey-npc-aliases')?.addEventListener('change', (e) => {
      if (state.aiKeyModal) state.aiKeyModal.npcAliases = Boolean(e.target.checked);
    });
    root.querySelector('#nnwb-aikey-strict-broad')?.addEventListener('change', (e) => {
      if (state.aiKeyModal) state.aiKeyModal.strictNoBroad = Boolean(e.target.checked);
    });
    root.querySelectorAll('.nnwb-aikey-item-chk').forEach((el) => {
      el.addEventListener('change', (e) => {
        if (!state.aiKeyModal) return;
        const uid = Number(el.dataset.uid);
        const item = state.aiKeyModal.items.find((x) => x.uid === uid);
        if (item) {
          item.checked = Boolean(e.target.checked);
          renderModalContent(true);
        }
      });
    });
    root.querySelectorAll('.nnwb-aikey-result-input').forEach((el) => {
      el.addEventListener('input', (e) => {
        if (!state.aiKeyModal) return;
        const uid = Number(el.dataset.uid);
        const item = state.aiKeyModal.items.find((x) => x.uid === uid);
        if (item) {
          item.generatedText = e.target.value;
          const readyCount = state.aiKeyModal.items.filter(
            (x) => x.checked && String(x.generatedText || '').trim()
          ).length;
          const applyBtn = root.querySelector('#nnwb-aikey-apply-btn');
          if (applyBtn) {
            applyBtn.disabled = Boolean(state.aiKeyModal.running) || readyCount === 0;
            applyBtn.textContent = `💾 确认写回世界书${readyCount > 0 ? `（${readyCount} 条）` : ''}`;
          }
        }
      });
    });
    root.querySelector('#nnwb-bc-raw')?.addEventListener('input', (e) => {
      if (state.batchCreating) state.batchCreating.rawText = e.target.value;
    });
    root.querySelectorAll('.nnwb-bc-item-name').forEach((el) => {
      el.addEventListener('input', (e) => {
        const i = Number(el.dataset.idx);
        if (state.batchCreating?.items?.[i]) state.batchCreating.items[i].name = e.target.value;
      });
    });
    root.querySelectorAll('.nnwb-bc-item-content').forEach((el) => {
      el.addEventListener('input', (e) => {
        const i = Number(el.dataset.idx);
        if (state.batchCreating?.items?.[i]) state.batchCreating.items[i].content = e.target.value;
      });
    });
    root.querySelector('#nnwb-new-entry-name')?.addEventListener('input', (e) => {
      if (state.creatingEntry) state.creatingEntry.name = e.target.value;
    });
    root.querySelector('#nnwb-new-entry-strategy')?.addEventListener('change', (e) => {
      if (state.creatingEntry) state.creatingEntry.strategy = e.target.value;
    });
    root.querySelector('#nnwb-new-entry-position')?.addEventListener('change', (e) => {
      if (!state.creatingEntry) return;
      state.creatingEntry.position = e.target.value;
      const depthEl = root.querySelector('#nnwb-new-entry-depth');
      if (depthEl) depthEl.style.display = e.target.value.startsWith('4_') ? '' : 'none';
    });
    root.querySelector('#nnwb-new-entry-depth')?.addEventListener('input', (e) => {
      if (state.creatingEntry) state.creatingEntry.depth = parseInt(e.target.value, 10) || 0;
    });
    root.querySelector('#nnwb-new-entry-order')?.addEventListener('input', (e) => {
      if (state.creatingEntry) state.creatingEntry.order = parseInt(e.target.value, 10) || 0;
    });
    root.querySelector('#nnwb-new-entry-insert')?.addEventListener('change', (e) => {
      if (state.creatingEntry) state.creatingEntry.insertAt = e.target.value;
    });
    root.querySelector('#nnwb-new-entry-folder')?.addEventListener('change', (e) => {
      if (state.creatingEntry) state.creatingEntry.folderId = e.target.value;
    });
    root.querySelector('#nnwb-cross-ref-select')?.addEventListener('change', (e) => {
      state.crossRefBook = e.target.value;
      state.crossCompareTargets.delete(state.crossRefBook);
      state.crossCompareResult = null;
      renderModalContent(true);
    });
    root.querySelector('#nnwb-cross-batch-find')?.addEventListener('input', (e) => {
      state.crossBatchFind = e.target.value;
      state.crossBatchPreview = null;
    });
    root.querySelector('#nnwb-cross-batch-replace')?.addEventListener('input', (e) => {
      state.crossBatchReplace = e.target.value;
    });
    root.querySelector('#nnwb-cross-batch-scope')?.addEventListener('change', (e) => {
      state.crossBatchScope = e.target.value;
      state.crossBatchPreview = null;
      renderModalContent(true);
    });
    root.querySelector('#nnwb-cross-batch-case')?.addEventListener('change', (e) => {
      state.crossBatchCase = e.target.checked;
      state.crossBatchPreview = null;
      renderModalContent(true);
    });
    root.querySelector('#nnwb-cross-batch-skip-macros')?.addEventListener('change', (e) => {
      state.crossBatchSkipMacros = e.target.checked;
      state.crossBatchPreview = null;
      state.crossBatchSelectedBooks.clear();
      renderModalContent(true);
    });
    root.querySelector('#nnwb-cross-batch-whole-word')?.addEventListener('change', (e) => {
      state.crossBatchWholeWord = e.target.checked;
      state.crossBatchPreview = null;
      state.crossBatchSelectedBooks.clear();
      renderModalContent(true);
    });
    root.querySelector('#nnwb-new-entry-keys')?.addEventListener('input', (e) => {
      if (state.creatingEntry) state.creatingEntry.keys = e.target.value;
    });
    root.querySelector('#nnwb-new-entry-content')?.addEventListener('input', (e) => {
      if (state.creatingEntry) state.creatingEntry.content = e.target.value;
    });
    root.querySelector('#nnwb-paste-import-ta')?.addEventListener('input', (e) => {
      state.pasteImportText = e.target.value;
    });
    root.querySelector('#nnwb-cross-merge-ta')?.addEventListener('input', (e) => {
      state.crossMergeDraft = e.target.value;
    });
    root.querySelector('#nnwb-cross-batch-edit-ta')?.addEventListener('input', (e) => {
      if (state.crossBatchEditTarget) state.crossBatchEditTarget.content = e.target.value;
    });
    root.querySelector('#nnwb-glass-opacity')?.addEventListener('input', (e) => {
      state.store.glassOpacity = Number(e.target.value);
      const valEl = root.querySelector('#nnwb-glass-op-val');
      if (valEl) valEl.textContent = `${state.store.glassOpacity}%`;
      applyGlassCustomStyle(root);
      saveStore();
      pushAppearanceToShared(true);
    });
    root.querySelector('#nnwb-glass-blur')?.addEventListener('input', (e) => {
      state.store.glassBlur = Number(e.target.value);
      const valEl = root.querySelector('#nnwb-glass-blur-val');
      if (valEl) valEl.textContent = `${state.store.glassBlur}px`;
      applyGlassCustomStyle(root);
      saveStore();
      pushAppearanceToShared(true);
    });
    root.querySelector('#nnwb-batch-folder-sel')?.addEventListener('change', (e) => {
      state.batchMoveFolderId = e.target.value;
      renderModalContent(true);
    });
    root.querySelector('#nnwb-batch-new-folder-name')?.addEventListener('input', (e) => {
      state.batchNewFolderName = e.target.value;
    });
    root.querySelector('#nnwb-cross-find-input')?.addEventListener('input', (e) => {
      state.crossFindQuery = e.target.value;
    });
    root.querySelector('#nnwb-cross-find-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runCrossFindEntries();
    });
    root.querySelector('#nnwb-float-icon-input')?.addEventListener('input', (e) => {
      const v = e.target.value.trim();
      if (v) {
        state.store.floatingIcon = v.slice(0, 4);
        saveStore();
        updateFloatingButton();
      }
    });
    root.querySelector('#nnwb-float-size')?.addEventListener('input', (e) => {
      state.store.floatingSize = Number(e.target.value);
      const valEl = root.querySelector('#nnwb-float-size-val');
      if (valEl) valEl.textContent = `${state.store.floatingSize}px`;
      saveStore();
      updateFloatingButton();
    });
    root.querySelector('#nnwb-float-idle-op')?.addEventListener('input', (e) => {
      state.store.floatingIdleOpacity = Number(e.target.value);
      const valEl = root.querySelector('#nnwb-float-idle-val');
      if (valEl) valEl.textContent = `${state.store.floatingIdleOpacity}%`;
      saveStore();
      updateFloatingButton();
    });
    root.querySelector('#nnwb-import-file')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) importBackup(f);
    });
  }

  function init() {
    pullAppearanceFromShared(true);
    injectStyles();
    applyCustomFontAndCss();
    if (state.store.fontPreset === 'local') loadLocalFontFromDb();

    // 宁宁全家桶共享中枢实时同步监听（外观 / 皮肤 / 悬浮球）
    const onSuiteSync = (ev) => {
      const d = ev && ev.detail ? ev.detail : {};
      if (d.source === SUITE_PLUGIN_ID) return;
      if (d.section === 'all') {
        reloadStoreFromLocalStorage();
      }
      if (d.section === 'appearance' || d.section === 'all') {
        if (pullAppearanceFromShared(false)) {
          const r = DOC.getElementById(ROOT_ID);
          applyGlassCustomStyle(r);
          if (r) renderModalContent(true);
        }
        if (isSharedUfoOwner() && !ufoSliderDragging && DOC.getElementById(SHARED_UFO_PANEL_ID)) {
          renderSharedUfoPanel();
        }
      }
      if (d.section === 'fab' || d.section === 'all') {
        updateFloatingButton(false);
      }
      if (d.section === 'ufo' || d.section === 'ufo-owner-released' || d.section === 'all') {
        syncSharedUfo();
        mountEntryButtons();
        if (DOC.getElementById(ROOT_ID)) renderModalContent(true);
        if (isSharedUfoOwner() && !ufoSliderDragging && DOC.getElementById(SHARED_UFO_PANEL_ID)) {
          renderSharedUfoPanel();
        }
      }
      if (d.section === 'scenes' || d.section === 'all') {
        if (isSharedUfoOwner() && !ufoSliderDragging && DOC.getElementById(SHARED_UFO_PANEL_ID)) {
          renderSharedUfoPanel();
        }
      }
      if (d.section === 'snippets' || d.section === 'all') {
        if (DOC.getElementById(ROOT_ID)) renderModalContent(true);
      }
    };
    const onSuiteStorage = (ev) => {
      if (ev && ev.key === SHARED_APPEARANCE_KEY) {
        onSuiteSync({ detail: { source: '__storage__', section: 'appearance' } });
      } else if (ev && ev.key === SHARED_UFO_KEY) {
        onSuiteSync({ detail: { source: '__storage__', section: 'ufo' } });
      } else if (ev && ev.key === SHARED_SCENES_KEY) {
        onSuiteSync({ detail: { source: '__storage__', section: 'scenes' } });
      } else if (ev && ev.key === SHARED_SNIPPETS_KEY) {
        onSuiteSync({ detail: { source: '__storage__', section: 'snippets' } });
      }
    };
    WIN.addEventListener(SHARED_SUITE_EVENT, onSuiteSync);
    WIN.addEventListener('storage', onSuiteStorage);

    // 宁宁全家桶公共字体库实时跨插件同步监听
    const handleSharedFontSync = async (detail) => {
      if (detail && detail.source === PLUGIN_SOURCE_ID) return;
      await refreshSharedFontList();
      if (state.store.syncSharedFont === true && detail && detail.syncActive === true) {
        if (!detail.id) {
          state.store.fontPreset = 'default';
          state.store.localFontId = '';
          saveStore();
          applyCustomFontAndCss();
        } else if (state.sharedFonts.some((x) => x.id === detail.id)) {
          state.store.fontPreset = 'local';
          state.store.localFontId = detail.id;
          saveStore();
          await loadSharedFontById(detail.id);
        }
      }
      if (DOC.getElementById(ROOT_ID)) renderModalContent(true);
    };
    const onSharedFontCustomEvent = (ev) => handleSharedFontSync(ev && ev.detail ? ev.detail : {});
    const onSharedFontStorageEvent = (ev) => {
      if (ev && ev.key === SHARED_FONT_ACTIVE_KEY && state.store.syncSharedFont === true) {
        const meta = readSharedActiveFontMeta();
        handleSharedFontSync({ syncActive: true, id: meta ? meta.id : '' });
      }
    };
    WIN.addEventListener(SHARED_FONT_SYNC_EVENT, onSharedFontCustomEvent);
    WIN.addEventListener('storage', onSharedFontStorageEvent);
    mountEntryButtons();
    syncSharedUfo();

    let retries = 0;
    const timer = setInterval(() => {
      retries++;
      const needWand = state.store.buttons.wand && !DOC.getElementById(WAND_BTN_ID);
      const needExt = state.store.buttons.extension && !DOC.getElementById(EXT_PANEL_ID);
      if (needWand || needExt) mountEntryButtons();
      if ((!needWand && !needExt) || retries >= 15) clearInterval(timer);
    }, 800);

    WIN.addEventListener('resize', updateFloatingButton);

    // 监听发消息事件，轻量记录「上次聊天使用的条目」快照（不自动修改任何开关）
    let boundEvSrc = null;
    let boundSentEv = null;
    const onMessageSent = () => {
      captureLastChatSnapshotForActiveBooks();
    };
    try {
      const ctx = getSTContext();
      const evSrc = ctx?.eventSource || WIN.eventSource;
      const evTypes = ctx?.eventTypes || WIN.event_types || {};
      if (evSrc && typeof evSrc.on === 'function') {
        const sentEv = evTypes.MESSAGE_SENT || 'message_sent';
        boundEvSrc = evSrc;
        boundSentEv = sentEv;
        evSrc.on(sentEv, onMessageSent);
      }
    } catch {
      // ignore
    }

    const onResizeFab = () => {
      updateFloatingButton(true);
      const ufoFab = DOC.getElementById(SHARED_UFO_FAB_ID);
      if (ufoFab) applyUfoFabGeometry(ufoFab);
    };
    WIN.removeEventListener('resize', updateFloatingButton);
    WIN.addEventListener('resize', onResizeFab);

    const cleanup = () => {
      try { abortActiveAiKeyGeneration(); } catch {}
      try { clearInterval(timer); } catch {}
      try { clearTimeout(inlineSaveTimer); } catch {}
      try { clearTimeout(floatIdleTimer); } catch {}
      try { clearTimeout(ufoIdleTimer); } catch {}
      try { if (typeof activeDragCleanup === 'function') activeDragCleanup(); } catch {}
      try { WIN.removeEventListener('resize', onResizeFab); } catch {}
      try { WIN.removeEventListener(SHARED_SUITE_EVENT, onSuiteSync); } catch {}
      try { WIN.removeEventListener('storage', onSuiteStorage); } catch {}
      try { WIN.removeEventListener(SHARED_FONT_SYNC_EVENT, onSharedFontCustomEvent); } catch {}
      try { WIN.removeEventListener('storage', onSharedFontStorageEvent); } catch {}
      try { WIN.removeEventListener('beforeunload', cleanup); } catch {}
      try { WIN.removeEventListener('pagehide', cleanup); } catch {}
      try {
        if (boundEvSrc && boundSentEv && typeof boundEvSrc.off === 'function') {
          boundEvSrc.off(boundSentEv, onMessageSent);
        } else if (boundEvSrc && boundSentEv && typeof boundEvSrc.removeListener === 'function') {
          boundEvSrc.removeListener(boundSentEv, onMessageSent);
        }
      } catch {}
      try { unregisterFabSlot(); } catch {}
      if (state.localFontObjectUrl) {
        try { (WIN.URL || URL).revokeObjectURL(state.localFontObjectUrl); } catch {}
        state.localFontObjectUrl = '';
      }
      [ROOT_ID, WAND_BTN_ID, EXT_PANEL_ID, FLOAT_BTN_ID].forEach((id) => {
        try { DOC.getElementById(id)?.remove(); } catch {}
      });
      const wasUfoOwner = isSharedUfoOwner();
      const otherNingAlive =
        typeof WIN.__NNPR_CLEANUP__ === 'function' ||
        typeof WIN.__NNPS_CLEANUP__ === 'function' ||
        typeof WIN.__NNCH_CLEANUP__ === 'function';
      closeCustomSelectSheet();
      disconnectSelectObserver();
      closeSharedUfoMiniMenu();
      try { DOC.getElementById(SHARED_UFO_STYLE_ID)?.remove(); } catch {}
      if (wasUfoOwner || !otherNingAlive) {
        [SHARED_UFO_FAB_ID, SHARED_UFO_PANEL_ID, SHARED_UFO_MINI_ID].forEach((id) => {
          try { DOC.getElementById(id)?.remove(); } catch {}
        });
        if (wasUfoOwner && otherNingAlive) {
          broadcastSuiteSync('ufo-owner-released');
        }
      }
    };
    WIN.__NNWB_CLEANUP__ = cleanup;
    WIN.addEventListener('beforeunload', cleanup);
    WIN.addEventListener('pagehide', cleanup);

    // 对外暴露轻量联动桥（供宁宁人设工坊等插件可选调用）
    WIN.__NNWB_OPEN__ = openModal;
    WIN.__NNWB_BRIDGE__ = {
      version: VERSION,
      open: (view = 'home') => openModal(view),
      openBook: async (bookName, tab = 'entries') => {
        if (!bookName) {
          openModal('home');
          return;
        }
        ensureModalShell();
        state.isOpen = true;
        refreshBooksLite();
        await openBook(bookName, ['presets', 'entries', 'replace'].includes(tab) ? tab : 'entries');
      },
      createFolderWithEntries: (bookName, folderName, uids, exclusive = false) => {
        if (!bookName || !Array.isArray(uids) || uids.length === 0) return false;
        const bookData = getBookData(bookName);
        const uidSet = new Set(uids.map(Number));
        bookData.folders.forEach((f) => {
          if (Array.isArray(f.uids)) f.uids = f.uids.filter((id) => !uidSet.has(id));
        });
        bookData.folders.push({
          id: 'f_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
          name: String(folderName || '新建分组').trim(),
          exclusive: Boolean(exclusive),
          uids: Array.from(uidSet),
          collapsed: false,
          muted: false,
          savedStates: {},
        });
        saveStore();
        if (state.isOpen && state.currentBook === bookName) renderModalContent(true);
        return true;
      },
      getSceneOptions: () => {
        const ss = state.store.suiteSnapshots || { chats: {}, chars: {}, scenes: [] };
        const gps = getGlobalPresets();
        const { chatKey, charKey } = getCurrentChatContextInfo();
        return {
          globalPresets: gps.map((g) => ({
            id: g.id,
            name: g.name,
            updatedAt: g.updatedAt || 0,
            bookCount: g.books ? Object.keys(g.books).length : 0,
          })),
          scenes: (ss.scenes || []).map((s) => ({
            id: s.id,
            name: s.name,
            updatedAt: s.updatedAt || 0,
            bookCount: s.books ? Object.keys(s.books).length : 0,
          })),
          currentChatKey: chatKey,
          hasChatSnap: Boolean(chatKey && ss.chats && ss.chats[chatKey]),
          currentCharKey: charKey,
          hasCharSnap: Boolean(charKey && ss.chars && ss.chars[charKey]),
        };
      },
      applySceneBinding: async ({ wbSceneId, silentConfirm = true } = {}) => {
        if (!wbSceneId) return false;
        refreshBooksLite();
        if (state.allNames.length === 0) {
          notify('未能读取到世界书列表，已中止切换以保护全局世界书', 'error');
          return false;
        }
        if (typeof wbSceneId === 'string' && wbSceneId.startsWith('gp:')) {
          return await applyGlobalPreset(wbSceneId.slice(3), { silent: Boolean(silentConfirm) });
        }
        const ss = state.store.suiteSnapshots || { chats: {}, chars: {}, scenes: [] };
        const target = (ss.scenes || []).find((s) => s.id === wbSceneId);
        if (!target) {
          notify('未找到对应的世界书跨书套装', 'warning');
          return false;
        }
        return await restoreSuiteSnapshot(target, target.name, {
          forceGlobal: true,
          respectLocked: true,
          silentConfirm: Boolean(silentConfirm),
        });
      },
      captureChatStateSnapshot: async () => {
        await flushEntryPatches();
        await WB.waitForAllWrites();
        refreshBooksLite();
        const globalBooks = WB.getGlobalNames().slice();
        const userBooks = state.activeUserBook ? [state.activeUserBook] : [];
        const activeSet = new Set([
          ...globalBooks,
          ...WB.getCurrentCharBooks(),
          ...userBooks,
          ...(Array.isArray(state.currentChatBooks) ? state.currentChatBooks : []),
        ]);
        try {
          const th = getTH();
          if (typeof th.getChatWorldbookName === 'function') {
            const chatWb = th.getChatWorldbookName('current');
            if (chatWb) activeSet.add(chatWb);
          }
        } catch {
          // ignore
        }
        try {
          const ctx = getSTContext();
          const chatMeta = ctx?.chatMetadata || ctx?.chat_metadata || WIN.chat_metadata || {};
          if (typeof chatMeta?.world_info === 'string' && chatMeta.world_info) {
            activeSet.add(chatMeta.world_info);
          }
        } catch {
          // ignore
        }
        const books = {};
        for (const bName of activeSet) {
          try {
            const entries = await WB.getEntries(bName);
            const enabled = entries.filter((e) => Boolean(e.enabled));
            books[bName] = {
              enabledUids: enabled.map((e) => e.uid),
              enabledNames: enabled.map((e) => String(e.name || `(UID ${e.uid})`)),
              total: entries.length,
            };
          } catch {
            // skip unreadable book
          }
        }
        return { globalBooks, userBooks, books, capturedAt: Date.now() };
      },
      applyChatStateSnapshot: async (snap) => {
        await flushEntryPatches();
        await WB.waitForAllWrites();
        refreshBooksLite();
        const allSet = new Set(WB.getAllNames());
        if (allSet.size === 0) {
          return { restoredGlobal: false, restoredBooks: 0, skippedBooks: [] };
        }
        let restoredGlobal = false;
        if (Array.isArray(snap?.globalBooks) && snap.globalBooks.length > 0) {
          const validGlobals = snap.globalBooks.filter((b) => allSet.has(b));
          if (validGlobals.length > 0) {
            try {
              restoredGlobal = Boolean(await WB.setGlobalNames(validGlobals));
            } catch {
              restoredGlobal = false;
            }
          }
        }
        let restoredBooks = 0;
        const skippedBooks = [];
        let folderTouched = false;
        const booksMap = snap && typeof snap.books === 'object' && snap.books ? snap.books : {};
        for (const [bookName, info] of Object.entries(booksMap)) {
          if (!allSet.has(bookName) || !info || !Array.isArray(info.enabledUids)) {
            skippedBooks.push(bookName);
            continue;
          }
          const bookData = getBookData(bookName);
          const lockedSet = new Set(bookData.lockedUids || []);
          const targetSet = new Set(info.enabledUids.map(Number));
          try {
            let finalList = null;
            await WB.updateEntries(bookName, (list) => {
              const mapped = (Array.isArray(list) ? list : []).map((e) => {
                if (lockedSet.has(e.uid) && e.enabled) return e;
                const want = targetSet.has(Number(e.uid));
                return Boolean(e.enabled) === want ? e : { ...e, enabled: want };
              });
              finalList = enforceExclusiveFolders(bookName, mapped, info.enabledUids).entries;
              return finalList;
            });
            if (Array.isArray(finalList) && Array.isArray(bookData.folders) && bookData.folders.length > 0) {
              const enabledMap = new Map(finalList.map((e) => [e.uid, Boolean(e.enabled)]));
              for (const f of bookData.folders) {
                const uids = Array.isArray(f.uids) ? f.uids.filter((id) => enabledMap.has(id)) : [];
                if (uids.length === 0) continue;
                const anyOn = uids.some((id) => enabledMap.get(id));
                const nextMuted = !anyOn;
                if (Boolean(f.muted) !== nextMuted || (f.savedStates && Object.keys(f.savedStates).length > 0)) {
                  f.muted = nextMuted;
                  f.savedStates = {};
                  folderTouched = true;
                }
              }
            }
            restoredBooks++;
          } catch {
            skippedBooks.push(bookName);
          }
        }
        if (folderTouched) saveStore();
        refreshBooksLite();
        if (state.isOpen) {
          if (state.view === 'book' && state.currentBook) await refreshCurrentBook(true);
          else renderModalContent(true);
        }
        return { restoredGlobal, restoredBooks, skippedBooks };
      },
      refresh: () => {
        refreshBooksLite();
        if (state.isOpen) {
          if (state.view === 'book' && state.currentBook) refreshCurrentBook(true);
          else renderModalContent(true);
        }
      },
    };
  }

  init();
})();