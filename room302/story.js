var STORY = {
  cover: {
    title: '피자 라지 한 판',
    lead: '302호 안으로 들어갑니다. 화면을 끌어 둘러보고, 물건을 눌러 살펴보세요.',
    startButton: '들어가기',
    footnote: '실제 신고를 바탕으로 이름과 장소, 대사를 바꿔 만들었습니다. 언제든 그만둘 수 있어요.'
  },
  ui: {
    soundOn: '소리 켜짐',
    soundOff: '소리 꺼짐',
    quit: '그만하기',
    cluesButton: '찾은 단서',
    cluesTitle: '찾은 단서',
    cluesEmpty: '아직 없어요. 집 안을 둘러보세요.',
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
    hintWaitWindow: '경찰이 오고 있어요. 창밖을 살펴보세요.',
    hintWaitDoor: '문을 두드리는 소리가 났습니다. 현관문을 살펴보세요.',
    waitOtherItem: '지금은 기다려요. 경찰이 오고 있습니다.',
    continueButton: '계속하기',
    openDoorButton: '문 열기',
    menuButton: '다른 상황 보기'
  },
  intro: {
    lines: [
      '겨울밤, 11시 40분.',
      '방 안에 그 사람이 있습니다. 소리를 내면 들려요.',
      '도와달라고 말할 수 없다면, 뭐라고 해야 할까요?'
    ]
  },
  clueOrder: ['address', 'pizza', 'listener'],
  clues: {
    address: {
      id: 'address',
      title: '주소',
      summary: '행복빌라 302호'
    },
    pizza: {
      id: 'pizza',
      title: '피자 주문',
      summary: '옆에서 들어도 이상하지 않은 말'
    },
    listener: {
      id: 'listener',
      title: '듣는 사람',
      summary: '도와달라고 말하면 들켜요'
    }
  },
  itemOrder: ['box', 'flyer', 'room', 'door', 'shoes', 'window', 'clock', 'mug', 'phone'],
  items: {
    box: {
      id: 'box',
      name: '택배 상자',
      lines: [
        '낮에 온 택배입니다.',
        '송장에 주소가 적혀 있어요. 행복빌라 302호.'
      ],
      clueId: 'address'
    },
    flyer: {
      id: 'flyer',
      name: '피자 전단지',
      lines: [
        '지난주에 붙여 둔 전단지예요.',
        '피자 주문이라면, 옆에서 들어도 이상하지 않을 거예요.'
      ],
      clueId: 'pizza'
    },
    room: {
      id: 'room',
      name: '방문',
      lines: [
        '문이 조금 열려 있습니다.',
        '그 사람이 이쪽을 보고 있어요. 내 목소리가 다 들립니다.'
      ],
      clueId: 'listener'
    },
    door: {
      id: 'door',
      name: '현관문',
      lines: [
        '바로 앞인데, 나가려면 방문 앞에서 보입니다.',
        '잠금장치 여는 소리도 크게 나요.'
      ],
      clueId: null
    },
    shoes: {
      id: 'shoes',
      name: '신발',
      lines: [
        '내 운동화 옆에 그 사람의 구두가 있습니다.'
      ],
      clueId: null
    },
    window: {
      id: 'window',
      name: '창문',
      lines: [
        '맞은편 집들은 불이 꺼져 있어요.',
        '여기서 소리쳐도 누가 들을지 모릅니다.'
      ],
      clueId: null
    },
    clock: {
      id: 'clock',
      name: '시계',
      lines: [
        '11시 40분. 피자집이 아직 열려 있을 시간이에요.'
      ],
      clueId: null
    },
    mug: {
      id: 'mug',
      name: '머그컵',
      lines: [
        '식은 커피가 반쯤 남아 있습니다.'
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
      requiredClues: ['address', 'pizza'],
      wrongClueId: 'listener',
      wrongMessage: '이건 말하지 말고 기억해 두세요. 그 사람이 듣고 있어요.',
      lookAroundButton: '전화를 켜 둔 채 둘러보기'
    },
    firstOrder: {
      speaker: '나',
      audio: 'assets/w1.mp3',
      text: '행복빌라 302호요. 피자 라지 한 판 갖다주세요.'
    },
    manInterrupt: {
      speaker: '그 사람',
      audio: 'assets/n1.mp3',
      text: '누구야?'
    },
    afterInterruptLines: [
      '경찰은 알아챘습니다.',
      '그때부터 피자집 직원이 되었습니다.'
    ],
    questions: [
      {
        id: 'q1',
        manPose: 'door',
        speaker: '경찰',
        audio: 'assets/p2.mp3',
        text: '네, 피자집입니다. 지금 옆에 그 사람이 있나요?',
        choices: [
          { label: '네.' },
          { label: '네, 두 명이서 먹을 거예요.', needs: 'shoes' },
          {
            label: '저 좀 도와주세요.',
            reaction: {
              manPose: 'near',
              lines: [
                '집 안이 조용해집니다.',
                '그 사람이 다가와 휴대폰을 가져갑니다.'
              ],
              gameOver: '도와달라는 말을 그 사람이 들었습니다.'
            }
          }
        ]
      },
      {
        id: 'q2',
        manPose: 'door',
        speaker: '경찰',
        audio: 'assets/p3.mp3',
        text: '행복빌라 302호 맞으시죠?',
        choices: [
          { label: '네, 302호 맞아요.' },
          { label: '네, 문 닫기 전에 빨리요.', needs: 'clock' },
          {
            label: '아니에요, 됐어요.',
            reaction: {
              lines: [
                '전화를 끊으려다 멈춥니다.',
                '주소는 이미 전해졌습니다. 경찰은 끊지 않고 기다립니다.'
              ]
            }
          }
        ]
      },
      {
        id: 'q3',
        manPose: 'near',
        speaker: '그 사람',
        audio: 'assets/n2.mp3',
        text: '누구한테 전화하는데?',
        choices: [
          { label: '피자 시켰어.' },
          { label: '커피만 마셨더니 배고파서.', needs: 'mug' },
          {
            label: '경찰에 전화했어.',
            reaction: {
              manPose: 'near',
              lines: [
                '그 사람이 휴대폰에 손을 뻗습니다.',
                '전화가 끊겼습니다.'
              ],
              gameOver: '신고했다는 것을 그 사람이 알았습니다.'
            }
          }
        ]
      }
    ],
    keys: {
      lines: ['그 사람이 바로 옆에 섰습니다.', '이제는 한마디도 하기 어렵습니다.'],
      police: {
        speaker: '경찰',
        audio: 'assets/p5.mp3',
        text: '말하기 어려우면, 숫자 버튼을 눌러 주세요.'
      },
      guide: '아무 숫자나 두 번 누르세요.',
      idleGuide: '어떤 숫자든 괜찮아요. 두 번 누르세요.',
      tapOne: '똑.',
      tapTwo: '똑똑.',
      note: '이야기 속 화면이에요. 전화는 걸리지 않아요.',
      heardLines: ['경찰이 알아들었습니다.']
    },
    closing: {
      speaker: '경찰',
      audio: 'assets/p4.mp3',
      text: '금방 도착합니다. 전화는 끊지 않으셔도 돼요.'
    },
    stayLines: [
      '전화는 끊지 않았습니다.',
      '그 사람도 떠나지 않습니다.'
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
    windowSeen: '소리 없이 불빛이 들어옵니다.',
    manStay: '한 걸음도 떨어지지 않습니다.',
    manBack: '문 두드리는 소리에 그 사람이 물러섭니다.',
    doorConfirm: '밖을 먼저 확인합니다. 경찰이에요.',
    openDoorButton: '문 열기',
    endingLines: [
      '피자는 오지 않았습니다.',
      '경찰이 왔습니다.',
      '그 사람은 그 자리에서 붙잡혔습니다.'
    ]
  },
  realCase: {
    title: '실제로 있었던 신고입니다',
    lines: [
      '2022년 2월 밤, 112에 전화가 걸려 왔습니다.',
      '신고자는 주소부터 말하고 피자를 주문했습니다.',
      '경찰은 옆에서 들리는 남자 목소리에 알아챘습니다. 배달 직원처럼 말하며 주소를 다시 확인했습니다.',
      '경찰은 7분 만에 도착해 가해자를 붙잡았습니다.'
    ],
    source: '트윅, 아시아경제 2022년 2월 21일 보도를 참고했습니다. 이 이야기의 장소와 물건, 대사는 새로 지었습니다.',
    nextButton: '기억할 점 보기'
  },
  keyPoints: {
    title: '이 신고에서 기억할 점',
    points: [
      { title: '주소를 먼저 말해요', text: '어디로 가야 하는지 알아야 경찰이 올 수 있어요.' },
      { title: '평범한 주문처럼 말해도 돼요', text: '이 신고에서는 피자 주문이 도와달라는 말이었어요.' },
      { title: '다시 물으면 짧게 답해요', text: '이 신고에서 경찰은 배달 직원처럼 주소를 확인했어요.' },
      { title: '말하기 어려우면 숫자 버튼을 눌러요', text: '경찰이 안내하면 아무 숫자나 두 번 눌러요. 이 장면은 실제 신고에는 없었고, 지금 쓸 수 있는 방법이라 넣었어요.' }
    ],
    nextButton: '다음으로'
  },
  finalCard: {
    label: '오늘의 한 문장',
    headline: '말할 수 없어도 신고할 수 있어요.',
    lines: [
      '112에 전화한 뒤 경찰이 안내하면 숫자 버튼을 눌러요.',
      '112로 문자를 보내도 신고할 수 있어요.',
      '상담이 필요하면 여성긴급전화 1366에 전화해요.'
    ],
    learnedNote: '내가 할 수 있는 것에 적었어요.',
    restartButton: '처음부터 다시 하기'
  },
  manAct: {
    hint: '그 사람의 행동을 지켜보세요. 이상한 순간에 눌러요.',
    idleLine: '지금은 가만히 서 있어요.',
    closerLine: '방문이 아까보다 더 열려 있습니다.',
    motions: {
      stand: { sheet: 'manListen', still: 0, frames: [[0, 1400], [9, 420], [0, 900]] },
      listen: { sheet: 'manListen', still: 5, action: 'listen', frames: [[0, 200], [1, 130], [2, 130], [3, 130], [4, 170], [5, 900], [6, 500], [7, 1000], [8, 160], [9, 280]] },
      rub: { sheet: 'manRub', still: 8, action: 'rub', frames: [[0, 200], [1, 140], [2, 150], [3, 170], [4, 160], [5, 160], [4, 160], [6, 180], [7, 260], [8, 1100], [9, 260], [2, 150], [1, 180]] },
      reach: { sheet: 'manBeckon', still: 3, frames: [[0, 900], [1, 180], [0, 700]] },
      beckon: { sheet: 'manBeckon', still: 6, action: 'beckon', frames: [[0, 200], [1, 140], [2, 160], [3, 420], [4, 160], [5, 130], [6, 170], [7, 150], [5, 130], [6, 170], [7, 160], [8, 700], [9, 1200], [1, 180]] }
    },
    loops: { room: ['stand', 'listen', 'stand', 'rub'], door: ['stand', 'rub', 'stand', 'listen'], near: ['reach', 'beckon', 'reach'] },
    actions: {
      listen: { title: '귀를 기울여요', text: '고개를 돌리고 멈춰 있습니다. 내가 무슨 말을 하는지 들으려는 것 같아요.' },
      rub: { title: '손을 꽉 쥐어요', text: '한 손을 쥐고 다른 손으로 감쌉니다. 화를 참고 있는 것 같아요.' },
      beckon: { title: '손을 내밀어요', text: '손가락을 까딱입니다. 휴대폰을 달라는 뜻 같아요.' }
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
        target.parent.postMessage({ type: 'pause-doc:learned', story: 'room302' }, '*');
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
