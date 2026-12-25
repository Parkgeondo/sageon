var STORY = {
  me: '나',
  sound: { ambient: 'night', intro: 'carDoor' },
  cover: {
    title: '목적지가 바뀌었어요',
    lead: '겨울 저녁의 택시, 나는 기사입니다. 저 가방에는 무엇이 들었을까요?',
    startButton: '출발하기',
    footnote: '실제 사건을 바탕으로 장소와 물건, 대사를 새로 지었습니다. 언제든 그만둘 수 있어요.'
  },
  ui: {
    soundOn: '소리 켜짐',
    soundOff: '소리 꺼짐',
    quit: '그만하기',
    cluesButton: '찾은 단서',
    cluesTitle: '찾은 단서',
    cluesEmpty: '아직 없어요. 차 안을 둘러보세요.',
    cluesClose: '닫기',
    clueToastPrefix: '단서를 찾았어요: ',
    webglError: '이 기기에서는 3D 화면을 열 수 없어요.',
    hintDrag: '화면을 끌어 둘러보세요.',
    hintSearch: '손님과 차 안을 살펴보세요.',
    hintPhone: '내 휴대폰으로 언제든 112에 알릴 수 있어요.',
    hintWatch: '손님을 지켜보세요. 이상한 순간에 눌러요.',
    newChoiceToast: '할 말이 하나 늘었어요.',
    lockedChoiceLabel: '잠긴 말, 아직 살펴보지 않은 것이 있어요',
    lockedClueLabel: '잠긴 단서, 아직 찾지 못했어요',
    talkButton: '돌아가기',
    callStatus: '112 통화 중',
    menuButton: '다른 상황 보기'
  },
  intro: {
    lines: [
      '겨울 저녁, 6시 5분. 종로에서 손님이 탔습니다.',
      '큰 가방을 무릎에 올려놓았습니다.',
      '뒤가 넓은데도 옆자리에 내려놓지 않습니다.'
    ]
  },
  guest: {
    fx: { view: 'mirror', man: 'seat' },
    say: [{ speaker: '손님', audio: 'assets/g1.mp3', text: '금천 쪽으로요. 최대한 빨리 가 주세요.' }],
    choices: [
      { label: '네, 출발할게요.', next: true, fx: { view: 'front', prop: { road: 'drive' }, sound: [['car', 0.5]] }, lines: ['손님은 창밖을 보지 않습니다. 휴대폰만 봅니다.'] },
      { label: '가방은 트렁크에 실어 드릴까요?', lines: [{ speaker: '손님', audio: 'assets/g2.mp3', text: '아니요! 제가 들고 있을게요.' }, '손님이 가방 위에 손을 얹습니다.'] },
      { label: '무슨 급한 일 있으세요?', fx: { sound: [['message', 0.6]] }, lines: ['손님이 대답하지 않습니다. 휴대폰만 봅니다.'] }
    ],
    then: []
  },
  explore: { fx: { view: 'front', prop: { road: 'stop' } }, lines: ['빨간불입니다. 차가 완전히 멈췄습니다.', '신호가 바뀌기 전에 둘러보세요.'] },
  clueOrder: ['flinch', 'nav', 'band'],
  clues: {
    flinch: { id: 'flinch', title: '움찔하는 손님', summary: '알림이 울릴 때마다 놀라요', photo: 'assets/clue_flinch.jpg' },
    nav: { id: 'nav', title: '바뀌는 목적지', summary: '벌써 두 번 바뀌었어요', photo: 'assets/clue_nav.jpg' },
    band: { id: 'band', title: '종이띠', summary: '돈을 묶는 띠예요', photo: 'assets/clue_band.jpg' }
  },
  itemOrder: ['mirror', 'nav', 'seat', 'fare', 'card', 'phone'],
  items: {
    mirror: { name: '룸미러', clueId: 'flinch', fx: { sound: [['message', 0.7, 500], ['message', 0.7, 2600]] }, lines: ['손님의 휴대폰이 계속 울립니다.', '알림이 울릴 때마다 어깨가 움찔합니다.'] },
    nav: { name: '내비게이션', clueId: 'nav', lines: ['목적지가 벌써 두 번 바뀌었습니다.'] },
    seat: { name: '뒷좌석', clueId: 'band', lines: ['가방 지퍼 틈으로 종이띠가 보입니다.', '돈을 묶는 띠입니다.'] },
    fare: { name: '미터기', lines: ['요금은 내리기 전까지 올라갑니다.', '영수증이 나오는 데에도 시간이 걸려요.'] },
    card: { name: '안내문', lines: ['"큰돈을 든 손님이 목적지를 자꾸 바꾸면 알려 주세요."'] },
    phone: {
      name: '내 휴대폰', onlyBeforeCall: true,
      lines: ['112에는 문자로도 신고할 수 있어요.'],
      ask: { yes: '112에 문자 보내기', no: '조금 더 둘러보기' }
    }
  },
  call: {
    mode: 'text',
    lines: [
      { speaker: '내 문자', text: '택시예요. 손님이 큰돈을 든 것 같은데 목적지를 계속 바꿔요. 차 번호는 서울 31바 4827이에요.' },
      { speaker: '112 답장', text: '확인했습니다. 손님에게 묻지 말고 평소처럼 운전해 주세요. 경찰이 가고 있습니다.', fx: { sound: [['message', 0.7]] } }
    ],
    fx: { view: 'front', prop: { road: 'drive' }, tension: 0.3, hush: 0.7, sound: [['car', 0.5]] },
    then: ['신호가 바뀌고, 차가 다시 움직입니다.']
  },
  watch: [{ label: '거울로 지켜보기', view: 'mirror', needsMan: 'seat', marks: 'mirror' }],
  questions: [
    {
      tip: '경찰이 올 때까지 평소처럼 운전해야 합니다.',
      fx: { view: 'mirror', man: 'seat', tension: 0.45, hush: 0.6 },
      say: [{ speaker: '손님', audio: 'assets/g3.mp3', text: '기사님, 왜 자꾸 거울 보세요?' }],
      choices: [
        { label: '뒤차가 바짝 붙어서요.', next: true, fx: { sound: [['carFar', 0.6]] }, lines: ['손님도 뒤를 돌아봅니다.'] },
        {
          label: '목적지가 또 바뀌어서 확인하느라고요.', needs: 'nav', next: true,
          lines: [{ speaker: '손님', audio: 'assets/g4.mp3', text: '죄송해요. 자꾸 연락이 와서요.' }]
        },
        {
          label: '그 가방에 든 거, 돈이죠?', fx: { sound: [['handle', 0.9, 500]] },
          lines: ['손님이 달리는 차의 문손잡이를 당깁니다.'],
          gameOver: '달리는 차 안에서 손님을 몰아붙였습니다.'
        }
      ]
    },
    {
      fx: { view: 'mirror', tension: 0.65, hush: 0.4, sound: [['message', 0.8]] },
      say: [
        '손님의 휴대폰이 울립니다. 손님이 전화를 내 쪽으로 내밉니다.',
        { speaker: '전화 속 목소리', audio: 'assets/v1.mp3', text: '수고하십니다. 서울 31바 4827, 맞으시죠?', fx: { hush: 0 } },
        { text: '내 차 번호입니다. 알려 준 적이 없습니다.', fx: { tension: 0.85 } }
      ],
      choices: [
        {
          label: '네. 운전 중이라 길게 못 해요.', audio: 'assets/w1.mp3', next: true,
          lines: [{ speaker: '전화 속 목소리', audio: 'assets/v2.mp3', text: '그럼 조금만 서둘러 주세요.' }, '전화가 끊깁니다.']
        },
        { label: '손님이 피곤해 보이시네요. 금방 갑니다.', needs: 'mirror', next: true, lines: ['전화 속 목소리가 잠깐 말을 멈춥니다.', '그리고 전화가 끊깁니다.'] },
        {
          label: '당신 누구야? 경찰 부를 거야.', fx: { sound: [['message', 0.9, 600]] },
          lines: ['손님 휴대폰에 두 글자가 뜹니다. "내려."'],
          gameOver: '눈치챘다는 것을 전화 속 사람이 알았습니다.'
        }
      ]
    },
    {
      fx: { view: 'mirror', tension: 0.55, hush: 0.6 },
      say: [{ speaker: '손님', audio: 'assets/g5.mp3', text: '여기서 내릴게요. 지금요.' }, '경찰은 아직 보이지 않습니다.'],
      choices: [
        { label: '네, 저 앞 밝은 데 세워 드릴게요.', next: true, fx: { view: 'front', prop: { road: 'stop' } }, lines: ['가로등 아래에 차를 세웁니다.'] },
        { label: '영수증 나오는 데 조금 걸려요.', needs: 'fare', next: true, fx: { prop: { road: 'stop' } }, lines: ['손님이 창밖을 보며 기다립니다.', '시간을 벌었습니다.'] },
        {
          label: '문을 잠근다', fx: { prop: { road: 'stop' }, sound: [['handle', 0.9, 500]] },
          lines: ['손님이 겁에 질려 창문을 두드립니다.'],
          gameOver: '손님을 차 안에 가두었습니다.'
        }
      ]
    }
  ],
  after: {
    tip: '손님이 보이는 곳에서 기다리세요.',
    fx: { view: 'outside', man: 'gone', prop: { road: 'lamp', flyer: true }, tension: 0.35, hush: 0.8, sound: [['carDoor', 0.85]] },
    say: [
      '손님이 내렸습니다. 가로등 아래에 서 있습니다.',
      { text: '전화가 옵니다.', fx: { sound: [['message', 0.8]] } },
      { speaker: '경찰', audio: 'assets/p1.mp3', text: '기사님, 손님이 지금 보이세요?', fx: { call: true } }
    ],
    choices: [
      { label: '네, 차 안에서 보고 있어요.', audio: 'assets/w2.mp3', next: true, lines: ['손님은 움직이지 않습니다. 휴대폰만 봅니다.'] },
      { label: '뒷좌석을 돌아본다', needs: 'seat', fx: { view: 'flyer' }, lines: ['시트에 종이 한 장이 떨어져 있습니다.', '"서류 배달, 하루 30만 원, 초보 환영."'] },
      { label: '제가 가서 붙잡을게요.', lines: [{ speaker: '경찰', audio: 'assets/p2.mp3', text: '내리지 마세요. 저희가 바로 앞입니다.' }] }
    ]
  },
  police: {
    fx: { view: 'police', tension: 0.1, hush: 0.7, sound: [['carFar', 0.7]] },
    arriveFx: { sound: [['carDoor', 0.7]] },
    lines: ['길 앞쪽에서 불빛이 번집니다.', '경찰이 손님에게 다가갑니다.'],
    say: [{ speaker: '경찰', audio: 'assets/p3.mp3', text: '연락 주셔서 고맙습니다. 이제 저희가 확인하겠습니다.' }]
  },
  reveal: {
    photo: 'assets/bag.jpg',
    photoAlt: '열린 가방 안에 묶여 있는 돈뭉치',
    lines: [
      '가방에는 돈뭉치가 들어 있었습니다. 속은 사람들의 돈이었습니다.',
      '손님은 서류를 나르는 아르바이트인 줄 알았다고 말했습니다.',
      '목소리는 손님의 위치도, 내 차 번호도 처음부터 보고받고 있었습니다.',
      '그 사람이 누구인지 나는 끝까지 몰랐습니다. 몰라도 알릴 수 있었습니다.'
    ]
  },
  gameOver: {
    title: '게임 오버',
    hint: '아무것도 모르는 기사처럼 답해 보세요.',
    note: '실제로 이런 일이 생겨도 알리려 한 사람의 잘못이 아니에요. 위험하면 나부터 피해도 됩니다.',
    retryButton: '그 순간으로 돌아가기',
    restartButton: '처음부터 다시 하기'
  },
  realCase: {
    title: '실제로 있었던 사건입니다',
    lines: [
      '2024년 1월 저녁, 서울 종로에서 한 승객이 큰 가방을 들고 택시에 탔습니다. 휴대폰에는 알림이 계속 울렸습니다.',
      '기사는 승객이 불안해하는 것을 보고 112에 신고했고, 경찰이 약 10분 만에 차를 찾아왔습니다.',
      '가방에는 두 사람이 속아서 넘긴 약 2,090만 원이 들어 있었습니다.',
      '승객은 고액 아르바이트인 줄 알았다고 말했지만, 경찰 조사를 받고 입건됐습니다.',
      '2026년 7월 전북 김제에서도 택시 기사가 승객을 내려 준 뒤 떠나지 않고 지켜보며 신고해, 2,000만 원을 되찾았습니다.'
    ],
    source: '머니투데이 2024년 2월 24일 보도와 세계일보 2026년 7월 21일 보도를 참고했습니다. 문자 신고, 차 번호를 부르는 전화, 종이띠, 떨어진 공고와 모든 대사는 새로 지었습니다. 차 번호도 지어낸 것입니다.',
    nextButton: '기억할 점 보기'
  },
  keyPoints: {
    title: '이 사건에서 기억할 점',
    points: [
      { title: '직접 묻거나 붙잡지 않아요', text: '붙잡는 것은 경찰의 일이에요.' },
      { title: '차가 멈췄을 때 조용히 알려요', text: '차 번호와 지금 있는 곳이면 충분해요.' },
      { title: '돈을 대신 옮기는 일은 의심해요', text: '몰랐다고 해도 처벌받을 수 있어요.' }
    ],
    nextButton: '다음으로'
  },
  finalCard: {
    label: '오늘의 한 문장',
    headline: '붙잡지 않아도, 알리면 됩니다.',
    lines: ['말하기 어려우면 112로 문자를 보내도 신고할 수 있어요.'],
    learnedNote: '내가 할 수 있는 것에 적었어요.',
    restartButton: '처음부터 다시 하기'
  },
  manAct: {
    name: '손님',
    idleLine: { seat: '지금은 가만히 앉아 있어요.' },
    motions: {
      still: { sheet: 'manLook', still: 0, frames: [[0, 1300], [8, 500], [9, 700]] },
      phone: { sheet: 'manLook', still: 4, action: 'phone', frames: [[0, 200], [1, 120], [2, 160], [3, 400], [4, 700], [5, 700], [6, 200], [7, 200], [8, 300]] },
      bag: { sheet: 'manBag', still: 5, action: 'bag', frames: [[0, 200], [1, 140], [2, 140], [3, 300], [4, 500], [5, 500], [6, 300], [7, 500], [8, 600], [9, 300]] },
      back: { sheet: 'manBack', still: 4, action: 'back', frames: [[0, 200], [1, 140], [2, 140], [3, 300], [4, 700], [5, 500], [6, 160], [7, 500], [8, 600], [9, 300]] }
    },
    loops: { seat: ['still', 'phone', 'bag', 'still', 'back'] },
    actions: {
      phone: { title: '휴대폰을 자꾸 봐요', text: '약속에 늦은 걸까요, 다음 지시를 기다리는 걸까요?' },
      bag: { title: '가방 지퍼를 자꾸 만져요', text: '소중한 물건일까요, 잃어버리면 안 된다고 들은 걸까요?' },
      back: { title: '뒤 유리를 돌아봐요', text: '길을 확인하는 걸까요, 누가 따라오는지 보는 걸까요?' }
    }
  }
};

var MenuSignals = {
  create: function (win) {
    var target = win || (typeof window !== 'undefined' ? window : null);
    var opened = false;
    try {
      opened = !!(target && target.parent && target.parent !== target && target.name === 'pause-doc-story');
    } catch (err) {
      opened = false;
    }
    var learnedSent = false;
    function post(msg) {
      try { target.parent.postMessage(msg, '*'); } catch (err) {}
    }
    return {
      opened: opened,
      back: function () { if (opened) { post('pause-doc:menu'); } },
      learned: function () {
        if (!opened || learnedSent) { return; }
        learnedSent = true;
        post({ type: 'pause-doc:learned', story: 'taxi4827' });
      },
      reset: function () { learnedSent = false; }
    };
  }
};