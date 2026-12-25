var STORY = {
  cover: {
    title: '나 도서관 맞은편이야',
    lead: '막차가 끊긴 정류장입니다. 화면을 끌어 둘러보고, 눈에 띄는 것을 눌러 살펴보세요.',
    startButton: '들어가기',
    footnote: '실제 신고를 바탕으로 이름과 장소, 대사를 바꿔 만들었습니다. 언제든 그만둘 수 있어요.'
  },
  ui: {
    soundOn: '소리 켜짐',
    soundOff: '소리 꺼짐',
    quit: '그만하기',
    cluesButton: '찾은 단서',
    cluesTitle: '찾은 단서',
    cluesEmpty: '아직 없어요. 정류장 주변을 둘러보세요.',
    cluesClose: '닫기',
    clueToastPrefix: '단서를 찾았어요: ',
    webglError: '이 기기에서는 3D 화면을 열 수 없어요.',
    hintDrag: '화면을 끌어 둘러보세요.',
    hintSearch: '신고할 말을 찾아보세요.',
    hintPhoneReady: '휴대폰으로 신고할 수 있어요.',
    hintCallHold: '전화는 켜 두었어요. 단서를 더 찾아보세요.',
    hintCallReturn: '휴대폰을 눌러 이어 말하세요.',
    newChoiceToast: '할 말이 하나 늘었어요.',
    lockedChoiceLabel: '잠긴 말, 아직 살펴보지 않은 것이 있어요',
    lockedClueLabel: '잠긴 단서, 아직 찾지 못했어요',
    hintWaitRoad: '경찰이 오고 있어요. 도로를 살펴보세요.',
    hintWaitPolice: '차가 멈췄습니다. 경찰을 살펴보세요.',
    waitOtherItem: '지금은 기다려요. 경찰이 오고 있습니다.',
    continueButton: '계속하기',
    menuButton: '다른 상황 보기'
  },
  intro: {
    lines: [
      '겨울밤, 12시 50분.',
      '모르는 남자가 옆에 서서 가지 않습니다. 통화하면 다 들려요.',
      '경찰이 나를 찾으려면 무엇을 알아야 할까요?'
    ]
  },
  clueOrder: ['place', 'look', 'listener'],
  clues: {
    place: {
      id: 'place',
      title: '내 위치',
      summary: '한빛도서관 맞은편'
    },
    look: {
      id: 'look',
      title: '나를 알아볼 특징',
      summary: '초록 목도리'
    },
    listener: {
      id: 'listener',
      title: '듣는 사람',
      summary: '도와달라고 말하면 들켜요'
    }
  },
  itemOrder: ['library', 'mirror', 'man', 'board', 'map', 'road', 'shop', 'phone'],
  items: {
    library: {
      id: 'library',
      name: '도서관 간판',
      lines: [
        '길 건너에 한빛도서관 간판이 켜져 있어요.',
        '멀리서도 보입니다. 나는 그 맞은편에 있어요.'
      ],
      clueId: 'place'
    },
    mirror: {
      id: 'mirror',
      name: '유리에 비친 나',
      lines: [
        '정류장 유리에 내 모습이 비칩니다.',
        '어두워서 얼굴은 안 보여요. 나는 초록 목도리를 하고 있습니다.'
      ],
      clueId: 'look'
    },
    man: {
      id: 'man',
      name: '옆의 남자',
      lines: [
        '한 걸음 옆에서 떠나지 않아요.',
        '내 목소리가 다 들립니다.'
      ],
      clueId: 'listener'
    },
    board: {
      id: 'board',
      name: '버스 안내판',
      lines: [
        '모든 버스가 끊겼습니다.'
      ],
      clueId: null
    },
    map: {
      id: 'map',
      name: '노선도',
      lines: [
        '이름이 비슷한 정류장이 많아요.',
        '정류장이라고만 말하면 찾기 어려울 거예요.'
      ],
      clueId: null
    },
    road: {
      id: 'road',
      name: '도로',
      lines: [
        '지나가는 차가 없습니다.'
      ],
      clueId: null
    },
    shop: {
      id: 'shop',
      name: '닫힌 가게',
      lines: [
        '셔터가 내려져 있어요. 안에 아무도 없습니다.'
      ],
      clueId: null
    },
    phone: {
      id: 'phone',
      name: '휴대폰',
      clueId: null,
      linesIncomplete: [
        '전화할 수 있어요. 그런데 아직 할 말이 떠오르지 않습니다.'
      ],
      choicesIncomplete: {
        more: '조금 더 둘러보기',
        callAnyway: '그래도 전화하기'
      },
      linesReady: [
        '이제 할 말이 떠올랐어요.'
      ],
      choicesReady: {
        call: '112에 전화하기',
        more: '조금 더 둘러보기'
      }
    }
  },
  call: {
    opening: {
      speaker: '경찰',
      audio: 'assets/p1.mp3',
      text: '긴급신고 112입니다.'
    },
    combine: {
      prompt: '단서 두 개를 골라 말을 만드세요.',
      requiredClues: ['place', 'look'],
      wrongClueId: 'listener',
      wrongMessage: '이건 말하지 말고 기억해 두세요. 그 사람이 듣고 있어요.',
      lookAroundButton: '전화를 켜 둔 채 둘러보기'
    },
    firstLine: {
      speaker: '나',
      audio: 'assets/w1.mp3',
      text: '응, 나 한빛도서관 맞은편이야. 초록 목도리가 자꾸 따갑네.'
    },
    manInterrupt: {
      speaker: '그 남자',
      audio: 'assets/n1.mp3',
      text: '누구랑 통화해?'
    },
    afterInterruptLines: [
      '옆에서 듣기에는 친구와 하는 통화였습니다.',
      '경찰에게는 신고였습니다.'
    ],
    questions: [
      {
        id: 'q1',
        manPose: 'door',
        speaker: '경찰',
        audio: 'assets/p2.mp3',
        text: '친구처럼 대답하셔도 돼요. 지금 위험하신가요?',
        choices: [
          { label: '응.' },
          { label: '응, 지나가는 차도 없어.', needs: 'road' },
          {
            label: '저 좀 도와주세요.',
            reaction: {
              manPose: 'near',
              lines: [
                '그 남자가 이쪽을 봅니다.',
                '다가와 휴대폰을 가져갑니다.'
              ],
              gameOver: '도와달라는 말을 그 남자가 들었습니다.'
            }
          }
        ]
      },
      {
        id: 'q2',
        manPose: 'door',
        speaker: '경찰',
        audio: 'assets/p3.mp3',
        text: '옆에 있는 사람 때문인가요?',
        choices: [
          { label: '응, 맞아.' },
          { label: '응, 버스도 끊겼어.', needs: 'board' },
          {
            label: '아니야, 끊을게.',
            reaction: {
              lines: [
                '전화를 끊으려다 멈춥니다.',
                '있는 곳은 이미 전해졌습니다. 경찰은 끊지 않고 기다립니다.'
              ]
            }
          }
        ]
      },
      {
        id: 'q3',
        manPose: 'near',
        speaker: '그 남자',
        audio: 'assets/n2.mp3',
        text: '이제 그만 끊지?',
        choices: [
          { label: '친구가 거의 다 왔대.' },
          { label: '잠깐만, 길 좀 알려주고.', needs: 'map' },
          {
            label: '경찰에 전화했어.',
            reaction: {
              manPose: 'near',
              lines: [
                '그 남자의 말이 멎습니다.',
                '전화가 끊겼습니다.'
              ],
              gameOver: '신고했다는 것을 그 남자가 알았습니다.'
            }
          }
        ]
      }
    ],
    closing: {
      speaker: '경찰',
      audio: 'assets/p4.mp3',
      text: '지금 가고 있어요. 전화는 켜 두세요.'
    },
    stayLines: [
      '전화는 끊지 않았습니다.',
      '그 남자도 떠나지 않습니다.'
    ]
  },
  gameOver: {
    title: '게임 오버',
    hint: '옆에서 들어도 이상하지 않은 말을 골라 보세요.',
    note: '실제로 들켰더라도 신고한 사람의 잘못이 아니에요. 말할 수 있을 때는 바로 도와달라고 하세요.',
    retryButton: '그 순간으로 돌아가기',
    restartButton: '처음부터 다시 하기'
  },
  wait: {
    roadSeen: '사이렌 없이 불빛이 다가옵니다.',
    manStay: '한 걸음도 떨어지지 않습니다.',
    manBack: '경찰차를 보고 그 남자가 물러섭니다.',
    policeName: '경찰',
    policeConfirm: '경찰이 곧장 나에게 걸어옵니다.',
    showScarfButton: '초록 목도리를 보여 주기',
    endingLines: [
      '경찰은 이름을 묻지 않았습니다.',
      '초록 목도리를 보고 왔습니다.'
    ]
  },
  realCase: {
    title: '실제로 있었던 신고입니다',
    lines: [
      '2022년 5월 새벽, 112에 전화가 걸려 왔습니다.',
      '신고자는 친구와 통화하듯 말했습니다. 위험하냐는 물음에는 짧게 “응”이라고 답했습니다.',
      '있는 곳과 자신을 알아볼 특징도 대화 속에 넣었습니다.',
      '경찰은 신고자를 구하고 가해자를 붙잡았습니다.'
    ],
    source: '서울신문 2022년 9월 19일, YTN 2022년 9월 20일 보도를 참고했습니다. 이 이야기의 장소와 물건, 대사는 새로 지었습니다.',
    nextButton: '기억할 점 보기'
  },
  keyPoints: {
    title: '이 신고에서 기억할 점',
    points: [
      { title: '있는 곳을 말해요', text: '눈에 띄는 건물이나 간판 하나면 돼요.' },
      { title: '나를 알아볼 특징을 말해요', text: '눈에 띄는 옷이나 물건 하나면 돼요.' },
      { title: '짧게 답해도 돼요', text: '이 신고에서 경찰은 “응”, “아니”로 답할 수 있게 물었어요.' }
    ],
    nextButton: '다음으로'
  },
  finalCard: {
    label: '오늘의 한 문장',
    headline: '어디인지, 어떤 모습인지. 두 가지면 나를 찾을 수 있어요.',
    lines: [
      '말하기 어려우면 112에 전화한 뒤 안내에 따라 숫자 버튼을 눌러요.',
      '112로 문자를 보내도 신고할 수 있어요.'
    ],
    learnedNote: '내가 할 수 있는 것에 적었어요.',
    restartButton: '처음부터 다시 하기'
  },
  manAct: {
    hint: '남자의 행동을 지켜보세요. 이상한 순간에 눌러요.',
    idleLine: '지금은 가만히 서 있어요.',
    closerLine: '아까보다 가까이 서 있습니다.',
    motions: {
      side: { sheet: 'manListen', still: 0, frames: [[0, 1400], [1, 260], [0, 900]] },
      listen: { sheet: 'manListen', still: 5, action: 'listen', frames: [[0, 200], [1, 130], [2, 130], [3, 130], [4, 170], [5, 900], [6, 420], [7, 1000], [8, 170], [9, 260]] },
      front: { sheet: 'manLook', still: 0, frames: [[0, 1300], [9, 500], [0, 800]] },
      look: { sheet: 'manLook', still: 5, action: 'look', frames: [[0, 180], [1, 130], [2, 130], [3, 150], [4, 420], [5, 900], [6, 700], [7, 160], [8, 150], [9, 300]] },
      rub: { sheet: 'manRub', still: 4, action: 'rub', frames: [[0, 180], [1, 140], [2, 150], [3, 170], [4, 160], [5, 160], [6, 160], [4, 160], [7, 170], [5, 160], [8, 700], [9, 420], [2, 150], [1, 160]] }
    },
    loops: { room: ['side', 'listen', 'side', 'side', 'listen'], door: ['front', 'look', 'front'], near: ['front', 'rub', 'front', 'rub', 'look'] },
    actions: {
      listen: { title: '몸을 기울여요', text: '내 쪽으로 몸을 기울입니다. 통화하는지 엿들으려는 것 같아요.' },
      look: { title: '주변을 살펴요', text: '길 양쪽을 살핍니다. 보는 사람이 없는지 확인하는 것 같아요.' },
      rub: { title: '손을 비벼요', text: '손을 천천히 비빕니다. 내가 전화를 끊기만 기다리는 것 같아요.' }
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

    function back() {
      if (!opened) {
        return;
      }
      try {
        target.parent.postMessage('pause-doc:menu', '*');
      } catch (err) {}
    }

    function learned() {
      if (!opened || learnedSent) {
        return;
      }
      learnedSent = true;
      try {
        target.parent.postMessage({ type: 'pause-doc:learned', story: 'busstop' }, '*');
      } catch (err) {}
    }

    function reset() {
      learnedSent = false;
    }

    return {
      opened: opened,
      back: back,
      learned: learned,
      reset: reset
    };
  }
};
