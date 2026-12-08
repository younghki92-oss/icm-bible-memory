// International Children's Ministry (ICM / 국제어린이주일학교) - Second Half Curriculum (May - December)
// Note: Default lines are original child-friendly practice summaries so every game works out of the box.
// Teachers/parents can paste official 개역개정 & NIV verse texts inside the built-in "Verse Editor (본문 입력)"
// or export/import a JSON file to share with church families.

export const DEFAULT_VERSES = [
  {
    id: 'may',
    month: 5,
    emoji: '🎁',
    color: '#F97316',
    softBg: '#FFF3E8',
    ko: {
      monthLabel: '5월',
      ref: '에베소서 2:8-10',
      theme: '은혜의 선물',
      context: '구원은 우리가 착한 일을 많이 해서 얻는 상이 아니라, 하나님이 믿음으로 거저 주시는 놀라운 선물이에요. 하나님이 우리를 특별하게 만드셔서 선한 일을 하며 살게 하셨어요!',
      storyCues: ['🎁 은혜의 선물', '🙏 믿음으로 구원', '✨ 선한 일'],
      verses: [
        { num: 8, text: '우리는 하나님의 은혜와 믿음으로 구원을 받았어요. 이것은 내 힘이 아니라 하나님이 주신 선물이에요.' },
        { num: 9, text: '내가 잘해서 받은 것이 아니므로 아무도 스스로 자랑할 수 없어요.' },
        { num: 10, text: '우리는 하나님이 만드신 멋진 작품이에요. 예수님 안에서 선한 일을 하며 살도록 지어졌어요.' }
      ]
    },
    en: {
      monthLabel: 'May',
      ref: 'Ephesians 2:8-10',
      theme: 'Gift of Grace',
      context: 'Salvation is not a prize we earn by being perfect—it is a free gift from God through faith! And God designed each of us as His masterpiece to do good things.',
      storyCues: ['🎁 Free Gift', '🙏 Saved by Faith', '✨ Good Works'],
      verses: [
        { num: 8, text: 'God saves us through His wonderful grace when we trust in Him. It is not our own doing, but a gift from God.' },
        { num: 9, text: 'We cannot earn it by our own actions, so nobody has any reason to brag.' },
        { num: 10, text: 'We are God’s special masterpiece, made new in Christ Jesus to carry out the good things He planned for us.' }
      ]
    }
  },
  {
    id: 'jun',
    month: 6,
    emoji: '❤️',
    color: '#EF4444',
    softBg: '#FFF0F0',
    ko: {
      monthLabel: '6월',
      ref: '마태복음 22:37-39',
      theme: '가장 큰 계명',
      context: '한 선생님이 예수님께 성경에서 제일 중요한 약속이 무엇인지 물었어요. 예수님은 하나님을 온 마음으로 사랑하고, 이웃도 내 몸처럼 사랑하라고 알려주셨어요.',
      storyCues: ['❤️ 온 마음 다해', '🙏 하나님 사랑', '🤝 이웃 사랑'],
      verses: [
        { num: 37, text: '예수님이 말씀하셨어요. 네 마음과 목숨과 뜻을 다해 주 너의 하나님을 사랑하여라.' },
        { num: 38, text: '이것이 가장 크고 첫 번째 되는 중요한 계명이에요.' },
        { num: 39, text: '두 번째도 똑같이 중요해요. 네 이웃을 너 자신처럼 소중히 사랑하여라.' }
      ]
    },
    en: {
      monthLabel: 'June',
      ref: 'Matthew 22:37-39',
      theme: 'Greatest Commandment',
      context: 'Someone asked Jesus which rule in the Bible matters most. Jesus gave a clear answer: love God with everything you have, and care for others just as you care for yourself.',
      storyCues: ['❤️ Whole Heart', '🙏 Love God', '🤝 Love Neighbor'],
      verses: [
        { num: 37, text: 'Jesus answered them: Love the Lord your God with all of your heart, your whole life, and all your thinking.' },
        { num: 38, text: 'This is the number one and most important commandment of all.' },
        { num: 39, text: 'And the second one matches it: Love the people around you just as much as you love yourself.' }
      ]
    }
  },
  {
    id: 'jul',
    month: 7,
    emoji: '💖',
    color: '#EC4899',
    softBg: '#FDF2F8',
    ko: {
      monthLabel: '7월',
      ref: '사무엘상 16:7',
      theme: '중심을 보시는 하나님',
      context: '사무엘 선지자가 새 왕을 찾으러 갔을 때 키 크고 멋진 형만 보았어요. 하지만 하나님은 겉모습이 아니라 하나님을 사랑하는 속마음을 보신다고 말씀하셨어요.',
      storyCues: ['👀 겉모습보다', '💖 속마음 중심', '👑 다윗 이야기'],
      verses: [
        { num: 7, text: '여호와께서 사무엘에게 말씀하셨어요. 겉모습이나 키만 보지 마라. 사람은 외모를 보지만 나 여호와는 마음의 중심을 본단다.' }
      ]
    },
    en: {
      monthLabel: 'July',
      ref: '1 Samuel 16:7',
      theme: 'God Sees the Heart',
      context: 'When Samuel looked for the next king of Israel, he noticed the tallest brother first. God reminded him that what truly counts is not how we look outside, but our heart inside.',
      storyCues: ['👀 Not Outside', '💖 Looks at Heart', '👑 Choosing David'],
      verses: [
        { num: 7, text: 'The Lord told Samuel not to judge by someone’s face or how tall they are. People look at the outside, but God looks deep into the heart.' }
      ]
    }
  },
  {
    id: 'aug',
    month: 8,
    emoji: '🦁',
    color: '#EAB308',
    softBg: '#FEFCE8',
    ko: {
      monthLabel: '8월',
      ref: '여호수아 1:9',
      theme: '강하고 담대하라',
      context: '모세 뒤를 이어 큰 책임을 맡게 된 여호수아는 많이 떨렸어요. 그때 하나님이 어디를 가든지 항상 함께 있겠다고 약속하시며 용기를 주셨어요.',
      storyCues: ['🦁 강하고 담대', '🛡️ 두려움 노노', '🌍 언제나 함께'],
      verses: [
        { num: 9, text: '내가 너에게 약속하지 않았니? 강하고 담대하여라. 무서워하거나 놀라지 마라. 네가 어디로 가든지 하나님이 항상 너와 함께 계신단다.' }
      ]
    },
    en: {
      monthLabel: 'August',
      ref: 'Joshua 1:9',
      theme: 'Strong & Brave',
      context: 'Joshua had a huge new job leading Israel and felt nervous. God encouraged him to be brave because God would stay right beside him everywhere he went.',
      storyCues: ['🦁 Be Brave', '🛡️ No Fear', '🌍 Always With You'],
      verses: [
        { num: 9, text: 'Remember my promise to you: Be brave and full of courage. Never be afraid or lose hope, because the Lord your God stays with you everywhere you go.' }
      ]
    }
  },
  {
    id: 'sep',
    month: 9,
    emoji: '👑',
    color: '#8B5CF6',
    softBg: '#F5F3FF',
    ko: {
      monthLabel: '9월',
      ref: '이사야 33:22',
      theme: '우리를 구원하시는 왕',
      context: '어려운 일이 생겼을 때도 우리가 안심할 수 있는 이유가 있어요. 하나님은 올바르게 판단하시는 재판장이시자, 좋은 법을 주신 분이시며, 우리를 지켜 구원하시는 왕이시기 때문이에요.',
      storyCues: ['⚖️ 재판장 하나님', '📜 율법의 주인', '👑 구원의 왕'],
      verses: [
        { num: 22, text: '여호와 하나님은 우리의 공정한 재판장이시고, 우리에게 율법을 주신 분이며, 우리의 왕이시니 그분이 우리를 꼭 구원해 주실 거예요.' }
      ]
    },
    en: {
      monthLabel: 'September',
      ref: 'Isaiah 33:22',
      theme: 'Our King & Savior',
      context: 'Even in scary times, God’s people can trust Him completely. He is our fair Judge, the one who gives good laws, and the mighty King who rescues us.',
      storyCues: ['⚖️ Our Judge', '📜 Our Lawgiver', '👑 Saving King'],
      verses: [
        { num: 22, text: 'Because the Lord is our fair judge, the Lord is the one who gives us laws, and the Lord is our true king—He is the one who will rescue us.' }
      ]
    }
  },
  {
    id: 'oct',
    month: 10,
    emoji: '😊',
    color: '#10B981',
    softBg: '#ECFDF5',
    ko: {
      monthLabel: '10월',
      ref: '데살로니가전서 5:16-18',
      theme: '기쁨 · 기도 · 감사',
      context: '하나님이 우리에게 원하시는 매일의 행복한 습관 세 가지예요! 언제나 기뻐하고, 잊지 않고 기도하고, 어떤 일 속에서도 감사하는 마음을 가져요.',
      storyCues: ['😊 항상 기뻐해', '🙏 쉬지 말고 기도', '🙌 모든 일에 감사'],
      verses: [
        { num: 16, text: '언제나 기뻐하세요.' },
        { num: 17, text: '쉬지 말고 꾸준히 기도하세요.' },
        { num: 18, text: '모든 일에 감사하세요. 이것이 예수님 안에서 우리를 향한 하나님의 뜻이에요.' }
      ]
    },
    en: {
      monthLabel: 'October',
      ref: '1 Thessalonians 5:16-18',
      theme: 'Joy, Prayer & Thanks',
      context: 'Three simple daily habits God loves to see in us: stay joyful, keep talking to God in prayer, and practice being thankful in every situation!',
      storyCues: ['😊 Always Joyful', '🙏 Keep Praying', '🙌 Give Thanks'],
      verses: [
        { num: 16, text: 'Be full of joy every day,' },
        { num: 17, text: 'keep talking to God without giving up,' },
        { num: 18, text: 'and say thank you in every situation, because this is what God wants for you in Christ Jesus.' }
      ]
    }
  },
  {
    id: 'nov',
    month: 11,
    emoji: '👂',
    color: '#0EA5E9',
    softBg: '#F0F9FF',
    ko: {
      monthLabel: '11월',
      ref: '사무엘상 15:22',
      theme: '순종이 제사보다',
      context: '사울 왕은 하나님 말씀을 끝까지 따르지 않고 대신 멋진 제사를 드리려 했어요. 하나님은 겉으로 드리는 선물보다 하나님 말씀을 잘 듣고 순종하는 마음을 훨씬 더 기뻐하세요.',
      storyCues: ['👂 말씀 잘 듣기', '✅ 기쁜 순종', '💛 진짜 예배'],
      verses: [
        { num: 22, text: '사무엘이 말했어요. 하나님은 제사를 드리는 것보다 말씀을 잘 듣는 것을 더 기뻐하세요. 순종이 제사보다 낫고 말씀을 듣는 것이 가장 소중해요.' }
      ]
    },
    en: {
      monthLabel: 'November',
      ref: '1 Samuel 15:22',
      theme: 'Listening & Obeying',
      context: 'King Saul ignored God’s instructions and tried to offer gifts instead. Samuel reminded him that truly listening and obeying God matters way more than fancy offerings.',
      storyCues: ['👂 Listen Carefully', '✅ Choose to Obey', '💛 Pleasing God'],
      verses: [
        { num: 22, text: 'Samuel answered: Does God enjoy offerings more than seeing us obey His voice? Obeying God is much better than gifts, and listening closely pleases Him most.' }
      ]
    }
  },
  {
    id: 'dec',
    month: 12,
    emoji: '🌟',
    color: '#3B5BDB',
    softBg: '#EEF2FF',
    ko: {
      monthLabel: '12월',
      ref: '요한복음 1:1',
      theme: '태초의 말씀 예수님',
      context: '크리스마스가 있는 12월의 말씀이에요! 아기로 오신 예수님은 세상이 만들어지기도 전인 아주 처음부터 하나님과 함께 계셨던 바로 그 하나님이세요.',
      storyCues: ['🌌 아주 처음 태초', '📖 말씀 예수님', '🌟 하나님과 함께'],
      verses: [
        { num: 1, text: '세상이 시작되던 태초부터 말씀이 계셨어요. 이 말씀은 하나님과 함께 계셨고, 이 말씀이 바로 하나님이세요.' }
      ]
    },
    en: {
      monthLabel: 'December',
      ref: 'John 1:1',
      theme: 'Jesus, the Word',
      context: 'A special December verse for Christmas! Before the world even began, Jesus—called the Word—was already right there with God, and He Himself is God.',
      storyCues: ['🌌 The Beginning', '📖 Jesus the Word', '🌟 With God'],
      verses: [
        { num: 1, text: 'At the very start of everything, the Word was already there. The Word lived right with God, and the Word truly was God.' }
      ]
    }
  }
];

