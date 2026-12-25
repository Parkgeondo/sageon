var STORY = {
  cover: {
    title: '문 앞에 두고 가세요',
    lead: '새벽에 초인종이 울렸습니다. 화면을 끌어 둘러보고, 눈에 띄는 것을 눌러 살펴보세요.',
    startButton: '들어가기',
    footnote: '실제 사건을 바탕으로 장소와 대사를 바꿔 만들었습니다. 언제든 그만둘 수 있어요.'
  },
  ui: {
    soundOn: '소리 켜짐',
    soundOff: '소리 꺼짐',
    quit: '그만하기',
    cluesButton: '찾은 단서',
    cluesTitle: '찾은 단서',
    cluesEmpty: '아직 없어요. 현관을 둘러보세요.',
    cluesClose: '닫기',
    clueToastPrefix: '단서를 찾았어요: ',
    actionToastPrefix: '행동을 알아챘어요: ',
    actionsTitle: '알아챈 행동',
    webglError: '이 기기에서는 3D 화면을 열 수 없어요.',
    hintDrag: '화면을 끌어 둘러보세요.',
    hintSearch: '열어도 되는 문인지 살펴보세요.',
    hintReady: '인터폰으로 대답할 수 있어요.',
    hintSmsHold: '주소가 적힌 것을 찾아보세요.',
    hintSmsReturn: '휴대폰을 눌러 이어 보내세요.',
    newChoiceToast: '할 말이 하나 늘었어요.',
    lockedChoiceLabel: '잠긴 말, 아직 살펴보지 않은 것이 있어요',
    lockedClueLabel: '잠긴 단서, 아직 찾지 못했어요',
    hintQuiet: '정말 갔는지 살펴보세요.',
    hintQuietGap: '문 아래 틈을 살펴보세요.',
    quietOtherItem: '지금은 문밖의 소리를 들어요.',
    continueButton: '계속하기',
    openDoorButton: '문 열기',
    menuButton: '다른 상황 보기'
  },
  intro: {
    lines: [
      '겨울 새벽, 5시 50분.',
      '초인종이 울립니다. 올 사람이 없는 시간이에요.',
      '열어도 되는 문일까요?'
    ],
    man: { speaker: '문밖의 남자', audio: 'assets/n1.mp3', text: '택배예요. 문 좀 열어 주세요.' }
  },
  clueOrder: ['nobox', 'noparcel', 'address'],
  clues: {
    nobox: { id: 'nobox', title: '안 보이는 상자', summary: '택배라는데 상자가 보이지 않아요' },
    noparcel: { id: 'noparcel', title: '올 택배 없음', summary: '오늘 도착할 택배가 없어요' },
    address: { id: 'address', title: '내 주소', summary: '은하빌 405호' },
    man: { id: 'man', title: '문밖의 남자', summary: '모르는 사람이 열라고 하면서 안 가요' }
  },
  itemOrder: ['intercom', 'phone', 'bill', 'notice', 'clock', 'chain', 'gap', 'shoes'],
  items: {
    intercom: {
      id: 'intercom',
      name: '인터폰',
      lines: ['모자를 눌러쓴 남자가 서 있어요.', '한 손은 뒤로 감추고 있습니다. 상자는 보이지 않아요.'],
      watchLine: '남자의 행동을 지켜보세요. 이상한 순간에 화면을 눌러요.',
      clueId: 'nobox',
      choices: { talk: '말하기', more: '조금 더 둘러보기' }
    },
    phone: {
      id: 'phone',
      name: '휴대폰',
      lines: ['어제 온 택배가 마지막이에요.', '오늘 올 택배는 없습니다.'],
      clueId: 'noparcel'
    },
    bill: {
      id: 'bill',
      name: '가스 고지서',
      lines: ['받는 곳에 주소가 적혀 있어요.', '은하빌 405호.'],
      clueId: 'address'
    },
    notice: {
      id: 'notice',
      name: '관리실 안내문',
      lines: ['“공동현관 비밀번호를 입구에 적어 두지 마세요.”', '비밀번호를 누가 적어 둔 모양이에요. 아무나 들어올 수 있었습니다.'],
      clueId: null
    },
    clock: {
      id: 'clock',
      name: '벽시계',
      lines: ['5시 50분. 아직 해도 뜨지 않았어요.'],
      clueId: null
    },
    chain: {
      id: 'chain',
      name: '안전고리',
      lines: ['고리가 걸려 있습니다. 문은 잠겨 있어요.'],
      clueId: null
    },
    gap: {
      id: 'gap',
      name: '문 아래 틈',
      lines: ['복도 불빛이 새어 들어옵니다.', '복도 불은 사람이 움직일 때만 켜져요.'],
      clueId: null
    },
    shoes: {
      id: 'shoes',
      name: '신발장',
      lines: ['신발이 모두 내 것이에요. 나는 혼자 삽니다.'],
      clueId: null
    }
  },
  // 인터폰 속 남자. frames는 [컷 번호, 보여 주는 시간(ms)] 순서다. 부드럽게 잇지 않고 뚝뚝 끊어 넘긴다.
  intercom: {
    clock: '05:50',
    label: '현관 카메라',
    idleCaption: '지금은 가만히 서 있어요.',
    emptyCaption: '빈 복도만 보여요.',
    policeCaption: '제복을 입은 두 사람이 보입니다.',
    motions: {
      idle: { sheet: 'look', still: 0, frames: [[0, 900], [11, 500], [0, 700], [11, 400]] },
      look: {
        sheet: 'look', still: 4, action: 'look',
        frames: [[0, 160], [1, 110], [2, 110], [3, 150], [4, 1100], [3, 160], [4, 500], [5, 130], [6, 110], [7, 110], [8, 150], [9, 1200], [8, 180], [9, 450], [10, 150], [11, 260]]
      },
      rub: {
        sheet: 'rub', still: 2, action: 'rub',
        frames: [[0, 150], [1, 170], [2, 170], [1, 150], [2, 170], [1, 150], [2, 300], [3, 420], [4, 240], [5, 520], [4, 160], [5, 260], [6, 150], [7, 160], [8, 260]]
      },
      near: {
        sheet: 'near', still: 5, action: 'near',
        frames: [[0, 260], [1, 170], [2, 220], [3, 190], [4, 420], [5, 900], [6, 700], [5, 800], [6, 1100], [5, 600]]
      },
      nearHold: { sheet: 'near', still: 5, action: 'near', frames: [[5, 900], [6, 650], [5, 700], [4, 300], [5, 1000], [6, 800]] }
    },
    sheets: {
      look: { cols: 4, rows: 3 },
      rub: { cols: 3, rows: 3 },
      near: { cols: 4, rows: 2 },
      empty: { cols: 1, rows: 1 },
      police: { cols: 1, rows: 1 }
    },
    // 장면마다 되풀이하는 동작 차례
    loops: {
      watch: ['idle', 'look', 'idle', 'rub'],
      q1: ['idle', 'look', 'idle'],
      q2: ['near', 'nearHold', 'nearHold'],
      q3: ['rub', 'idle', 'rub', 'look']
    },
    actions: {
      look: { title: '주변을 살펴요', text: '복도 양쪽을 살핍니다. 보는 사람이 없는지 확인하는 것 같아요.' },
      rub: { title: '한 손만 보여요', text: '장갑 낀 손을 옷에 문지릅니다. 다른 손은 계속 뒤에 감추고 있어요.' },
      near: { title: '문에 바짝 붙어요', text: '문 쪽으로 다가와 귀를 기울입니다. 안에 누가 있는지 들으려는 것 같아요.' }
    },
    actionOrder: ['look', 'rub', 'near']
  },
  talk: {
    opening: { speaker: '나', audio: 'assets/w1.mp3', text: '문 앞에 두고 가세요.' },
    openingAfter: ['남자는 가지 않습니다.'],
    silentChoice: '(대답하지 않는다)',
    questions: [
      {
        id: 'q1',
        loop: 'q1',
        speaker: '문밖의 남자',
        audio: 'assets/n2.mp3',
        text: '이건 직접 받으셔야 돼요.',
        choices: [
          { label: '관리실에 맡겨 주세요.', needs: 'notice' },
          { label: '(대답하지 않는다)', reaction: { sfx: 'doorbell', lines: ['초인종이 한 번 더 울립니다.', '대답하지 않아도 됩니다.'] } },
          {
            label: '잠깐만요, 열게요.',
            reaction: { lines: ['잠금장치를 풉니다.', '문이 밖에서 세게 당겨집니다.'], lineSfx: [null, 'yank'], gameOver: '문을 여는 순간, 밖에서 당겼습니다.' }
          }
        ]
      },
      {
        id: 'q2',
        loop: 'q2',
        speaker: '문밖의 남자',
        audio: 'assets/n3.mp3',
        text: '안에 다른 분은 안 계세요?',
        choices: [
          { label: '두고 가시면 돼요.' },
          { label: '(대답하지 않는다)' },
          { label: '저 혼자예요.', reaction: { lines: ['남자가 말을 멈춥니다.', '문손잡이가 천천히 한 번 돌아갑니다. 문은 잠겨 있어요.'], lineSfx: [null, 'handle'] } }
        ]
      },
      {
        id: 'q3',
        loop: 'q3',
        introSfx: 'knockFast',
        speaker: '문밖의 남자',
        audio: 'assets/n4.mp3',
        text: '저 바빠요. 조금만 열어 주세요, 빨리요.',
        choices: [
          { label: '택배 회사에 물어보고 열게요.', needs: 'phone', reaction: { lines: ['두드리는 소리가 뚝 멎습니다.'] } },
          { label: '(대답하지 않는다)', reaction: { sfx: 'knockFast', lines: ['두드리는 소리가 이어지다 멎습니다.'] } },
          {
            label: '고리 걸고 조금만 열게요.',
            reaction: { lines: ['문이 한 뼘 열립니다.', '그 틈으로 손이 들어옵니다.'], lineSfx: [null, 'yank'], gameOver: '고리를 걸어도, 열린 문은 열린 문입니다.' }
          }
        ]
      }
    ]
  },
  mismatch: {
    quote: '“택배예요.”',
    prompt: '이 말과 어긋나는 것을 고르세요.',
    options: ['nobox', 'noparcel', 'address'],
    answers: {
      nobox: { ok: true, text: '상자를 들었다면 화면에 보였을 거예요. 이 사람은 빈손이거나, 다른 것을 들고 있습니다.' },
      noparcel: { ok: true, text: '올 택배가 없는데 택배라고 합니다.' },
      address: { ok: false, text: '이건 어긋난 것이 아니에요. 신고할 때 쓸 수 있으니 기억해 두세요.' }
    },
    afterLines: ['꼭 밝혀내지 않아도 괜찮아요.', '이상하다고 느꼈다면, 열지 않을 이유로 충분합니다.']
  },
  sms: {
    introLines: ['목소리를 내면 문밖에서도 들립니다.', '112에는 문자로도 신고할 수 있어요.'],
    to: '112',
    placeholder: '문자 메시지',
    prompt: '단서 두 개를 골라 문자를 만드세요.',
    options: ['nobox', 'noparcel', 'address', 'man'],
    requiredClues: ['address', 'man'],
    wrongMessage: '이건 나중에 알려도 돼요. 어디인지, 무슨 일인지부터 보내요.',
    lookAroundButton: '문은 잠근 채 둘러보기',
    first: '은하빌 405호예요. 모르는 남자가 문을 열라고 하면서 안 가요. 들릴까 봐 문자로 보내요.',
    firstReply: '경찰이 가고 있습니다. 문을 열지 말고 기다려 주세요.',
    second: '간 척하고 아직 문 앞에 있어요.',
    secondReply: '확인했습니다. 거의 다 왔습니다.',
    third: '지금 문 앞에 있는 분들이 경찰인가요?',
    thirdReply: '네. 지금 405호 앞에 있는 두 사람이 출동한 경찰입니다.',
    nextButton: '계속하기'
  },
  gameOver: {
    title: '게임 오버',
    hint: '문을 열지 않고 할 수 있는 것을 골라 보세요.',
    note: '실제로 문을 열었더라도 그 사람의 잘못이 아니에요. 잘못은 속인 사람에게 있습니다.',
    retryButton: '그 순간으로 돌아가기',
    restartButton: '처음부터 다시 하기'
  },
  quiet: {
    leaving: { speaker: '문밖의 남자', audio: 'assets/n5.mp3', text: '…그럼 두고 갈게요.' },
    question: '갔을까요?',
    intercomLines: ['인터폰에는 빈 복도만 보입니다.'],
    gapLines: ['발소리는 멀어졌습니다.', '그런데 복도 불이 꺼지지 않아요.'],
    recall: '“복도 불은 사람이 움직일 때만 켜져요.”',
    shadowLine: '아직 문 앞에 있습니다.',
    textButton: '문자로 알리기',
    fleeLine: '밖에 차가 멈추는 소리가 나자, 그림자가 사라집니다. 이번에는 뛰어 내려가는 소리예요.'
  },
  arrive: {
    bellLine: '초인종이 울립니다. 처음과 같은 소리예요.',
    police: { speaker: '경찰', audio: 'assets/p1.mp3', text: '경찰입니다. 괜찮으세요?' },
    choices: [
      { id: 'intercom', label: '인터폰으로 확인하기' },
      { id: 'sms', label: '문자로 물어보기' },
      { id: 'open', label: '바로 열기', lines: ['다행히 경찰이었습니다.', '다음에는 먼저 확인해도 괜찮아요.'] }
    ],
    endingLines: [
      { text: '문 앞에 상자는 없었습니다.' },
      { text: '경찰이 복도 카메라를 보여 줍니다.' },
      { text: '그 손에는 벽돌이 들려 있었습니다.', image: 'assets/back.jpg', imageAlt: '복도 카메라에 찍힌 남자의 뒷모습. 한 손에 벽돌을 들고 있다.' }
    ]
  },
  realCase: {
    title: '실제로 있었던 사건입니다',
    lines: [
      '2023년 10월 새벽 6시쯤, 부산의 한 원룸에 초인종이 울렸습니다.',
      '한 남자가 택배기사라며 문을 열어 달라고 했습니다. 건물 입구 근처에 적힌 비밀번호를 보고 들어온 사람이었습니다.',
      '집에 있던 사람은 새벽에 온 택배를 이상하게 여겨 문을 열지 않았습니다.',
      '남자는 벽돌을 들고 있었습니다. 경찰은 뒤에 다른 절도 신고를 쫓다가 이 사실을 알아냈고, 남자는 구속됐습니다.'
    ],
    source: '트윅과 아시아경제 2023년 10월 9일, 아이뉴스24 2023년 10월 19일 보도를 참고했습니다. 문자 신고와 복도 장면, 대사는 새로 지었습니다.',
    nextButton: '기억할 점 보기'
  },
  keyPoints: {
    title: '이 사건에서 기억할 점',
    points: [
      { title: '이상하면 열지 않아요', text: '까닭을 밝혀내지 않아도 돼요. 이 사건에서는 문이 열리지 않자 남자가 돌아갔어요.' },
      { title: '거절해도 계속하면 신호예요', text: '계속 떠보기, 나에 대해 묻기, 서두르게 하기. 하나라도 보이면 멈춰요.' },
      { title: '확신이 없어도 신고해요', text: '112에 문자로 보내도 돼요. 어디인지, 무슨 일인지부터 적어요.' }
    ],
    nextButton: '다음으로'
  },
  finalCard: {
    label: '오늘의 한 문장',
    headline: '문을 열지 않아도 됩니다. 미안해하지 않아도 돼요.',
    lines: [
      '말소리가 들릴까 걱정되면 112로 문자를 보내요.',
      '경찰이 왔다고 해도 인터폰으로 먼저 확인해도 돼요.'
    ],
    learnedNote: '내가 할 수 있는 것에 적었어요.',
    restartButton: '처음부터 다시 하기'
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
        target.parent.postMessage({ type: 'pause-doc:learned', story: 'door405' }, '*');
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
