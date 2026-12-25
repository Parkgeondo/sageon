var STORY = {
  cover: {
    title: '봉투 필요하세요?',
    lead: '새벽의 편의점, 나는 혼자 일하는 점원입니다. 누구 말이 맞을까요?',
    startButton: '들어가기',
    footnote: '실제 사건을 바탕으로 장소와 물건, 대사를 새로 지었습니다. 언제든 그만둘 수 있어요.'
  },
  ui: {
    soundOn: '소리 켜짐',
    soundOff: '소리 꺼짐',
    quit: '그만하기',
    cluesButton: '찾은 단서',
    cluesTitle: '찾은 단서',
    cluesEmpty: '아직 없어요. 가게 안을 둘러보세요.',
    cluesClose: '닫기',
    clueToastPrefix: '단서를 찾았어요: ',
    webglError: '이 기기에서는 3D 화면을 열 수 없어요.',
    hintDrag: '화면을 끌어 둘러보세요.',
    hintSearch: '누가 오는지, 무엇이 있는지 살펴보세요.',
    hintPhone: '뒤쪽 벽 전화로 언제든 신고할 수 있어요.',
    hintWatch: '남자를 지켜보세요. 이상한 순간에 눌러요.',
    newChoiceToast: '할 말이 하나 늘었어요.',
    lockedChoiceLabel: '잠긴 말, 아직 살펴보지 않은 것이 있어요',
    lockedClueLabel: '잠긴 단서, 아직 찾지 못했어요',
    lookAroundButton: '조금 더 지켜보기',
    talkButton: '말하기',
    callStatus: '112 통화 중',
    continueButton: '계속하기',
    menuButton: '다른 상황 보기'
  },
  intro: {
    lines: [
      '겨울 새벽, 1시 20분.',
      '손님이 뛰어 들어옵니다. 신발이 한 짝뿐입니다.',
      '한 손은 주머니에서 빼지 않습니다.'
    ]
  },
  guest: {
    speaker: '손님',
    audio: 'assets/g1.mp3',
    text: '저 좀 숨겨 주세요. 누가 따라와요.',
    choices: [
      {
        label: '창고로 들어가서 안에서 잠가요.',
        next: true,
        sound: 'handle',
        lines: ['손님이 창고로 들어갑니다.', '안에서 문이 잠겼습니다. 딸깍.']
      },
      {
        label: '제 옆으로 와요.',
        lines: ['손님이 바짝 다가섭니다. 주머니 속에 무엇이 있는지 아직 모릅니다.', '한 걸음 물러났습니다. 서로 떨어져 있는 편이 낫겠습니다.']
      },
      {
        label: '여기서 이러시면 안 돼요.',
        lines: ['손님이 다시 밖으로 나갑니다.', '잠시 뒤, 한 남자가 유리문 앞을 지나갑니다.'],
        gameOver: '도와달라는 사람을 밖으로 내보냈습니다.'
      }
    ]
  },
  exploreLine: '누가 맞는지는 아직 모릅니다. 둘러보고, 신고하세요.',
  clueOrder: ['name', 'walk'],
  clues: {
    name: { id: 'name', title: '이름표', summary: '"서윤"이라고 적혀 있어요', photo: 'assets/clue_name.jpg' },
    walk: { id: 'walk', title: '걸어오는 남자', summary: '뛰지 않고 걸어와요', photo: 'assets/clue_man.jpg' }
  },
  itemOrder: ['door', 'tag', 'mirror', 'storage', 'monitor', 'phone'],
  items: {
    door: {
      id: 'door', name: '유리문', clueId: 'walk',
      lines: ['길 끝에서 한 남자가 걸어옵니다.', '뛰지 않아요. 이쪽을 보고 있습니다.'],
      linesLater: ['유리문 밖은 어둡습니다.']
    },
    tag: {
      id: 'tag', name: '바닥', clueId: 'name',
      lines: ['이름표가 떨어져 있어요. "서윤".', '주워서 주머니에 넣었습니다.']
    },
    mirror: {
      id: 'mirror', name: '볼록거울', clueId: null,
      lines: ['진열대 뒤까지 비칩니다.', '저 뒤에서 물건을 채우고 있었다고 해도 되겠어요.']
    },
    storage: {
      id: 'storage', name: '창고 문', clueId: null,
      lines: ['안에서 잠겼어요. 밖에서는 못 엽니다.', '원래 직원만 들어가는 곳입니다.']
    },
    monitor: {
      id: 'monitor', name: '감시 화면', clueId: null,
      lines: ['문 바깥 벽까지 보여요.', '지금은 아무도 없습니다.']
    },
    phone: {
      id: 'phone', name: '가게 전화', clueId: null,
      lines: ['112에 신고할 수 있어요.', '누가 맞는지 몰라도 됩니다.'],
      choices: { call: '112에 전화하기', more: '조금 더 둘러보기' }
    }
  },
  call: {
    tip: '경찰이 올 때까지 시간을 벌어야 합니다.',
    lines: [
      { speaker: '나', audio: 'assets/w1.mp3', text: '편의점인데요. 손님이 쫓긴다고 해서 창고에 있어요. 누가 맞는지는 모르겠어요.' },
      { speaker: '경찰', audio: 'assets/p1.mp3', text: '모르셔도 됩니다. 저희가 확인할게요. 전화 끊지 말고 옆에 두세요.' }
    ],
    bellLines: ['문에 달린 종이 울립니다.', '남자가 들어왔습니다. 손에 신발 한 짝을 들고 있습니다.']
  },
  questions: [
    {
      tip: '경찰이 올 때까지 시간을 벌어야 합니다.',
      id: 'q1',
      manPose: 'counter',
      say: [{ speaker: '남자', audio: 'assets/n1.mp3', text: '죄송한데, 제 동생 못 보셨어요? 좀 아픈 애라서요.' }],
      choices: [
        { label: '저는 잘 모르겠어요.', reaction: { lines: ['남자가 고개를 끄덕입니다.', '나가지는 않습니다.'] } },
        { label: '물건 채우느라 못 봤어요.', needs: 'mirror', reaction: { manPose: 'shelves', lines: ['남자가 진열대 뒤를 살피러 갑니다.', '시간을 벌었습니다.'] } },
        { label: '아, 창고에 있어요.', reaction: { manPose: 'storage', audio: 'assets/n6.mp3', speaker: '남자', text: '고맙습니다.', lines: ['남자가 창고 쪽으로 걸어갑니다.'], gameOver: '숨은 곳을 알려 주었습니다.' } }
      ]
    },
    {
      id: 'q2',
      manPose: 'counter',
      say: [{ speaker: '나', audio: 'assets/w2.mp3', text: '보면 연락드릴게요. 동생분 이름이 뭐예요?' }],
      withTag: {
        lines: ['남자가 잠깐 멈춥니다.'],
        say: { speaker: '남자', audio: 'assets/n2.mp3', text: '…지은이요.' },
        after: ['주머니 속 이름표에는 "서윤"이라고 적혀 있습니다.']
      },
      withoutTag: {
        lines: ['남자가 바닥을 내려다봅니다.'],
        say: { speaker: '남자', audio: 'assets/n3.mp3', text: '서윤이요.' },
        after: ['바닥에 이름표가 떨어져 있습니다. "서윤".', '읽고 말한 걸까요, 알고 말한 걸까요?']
      },
      choices: [
        { label: '네, 적어 둘게요.', reaction: { lines: ['아무 일 없는 척 메모지에 적었습니다.'] } },
        { label: '창고 쪽은 직원만 들어가요.', needs: 'storage', reaction: { manPose: 'counter', lines: ['남자가 창고 문을 한 번 봅니다.', '그리고 돌아섭니다.'] } },
        { label: '이름이 다른데요?', onlyWithTag: true, reaction: { manPose: 'near', audio: 'assets/n7.mp3', speaker: '남자', text: '있네.', lines: ['남자의 얼굴에서 걱정이 사라집니다.'], gameOver: '손님이 여기 있다는 것을 남자가 알아챘습니다.' } }
      ]
    },
    {
      id: 'q3',
      manPose: 'counter',
      showDrinks: true,
      lead: ['남자가 음료수 두 개를 올려놓습니다.'],
      say: [
        { speaker: '나', audio: 'assets/w3.mp3', text: '봉투 필요하세요?' },
        { speaker: '남자', audio: 'assets/n4.mp3', text: '아니요. 하나는 걔 줄 거라서요.' }
      ],
      choices: [
        { label: '2천4백 원입니다.', audio: 'assets/w4.mp3', reaction: { lines: ['여느 손님처럼 계산했습니다.'] } },
        { label: '밖에 많이 춥죠?', needs: 'door', reaction: { audio: 'assets/n5.mp3', speaker: '남자', text: '괜찮아요. 금방 찾을 거니까.', lines: ['남자가 문밖을 봅니다.'] } },
        { label: '경찰 불렀어요.', reaction: { manPose: 'door', sound: 'handle', lines: ['남자가 돌아서서 문을 잠급니다.'], gameOver: '신고했다는 것을 남자가 알았습니다.' } }
      ]
    }
  ],
  after: {
    tip: '경찰은 아직 오지 않았습니다.',
    leaveLines: ['종이 다시 울립니다.', '남자가 나갔습니다.'],
    say: { speaker: '손님', audio: 'assets/g2.mp3', text: '갔어요? 저 나가도 돼요?' },
    choices: [
      { label: '아직요. 경찰 올 때까지 잠그고 있어요.', audio: 'assets/w5.mp3', next: true, lines: ['창고 문은 그대로 잠겨 있습니다.'] },
      { label: '감시 화면을 본다', needs: 'monitor', cctv: true, lines: ['문 바로 옆 벽에 남자가 서 있습니다.', '가지 않았습니다.'] },
      { label: '네, 간 것 같아요.', drinksOutside: true, lines: ['잠금이 풀리는 소리가 납니다.', '유리문 밖에 음료수 두 개가 놓여 있습니다. 뜯지도 않았습니다.'], say: { speaker: '경찰', audio: 'assets/p2.mp3', text: '다시 잠가요!' }, afterLines: ['손님이 다시 문을 잠갔습니다.'] }
    ]
  },
  police: {
    lines: ['유리문에 불빛이 번집니다.', '종이 울립니다. 처음과 같은 소리입니다.'],
    say: { speaker: '경찰', audio: 'assets/p3.mp3', text: '두 분 말씀은 저희가 따로 듣겠습니다.' }
  },
  reveal: {
    photo: 'assets/phone.jpg',
    photoAlt: '손님의 손에 들린 깨진 휴대폰',
    lines: [
      '손님이 주머니에서 손을 뺍니다. 깨진 휴대폰을 쥐고 있었습니다.',
      '두 사람은 모르는 사이였습니다. 신발은 넘어질 때 벗겨진 것이었습니다.',
      '나는 끝까지 몰랐습니다. 몰라도 할 수 있는 일을 했습니다.'
    ]
  },
  gameOver: {
    title: '게임 오버',
    hint: '아무것도 모르는 점원처럼 답해 보세요.',
    note: '실제로 이런 일이 생겨도 도우려 한 사람의 잘못이 아니에요. 위험하면 나부터 피해도 됩니다.',
    retryButton: '그 순간으로 돌아가기',
    restartButton: '처음부터 다시 하기'
  },
  realCase: {
    title: '실제로 있었던 사건입니다',
    lines: [
      '2022년 5월 밤, 서울에서 한 사람이 강제추행을 당하고 편의점으로 피했습니다.',
      '점원은 그 사람을 계산대 뒤에 숨기고 112에 신고했습니다.',
      '뒤따라온 남자는 두리번거리다 음료수 두 개를 사서 나갔습니다.',
      '남자는 1분쯤 뒤 출동한 경찰에게 붙잡혔습니다.'
    ],
    source: '인사이트 2022년 5월 13일 보도(채널A 영상 인용)를 참고했습니다. 창고, 이름표, 신발, 동생이라는 말, 모든 대사와 문밖 장면은 새로 지었습니다.',
    nextButton: '기억할 점 보기'
  },
  keyPoints: {
    title: '이 사건에서 기억할 점',
    points: [
      { title: '누가 맞는지 몰라도 돼요', text: '모르겠다고 말하고 신고해도 괜찮아요.' },
      { title: '서로 떨어뜨려 놓아요', text: '두 사람 사이도, 나와의 사이도요.' },
      { title: '어디 있는지 알려 주지 않아요', text: '가족이라고 해도 경찰이 확인할 때까지 기다려요.' }
    ],
    nextButton: '다음으로'
  },
  finalCard: {
    label: '오늘의 한 문장',
    headline: '믿을지 말지보다, 떨어뜨려 놓고 신고 먼저.',
    lines: ['말하기 어려우면 112로 문자를 보내도 신고할 수 있어요.'],
    learnedNote: '내가 할 수 있는 것에 적었어요.',
    restartButton: '처음부터 다시 하기'
  },
  manAct: {
    hint: '남자의 행동을 지켜보세요. 이상한 순간에 눌러요.',
    idleLine: '지금은 가만히 서 있어요.',
    motions: {
      still: { sheet: 'manLook', still: 0, frames: [[0, 1500], [1, 300], [0, 900]] },
      look: { sheet: 'manLook', still: 4, action: 'look', frames: [[0, 200], [1, 140], [2, 140], [3, 160], [4, 700], [5, 700], [6, 500], [7, 500], [8, 500], [9, 300]] },
      shoe: { sheet: 'manShoe', still: 6, action: 'shoe', frames: [[0, 500], [1, 180], [2, 140], [3, 140], [4, 160], [5, 600], [6, 700], [7, 600], [8, 600], [9, 200]] },
      block: { sheet: 'manDoor', still: 5, action: 'block', frames: [[0, 400], [1, 140], [2, 140], [3, 160], [4, 500], [5, 700], [6, 600], [7, 160], [8, 500], [9, 700]] }
    },
    loops: { door: ['still', 'block'], counter: ['still', 'shoe', 'look', 'still', 'block'], shelves: ['look', 'still', 'look'], near: ['still'], storage: ['still'] },
    actions: {
      shoe: { title: '신발을 들고 있어요', text: '챙겨 주려는 걸까요, 떨어진 걸 주운 걸까요?' },
      look: { title: '자꾸 두리번거려요', text: '걱정돼서일까요, 숨은 곳을 찾는 걸까요?' },
      block: { title: '문을 등지고 서요', text: '우연일까요, 못 나가게 하려는 걸까요?' }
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
        post({ type: 'pause-doc:learned', story: 'store24' });
      },
      reset: function () { learnedSent = false; }
    };
  }
};