// Kid-friendly glossary dictionary (works automatically on BOTH default kid-friendly text AND official 개역개정 / NIV text!)
export const GLOSSARY = {
  ko: {
    // 5월 에베소서 2:8-10
    '은혜': '아무 대가 없이 하나님이 사랑으로 거저 주시는 좋은 선물이에요.',
    '의하여': '~의 힘으로, ~덕분에 라는 뜻이에요.',
    '믿음': '하나님을 진심으로 믿고 의지하는 마음이에요.',
    '말미암아': '~을 통해서, ~때문에 라는 옛말이에요.',
    '구원': '죄와 어려움에서 우리를 안전하게 건져 영원한 생명을 주시는 거예요.',
    '행위': '내가 착한 일을 해서 점수를 따려는 행동이나 노력을 말해요.',
    '자랑': '내가 잘해서 얻었다고 뽐내는 것을 뜻해요.',
    '만드신': '하나님이 직접 정성껏 만드신 멋진 작품이라는 뜻이에요.',
    '선한': '하나님이 기뻐하시는 착하고 바른 것을 말해요.',
    '지으심': '하나님이 특별하게 만들어 주심을 뜻해요.',
    '예비하사': '하나님이 미리 다 준비해 두셔서 라는 뜻이에요.',
    '행하게': '말로만 하지 않고 직접 실천하며 살아가게 한다는 뜻이에요.',
    // 6월 마태복음 22:37-39
    '이르시되': '말씀하시기를 이라는 옛말이에요.',
    '목숨': '내 생명 전부를 바칠 만큼 온 힘을 다한다는 뜻이에요.',
    '뜻': '마음속의 생각과 의지, 또는 하나님이 원하시는 계획이에요.',
    '계명': '하나님이 우리를 위해 주신 꼭 지켜야 할 가장 소중한 약속이에요.',
    '이웃': '내 곁에서 함께 살아가는 친구와 모든 사람들을 뜻해요.',
    // 7월 사무엘상 16:7
    '여호와': '스스로 계시고 언제나 변함없으신 하나님의 이름이에요.',
    '용모': '얼굴 생김새나 겉으로 보이는 멋진 모습을 뜻해요.',
    '버렸노라': '왕으로 선택하지 않기로 했다는 뜻이에요.',
    '외모': '사람 눈으로만 볼 수 있는 겉모습을 말해요.',
    '중심': '겉이 아니라 마음속 깊은 곳의 진짜 생각과 믿음을 뜻해요.',
    // 8월 여호수아 1:9
    '명령': '꼭 기억하고 지키라고 힘주어 하신 말씀이에요.',
    '강하고': '마음이 약해지지 않고 튼튼하고 씩씩한 거예요.',
    '담대': '겁내지 말고 용감한 마음을 가지라는 뜻이에요.',
    '두려워하지': '무서워하거나 걱정하지 말라는 뜻이에요.',
    '놀라지': '당황하거나 겁먹어 주저앉지 말라는 뜻이에요.',
    // 9월 이사야 33:22
    '대저': '왜냐하면, 사실은 ~이기 때문에 라는 옛말이에요.',
    '재판장': '무엇이 옳고 그른지 아주 공정하게 판단해 주시는 분이에요.',
    '율법': '하나님이 백성들에게 주신 바른 삶의 규칙과 말씀이에요.',
    '세우신': '법을 만들고 세워 주신 분이라는 뜻이에요.',
    // 10월 데살로니가전서 5:16-18
    '항상': '기쁠 때나 힘들 때나 언제든지 라는 뜻이에요.',
    '쉬지': '잊어버리지 않고 매일 꾸준히 계속한다는 뜻이에요.',
    '범사에': '좋은 일이든 어려운 일이든 내가 겪는 모든 일 속에서 라는 뜻이에요.',
    '향하신': '우리를 바라보시며 원하시는 이라는 뜻이에요.',
    // 11월 사무엘상 15:22
    '번제': '옛날에 하나님께 감사하며 제단에 불로 태워 드리던 예배예요.',
    '제사': '옛날에 하나님께 감사를 담아 드리던 예배예요.',
    '청종': '귀 기울여 잘 듣고 그대로 따르는 것을 말해요.',
    '순종': '하나님 말씀을 기쁜 마음으로 그대로 따라 하는 거예요.',
    '낫고': '훨씬 더 좋고 가치 있다는 뜻이에요.',
    '숫양': '옛날 제사에서 아주 귀하게 바치던 양이에요.',
    '기름': '옛날 제사에서 가장 귀하고 값지게 여겼던 예물이에요.',
    // 12월 요한복음 1:1
    '태초': '하늘과 땅이 만들어지기도 전, 세상의 아주 맨 처음을 뜻해요.',
    '말씀': '요한복음에서는 하나님을 보여주시는 예수님을 특별히 "말씀"이라고 불러요.',
    '계시니라': '아주 처음부터 이미 살아 계셨다는 뜻이에요.',
    '계셨으니': '하나님 곁에 함께 살아 계셨다는 뜻이에요.',
    '곧': '바로, 다름 아닌 이라는 뜻이에요.'
  },
  en: {
    'grace': 'A wonderful free gift of love from God that we do not have to earn.',
    'saved': 'Rescued by God from sin and given eternal life with Him.',
    'faith': 'Truly trusting God and relying on His promises.',
    'works': 'Good deeds or efforts we try to do on our own.',
    'boast': 'Bragging or showing off like we earned everything ourselves.',
    'brag': 'Showing off or claiming all the credit for ourselves.',
    'handiwork': 'A special masterpiece carefully crafted by God’s own hands.',
    'masterpiece': 'A one-of-a-kind treasure carefully created by God.',
    'prepared': 'Planned and got ready ahead of time.',
    'advance': 'Beforehand—even before we were born!',
    'soul': 'Your whole life and deepest inner self.',
    'commandment': 'An important rule or promise from God to help us live well.',
    'neighbor': 'Everyone around you—friends, classmates, and people you meet.',
    'consider': 'To judge or pay too much attention to something.',
    'appearance': 'How someone looks on the outside.',
    'outward': 'What people can see on the outside.',
    'rejected': 'Not chosen for that special job.',
    'heart': 'Your true thoughts, feelings, and love for God deep inside.',
    'commanded': 'Told clearly and firmly so you won’t forget.',
    'courageous': 'Being brave and trusting God even when things feel scary.',
    'courage': 'Having a brave heart because God is right beside you.',
    'discouraged': 'Feeling sad, worried, or wanting to give up.',
    'judge': 'Someone who decides fairly what is right and wrong.',
    'lawgiver': 'The one who creates fair and wise laws to protect people.',
    'rejoice': 'Being truly happy and glad because of God’s love.',
    'joy': 'Deep happiness in your heart because God loves you.',
    'continually': 'Again and again, without stopping or forgetting.',
    'circumstances': 'Whatever is happening around you—good days or tough days.',
    'situation': 'Whatever is happening around you—good days or tough days.',
    'rescue': 'To save and keep someone completely safe.',
    'laws': 'Fair and wise rules God gives to protect His people.',
    'delight': 'To be very happy and pleased about something.',
    'burnt': 'In Bible times, a burnt offering was a gift burned on an altar to worship God.',
    'offerings': 'Special gifts brought to God in worship long ago.',
    'sacrifices': 'Gifts given to God in worship during Bible times.',
    'sacrifice': 'A gift given to God in worship during Bible times.',
    'obey': 'Listening to God and happily doing what He asks.',
    'obeying': 'Listening carefully to God and following His way.',
    'heed': 'Paying close attention and taking God’s words to heart.',
    'rams': 'Male sheep that were considered very valuable gifts in Bible times.',
    'beginning': 'The very first moment before the earth and stars were even made.',
    'word': 'In John 1:1, "the Word" is a special name for Jesus!'
  }
};
