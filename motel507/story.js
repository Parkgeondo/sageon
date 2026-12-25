var STORY = {
  me: '나',
  sound: { ambient: 'room', intro: 'clock' },
  cover: {
    title: '방해하지 마세요',
    lead: '사흘째 모텔 방에 혼자 있습니다. 전화 속 사람과 문 앞의 사람, 누가 진짜일까요?',
    startButton: '들어가기',
    footnote: '실제 사건을 바탕으로 장소와 물건, 대사를 새로 지었습니다. 언제든 그만둘 수 있어요.'
  },
  ui: {
    soundOn: '소리 켜짐',
    soundOff: '소리 꺼짐',
    quit: '그만하기',
    cluesButton: '찾은 단서',
    cluesTitle: '찾은 단서',
    cluesEmpty: '아직 없어요. 방 안을 둘러보세요.',
    cluesClose: '닫기',
    clueToastPrefix: '단서를 찾았어요: ',
    webglError: '이 기기에서는 3D 화면을 열 수 없어요.',
    hintDrag: '화면을 끌어 둘러보세요.',
    hintSearch: '방 안에 이상한 것이 있는지 살펴보세요.',
    hintPhone: '침대 옆 객실 전화로 언제든 신고할 수 있어요.',
    hintWatch: '문밖을 지켜보세요. 이상한 순간에 눌러요.',
    newChoiceToast: '할 말이 하나 늘었어요.',
    lockedChoiceLabel: '잠긴 말, 아직 살펴보지 않은 것이 있어요',
    lockedClueLabel: '잠긴 단서, 아직 찾지 못했어요',
    talkButton: '돌아가기',
    callStatus: '112 통화 중',
    menuButton: '다른 상황 보기'
  },
  intro: {
    lines: [
      '셋째 날, 밤 11시.',
      '문고리에는 "방해하지 마세요"가 걸려 있습니다. 내가 걸었습니다.',
      '휴대전화는 사흘째 끊지 않았습니다.'
    ]
  },
  guest: {
    fx: { view: 'newphone', sound: [['clock', 0.35]] },
    say: [{ speaker: '검사', audio: 'assets/c1.mp3', text: '선생님, 지금도 방에 혼자 계시죠?' }],
    choices: [
      { label: '네, 혼자 있어요.', next: true, lines: [{ speaker: '검사', audio: 'assets/c2.mp3', text: '잘하고 계십니다. 오늘 밤이면 끝나요.' }] },
      { label: '집에 전화 한 통만 하면 안 돼요?', next: true, lines: [{ speaker: '검사', audio: 'assets/c3.mp3', text: '그러면 가족분도 조사를 받으셔야 해요.' }] },
      {
        label: '지금 바로 보낼게요.', fx: { prop: { newphone: 'drain' } },
        lines: ['휴대전화 화면이 저절로 넘어갑니다.', '남은 돈이 모두 빠져나갔습니다.'],
        gameOver: '남은 돈까지 모두 보냈습니다.'
      }
    ],
    then: [{ speaker: '검사', audio: 'assets/c4.mp3', text: '십 분 뒤에 다시 확인하겠습니다. 전화는 끊지 마시고요.' }]
  },
  explore: { fx: { view: '' }, lines: ['10분이 생겼습니다. 방을 둘러보세요.'] },
  clueOrder: ['letter', 'screen', 'notice', 'clock'],
  clues: {
    letter: { id: 'letter', title: '반성문', summary: '마흔다섯 장째예요', photo: 'assets/clue_letter.jpg' },
    screen: { id: 'screen', title: '움직이는 화면', summary: '만지지 않았는데 넘어가요', photo: 'assets/clue_screen.jpg' },
    notice: { id: 'notice', title: '안내문', summary: '그런 수사는 없다고 적혀 있어요', photo: 'assets/clue_notice.jpg' },
    clock: { id: 'clock', title: '같은 시계 소리', summary: '검사와 112에서 똑같이 들려요', photo: 'assets/clue_clock.jpg' }
  },
  itemOrder: ['letter', 'newphone', 'notice', 'peep', 'mine', 'phone'],
  items: {
    letter: { name: '책상 위 종이', clueId: 'letter', lines: ['반성문입니다. 마흔다섯 장째예요.', '무슨 잘못인지는 아직 모릅니다.'] },
    newphone: {
      name: '새 휴대전화', clueId: 'screen', fx: { prop: { newphone: 'play' } },
      lines: ['검사가 사라고 한 전화입니다.', '만지지 않았는데 화면이 저절로 넘어갑니다.']
    },
    notice: { name: '벽의 안내문', clueId: 'notice', lines: ['"수사기관은 모텔에 혼자 있으라고 하지 않습니다."', '첫날부터 붙어 있었습니다.'] },
    peep: {
      name: '문구멍', lines: ['복도가 보입니다. 아무도 없어요.'],
      linesMan: {
        door: ['남자가 문 앞에 서 있습니다.'],
        stairs: ['경찰 옷을 입은 사람이 서 있습니다.', '옷만 보고는 알 수 없습니다.']
      }
    },
    mine: {
      name: '내 휴대전화', clueId: 'clock', onlyBeforeCall: true, askOnce: true,
      lines: ['내 휴대전화입니다. 112에 전화할 수 있어요.'],
      ask: {
        yes: '112에 전화하기', no: '그만두기',
        lines: [
          { speaker: '목소리', audio: 'assets/f1.mp3', text: '네, 112입니다. 말씀하세요.', fx: { sound: [['clock', 0.5]] } },
          { text: '검사의 전화에서 들리던 시계 소리가 똑같이 들립니다.', fx: { hush: 0, tension: 0.7 } },
          { speaker: '검사', audio: 'assets/c5.mp3', text: '선생님. 방금, 어디에 전화하셨어요?', fx: { view: 'newphone', flicker: true } },
          { text: '내 전화는 믿을 수 없습니다.', fx: { hush: 1, tension: 0 } }
        ]
      },
      linesLater: ['112에 걸어도 같은 사람들이 받습니다.', '다른 전화를 찾아야 해요.']
    },
    phone: {
      name: '객실 전화', onlyBeforeCall: true,
      lines: ['침대 옆 낡은 전화입니다. 선이 벽에 꽂혀 있어요.', '112에 신고할 수 있어요.'],
      ask: { yes: '112에 전화하기', no: '조금 더 둘러보기' }
    }
  },
  call: {
    mode: 'voice',
    lines: [
      { speaker: '나', audio: 'assets/w1.mp3', text: '507호예요. 검사라는 사람이 방에서 나오지 말래요.' },
      { speaker: '경찰', audio: 'assets/p1.mp3', text: '잘 전화하셨어요. 그 사람에게는 말하지 마세요. 지금 갑니다.' }
    ],
    fx: { view: 'door', man: 'door', tension: 0.35, hush: 0.5, tip: '경찰이 올 때까지 시간을 벌어야 합니다.', sound: [['steps', 0.7], ['knock', 0.9, 1300]] },
    then: [
      '똑똑. 누가 문을 두드립니다.',
      { speaker: '검사', audio: 'assets/c6.mp3', text: '금융감독원 직원이 도착했습니다. 카드만 건네주시면 됩니다.' }
    ]
  },
  watch: [
    { label: '문구멍으로 보기', view: 'peep' },
    { label: '방 둘러보기' }
  ],
  questions: [
    {
      tip: '경찰이 올 때까지 시간을 벌어야 합니다.',
      fx: { view: 'peep', man: 'door', tension: 0.45, hush: 0.4 },
      say: ['문구멍 너머로 한 남자가 보입니다.'],
      prompt: '남자가 문 앞에서 기다립니다. 뭐라고 할까요?',
      choices: [
        { label: '지금 옷을 갈아입고 있어요.', next: true, lines: ['남자가 문 앞에서 기다립니다.', '시간을 벌었습니다.'] },
        {
          label: '카드를 못 찾겠어요. 어디 뒀더라.', needs: 'newphone', next: true, fx: { view: 'newphone' },
          lines: [{ speaker: '검사', audio: 'assets/c11.mp3', text: '어디 두셨어요? 빨리 찾아보세요.' }, '검사의 목소리가 처음으로 빨라집니다.']
        },
        {
          label: '문 열어 드릴게요.', fx: { view: 'door', sound: [['handle', 0.85], ['doorOpen', 0.8, 700], ['stepsAway', 0.9, 1900]] },
          lines: ['남자가 카드를 받아 뛰어갑니다.'],
          gameOver: '모르는 사람에게 문을 열고 카드를 건넸습니다.'
        }
      ]
    },
    {
      fx: { view: 'newphone', tension: 0.6, hush: 0.3, sound: [['clock', 0.35]] },
      say: [{ speaker: '검사', audio: 'assets/c7.mp3', text: '선생님, 목소리가 왜 그러세요? 옆에 누구 있어요?' }],
      choices: [
        { label: '아니요. 잠을 못 자서요.', next: true, lines: ['검사가 잠깐 말을 멈춥니다.', '그리고 다시 친절해집니다.'] },
        {
          label: '반성문을 어디까지 썼는지 헷갈려서요.', needs: 'letter', next: true,
          lines: [{ speaker: '검사', audio: 'assets/c8.mp3', text: '다시 읽어 보세요.' }, '시간을 더 벌었습니다.']
        },
        {
          label: '사실 경찰에 신고했어요.', fx: { prop: { newphone: 'drain' } },
          lines: ['새 휴대전화 화면이 혼자 움직입니다.', '돈이 빠져나갑니다.'],
          gameOver: '신고했다는 것을 전화 속 사람이 알았습니다.'
        }
      ]
    }
  ],
  after: {
    tip: '문을 열기 전에 누구인지 확인하세요.',
    fx: { view: 'door', man: 'stairs', tension: 0.55, hush: 0.3, sound: [['stepsAway', 0.85]] },
    say: [
      '남자의 발소리가 멀어지다가 계단 쪽에서 멈춥니다.',
      '가지 않았습니다.',
      { text: '똑똑똑. 다시 문을 두드립니다.', fx: { prop: { hallOfficer: true }, sound: [['knockFast', 0.95]] } },
      { speaker: '문밖', audio: 'assets/p3.mp3', text: '경찰입니다. 문 좀 열어 주세요.' },
      { speaker: '검사', audio: 'assets/c9.mp3', text: '가짜입니다. 절대 열지 마세요. 열면 바로 구속입니다.' },
      '두 사람 모두 자기가 진짜라고 말합니다.'
    ],
    choices: [
      {
        label: '객실 전화로 112에 다시 건다', next: true, audio: 'assets/w2.mp3', say: '지금 문 앞에 경찰이 왔는데, 진짜예요?', sayFx: { view: 'phone', call: true },
        lines: [{ speaker: '경찰', audio: 'assets/p2.mp3', text: '네, 지금 507호 앞에 저희 경찰관이 있습니다.' }]
      },
      {
        label: '무전 소리를 들려주세요.', needs: 'notice', next: true,
        lines: [{ speaker: '무전기', audio: 'assets/p4.mp3', text: '507호 앞입니다. 확인 바랍니다.' }, '문 너머의 무전기에서 507호라는 말이 들립니다.']
      },
      {
        label: '휴대전화 속 검사에게 물어본다', fx: { view: 'newphone', sound: [['clock', 0.5]] },
        lines: [{ speaker: '검사', audio: 'assets/c10.mp3', text: '가짜라니까요.' }, '같은 시계 소리만 들립니다.']
      },
      {
        label: '그냥 문을 연다', fx: { sound: [['handle', 0.85], ['doorOpen', 0.8, 700]] },
        lines: ['문을 열자 복도가 어둡습니다.', '계단에 있던 남자가 먼저 손을 뻗습니다.'],
        gameOver: '누구인지 확인하지 않고 문을 열었습니다.'
      }
    ]
  },
  police: {
    fx: { view: 'police', man: 'gone', tension: 0.15, hush: 0.6, sound: [['handle', 0.8], ['doorOpen', 0.8, 600]] },
    arriveFx: { sound: [['steps', 0.7]] },
    lines: ['문을 엽니다.', '계단 쪽에서도 다른 경찰의 목소리가 들립니다.'],
    say: [
      { speaker: '경찰', audio: 'assets/p5.mp3', text: '이제 괜찮습니다. 이 전화는 제가 끌게요.' },
      { text: '방이 조용해집니다. 사흘 만입니다.', fx: { view: 'newphone', prop: { newphone: 'off' }, hush: 0 } }
    ]
  },
  reveal: {
    photo: 'assets/letter.jpg',
    photoAlt: '책상 위에 쌓인 반성문과 꺼진 휴대전화',
    lines: [
      '검사도, 금융감독원 직원도 없었습니다. 전화 속 목소리는 모두 같은 방에 있었습니다.',
      '새 휴대전화에는 남이 내 화면을 움직이는 앱이 깔려 있었습니다.',
      '문은 처음부터 안에서 열 수 있었습니다.',
      '마흔다섯 장을 썼습니다. 내가 잘못한 일은 한 줄도 없었습니다.'
    ]
  },
  gameOver: {
    title: '게임 오버',
    hint: '겁먹은 척하며 시간을 벌고, 다른 전화로 확인해 보세요.',
    note: '실제로 이런 일을 겪어도 속은 사람의 잘못이 아니에요. 겁을 주고 혼자 두는 것이 그들의 방법입니다.',
    retryButton: '그 순간으로 돌아가기',
    restartButton: '처음부터 다시 하기'
  },
  realCase: {
    title: '실제로 있었던 사건입니다',
    lines: [
      '2026년 10월, 한 직장인이 검사를 사칭한 전화를 받고 서울의 한 모텔로 들어갔습니다.',
      '사흘 동안 연락을 끊고 반성문을 약 45장 썼습니다.',
      '진짜 경찰의 전화도 믿지 못했습니다. 경찰은 무전 소리를 들려주며 설득했습니다.',
      '4,200만 원을 더 잃는 것은 막았지만, 먼저 보낸 3,100만 원은 이미 빠져나간 뒤였습니다.'
    ],
    source: '경향신문과 위키트리의 2026년 10월 28일 보도를 참고했습니다. 실제로는 경찰이 먼저 피해자를 찾아냈습니다. 문 앞의 남자, 객실 전화, 시계 소리와 모든 대사는 새로 지었습니다.',
    nextButton: '기억할 점 보기'
  },
  keyPoints: {
    title: '이 사건에서 기억할 점',
    points: [
      { title: '모텔에 혼자 있으라는 수사는 없어요', text: '그 말이 나오면 전화를 끊어도 됩니다.' },
      { title: '다른 전화로 확인해요', text: '앱을 깔았다면 내 전화는 112도 가짜로 이어질 수 있어요.' },
      { title: '속은 사람의 잘못이 아니에요', text: '겁을 주고 혼자 두는 것이 그들의 방법입니다.' }
    ],
    nextButton: '다음으로'
  },
  finalCard: {
    label: '오늘의 한 문장',
    headline: '끊고, 다른 전화로 확인하기.',
    lines: ['말하기 어려우면 112로 문자를 보내도 신고할 수 있어요.'],
    learnedNote: '내가 할 수 있는 것에 적었어요.',
    restartButton: '처음부터 다시 하기'
  },
  manAct: {
    name: '문밖 사람',
    idleLine: { door: '지금은 가만히 서 있어요.', stairs: '경찰 옷을 입은 사람이 서 있어요. 옷만 보고는 알 수 없습니다.' },
    motions: {
      still: { sheet: 'manLook', still: 0, frames: [[0, 1500], [9, 500], [0, 700]] },
      phone: { sheet: 'manLook', still: 6, action: 'phone', frames: [[0, 200], [1, 130], [2, 130], [3, 130], [4, 160], [5, 700], [6, 600], [7, 700], [6, 400], [8, 160], [9, 300]] },
      back: { sheet: 'manBack', still: 4, action: 'back', frames: [[0, 200], [1, 130], [2, 130], [3, 150], [4, 700], [5, 700], [6, 200], [7, 500], [8, 600], [9, 300]] },
      cap: { sheet: 'manCap', still: 6, action: 'cap', frames: [[0, 200], [1, 400], [2, 500], [3, 400], [4, 150], [5, 300], [6, 500], [7, 500], [8, 300], [9, 300]] }
    },
    loops: { door: ['still', 'phone', 'back', 'still', 'cap'], stairs: ['still'] },
    actions: {
      phone: { title: '자꾸 휴대전화를 봐요', text: '방 번호를 확인하는 걸까요, 다음 지시를 기다리는 걸까요?' },
      back: { title: '복도 끝을 돌아봐요', text: '엘리베이터 소리가 났을까요, 누가 오는지 보는 걸까요?' },
      cap: { title: '모자를 눌러써요', text: '추워서일까요, 카메라를 피하려는 걸까요?' }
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
        post({ type: 'pause-doc:learned', story: 'motel507' });
      },
      reset: function () { learnedSent = false; }
    };
  }
};
