/* ---------- 이야기(캠페인 15장): 기록 = 한국민족문화대백과사전 등에서 확인, 각색·전승은 따로 표시 ---------- */
const CAMPAIGN = [
  { k: 'anyung', no: 1, title: '안융진의 화살', when: '993년', who: '대도수 · 유방', ready: true, url: 'https://claude.ai/artifact/F2jkPcnqVWoGvx9kwC5UTa',
    body: ['거란 장수 소손녕이 80만 대군이라 큰소리치며 쳐들어와 고려에 항복을 요구했다.', '청천강 가의 안융진을 치던 거란군은 중랑장 대도수와 낭장 유방에게 막혀 더 나아가지 못했다.'],
    tags: [['기록', '안융진에서 대도수·유방이 거란군을 막음'], ['기록상 숫자', '거란이 내세운 80만(실제는 훨씬 적었을 것으로 봄)'], ['연출', '성 모양·병력·공격 방향']],
    after: '안융진에서 막힌 소손녕은 싸움 대신 항복만 재촉했다. 이때 서희가 거란 진영으로 간다.' },
  { k: 'seohui', no: 2, title: '서희의 담판', when: '993년', who: '서희', ready: true, url: 'https://claude.ai/artifact/AN2etwC13y2L5yVSPxbniy',
    body: ['서희는 홀로 거란 진영에 들어가 소손녕과 마주 앉았다.', '고려가 고구려를 이은 나라임을 내세우고, 여진을 몰아내면 거란과 오갈 수 있다고 말해 군사를 물리게 했다.'],
    tags: [['기록', '담판으로 거란군이 물러나고 이듬해부터 강동 6주를 얻음'], ['게임', '전투 대신 말로 겨루는 장']],
    after: '17년 뒤, 거란 황제가 직접 40만 대군을 이끌고 다시 압록강을 건넌다.' },
  { k: 'hh1', no: 3, title: '흥화진을 지켜라', when: '1010년 11월', who: '양규', ready: true, url: 'https://claude.ai/artifact/YWhhybhgWLAGNJnWa4oqF1',
    body: ['거란 황제 성종이 직접 대군을 이끌고 압록강을 건너 흥화진을 에워쌌다.', '도순검사 양규는 진사 정성 등과 함께 성을 굳게 지키며 항복하라는 권유를 물리쳤다.'],
    tags: [['기록', '흥화진 포위와 항복 거절'], ['기록상 숫자', '거란군 40만'], ['연출', '성 모양·공격 방향·병력']],
    after: '흥화진을 넘지 못한 거란군은 강조의 군대가 지키는 통주로 향했다.' },
  { k: 'samsu', no: 4, title: '삼수채의 강조', when: '1010년 11월', who: '강조', ready: true, url: 'https://claude.ai/artifact/UFC2xD5qiwtr7Ad3iSo8B3',
    body: ['흥화진을 넘지 못한 거란군은 강조가 지키는 통주로 향했다.', '강조는 성 앞 삼수채에 진을 치고 처음에는 잇달아 이겼으나, 적을 얕보다 기습을 받아 크게 졌다.'],
    tags: [['기록', '삼수채에서 강조의 군대가 크게 짐'], ['게임', '기록과 다른 결말을 만들 수 있는 장']],
    after: '강조는 사로잡혔다. 그러나 통주성은 아직 문을 닫고 버티고 있었다.' },
  { k: 'tongju', no: 5, title: '통주성의 문', when: '1010년 12월', who: '최질 · 홍숙', ready: true, url: 'https://claude.ai/artifact/8CPAZhn1hTRbfJf85hRMVC',
    body: ['삼수채의 승리에 들뜬 거란군이 통주성으로 몰려왔다.', '중랑장 최질과 홍숙 등은 성문을 굳게 닫고 끝까지 성을 지켜 냈다.'],
    tags: [['기록', '통주성이 함락되지 않아 거란군의 뒷길을 막음'], ['연출', '성 모양·병력']],
    after: '통주를 비켜 내려간 거란군은 곽주를 차지하고 남쪽으로 나아갔다.' },
  { k: 'gwakju', no: 6, title: '곽주성 탈환', when: '1010년 겨울', who: '양규', ready: true, url: 'https://claude.ai/artifact/KUJutJ1aV69z2cwtNEx2pR',
    body: ['흥화진을 포기한 거란군은 남쪽으로 내려가며 곽주성을 차지하고 군사를 남겨 두었다.', '양규는 흥화진의 700여 명에 통주에서 모은 1,000여 명을 더해 곽주로 향했다. 성 안에는 거란군 약 6,000명과 붙잡힌 백성들이 있다.'],
    tags: [['기록', '700+1,000명으로 거란군 약 6,000명을 쳐 성을 되찾고 백성 약 7,000명을 통주로 옮김'], ['각색', '밤 기습·성문·사다리 장면은 게임 연출']],
    after: '곽주를 되찾은 양규는 물러가는 거란군을 따라가며 붙잡혀 가는 백성을 구하기로 한다.' },
  { k: 'bogeup', no: 7, title: '외전 · 보급대를 끊어라', when: '1010년 겨울', who: '양규', ready: true, url: 'https://claude.ai/artifact/CReK6ciU9ehG6uPt2duLUT',
    body: ['남쪽으로 내려간 거란군은 먹을 것을 수레에 실어 날랐다.', '밤길을 지나는 보급 행렬을 길옆에서 덮쳐 수레를 불태운다.'],
    tags: [['게임', '기록에 없는 외전 · 작은 싸움'], ['연출', '행렬·수레·병력']],
    after: '거란군은 끝내 개경까지 내려갔고, 서경에서는 항복하자는 말이 나오고 있었다.' },
  { k: 'seogyeong', no: 8, title: '서경을 지켜라', when: '1010년 12월', who: '지채문 · 탁사정', ready: true, url: 'https://claude.ai/artifact/FQshtwYKZm2q3oogjpexeH',
    body: ['거란이 서경에 항복을 권하자 부유수 원종석 등이 따르려 했다.', '중랑장 지채문은 항복 문서를 빼앗아 불태우고, 탁사정과 함께 서경에 들어가 거란군을 물리쳤다.'],
    tags: [['기록', '항복 문서를 불태우고 서경에서 거란군을 물리침'], ['연출', '성 안 싸움 장면']],
    after: '그러나 거란 본대는 개경을 향해 내려갔고, 현종은 남쪽으로 피난길에 오른다.' },
  { k: 'namhaeng', no: 9, title: '왕의 피난길', when: '1010년 12월 ~ 1011년 1월', who: '지채문', ready: true, url: 'https://claude.ai/artifact/24FRJCcaUhSRcZWUBY3gw6',
    body: ['개경이 위태로워지자 현종은 남쪽 나주로 피난을 떠났다.', '지채문은 스스로 따라나서 도적과 반란 무리 속에서 왕의 일행을 지켰다.'],
    tags: [['기록', '지채문 등이 나주까지 왕을 호위함'], ['연출', '습격 장면·병력']],
    after: '거란군은 개경을 불태웠지만 오래 머물지 못하고 물러가기 시작했다. 양규가 그 뒤를 노린다.' },
  { k: 'murodae', no: 10, title: '무로대·석령, 포로를 구하라', when: '1011년 초', who: '양규', ready: true, url: 'https://claude.ai/artifact/Wt7MAQ69Wd7vWHMCifoKTP',
    body: ['개경까지 내려갔던 거란군이 붙잡은 백성을 끌고 북쪽으로 돌아간다.', '양규는 무로대와 석령에서 길목을 막고 거란군을 쳐 백성을 되찾는다.'],
    tags: [['기록', '무로대 약 2,000명 베고 2,000명 구출 · 석령 2,500명 베고 1,000명 구출'], ['연출', '길목 모양·매복 위치·병력 배치']],
    after: '백성을 되찾으며 북쪽으로 쫓아간 양규는 애전에서 구주별장 김숙흥과 함께 거란 선봉을 만난다.' },
  { k: 'aejeon', no: 11, title: '애전의 마지막 싸움', when: '1011년 1월', who: '양규 · 김숙흥', ready: true, url: 'https://claude.ai/artifact/KpiGHF9nqBnsMcfQHPUKDv',
    body: ['양규와 구주별장 김숙흥은 애전에서 거란 선봉을 쳤으나, 거란 본대가 갑자기 몰려왔다.', '화살이 다 떨어질 때까지 싸운 두 장수는 그 자리에서 전사했다.'],
    tags: [['기록', '한 달 동안 7번 싸워 백성 3만여 명을 구함'], ['게임', '버티며 백성을 최대한 빼내는 장']],
    after: '고려는 두 장수의 공을 기려 벼슬을 높였다. 8년 뒤 거란은 다시 쳐들어온다.' },
  { k: 'hh2', no: 12, title: '삼교천의 물', when: '1018년 12월', who: '강감찬 · 강민첨', ready: true, url: 'https://claude.ai/artifact/DfzzSxNuJcj8kSVUmvAYjY',
    body: ['8년 뒤 소배압이 10만 대군으로 다시 쳐들어왔다. 거란군은 흥화진을 비켜 남쪽으로 내려가려 했다.', '상원수 강감찬은 삼교천 위쪽 둑을 막고 군사를 숨겨 두었다가, 적이 강을 건널 때 둑을 터뜨리고 덮쳤다.'],
    tags: [['기록', '수공과 매복으로 1만여 명을 무찌름'], ['기록', '굵은 새끼줄에 쇠가죽을 꿰어 냇물을 막음 · 정예기병 1만 2천 매복']],
    after: '흥화진에서 크게 졌지만 소배압은 개경을 향해 곧장 남쪽으로 내려갔다. 강민첨이 그 뒤를 쫓는다.' },
  { k: 'jaju', no: 13, title: '자주 내구산', when: '1018년 12월', who: '강민첨', ready: true, url: 'https://claude.ai/artifact/V64t2kRZGwF1CzLrQuwxQo',
    body: ['흥화진에서 크게 진 소배압은 곧장 개경을 향해 내려갔다.', '부원수 강민첨이 뒤쫓아 자주의 내구산에서 다시 거란군을 크게 깨뜨렸다.'],
    tags: [['기록', '자주 내구산에서 강민첨이 거란군을 크게 이김'], ['연출', '산 모양·병력']],
    after: '거란군은 그래도 남쪽으로 내려가 개경 가까이 이르렀다.' },
  { k: 'cheokhu', no: 14, title: '외전 · 척후를 잡아라', when: '1018년 겨울', who: '김종현', ready: true, url: 'https://claude.ai/artifact/T9BdQvALpW4enbLaaPjzTC',
    body: ['거란 척후 기병들이 고려군의 움직임을 엿보고 돌아가려 한다.', '척후가 돌아가면 고려의 매복과 진영이 드러난다.'],
    tags: [['게임', '기록에 없는 외전 · 짧은 기병전'], ['연출', '척후 수·싸움터']],
    after: '거란군은 고려의 움직임을 제대로 알지 못한 채 북쪽으로 돌아가는 길에 올랐다.' },
  { k: 'guju', no: 15, title: '구주대첩', when: '1019년', who: '강감찬 · 김종현', ready: true, url: 'https://claude.ai/artifact/5CtAiXgXAcq93F53DJ3SYX',
    body: ['개경 가까이까지 내려갔던 소배압은 성과 없이 북쪽으로 돌아가야 했다.', '강감찬은 20만 8천의 고려군으로 구주 벌판에서 거란군의 길을 막아섰다.'],
    tags: [['기록', '거란 10만 중 겨우 수천 명만 살아 돌아감 · 김종현이 달아나는 적을 침'], ['미확인', '싸움 중 비바람이 남쪽에서 불어왔다는 이야기(사료 원문 확인 전)']],
    after: '구주의 패배 뒤 거란의 대규모 침입은 다시 없었다.' },
];
class StoryScreen {
  // 장 시작 전 이야기 화면(지도 띠 + 본문 + 출처 구분 칩)
  static show(key, sound, onGo) {
    const i = CAMPAIGN.findIndex(c => c.k === key), C = CAMPAIGN[i], el = document.getElementById('story');
    const strip = CAMPAIGN.map((c, k) => `<div class="ch ${k === i ? 'now' : c.ready ? 'ok' : 'lock'}"><b>${c.no}</b><span>${c.title}</span></div>`).join('');
    el.innerHTML = `<div class="strip">${strip}</div><div class="card"><div class="no">제${C.no}장 · ${C.when} · ${C.who}</div><h1>${C.title}</h1>${C.body.map(p => `<p>${p}</p>`).join('')}
      <div class="tags">${C.tags.map(([a, b]) => `<div class="tg t-${a === '기록' || a === '기록상 숫자' ? 'rec' : a === '각색' || a === '게임' ? 'adp' : 'leg'}"><i>${a}</i>${b}</div>`).join('')}</div>
      <button class="go" id="stGo">출전 ›</button></div>`;
    el.style.display = 'flex'; sound && sound.fx('page'); sound && sound.bgm('story');
    document.getElementById('stGo').onclick = () => { el.style.display = 'none'; sound && sound.fx('confirm'); onGo(); };
  }
  // 결과 화면 끝에 붙이는 다음 이야기
  static nextHtml(key) {
    const i = CAMPAIGN.findIndex(c => c.k === key), C = CAMPAIGN[i], N = CAMPAIGN[i + 1];
    let h = `<h3>다음 이야기</h3><div class="rep">${C.after || ''}</div>`;
    if (N) h += `<div class="rep nextc"><b>제${N.no}장 ${N.title}</b> · ${N.when}<br>${N.ready ? `<a href="${N.url}" target="_blank" rel="noopener">열기 ›</a>` : '준비 중'}</div>`;
    return h;
  }
}
const STORY_CSS = `#story{position:fixed;inset:0;z-index:40;display:none;flex-direction:column;background:radial-gradient(120% 80% at 50% 0%,#24313a,#0b1115 70%);color:#eef;padding:calc(env(safe-area-inset-top) + 14px) 14px 18px;overflow:auto}
#story .strip{display:flex;gap:6px;overflow-x:auto;padding-bottom:8px}#story .ch{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:14px;border:1px solid #ffffff22;font:600 12px "Noto Sans KR";color:#9aa}
#story .ch b{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#ffffff18;font-size:11px}#story .ch.now{border-color:var(--gold);color:#ffe7b0}#story .ch.now b{background:var(--gold);color:#111}#story .ch.ok{color:#cde}
#story .card{margin-top:auto;margin-bottom:auto;padding:18px 16px;border-radius:18px;background:#0d171dd8;border:1px solid #ffffff1f}#story .no{font:700 12px "Noto Sans KR";color:var(--gold);letter-spacing:.04em}
#story h1{font:900 28px "Noto Serif KR","Noto Sans KR",serif;margin:6px 0 12px}#story p{font:15px/1.65 "Noto Sans KR";margin:0 0 10px;color:#dde6ea}
#story .tags{display:grid;gap:6px;margin:14px 0 16px}#story .tg{font:12.5px/1.45 "Noto Sans KR";padding:7px 10px;border-radius:10px;background:#ffffff0d;color:#c8d2d8}#story .tg i{font-style:normal;font-weight:800;margin-right:7px;padding:1px 7px;border-radius:7px}
#story .t-rec i{background:#2f6b4f;color:#dff}#story .t-adp i{background:#6b4a2f;color:#ffe}#story .t-leg i{background:#4a3f6b;color:#eef}
#story .go{width:100%}.nextc a{color:var(--gold);font-weight:800}
#sndBtn{min-width:46px}`;
document.head.insertAdjacentHTML('beforeend', '<style>' + STORY_CSS + '</style>');
