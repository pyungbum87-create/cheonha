// 한국어 / 中文 문구표. 화면 글자는 모두 여기서만 가져온다.
const T = {
  ko: {
    title: '징거미새우 실내 낚시터', tagline: '찌를 보고 기다렸다가, 대를 들어 올리는 순간의 손맛.',
    help1: '화면을 <b>누른 채 위로 끌면</b> 대가 들립니다. 좌우로 끌면 옆으로.',
    help2: '칠성찌가 <b>천천히 잠기고 멈춰 있을 때</b> 빠르게 들어 올리세요.',
    help3: "순간 '톡' 잠겼다 바로 뜨는 건 <b>줄 스침</b>일 수 있어요.",
    help4: '무거울수록 대가 묵직하게 휩니다. 천천히 계속 들어 올리면 살림망에 넣어요. 확대: 휠 / 두 손가락.',
    start: '낚시 시작', easy: '초급', normal: '중급', hard: '고급',
    time: '남은 시간', count: '마릿수', weight: '무게', rebait: '미끼 끼우기', bait: '미끼', hooks: '바늘', spot: '자리',
    menuDiff: '난이도 (물 탁도·찌 흔들림)', menuSound: '소리', amb: '환경음', sfx: '효과음', menuRec: '기록', best: '최대어', tickets: '추첨권', ea: '장',
    recent: '최근 포획', prizes: '경품 보관함', none: '아직 없음', fullscreen: '전체 화면', close: '닫기', lang: '언어',
    single: '외바늘', doubleHook: '쌍바늘', baitPick: '미끼 고르기', spotPick: '낚시 자리', moving: '자리 옮기는 중…',
    firstHint: '화면을 누르고 있으면 대가 따라 움직여요', baiting: '미끼를 끼우는 중…', rebaitNow: '미끼를 다시 끼우세요',
    missNone: '헛챔질 — 입질이 없었어요', missBrush: '헛챔질 — 줄 스침이었어요', missEarly: '헛챔질 — 너무 빨랐어요', missLate: '헛챔질 — 아깝게 빠졌어요',
    lostPull: '당기는 중에 바늘이 빠졌어요', lostAir: '공중에서 털렸어요', lostSlack: '줄이 느슨해져서 빠졌어요', lostHard: '너무 세게 당겨서 털렸어요', lostSurface: '수면에서 떨어졌어요',
    stolenGuide: '미끼가 털린 것 같아요 (초급 안내)', guideNow: '지금 들어 올리세요', heavy: '묵직하다!',
    caught: '포획', stOpen: '💰 지금까지 정산 보기', stTitleNow: '지금까지 정산 (진행 중)', stTitleEnd: '{m}분 정산', stTime: '이용 시간', stFee: '이용료 ({m}분)', stFree: '무료', stCatch: '잡은 생물 가치', stPrize: '받은 경품', stNet: '이번 판 손익', stGreat: '오늘은 제대로 건졌어요! 🎉', stEven: '본전은 건졌어요', stLoss: '다음 시간엔 만회해 봐요', stDex: '도감 새로', stDouble: '더블히트', stBalance: '내 포인트', stPending: '정산 전', stNext: '다음 시간 고르기', stStarted: '{m}분 시작! 이용료 {fee}P', ssTitle: '낚시 시작', ssLater: '닫기 (나중에 시작)', ssIdle: '▶ 낚시 시작', ssIdleToast: '이용 시간이 없어 입질이 없어요. 위쪽 ▶ 낚시 시작을 누르세요', ssTime: '시간 고르기', ssStart: '{m}분 시작 (-{fee}P)', ssLack: '포인트가 모자라요. 아래에서 충전하세요', ssCharge: '포인트 충전', ssCustom: '직접 입력 (P)', ssChargeBtn: '충전', ssRequest: '충전 요청', ssLocalNote: '혼자 할 때는 내 기기에 바로 충전돼요(가상 포인트).', ssRemoteNote: '가족 대결 서버에 연결 중이라 사장님(관리자)이 승인해야 충전돼요.', ssCharged: '{n}P 충전됐어요', ssRequested: '{n}P 충전을 요청했어요. 승인되면 들어와요', ssFail: '충전하지 못했어요(연결 확인)', ssPending: '승인 대기 {n}P', led_charge: '충전', led_fee: '이용료', led_settle: '정산', led_adjust: '관리자 조정', led_service: '사장님 서비스', dexKing: '👑 왕새우', stScale: '살림망 계량(전자저울)', stStartedFree: '{m}분 낚시 시작! (무료)', ssStartFree: '{m}분 시작 (무료)', ssFree: '지금은 무료 플레이예요 — 충전 없이 바로 낚시할 수 있어요.', freeTag: '무료', unhookTap: '톡 눌러 바늘 빼기', unhookHold: '크네요! 눌러서 몸통 잡기 → 한 번 더 눌러 바늘 빼기', depth: '수심', auto: '자동', onBottom: '바닥', depthTitle: '수심·찌맞춤(调漂)', hookGap: '바늘~바닥', exposedBeads: '찌 노출', beadUnit: '목', baitLeft: '미끼 남음', baitSize: '미끼 크기', sizeS: '작게', sizeM: '보통', sizeL: '크게', depthHelp: '▲는 미끼를 바닥에서 띄우고, ▼는 내려 바닥에 눕혀요. 바닥 위 1~2cm가 가장 잘 물어요. 자리를 옮기면 바닥 높이가 달라져요. 큰 미끼는 입질이 줄지만 큰 놈이 잘 물어요.', weighed: '묵직해요(秤虾) — 지금 채면 잘 걸려요!', scared: '너무 세게 당겨 새우가 미끼를 놓고 갔어요', baitGone: '미끼가 다 풀렸어요 — 다시 끼우세요', stockSoon: '직원이 양동이를 들고 와요 — 放虾(방류) 시작!', stockNow: '새우를 풀었어요! 몇 분 동안 입질이 잦아져요', teaseHint: '찌를 보며 대를 살살 움직이면(逗虾) 새우가 관심을 보여요', dexKingHint: '150g 넘는 징거미새우를 낚으면 등록돼요', stSvc: '사장님 서비스 (연속 손해 보상)', stComp: '이번 판은 보상판이에요 — 큰 새우가 잘 물어요', stFreeHour: '시간 +60분', stNote: '게임 안의 가상 포인트입니다. 돈·실물로 바꿀 수 없어요. 생물 가치는 게임 정산 단가(징거미새우 500g당 5P).', resetOpen: '기록 초기화', resetAsk: '이번 판만 새로 시작할까요, 아니면 도감·경품까지 전부 지울까요?', resetRound: '이번 판 새로 시작 (마릿수·무게·시간)', resetAll: '전부 지우기 (도감·경품·추첨권 포함)', resetSure: '정말 지울까요? 한 번 더 누르세요', resetDone: '새 판을 시작했어요', cancel: '취소', openVs: '👨‍👩‍👧 가족 대결', vsTitle: '가족 대결', vsServer: '서버 주소 (cpolar 주소, 비우면 지금 주소)', vsName: '내 이름', vsRoom: '방 이름', vsJoin: '입장', vsHelp: '사장님 집 PC에서 대결 서버를 켜고 cpolar 주소를 공유하세요. 같은 방 이름이면 같이 겨룹니다.', vsOnline: '연결됨', vsConnecting: '연결 중…', vsStart: '대결 시작', vsStop: '대결 끝내기', vsLeave: '나가기', vsMin: '분', vsWaitHost: '방장이 시작하면 바로 시작돼요', vsRunning: '대결 중! 총 무게가 많은 사람이 이겨요', vsCount: '3초 뒤 대결 시작!', vsGo: '대결 시작! 많이 낚으세요', vsEnded: '대결 끝', vsLobby: '대기 중', vsReward: '참가 보상: 추첨권 1장 (1등은 1장 더)', vsErr_full: '방이 가득 찼어요(최대 8명)', ticketGot: '{why} — 추첨권 +{n}', ticketSingle: '한 마리 {w}g 이상', ticketTotal: '누적 {w}g 달성', ticketTime: '15분 낚시 보너스', feedLine: '{who} 님이 {what} {w} 낚음!', feedMe: '내가 {what} {w} 낚음!', me: '나', net: '살림망', netTitle: '내 살림망', netClose: '다시 물에 넣기', netTotal: '마리', netBest: '최대', netEmpty: '아직 잡은 게 없어요', tapNext: '화면을 누르면 살림망에 넣기', prizeShrimp: '경품 새우!', double: '더블히트!', doubleBonus: '쌍바늘 더블히트 — 추첨권 +1', hourDone: '이용 시간 완료! 경품 추첨권 1장',
    tagRed: '빨간 케이블타이', tagBlue: '파란 케이블타이', tagYellow: '노란 케이블타이', tagGreen: '초록 케이블타이',
    lotteryTitle: '경품 추첨', draw: '뽑기', lotteryNote: '게임 안의 가상 경품입니다. 현금·실물로 바꿀 수 없어요. 꽝 없음.', freeHourAdded: '낚시 시간 60분이 추가됐어요',
    dexTitle: '도감', dexSpecies: '생물', dexPrizes: '경품', dexCount: '포획', dexFirst: '첫 포획', dexUnknown: '아직 못 잡았어요', openLottery: '경품 추첨', openDex: '도감',
    przWatermelon: '수박 1통', przDrinks: '음료수 2병', przFruitBox: '과일 상자', przFree: '무료 낚시 1시간',
  },
  zh: {
    title: '罗氏沼虾 室内钓虾场', tagline: '盯着浮漂等待，提竿那一瞬间的手感。',
    help1: '<b>按住屏幕向上拖</b>即可提竿，左右拖动可横向带竿。',
    help2: '七星漂<b>慢慢下沉并停稳时</b>，快速提竿。',
    help3: '一下猛沉又马上浮起，可能是<b>撞线</b>。',
    help4: '越重竿子弯得越厉害。持续慢慢提起即可放进虾护。放大：滚轮 / 双指。',
    start: '开始钓虾', easy: '初级', normal: '中级', hard: '高级',
    time: '剩余时间', count: '尾数', weight: '重量', rebait: '挂饵', bait: '饵料', hooks: '钩', spot: '钓位',
    menuDiff: '难度（浑浊度·浮漂晃动）', menuSound: '声音', amb: '环境音', sfx: '音效', menuRec: '记录', best: '最大', tickets: '抽奖券', ea: '张',
    recent: '最近渔获', prizes: '奖品箱', none: '暂无', fullscreen: '全屏', close: '关闭', lang: '语言',
    single: '单钩', doubleHook: '双钩', baitPick: '选择饵料', spotPick: '选择钓位', moving: '换钓位中…',
    firstHint: '按住屏幕，鱼竿会跟着动', baiting: '正在挂饵…', rebaitNow: '请重新挂饵',
    missNone: '空竿 — 没有口', missBrush: '空竿 — 是撞线', missEarly: '空竿 — 提早了', missLate: '空竿 — 可惜脱钩了',
    lostPull: '拉的时候脱钩了', lostAir: '在空中甩掉了', lostSlack: '线松了，跑掉了', lostHard: '拉太猛，豁口了', lostSurface: '出水时掉了',
    stolenGuide: '饵好像被吃掉了（初级提示）', guideNow: '现在提竿', heavy: '好沉！',
    caught: '上鱼', stOpen: '💰 查看目前结算', stTitleNow: '目前结算（进行中）', stTitleEnd: '{m}分钟结算', stTime: '钓鱼时间', stFee: '钓费（{m}分钟）', stFree: '免费', stCatch: '渔获价值', stPrize: '获得奖品', stNet: '本场收益', stGreat: '今天钓回本还赚了！🎉', stEven: '回本啦', stLoss: '下个小时再接再厉', stDex: '图鉴新增', stDouble: '双飞', stBalance: '我的积分', stPending: '未结算', stNext: '选择下一场时间', stStarted: '{m}分钟开始！钓费{fee}P', ssTitle: '开始钓虾', ssLater: '关闭（稍后开始）', ssIdle: '▶ 开始钓虾', ssIdleToast: '没有钓鱼时间，不会有咬钩。请点上方 ▶ 开始钓虾', ssTime: '选择时间', ssStart: '开始{m}分钟（-{fee}P）', ssLack: '积分不够，请在下面充值', ssCharge: '积分充值', ssCustom: '自己输入（P）', ssChargeBtn: '充值', ssRequest: '申请充值', ssLocalNote: '一个人玩时直接充到本机（虚拟积分）。', ssRemoteNote: '已连接家庭对战服务器，需要老板（管理员）批准才到账。', ssCharged: '已充值{n}P', ssRequested: '已申请充值{n}P，批准后到账', ssFail: '充值失败（请检查连接）', ssPending: '待批准 {n}P', led_charge: '充值', led_fee: '钓费', led_settle: '结算', led_adjust: '管理员调整', led_service: '老板回馈', dexKing: '👑 巨型罗氏虾', stScale: '鱼护过秤（电子秤）', stStartedFree: '{m}分钟开钓！（免费）', ssStartFree: '开始{m}分钟（免费）', ssFree: '现在免费畅玩——不用充值，直接开钓。', freeTag: '免费', unhookTap: '点一下摘钩', unhookHold: '个头大！先点一下按住虾身，再点一下摘钩', depth: '调漂', auto: '自动', onBottom: '到底', depthTitle: '测深·调漂', hookGap: '钩离底', exposedBeads: '露漂', beadUnit: '目', baitLeft: '饵剩', baitSize: '饵大小', sizeS: '小', sizeM: '中', sizeL: '大', depthHelp: '▲把饵提离底，▼放低躺底。离底1~2厘米最好咬。换钓位后底的深浅会变。大饵口少但容易上大虾。', weighed: '有分量（秤虾）—— 现在提竿容易中！', scared: '拉太猛，虾松口跑了', baitGone: '饵泡没了 —— 重新上饵', stockSoon: '老板提着桶来了 — 放虾啦！', stockNow: '新虾下塘！接下来几分钟口多', teaseHint: '看漂时轻轻逗一逗竿，虾会更感兴趣', dexKingHint: '钓到150g以上的罗氏虾就能登记', stSvc: '老板回馈（连续亏损补偿）', stComp: '这一场是回馈场 — 大虾更容易上钩', stFreeHour: '时间+60分钟', stNote: '游戏内虚拟积分，不能兑换现金或实物。渔获价值按游戏结算价（罗氏虾每斤5P）。', resetOpen: '重置记录', resetAsk: '只重新开始这一局，还是连图鉴、奖品一起全部清除？', resetRound: '重新开始这一局（尾数·重量·时间）', resetAll: '全部清除（含图鉴·奖品·抽奖券）', resetSure: '确定清除吗？再按一次', resetDone: '已开始新的一局', cancel: '取消', openVs: '👨‍👩‍👧 家庭对战', vsTitle: '家庭对战', vsServer: '服务器地址（cpolar地址，留空=当前地址）', vsName: '我的名字', vsRoom: '房间名', vsJoin: '进入', vsHelp: '在家里电脑上打开对战服务器，把cpolar地址发给大家。房间名相同就一起比赛。', vsOnline: '已连接', vsConnecting: '连接中…', vsStart: '开始对战', vsStop: '结束对战', vsLeave: '退出', vsMin: '分钟', vsWaitHost: '房主开始后马上开始', vsRunning: '对战中！总重量多的人获胜', vsCount: '3秒后开始！', vsGo: '开始！多钓几只', vsEnded: '对战结束', vsLobby: '等待中', vsReward: '参赛奖励：抽奖券1张（第一名再加1张）', vsErr_full: '房间已满（最多8人）', ticketGot: '{why} — 抽奖券 +{n}', ticketSingle: '单只{w}g以上', ticketTotal: '累计{w}g', ticketTime: '钓鱼15分钟奖励', feedLine: '{who} 钓到 {what} {w}！', feedMe: '我钓到 {what} {w}！', me: '我', net: '鱼护', netTitle: '我的鱼护', netClose: '放回水里', netTotal: '尾', netBest: '最大', netEmpty: '还没有渔获', tapNext: '点击屏幕放入鱼护', prizeShrimp: '奖品虾！', double: '双飞！', doubleBonus: '双钩双飞 — 抽奖券 +1', hourDone: '钓满1小时！获得抽奖券1张',
    tagRed: '红色扎带', tagBlue: '蓝色扎带', tagYellow: '黄色扎带', tagGreen: '绿色扎带',
    lotteryTitle: '抽奖', draw: '抽一张', lotteryNote: '游戏内虚拟奖品，不能兑换现金或实物。没有空签。', freeHourAdded: '钓鱼时间增加60分钟',
    dexTitle: '图鉴', dexSpecies: '生物', dexPrizes: '奖品', dexCount: '捕获', dexFirst: '首次捕获', dexUnknown: '还没钓到', openLottery: '抽奖', openDex: '图鉴',
    przWatermelon: '西瓜1个', przDrinks: '饮料2瓶', przFruitBox: '水果箱', przFree: '免费钓1小时',
  },
};

let lang = 'ko';
try { lang = localStorage.getItem('dahuxia.lang') || (navigator.language?.startsWith('zh') ? 'zh' : 'ko'); } catch { /* */ }

export const i18n = {
  get lang() { return lang; },
  set(l) { lang = l; try { localStorage.setItem('dahuxia.lang', l); } catch { /* */ } this.apply(); },
  t(k) { return T[lang][k] ?? T.ko[k] ?? k; },
  // 이름이 {ko, zh} 객체인 데이터(미끼·어종)
  n(obj) { return obj?.[lang] ?? obj?.ko ?? ''; },
  apply(root = document) {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'ko';
    for (const el of root.querySelectorAll('[data-t]')) el.innerHTML = this.t(el.dataset.t);
  },
};
export const t = (k) => i18n.t(k);
